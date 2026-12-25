import type { BudgetItem, Invoice, PettyCashEntry, ArtistFee } from '@/database/schema';
import { toPaise, fromPaise } from '@/lib/utils';

export function calculateBudgetSummary(items: BudgetItem[]) {
  let estimated = 0;
  let approved = 0;
  let committed = 0;
  let actual = 0;
  let paid = 0;

  for (const item of items) {
    estimated += toPaise(item.estimatedAmount);
    approved += toPaise(item.approvedAmount);
    committed += toPaise(item.committedAmount);
    actual += toPaise(item.actualAmount);
    paid += toPaise(item.paidAmount);
  }

  const variance = actual - approved;
  const outstanding = Math.max(0, actual - paid);
  const utilizationPct = approved > 0 ? Math.round((actual / approved) * 1000) / 10 : 0;

  return {
    estimated: fromPaise(estimated),
    approved: fromPaise(approved),
    committed: fromPaise(committed),
    actual: fromPaise(actual),
    paid: fromPaise(paid),
    outstanding: fromPaise(outstanding),
    variance: fromPaise(variance),
    utilizationPct,
  };
}

export function calculateArtistFeeNetPayable(fee: Pick<ArtistFee, 'agreedFee' | 'reimbursements' | 'advances' | 'deductions'>): number {
  const netPaise =
    toPaise(fee.agreedFee) +
    toPaise(fee.reimbursements) -
    toPaise(fee.advances) -
    toPaise(fee.deductions);
  return fromPaise(Math.max(0, netPaise));
}

export function calculateInvoiceTotals(inv: Pick<Invoice, 'lines' | 'taxPercent' | 'paidAmount' | 'credits'>) {
  let netSubPaise = 0;
  for (const line of inv.lines) {
    const gross = toPaise(line.quantity * line.unitPrice);
    const disc = toPaise(line.discount);
    netSubPaise += Math.max(0, gross - disc);
  }
  const taxPaise = Math.round((netSubPaise * (inv.taxPercent || 0)) / 100);
  const totalPaise = netSubPaise + taxPaise;
  const outstandingPaise = Math.max(
    0,
    totalPaise - toPaise(inv.paidAmount || 0) - toPaise(inv.credits || 0)
  );
  return {
    subtotal: fromPaise(netSubPaise),
    tax: fromPaise(taxPaise),
    total: fromPaise(totalPaise),
    outstanding: fromPaise(outstandingPaise),
  };
}

export function calculatePettyCashBalance(entries: PettyCashEntry[]) {
  let opening = 0;
  let inflows = 0;
  let outflows = 0;
  let returns = 0;
  for (const e of entries) {
    const p = toPaise(e.amount);
    if (e.type === 'opening') opening += p;
    else if (e.type === 'inflow') inflows += p;
    else if (e.type === 'outflow') outflows += p;
    else if (e.type === 'return') returns += p;
  }
  const expectedClosing = opening + inflows - outflows + returns;
  return {
    opening: fromPaise(opening),
    inflows: fromPaise(inflows),
    outflows: fromPaise(outflows),
    returns: fromPaise(returns),
    balance: fromPaise(expectedClosing),
  };
}

export function calculatePayrollNetPay(basicSalary: number, allowances: number, deductions: number) {
  const gross = toPaise(basicSalary) + toPaise(allowances);
  const net = Math.max(0, gross - toPaise(deductions));
  return {
    gross: fromPaise(gross),
    net: fromPaise(net),
  };
}
