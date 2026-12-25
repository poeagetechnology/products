import type {
  Booking,
  BookingHold,
  RoomReservation,
  MaintenanceRecord,
  FunctionChecklistItem,
  SecurityDeposit,
  Invoice,
  CustomerPayment,
  UtilityReading,
  SpecialDate,
  HallTariff,
  BookingPackage,
  BookingSession,
} from '@/types/models';

// ---------------------------------------------------------------------------
// 1. INTERVAL OVERLAP & AVAILABILITY LOGIC
// ---------------------------------------------------------------------------

/** Returns true if [aStart, aEnd) overlaps with [bStart, bEnd) */
export function intervalsOverlap(
  aStart: string | number,
  aEnd: string | number,
  bStart: string | number,
  bEnd: string | number
): boolean {
  const as = typeof aStart === 'string' ? new Date(aStart).getTime() : aStart;
  const ae = typeof aEnd === 'string' ? new Date(aEnd).getTime() : aEnd;
  const bs = typeof bStart === 'string' ? new Date(bStart).getTime() : bStart;
  const be = typeof bEnd === 'string' ? new Date(bEnd).getTime() : bEnd;
  if ([as, ae, bs, be].some((n) => Number.isNaN(n))) return false;
  return as < be && bs < ae;
}

const NON_BLOCKING_BOOKING_STATUSES = new Set(['Draft', 'Cancelled', 'Archived']);

/** Returns true if a tentative hold is still active (not expired/released/converted/cancelled) */
export function isHoldActive(hold: BookingHold, nowISO = new Date().toISOString()): boolean {
  if (!['Active Hold', 'Awaiting Advance', 'Extended'].includes(hold.status)) return false;
  return new Date(hold.expiresAt).getTime() > new Date(nowISO).getTime();
}

export interface ConflictResult {
  hasConflict: boolean;
  status:
    | 'Available'
    | 'Tentative Hold'
    | 'Confirmed Booking Conflict'
    | 'Maintenance Block';
  conflictingBookingRefs: string[];
  conflictingHoldRefs: string[];
  conflictingMaintenanceRefs: string[];
}

export function checkHallAvailability(params: {
  hallId: string;
  intervalStart: string;
  intervalEnd: string;
  bookings: Booking[];
  holds: BookingHold[];
  maintenance: MaintenanceRecord[];
  excludeBookingId?: string;
  nowISO?: string;
}): ConflictResult {
  const { hallId, intervalStart, intervalEnd, bookings, holds, maintenance, excludeBookingId, nowISO } = params;

  const conflictingBookingRefs = bookings
    .filter(
      (b) =>
        b.hallId === hallId &&
        b.id !== excludeBookingId &&
        !NON_BLOCKING_BOOKING_STATUSES.has(b.status) &&
        b.status !== 'Tentative Hold' &&
        intervalsOverlap(intervalStart, intervalEnd, b.setupStart, b.cleaningEnd)
    )
    .map((b) => b.refNo);

  const conflictingHoldRefs = holds
    .filter(
      (h) =>
        h.hallId === hallId &&
        isHoldActive(h, nowISO) &&
        intervalsOverlap(intervalStart, intervalEnd, h.intervalStart, h.intervalEnd)
    )
    .map((h) => h.refNo);

  const conflictingMaintenanceRefs = maintenance
    .filter((m) => {
      if (m.hallId !== hallId || !m.blocksAvailability) return false;
      if (['Completed', 'Cancelled'].includes(m.status)) return false;
      const mStart = `${m.scheduledDate}T00:00:00`;
      const mEnd = `${m.scheduledDate}T23:59:59`;
      return intervalsOverlap(intervalStart, intervalEnd, mStart, mEnd);
    })
    .map((m) => m.refNo);

  if (conflictingBookingRefs.length > 0) {
    return {
      hasConflict: true,
      status: 'Confirmed Booking Conflict',
      conflictingBookingRefs,
      conflictingHoldRefs,
      conflictingMaintenanceRefs,
    };
  }
  if (conflictingMaintenanceRefs.length > 0) {
    return {
      hasConflict: true,
      status: 'Maintenance Block',
      conflictingBookingRefs,
      conflictingHoldRefs,
      conflictingMaintenanceRefs,
    };
  }
  if (conflictingHoldRefs.length > 0) {
    return {
      hasConflict: true,
      status: 'Tentative Hold',
      conflictingBookingRefs,
      conflictingHoldRefs,
      conflictingMaintenanceRefs,
    };
  }
  return {
    hasConflict: false,
    status: 'Available',
    conflictingBookingRefs: [],
    conflictingHoldRefs: [],
    conflictingMaintenanceRefs: [],
  };
}

