import type {
  LineItem, Invoice, ClientPayment, VendorBill, VendorPayment,
  Expense, EventBudget, PurchaseOrder, VendorBooking, Lead, PipelineStage,
} from '@/types/erp';

/** Calculate a single line item total in integer paise */
export function calculateLineItem(item: {
  quantity: number;
  unitRatePaise: number;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  taxRatePercent: number;
}): {
  grossPaise: number;
  discountPaise: number;
  taxablePaise: number;
  taxPaise: number;
  lineTotalPaise: number;
} {
  const qty = Math.max(0, Number.isFinite(item.quantity) ? item.quantity : 0);
  const rate = Math.max(0, Math.round(item.unitRatePaise));
  const grossPaise = Math.round(qty * rate);

  let discountPaise = 0;
  if (item.discountType === 'percentage') {
    const pct = Math.min(100, Math.max(0, item.discountValue));
    discountPaise = Math.round((grossPaise * pct) / 100);
  } else {
    discountPaise = Math.min(grossPaise, Math.max(0, Math.round(item.discountValue)));
  }

  const taxablePaise = Math.max(0, grossPaise - discountPaise);
  const taxPct = Math.max(0, item.taxRatePercent);
  const taxPaise = Math.round((taxablePaise * taxPct) / 100);
  const lineTotalPaise = taxablePaise + taxPaise;

  return { grossPaise, discountPaise, taxablePaise, taxPaise, lineTotalPaise };
}

/** Calculate document totals from line items */
export function calculateDocumentTotals(
  items: LineItem[],
  additionalChargesPaise = 0,
): {
  subtotalPaise: number;
  discountTotalPaise: number;
  taxTotalPaise: number;
  grandTotalPaise: number;
} {
  let subtotalPaise = 0;
  let discountTotalPaise = 0;
  let taxTotalPaise = 0;

  for (const item of items) {
    const calc = calculateLineItem(item);
    subtotalPaise += calc.grossPaise;
    discountTotalPaise += calc.discountPaise;
    taxTotalPaise += calc.taxPaise;
  }

  const extra = Math.max(0, Math.round(additionalChargesPaise));
  const grandTotalPaise = subtotalPaise - discountTotalPaise + taxTotalPaise + extra;

  return { subtotalPaise, discountTotalPaise, taxTotalPaise, grandTotalPaise };
}

/** Calculate valid allocated payments for a given invoice */
export function getInvoicePaidPaise(invoiceId: string, payments: ClientPayment[]): number {
  let total = 0;
  for (const p of payments) {
    if (p.status !== 'Recorded') continue;
    for (const alloc of p.allocations) {
      if (alloc.targetId === invoiceId) {
        total += alloc.amountPaise;
      }
    }
  }
  return total;
}

/** Outstanding balance for an invoice */
export function getInvoiceOutstandingPaise(invoice: Invoice, payments: ClientPayment[]): number {
  if (invoice.status === 'Void' || invoice.status === 'Draft') return 0;
  const paid = getInvoicePaidPaise(invoice.id, payments);
  return Math.max(0, invoice.grandTotalPaise - paid);
}

/** Calculate valid allocated payments for a given vendor bill */
export function getVendorBillPaidPaise(billId: string, payments: VendorPayment[]): number {
  let total = 0;
  for (const p of payments) {
    if (p.status !== 'Recorded') continue;
    for (const alloc of p.allocations) {
      if (alloc.targetId === billId) {
        total += alloc.amountPaise;
      }
    }
  }
  return total;
}

/** Outstanding balance for a vendor bill */
export function getVendorBillOutstandingPaise(bill: VendorBill, payments: VendorPayment[]): number {
  if (bill.status === 'Void' || bill.status === 'Draft') return 0;
  const paid = getVendorBillPaidPaise(bill.id, payments);
  return Math.max(0, bill.totalAmountPaise - paid);
}

/** Event budget variance and forecast final cost */
export function calculateBudgetSummary(budget: EventBudget | undefined): {
  originalPaise: number;
  revisedPaise: number;
  committedPaise: number;
  actualRecognizedPaise: number;
  remainingCommitmentPaise: number;
  estimatedUncommittedPaise: number;
  forecastFinalCostPaise: number;
  variancePaise: number;
  utilizationPercent: number;
} {
  if (!budget) {
    return {
      originalPaise: 0,
      revisedPaise: 0,
      committedPaise: 0,
      actualRecognizedPaise: 0,
      remainingCommitmentPaise: 0,
      estimatedUncommittedPaise: 0,
      forecastFinalCostPaise: 0,
      variancePaise: 0,
      utilizationPercent: 0,
    };
  }
  let originalPaise = 0;
  let revisedPaise = 0;
  let committedPaise = 0;
  let actualRecognizedPaise = 0;
  let estimatedUncommittedPaise = 0;

  for (const item of budget.items) {
    originalPaise += item.originalBudgetPaise;
    revisedPaise += item.revisedBudgetPaise;
    committedPaise += item.committedPaise;
    actualRecognizedPaise += item.actualRecognizedPaise;
    estimatedUncommittedPaise += item.estimatedUncommittedPaise;
  }

  const remainingCommitmentPaise = Math.max(0, committedPaise - actualRecognizedPaise);
  const forecastFinalCostPaise = actualRecognizedPaise + remainingCommitmentPaise + estimatedUncommittedPaise;
  const variancePaise = revisedPaise - actualRecognizedPaise;
  const utilizationPercent = revisedPaise > 0 ? Math.round((actualRecognizedPaise / revisedPaise) * 100) : 0;

  return {
    originalPaise,
    revisedPaise,
    committedPaise,
    actualRecognizedPaise,
    remainingCommitmentPaise,
    estimatedUncommittedPaise,
    forecastFinalCostPaise,
    variancePaise,
    utilizationPercent,
  };
}

