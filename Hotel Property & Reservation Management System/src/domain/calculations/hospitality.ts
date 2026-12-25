import type {
  Room,
  RoomBlock,
  RoomType,
  Reservation,
  Stay,
  RatePlan,
  SeasonalRate,
  NightlyRateSnapshot,
  DerivedRoomStatus,
  FolioCharge,
  Payment,
} from '@/types/models';
import { eachDateBetween, intervalsOverlap, roundCurrency, toPaise, fromPaise } from '@/utils/format';

export const BLOCKING_RESERVATION_STATUSES = new Set([
  'confirmed',
  'room_assigned',
  'checked_in',
  'tentative',
]);

export const ACTIVE_OCCUPANCY_STATUSES = new Set(['checked_in']);

/**
 * Derive authoritative display status for a room from physical/HK/maintenance/stay/reservation state.
 */
export function deriveRoomStatus(
  room: Room,
  activeStays: Stay[],
  todayReservations: Reservation[],
  activeBlocks: RoomBlock[],
  businessDate: string
): {
  status: DerivedRoomStatus;
  activeStay?: Stay;
  arrivalReservation?: Reservation;
  activeBlock?: RoomBlock;
} {
  const activeBlock = activeBlocks.find(
    (b) =>
      b.roomId === room.id &&
      b.status === 'active' &&
      intervalsOverlap(businessDate, nextDay(businessDate), b.startDate, b.endDate)
  );
  if (activeBlock?.blockType === 'out_of_order' || room.maintenanceStatus === 'out_of_order') {
    return { status: 'out_of_order', activeBlock };
  }
  if (activeBlock?.blockType === 'out_of_service' || room.maintenanceStatus === 'out_of_service') {
    return { status: 'out_of_service', activeBlock };
  }

  const activeStay = activeStays.find((s) => s.roomId === room.id && s.status === 'active');
  if (activeStay) {
    return { status: 'occupied', activeStay };
  }

  const arrivalReservation = todayReservations.find(
    (r) =>
      r.assignedRoomId === room.id &&
      (r.status === 'confirmed' || r.status === 'room_assigned') &&
      r.checkInDate <= businessDate &&
      r.checkOutDate > businessDate
  );
  if (arrivalReservation) {
    return { status: 'reserved', arrivalReservation };
  }

  if (room.housekeepingStatus === 'cleaning_in_progress') {
    return { status: 'cleaning' };
  }
  if (room.housekeepingStatus === 'inspection_pending') {
    return { status: 'inspection_pending' };
  }
  if (room.housekeepingStatus === 'dirty') {
    return { status: 'vacant_dirty' };
  }
  return { status: 'vacant_clean' };
}