/** Prevent overlapping guest room reservations including cleaning buffer */
export function checkRoomConflict(params: {
  roomId: string;
  checkIn: string;
  checkOut: string;
  cleaningBufferMinutes?: number;
  reservations: RoomReservation[];
  excludeReservationId?: string;
}): { hasConflict: boolean; conflictingRefs: string[] } {
  const bufferMs = (params.cleaningBufferMinutes ?? 60) * 60 * 1000;
  const reqStart = new Date(params.checkIn).getTime();
  const reqEnd = new Date(params.checkOut).getTime() + bufferMs;

  const conflictingRefs = params.reservations
    .filter((r) => {
      if (r.roomId !== params.roomId || r.id === params.excludeReservationId) return false;
      if (['Cancelled', 'Checked Out'].includes(r.status)) return false;
      const rStart = new Date(r.checkIn).getTime();
      const rEnd = new Date(r.checkOut).getTime() + bufferMs;
      return intervalsOverlap(reqStart, reqEnd, rStart, rEnd);
    })
    .map((r) => r.refNo);

  return { hasConflict: conflictingRefs.length > 0, conflictingRefs };
}

// ---------------------------------------------------------------------------
// 2. PRICING, TARIFF & PACKAGE CALCULATIONS (INTEGER PAISE)
// ---------------------------------------------------------------------------

export function resolveBaseRate(params: {
  hallId: string;
  hallBaseRentalPaise: number;
  date: string;
  session: BookingSession;
  specialDates: SpecialDate[];
  tariffs: HallTariff[];
  selectedPackage?: BookingPackage;
  overrideRatePaise?: number;
}): {
  source: string;
  baseAmountPaise: number;
  taxPercent: number;
  isPackage: boolean;
} {
  const { hallId, hallBaseRentalPaise, date, session, specialDates, tariffs, selectedPackage, overrideRatePaise } = params;

  // Priority 1: Explicit override
  if (typeof overrideRatePaise === 'number' && overrideRatePaise >= 0) {
    return {
      source: 'Approved Rate Override',
      baseAmountPaise: Math.round(overrideRatePaise),
      taxPercent: 18,
      isPackage: false,
    };
  }

  // Priority 2: Special-date tariff override
  const matchingSpecial = specialDates.find(
    (sd) => sd.status === 'Active' && sd.date === date && (sd.hallIds.length === 0 || sd.hallIds.includes(hallId))
  );

  // Priority 3: Active package (never double-charge included hall rental!)
  if (selectedPackage) {
    const pkgBase = selectedPackage.basePricePaise;
    const adjusted = matchingSpecial
      ? Math.round(pkgBase * (matchingSpecial.pricingMultiplier || 1))
      : pkgBase;
    return {
      source: matchingSpecial
        ? `Package (${selectedPackage.name}) × ${matchingSpecial.pricingMultiplier} (${matchingSpecial.category})`
        : `Package: ${selectedPackage.name}`,
      baseAmountPaise: adjusted,
      taxPercent: selectedPackage.taxPercent,
      isPackage: true,
    };
  }

  if (matchingSpecial?.overrideRatePaise) {
    return {
      source: `Special Date Override: ${matchingSpecial.label}`,
      baseAmountPaise: matchingSpecial.overrideRatePaise,
      taxPercent: 18,
      isPackage: false,
    };
  }

  // Priority 4: Session tariff sorted by priority desc
  const dayOfWeek = new Date(date).getDay();
  const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;
  const matchedTariff = tariffs
    .filter((t) => {
      if (t.hallId !== hallId || t.status !== 'Active') return false;
      if (t.sessionType !== session) return false;
      if (t.applicableDays === 'Weekend' && !isWeekend) return false;
      if (t.applicableDays === 'Weekday' && isWeekend) return false;
      return date >= t.effectiveFrom && date <= t.effectiveTo;
    })
    .sort((a, b) => b.priority - a.priority)[0];

  if (matchedTariff) {
    const adjusted = matchingSpecial
      ? Math.round(matchedTariff.baseRentalPaise * (matchingSpecial.pricingMultiplier || 1))
      : matchedTariff.baseRentalPaise;
    return {
      source: `Tariff: ${matchedTariff.name}`,
      baseAmountPaise: adjusted,
      taxPercent: matchedTariff.taxPercent,
      isPackage: false,
    };
  }

  // Priority 5: Hall default base rental
  const sessionFactor =
    session === 'Full Day' ? 1 : session === 'Morning Session' || session === 'Evening Session' || session === 'Half Day' ? 0.65 : session === 'Multi-Day' ? 1.85 : 1.15;
  const defaultBase = Math.round(hallBaseRentalPaise * sessionFactor * (matchingSpecial?.pricingMultiplier || 1));
  return {
    source: matchingSpecial ? `Default Hall Rental (${matchingSpecial.label})` : 'Default Hall Rental',
    baseAmountPaise: defaultBase,
    taxPercent: 18,
    isPackage: false,
  };
}

