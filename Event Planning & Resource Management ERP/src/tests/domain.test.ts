import { describe, it, expect } from 'vitest';
import {
  calculateLineItem, calculateDocumentTotals, getInvoiceOutstandingPaise,
  calculateBudgetSummary, calculateEventProfitability, calculatePipelineForecast,
} from '@/domain/calculations/finance';
import {
  intervalsOverlap, calculateEquipmentAvailability, detectVenueConflicts,
  detectCrewConflicts, calculateShiftHours, calculateEventReadiness,
  reconcileDispatchItem,
} from '@/domain/calculations/scheduling';
import { calculateRiskScore, getRiskLabel } from '@/domain/calculations/operations';
import { toPaise, formatINR } from '@/utils/format';

describe('Financial Calculations (integer paise)', () => {
  it('calculates line item with percentage discount and tax accurately', () => {
    const res = calculateLineItem({
      quantity: 2,
      unitRatePaise: toPaise(10000),
      discountType: 'percentage',
      discountValue: 10,
      taxRatePercent: 18,
    });
    expect(res.grossPaise).toBe(toPaise(20000));
    expect(res.discountPaise).toBe(toPaise(2000));
    expect(res.taxablePaise).toBe(toPaise(18000));
    expect(res.taxPaise).toBe(toPaise(3240));
    expect(res.lineTotalPaise).toBe(toPaise(21240));
  });

  it('calculates document totals accurately', () => {
    const totals = calculateDocumentTotals([
      { id: '1', category: 'Audio', description: 'Rig', quantity: 1, unit: 'Set', unitRatePaise: toPaise(50000), discountType: 'fixed', discountValue: toPaise(5000), taxRatePercent: 18, lineTotalPaise: 0 },
    ], toPaise(1000));
    expect(totals.subtotalPaise).toBe(toPaise(50000));
    expect(totals.discountTotalPaise).toBe(toPaise(5000));
    expect(totals.taxTotalPaise).toBe(toPaise(8100));
    expect(totals.grandTotalPaise).toBe(toPaise(54100));
  });

  it('computes invoice outstanding excluding reversed payments', () => {
    const inv: any = { id: 'inv-1', status: 'Partially Paid', grandTotalPaise: toPaise(100000) };
    const payments: any[] = [
      { status: 'Recorded', allocations: [{ targetId: 'inv-1', amountPaise: toPaise(40000) }] },
      { status: 'Reversed', allocations: [{ targetId: 'inv-1', amountPaise: toPaise(20000) }] },
    ];
    expect(getInvoiceOutstandingPaise(inv, payments)).toBe(toPaise(60000));
  });

  it('calculates budget variance and forecast cost', () => {
    const bud: any = {
      items: [
        { originalBudgetPaise: 100000, revisedBudgetPaise: 120000, committedPaise: 90000, actualRecognizedPaise: 50000, estimatedUncommittedPaise: 10000 },
      ],
    };
    const s = calculateBudgetSummary(bud);
    expect(s.variancePaise).toBe(70000);
    expect(s.remainingCommitmentPaise).toBe(40000);
    expect(s.forecastFinalCostPaise).toBe(100000);
  });

  it('computes weighted pipeline forecast', () => {
    const leads: any[] = [
      { status: 'Quotation Sent', pipelineStage: 'Quotation Sent', estimatedValuePaise: toPaise(100000) },
      { status: 'Converted', pipelineStage: 'Won', estimatedValuePaise: toPaise(200000) },
      { status: 'Lost', pipelineStage: 'New', estimatedValuePaise: toPaise(50000) },
    ];
    const f = calculatePipelineForecast(leads, {
      New: 10, 'Requirement Discussion': 25, 'Proposal Preparation': 40,
      'Quotation Sent': 50, Negotiation: 75, Approved: 90, Won: 100,
    });
    expect(f.totalPipelinePaise).toBe(toPaise(100000));
    expect(f.weightedForecastPaise).toBe(toPaise(50000));
    expect(f.conversionRate).toBe(50);
  });

  it('calculates event profitability without double-counting billed POs', () => {
    const prof = calculateEventProfitability({
      contractValuePaise: toPaise(500000),
      invoices: [{ status: 'Issued', subtotalPaise: toPaise(300000), discountTotalPaise: 0, additionalChargesPaise: 0 } as any],
      vendorBills: [{ status: 'Approved', subtotalPaise: toPaise(100000), purchaseOrderId: 'po-1' } as any],
      expenses: [{ approvalStatus: 'Approved', amountPaise: toPaise(25000) } as any],
      purchaseOrders: [{ id: 'po-1', status: 'Approved', subtotalPaise: toPaise(100000) } as any],
      vendorBookings: [],
    });
    expect(prof.recognizedDirectCostPaise).toBe(toPaise(125000));
    expect(prof.remainingCommitmentsPaise).toBe(0);
    expect(prof.billedGrossProfitPaise).toBe(toPaise(175000));
  });
});

