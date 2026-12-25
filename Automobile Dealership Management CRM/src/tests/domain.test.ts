import { describe, expect, it } from 'vitest';
import {
  calculateEMI,
  calculateOnRoadPrice,
  calculateProfitability,
  getStockAgeBucket,
  hasDeliveryConflict,
  hasTestDriveConflict,
  scoreLeadPriority,
  validateLeadStageTransition,
} from '@/domain/calculations';
import { escapeCsvCell, toPaise } from '@/lib/utils';
import type { DeliveryRecord, Expense, SalesInvoice, TestDrive } from '@/types/models';

describe('Pricing & On-Road Calculator', () => {
  it('calculates deterministic on-road price in integer paise', () => {
    const res = calculateOnRoadPrice({
      exShowroomPaise: toPaise(1000000),
      dealerDiscountPaise: toPaise(50000),
      registrationChargePaise: toPaise(100000),
      insuranceEstimatePaise: toPaise(30000),
      accessoriesPaise: toPaise(20000),
      extendedWarrantyPaise: toPaise(15000),
      additionalChargesPaise: 0,
      taxRatePct: 28,
      exchangeCreditEstimatePaise: toPaise(200000),
    });
    expect(res.taxableValuePaise).toBe(toPaise(950000));
    expect(res.taxPaise).toBe(toPaise(266000));
    expect(res.grossOnRoadPaise).toBe(toPaise(950000 + 266000 + 165000));
    expect(res.netPayablePaise).toBe(res.grossOnRoadPaise - toPaise(200000));
  });
});

describe('EMI Calculator', () => {
  it('handles zero-interest promotional financing accurately', () => {
    const res = calculateEMI(toPaise(120000), 0, 12);
    expect(res.monthlyEmiPaise).toBe(toPaise(10000));
    expect(res.totalInterestPaise).toBe(0);
    expect(res.totalRepaymentPaise).toBe(toPaise(120000));
    expect(res.schedule[11].balancePaise).toBe(0);
  });

  it('calculates reducing-balance EMI and clears final balance to zero', () => {
    const res = calculateEMI(toPaise(1000000), 9, 60);
    expect(res.monthlyEmiPaise).toBeGreaterThan(toPaise(20000));
    expect(res.totalInterestPaise).toBeGreaterThan(0);
    expect(res.schedule.length).toBe(60);
    expect(res.schedule[59].balancePaise).toBe(0);
  });
});

describe('CRM Lead Scoring & Stage Validation', () => {
  it('scores immediate budget-matched test-drive leads as Hot', () => {
    const res = scoreLeadPriority({
      purchaseTimeline: 'Immediate',
      budgetPaise: toPaise(1300000),
      vehiclePricePaise: toPaise(1250000),
      stage: 'Negotiation',
      hasTestDrive: true,
    });
    expect(res.priority).toBe('Hot');
    expect(res.score).toBeGreaterThanOrEqual(70);
    expect(res.reasons.length).toBeGreaterThan(2);
  });

  it('blocks invalid stage transitions without linked records', () => {
    expect(validateLeadStageTransition('Test Drive Scheduled', { hasTestDrive: false }).valid).toBe(false);
    expect(validateLeadStageTransition('Booking Confirmed', { hasBooking: false }).valid).toBe(false);
    expect(validateLeadStageTransition('Vehicle Delivered', { hasDelivery: false }).valid).toBe(false);
    expect(validateLeadStageTransition('Booking Confirmed', { hasBooking: true }).valid).toBe(true);
  });
});

describe('Scheduling Conflict Detection', () => {
  it('detects demo vehicle and consultant conflicts', () => {
    const existing: TestDrive[] = [
      {
        id: 't1', testDriveRef: 'TD-1', customerId: 'c1', customerName: 'A',
        modelId: 'm1', variantId: 'v1', demoVehicleId: 'demo_1', consultantId: 's1',
        branchId: 'b1', date: '2026-12-25', time: '11:00', durationMins: 45,
        status: 'Scheduled', acknowledgementChecked: true, notes: '', createdAt: '', updatedAt: '',
      },
    ];
    expect(hasTestDriveConflict(existing, { demoVehicleId: 'demo_1', consultantId: 's2', date: '2026-12-25', time: '11:00' }).conflict).toBe(true);
    expect(hasTestDriveConflict(existing, { demoVehicleId: 'demo_2', consultantId: 's1', date: '2026-12-25', time: '11:00' }).conflict).toBe(true);
    expect(hasTestDriveConflict(existing, { demoVehicleId: 'demo_2', consultantId: 's2', date: '2026-12-25', time: '11:00' }).conflict).toBe(false);
  });

  it('detects delivery bay conflicts', () => {
    const existing: DeliveryRecord[] = [
      {
        id: 'd1', deliveryRef: 'DEL-1', bookingId: 'b1', customerId: 'c1', customerName: 'A',
        stockId: 'stk1', demoVin: 'V1', modelId: 'm1', variantId: 'v1', branchId: 'b1',
        coordinatorName: 'Harish', consultantId: 's1', deliveryBay: 'Bay 1',
        scheduledDate: '2026-12-26', scheduledTime: '10:30', acknowledgementChecked: false,
        status: 'Scheduled', notes: '', createdAt: '', updatedAt: '',
      },
    ];
    expect(hasDeliveryConflict(existing, { deliveryBay: 'Bay 1', coordinatorName: 'Other', scheduledDate: '2026-12-26', scheduledTime: '10:30' }).conflict).toBe(true);
    expect(hasDeliveryConflict(existing, { deliveryBay: 'Bay 2', coordinatorName: 'Other', scheduledDate: '2026-12-26', scheduledTime: '10:30' }).conflict).toBe(false);
  });
});

describe('Inventory Ageing & Profitability', () => {
  it('classifies stock ageing buckets', () => {
    expect(getStockAgeBucket(new Date().toISOString().slice(0, 10))).toBe('0–30 Days');
  });

  it('excludes reversed invoices from profitability calculation', () => {
    const invoices = [
      {
        id: '1', exShowroomPaise: toPaise(1000000), accessoriesPaise: 0, warrantyPaise: 0,
        discountPaise: 0, netSalesPaise: toPaise(1000000), acquisitionCostPaise: toPaise(850000), status: 'Paid',
      },
      {
        id: '2', exShowroomPaise: toPaise(1000000), accessoriesPaise: 0, warrantyPaise: 0,
        discountPaise: 0, netSalesPaise: toPaise(1000000), acquisitionCostPaise: toPaise(850000), status: 'Reversed',
      },
    ] as SalesInvoice[];
    const expenses = [{ amountPaise: toPaise(50000) }] as Expense[];
    const p = calculateProfitability(invoices, expenses);
    expect(p.netRevenueExclTaxPaise).toBe(toPaise(1000000));
    expect(p.grossProfitPaise).toBe(toPaise(150000));
    expect(p.operatingResultPaise).toBe(toPaise(100000));
  });

  it('escapes CSV formula-injection characters', () => {
    expect(escapeCsvCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
  });
});
