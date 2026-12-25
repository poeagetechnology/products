import type { GradeBand } from '@/types/erp'

export const DEFAULT_GRADE_SCALE: GradeBand[] = [
  { letter: 'O', gradePoint: 10, minMarks: 90, maxMarks: 100, description: 'Outstanding', isPass: true },
  { letter: 'A+', gradePoint: 9, minMarks: 80, maxMarks: 89, description: 'Excellent', isPass: true },
  { letter: 'A', gradePoint: 8, minMarks: 70, maxMarks: 79, description: 'Very Good', isPass: true },
  { letter: 'B+', gradePoint: 7, minMarks: 60, maxMarks: 69, description: 'Good', isPass: true },
  { letter: 'B', gradePoint: 6, minMarks: 55, maxMarks: 59, description: 'Above Average', isPass: true },
  { letter: 'C', gradePoint: 5, minMarks: 50, maxMarks: 54, description: 'Average / Pass', isPass: true },
  { letter: 'U', gradePoint: 0, minMarks: 0, maxMarks: 49, description: 'Reappearance / Fail', isPass: false },
]

export interface MarkComputationInput {
  internalMarks: number
  externalMarks: number
  practicalMarks?: number
  maxMarks?: number
  minInternalPass?: number
  minExternalPass?: number
  minTotalPass?: number
  isAbsent?: boolean
  isWithheld?: boolean
  isIncomplete?: boolean
  gradeScale?: GradeBand[]
}

export interface MarkComputationOutput {
  totalMarks: number
  percentage: number
  grade: string
  gradePoint: number
  resultStatus: 'Pass' | 'Fail' | 'Absent' | 'Withheld' | 'Incomplete'
}

export function computeWeightedInternal(
  components: Array<{ score: number; maxScore: number; weight: number }>,
): number {
  const validWeight = components.reduce((sum, c) => sum + (c.maxScore > 0 ? c.weight : 0), 0)
  if (validWeight <= 0) return 0
  const weighted = components.reduce((sum, c) => {
    if (c.maxScore <= 0) return sum
    const clamped = Math.max(0, Math.min(c.score, c.maxScore))
    return sum + (clamped / c.maxScore) * c.weight
  }, 0)
  return Number(weighted.toFixed(2))
}

export function computeMarkOutcome(input: MarkComputationInput): MarkComputationOutput {
  const scale = input.gradeScale?.length ? input.gradeScale : DEFAULT_GRADE_SCALE
  const maxMarks = input.maxMarks && input.maxMarks > 0 ? input.maxMarks : 100
  const minTotal = input.minTotalPass ?? 50

  if (input.isWithheld) {
    return { totalMarks: 0, percentage: 0, grade: 'WH', gradePoint: 0, resultStatus: 'Withheld' }
  }
  if (input.isIncomplete) {
    return { totalMarks: 0, percentage: 0, grade: 'INC', gradePoint: 0, resultStatus: 'Incomplete' }
  }
  if (input.isAbsent) {
    return { totalMarks: 0, percentage: 0, grade: 'AB', gradePoint: 0, resultStatus: 'Absent' }
  }

  const internal = Math.max(0, input.internalMarks)
  const external = Math.max(0, input.externalMarks)
  const practical = Math.max(0, input.practicalMarks ?? 0)
  const totalMarks = Math.min(maxMarks, Number((internal + external + practical).toFixed(2)))
  const percentage = Math.round((totalMarks / maxMarks) * 100)

  const failedInternal = input.minInternalPass !== undefined && internal < input.minInternalPass
  const failedExternal = input.minExternalPass !== undefined && external < input.minExternalPass

  if (failedInternal || failedExternal || percentage < minTotal) {
    return { totalMarks, percentage, grade: 'U', gradePoint: 0, resultStatus: 'Fail' }
  }

  const matched =
    scale.find((b) => percentage >= b.minMarks && percentage <= b.maxMarks) ??
    scale[scale.length - 1]

  return {
    totalMarks,
    percentage,
    grade: matched.letter,
    gradePoint: matched.isPass ? matched.gradePoint : 0,
    resultStatus: matched.isPass ? 'Pass' : 'Fail',
  }
}

export interface GpaSubjectEntry {
  credits: number
  gradePoint: number
  isPass: boolean
  isNonCredit?: boolean
  isExempted?: boolean
  isWithheld?: boolean
}

export function calculateSGPA(entries: GpaSubjectEntry[]): number | null {
  const applicable = entries.filter(
    (e) => !e.isNonCredit && !e.isExempted && !e.isWithheld && e.credits > 0,
  )
  const totalCredits = applicable.reduce((sum, e) => sum + e.credits, 0)
  if (totalCredits <= 0) return null
  const weightedSum = applicable.reduce((sum, e) => sum + e.credits * e.gradePoint, 0)
  return Number((weightedSum / totalCredits).toFixed(2))
}

export function calculateCGPA(
  entries: Array<GpaSubjectEntry & { subjectCode: string; attempt: number }>,
  replaceOnRepeat = true,
): number | null {
  let effective: GpaSubjectEntry[]
  if (replaceOnRepeat) {
    const latestBySubject = new Map<string, GpaSubjectEntry & { attempt: number }>()
    for (const entry of entries) {
      const prev = latestBySubject.get(entry.subjectCode)
      if (!prev || entry.attempt >= prev.attempt) {
        latestBySubject.set(entry.subjectCode, entry)
      }
    }
    effective = Array.from(latestBySubject.values())
  } else {
    effective = entries
  }
  return calculateSGPA(effective)
}

export function calculateEarnedCredits(entries: GpaSubjectEntry[]): number {
  return entries
    .filter((e) => e.isPass && !e.isNonCredit && !e.isWithheld && e.credits > 0)
    .reduce((sum, e) => sum + e.credits, 0)
}

export function shouldCreateArrear(resultStatus: string): boolean {
  return resultStatus === 'Fail' || resultStatus === 'Absent'
}
