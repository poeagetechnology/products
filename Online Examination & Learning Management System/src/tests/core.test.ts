import { describe, expect, it } from 'vitest';
import { evaluateQuestionResponse } from '@/services/evaluation.service';
import {
  calculatePercentage,
  calculateWeightedGrade,
  computeRanks,
  resolveGrade,
  validateGradeScaleRanges,
} from '@/services/grading.service';
import { calculateEffectiveDeadline, getRemainingSeconds, isDeadlineExpired } from '@/services/timer.service';
import { calculateCourseProgressPct } from '@/services/progress.service';
import { validateBackupPayload } from '@/services/backup.service';
import { seededShuffle } from '@/utils';
import { BRAND_CONFIG } from '@/config/brand';
import type { ExamQuestionSnapshot } from '@/types/models';

const baseSnap: ExamQuestionSnapshot = {
  snapshotId: 's1',
  questionId: 'q1',
  questionVersion: 1,
  sectionId: 'sec_a',
  order: 1,
  code: 'Q-001',
  title: 'Sample',
  content: 'Sample question',
  type: 'single_mcq',
  difficulty: 'Easy',
  subject: 'CS',
  topic: 'Basics',
  options: [
    { id: 'a', text: 'A', isCorrect: true },
    { id: 'b', text: 'B', isCorrect: false },
  ],
  correctAnswer: 'a',
  explanation: 'Because A.',
  positiveMarks: 2,
  negativeMarks: 0.5,
};

describe('Objective Evaluation Engine', () => {
  it('awards positive marks for correct single MCQ', () => {
    const res = evaluateQuestionResponse(baseSnap, 'a', true);
    expect(res.isCorrect).toBe(true);
    expect(res.awardedMarks).toBe(2);
    expect(res.penaltyApplied).toBe(0);
  });

  it('applies negative marking for incorrect single MCQ when enabled', () => {
    const res = evaluateQuestionResponse(baseSnap, 'b', true);
    expect(res.isCorrect).toBe(false);
    expect(res.awardedMarks).toBe(-0.5);
    expect(res.penaltyApplied).toBe(0.5);
  });

  it('does not apply penalty when negative marking is disabled', () => {
    const res = evaluateQuestionResponse(baseSnap, 'b', false);
    expect(res.awardedMarks).toBe(0);
    expect(res.penaltyApplied).toBe(0);
  });

  it('awards 0 for unanswered objective question', () => {
    const res = evaluateQuestionResponse(baseSnap, '', true);
    expect(res.isAnswered).toBe(false);
    expect(res.awardedMarks).toBe(0);
  });

  it('supports partial credit for multiple MCQ without wrong selections', () => {
    const multi: ExamQuestionSnapshot = {
      ...baseSnap,
      type: 'multiple_mcq',
      positiveMarks: 4,
      negativeMarks: 1,
      partialCredit: true,
      correctAnswer: ['a', 'b'],
    };
    const res = evaluateQuestionResponse(multi, ['a'], true);
    expect(res.awardedMarks).toBe(2);
    expect(res.penaltyApplied).toBe(0);
  });

  it('evaluates numerical answers within tolerance', () => {
    const num: ExamQuestionSnapshot = {
      ...baseSnap,
      type: 'numerical',
      correctAnswer: 3.14,
      numericalTolerance: 0.02,
      positiveMarks: 2,
    };
    expect(evaluateQuestionResponse(num, '3.15', false).isCorrect).toBe(true);
    expect(evaluateQuestionResponse(num, '3.50', false).isCorrect).toBe(false);
  });

  it('keeps descriptive questions pending (null marks)', () => {
    const desc: ExamQuestionSnapshot = { ...baseSnap, type: 'descriptive', positiveMarks: 10 };
    const res = evaluateQuestionResponse(desc, 'Detailed written answer', true);
    expect(res.isObjective).toBe(false);
    expect(res.awardedMarks).toBeNull();
  });
});

describe('Grading & Ranking Services', () => {
  it('handles zero denominator safely in percentage calculation', () => {
    expect(calculatePercentage(10, 0)).toBe(0);
    expect(calculatePercentage(45, 50)).toBe(90);
  });

  it('resolves letter grades accurately', () => {
    expect(resolveGrade(92).label).toBe('A+');
    expect(resolveGrade(81).label).toBe('A');
    expect(resolveGrade(35).passStatus).toBe('Fail');
  });

  it('detects overlapping grade scale ranges', () => {
    const bad = validateGradeScaleRanges([
      { label: 'A', minPct: 80, maxPct: 100, gradePoint: 9, passStatus: 'Pass', description: '' },
      { label: 'B', minPct: 70, maxPct: 85, gradePoint: 8, passStatus: 'Pass', description: '' },
    ]);
    expect(bad.valid).toBe(false);
  });

  it('computes weighted grades', () => {
    const res = calculateWeightedGrade([
      { score: 80, maxMarks: 100, weightPct: 70 },
      { score: 100, maxMarks: 100, weightPct: 30 },
    ]);
    expect(res.weightedPct).toBe(86);
  });

  it('computes competition and dense rankings correctly', () => {
    const items = [{ id: '1', s: 90 }, { id: '2', s: 90 }, { id: '3', s: 80 }];
    expect(computeRanks(items, (x) => x.s, 'competition').map((r) => r.rank)).toEqual([1, 1, 3]);
    expect(computeRanks(items, (x) => x.s, 'dense').map((r) => r.rank)).toEqual([1, 1, 2]);
  });
});

describe('Timer, Randomization, Progress & Backup', () => {
  it('calculates effective deadline including extra time', () => {
    const start = '2026-12-21T10:00:00.000Z';
    const dl = calculateEffectiveDeadline(start, 60, 15);
    expect(dl).toBe('2026-12-21T11:15:00.000Z');
    expect(getRemainingSeconds(dl, new Date('2026-12-21T11:00:00.000Z').getTime())).toBe(900);
    expect(isDeadlineExpired(dl, new Date('2026-12-21T11:16:00.000Z').getTime())).toBe(true);
  });

  it('produces deterministic seeded shuffles', () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8];
    expect(seededShuffle(arr, 'POEAGE-SEED')).toEqual(seededShuffle(arr, 'POEAGE-SEED'));
  });

  it('calculates course progress safely without divide by zero', () => {
    expect(calculateCourseProgressPct(0, 0)).toBe(0);
    expect(calculateCourseProgressPct(3, 4)).toBe(75);
  });

  it('rejects invalid backup payloads safely', () => {
    expect(validateBackupPayload({ foo: 'bar' }).valid).toBe(false);
    expect(
      validateBackupPayload({
        app: BRAND_CONFIG.productShortName,
        schemaVersion: BRAND_CONFIG.schemaVersion,
        data: {},
      }).valid
    ).toBe(true);
  });
});
