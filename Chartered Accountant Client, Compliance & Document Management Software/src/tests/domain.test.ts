import { describe, expect, it } from 'vitest';
import {
  calculateInvoiceLine,
  calculateInvoiceTotals,
  computeDurationMinutes,
  computeEmployeeUtilization,
  computeReceivablesAgeing,
  computeTrialBalance,
  estimateIncomeTax,
  makeComplianceUniqueKey,
  validateJournalLines,
  validatePaymentAllocation,
} from '@/services/calculation.service';
import { hasPermission } from '@/app/permissions';
import { getAssessmentYear, maskDIN, maskPAN, sanitizeCsvCell } from '@/utils/format';
import { isValidGSTIN, isValidIndianMobile, isValidPAN, isValidTAN } from '@/utils/validators';
import { validateBackupPayload } from '@/database/backup';
import type { Invoice, JournalEntry, TaxRuleSet } from '@/types/models';

describe('Financial & Invoice Calculations', () => {
  it('calculates decimal-safe invoice line amounts', () => {
    const line = calculateInvoiceLine({ quantity: 2, unitPrice: 1500.5, discount: 100, taxRate: 18 });
    expect(line.grossAmount).toBe(3001);
    expect(line.taxableAmount).toBe(2901);
    expect(line.taxAmount).toBe(522.18);
    expect(line.lineTotal).toBe(3423.18);
  });

  it('aggregates invoice totals accurately', () => {
    const totals = calculateInvoiceTotals([
      { id: '1', description: 'A', sacCode: '998231', quantity: 1, unitPrice: 1000, discount: 0, taxRate: 18, taxableAmount: 1000, taxAmount: 180, lineTotal: 1180 },
      { id: '2', description: 'B', sacCode: '998232', quantity: 1, unitPrice: 500, discount: 0, taxRate: 18, taxableAmount: 500, taxAmount: 90, lineTotal: 590 },
    ]);
    expect(totals.taxableTotal).toBe(1500);
    expect(totals.taxTotal).toBe(270);
    expect(totals.invoiceTotal).toBe(1770);
  });

  it('prevents over-allocation and treats excess payment as unallocated advance', () => {
    const bad = validatePaymentAllocation(1000, [{ invoiceId: 'INV-1', invoiceOutstanding: 800, allocatedAmount: 900 }]);
    expect(bad.valid).toBe(false);

    const excess = validatePaymentAllocation(1200, [{ invoiceId: 'INV-1', invoiceOutstanding: 1000, allocatedAmount: 1000 }]);
    expect(excess.valid).toBe(true);
    expect(excess.allocatedTotal).toBe(1000);
    expect(excess.unallocatedAdvance).toBe(200);
  });

  it('buckets receivable ageing correctly', () => {
    const base: Invoice = {
      id: '1', invoiceNo: 'INV-1', clientId: 'c1', financialYear: '2026-27', date: '2026-01-01', dueDate: '2026-12-25',
      billingName: 'X', billingAddress: '', placeOfSupply: 'TN', lines: [], taxableTotal: 100, taxTotal: 18,
      invoiceTotal: 118, amountPaid: 0, creditAdjusted: 0, outstandingBalance: 118, status: 'Overdue', terms: '', notes: '',
      createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', isArchived: false,
    };

    const ageing = computeReceivablesAgeing([
      { ...base, id: 'a', dueDate: '2026-12-25', outstandingBalance: 100 },
      { ...base, id: 'b', dueDate: '2026-12-10', outstandingBalance: 200 },
      { ...base, id: 'c', dueDate: '2026-11-10', outstandingBalance: 300 },
      { ...base, id: 'd', dueDate: '2026-10-05', outstandingBalance: 400 },
      { ...base, id: 'e', dueDate: '2026-08-01', outstandingBalance: 500 },
    ], '2026-12-23');

    expect(ageing.current).toBe(100);
    expect(ageing.days1to30).toBe(200);
    expect(ageing.days31to60).toBe(300);
    expect(ageing.days61to90).toBe(400);
    expect(ageing.over90).toBe(500);
    expect(ageing.total).toBe(1500);
  });
});

