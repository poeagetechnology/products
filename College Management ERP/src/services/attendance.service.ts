import type { AttendanceStatus } from '@/types/erp'

export interface AttendanceCalculationOptions {
  countOnDutyAsPresent?: boolean
  countApprovedLeaveAsPresent?: boolean
  countMedicalLeaveAsPresent?: boolean
  countLateAsPresent?: boolean
}

const DEFAULT_OPTS: Required<AttendanceCalculationOptions> = {
  countOnDutyAsPresent: true,
  countApprovedLeaveAsPresent: false,
  countMedicalLeaveAsPresent: true,
  countLateAsPresent: true,
}

export function isEligiblePresentStatus(
  status: AttendanceStatus,
  options?: AttendanceCalculationOptions,
): boolean {
  const opts = { ...DEFAULT_OPTS, ...options }
  switch (status) {
    case 'Present':
      return true
    case 'On Duty':
      return opts.countOnDutyAsPresent
    case 'Approved Leave':
      return opts.countApprovedLeaveAsPresent
    case 'Medical Leave':
      return opts.countMedicalLeaveAsPresent
    case 'Late':
      return opts.countLateAsPresent
    case 'Absent':
    case 'Not Marked':
    default:
      return false
  }
}

export function calculateAttendancePercentage(
  statuses: AttendanceStatus[],
  options?: AttendanceCalculationOptions,
): number | null {
  const conducted = statuses.filter((s) => s !== 'Not Marked')
  if (conducted.length === 0) return null
  const attended = conducted.filter((s) => isEligiblePresentStatus(s, options)).length
  return Number(((attended / conducted.length) * 100).toFixed(2))
}

export function isAttendanceShortage(
  percentage: number | null,
  threshold = 75,
): boolean {
  if (percentage === null) return false
  return percentage < threshold
}

export function sessionsNeededToReachThreshold(
  attended: number,
  conducted: number,
  threshold = 75,
): number {
  if (threshold <= 0 || threshold >= 100) return 0
  if (conducted === 0) return 0
  const currentPct = (attended / conducted) * 100
  if (currentPct >= threshold) return 0
  const t = threshold / 100
  const needed = Math.ceil((t * conducted - attended) / (1 - t))
  return Math.max(0, needed)
}

export function hasDuplicateAttendanceSession(
  existing: Array<{ sectionId: string; subjectId: string; date: string; period: number; status: string }>,
  candidate: { sectionId: string; subjectId: string; date: string; period: number },
): boolean {
  return existing.some(
    (s) =>
      s.status !== 'Cancelled' &&
      s.sectionId === candidate.sectionId &&
      s.subjectId === candidate.subjectId &&
      s.date === candidate.date &&
      s.period === candidate.period,
  )
}
