import type {
  Invoice,
  InvoiceLine,
  JournalEntry,
  JournalLine,
  TaxRuleSet,
  TimesheetEntry,
} from '@/types/models';
import { addMoney, daysBetween, fromPaise, roundMoney, subtractMoney, toPaise, todayISO } from '@/utils/format';

/**
 * Decimal-safe invoice line calculation.
 */
export function calculateInvoiceLine(
  item: Pick<InvoiceLine, 'quantity' | 'unitPrice' | 'discount' | 'taxRate'>,
): { grossAmount: number; taxableAmount: number; taxAmount: number; lineTotal: number } {
  const grossPaise = Math.round(toPaise(item.unitPrice) * item.quantity);
  const discountPaise = toPaise(Math.max(0, item.discount));
  const taxablePaise = Math.max(0, grossPaise - discountPaise);
  const taxPaise = Math.round(taxablePaise * (item.taxRate / 100));
  const totalPaise = taxablePaise + taxPaise;

  return {
    grossAmount: fromPaise(grossPaise),
    taxableAmount: fromPaise(taxablePaise),
    taxAmount: fromPaise(taxPaise),
    lineTotal: fromPaise(totalPaise),
  };
}

export function calculateInvoiceTotals(lines: InvoiceLine[]): {
  taxableTotal: number;
  taxTotal: number;
  invoiceTotal: number;
} {
  return {
    taxableTotal: addMoney(...lines.map((l) => l.taxableAmount)),
    taxTotal: addMoney(...lines.map((l) => l.taxAmount)),
    invoiceTotal: addMoney(...lines.map((l) => l.lineTotal)),
  };
}

/**
 * Validate and compute payment allocations against invoices.
 * Prevents allocating beyond available payment amount or creating negative invoice balance.
 */
export function validatePaymentAllocation(
  paymentAmount: number,
  allocations: Array<{ invoiceId: string; invoiceOutstanding: number; allocatedAmount: number }>,
): { valid: boolean; error?: string; allocatedTotal: number; unallocatedAdvance: number } {
  if (paymentAmount <= 0) {
    return { valid: false, error: 'Payment amount must be greater than zero.', allocatedTotal: 0, unallocatedAdvance: 0 };
  }
  let allocatedPaise = 0;
  for (const a of allocations) {
    if (a.allocatedAmount < 0) {
      return { valid: false, error: 'Allocated amount cannot be negative.', allocatedTotal: 0, unallocatedAdvance: 0 };
    }
    if (toPaise(a.allocatedAmount) > toPaise(a.invoiceOutstanding)) {
      return {
        valid: false,
        error: `Allocation exceeds outstanding balance for invoice ${a.invoiceId}.`,
        allocatedTotal: 0,
        unallocatedAdvance: 0,
      };
    }
    allocatedPaise += toPaise(a.allocatedAmount);
  }
  const paymentPaise = toPaise(paymentAmount);
  if (allocatedPaise > paymentPaise) {
    return {
      valid: false,
      error: 'Total allocated amount exceeds the available payment amount.',
      allocatedTotal: fromPaise(allocatedPaise),
      unallocatedAdvance: 0,
    };
  }
  return {
    valid: true,
    allocatedTotal: fromPaise(allocatedPaise),
    unallocatedAdvance: fromPaise(paymentPaise - allocatedPaise),
  };
}

/**
 * Compute receivables ageing buckets relative to asOfDate.
 */
export function computeReceivablesAgeing(
  invoices: Invoice[],
  asOfDate = todayISO(),
): {
  current: number;
  days1to30: number;
  days31to60: number;
  days61to90: number;
  over90: number;
  total: number;
} {
  let current = 0;
  let days1to30 = 0;
  let days31to60 = 0;
  let days61to90 = 0;
  let over90 = 0;

  for (const inv of invoices) {
    if (inv.isArchived || inv.status === 'Cancelled' || inv.status === 'Draft' || inv.outstandingBalance <= 0) {
      continue;
    }
    const overdueDays = daysBetween(inv.dueDate, asOfDate);
    if (overdueDays <= 0) current = addMoney(current, inv.outstandingBalance);
    else if (overdueDays <= 30) days1to30 = addMoney(days1to30, inv.outstandingBalance);
    else if (overdueDays <= 60) days31to60 = addMoney(days31to60, inv.outstandingBalance);
    else if (overdueDays <= 90) days61to90 = addMoney(days61to90, inv.outstandingBalance);
    else over90 = addMoney(over90, inv.outstandingBalance);
  }

  return {
    current,
    days1to30,
    days31to60,
    days61to90,
    over90,
    total: addMoney(current, days1to30, days31to60, days61to90, over90),
  };
}

/**
 * Illustrative income tax computation from a configured TaxRuleSet.
 * Strictly a demonstration estimate — not a certified tax computation.
 */