describe('Tax Rules & Double-Entry Accounting', () => {
  it('returns configured=false when no tax rule set exists', () => {
    expect(estimateIncomeTax(1000000, null).configured).toBe(false);
  });

  it('computes illustrative slab tax with rebate limit', () => {
    const rule: TaxRuleSet = {
      id: 't1', assessmentYear: '2027-28', regime: 'New', standardDeduction: 75000,
      slabs: [{ upTo: 300000, rate: 0 }, { upTo: 700000, rate: 0.05 }, { upTo: null, rate: 0.1 }],
      cessRate: 0.04, rebateLimit: 700000, sourceLabel: 'Demo', isDemoConfig: true,
      createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', isArchived: false,
    };
    expect(estimateIncomeTax(650000, rule).totalTax).toBe(0);
    expect(estimateIncomeTax(1000000, rule).taxBeforeCess).toBe(50000);
    expect(estimateIncomeTax(1000000, rule).totalTax).toBe(52000);
  });

  it('rejects unbalanced journals and accepts balanced journals', () => {
    expect(validateJournalLines([
      { accountId: 'a1', accountName: 'Cash', debit: 1000, credit: 0 },
      { accountId: 'a2', accountName: 'Sales', debit: 0, credit: 900 },
    ]).valid).toBe(false);

    expect(validateJournalLines([
      { accountId: 'a1', accountName: 'Cash', debit: 1000, credit: 0 },
      { accountId: 'a2', accountName: 'Sales', debit: 0, credit: 1000 },
    ]).valid).toBe(true);
  });

  it('derives trial balance from posted entries only', () => {
    const entries: JournalEntry[] = [
      {
        id: '1', clientId: 'c1', financialYear: '2026-27', voucherNo: 'JV-1', voucherType: 'Journal',
        date: '2026-12-01', totalDebit: 500, totalCredit: 500, narration: '', status: 'Posted',
        lines: [
          { accountId: 'a1', accountName: 'Cash', debit: 500, credit: 0 },
          { accountId: 'a2', accountName: 'Income', debit: 0, credit: 500 },
        ],
        createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', isArchived: false,
      },
      {
        id: '2', clientId: 'c1', financialYear: '2026-27', voucherNo: 'JV-2', voucherType: 'Journal',
        date: '2026-12-02', totalDebit: 200, totalCredit: 200, narration: '', status: 'Draft',
        lines: [
          { accountId: 'a1', accountName: 'Cash', debit: 200, credit: 0 },
          { accountId: 'a2', accountName: 'Income', debit: 0, credit: 200 },
        ],
        createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', isArchived: false,
      },
    ];
    const tb = computeTrialBalance(entries);
    expect(tb.find((r) => r.accountId === 'a1')?.balance).toBe(500);
    expect(tb.find((r) => r.accountId === 'a2')?.balance).toBe(-500);
  });
});

describe('Domain Utilities, Validators, Permissions & Safety', () => {
  it('computes timesheet durations and safe utilization without dividing by zero', () => {
    expect(computeDurationMinutes('09:30', '12:00')).toBe(150);
    expect(computeEmployeeUtilization([], 0).utilizationPercent).toBe(0);
  });

  it('generates deterministic compliance duplicate-prevention keys', () => {
    expect(makeComplianceUniqueKey('c1', '33ABC', 'tpl1', 'Nov 2026')).toBe('c1|33ABC|tpl1|Nov 2026');
  });

  it('validates structural Indian tax identifiers', () => {
    expect(isValidPAN('ABCDE1234F')).toBe(true);
    expect(isValidPAN('INVALID')).toBe(false);
    expect(isValidGSTIN('33ABCDE1234F1Z5')).toBe(true);
    expect(isValidTAN('CMBD12345A')).toBe(true);
    expect(isValidIndianMobile('9842200001')).toBe(true);
  });

  it('maps financial year to assessment year and masks identifiers', () => {
    expect(getAssessmentYear('2026-27')).toBe('2027-28');
    expect(maskPAN('ABCDE1234F')).toBe('ABXXXXX4F');
    expect(maskDIN('08123456')).toBe('XXXX3456');
  });

  it('neutralizes CSV formula injection', () => {
    expect(sanitizeCsvCell('=SUM(A1:A2)')).toBe(`"'=SUM(A1:A2)"`);
  });

  it('enforces role-based permissions', () => {
    expect(hasPermission('super_admin', 'manage_settings', 'settings')).toBe(true);
    expect(hasPermission('article_assistant', 'approve', 'audits')).toBe(false);
    expect(hasPermission('client_demo_user', 'view', 'settings')).toBe(false);
  });

  it('rejects malformed backup payloads', () => {
    expect(validateBackupPayload({ foo: 'bar' }).valid).toBe(false);
    expect(
      validateBackupPayload({
        appName: 'Poeage CA Practice Manager',
        schemaVersion: 1,
        exportedAt: '2026-12-23T00:00:00Z',
        tables: { clients: [] },
      }).valid,
    ).toBe(true);
  });
});
