export interface ScheduleSlotCandidate {
  id?: string
  day: string
  period: number
  facultyId: string
  roomNo: string
  sectionId: string
  status?: string
}

export interface ConflictReport {
  hasConflict: boolean
  reasons: string[]
}

export function detectTimetableConflicts(
  existing: ScheduleSlotCandidate[],
  candidate: ScheduleSlotCandidate,
): ConflictReport {
  const reasons: string[] = []
  for (const slot of existing) {
    if (slot.status === 'Cancelled') continue
    if (candidate.id && slot.id === candidate.id) continue
    if (slot.day !== candidate.day || slot.period !== candidate.period) continue

    if (slot.facultyId === candidate.facultyId) {
      reasons.push(`Faculty conflict on ${candidate.day}, Period ${candidate.period}`)
    }
    if (slot.roomNo.toLowerCase() === candidate.roomNo.toLowerCase()) {
      reasons.push(`Room ${candidate.roomNo} is already booked on ${candidate.day}, Period ${candidate.period}`)
    }
    if (slot.sectionId === candidate.sectionId) {
      reasons.push(`Section already has a class on ${candidate.day}, Period ${candidate.period}`)
    }
  }
  return { hasConflict: reasons.length > 0, reasons: Array.from(new Set(reasons)) }
}

export function detectExamConflicts(
  existing: Array<{ id?: string; date: string; startTime: string; roomNo: string; semester: number; departmentId: string; status?: string }>,
  candidate: { id?: string; date: string; startTime: string; roomNo: string; semester: number; departmentId: string },
): ConflictReport {
  const reasons: string[] = []
  for (const ex of existing) {
    if (ex.status === 'Cancelled') continue
    if (candidate.id && ex.id === candidate.id) continue
    if (ex.date !== candidate.date || ex.startTime !== candidate.startTime) continue

    if (ex.roomNo.toLowerCase() === candidate.roomNo.toLowerCase()) {
      reasons.push(`Exam hall ${candidate.roomNo} conflict on ${candidate.date} at ${candidate.startTime}`)
    }
    if (ex.departmentId === candidate.departmentId && ex.semester === candidate.semester) {
      reasons.push(`Students in this department & semester already have an exam at ${candidate.startTime}`)
    }
  }
  return { hasConflict: reasons.length > 0, reasons: Array.from(new Set(reasons)) }
}
