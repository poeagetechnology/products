import type { ExamQuestionSnapshot } from '@/types/models';
import { roundNumber } from '@/utils';

export const OBJECTIVE_TYPES = new Set([
  'single_mcq',
  'multiple_mcq',
  'true_false',
  'yes_no',
  'fill_blank',
  'numerical',
  'matching',
  'ordering',
  'assertion_reason',
  'image_based',
]);

export function isObjectiveQuestion(type: string): boolean {
  return OBJECTIVE_TYPES.has(type);
}

export interface QuestionScoreResult {
  isObjective: boolean;
  isAnswered: boolean;
  isCorrect: boolean;
  awardedMarks: number | null;
  penaltyApplied: number;
}

export function evaluateQuestionResponse(
  question: ExamQuestionSnapshot,
  response: unknown,
  allowNegativeMarking: boolean
): QuestionScoreResult {
  const isObj = isObjectiveQuestion(question.type);
  if (!isObj) {
    const hasText = typeof response === 'string' && response.trim().length > 0;
    return {
      isObjective: false,
      isAnswered: hasText,
      isCorrect: false,
      awardedMarks: null, // descriptive stays pending evaluation
      penaltyApplied: 0,
    };
  }

  const isEmpty =
    response === undefined ||
    response === null ||
    response === '' ||
    (Array.isArray(response) && response.length === 0);

  if (isEmpty) {
    return {
      isObjective: true,
      isAnswered: false,
      isCorrect: false,
      awardedMarks: 0,
      penaltyApplied: 0,
    };
  }

  const maxMarks = Math.max(0, question.positiveMarks || 0);
  const penalty = allowNegativeMarking ? Math.max(0, question.negativeMarks || 0) : 0;

  // Single choice / assertion / image_based
  if (
    question.type === 'single_mcq' ||
    question.type === 'assertion_reason' ||
    question.type === 'image_based'
  ) {
    const ok = String(response) === String(question.correctAnswer);
    return {
      isObjective: true,
      isAnswered: true,
      isCorrect: ok,
      awardedMarks: ok ? maxMarks : roundNumber(-penalty, 2),
      penaltyApplied: ok ? 0 : penalty,
    };
  }

  // True/False or Yes/No
  if (question.type === 'true_false' || question.type === 'yes_no') {
    const ok = Boolean(response) === Boolean(question.correctAnswer);
    return {
      isObjective: true,
      isAnswered: true,
      isCorrect: ok,
      awardedMarks: ok ? maxMarks : roundNumber(-penalty, 2),
      penaltyApplied: ok ? 0 : penalty,
    };
  }

  // Multiple MCQ
  if (question.type === 'multiple_mcq') {
    const correctIds: string[] = Array.isArray(question.correctAnswer)
      ? question.correctAnswer.map(String)
      : [];
    const selectedIds: string[] = Array.isArray(response) ? response.map(String) : [];
    const correctSet = new Set(correctIds);
    const selectedSet = new Set(selectedIds);

    const exactMatch =
      correctSet.size === selectedSet.size && [...correctSet].every((id) => selectedSet.has(id));

    if (exactMatch) {
      return {
        isObjective: true,
        isAnswered: true,
        isCorrect: true,
        awardedMarks: maxMarks,
        penaltyApplied: 0,
      };
    }

    if (question.partialCredit && correctSet.size > 0) {
      const rightSelected = [...selectedSet].filter((id) => correctSet.has(id)).length;
      const wrongSelected = [...selectedSet].filter((id) => !correctSet.has(id)).length;
      if (wrongSelected === 0 && rightSelected > 0) {
        const partial = roundNumber((rightSelected / correctSet.size) * maxMarks, 2);
        return {
          isObjective: true,
          isAnswered: true,
          isCorrect: false,
          awardedMarks: Math.min(maxMarks, partial),
          penaltyApplied: 0,
        };
      }
    }

    return {
      isObjective: true,
      isAnswered: true,
      isCorrect: false,
      awardedMarks: roundNumber(-penalty, 2),
      penaltyApplied: penalty,
    };
  }

  // Numerical
  if (question.type === 'numerical') {
    const userVal = Number(response);
    const expected = Number(question.correctAnswer);
    const tol = Number.isFinite(question.numericalTolerance) ? Number(question.numericalTolerance) : 0.01;
    const ok = Number.isFinite(userVal) && Number.isFinite(expected) && Math.abs(userVal - expected) <= tol;
    return {
      isObjective: true,
      isAnswered: true,
      isCorrect: ok,
      awardedMarks: ok ? maxMarks : roundNumber(-penalty, 2),
      penaltyApplied: ok ? 0 : penalty,
    };
  }

  // Fill in the blank
  if (question.type === 'fill_blank') {
    const normalized = String(response).trim().toLowerCase().replace(/\s+/g, ' ');
    const accepted = [
      String(question.correctAnswer ?? ''),
      ...(question.acceptedAnswers ?? []),
    ]
      .filter(Boolean)
      .map((a) => a.trim().toLowerCase().replace(/\s+/g, ' '));
    const ok = accepted.includes(normalized);
    return {
      isObjective: true,
      isAnswered: true,
      isCorrect: ok,
      awardedMarks: ok ? maxMarks : roundNumber(-penalty, 2),
      penaltyApplied: ok ? 0 : penalty,
    };
  }

  // Matching / Ordering fallback exact JSON compare
  const ok = JSON.stringify(response) === JSON.stringify(question.correctAnswer);
  return {
    isObjective: true,
    isAnswered: true,
    isCorrect: ok,
    awardedMarks: ok ? maxMarks : roundNumber(-penalty, 2),
    penaltyApplied: ok ? 0 : penalty,
  };
}
