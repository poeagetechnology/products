import { addDays, addMonths, differenceInCalendarDays, format, isAfter, isBefore, isEqual, parseISO } from 'date-fns';
import type { Appointment, EmployeeShift, InvoiceLine, Membership, MembershipFreeze } from '@/types/models';

/**
 * Start-inclusive, end-exclusive interval membership validity check.
 * Expiry date is computed from activationDate + durationMonths + approved extension days.
 */
export function computeMembershipExpiry(
  activationDateISO: string,
  durationMonths: number,
  extensionDays = 0,
): string {
  const start = parseISO(activationDateISO);
  const baseExpiry = addMonths(start, durationMonths);
  const finalExpiry = extensionDays > 0 ? addDays(baseExpiry, extensionDays) : baseExpiry;
  return format(finalExpiry, 'yyyy-MM-dd');
}

/**
 * Evaluate membership lifecycle status based on current date (YYYY-MM-DD).
 * Does not require a backend scheduler.
 */
export function evaluateMembershipStatus(
  membership: Pick<
    Membership,
    'status' | 'activationDate' | 'expiryDate' | 'paymentStatus' | 'outstandingAmountPaise'
  >,
  asOfDateISO: string,
  activeFreeze?: Pick<MembershipFreeze, 'startDate' | 'endDate' | 'status'>,
): Membership['status'] {
  if (membership.status === 'Cancelled' || membership.status === 'Draft') {
    return membership.status;
  }
  if (membership.paymentStatus === 'Pending' && membership.outstandingAmountPaise > 0) {
    return 'Pending Payment';
  }
  const asOf = parseISO(asOfDateISO);
  const activation = parseISO(membership.activationDate);
  const expiry = parseISO(membership.expiryDate);

  if (isBefore(asOf, activation)) {
    return 'Scheduled Activation';
  }
  if (
    activeFreeze &&
    (activeFreeze.status === 'Active' || activeFreeze.status === 'Approved') &&
    !isBefore(asOf, parseISO(activeFreeze.startDate)) &&
    isBefore(asOf, parseISO(activeFreeze.endDate))
  ) {
    return 'Frozen';
  }
  // Start-inclusive, end-exclusive: expired when asOf >= expiry
  if (isAfter(asOf, expiry) || isEqual(asOf, expiry)) {
    return 'Expired';
  }
  return 'Active';
}

export function daysUntilExpiry(expiryDateISO: string, asOfDateISO: string): number {
  return differenceInCalendarDays(parseISO(expiryDateISO), parseISO(asOfDateISO));
}

/**
 * Freeze validation: checks eligibility, remaining allowance, and positive duration.
 */
export function validateFreezeRequest(params: {
  freezeEligible: boolean;
  maxFreezeDays: number;
  freezeDaysUsed: number;
  startDate: string;
  endDate: string;
}): { valid: boolean; days: number; error?: string } {
  if (!params.freezeEligible) {
    return { valid: false, days: 0, error: 'This membership plan is not eligible for freeze.' };
  }
  const days = differenceInCalendarDays(parseISO(params.endDate), parseISO(params.startDate));
  if (days <= 0) {
    return { valid: false, days: 0, error: 'Freeze end date must be after start date.' };
  }
  const remaining = Math.max(0, params.maxFreezeDays - params.freezeDaysUsed);
  if (days > remaining) {
    return {
      valid: false,
      days,
      error: `Requested ${days} days exceeds remaining allowance of ${remaining} days.`,
    };
  }
  return { valid: true, days };
}

/**
 * Apply freeze extension exactly once.
 */
export function applyFreezeExtensionOnce(
  currentExpiryISO: string,
  freezeDays: number,
  alreadyApplied: boolean,
): { newExpiryISO: string; appliedDays: number } {
  if (alreadyApplied || freezeDays <= 0) {
    return { newExpiryISO: currentExpiryISO, appliedDays: 0 };
  }
  return {
    newExpiryISO: format(addDays(parseISO(currentExpiryISO), freezeDays), 'yyyy-MM-dd'),
    appliedDays: freezeDays,
  };
}

