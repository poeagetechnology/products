import { describe, expect, it } from 'vitest';
import {
  buildDefaultMilestones,
  calcAvailableAdvance,
  calcBookingTotals,
  calcDepositBalance,
  calcEquipmentAvailable,
  calcInvoiceBalance,
  calcOccupancyPercent,
  calcProfitability,
  calcReadinessScore,
  calcUtilityCharge,
  checkHallAvailability,
  checkRoomConflict,
  intervalsOverlap,
  isHoldActive,
  resolveBaseRate,
  validateRefundAmount,
} from '@/domain/calculations';
import { formatINR, toPaise } from '@/utils/format';

describe('Poeage Hall Manager — Core Domain Calculations', () => {
  it('detects overlapping booking intervals accurately', () => {
    expect(intervalsOverlap('2026-05-10T06:00:00', '2026-05-10T22:00:00', '2026-05-10T18:00:00', '2026-05-11T02:00:00')).toBe(true);
    expect(intervalsOverlap('2026-05-10T06:00:00', '2026-05-10T12:00:00', '2026-05-10T12:00:00', '2026-05-10T18:00:00')).toBe(false);
  });

  it('prevents confirmed booking conflicts and respects expired holds', () => {
    const confirmedBooking: any = {
      id: 'b1', refNo: 'BKG-1', hallId: 'h1', status: 'Confirmed',
      setupStart: '2026-05-10T06:00:00', cleaningEnd: '2026-05-10T23:00:00',
    };
    const expiredHold: any = {
      id: 'hld1', refNo: 'HLD-1', hallId: 'h1', status: 'Active Hold',
      intervalStart: '2026-05-11T06:00:00', intervalEnd: '2026-05-11T22:00:00',
      expiresAt: '2026-01-01T00:00:00.000Z',
    };
    expect(isHoldActive(expiredHold, '2026-05-01T00:00:00.000Z')).toBe(false);

    const conflict = checkHallAvailability({
      hallId: 'h1',
      intervalStart: '2026-05-10T09:00:00',
      intervalEnd: '2026-05-10T20:00:00',
      bookings: [confirmedBooking],
      holds: [expiredHold],
      maintenance: [],
      nowISO: '2026-05-01T00:00:00.000Z',
    });
    expect(conflict.hasConflict).toBe(true);
    expect(conflict.status).toBe('Confirmed Booking Conflict');

    const freeAfterExpiry = checkHallAvailability({
      hallId: 'h1',
      intervalStart: '2026-05-11T09:00:00',
      intervalEnd: '2026-05-11T20:00:00',
      bookings: [confirmedBooking],
      holds: [expiredHold],
      maintenance: [],
      nowISO: '2026-05-01T00:00:00.000Z',
    });
    expect(freeAfterExpiry.hasConflict).toBe(false);
  });

  it('prevents guest room double-booking including cleaning buffer', () => {
    const res: any[] = [{
      id: 'r1', refNo: 'RRS-1', roomId: 'room1', status: 'Reserved',
      checkIn: '2026-05-10T08:00:00', checkOut: '2026-05-10T18:00:00',
    }];
    // Within 60-minute cleaning buffer
    expect(checkRoomConflict({
      roomId: 'room1',
      checkIn: '2026-05-10T18:30:00',
      checkOut: '2026-05-10T22:00:00',
      cleaningBufferMinutes: 60,
      reservations: res,
    }).hasConflict).toBe(true);

    // After cleaning buffer
    expect(checkRoomConflict({
      roomId: 'room1',
      checkIn: '2026-05-10T19:00:00',
      checkOut: '2026-05-10T22:00:00',
      cleaningBufferMinutes: 60,
      reservations: res,
    }).hasConflict).toBe(false);
  });

  it('resolves pricing priority without double-charging packages', () => {
    const pkg: any = { name: 'Grand Wedding Package', basePricePaise: 14500000, taxPercent: 18 };
    const rate = resolveBaseRate({
      hallId: 'h1',
      hallBaseRentalPaise: 12000000,
      date: '2026-06-15',
      session: 'Full Day',
      specialDates: [],
      tariffs: [],
      selectedPackage: pkg,
    });
    expect(rate.isPackage).toBe(true);
    expect(rate.baseAmountPaise).toBe(14500000);
  });

  it('calculates booking totals, milestones, and INR formatting in integer paise', () => {
    const totals = calcBookingTotals({
      baseAmountPaise: 10000000,
      servicesAmountPaise: 2000000,
      extraHoursPaise: 0,
      discountPaise: 1000000,
      taxPercent: 18,
    });
    expect(totals.taxablePaise).toBe(11000000);
    expect(totals.taxAmountPaise).toBe(1980000);
    expect(totals.totalPaise).toBe(12980000);

    const milestones = buildDefaultMilestones(totals.totalPaise);
    const sum = milestones.reduce((s, m) => s + m.amountPaise, 0);
    expect(sum).toBe(totals.totalPaise);
    expect(formatINR(toPaise(145000))).toContain('1,45,000');
  });

  it('calculates utility meter billing and rejects negative consumption', () => {
    const valid = calcUtilityCharge({ openingReading: 1000, closingReading: 1250, includedUnits: 50, ratePerUnitPaise: 1200 });
    expect(valid.consumedUnits).toBe(250);
    expect(valid.chargeableUnits).toBe(200);
    expect(valid.totalChargePaise).toBe(240000);

    const invalid = calcUtilityCharge({ openingReading: 1200, closingReading: 1100, includedUnits: 50, ratePerUnitPaise: 1200 });
    expect(invalid.error).toBeDefined();
  });

  it('calculates deposit, invoice, advance, refund limits, equipment, readiness, occupancy & profitability', () => {
    expect(calcDepositBalance({ receivedPaise: 2500000, deductionsPaise: 300000, refundedPaise: 1000000 })).toBe(1200000);
    expect(calcInvoiceBalance({ totalPaise: 10000000, paidPaise: 4000000 })).toBe(6000000);
    expect(calcAvailableAdvance({ amountPaise: 500000, allocatedPaise: 200000, status: 'Partially Allocated' })).toBe(300000);
    expect(validateRefundAmount(500000, 600000)).not.toBeNull();
    expect(validateRefundAmount(500000, 500000)).toBeNull();
    expect(calcEquipmentAvailable({ serviceableQty: 100, reservedQty: 20, issuedQty: 15 })).toBe(65);
    expect(calcReadinessScore([
      { mandatory: true, weight: 10, status: 'Completed' } as any,
      { mandatory: true, weight: 10, status: 'Pending' } as any,
    ])).toBe(50);
    expect(calcProfitability(10000000, 4000000)).toEqual({ grossProfitPaise: 6000000, grossMarginPercent: 60 });
    expect(calcOccupancyPercent([
      { hallId: 'h1', functionDate: '2026-05-01', status: 'Confirmed' } as any,
      { hallId: 'h1', functionDate: '2026-05-02', status: 'Cancelled' } as any,
    ], 1, 10)).toBe(10);
  });
});
