import { describe, it, expect } from 'vitest';
import {
  calculateBudgetSummary,
  calculateArtistFeeNetPayable,
  calculateInvoiceTotals,
  calculatePettyCashBalance,
  calculatePayrollNetPay,
} from './finance';

describe('Finance Calculations', () => {
  it('computes budget variance and utilization accurately', () => {
    const res = calculateBudgetSummary([
      { id: '1', projectId: 'p1', department: 'Camera', category: 'Gear', description: 'a', estimatedAmount: 100000, approvedAmount: 100000, committedAmount: 80000, actualAmount: 90000, paidAmount: 50000 },
      { id: '2', projectId: 'p1', department: 'Art', category: 'Sets', description: 'b', estimatedAmount: 50000, approvedAmount: 50000, committedAmount: 40000, actualAmount: 70000, paidAmount: 70000 },
    ]);
    expect(res.approved).toBe(150000);
    expect(res.actual).toBe(160000);
    expect(res.variance).toBe(10000);
    expect(res.outstanding).toBe(40000);
    expect(res.utilizationPct).toBe(106.7);
  });

  it('computes artist fee net payable', () => {
    const net = calculateArtistFeeNetPayable({ agreedFee: 200000, reimbursements: 5000, advances: 40000, deductions: 2500 });
    expect(net).toBe(162500);
  });

  it('computes invoice totals with discount and tax using paise arithmetic', () => {
    const totals = calculateInvoiceTotals({
      lines: [{ description: 'Production', quantity: 2, unitPrice: 100000, discount: 10000 }],
      taxPercent: 18,
      paidAmount: 50000,
      credits: 0,
    });
    expect(totals.subtotal).toBe(190000);
    expect(totals.tax).toBe(34200);
    expect(totals.total).toBe(224200);
    expect(totals.outstanding).toBe(174200);
  });

  it('reconciles petty cash balance correctly', () => {
    const bal = calculatePettyCashBalance([
      { id: '1', projectId: 'p1', date: '2026-01-01', type: 'opening', description: 'Open', amount: 100000, reference: 'R1' },
      { id: '2', projectId: 'p1', date: '2026-01-02', type: 'inflow', description: 'Topup', amount: 25000, reference: 'R2' },
      { id: '3', projectId: 'p1', date: '2026-01-03', type: 'outflow', description: 'Tea', amount: 15000, reference: 'R3' },
      { id: '4', projectId: 'p1', date: '2026-01-04', type: 'return', description: 'Ret', amount: 5000, reference: 'R4' },
    ]);
    expect(bal.balance).toBe(115000);
  });

  it('computes payroll net pay', () => {
    const res = calculatePayrollNetPay(50000, 10000, 4500);
    expect(res.gross).toBe(60000);
    expect(res.net).toBe(55500);
  });
});