function nextDay(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00');
  d.setDate(d.getDate() + 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Checks whether a specific room has an overlapping reservation or active block
 * for the arrival-inclusive / departure-exclusive range [checkInDate, checkOutDate).
 */
export function hasRoomConflict(
  roomId: string,
  checkInDate: string,
  checkOutDate: string,
  reservations: Reservation[],
  roomBlocks: RoomBlock[],
  excludeReservationId?: string
): { conflict: boolean; reason?: string; ref?: string } {
  for (const r of reservations) {
    if (r.id === excludeReservationId) continue;
    if (r.assignedRoomId !== roomId) continue;
    if (!BLOCKING_RESERVATION_STATUSES.has(r.status)) continue;
    if (intervalsOverlap(checkInDate, checkOutDate, r.checkInDate, r.checkOutDate)) {
      return {
        conflict: true,
        reason: `Overlaps with reservation ${r.referenceNumber} (${r.guestName})`,
        ref: r.referenceNumber,
      };
    }
  }

  for (const b of roomBlocks) {
    if (b.roomId !== roomId || b.status !== 'active') continue;
    if (intervalsOverlap(checkInDate, checkOutDate, b.startDate, b.endDate)) {
      return {
        conflict: true,
        reason: `Room blocked (${b.blockType.replace(/_/g, ' ')}): ${b.reason}`,
        ref: b.referenceNumber,
      };
    }
  }

  return { conflict: false };
}

/**
 * Calculates available room count for a given roomType over [checkInDate, checkOutDate).
 */
export function getAvailableRoomCount(
  roomTypeId: string,
  checkInDate: string,
  checkOutDate: string,
  rooms: Room[],
  reservations: Reservation[],
  roomBlocks: RoomBlock[],
  excludeReservationId?: string
): { totalRooms: number; blockedCount: number; reservedCount: number; availableCount: number; availableRoomIds: string[] } {
  const typeRooms = rooms.filter((r) => r.roomTypeId === roomTypeId && r.status === 'active');
  const blockedRoomIds = new Set<string>();
  for (const b of roomBlocks) {
    if (b.status !== 'active') continue;
    if (!typeRooms.some((tr) => tr.id === b.roomId)) continue;
    if (intervalsOverlap(checkInDate, checkOutDate, b.startDate, b.endDate)) {
      blockedRoomIds.add(b.roomId);
    }
  }

  const assignedConflictIds = new Set<string>();
  let unassignedCount = 0;

  for (const r of reservations) {
    if (r.id === excludeReservationId) continue;
    if (r.roomTypeId !== roomTypeId) continue;
    if (!BLOCKING_RESERVATION_STATUSES.has(r.status)) continue;
    if (!intervalsOverlap(checkInDate, checkOutDate, r.checkInDate, r.checkOutDate)) continue;
    if (r.assignedRoomId && typeRooms.some((tr) => tr.id === r.assignedRoomId)) {
      assignedConflictIds.add(r.assignedRoomId);
    } else {
      unassignedCount += Math.max(1, r.roomsCount);
    }
  }

  const availableRoomIds = typeRooms
    .filter((tr) => !blockedRoomIds.has(tr.id) && !assignedConflictIds.has(tr.id))
    .map((tr) => tr.id);

  const rawAvailable = availableRoomIds.length - unassignedCount;
  return {
    totalRooms: typeRooms.length,
    blockedCount: blockedRoomIds.size,
    reservedCount: assignedConflictIds.size + unassignedCount,
    availableCount: Math.max(0, rawAvailable),
    availableRoomIds,
  };
}

/**
 * Resolves nightly rate breakdown using documented precedence:
 * RoomType baseRate -> Highest-priority matching SeasonalRate -> RatePlan modifier -> Extra adult charge.
 */
export function calculateNightlyRates(
  roomType: RoomType,
  ratePlan: RatePlan | undefined,
  seasonalRates: SeasonalRate[],
  checkInDate: string,
  checkOutDate: string,
  adults: number,
  taxRate = 12
): {
  nightlyRates: NightlyRateSnapshot[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  nights: number;
} {
  const dates = eachDateBetween(checkInDate, checkOutDate);
  const extraAdults = Math.max(0, adults - roomType.defaultOccupancy);
  const extraGuestFee = extraAdults * (ratePlan?.extraGuestAmount ?? roomType.extraGuestRate);
  const planModifier = ratePlan ? ratePlan.modifierPercent : 0;

  const nightlyRates: NightlyRateSnapshot[] = dates.map((date) => {
    const matchingSeasons = seasonalRates
      .filter(
        (s) =>
          s.status === 'active' &&
          s.propertyId === roomType.propertyId &&
          date >= s.startDate &&
          date <= s.endDate &&
          (s.roomTypeIds.length === 0 || s.roomTypeIds.includes(roomType.id))
      )
      .sort((a, b) => b.priority - a.priority);

    const activeSeason = matchingSeasons[0];
    const seasonAdjPercent = activeSeason ? activeSeason.adjustmentPercent : 0;
    const afterSeason = roomType.baseRate * (1 + seasonAdjPercent / 100);
    const afterPlan = afterSeason * (1 + planModifier / 100);
    const effectiveRate = roundCurrency(afterPlan + extraGuestFee);
    const seasonalAdjustment = roundCurrency(effectiveRate - roomType.baseRate);

    return {
      date,
      baseRate: roomType.baseRate,
      seasonalAdjustment,
      effectiveRate,
      ratePlanId: ratePlan?.id,
      ruleName: activeSeason ? `${activeSeason.name} (${seasonAdjPercent >= 0 ? '+' : ''}${seasonAdjPercent}%)` : ratePlan?.name ?? 'Base Rate',
    };
  });

  const subtotalPaise = nightlyRates.reduce((sum, n) => sum + toPaise(n.effectiveRate), 0);
  const taxPaise = Math.round(subtotalPaise * (taxRate / 100));
  const totalPaise = subtotalPaise + taxPaise;

  return {
    nightlyRates,
    subtotal: fromPaise(subtotalPaise),
    taxAmount: fromPaise(taxPaise),
    totalAmount: fromPaise(totalPaise),
    nights: dates.length,
  };
}

/**
 * Centralized Folio Balance computation using integer paise arithmetic.
 */
export function computeFolioTotals(
  charges: FolioCharge[],
  payments: Payment[],
  appliedDepositsTotal = 0
): {
  totalCharges: number;
  totalCredits: number;
  totalPayments: number;
  appliedDeposits: number;
  balance: number;
} {
  let chargesPaise = 0;
  let creditsPaise = 0;

  for (const c of charges) {
    if (c.isCredit) {
      creditsPaise += toPaise(c.totalAmount);
    } else {
      chargesPaise += toPaise(c.totalAmount);
    }
  }

  let paymentsPaise = 0;
  for (const p of payments) {
    if (p.paymentType === 'payment') {
      paymentsPaise += toPaise(p.amount);
    } else if (p.paymentType === 'refund') {
      paymentsPaise -= toPaise(p.amount);
    }
  }

  const depositsPaise = toPaise(appliedDepositsTotal);
  const balancePaise = chargesPaise - creditsPaise - paymentsPaise - depositsPaise;

  return {
    totalCharges: fromPaise(chargesPaise),
    totalCredits: fromPaise(creditsPaise),
    totalPayments: fromPaise(Math.max(0, paymentsPaise)),
    appliedDeposits: fromPaise(depositsPaise),
    balance: fromPaise(balancePaise),
  };
}

/**
 * Centralized Hospitality KPI Formulas (safe against division-by-zero).
 */
export function calculateHospitalityKPIs(params: {
  availableRoomNights: number;
  soldRoomNights: number;
  roomRevenue: number;
  completedStaysCount: number;
  completedStayNights: number;
  cancelledReservationsCount: number;
  totalReservationsCount: number;
  confirmedValue: number;
  confirmedCount: number;
}) {
  const {
    availableRoomNights,
    soldRoomNights,
    roomRevenue,
    completedStaysCount,
    completedStayNights,
    cancelledReservationsCount,
    totalReservationsCount,
    confirmedValue,
    confirmedCount,
  } = params;

  const occupancyRate =
    availableRoomNights > 0 ? roundCurrency((soldRoomNights / availableRoomNights) * 100) : 0;
  const adr = soldRoomNights > 0 ? roundCurrency(roomRevenue / soldRoomNights) : 0;
  const revPar = availableRoomNights > 0 ? roundCurrency(roomRevenue / availableRoomNights) : 0;
  const alos =
    completedStaysCount > 0 ? roundCurrency(completedStayNights / completedStaysCount) : 0;
  const cancellationRate =
    totalReservationsCount > 0
      ? roundCurrency((cancelledReservationsCount / totalReservationsCount) * 100)
      : 0;
  const abv = confirmedCount > 0 ? roundCurrency(confirmedValue / confirmedCount) : 0;

  return { occupancyRate, adr, revPar, alos, cancellationRate, abv };
}

/**
 * Cashier Session expected closing cash & variance.
 */
export function calculateCashierReconciliation(params: {
  openingCash: number;
  cashReceipts: number;
  cashRefunds: number;
  cashExpenses: number;
  countedClosingCash?: number;
}) {
  const expectedPaise =
    toPaise(params.openingCash) +
    toPaise(params.cashReceipts) -
    toPaise(params.cashRefunds) -
    toPaise(params.cashExpenses);
  const expectedClosingCash = fromPaise(expectedPaise);
  const variance =
    params.countedClosingCash !== undefined
      ? fromPaise(toPaise(params.countedClosingCash) - expectedPaise)
      : undefined;
  return { expectedClosingCash, variance };
}

/**
 * Payroll calculation helper.
 */
export function calculatePayrollTotals(params: {
  basicSalary: number;
  allowances: number;
  unpaidLeaveDeduction: number;
  otherDeductions: number;
}) {
  const grossPaise = toPaise(params.basicSalary) + toPaise(params.allowances);
  const deductPaise = toPaise(params.unpaidLeaveDeduction) + toPaise(params.otherDeductions);
  return {
    grossPay: fromPaise(grossPaise),
    netPay: fromPaise(Math.max(0, grossPaise - deductPaise)),
  };
}
