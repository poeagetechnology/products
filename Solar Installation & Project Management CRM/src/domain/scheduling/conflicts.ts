import type { Appointment } from '@/types/entities';

function timeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export interface ConflictResult {
  hasConflict: boolean;
  reasons: string[];
}

export function detectAppointmentConflicts(
  candidate: Pick<Appointment, 'id' | 'date' | 'startTime' | 'endTime' | 'teamId' | 'employeeIds'>,
  existing: Appointment[],
  workingHours = { start: '09:00', end: '18:00' }
): ConflictResult {
  const reasons: string[] = [];
  const start = timeToMinutes(candidate.startTime);
  const end = timeToMinutes(candidate.endTime);

  if (end <= start) {
    reasons.push('End time must be after start time.');
  }

  const workStart = timeToMinutes(workingHours.start);
  const workEnd = timeToMinutes(workingHours.end);
  if (start < workStart || end > workEnd) {
    reasons.push(`Appointment falls outside working hours (${workingHours.start}–${workingHours.end}).`);
  }

  for (const appt of existing) {
    if (appt.id === candidate.id) continue;
    if (appt.status === 'Cancelled') continue;
    if (appt.date !== candidate.date) continue;

    const otherStart = timeToMinutes(appt.startTime);
    const otherEnd = timeToMinutes(appt.endTime);
    const overlaps = start < otherEnd && end > otherStart;
    if (!overlaps) continue;

    if (candidate.teamId && appt.teamId && candidate.teamId === appt.teamId) {
      reasons.push(`Team overlap with "${appt.title}" (${appt.startTime}–${appt.endTime}).`);
    }

    const sharedEmployee = candidate.employeeIds.find((id) => appt.employeeIds.includes(id));
    if (sharedEmployee) {
      reasons.push(`Assigned employee conflict with "${appt.title}" (${appt.startTime}–${appt.endTime}).`);
    }
  }

  return {
    hasConflict: reasons.length > 0,
    reasons,
  };
}