export function calcBookingTotals(params: {
  baseAmountPaise: number; // Either package OR rental — never both duplicated
  servicesAmountPaise: number;
  extraHoursPaise: number;
  discountPaise: number;
  taxPercent: number;
}): {
  subtotalPaise: number;
  taxablePaise: number;
  taxAmountPaise: number;
  totalPaise: number;
} {
  const subtotalPaise = Math.max(0, params.baseAmountPaise + params.servicesAmountPaise + params.extraHoursPaise);
  const taxablePaise = Math.max(0, subtotalPaise - Math.max(0, params.discountPaise));
  const taxAmountPaise = Math.round((taxablePaise * Math.max(0, params.taxPercent)) / 100);
  const totalPaise = taxablePaise + taxAmountPaise;
  return { subtotalPaise, taxablePaise, taxAmountPaise, totalPaise };
}

/** Calculate payment milestones summing to exactly totalPaise */
export function buildDefaultMilestones(totalPaise: number): Array<{ name: string; percent: number; amountPaise: number }> {
  const m1 = Math.round(totalPaise * 0.25);
  const m2 = Math.round(totalPaise * 0.25);
  const m3 = Math.round(totalPaise * 0.40);
  const m4 = totalPaise - m1 - m2 - m3;
  return [
    { name: 'Booking Confirmation Advance', percent: 25, amountPaise: m1 },
    { name: 'Before Event Preparation', percent: 25, amountPaise: m2 },
    { name: 'Before Hall Handover', percent: 40, amountPaise: m3 },
    { name: 'Final Settlement', percent: 10, amountPaise: m4 },
  ];
}

// ---------------------------------------------------------------------------
// 3. FINANCIAL, DEPOSIT, REFUND & UTILITY CALCULATIONS
// ---------------------------------------------------------------------------

