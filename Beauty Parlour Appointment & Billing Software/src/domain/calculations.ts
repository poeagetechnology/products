import type {
  Appointment,
  AppointmentServiceLine,
  BridalBooking,
  BridalFunction,
  CustomerPackage,
  Employee,
  Invoice,
  ProductBatch,
  Promotion,
  ServiceItem,
  ServiceStation,
  StaffShift,
} from '@/types/models';

/** Convert HH:mm to minutes since midnight */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

/** Convert minutes since midnight to HH:mm */
export function minutesToTime(totalMinutes: number): string {
  const clamped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Half-open interval overlap check: [startA, endA) vs [startB, endB) */
export function intervalsOverlap(startA: number, endA: number, startB: number, endB: number): boolean {
  return startA < endB && startB < endA;
}

export function calculateAppointmentEndTime(startTime: string, durationMin: number): string {
  return minutesToTime(timeToMinutes(startTime) + Math.max(0, durationMin));
}

export function calculateSequentialDuration(
  services: Pick<ServiceItem, 'durationMin' | 'prepBufferMin' | 'cleanupBufferMin'>[],
): number {
  return services.reduce(
    (sum, s) => sum + s.durationMin + (s.prepBufferMin || 0) + (s.cleanupBufferMin || 0),
    0,
  );
}

export const NON_BLOCKING_APPOINTMENT_STATUSES = new Set([
  'Cancelled',
  'No-Show',
  'Draft',
  'Requested',
]);

export interface AvailabilityCheckInput {
  date: string;
  startTime: string;
  durationMin: number;
  employeeId: string;
  stationId?: string;
  excludeAppointmentId?: string;
  appointments: Appointment[];
  serviceLines?: AppointmentServiceLine[];
  bridalFunctions?: BridalFunction[];
  shifts?: StaffShift[];
  employees?: Employee[];
  stations?: ServiceStation[];
}

export interface AvailabilityConflict {
  type: 'staff' | 'station' | 'shift' | 'break' | 'bridal';
  message: string;
  ref?: string;
}

export function checkSlotConflicts(input: AvailabilityCheckInput): AvailabilityConflict[] {
  const conflicts: AvailabilityConflict[] = [];
  const start = timeToMinutes(input.startTime);
  const end = start + Math.max(15, input.durationMin);

  // Check employee shift & break
  const emp = input.employees?.find((e) => e.id === input.employeeId);
  if (emp) {
    const shift = input.shifts?.find((s) => s.employeeId === emp.id && s.date === input.date);
    if (shift && (shift.status === 'On Leave' || shift.status === 'Off')) {
      conflicts.push({ type: 'shift', message: `${emp.name} is ${shift.status.toLowerCase()} on ${input.date}.` });
    } else {
      const shiftStart = timeToMinutes(shift?.startTime || emp.defaultShiftStart || '09:30');
      const shiftEnd = timeToMinutes(shift?.endTime || emp.defaultShiftEnd || '20:30');
      if (start < shiftStart || end > shiftEnd) {
        conflicts.push({
          type: 'shift',
          message: `Outside ${emp.name}'s working hours (${minutesToTime(shiftStart)}–${minutesToTime(shiftEnd)}).`,
        });
      }
      const bStart = shift?.breakStart || emp.breakStart;
      const bEnd = shift?.breakEnd || emp.breakEnd;
      if (bStart && bEnd && intervalsOverlap(start, end, timeToMinutes(bStart), timeToMinutes(bEnd))) {
        conflicts.push({
          type: 'break',
          message: `Overlaps ${emp.name}'s scheduled break (${bStart}–${bEnd}).`,
        });
      }
    }
  }

  // Check existing appointments
  for (const apt of input.appointments) {
    if (apt.id === input.excludeAppointmentId) continue;
    if (apt.date !== input.date) continue;
    if (NON_BLOCKING_APPOINTMENT_STATUSES.has(apt.status)) continue;

    const aStart = timeToMinutes(apt.startTime);
    const aEnd = timeToMinutes(apt.endTime);
    if (!intervalsOverlap(start, end, aStart, aEnd)) continue;

    if (apt.primaryBeauticianId === input.employeeId) {
      conflicts.push({
        type: 'staff',
        message: `Staff conflict with appointment ${apt.ref} (${apt.startTime}–${apt.endTime}).`,
        ref: apt.ref,
      });
    }
    if (input.stationId && apt.primaryStationId === input.stationId) {
      const st = input.stations?.find((s) => s.id === input.stationId);
      if (!st || st.exclusive) {
        conflicts.push({
          type: 'station',
          message: `Station conflict with appointment ${apt.ref} (${apt.startTime}–${apt.endTime}).`,
          ref: apt.ref,
        });
      }
    }
  }

  // Check bridal functions (with travel buffer)
  if (input.bridalFunctions) {
    for (const fn of input.bridalFunctions) {
      if (fn.date !== input.date || fn.status === 'Cancelled') continue;
      if (fn.artistId !== input.employeeId && !fn.assistantIds.includes(input.employeeId)) continue;
      const fStart = timeToMinutes(fn.startTime) - (fn.travelBufferMin || 0);
      const fEnd = timeToMinutes(fn.completionDeadline) + (fn.travelBufferMin || 0);
      if (intervalsOverlap(start, end, fStart, fEnd)) {
        conflicts.push({
          type: 'bridal',
          message: `Overlaps bridal function "${fn.name}" (incl. travel buffer ${fn.travelBufferMin} min).`,
        });
      }
    }
  }

  return conflicts;
}

/** Invoice line calculation in integer paise */
export function calculateLineTotals(qty: number, ratePaise: number, discountPaise: number, taxRatePct: number) {
  const gross = Math.max(0, Math.round(qty * ratePaise));
  const discount = Math.min(gross, Math.max(0, Math.round(discountPaise)));
  const net = gross - discount;
  const taxPaise = Math.round((net * Math.max(0, taxRatePct)) / 100);
  const lineTotalPaise = net + taxPaise;
  return { gross, discount, net, taxPaise, lineTotalPaise };
}

/** Promotion discount calculation */
export function calculatePromoDiscount(promo: Promotion, eligibleSubtotalPaise: number, todayISO: string): number {
  if (promo.status !== 'Active') return 0;
  if (promo.startDate > todayISO || promo.endDate < todayISO) return 0;
  if (promo.usageLimit > 0 && promo.usedCount >= promo.usageLimit) return 0;
  if (eligibleSubtotalPaise < promo.minInvoicePaise) return 0;
  const raw =
    promo.discountType === 'Percentage'
      ? Math.round((eligibleSubtotalPaise * promo.discountValue) / 100)
      : promo.discountValue;
  return promo.maxDiscountPaise > 0 ? Math.min(raw, promo.maxDiscountPaise) : Math.min(raw, eligibleSubtotalPaise);
}

/** Commission calculation excluding tax */
export function calculateCommissionPaise(eligibleNetPaise: number, ratePct: number): number {
  if (eligibleNetPaise <= 0 || ratePct <= 0) return 0;
  return Math.round((eligibleNetPaise * ratePct) / 100);
}

/** Remaining available sessions on a customer package */
export function getPackageRemainingSessions(pkg: CustomerPackage, serviceId?: string): number {
  const sessions = serviceId ? pkg.sessions.filter((s) => s.serviceId === serviceId) : pkg.sessions;
  return sessions.reduce((sum, s) => sum + Math.max(0, s.total - s.reserved - s.redeemed), 0);
}

/** Check whether a batch is eligible for normal sale or service consumption */
export function isBatchEligible(batch: ProductBatch, todayISO: string): boolean {
  if (batch.availableQty <= 0) return false;
  if (batch.status === 'Expired' || batch.status === 'Quarantined' || batch.status === 'Depleted' || batch.status === 'Archived') {
    return false;
  }
  if (batch.expiryDate && batch.expiryDate < todayISO) return false;
  return true;
}

/** Product unit conversion */
export function convertPurchaseToBaseUnits(qty: number, conversionFactor: number): number {
  return Math.round(qty * Math.max(1, conversionFactor) * 100) / 100;
}

/** Daily closing cash variance */
export function calculateCashClosing(input: {
  openingCashPaise: number;
  cashCollectionsPaise: number;
  cashRefundsPaise: number;
  cashExpensesPaise: number;
  countedCashPaise: number;
}) {
  const expectedClosingCashPaise =
    input.openingCashPaise + input.cashCollectionsPaise - input.cashRefundsPaise - input.cashExpensesPaise;
  const variancePaise = input.countedCashPaise - expectedClosingCashPaise;
  return { expectedClosingCashPaise, variancePaise };
}

/** Attendance working duration in minutes minus break */
export function calculateWorkingMinutes(checkIn?: string, checkOut?: string, breakMinutes = 0): number {
  if (!checkIn || !checkOut) return 0;
  const start = timeToMinutes(checkIn);
  let end = timeToMinutes(checkOut);
  if (end < start) end += 1440; // overnight bridal shift
  return Math.max(0, end - start - Math.max(0, breakMinutes));
}

/** Gross margin percentage */
export function calculateGrossMarginPct(revenuePaise: number, directCostPaise: number): number {
  if (revenuePaise <= 0) return 0;
  return Math.round(((revenuePaise - directCostPaise) / revenuePaise) * 1000) / 10;
}

/** Eligible refundable balance */
export function calculateEligibleRefundPaise(paidPaise: number, alreadyRefundedPaise: number): number {
  return Math.max(0, paidPaise - Math.max(0, alreadyRefundedPaise));
}

/** Outstanding invoice balance */
export function calculateOutstandingPaise(invoice: Pick<Invoice, 'grandTotalPaise' | 'paidPaise' | 'advanceAllocatedPaise' | 'voucherAllocatedPaise'>): number {
  return Math.max(
    0,
    invoice.grandTotalPaise - invoice.paidPaise - invoice.advanceAllocatedPaise - invoice.voucherAllocatedPaise,
  );
}

/** Loyalty points earned */
export function calculateLoyaltyPointsEarned(eligiblePaise: number, pointsPer100Rupees: number, multiplier = 1): number {
  if (eligiblePaise <= 0 || pointsPer100Rupees <= 0) return 0;
  const hundreds = Math.floor(eligiblePaise / 10000);
  return Math.floor(hundreds * pointsPer100Rupees * multiplier);
}