export function estimateIncomeTax(
  taxableIncome: number,
  ruleSet?: TaxRuleSet | null,
): { configured: boolean; taxBeforeCess: number; cess: number; totalTax: number } {
  if (!ruleSet) {
    return { configured: false, taxBeforeCess: 0, cess: 0, totalTax: 0 };
  }
  const income = Math.max(0, taxableIncome);
  if (income <= ruleSet.rebateLimit) {
    return { configured: true, taxBeforeCess: 0, cess: 0, totalTax: 0 };
  }

  let tax = 0;
  let prevLimit = 0;
  for (const slab of ruleSet.slabs) {
    const upper = slab.upTo === null ? Infinity : slab.upTo;
    if (income > prevLimit) {
      const taxableSlice = Math.min(income, upper) - prevLimit;
      tax += taxableSlice * slab.rate;
      prevLimit = upper;
    } else {
      break;
    }
  }
  const taxBeforeCess = roundMoney(tax);
  const cess = roundMoney(taxBeforeCess * ruleSet.cessRate);
  return {
    configured: true,
    taxBeforeCess,
    cess,
    totalTax: addMoney(taxBeforeCess, cess),
  };
}

/**
 * Validate double-entry journal entry balancing rules.
 */
export function validateJournalLines(lines: JournalLine[]): {
  valid: boolean;
  error?: string;
  totalDebit: number;
  totalCredit: number;
} {
  const validLines = lines.filter((l) => l.accountId && (l.debit > 0 || l.credit > 0));
  if (validLines.length < 2) {
    return { valid: false, error: 'At least two valid journal lines are required.', totalDebit: 0, totalCredit: 0 };
  }
  for (const l of validLines) {
    if (l.debit < 0 || l.credit < 0) {
      return { valid: false, error: 'Debit and credit amounts cannot be negative.', totalDebit: 0, totalCredit: 0 };
    }
  }
  const totalDebit = addMoney(...validLines.map((l) => l.debit));
  const totalCredit = addMoney(...validLines.map((l) => l.credit));
  if (toPaise(totalDebit) !== toPaise(totalCredit)) {
    return {
      valid: false,
      error: `Journal is unbalanced: Debit ₹${totalDebit.toFixed(2)} ≠ Credit ₹${totalCredit.toFixed(2)}.`,
      totalDebit,
      totalCredit,
    };
  }
  return { valid: true, totalDebit, totalCredit };
}

/**
 * Derive trial balance from posted journal entries.
 */
export function computeTrialBalance(
  entries: JournalEntry[],
): Array<{ accountId: string; accountName: string; totalDebit: number; totalCredit: number; balance: number }> {
  const map = new Map<string, { accountId: string; accountName: string; totalDebit: number; totalCredit: number }>();
  for (const entry of entries) {
    if (entry.isArchived || entry.status !== 'Posted') continue;
    for (const line of entry.lines) {
      const existing = map.get(line.accountId) || {
        accountId: line.accountId,
        accountName: line.accountName,
        totalDebit: 0,
        totalCredit: 0,
      };
      existing.totalDebit = addMoney(existing.totalDebit, line.debit);
      existing.totalCredit = addMoney(existing.totalCredit, line.credit);
      map.set(line.accountId, existing);
    }
  }
  return Array.from(map.values()).map((row) => ({
    ...row,
    balance: subtractMoney(row.totalDebit, row.totalCredit),
  }));
}

/**
 * Compute timesheet duration in minutes from HH:mm strings.
 */
export function computeDurationMinutes(startTime: string, endTime: string): number {
  const [sh, sm] = startTime.split(':').map(Number);
  const [eh, em] = endTime.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  return eh * 60 + em - (sh * 60 + sm);
}

/**
 * Safe employee utilization percentage (never divides by zero).
 */
export function computeEmployeeUtilization(entries: TimesheetEntry[], capacityHours: number): {
  billableHours: number;
  nonBillableHours: number;
  totalHours: number;
  utilizationPercent: number;
  labourCost: number;
} {
  let billableMins = 0;
  let nonBillableMins = 0;
  let labourCost = 0;

  for (const e of entries) {
    if (e.isArchived) continue;
    if (e.billable) billableMins += e.durationMinutes;
    else nonBillableMins += e.durationMinutes;
    labourCost = addMoney(labourCost, roundMoney((e.durationMinutes / 60) * e.hourlyCost));
  }

  const totalMins = billableMins + nonBillableMins;
  const totalHours = roundMoney(totalMins / 60);
  const utilizationPercent = capacityHours > 0 ? roundMoney((totalHours / capacityHours) * 100) : 0;

  return {
    billableHours: roundMoney(billableMins / 60),
    nonBillableHours: roundMoney(nonBillableMins / 60),
    totalHours,
    utilizationPercent,
    labourCost,
  };
}

/**
 * Unique key generator preventing duplicate compliance instance creation.
 */
export function makeComplianceUniqueKey(
  clientId: string,
  registrationRef: string,
  templateId: string,
  filingPeriod: string,
): string {
  return `${clientId}|${registrationRef || 'NONE'}|${templateId}|${filingPeriod}`;
}