/** Utility charge = max(0, (closing - opening) - included) * rate */
export function calcUtilityCharge(params: {
  openingReading: number;
  closingReading: number;
  includedUnits: number;
  ratePerUnitPaise: number;
}): {
  consumedUnits: number;
  chargeableUnits: number;
  totalChargePaise: number;
  error?: string;
} {
  if (params.closingReading < params.openingReading) {
    return {
      consumedUnits: 0,
      chargeableUnits: 0,
      totalChargePaise: 0,
      error: 'Closing reading cannot be lower than opening reading without a meter replacement adjustment.',
    };
  }
  const consumedUnits = params.closingReading - params.openingReading;
  const chargeableUnits = Math.max(0, consumedUnits - Math.max(0, params.includedUnits));
  const totalChargePaise = Math.round(chargeableUnits * Math.max(0, params.ratePerUnitPaise));
  return { consumedUnits, chargeableUnits, totalChargePaise };
}

/** Remaining refundable security deposit = received - approved deductions - refunds */
export function calcDepositBalance(deposit: Pick<SecurityDeposit, 'receivedPaise' | 'deductionsPaise' | 'refundedPaise'>): number {
  return Math.max(0, deposit.receivedPaise - deposit.deductionsPaise - deposit.refundedPaise);
}

/** Invoice balance = total - valid paid */
export function calcInvoiceBalance(invoice: Pick<Invoice, 'totalPaise' | 'paidPaise'>): number {
  return Math.max(0, invoice.totalPaise - invoice.paidPaise);
}

/** Function readiness percentage from mandatory checklist weights */
export function calcReadinessScore(items: FunctionChecklistItem[]): number {
  const mandatory = items.filter((i) => i.mandatory && i.status !== 'Cancelled');
  if (mandatory.length === 0) return 100;
  const totalWeight = mandatory.reduce((s, i) => s + (i.weight || 1), 0);
  const completedWeight = mandatory
    .filter((i) => i.status === 'Completed')
    .reduce((s, i) => s + (i.weight || 1), 0);
  return totalWeight > 0 ? Math.round((completedWeight / totalWeight) * 100) : 0;
}

/** Available unallocated advance for a customer payment */
export function calcAvailableAdvance(payment: Pick<CustomerPayment, 'amountPaise' | 'allocatedPaise' | 'status'>): number {
  if (payment.status === 'Reversed' || payment.status === 'Refunded') return 0;
  return Math.max(0, payment.amountPaise - payment.allocatedPaise);
}

/** Validate refund amount does not exceed eligible balance */
export function validateRefundAmount(availablePaise: number, requestedPaise: number): string | null {
  if (requestedPaise <= 0) return 'Refund amount must be greater than zero.';
  if (requestedPaise > availablePaise) return 'Refund amount cannot exceed the available eligible balance.';
  return null;
}

/** Illustrative booking profitability = invoice revenue ex-tax - direct costs */
export function calcProfitability(revenueExTaxPaise: number, directCostPaise: number): {
  grossProfitPaise: number;
  grossMarginPercent: number;
} {
  const grossProfitPaise = revenueExTaxPaise - directCostPaise;
  const grossMarginPercent =
    revenueExTaxPaise > 0 ? Math.round((grossProfitPaise / revenueExTaxPaise) * 1000) / 10 : 0;
  return { grossProfitPaise, grossMarginPercent };
}

/** Equipment available qty = serviceable - reserved - issued */
export function calcEquipmentAvailable(eq: {
  serviceableQty: number;
  reservedQty: number;
  issuedQty: number;
}): number {
  return Math.max(0, eq.serviceableQty - eq.reservedQty - eq.issuedQty);
}

/** Hall occupancy % for a date window excluding cancelled/draft/expired holds */
export function calcOccupancyPercent(bookings: Booking[], hallCount: number, daysInWindow: number): number {
  if (hallCount <= 0 || daysInWindow <= 0) return 0;
  const uniqueHallDays = new Set<string>();
  for (const b of bookings) {
    if (['Draft', 'Tentative Hold', 'Cancelled', 'Archived'].includes(b.status)) continue;
    uniqueHallDays.add(`${b.hallId}:${b.functionDate}`);
  }
  const totalSlots = hallCount * daysInWindow;
  return Math.min(100, Math.round((uniqueHallDays.size / totalSlots) * 1000) / 10);
}
