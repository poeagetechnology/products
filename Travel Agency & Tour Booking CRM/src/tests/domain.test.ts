import { describe, expect, it, beforeEach } from 'vitest';
import {
  calculateCancellationSummary,
  calculateCommission,
  calculateComponentCost,
  calculateDepartureReadiness,
  calculateInvoiceLine,
  calculateInvoiceTotals,
  calculatePayroll,
  calculateProfitability,
  convertCurrency,
} from '@/domain/calculations/tourMath';
import {
  checkDepartureCapacity,
  checkGuideConflict,
  checkRoomingCapacity,
  checkVehicleConflict,
  detectDuplicateLead,
  validateLeadStageTransition,
} from '@/domain/validators/rules';
import { db } from '@/database/db';
import { resetAndSeedDemoDatabase } from '@/database/seed/seedData';
import {
  cancelBookingWorkflow,
  convertLeadToEnquiry,
  convertQuotationToBooking,
  generateCommissionForBooking,
  recordCustomerPayment,
  reviseQuotation,
} from '@/domain/workflows/travelWorkflows';
import { validateBackupData } from '@/database/backup/backupService';
import { formatReference } from '@/database/referenceService';

describe('Tour Costing & Financial Calculations', () => {
  it('formats reference numbers properly', () => {
    expect(formatReference('LEAD', 1)).toBe('LEAD-00001');
    expect(formatReference('BK', 42, 2026)).toBe('BK-2026-00042');
  });

  it('calculates component cost with multiplier and fx rate', () => {
    expect(calculateComponentCost({ quantity: 2, unitCost: 3500, durationMultiplier: 3, exchangeRate: 1 })).toBe(21000);
    expect(calculateComponentCost({ quantity: 1, unitCost: 100, durationMultiplier: 2, exchangeRate: 84 })).toBe(16800);
  });

  it('distinguishes gross margin from markup and handles division by zero', () => {
    const p = calculateProfitability(10000, 8000);
    expect(p.grossProfit).toBe(2000);
    expect(p.grossMarginPercent).toBe(20);
    expect(p.markupPercent).toBe(25);

    const zero = calculateProfitability(0, 0);
    expect(zero.grossMarginPercent).toBe(0);
    expect(zero.markupPercent).toBe(0);
  });

  it('calculates invoice line & totals accurately', () => {
    const line = calculateInvoiceLine({ quantity: 2, unitPrice: 10000, discount: 1000, taxRate: 5 });
    expect(line.lineTotal).toBe(19000);
    expect(line.taxAmount).toBe(950);

    const totals = calculateInvoiceTotals(
      [{ id: '1', category: 'Tour', description: 'Test', quantity: 2, unitPrice: 10000, discount: 1000, taxRate: 5, ...line }],
      5000,
      0,
    );
    expect(totals.subtotal).toBe(20000);
    expect(totals.discountTotal).toBe(1000);
    expect(totals.taxTotal).toBe(950);
    expect(totals.totalAmount).toBe(19950);
    expect(totals.outstandingAmount).toBe(14950);
  });

  it('caps cancellation refund within eligible amount', () => {
    const res = calculateCancellationSummary({ amountPaid: 20000, supplierCharges: 5000, adminFee: 1000 });
    expect(res.proposedRefund).toBe(14000);

    const over = calculateCancellationSummary({ amountPaid: 5000, supplierCharges: 6000, adminFee: 1000 });
    expect(over.proposedRefund).toBe(0);
  });

  it('calculates commission & payroll accurately', () => {
    const comm = calculateCommission(
      { id: 'r1', name: 'GP 8%', basis: 'Percent of Gross Profit', value: 8, minBookingValue: 10000, isActive: true },
      { netSellingAmount: 50000, estimatedGrossProfit: 10000, amountPaid: 25000 },
    );
    expect(comm.commissionAmount).toBe(800);

    const pay = calculatePayroll({ basicSalary: 30000, allowances: 5000, approvedCommissions: 2000, deductions: 1800 });
    expect(pay.grossPay).toBe(37000);
    expect(pay.netPay).toBe(35200);
  });

  it('calculates departure readiness and currency conversion', () => {
    expect(calculateDepartureReadiness([true, true, false, true])).toBe(75);
    expect(convertCurrency(100, 'USD', 'INR', { INR: 1, USD: 84 })).toBe(8400);
  });
});

