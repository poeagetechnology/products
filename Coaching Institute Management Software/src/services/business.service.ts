import type {
  AttendanceRecord,
  AttendanceStatus,
  Batch,
  CourseEnrolment,
  FeeDemand,
  TestAttempt,
  TestQuestionSnapshot,
  TimetableSlot,
} from '@/types/entities';
import { safePercent } from '@/utils/format';

/** Lead Conversion Rate = Confirmed Admissions Linked to Leads / Applicable Lead Cohort * 100 */
export function calculateLeadConversionRate(confirmedCount: number, totalLeads: number): number | null {
  return safePercent(confirmedCount, totalLeads, 1);
}

/** Batch Occupancy Rate = Active Enrolled Students / Max Capacity * 100 */
export function calculateBatchOccupancy(activeEnrolments: number, maxCapacity: number): number | null {
  return safePercent(activeEnrolments, maxCapacity, 1);
}

export function canEnrolInBatch(
  batch: Pick<Batch, 'maxCapacity' | 'status'>,
  currentActiveCount: number
): { allowed: boolean; reason?: string } {
  if (batch.status === 'Cancelled' || batch.status === 'Completed') {
    return { allowed: false, reason: `Batch is ${batch.status.toLowerCase()} and cannot accept new enrolments.` };
  }
  if (currentActiveCount >= batch.maxCapacity) {
    return { allowed: false, reason: `Batch capacity reached (${currentActiveCount}/${batch.maxCapacity}).` };
  }
  return { allowed: true };
}

export function hasDuplicateActiveEnrolment(
  existing: CourseEnrolment[],
  studentId: string,
  courseId: string,
  batchId: string
): boolean {
  return existing.some(
    (e) => e.studentId === studentId && e.courseId === courseId && e.batchId === batchId && e.status === 'Active'
  );
}

/** Attendance percentage with configurable treatment of Late & Approved Leave */
export function calculateAttendancePercentage(
  records: Pick<AttendanceRecord, 'status'>[],
  options: { countLateAsPresent?: boolean; excludeApprovedLeave?: boolean } = {
    countLateAsPresent: true,
    excludeApprovedLeave: true,
  }
): number | null {
  let eligible = 0;
  let attended = 0;
  for (const r of records) {
    if (r.status === 'Not Marked') continue;
    if (r.status === 'Excused') continue;
    if (r.status === 'Approved Leave' && options.excludeApprovedLeave) continue;
    eligible++;
    if (r.status === 'Present') attended++;
    else if (r.status === 'Late' && options.countLateAsPresent) attended++;
  }
  return safePercent(attended, eligible, 1);
}

export function isAttendanceBelowThreshold(percent: number | null, threshold = 75): boolean {
  if (percent === null) return false;
  return percent < threshold;
}

/** Fee calculations in integer paise */
export function calculateNetFeeDemand(
  grossPaise: number,
  discountPaise: number,
  scholarshipPaise: number
): number {
  const safeGross = Math.max(0, Math.round(grossPaise));
  const safeDiscount = Math.max(0, Math.round(discountPaise));
  const safeScholarship = Math.max(0, Math.round(scholarshipPaise));
  if (safeDiscount + safeScholarship > safeGross) {
    return 0;
  }
  return safeGross - safeDiscount - safeScholarship;
}

export function calculateOutstandingBalance(demand: Pick<FeeDemand, 'netAmountPaise' | 'paidAmountPaise' | 'refundedAmountPaise'>): {
  outstandingPaise: number;
  creditPaise: number;
} {
  const netAllocated = Math.max(0, demand.paidAmountPaise - demand.refundedAmountPaise);
  const diff = demand.netAmountPaise - netAllocated;
  if (diff < 0) {
    return { outstandingPaise: 0, creditPaise: Math.abs(diff) };
  }
  return { outstandingPaise: diff, creditPaise: 0 };
}

/** Generate equal installments placing rounding remainder in the final installment */
export function generateInstallmentAmounts(totalPaise: number, count: number): number[] {
  const n = Math.max(1, Math.floor(count));
  const total = Math.max(0, Math.round(totalPaise));
  const base = Math.floor(total / n);
  const amounts = Array.from({ length: n }, () => base);
  const remainder = total - base * n;
  amounts[n - 1] += remainder;
  return amounts;
}

