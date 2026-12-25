import { describe, expect, it } from 'vitest';
import {
  calculateAppointmentEndTime,
  calculateCashClosing,
  calculateCommissionPaise,
  calculateEligibleRefundPaise,
  calculateGrossMarginPct,
  calculateLineTotals,
  calculateLoyaltyPointsEarned,
  calculateOutstandingPaise,
  calculatePromoDiscount,
  calculateWorkingMinutes,
  checkSlotConflicts,
  convertPurchaseToBaseUnits,
  intervalsOverlap,
  isBatchEligible,
} from '@/domain/calculations';
import type { Appointment, ProductBatch, Promotion } from '@/types/models';

describe('Poeage Beauty Domain Calculations', () => {
  it('detects half-open interval overlaps accurately', () => {
    expect(intervalsOverlap(600, 660, 630, 690)).toBe(true);
    expect(intervalsOverlap(600, 660, 660, 720)).toBe(false); // back-to-back allowed
    expect(intervalsOverlap(600, 660, 540, 600)).toBe(false);
  });

  it('calculates appointment end time', () => {
    expect(calculateAppointmentEndTime('10:30', 90)).toBe('12:00');
    expect(calculateAppointmentEndTime('18:45', 45)).toBe('19:30');
  });

  it('detects staff & station conflicts and ignores cancelled appointments', () => {
    const existing: Appointment[] = [
      {
        id: 'a1',
        ref: 'APT-1',
        branchId: 'br-erode',
        customerId: 'c1',
        date: '2026-12-22',
        startTime: '11:00',
        endTime: '12:00',
        totalDurationMin: 60,
        primaryBeauticianId: 'emp-1',
        primaryStationId: 'sta-1',
        source: 'Reception',
        estimatedTotalPaise: 100000,
        discountPaise: 0,
        taxPaise: 0,
        depositRequiredPaise: 0,
        depositPaidPaise: 0,
        paymentStatus: 'Unpaid',
        notes: '',
        rescheduleCount: 0,
        status: 'Confirmed',
        createdAt: '',
        updatedAt: '',
        createdBy: '',
        updatedBy: '',
      },
      {
        id: 'a2',
        ref: 'APT-2',
        branchId: 'br-erode',
        customerId: 'c2',
        date: '2026-12-22',
        startTime: '14:00',
        endTime: '15:00',
        totalDurationMin: 60,
        primaryBeauticianId: 'emp-1',
        primaryStationId: 'sta-1',
        source: 'Reception',
        estimatedTotalPaise: 100000,
        discountPaise: 0,
        taxPaise: 0,
        depositRequiredPaise: 0,
        depositPaidPaise: 0,
        paymentStatus: 'Unpaid',
        notes: '',
        rescheduleCount: 0,
        status: 'Cancelled',
        createdAt: '',
        updatedAt: '',
        createdBy: '',
        updatedBy: '',
      },
    ];

    const conflicts = checkSlotConflicts({
      date: '2026-12-22',
      startTime: '11:30',
      durationMin: 45,
      employeeId: 'emp-1',
      stationId: 'sta-1',
      appointments: existing,
    });
    expect(conflicts.length).toBeGreaterThanOrEqual(2);

    const noConflicts = checkSlotConflicts({
      date: '2026-12-22',
      startTime: '14:00',
      durationMin: 60,
      employeeId: 'emp-1',
      stationId: 'sta-1',
      appointments: existing,
    });
    expect(noConflicts.length).toBe(0);
  });

  it('calculates invoice line totals in integer paise', () => {
    const res = calculateLineTotals(2, 100000, 20000, 18);
    expect(res.gross).toBe(200000);
    expect(res.net).toBe(180000);
    expect(res.taxPaise).toBe(32400);
    expect(res.lineTotalPaise).toBe(212400);
  });

  it('validates promotions and caps discount', () => {
    const promo: Promotion = {
      id: 'p1',
      branchId: 'br-erode',
      name: 'Welcome',
      couponCode: 'WELCOME10',
      discountType: 'Percentage',
      discountValue: 10,
      category: 'First Visit',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      minInvoicePaise: 50000,
      maxDiscountPaise: 50000,
      usageLimit: 100,
      usedCount: 5,
      combinableWithMembership: false,
      status: 'Active',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
    };
    expect(calculatePromoDiscount(promo, 100000, '2026-12-22')).toBe(10000);
    expect(calculatePromoDiscount(promo, 30000, '2026-12-22')).toBe(0);
    expect(calculatePromoDiscount(promo, 1000000, '2026-12-22')).toBe(50000);
  });

  it('blocks expired or quarantined batches', () => {
    const baseBatch: ProductBatch = {
      id: 'b1',
      ref: 'BAT-1',
      branchId: 'br-erode',
      productId: 'p1',
      receiptDate: '2026-01-01',
      expiryDate: '2026-06-01',
      receivedQty: 10,
      availableQty: 5,
      unitCostPaise: 10000,
      storageLocation: 'A',
      status: 'Available',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
    };
    expect(isBatchEligible(baseBatch, '2026-12-22')).toBe(false);
    expect(isBatchEligible({ ...baseBatch, expiryDate: '2027-06-01' }, '2026-12-22')).toBe(true);
    expect(isBatchEligible({ ...baseBatch, expiryDate: '2027-06-01', status: 'Quarantined' }, '2026-12-22')).toBe(false);
  });

  it('calculates commissions, unit conversion, cash closing, working minutes, margins & loyalty', () => {
    expect(calculateCommissionPaise(150000, 12)).toBe(18000);
    expect(convertPurchaseToBaseUnits(4, 250)).toBe(1000);
    expect(calculateWorkingMinutes('22:00', '05:00', 30)).toBe(390);
    expect(calculateGrossMarginPct(100000, 60000)).toBe(40);
    expect(calculateEligibleRefundPaise(100000, 25000)).toBe(75000);
    expect(
      calculateOutstandingPaise({
        grandTotalPaise: 200000,
        paidPaise: 50000,
        advanceAllocatedPaise: 50000,
        voucherAllocatedPaise: 25000,
      }),
    ).toBe(75000);
    expect(calculateLoyaltyPointsEarned(250000, 5, 1.5)).toBe(187);

    const close = calculateCashClosing({
      openingCashPaise: 500000,
      cashCollectionsPaise: 1200000,
      cashRefundsPaise: 100000,
      cashExpensesPaise: 200000,
      countedCashPaise: 1390000,
    });
    expect(close.expectedClosingCashPaise).toBe(1400000);
    expect(close.variancePaise).toBe(-10000);
  });
});
