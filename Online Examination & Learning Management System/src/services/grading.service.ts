import type { GradeScaleItem } from '@/types/models';
import { roundNumber } from '@/utils';

export const DEFAULT_GRADE_SCALE: GradeScaleItem[] = [
  { label: 'A+', minPct: 90, maxPct: 100, gradePoint: 10, passStatus: 'Pass', description: 'Outstanding' },
  { label: 'A', minPct: 80, maxPct: 89.99, gradePoint: 9, passStatus: 'Pass', description: 'Excellent' },
  { label: 'B+', minPct: 70, maxPct: 79.99, gradePoint: 8, passStatus: 'Pass', description: 'Very Good' },
  { label: 'B', minPct: 60, maxPct: 69.99, gradePoint: 7, passStatus: 'Pass', description: 'Good' },
  { label: 'C', minPct: 50, maxPct: 59.99, gradePoint: 6, passStatus: 'Pass', description: 'Satisfactory' },
  { label: 'D', minPct: 40, maxPct: 49.99, gradePoint: 5, passStatus: 'Pass', description: 'Pass' },
  { label: 'F', minPct: 0, maxPct: 39.99, gradePoint: 0, passStatus: 'Fail', description: 'Needs Improvement' },
];

export function calculatePercentage(obtained: number, maxMarks: number): number {
  if (!Number.isFinite(maxMarks) || maxMarks <= 0) return 0;
  return roundNumber((obtained / maxMarks) * 100, 2);
}

export function resolveGrade(
  percentage: number,
  scale: GradeScaleItem[] = DEFAULT_GRADE_SCALE
): GradeScaleItem {
  const pct = Math.max(0, Math.min(100, percentage));
  const sorted = [...scale].sort((a, b) => b.minPct - a.minPct);
  const found = sorted.find((item) => pct >= item.minPct && pct <= item.maxPct + 0.009);
  if (found) return found;
  return sorted[sorted.length - 1] ?? DEFAULT_GRADE_SCALE[DEFAULT_GRADE_SCALE.length - 1];
}

export function validateGradeScaleRanges(items: GradeScaleItem[]): { valid: boolean; error?: string } {
  const sorted = [...items].sort((a, b) => a.minPct - b.minPct);
  for (let i = 0; i < sorted.length; i++) {
    if (sorted[i].minPct > sorted[i].maxPct) {
      return { valid: false, error: `Grade ${sorted[i].label} has min% greater than max%.` };
    }
    if (i > 0 && sorted[i].minPct <= sorted[i - 1].maxPct) {
      return {
        valid: false,
        error: `Overlapping grade ranges between ${sorted[i - 1].label} and ${sorted[i].label}.`,
      };
    }
  }
  return { valid: true };
}

export function calculateWeightedGrade(
  components: Array<{ score: number | null; maxMarks: number; weightPct: number; ignoreIfNull?: boolean }>
): { weightedPct: number; totalWeightApplied: number } {
  let weightedSum = 0;
  let totalWeight = 0;
  for (const c of components) {
    if (c.weightPct <= 0 || c.maxMarks <= 0) continue;
    if (c.score === null || c.score === undefined) {
      if (c.ignoreIfNull) continue;
      totalWeight += c.weightPct;
      continue;
    }
    const pct = (c.score / c.maxMarks) * 100;
    weightedSum += pct * (c.weightPct / 100);
    totalWeight += c.weightPct;
  }
  if (totalWeight <= 0) return { weightedPct: 0, totalWeightApplied: 0 };
  const normalized = (weightedSum / (totalWeight / 100));
  return { weightedPct: roundNumber(normalized, 2), totalWeightApplied: roundNumber(totalWeight, 2) };
}

export interface RankEntry<T> {
  item: T;
  score: number;
  rank: number;
}

export function computeRanks<T>(
  items: T[],
  getScore: (item: T) => number,
  policy: 'competition' | 'dense' = 'competition'
): RankEntry<T>[] {
  const sorted = [...items].sort((a, b) => getScore(b) - getScore(a));
  const result: RankEntry<T>[] = [];
  let prevScore: number | null = null;
  let rank = 0;

  sorted.forEach((item, index) => {
    const score = getScore(item);
    if (prevScore === null || score !== prevScore) {
      rank = policy === 'competition' ? index + 1 : rank + 1;
      prevScore = score;
    }
    result.push({ item, score, rank });
  });
  return result;
}