/** Validate discount doesn't exceed eligible amount */
export function validateDiscount(
  grossPaise: number,
  discountType: 'Fixed' | 'Percentage',
  value: number
): { valid: boolean; discountPaise: number; error?: string } {
  if (grossPaise <= 0) return { valid: false, discountPaise: 0, error: 'Gross fee must be positive.' };
  if (value < 0) return { valid: false, discountPaise: 0, error: 'Discount cannot be negative.' };
  if (discountType === 'Percentage') {
    if (value > 100) return { valid: false, discountPaise: 0, error: 'Percentage discount cannot exceed 100%.' };
    return { valid: true, discountPaise: Math.round((grossPaise * value) / 100) };
  }
  const fixed = Math.round(value);
  if (fixed > grossPaise) {
    return { valid: false, discountPaise: 0, error: 'Discount cannot exceed the eligible fee amount.' };
  }
  return { valid: true, discountPaise: fixed };
}

/** Timetable time-overlap conflict detection */
function timeToMinutes(t: string): number {
  const [h, m] = t.split(':').map((x) => parseInt(x, 10) || 0);
  return h * 60 + m;
}

export function detectTimetableConflicts(
  candidate: Pick<TimetableSlot, 'dayOfWeek' | 'startTime' | 'endTime' | 'facultyId' | 'classroomId' | 'batchId'>,
  existing: TimetableSlot[],
  excludeId?: string
): string[] {
  const conflicts: string[] = [];
  const cStart = timeToMinutes(candidate.startTime);
  const cEnd = timeToMinutes(candidate.endTime);
  if (cEnd <= cStart) {
    conflicts.push('End time must be after start time.');
    return conflicts;
  }
  for (const s of existing) {
    if (excludeId && s.id === excludeId) continue;
    if (s.status !== 'Active' || s.dayOfWeek !== candidate.dayOfWeek) continue;
    const sStart = timeToMinutes(s.startTime);
    const sEnd = timeToMinutes(s.endTime);
    const overlaps = cStart < sEnd && sStart < cEnd;
    if (!overlaps) continue;
    if (s.facultyId === candidate.facultyId) conflicts.push(`Faculty conflict with ${s.startTime}–${s.endTime} on ${s.dayOfWeek}`);
    if (s.classroomId === candidate.classroomId) conflicts.push(`Classroom conflict with ${s.startTime}–${s.endTime} on ${s.dayOfWeek}`);
    if (s.batchId === candidate.batchId) conflicts.push(`Batch conflict with ${s.startTime}–${s.endTime} on ${s.dayOfWeek}`);
  }
  return Array.from(new Set(conflicts));
}

/** Objective test evaluation engine supporting negative marking, multi-correct, and numerical tolerance */
export interface EvaluationResult {
  obtainedMarks: number;
  maxMarks: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  pendingEvaluationCount: number;
  accuracyPercent: number | null;
  attemptRatePercent: number | null;
  scorePercent: number | null;
}

export function evaluateTestAttempt(
  snapshots: TestQuestionSnapshot[],
  responses: Record<string, string>,
  negativeMarkingEnabled: boolean
): EvaluationResult {
  let obtainedMarks = 0;
  let maxMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;
  let pendingEvaluationCount = 0;

  for (const q of snapshots) {
    maxMarks += q.marks;
    const raw = (responses[q.questionId] ?? '').trim();
    if (!raw) {
      unansweredCount++;
      continue;
    }

    if (q.type === 'short_answer' || q.type === 'descriptive') {
      pendingEvaluationCount++;
      continue;
    }

    let isCorrect = false;
    if (q.type === 'numerical') {
      const userNum = Number(raw);
      const ansNum = Number(q.correctAnswer);
      const tol = q.numericTolerance ?? 0;
      isCorrect = Number.isFinite(userNum) && Number.isFinite(ansNum) && Math.abs(userNum - ansNum) <= tol;
    } else if (q.type === 'multi_mcq') {
      const norm = (s: string) =>
        s
          .split(',')
          .map((x) => x.trim().toUpperCase())
          .filter(Boolean)
          .sort()
          .join(',');
      isCorrect = norm(raw) === norm(q.correctAnswer);
    } else {
      isCorrect = raw.toUpperCase() === q.correctAnswer.trim().toUpperCase();
    }

    if (isCorrect) {
      correctCount++;
      obtainedMarks += q.marks;
    } else {
      incorrectCount++;
      if (negativeMarkingEnabled) {
        obtainedMarks -= q.negativeMarks;
      }
    }
  }

  const objectiveAttempted = correctCount + incorrectCount;
  const totalAttempted = objectiveAttempted + pendingEvaluationCount;

  return {
    obtainedMarks: Number(obtainedMarks.toFixed(2)),
    maxMarks,
    correctCount,
    incorrectCount,
    unansweredCount,
    pendingEvaluationCount,
    accuracyPercent: safePercent(correctCount, objectiveAttempted, 1),
    attemptRatePercent: safePercent(totalAttempted, snapshots.length, 1),
    scorePercent: maxMarks > 0 ? Number(((obtainedMarks / maxMarks) * 100).toFixed(1)) : null,
  };
}

