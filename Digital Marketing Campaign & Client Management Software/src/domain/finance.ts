import type { AgencyExpense, ClientPayment, Invoice, TimesheetEntry } from '@/types/entities';

export function calculateInvoiceTotals(
  items: { qty: number; unitPricePaise: number }[],
  discountPaise: number,
  taxPercent: number,
  reimbursableAdSpendPaise = 0,
) {
  const subtotalPaise = items.reduce(
    (sum, item) => sum + Math.round(Math.max(0, item.qty) * Math.max(0, item.unitPricePaise)),
    0,
  );
  const taxablePaise = Math.max(0, subtotalPaise - Math.max(0, discountPaise));
  const taxPaise = Math.round((taxablePaise * Math.max(0, taxPercent)) / 100);
  const totalPaise = taxablePaise + taxPaise + Math.max(0, reimbursableAdSpendPaise);
  return { subtotalPaise, taxablePaise, taxPaise, totalPaise };
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'totalPaise' | 'allocatedPaidPaise' | 'dueDate' | 'status'>,
  todayISO: string = new Date().toISOString().slice(0, 10),
): Invoice['status'] {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return invoice.status;
  if (invoice.allocatedPaidPaise >= invoice.totalPaise && invoice.totalPaise > 0) {
    return 'Paid';
  }
  if (invoice.allocatedPaidPaise > 0 && invoice.allocatedPaidPaise < invoice.totalPaise) {
    return invoice.dueDate < todayISO ? 'Overdue' : 'Partially Paid';
  }
  if (invoice.dueDate < todayISO) return 'Overdue';
  return 'Unpaid';
}

export function calculateTimesheetLabourCostPaise(timesheets: TimesheetEntry[]): number {
  return timesheets
    .filter((t) => t.status === 'Approved')
    .reduce(
      (sum, t) => sum + Math.round((t.durationMinutes / 60) * t.hourlyCostSnapshotPaise),
      0,
    );
}

export interface ClientProfitabilitySummary {
  clientId: string;
  agencyServiceRevenuePaise: number;
  agencyCollectionsPaise: number;
  clientAdFundDepositsPaise: number;
  outstandingReceivablesPaise: number;
  approvedLabourCostPaise: number;
  directExpensesPaise: number;
  serviceGrossContributionPaise: number;
  marginPercent: number | null;
}

/**
 * Computes client profitability while strictly separating:
 * - Agency service revenue (excludes reimbursable ad spend)
 * - Client ad fund deposits (never counted as agency revenue)
 * - Approved internal labour cost + posted direct expenses
 */
export function calculateClientProfitability(
  clientId: string,
  invoices: Invoice[],
  payments: ClientPayment[],
  timesheets: TimesheetEntry[],
  expenses: AgencyExpense[],
): ClientProfitabilitySummary {
  const clientInvoices = invoices.filter((i) => i.clientId === clientId && i.status !== 'Voided' && i.status !== 'Draft');
  const agencyServiceRevenuePaise = clientInvoices.reduce(
    (sum, i) => sum + Math.max(0, i.subtotalPaise - i.discountPaise),
    0,
  );
  const outstandingReceivablesPaise = clientInvoices.reduce(
    (sum, i) => sum + Math.max(0, i.totalPaise - i.allocatedPaidPaise),
    0,
  );

  const clientPayments = payments.filter((p) => p.clientId === clientId);
  const agencyCollectionsPaise = clientPayments
    .filter((p) => !p.isAdFundDeposit)
    .reduce((sum, p) => sum + p.amountPaise, 0);
  const clientAdFundDepositsPaise = clientPayments
    .filter((p) => p.isAdFundDeposit)
    .reduce((sum, p) => sum + p.amountPaise, 0);

  const approvedLabourCostPaise = calculateTimesheetLabourCostPaise(
    timesheets.filter((t) => t.clientId === clientId),
  );
  const directExpensesPaise = expenses
    .filter((e) => e.clientId === clientId && e.status === 'Posted')
    .reduce((sum, e) => sum + e.amountPaise, 0);

  const serviceGrossContributionPaise =
    agencyServiceRevenuePaise - approvedLabourCostPaise - directExpensesPaise;

  const marginPercent =
    agencyServiceRevenuePaise > 0
      ? (serviceGrossContributionPaise / agencyServiceRevenuePaise) * 100
      : null;

  return {
    clientId,
    agencyServiceRevenuePaise,
    agencyCollectionsPaise,
    clientAdFundDepositsPaise,
    outstandingReceivablesPaise,
    approvedLabourCostPaise,
    directExpensesPaise,
    serviceGrossContributionPaise,
    marginPercent,
  };
}

export function buildBillingPeriodKey(
  clientId: string,
  agreementId: string,
  periodYYYYMM: string,
): string {
  return `${clientId}|${agreementId}|${periodYYYYMM}`;
}