/** Calculate event gross profit avoiding double counting */
export function calculateEventProfitability(params: {
  contractValuePaise: number;
  invoices: Invoice[];
  vendorBills: VendorBill[];
  expenses: Expense[];
  purchaseOrders: PurchaseOrder[];
  vendorBookings: VendorBooking[];
}): {
  invoicedExTaxPaise: number;
  recognizedDirectCostPaise: number;
  remainingCommitmentsPaise: number;
  forecastFinalCostPaise: number;
  billedGrossProfitPaise: number;
  forecastGrossProfitPaise: number;
  grossMarginPercent: number;
} {
  const validInvoices = params.invoices.filter((i) => i.status !== 'Void' && i.status !== 'Draft');
  const invoicedExTaxPaise = validInvoices.reduce(
    (sum, inv) => sum + (inv.subtotalPaise - inv.discountTotalPaise + inv.additionalChargesPaise),
    0,
  );

  // Recognize approved vendor bills (excluding tax? keep bill subtotal for direct cost) + approved independent expenses
  const validBills = params.vendorBills.filter((b) =>
    ['Approved', 'Partially Paid', 'Paid', 'Overdue'].includes(b.status),
  );
  const billCostPaise = validBills.reduce((sum, b) => sum + b.subtotalPaise, 0);
  const approvedExpenses = params.expenses.filter((e) => e.approvalStatus === 'Approved');
  const expenseCostPaise = approvedExpenses.reduce((sum, e) => sum + e.amountPaise, 0);
  const recognizedDirectCostPaise = billCostPaise + expenseCostPaise;

  // Remaining commitments from POs and bookings not yet covered by vendor bills
  const billedPoIds = new Set(validBills.map((b) => b.purchaseOrderId).filter(Boolean));
  const billedBookingIds = new Set(validBills.map((b) => b.vendorBookingId).filter(Boolean));

  const openPoCommit = params.purchaseOrders
    .filter((po) => ['Approved', 'Ordered Manually', 'Partially Received'].includes(po.status) && !billedPoIds.has(po.id))
    .reduce((sum, po) => sum + po.subtotalPaise, 0);

  const openBookingCommit = params.vendorBookings
    .filter((vb) => ['Confirmation Recorded', 'In Progress'].includes(vb.status) && !billedBookingIds.has(vb.id))
    .reduce((sum, vb) => sum + vb.agreedAmountPaise, 0);

  const remainingCommitmentsPaise = openPoCommit + openBookingCommit;
  const forecastFinalCostPaise = recognizedDirectCostPaise + remainingCommitmentsPaise;

  const billedGrossProfitPaise = invoicedExTaxPaise - recognizedDirectCostPaise;
  const forecastGrossProfitPaise = params.contractValuePaise - forecastFinalCostPaise;
  const grossMarginPercent =
    invoicedExTaxPaise > 0
      ? Number(((billedGrossProfitPaise / invoicedExTaxPaise) * 100).toFixed(1))
      : params.contractValuePaise > 0
        ? Number(((forecastGrossProfitPaise / params.contractValuePaise) * 100).toFixed(1))
        : 0;

  return {
    invoicedExTaxPaise,
    recognizedDirectCostPaise,
    remainingCommitmentsPaise,
    forecastFinalCostPaise,
    billedGrossProfitPaise,
    forecastGrossProfitPaise,
    grossMarginPercent,
  };
}

/** Calculate weighted pipeline forecast from leads */
export function calculatePipelineForecast(
  leads: Lead[],
  stageProbabilities: Record<PipelineStage, number>,
): {
  totalPipelinePaise: number;
  weightedForecastPaise: number;
  conversionRate: number;
  avgOpportunityPaise: number;
  lostValuePaise: number;
} {
  const active = leads.filter((l) => !['Lost', 'Archived', 'Converted'].includes(l.status));
  const converted = leads.filter((l) => l.status === 'Converted');
  const lost = leads.filter((l) => l.status === 'Lost');

  const totalPipelinePaise = active.reduce((s, l) => s + l.estimatedValuePaise, 0);
  const weightedForecastPaise = active.reduce((s, l) => {
    const prob = stageProbabilities[l.pipelineStage] ?? 0;
    return s + Math.round((l.estimatedValuePaise * prob) / 100);
  }, 0);
  const closedTotal = converted.length + lost.length;
  const conversionRate = closedTotal > 0 ? Number(((converted.length / closedTotal) * 100).toFixed(1)) : 0;
  const avgOpportunityPaise = active.length > 0 ? Math.round(totalPipelinePaise / active.length) : 0;
  const lostValuePaise = lost.reduce((s, l) => s + l.estimatedValuePaise, 0);

  return { totalPipelinePaise, weightedForecastPaise, conversionRate, avgOpportunityPaise, lostValuePaise };
}
