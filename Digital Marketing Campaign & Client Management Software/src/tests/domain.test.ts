import { describe, it, expect } from 'vitest';
import {
  aggregatePerformance,
  buildPerformanceScopeKey,
  calculateBudgetPacing,
  validateAdGroupBudget,
} from '@/domain/campaignAnalytics';
import {
  countOriginalVsPlacements,
  calculateRemainingAllowance,
} from '@/domain/deliverables';
import {
  calculateClientProfitability,
  calculateInvoiceTotals,
  deriveInvoiceStatus,
} from '@/domain/finance';
import { escapeCSVCell } from '@/utils/csv';
import { validateBackupPayload } from '@/database/backup';
import type {
  AgencyExpense,
  ClientPayment,
  ContentCalendarEntry,
  CreativeDeliverable,
  Invoice,
  PerformanceSnapshot,
  TimesheetEntry,
} from '@/types/entities';

describe('Campaign Analytics Domain', () => {
  const baseSnap: PerformanceSnapshot = {
    id: '1',
    scopeKey: buildPerformanceScopeKey('campaign', 'cam-1', '2026-12-01', 'Meta Ads'),
    clientId: 'cli-1',
    campaignId: 'cam-1',
    reportingLevel: 'campaign',
    date: '2026-12-01',
    channel: 'Meta Ads',
    impressions: 10000,
    reach: 6000,
    clicks: 200,
    linkClicks: 150,
    videoViews: 1200,
    engagements: 450,
    leads: 20,
    conversions: 5,
    attributedValuePaise: 500000, // ₹5,000
    spendPaise: 100000, // ₹1,000
    dataSourceLabel: 'Test',
    createdAt: '',
    updatedAt: '',
  };

  it('computes CTR, CPC, CPM, CPL, CPA, ROAS accurately from raw numerators', () => {
    const res = aggregatePerformance([baseSnap], 'campaign');
    expect(res.ctr).toBeCloseTo(2.0);
    expect(res.cpcPaise).toBeCloseTo(500);
    expect(res.cpmPaise).toBeCloseTo(10000);
    expect(res.cplPaise).toBeCloseTo(5000);
    expect(res.cpaPaise).toBeCloseTo(20000);
    expect(res.roas).toBeCloseTo(5.0);
    expect(res.reach).toBe(6000);
    expect(res.frequency).toBeCloseTo(10000 / 6000);
  });

  it('prevents double counting across overlapping reporting levels', () => {
    const adGroupSnap: PerformanceSnapshot = {
      ...baseSnap,
      id: '2',
      reportingLevel: 'ad_group',
      scopeKey: buildPerformanceScopeKey('ad_group', 'ag-1', '2026-12-01', 'Meta Ads'),
    };
    const res = aggregatePerformance([baseSnap, adGroupSnap], 'campaign');
    expect(res.impressions).toBe(10000);
    expect(res.spendPaise).toBe(100000);
    expect(res.recordCount).toBe(1);
  });

  it('uses null (N/A) for zero denominators and multi-scope reach', () => {
    const zeroSnap: PerformanceSnapshot = {
      ...baseSnap,
      id: 'z',
      impressions: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      spendPaise: 0,
      reach: 0,
    };
    const res = aggregatePerformance([zeroSnap], 'campaign');
    expect(res.ctr).toBeNull();
    expect(res.cpcPaise).toBeNull();
    expect(res.cplPaise).toBeNull();
    expect(res.roas).toBeNull();

    const multi = aggregatePerformance(
      [baseSnap, { ...baseSnap, id: 'c2', campaignId: 'cam-2' }],
      'campaign',
    );
    expect(multi.reach).toBeNull();
    expect(multi.frequency).toBeNull();
  });

  it('calculates budget pacing and validates ad group allocations', () => {
    const pacing = calculateBudgetPacing(1000000, 600000, '2026-12-01', '2026-12-10', '2026-12-05');
    expect(pacing.elapsedDays).toBe(5);
    expect(pacing.plannedSpendToDatePaise).toBe(500000);
    expect(pacing.utilizationPercent).toBeCloseTo(60);
    expect(pacing.status).toBe('Over Pacing');

    const ok = validateAdGroupBudget(100000, 60000, 40000);
    expect(ok.valid).toBe(true);
    const bad = validateAdGroupBudget(100000, 60000, 50000);
    expect(bad.valid).toBe(false);
  });
});

