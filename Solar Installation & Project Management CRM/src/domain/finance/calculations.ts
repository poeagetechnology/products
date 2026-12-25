import { differenceInCalendarDays, parseISO } from 'date-fns';
import type { Invoice, InvoiceStatus } from '@/types/entities';

export interface LineItemCalcInput {
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxPct: number;
}

export function calculateLineTotal(item: LineItemCalcInput): {
  subtotalPaise: number;
  taxPaise: number;
  lineTotalPaise: number;
} {
  const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
  const unitPrice = Math.max(0, Math.round(item.unitPricePaise || 0));
  const gross = Math.round(qty * unitPrice);
  const discount = Math.min(gross, Math.max(0, Math.round(item.discountPaise || 0)));
  const subtotalPaise = gross - discount;
  const taxPct = Math.min(100, Math.max(0, item.taxPct || 0));
  const taxPaise = Math.round((subtotalPaise * taxPct) / 100);
  return {
    subtotalPaise,
    taxPaise,
    lineTotalPaise: subtotalPaise + taxPaise,
  };
}

export function calculateDocumentTotals(items: LineItemCalcInput[], roundOffToRupee = false) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity || 0);
    const gross = Math.round(qty * Math.max(0, item.unitPricePaise || 0));
    const disc = Math.min(gross, Math.max(0, Math.round(item.discountPaise || 0)));
    const calc = calculateLineTotal(item);
    subtotalPaise += gross;
    discountPaise += disc;
    taxPaise += calc.taxPaise;
  }

  const rawTotal = subtotalPaise - discountPaise + taxPaise;
  const roundedTotal = roundOffToRupee ? Math.round(rawTotal / 100) * 100 : rawTotal;
  const roundOffPaise = roundedTotal - rawTotal;

  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    roundOffPaise,
    totalPaise: roundedTotal,
  };
}

export function deriveInvoiceBalance(invoice: Pick<Invoice, 'totalPaise' | 'paidPaise' | 'creditPaise'>): number {
  return Math.max(0, invoice.totalPaise - invoice.paidPaise - invoice.creditPaise);
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'totalPaise' | 'paidPaise' | 'creditPaise' | 'dueDate' | 'status'>,
  todayDateStr?: string
): InvoiceStatus {
  if (invoice.status === 'Draft' || invoice.status === 'Voided') return invoice.status;
  const balance = deriveInvoiceBalance(invoice);
  if (balance <= 0 && invoice.totalPaise > 0) return 'Paid';
  if (invoice.paidPaise > 0 && balance > 0) return 'Partially Paid';
  const refDate = todayDateStr ? parseISO(todayDateStr) : new Date();
  const overdueDays = differenceInCalendarDays(refDate, parseISO(invoice.dueDate));
  if (overdueDays > 0 && balance > 0) return 'Overdue';
  return 'Unpaid';
}

export type AgingBucket = 'Not Due' | '1-30 Days' | '31-60 Days' | '61-90 Days' | 'More Than 90 Days';

export function getAgingBucket(dueDateStr: string, referenceDate = new Date()): { bucket: AgingBucket; overdueDays: number } {
  const overdueDays = Math.max(0, differenceInCalendarDays(referenceDate, parseISO(dueDateStr)));
  if (overdueDays === 0) return { bucket: 'Not Due', overdueDays: 0 };
  if (overdueDays <= 30) return { bucket: '1-30 Days', overdueDays };
  if (overdueDays <= 60) return { bucket: '31-60 Days', overdueDays };
  if (overdueDays <= 90) return { bucket: '61-90 Days', overdueDays };
  return { bucket: 'More Than 90 Days', overdueDays };
}

export function validateMilestonePercentages(percentages: number[]): { valid: boolean; total: number } {
  const total = Math.round(percentages.reduce((acc, p) => acc + (Number.isFinite(p) ? p : 0), 0) * 100) / 100;
  return { valid: Math.abs(total - 100) < 0.01, total };
}

export function calculateProjectProfitability(params: {
  contractValuePaise: number;
  estimatedMaterialCostPaise: number;
  estimatedLabourCostPaise: number;
  estimatedOtherCostPaise: number;
  actualConsumedMaterialPaise: number;
  postedExpensePaise: number;
  invoicedRevenuePaise: number;
  collectedPaise: number;
}) {
  const estimatedTotalCostPaise =
    params.estimatedMaterialCostPaise + params.estimatedLabourCostPaise + params.estimatedOtherCostPaise;
  const actualTotalCostPaise = params.actualConsumedMaterialPaise + params.postedExpensePaise;
  const estimatedMarginPaise = params.contractValuePaise - estimatedTotalCostPaise;
  const recordedGrossContributionPaise = params.invoicedRevenuePaise - actualTotalCostPaise;
  const costVariancePaise = actualTotalCostPaise - estimatedTotalCostPaise;
  const outstandingReceivablesPaise = Math.max(0, params.invoicedRevenuePaise - params.collectedPaise);

  return {
    estimatedTotalCostPaise,
    actualTotalCostPaise,
    estimatedMarginPaise,
    estimatedMarginPct: params.contractValuePaise > 0 ? (estimatedMarginPaise / params.contractValuePaise) * 100 : 0,
    recordedGrossContributionPaise,
    recordedMarginPct:
      params.invoicedRevenuePaise > 0 ? (recordedGrossContributionPaise / params.invoicedRevenuePaise) * 100 : 0,
    costVariancePaise,
    outstandingReceivablesPaise,
  };
}
