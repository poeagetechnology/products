import type { Artist, CrewAssignment, EquipmentReservation, LocationReservation, ProductionMilestone, ShootDay } from '@/database/schema';

export function datesOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  return startA <= endB && startB <= endA;
}

export function hasArtistConflict(
  artist: Artist,
  targetDate: string,
  otherShootDays: ShootDay[],
  currentShootDayId?: string
): string | null {
  if (artist.unavailableDates.includes(targetDate)) {
    return `${artist.name} is marked unavailable on ${targetDate}.`;
  }
  const clash = otherShootDays.find(
    (sd) =>
      sd.id !== currentShootDayId &&
      sd.status !== 'Cancelled' &&
      sd.date === targetDate &&
      sd.artistIds.includes(artist.id)
  );
  if (clash) {
    return `${artist.name} is already scheduled on ${clash.ref} (${targetDate}).`;
  }
  return null;
}

export function hasCrewConflict(
  crewMemberId: string,
  startDate: string,
  endDate: string,
  existing: CrewAssignment[],
  ignoreId?: string
): CrewAssignment | null {
  return (
    existing.find(
      (a) =>
        a.id !== ignoreId &&
        a.crewMemberId === crewMemberId &&
        a.status !== 'Released' &&
        datesOverlap(startDate, endDate, a.startDate, a.endDate)
    ) || null
  );
}

export function hasLocationOverlap(
  locationId: string,
  date: string,
  startTime: string,
  endTime: string,
  existing: LocationReservation[],
  ignoreId?: string
): LocationReservation | null {
  return (
    existing.find(
      (r) =>
        r.id !== ignoreId &&
        r.locationId === locationId &&
        r.date === date &&
        r.status !== 'Cancelled' &&
        datesOverlap(startTime, endTime, r.startTime, r.endTime)
    ) || null
  );
}

export function hasEquipmentConflict(
  equipmentId: string,
  startDate: string,
  endDate: string,
  existing: EquipmentReservation[],
  ignoreId?: string
): EquipmentReservation | null {
  return (
    existing.find(
      (r) =>
        r.id !== ignoreId &&
        r.equipmentId === equipmentId &&
        r.status !== 'Returned' &&
        r.status !== 'Cancelled' &&
        datesOverlap(startDate, endDate, r.startDate, r.endDate)
    ) || null
  );
}

export function hasCircularDependency(
  milestoneId: string,
  newDependsOnIds: string[],
  allMilestones: ProductionMilestone[]
): boolean {
  const byId = new Map(allMilestones.map((m) => [m.id, m]));
  const visited = new Set<string>();
  const stack = [...newDependsOnIds];
  while (stack.length > 0) {
    const curr = stack.pop()!;
    if (curr === milestoneId) return true;
    if (visited.has(curr)) continue;
    visited.add(curr);
    const node = byId.get(curr);
    if (node) {
      for (const dep of node.dependsOnIds) stack.push(dep);
    }
  }
  return false;
}

export function calculateShootDayDurationMinutes(scenes: { estimatedMinutes: number }[]): number {
  return scenes.reduce((sum, s) => sum + (s.estimatedMinutes || 0), 0);
}

export function formatEighths(eighths: number): string {
  const whole = Math.floor(eighths / 8);
  const rem = eighths % 8;
  if (whole === 0) return `${rem}/8`;
  if (rem === 0) return `${whole}`;
  return `${whole} ${rem}/8`;
}