/**
 * Credit wallet safety: prevent negative balances or double redemption.
 */
export function applyCreditDelta(
  currentAvailable: number,
  currentReserved: number,
  currentRedeemed: number,
  action: 'issue' | 'reserve' | 'release' | 'redeem' | 'restore' | 'expire',
  qty: number,
): { valid: boolean; available: number; reserved: number; redeemed: number; error?: string } {
  if (qty <= 0 || !Number.isInteger(qty)) {
    return {
      valid: false,
      available: currentAvailable,
      reserved: currentReserved,
      redeemed: currentRedeemed,
      error: 'Credit quantity must be a positive integer.',
    };
  }
  switch (action) {
    case 'issue':
    case 'restore':
      return {
        valid: true,
        available: currentAvailable + qty,
        reserved: currentReserved,
        redeemed: currentRedeemed,
      };
    case 'reserve':
      if (qty > currentAvailable) {
        return {
          valid: false,
          available: currentAvailable,
          reserved: currentReserved,
          redeemed: currentRedeemed,
          error: 'Insufficient available service credits.',
        };
      }
      return {
        valid: true,
        available: currentAvailable - qty,
        reserved: currentReserved + qty,
        redeemed: currentRedeemed,
      };
    case 'release':
      if (qty > currentReserved) {
        return {
          valid: false,
          available: currentAvailable,
          reserved: currentReserved,
          redeemed: currentRedeemed,
          error: 'Cannot release more credits than currently reserved.',
        };
      }
      return {
        valid: true,
        available: currentAvailable + qty,
        reserved: currentReserved - qty,
        redeemed: currentRedeemed,
      };
    case 'redeem':
      if (qty > currentReserved && qty > currentAvailable) {
        return {
          valid: false,
          available: currentAvailable,
          reserved: currentReserved,
          redeemed: currentRedeemed,
          error: 'Insufficient credits available for redemption.',
        };
      }
      if (qty <= currentReserved) {
        return {
          valid: true,
          available: currentAvailable,
          reserved: currentReserved - qty,
          redeemed: currentRedeemed + qty,
        };
      }
      return {
        valid: true,
        available: currentAvailable - qty,
        reserved: currentReserved,
        redeemed: currentRedeemed + qty,
      };
    case 'expire':
      if (qty > currentAvailable) {
        return {
          valid: false,
          available: currentAvailable,
          reserved: currentReserved,
          redeemed: currentRedeemed,
          error: 'Cannot expire more credits than available.',
        };
      }
      return {
        valid: true,
        available: currentAvailable - qty,
        reserved: currentReserved,
        redeemed: currentRedeemed,
      };
  }
}

/**
 * Convert "HH:mm" to minutes since midnight.
 */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
  return h * 60 + m;
}

