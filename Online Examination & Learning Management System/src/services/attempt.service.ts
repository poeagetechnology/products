import { db } from '@/database/db';
import type {
  CandidateRegistration,
  ExamAttempt,
  Examination,
  QuestionEvaluation,
  TestResult,
} from '@/types/models';
import { generateId, roundNumber, seededShuffle } from '@/utils';
import { calculateEffectiveDeadline } from './timer.service';
import { evaluateQuestionResponse } from './evaluation.service';
import { calculatePercentage, resolveGrade } from './grading.service';
import { logActivity } from './activity.service';

export async function startOrResumeAttempt(
  registration: CandidateRegistration,
  exam: Examination
): Promise<ExamAttempt> {
  // Check for existing in-progress attempt
  const existing = await db.examAttempts
    .where('registrationId')
    .equals(registration.id)
    .toArray();
  const inProgress = existing.find((a) => a.status === 'In Progress');
  if (inProgress) return inProgress;

  // Enforce attempt limit
  const finishedCount = existing.filter((a) => a.status !== 'Cancelled' && a.status !== 'Invalidated').length;
  if (finishedCount >= registration.approvedAttemptLimit) {
    throw new Error(`Maximum attempt limit (${registration.approvedAttemptLimit}) reached for this examination.`);
  }

  const now = new Date().toISOString();
  const attemptId = generateId('att');
  const seed = `${attemptId}_${registration.learnerId}_${exam.id}`;
  const snaps = exam.questionSnapshots ?? [];

  const orderedSnaps = exam.randomizeQuestions ? seededShuffle(snaps, seed) : snaps;
  const questionOrder = orderedSnaps.map((s) => s.snapshotId);

  const optionOrderMap: Record<string, string[]> = {};
  for (const sn of snaps) {
    if (sn.options && sn.options.length > 0) {
      const shouldShuffle = exam.randomizeOptions && sn.allowOptionShuffle !== false;
      const opts = shouldShuffle ? seededShuffle(sn.options, `${seed}_${sn.snapshotId}`) : sn.options;
      optionOrderMap[sn.snapshotId] = opts.map((o) => o.id);
    }
  }

  const effectiveDeadline = calculateEffectiveDeadline(
    now,
    exam.durationMinutes,
    registration.extraTimeMinutes || 0,
    exam.availabilityEnd,
    false
  );

  const attempt: ExamAttempt = {
    id: attemptId,
    attemptCode: `ATM-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    registrationId: registration.id,
    learnerId: registration.learnerId,
    examId: exam.id,
    examVersion: exam.version,
    seed,
    questionOrder,
    optionOrderMap,
    currentQuestionIndex: 0,
    responses: {},
    reviewFlags: {},
    visitedFlags: questionOrder[0] ? { [questionOrder[0]]: true } : {},
    startedAt: now,
    allowedDurationMinutes: exam.durationMinutes,
    approvedExtraTimeMinutes: registration.extraTimeMinutes || 0,
    effectiveDeadline,
    lastSavedAt: now,
    submittedAt: null,
    focusEventsCount: 0,
    focusEvents: [],
    objectiveMarksObtained: 0,
    descriptiveMarksObtained: 0,
    totalMarksObtained: 0,
    maxMarks: exam.maxMarks,
    correctCount: 0,
    incorrectCount: 0,
    unansweredCount: questionOrder.length,
    status: 'In Progress',
    createdAt: now,
    updatedAt: now,
    createdBy: registration.learnerId,
    updatedBy: registration.learnerId,
  };

  await db.examAttempts.put(attempt);
  await logActivity('Examinations', 'Attempt Started', attempt.attemptCode, `Started attempt for ${exam.title}.`);
  return attempt;
}

export async function finalizeAttempt(
  attemptId: string,
  reason: 'manual_submit' | 'time_expired' = 'manual_submit'
): Promise<{ attempt: ExamAttempt; result: TestResult }> {
  const attempt = await db.examAttempts.get(attemptId);
  if (!attempt) throw new Error('Attempt not found');

  // Idempotent guard: if already submitted/evaluated, return existing
  if (attempt.status !== 'In Progress' && attempt.status !== 'Not Started') {
    const existingResult = await db.testResults.where('attemptId').equals(attemptId).first();
    if (existingResult) return { attempt, result: existingResult };
  }

  const exam = await db.examinations.get(attempt.examId);
  if (!exam) throw new Error('Examination snapshot not found');

  const now = new Date().toISOString();
  let objectiveMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let hasDescriptive = false;

  const evaluations: QuestionEvaluation[] = [];

  for (const sn of exam.questionSnapshots) {
    const response = attempt.responses[sn.snapshotId];
    const scored = evaluateQuestionResponse(sn, response, exam.allowNegativeMarking);

    if (!scored.isObjective) {
      hasDescriptive = true;
      evaluations.push({
        id: generateId('qev'),
        attemptId: attempt.id,
        snapshotId: sn.snapshotId,
        questionId: sn.questionId,
        learnerId: attempt.learnerId,
        examId: exam.id,
        maxMarks: sn.positiveMarks,
        awardedMarks: null,
        penaltyApplied: 0,
        isObjective: false,
        reviewStatus: 'Pending',
        createdAt: now,
        updatedAt: now,
        createdBy: 'system',
        updatedBy: 'system',
      });
    } else {
      if (!scored.isAnswered) {
        unansweredCount++;
      } else if (scored.isCorrect) {
        correctCount++;
      } else {
        incorrectCount++;
      }
      objectiveMarks += scored.awardedMarks ?? 0;
    }
  }

  objectiveMarks = roundNumber(objectiveMarks, 2);
  const totalMarks = objectiveMarks;
  const pct = calculatePercentage(Math.max(0, totalMarks), exam.maxMarks);
  const grade = resolveGrade(pct);
  const totalObj = correctCount + incorrectCount;
  const accuracyPct = totalObj > 0 ? roundNumber((correctCount / totalObj) * 100, 1) : 0;
  const attemptRatePct =
    exam.questionSnapshots.length > 0
      ? roundNumber(((exam.questionSnapshots.length - unansweredCount) / exam.questionSnapshots.length) * 100, 1)
      : 0;

  const updatedAttempt: ExamAttempt = {
    ...attempt,
    submittedAt: now,
    lastSavedAt: now,
    completionReason: reason,
    objectiveMarksObtained: objectiveMarks,
    descriptiveMarksObtained: 0,
    totalMarksObtained: totalMarks,
    correctCount,
    incorrectCount,
    unansweredCount,
    status: hasDescriptive ? 'Pending Evaluation' : 'Evaluated',
    updatedAt: now,
  };

  const result: TestResult = {
    id: generateId('res'),
    resultCode: `RES-${new Date().getFullYear()}-${String(Date.now()).slice(-4)}`,
    learnerId: attempt.learnerId,
    registrationId: attempt.registrationId,
    examId: exam.id,
    examVersion: exam.version,
    attemptId: attempt.id,
    maxMarks: exam.maxMarks,
    obtainedMarks: totalMarks,
    percentage: pct,
    accuracyPct,
    attemptRatePct,
    correctCount,
    incorrectCount,
    unansweredCount,
    passStatus: hasDescriptive ? 'Pending' : pct >= exam.passingPct ? 'Pass' : 'Fail',
    grade: hasDescriptive ? '—' : grade.label,
    gradePoint: hasDescriptive ? 0 : grade.gradePoint,
    publishedAt: !hasDescriptive && exam.resultPublicationMode === 'immediate' ? now : null,
    status: hasDescriptive
      ? 'Pending Evaluation'
      : exam.resultPublicationMode === 'immediate'
        ? 'Published'
        : 'Evaluated',
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
    updatedBy: 'system',
  };

  await db.transaction('rw', [db.examAttempts, db.questionEvaluations, db.testResults], async () => {
    await db.examAttempts.put(updatedAttempt);
    if (evaluations.length > 0) {
      await db.questionEvaluations.bulkPut(evaluations);
    }
    await db.testResults.put(result);
  });

  await logActivity(
    'Examinations',
    reason === 'time_expired' ? 'Attempt Expired & Finalized' : 'Attempt Submitted',
    updatedAttempt.attemptCode,
    `Objective score ${objectiveMarks}/${exam.maxMarks}. Status: ${updatedAttempt.status}.`
  );

  return { attempt: updatedAttempt, result };
}