describe('Deliverables & Placements Domain', () => {
  it('separates original creative deliverables from multiple platform placements', () => {
    const del: CreativeDeliverable = {
      id: 'd1', ref: 'POEAGE-CRT-0001', clientId: 'c1', title: 'Poster 1', kind: 'Poster',
      dimensions: '1080x1080', language: 'EN', assignedToId: 'e1', dueDate: '2026-12-25',
      currentVersion: 1, revisionCount: 0, revisionAllowance: 2, isOriginalDeliverable: true,
      isChargeableExtra: false, priority: 'Medium', previewColor: '#6944B3', caption: '',
      hashtags: '', reviewNotes: '', status: 'Approved', createdAt: '', updatedAt: '',
    };
    const entries: ContentCalendarEntry[] = [
      { id: '1', ref: 'POEAGE-CNT-1', clientId: 'c1', deliverableId: 'd1', title: 'IG', category: 'Poster', platform: 'Instagram', accountLabel: '@a', plannedDate: '2026-12-25', plannedTime: '10:00', assignedManagerId: 'e1', approvalStatus: 'Approved', publishingStatus: 'Scheduled — Local Demo', captionSummary: '', createdAt: '', updatedAt: '' },
      { id: '2', ref: 'POEAGE-CNT-2', clientId: 'c1', deliverableId: 'd1', title: 'FB', category: 'Poster', platform: 'Facebook', accountLabel: '@a', plannedDate: '2026-12-25', plannedTime: '10:30', assignedManagerId: 'e1', approvalStatus: 'Approved', publishingStatus: 'Scheduled — Local Demo', captionSummary: '', createdAt: '', updatedAt: '' },
    ];
    const counts = countOriginalVsPlacements([del], entries);
    expect(counts.originalPostersCount).toBe(1);
    expect(counts.platformPlacementsCount).toBe(2);
  });

  it('computes remaining monthly allowance', () => {
    const rem = calculateRemainingAllowance({
      id: 'm1', periodKey: 'a|2026-12', clientId: 'c1', agreementId: 'a', period: '2026-12',
      contractedPosters: 30, contractedReels: 8, contractedCaptions: 38,
      completedPosters: 15, completedReels: 4, completedCaptions: 19,
      platformPlacements: 28, additionalApproved: 0, revisionsUsed: 1, revisionAllowance: 3,
      createdAt: '', updatedAt: '',
    });
    expect(rem.postersRemaining).toBe(15);
    expect(rem.utilizationPercent).toBe(50);
  });
});

describe('Finance & Profitability Domain', () => {
  it('calculates invoice totals and derives payment status', () => {
    const t = calculateInvoiceTotals([{ qty: 1, unitPricePaise: 1000000 }], 0, 18, 50000);
    expect(t.subtotalPaise).toBe(1000000);
    expect(t.taxPaise).toBe(180000);
    expect(t.totalPaise).toBe(1230000);

    expect(deriveInvoiceStatus({ totalPaise: 1000, allocatedPaidPaise: 1000, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-12-01')).toBe('Paid');
    expect(deriveInvoiceStatus({ totalPaise: 1000, allocatedPaidPaise: 500, dueDate: '2027-01-01', status: 'Unpaid' }, '2026-12-01')).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ totalPaise: 1000, allocatedPaidPaise: 0, dueDate: '2026-01-01', status: 'Unpaid' }, '2026-12-01')).toBe('Overdue');
  });

  it('keeps client ad fund deposits separate from agency service revenue', () => {
    const invoices: Invoice[] = [
      { id: 'i1', ref: 'INV1', clientId: 'c1', billingPeriod: '2026-12', invoiceDate: '', dueDate: '', items: [], subtotalPaise: 1000000, discountPaise: 0, taxPercent: 18, taxPaise: 180000, reimbursableAdSpendPaise: 500000, totalPaise: 1680000, allocatedPaidPaise: 1000000, status: 'Partially Paid', notes: '', createdAt: '', updatedAt: '' },
    ];
    const payments: ClientPayment[] = [
      { id: 'p1', ref: 'P1', clientId: 'c1', paymentDate: '', amountPaise: 1000000, method: 'UPI (Demo)', isAdFundDeposit: false, transactionRef: '', notes: '', createdAt: '', updatedAt: '' },
      { id: 'p2', ref: 'P2', clientId: 'c1', paymentDate: '', amountPaise: 2500000, method: 'Bank Transfer (Demo)', isAdFundDeposit: true, transactionRef: '', notes: '', createdAt: '', updatedAt: '' },
    ];
    const ts: TimesheetEntry[] = [
      { id: 't1', employeeId: 'e1', clientId: 'c1', workDate: '', durationMinutes: 120, description: '', billable: true, hourlyCostSnapshotPaise: 100000, status: 'Approved', createdAt: '', updatedAt: '' },
    ];
    const exp: AgencyExpense[] = [
      { id: 'e1', ref: 'E1', date: '', category: 'Freelance', clientId: 'c1', amountPaise: 200000, description: '', paymentMethod: '', status: 'Posted', createdAt: '', updatedAt: '' },
    ];
    const prof = calculateClientProfitability('c1', invoices, payments, ts, exp);
    expect(prof.agencyServiceRevenuePaise).toBe(1000000);
    expect(prof.clientAdFundDepositsPaise).toBe(2500000);
    expect(prof.approvedLabourCostPaise).toBe(200000);
    expect(prof.serviceGrossContributionPaise).toBe(600000);
  });
});

describe('Security & Backup Helpers', () => {
  it('escapes CSV formula injection prefixes', () => {
    expect(escapeCSVCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCSVCell('+1234')).toBe("'+1234");
    expect(escapeCSVCell('Normal')).toBe('Normal');
  });

  it('rejects invalid backup payloads safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ appName: 'Wrong' }).valid).toBe(false);
    expect(
      validateBackupPayload({ appName: 'Poeage GrowthDesk', schemaVersion: 1, exportedAt: '', tables: { clients: [] } }).valid,
    ).toBe(true);
  });
});