export function minutesToTime(totalMin: number): string {
  const wrapped = ((totalMin % 1440) + 1440) % 1440;
  const h = Math.floor(wrapped / 60);
  const m = wrapped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function intervalsOverlap(startA: string, endA: string, startB: string, endB: string): boolean {
  const a1 = timeToMinutes(startA);
  const a2 = timeToMinutes(endA);
  const b1 = timeToMinutes(startB);
  const b2 = timeToMinutes(endB);
  return a1 < b2 && b1 < a2;
}

export function detectShiftOverlap(
  existingShifts: Pick<EmployeeShift, 'employeeId' | 'date' | 'startTime' | 'endTime' | 'status'>[],
  candidate: Pick<EmployeeShift, 'employeeId' | 'date' | 'startTime' | 'endTime'>,
): boolean {
  return existingShifts.some(
    (s) =>
      s.status !== 'Cancelled' &&
      s.employeeId === candidate.employeeId &&
      s.date === candidate.date &&
      intervalsOverlap(s.startTime, s.endTime, candidate.startTime, candidate.endTime),
  );
}

export function detectAppointmentConflict(
  existing: Pick<Appointment, 'id' | 'employeeId' | 'stationId' | 'date' | 'startTime' | 'endTime' | 'status'>[],
  candidate: { id?: string; employeeId: string; stationId?: string; date: string; startTime: string; endTime: string },
): { staffConflict: boolean; stationConflict: boolean } {
  let staffConflict = false;
  let stationConflict = false;
  for (const a of existing) {
    if (a.id === candidate.id) continue;
    if (a.status === 'Cancelled' || a.status === 'No-Show') continue;
    if (a.date !== candidate.date) continue;
    if (!intervalsOverlap(a.startTime, a.endTime, candidate.startTime, candidate.endTime)) continue;
    if (a.employeeId === candidate.employeeId) staffConflict = true;
    if (candidate.stationId && a.stationId && a.stationId === candidate.stationId) stationConflict = true;
  }
  return { staffConflict, stationConflict };
}

export function calculateWorkingHours(checkIn?: string, checkOut?: string, breakMinutes = 0): number {
  if (!checkIn || !checkOut) return 0;
  const start = timeToMinutes(checkIn);
  let end = timeToMinutes(checkOut);
  if (end < start) end += 1440; // overnight shift support
  const net = Math.max(0, end - start - Math.max(0, breakMinutes));
  return Math.round((net / 60) * 100) / 100;
}

export function calculateStaffUtilization(completedServiceMinutes: number, availableMinutes: number): number {
  if (availableMinutes <= 0) return 0;
  return Math.min(100, Math.round((completedServiceMinutes / availableMinutes) * 1000) / 10);
}

/**
 * Calculate invoice totals strictly in integer paise.
 */
export function calculateInvoiceTotals(lines: InvoiceLine[]): {
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  grandTotalPaise: number;
} {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;

  for (const line of lines) {
    if (line.creditRedeemed) continue; // prepaid credit redeemed — do not double-charge
    const lineSub = line.unitPricePaise * line.qty;
    const lineDisc = Math.min(lineSub, Math.max(0, line.discountPaise));
    const taxable = Math.max(0, lineSub - lineDisc);
    const lineTax = Math.round((taxable * line.taxPct) / 100);
    subtotalPaise += lineSub;
    discountPaise += lineDisc;
    taxPaise += lineTax;
  }

  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    grandTotalPaise: Math.max(0, subtotalPaise - discountPaise + taxPaise),
  };
}

export function calculateCommissionPaise(eligibleNetAmountPaise: number, ratePct: number, fixedPaise = 0): number {
  if (fixedPaise > 0) return fixedPaise;
  if (eligibleNetAmountPaise <= 0 || ratePct <= 0) return 0;
  return Math.round((eligibleNetAmountPaise * ratePct) / 100);
}

export function calculateRenewalRate(renewedCount: number, eligibleExpiringCount: number): number {
  if (eligibleExpiringCount <= 0) return 0;
  return Math.round((renewedCount / eligibleExpiringCount) * 1000) / 10;
}

export function calculateRetentionRate(retainedCustomers: number, baseCustomers: number): number {
  if (baseCustomers <= 0) return 0;
  return Math.round((retainedCustomers / baseCustomers) * 1000) / 10;
}

export function calculateOutstandingInvoice(
  grandTotalPaise: number,
  validPaymentsPaise: number,
  approvedCreditsPaise = 0,
): number {
  return Math.max(0, grandTotalPaise - validPaymentsPaise - approvedCreditsPaise);
}

export function calculateRefundLimit(
  paidAmountPaise: number,
  consumedValuePaise: number,
  alreadyRefundedPaise = 0,
): number {
  return Math.max(0, paidAmountPaise - consumedValuePaise - alreadyRefundedPaise);
}