describe('Domain Validators & Conflict Detection', () => {
  it('enforces departure capacity and prevents overbooking', () => {
    const dep = { totalCapacity: 20, confirmedTravelers: 16, tentativeTravelers: 2 };
    expect(checkDepartureCapacity(dep, 2).allowed).toBe(true);
    expect(checkDepartureCapacity(dep, 3).allowed).toBe(false);
  });

  it('detects overlapping vehicle & driver conflicts', () => {
    const existing = [
      {
        id: '1',
        referenceNumber: 'VAS-1',
        branchId: 'br-erode',
        bookingId: 'bk-1',
        bookingRef: 'BK-2026-00001',
        vehicleId: 'veh-1',
        vehicleName: 'Innova',
        driverId: 'drv-1',
        driverName: 'Kumar',
        pickupCity: 'Erode',
        dropLocation: 'Ooty',
        startDate: '2027-01-10',
        endDate: '2027-01-14',
        travelerCount: 4,
        contractedCost: 12000,
        notes: '',
        status: 'Confirmed — Demo' as const,
        createdAt: '',
        updatedAt: '',
        createdBy: '',
        updatedBy: '',
      },
    ];
    expect(checkVehicleConflict(existing, { vehicleId: 'veh-1', driverId: 'drv-2', startDate: '2027-01-12', endDate: '2027-01-16' }).conflict).toBe(true);
    expect(checkVehicleConflict(existing, { vehicleId: 'veh-2', driverId: 'drv-1', startDate: '2027-01-13', endDate: '2027-01-15' }).conflict).toBe(true);
    expect(checkVehicleConflict(existing, { vehicleId: 'veh-1', driverId: 'drv-1', startDate: '2027-01-15', endDate: '2027-01-18' }).conflict).toBe(false);
  });

  it('detects overlapping guide conflicts and room capacity', () => {
    expect(
      checkGuideConflict(
        [
          {
            id: '1',
            referenceNumber: 'GAS-1',
            branchId: 'br-erode',
            bookingId: 'bk-1',
            bookingRef: 'BK-1',
            guideId: 'g1',
            guideName: 'Guide',
            coordinatorId: 'c1',
            destinationName: 'Goa',
            startDate: '2027-02-01',
            endDate: '2027-02-05',
            contractedFee: 6000,
            notes: '',
            status: 'Assigned',
            createdAt: '',
            updatedAt: '',
            createdBy: '',
            updatedBy: '',
          },
        ],
        { guideId: 'g1', startDate: '2027-02-04', endDate: '2027-02-07' },
      ).conflict,
    ).toBe(true);

    expect(checkRoomingCapacity({ capacity: 2, travelerIds: ['t1', 't2'] }, 't3').allowed).toBe(false);
    expect(checkRoomingCapacity({ capacity: 2, travelerIds: ['t1'] }, 't1').allowed).toBe(false);
  });

  it('requires reason when moving lead to Lost and detects duplicate leads', () => {
    expect(validateLeadStageTransition('Qualified', 'Lost', {}).allowed).toBe(false);
    expect(validateLeadStageTransition('Qualified', 'Lost', { hasLostReason: true }).allowed).toBe(true);
    expect(
      detectDuplicateLead(
        [{ id: '1', customerName: 'Aravind Kumar', phone: '+91 98XXX XX111', destinationInterest: 'Ooty', status: 'Active' }],
        { customerName: 'aravind kumar', phone: '+91 98XXX XX111', destinationInterest: 'Ooty' },
      ),
    ).toBe(true);
  });

  it('rejects invalid backup files safely', () => {
    expect(validateBackupData(null).valid).toBe(false);
    expect(validateBackupData({ schemaVersion: 99, tables: {} }).valid).toBe(false);
    expect(validateBackupData({ schemaVersion: 1, tables: { branches: [] } }).valid).toBe(false);
  });
});

describe('End-to-End IndexedDB Travel Workflows', () => {
  beforeEach(async () => {
    await resetAndSeedDemoDatabase();
  });

  it('converts lead to enquiry, revises quotation, converts to booking once, records payment, and cancels', async () => {
    // 1. Convert lead -> enquiry
    const { enquiry } = await convertLeadToEnquiry('lead-1');
    expect(enquiry.referenceNumber).toMatch(/^ENQ-/);

    // 2. Revise quotation preserving original
    const origBefore = await db.quotations.get('quo-1');
    const revised = await reviseQuotation('quo-1');
    expect(revised.version).toBe((origBefore?.version ?? 1) + 1);
    const origAfter = await db.quotations.get('quo-1');
    expect(origAfter?.version).toBe(origBefore?.version);

    // 3. Convert accepted quotation to booking
    const bk = await convertQuotationToBooking(revised.id, { departureId: 'dep-5' });
    expect(bk.referenceNumber).toMatch(/^BK-/);

    // 4. Prevent duplicate booking conversion
    await expect(convertQuotationToBooking(revised.id)).rejects.toThrow(/already been converted/i);

    // 5. Record customer payment & verify updated balance
    const pmt = await recordCustomerPayment({
      bookingId: bk.id,
      amount: 10000,
      method: 'UPI — Simulated',
      isDeposit: true,
      paymentDate: '2026-12-21',
    });
    expect(pmt.referenceNumber).toMatch(/^RCT-/);
    const updatedBk = await db.bookings.get(bk.id);
    expect(updatedBk?.amountPaid).toBe(10000);

    // 6. Cancel booking & verify refund record generated
    const { cancellation, refund } = await cancelBookingWorkflow({
      bookingId: bk.id,
      reason: 'Schedule change',
      supplierCharges: 1500,
      adminFee: 500,
    });
    expect(cancellation.referenceNumber).toMatch(/^CAN-/);
    expect(refund?.amount).toBe(8000);
    const cancelledBk = await db.bookings.get(bk.id);
    expect(cancelledBk?.status).toBe('Cancelled');
  });

  it('prevents duplicate commission generation for the same booking', async () => {
    // Find a completed booking without a commission
    const completed = await db.bookings.where('status').equals('Completed').toArray();
    const existingComs = await db.commissions.toArray();
    const target = completed.find((b) => !existingComs.some((c) => c.bookingId === b.id));
    if (target) {
      const c1 = await generateCommissionForBooking(target.id);
      expect(c1.commissionAmount).toBeGreaterThan(0);
      await expect(generateCommissionForBooking(target.id)).rejects.toThrow(/already exists/i);
    } else {
      await expect(generateCommissionForBooking(completed[0].id)).rejects.toThrow(/already exists/i);
    }
  });
});
