import { describe, expect, it } from 'vitest';
import {
  applyCreditDelta,
  applyFreezeExtensionOnce,
  calculateCommissionPaise,
  calculateInvoiceTotals,
  calculateOutstandingInvoice,
  calculateRefundLimit,
  calculateRenewalRate,
  calculateRetentionRate,
  calculateStaffUtilization,
  calculateWorkingHours,
  computeMembershipExpiry,
  detectAppointmentConflict,
  detectShiftOverlap,
  evaluateMembershipStatus,
  validateFreezeRequest,
} from '@/domain/calculations';

describe('Membership Lifecycle & Expiry Rules', () => {
  it('computes expiry date from activation date and duration months + extensions', () => {
    expect(computeMembershipExpiry('2026-01-15', 3, 0)).toBe('2026-04-15');
    expect(computeMembershipExpiry('2026-01-15', 3, 10)).toBe('2026-04-25');
  });

  it('enforces start-inclusive, end-exclusive membership status policy', () => {
    const base = {
      status: 'Active' as const,
      activationDate: '2026-02-01',
      expiryDate: '2026-05-01',
      paymentStatus: 'Paid' as const,
      outstandingAmountPaise: 0,
    };
    expect(evaluateMembershipStatus(base, '2026-01-31')).toBe('Scheduled Activation');
    expect(evaluateMembershipStatus(base, '2026-02-01')).toBe('Active');
    expect(evaluateMembershipStatus(base, '2026-04-30')).toBe('Active');
    expect(evaluateMembershipStatus(base, '2026-05-01')).toBe('Expired');
  });

  it('holds unpaid memberships in Pending Payment', () => {
    expect(
      evaluateMembershipStatus(
        {
          status: 'Active',
          activationDate: '2026-02-01',
          expiryDate: '2026-05-01',
          paymentStatus: 'Pending',
          outstandingAmountPaise: 99900,
        },
        '2026-03-01',
      ),
    ).toBe('Pending Payment');
  });

  it('restricts benefits during active freeze period', () => {
    expect(
      evaluateMembershipStatus(
        {
          status: 'Active',
          activationDate: '2026-01-01',
          expiryDate: '2026-06-01',
          paymentStatus: 'Paid',
          outstandingAmountPaise: 0,
        },
        '2026-03-10',
        { startDate: '2026-03-05', endDate: '2026-03-15', status: 'Active' },
      ),
    ).toBe('Frozen');
  });
});

describe('Freeze Eligibility & One-Time Extension', () => {
  it('rejects ineligible plans and excess days', () => {
    expect(
      validateFreezeRequest({
        freezeEligible: false,
        maxFreezeDays: 0,
        freezeDaysUsed: 0,
        startDate: '2026-03-01',
        endDate: '2026-03-05',
      }).valid,
    ).toBe(false);

    expect(
      validateFreezeRequest({
        freezeEligible: true,
        maxFreezeDays: 15,
        freezeDaysUsed: 10,
        startDate: '2026-03-01',
        endDate: '2026-03-10',
      }).valid,
    ).toBe(false);
  });

  it('applies freeze extension exactly once', () => {
    const first = applyFreezeExtensionOnce('2026-06-01', 10, false);
    expect(first.newExpiryISO).toBe('2026-06-11');
    expect(first.appliedDays).toBe(10);

    const second = applyFreezeExtensionOnce(first.newExpiryISO, 10, true);
    expect(second.newExpiryISO).toBe('2026-06-11');
    expect(second.appliedDays).toBe(0);
  });
});

describe('Service Credit Wallet Safety', () => {
  it('reserves, redeems, and releases credits without negative balances', () => {
    const reserved = applyCreditDelta(5, 0, 1, 'reserve', 2);
    expect(reserved).toEqual({ valid: true, available: 3, reserved: 2, redeemed: 1 });

    const redeemed = applyCreditDelta(reserved.available, reserved.reserved, reserved.redeemed, 'redeem', 2);
    expect(redeemed).toEqual({ valid: true, available: 3, reserved: 0, redeemed: 3 });

    const overReserve = applyCreditDelta(3, 0, 3, 'reserve', 5);
    expect(overReserve.valid).toBe(false);

    const overRelease = applyCreditDelta(3, 0, 3, 'release', 1);
    expect(overRelease.valid).toBe(false);
  });
});

describe('Workforce & Appointment Conflicts', () => {
  it('detects overlapping staff shifts', () => {
    const shifts = [{ employeeId: 'e1', date: '2026-12-22', startTime: '09:30', endTime: '17:30', status: 'Scheduled' as const }];
    expect(detectShiftOverlap(shifts, { employeeId: 'e1', date: '2026-12-22', startTime: '14:00', endTime: '20:00' })).toBe(true);
    expect(detectShiftOverlap(shifts, { employeeId: 'e1', date: '2026-12-22', startTime: '18:00', endTime: '21:00' })).toBe(false);
  });

  it('detects staff and station appointment conflicts', () => {
    const existing = [
      { id: 'a1', employeeId: 'e1', stationId: 's1', date: '2026-12-22', startTime: '10:00', endTime: '11:00', status: 'Confirmed' as const },
    ];
    expect(
      detectAppointmentConflict(existing, { employeeId: 'e1', stationId: 's2', date: '2026-12-22', startTime: '10:30', endTime: '11:30' }),
    ).toEqual({ staffConflict: true, stationConflict: false });

    expect(
      detectAppointmentConflict(existing, { employeeId: 'e2', stationId: 's1', date: '2026-12-22', startTime: '10:30', endTime: '11:30' }),
    ).toEqual({ staffConflict: false, stationConflict: true });
  });

  it('calculates net working hours minus breaks (including overnight)', () => {
    expect(calculateWorkingHours('09:30', '18:30', 60)).toBe(8);
    expect(calculateWorkingHours('22:00', '06:00', 30)).toBe(7.5);
  });

  it('calculates staff utilization safely', () => {
    expect(calculateStaffUtilization(240, 480)).toBe(50);
    expect(calculateStaffUtilization(100, 0)).toBe(0);
  });
});

describe('Billing, Commissions & Analytics', () => {
  it('excludes credit-covered service lines from double billing', () => {
    const totals = calculateInvoiceTotals([
      { id: '1', itemType: 'service', itemId: 's1', name: 'Haircut', qty: 1, unitPricePaise: 35000, discountPaise: 0, taxPct: 18, creditRedeemed: true, netTotalPaise: 0 },
      { id: '2', itemType: 'product', itemId: 'p1', name: 'Shampoo', qty: 1, unitPricePaise: 50000, discountPaise: 5000, taxPct: 18, netTotalPaise: 45000 },
    ]);
    expect(totals.subtotalPaise).toBe(50000);
    expect(totals.discountPaise).toBe(5000);
    expect(totals.taxPaise).toBe(8100);
    expect(totals.grandTotalPaise).toBe(53100);
  });

  it('computes commissions, receivables, refunds, renewal and retention rates', () => {
    expect(calculateCommissionPaise(100000, 12)).toBe(12000);
    expect(calculateCommissionPaise(100000, 12, 4500)).toBe(4500);
    expect(calculateOutstandingInvoice(118000, 50000, 10000)).toBe(58000);
    expect(calculateRefundLimit(599900, 200000, 50000)).toBe(349900);
    expect(calculateRenewalRate(18, 24)).toBe(75);
    expect(calculateRetentionRate(90, 100)).toBe(90);
  });
});