describe('Scheduling & Resource Availability', () => {
  it('treats adjacent intervals as non-overlapping', () => {
    expect(intervalsOverlap('2026-12-01T09:00:00Z', '2026-12-01T12:00:00Z', '2026-12-01T12:00:00Z', '2026-12-01T15:00:00Z')).toBe(false);
    expect(intervalsOverlap('2026-12-01T09:00:00Z', '2026-12-01T13:00:00Z', '2026-12-01T12:00:00Z', '2026-12-01T15:00:00Z')).toBe(true);
  });

  it('calculates peak concurrent equipment availability', () => {
    const eq: any = { id: 'e1', serviceableQuantity: 10 };
    const res: any[] = [
      { id: 'r1', equipmentId: 'e1', status: 'Confirmed', allocatedQty: 4, requestedQty: 4, startDate: '2026-12-10T09:00:00Z', endDate: '2026-12-10T18:00:00Z', setupBufferHours: 0, returnBufferHours: 0 },
      { id: 'r2', equipmentId: 'e1', status: 'Confirmed', allocatedQty: 3, requestedQty: 3, startDate: '2026-12-10T12:00:00Z', endDate: '2026-12-10T20:00:00Z', setupBufferHours: 0, returnBufferHours: 0 },
    ];
    const avail = calculateEquipmentAvailability(eq, res, [], '2026-12-10T10:00:00Z', '2026-12-10T16:00:00Z');
    expect(avail.peakCommittedQty).toBe(7);
    expect(avail.availableQty).toBe(3);
  });

  it('detects venue overlap across setup to dismantle', () => {
    const existing: any[] = [
      { id: 'v1', venueId: 'ven-1', spaceName: 'Main Hall', status: 'Confirmed Internally', setupStart: '2026-12-10T06:00:00Z', dismantleEnd: '2026-12-11T10:00:00Z' },
    ];
    const conflicts = detectVenueConflicts(
      { venueId: 'ven-1', spaceName: 'Main Hall', setupStart: '2026-12-11T08:00:00Z', dismantleEnd: '2026-12-12T10:00:00Z' },
      existing,
    );
    expect(conflicts.length).toBe(1);
  });

  it('detects crew shift conflicts', () => {
    const existing: any[] = [
      { id: 'c1', personId: 'p1', personType: 'Employee', status: 'Assigned', shiftStart: '2026-12-10T08:00:00Z', shiftEnd: '2026-12-10T16:00:00Z' },
    ];
    expect(detectCrewConflicts({ personId: 'p1', personType: 'Employee', shiftStart: '2026-12-10T14:00:00Z', shiftEnd: '2026-12-10T20:00:00Z' }, existing).length).toBe(1);
  });

  it('handles overnight shift hours accurately', () => {
    expect(calculateShiftHours('2026-12-10T22:00:00Z', '2026-12-10T06:00:00Z', 60)).toBe(7);
  });

  it('calculates weighted event readiness', () => {
    const pct = calculateEventReadiness({
      readinessChecklist: [
        { key: 'a', label: 'A', weight: 60, completed: true, linkedModule: 'venues' },
        { key: 'b', label: 'B', weight: 40, completed: false, linkedModule: 'tasks' },
      ],
    });
    expect(pct).toBe(60);
  });

  it('reconciles partial equipment dispatch returns', () => {
    const rec = reconcileDispatchItem({ dispatchedQty: 10, returnedGoodQty: 6, returnedDamagedQty: 1, missingQty: 0 });
    expect(rec.accountedQty).toBe(7);
    expect(rec.outstandingQty).toBe(3);
    expect(rec.isFullyReconciled).toBe(false);
  });

  it('calculates risk score and label', () => {
    expect(calculateRiskScore(4, 5)).toBe(20);
    expect(getRiskLabel(20)).toBe('Critical');
  });

  it('formats INR currency properly', () => {
    expect(formatINR(toPaise(125000))).toContain('1,25,000');
  });
});
