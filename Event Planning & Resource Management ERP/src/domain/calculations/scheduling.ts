import type {
  Equipment, ResourceReservation, MaintenanceRecord,
  VenueReservation, CrewAssignment, EventRecord,
} from '@/types/erp';

/**
 * Adjacent intervals (endA === startB) do NOT overlap unless buffers push them together.
 */
export function intervalsOverlap(
  startA: string | Date,
  endA: string | Date,
  startB: string | Date,
  endB: string | Date,
): boolean {
  const sA = new Date(startA).getTime();
  const eA = new Date(endA).getTime();
  const sB = new Date(startB).getTime();
  const eB = new Date(endB).getTime();
  if (!Number.isFinite(sA) || !Number.isFinite(eA) || !Number.isFinite(sB) || !Number.isFinite(eB)) {
    return false;
  }
  return sA < eB && sB < eA;
}

/** Add buffer hours around an interval */
export function expandInterval(startISO: string, endISO: string, setupBufferHours = 0, returnBufferHours = 0) {
  const s = new Date(startISO).getTime() - setupBufferHours * 3600 * 1000;
  const e = new Date(endISO).getTime() + returnBufferHours * 3600 * 1000;
  return { start: new Date(s), end: new Date(e) };
}

/**
 * Peak concurrent reserved quantity for a given equipment item within a requested interval.
 */
export function calculateEquipmentAvailability(
  equipment: Equipment,
  reservations: ResourceReservation[],
  maintenanceRecords: MaintenanceRecord[],
  windowStart: string,
  windowEnd: string,
  excludeReservationId?: string,
): {
  serviceableQty: number;
  maintenanceQty: number;
  peakCommittedQty: number;
  tentativeQty: number;
  availableQty: number;
  conflictingReservations: ResourceReservation[];
} {
  const activeMaint = maintenanceRecords.filter(
    (m) =>
      m.equipmentId === equipment.id &&
      ['Scheduled', 'In Progress', 'Awaiting Parts'].includes(m.status) &&
      intervalsOverlap(windowStart, windowEnd, m.scheduledStart, m.expectedCompletion),
  );
  const maintenanceQty = activeMaint.reduce((s, m) => s + m.quantityAffected, 0);

  const relevant = reservations.filter((r) => {
    if (r.equipmentId !== equipment.id) return false;
    if (excludeReservationId && r.id === excludeReservationId) return false;
    if (['Cancelled', 'Returned'].includes(r.status)) return false;
    const expanded = expandInterval(r.startDate, r.endDate, r.setupBufferHours, r.returnBufferHours);
    return intervalsOverlap(windowStart, windowEnd, expanded.start, expanded.end);
  });

  const committed = relevant.filter((r) => ['Confirmed', 'Partially Allocated', 'Dispatched'].includes(r.status));
  const tentative = relevant.filter((r) => ['Requested', 'Tentative'].includes(r.status));

  // Sweep-line peak concurrent committed qty
  const events: { t: number; delta: number }[] = [];
  for (const r of committed) {
    const exp = expandInterval(r.startDate, r.endDate, r.setupBufferHours, r.returnBufferHours);
    events.push({ t: exp.start.getTime(), delta: r.allocatedQty || r.requestedQty });
    events.push({ t: exp.end.getTime(), delta: -(r.allocatedQty || r.requestedQty) });
  }
  events.sort((a, b) => a.t - b.t || a.delta - b.delta);

  let current = 0;
  let peakCommittedQty = 0;
  for (const ev of events) {
    current += ev.delta;
    if (current > peakCommittedQty) peakCommittedQty = current;
  }

  const tentativeQty = tentative.reduce((s, r) => s + r.requestedQty, 0);
  const effectiveServiceable = Math.max(0, equipment.serviceableQuantity - maintenanceQty);
  const availableQty = Math.max(0, effectiveServiceable - peakCommittedQty);

  return {
    serviceableQty: equipment.serviceableQuantity,
    maintenanceQty,
    peakCommittedQty,
    tentativeQty,
    availableQty,
    conflictingReservations: committed,
  };
}

/** Detect venue reservation overlaps using the full occupation window (setupStart -> dismantleEnd) */
export function detectVenueConflicts(
  candidate: Pick<VenueReservation, 'venueId' | 'spaceName' | 'setupStart' | 'dismantleEnd'>,
  existing: VenueReservation[],
  excludeId?: string,
): VenueReservation[] {
  return existing.filter((r) => {
    if (excludeId && r.id === excludeId) return false;
    if (r.venueId !== candidate.venueId) return false;
    if (r.spaceName !== candidate.spaceName) return false;
    if (['Cancelled', 'Released', 'Completed'].includes(r.status)) return false;
    return intervalsOverlap(candidate.setupStart, candidate.dismantleEnd, r.setupStart, r.dismantleEnd);
  });
}

/** Detect overlapping crew shift assignments */
export function detectCrewConflicts(
  candidate: Pick<CrewAssignment, 'personId' | 'personType' | 'shiftStart' | 'shiftEnd'>,
  existing: CrewAssignment[],
  excludeId?: string,
): CrewAssignment[] {
  return existing.filter((a) => {
    if (excludeId && a.id === excludeId) return false;
    if (a.personId !== candidate.personId || a.personType !== candidate.personType) return false;
    if (['Cancelled', 'Absent', 'Completed'].includes(a.status)) return false;
    return intervalsOverlap(candidate.shiftStart, candidate.shiftEnd, a.shiftStart, a.shiftEnd);
  });
}

/** Calculate working hours handling overnight shifts accurately */
export function calculateShiftHours(checkInISO: string, checkOutISO: string, breakMinutes = 0): number {
  const start = new Date(checkInISO).getTime();
  let end = new Date(checkOutISO).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return 0;
  // If checkout time appears before checkin (e.g. overnight), add 24h
  if (end < start) {
    end += 24 * 3600 * 1000;
  }
  const diffMin = Math.max(0, (end - start) / 60000 - Math.max(0, breakMinutes));
  return Number((diffMin / 60).toFixed(2));
}

/** Calculate weighted event readiness percentage */
export function calculateEventReadiness(event: Pick<EventRecord, 'readinessChecklist'>): number {
  if (!event.readinessChecklist || event.readinessChecklist.length === 0) return 0;
  const totalWeight = event.readinessChecklist.reduce((s, item) => s + item.weight, 0);
  if (totalWeight <= 0) return 0;
  const completedWeight = event.readinessChecklist
    .filter((i) => i.completed)
    .reduce((s, item) => s + item.weight, 0);
  return Math.round((completedWeight / totalWeight) * 100);
}

/** Check if an event has mandatory readiness items incomplete */
export function getIncompleteReadinessItems(event: Pick<EventRecord, 'readinessChecklist'>): string[] {
  return (event.readinessChecklist || []).filter((i) => !i.completed).map((i) => i.label);
}

/** Calculate dispatch reconciliation status */
export function reconcileDispatchItem(item: {
  dispatchedQty: number;
  returnedGoodQty: number;
  returnedDamagedQty: number;
  missingQty: number;
}): {
  accountedQty: number;
  outstandingQty: number;
  isFullyReconciled: boolean;
} {
  const accountedQty = item.returnedGoodQty + item.returnedDamagedQty + item.missingQty;
  const outstandingQty = Math.max(0, item.dispatchedQty - accountedQty);
  return {
    accountedQty,
    outstandingQty,
    isFullyReconciled: outstandingQty === 0 && accountedQty === item.dispatchedQty,
  };
}