/** Rank calculation supporting competition, dense, and equal ranking */
export function calculateRanks<T extends { id: string; obtainedMarks?: number }>(
  items: T[],
  policy: 'competition' | 'dense' | 'equal' = 'competition'
): Map<string, number> {
  const sorted = [...items]
    .filter((i) => typeof i.obtainedMarks === 'number')
    .sort((a, b) => (b.obtainedMarks ?? 0) - (a.obtainedMarks ?? 0));

  const map = new Map<string, number>();
  let currentRank = 0;
  let lastScore: number | null = null;
  sorted.forEach((item, idx) => {
    const score = item.obtainedMarks ?? 0;
    if (lastScore === null || score !== lastScore) {
      if (policy === 'dense') currentRank += 1;
      else currentRank = idx + 1;
      lastScore = score;
    }
    map.set(item.id, currentRank);
  });
  return map;
}

/** Identify weak topics below threshold */
export function identifyWeakTopics(
  attempts: Pick<TestAttempt, 'responses'>[],
  snapshots: TestQuestionSnapshot[],
  thresholdPercent = 60
): Array<{ topic: string; attempted: number; correct: number; accuracyPercent: number }> {
  const byTopic = new Map<string, { attempted: number; correct: number }>();
  for (const att of attempts) {
    for (const q of snapshots) {
      const resp = (att.responses[q.questionId] ?? '').trim();
      if (!resp || q.type === 'descriptive' || q.type === 'short_answer') continue;
      const cur = byTopic.get(q.topicName) ?? { attempted: 0, correct: 0 };
      cur.attempted++;
      if (resp.toUpperCase() === q.correctAnswer.trim().toUpperCase()) cur.correct++;
      byTopic.set(q.topicName, cur);
    }
  }
  const weak: Array<{ topic: string; attempted: number; correct: number; accuracyPercent: number }> = [];
  for (const [topic, stats] of byTopic.entries()) {
    const acc = stats.attempted > 0 ? Number(((stats.correct / stats.attempted) * 100).toFixed(1)) : 0;
    if (acc < thresholdPercent) {
      weak.push({ topic, ...stats, accuracyPercent: acc });
    }
  }
  return weak.sort((a, b) => a.accuracyPercent - b.accuracyPercent);
}

/** Marketing metrics */
export function calculateCostPerLead(spendPaise: number, leads: number): number | null {
  if (leads <= 0) return null;
  return Math.round(spendPaise / leads);
}

export function calculateCostPerAdmission(spendPaise: number, admissions: number): number | null {
  if (admissions <= 0) return null;
  return Math.round(spendPaise / admissions);
}

/** Payroll calculation */
export function calculatePayrollNet(params: {
  baseEarningsPaise: number;
  eligibleHours: number;
  hourlyRatePaise: number;
  incentivesPaise: number;
  deductionsPaise: number;
}): { hourlyEarningsPaise: number; grossPaise: number; netPaise: number } {
  const hourlyEarningsPaise = Math.max(0, Math.round(params.eligibleHours * params.hourlyRatePaise));
  const grossPaise = Math.max(0, params.baseEarningsPaise) + hourlyEarningsPaise + Math.max(0, params.incentivesPaise);
  const netPaise = grossPaise - Math.max(0, params.deductionsPaise);
  return { hourlyEarningsPaise, grossPaise, netPaise };
}
