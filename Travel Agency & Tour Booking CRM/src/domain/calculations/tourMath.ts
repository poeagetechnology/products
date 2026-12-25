import type { CostComponent, InvoiceLine, CommissionRule } from '@/types/models';
import { roundMoney } from '@/utils/format';

export interface ComponentCalcInput {
  quantity: number;
  unitCost: number;
  durationMultiplier?: number;
  exchangeRate?: number;
}

export function calculateComponentCost(input: ComponentCalcInput): number {
  const qty = Number.isFinite(input.quantity) ? input.quantity : 0;
  const unit = Number.isFinite(input.unitCost) ? input.unitCost : 0;
  const mult =
    input.durationMultiplier !== undefined && Number.isFinite(input.durationMultiplier)
      ? input.durationMultiplier
      : 1;
  const fx =
    input.exchangeRate !== undefined && Number.isFinite(input.exchangeRate) && input.exchangeRate > 0
      ? input.exchangeRate
      : 1;
  return roundMoney(qty * unit * mult * fx);
}

export function calculateTotalSupplierCost(components: CostComponent[], includeOptional = false): number {
  const total = components
    .filter((c) => includeOptional || !c.isOptional)
    .reduce(
      (sum, c) =>
        sum +
        calculateComponentCost({
          quantity: c.quantity,
          unitCost: c.unitCost,
          durationMultiplier: c.durationMultiplier,
          exchangeRate: c.exchangeRate,
        }),
      0,
    );
  return roundMoney(total);
}

export function calculateProfitability(netSellingAmount: number, costAmount: number) {
  const net = roundMoney(netSellingAmount);
  const cost = roundMoney(costAmount);
  const grossProfit = roundMoney(net - cost);
  const grossMarginPercent = net > 0 ? roundMoney((grossProfit / net) * 100) : 0;
  const markupPercent = cost > 0 ? roundMoney((grossProfit / cost) * 100) : 0;
  return {
    netSellingAmount: net,
    costAmount: cost,
    grossProfit,
    grossMarginPercent,
    markupPercent,
  };
}

export function calculateInvoiceLine(line: {
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
}): Pick<InvoiceLine, 'lineTotal' | 'taxAmount'> {
  const gross = roundMoney(Math.max(0, line.quantity) * Math.max(0, line.unitPrice));
  const safeDiscount = roundMoney(Math.min(gross, Math.max(0, line.discount)));
  const taxable = roundMoney(gross - safeDiscount);
  const taxAmount = roundMoney((taxable * Math.max(0, line.taxRate)) / 100);
  return {
    lineTotal: taxable,
    taxAmount,
  };
}

export function calculateInvoiceTotals(
  lines: InvoiceLine[],
  amountPaid = 0,
  creditAdjusted = 0,
) {
  const subtotal = roundMoney(lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0));
  const discountTotal = roundMoney(lines.reduce((s, l) => s + l.discount, 0));
  const taxTotal = roundMoney(lines.reduce((s, l) => s + l.taxAmount, 0));
  const totalAmount = roundMoney(subtotal - discountTotal + taxTotal);
  const outstandingAmount = roundMoney(Math.max(0, totalAmount - amountPaid - creditAdjusted));
  return {
    subtotal,
    discountTotal,
    taxTotal,
    totalAmount,
    outstandingAmount,
  };
}

export function calculateCancellationSummary(input: {
  amountPaid: number;
  supplierCharges: number;
  adminFee: number;
  proposedCredit?: number;
}) {
  const paid = roundMoney(Math.max(0, input.amountPaid));
  const supplier = roundMoney(Math.max(0, input.supplierCharges));
  const admin = roundMoney(Math.max(0, input.adminFee));
  const credit = roundMoney(Math.max(0, input.proposedCredit ?? 0));
  const maxEligible = roundMoney(Math.max(0, paid - supplier - admin - credit));
  return {
    amountPaid: paid,
    totalDeductions: roundMoney(supplier + admin),
    maxRefundable: maxEligible,
    proposedRefund: maxEligible,
  };
}

export function calculateCommission(
  rule: CommissionRule,
  booking: {
    netSellingAmount: number;
    estimatedGrossProfit: number;
    amountPaid: number;
  },
): { basisAmount: number; commissionAmount: number } {
  if (!rule.isActive || booking.netSellingAmount < rule.minBookingValue) {
    return { basisAmount: 0, commissionAmount: 0 };
  }
  switch (rule.basis) {
    case 'Fixed Per Booking':
      return { basisAmount: booking.netSellingAmount, commissionAmount: roundMoney(rule.value) };
    case 'Percent of Sales':
      return {
        basisAmount: booking.netSellingAmount,
        commissionAmount: roundMoney((booking.netSellingAmount * rule.value) / 100),
      };
    case 'Percent of Gross Profit':
      return {
        basisAmount: Math.max(0, booking.estimatedGrossProfit),
        commissionAmount: roundMoney((Math.max(0, booking.estimatedGrossProfit) * rule.value) / 100),
      };
    case 'Percent of Collected':
      return {
        basisAmount: booking.amountPaid,
        commissionAmount: roundMoney((booking.amountPaid * rule.value) / 100),
      };
    default:
      return { basisAmount: 0, commissionAmount: 0 };
  }
}

export function calculatePayroll(input: {
  basicSalary: number;
  allowances: number;
  approvedCommissions: number;
  deductions: number;
}) {
  const grossPay = roundMoney(
    Math.max(0, input.basicSalary) +
      Math.max(0, input.allowances) +
      Math.max(0, input.approvedCommissions),
  );
  const netPay = roundMoney(Math.max(0, grossPay - Math.max(0, input.deductions)));
  return { grossPay, netPay };
}

export function calculateDepartureReadiness(checks: boolean[]): number {
  if (checks.length === 0) return 0;
  const completed = checks.filter(Boolean).length;
  return Math.round((completed / checks.length) * 100);
}

export function convertCurrency(
  amount: number,
  fromCurrency: string,
  toCurrency: string,
  rates: Record<string, number>,
): number {
  if (fromCurrency === toCurrency) return roundMoney(amount);
  const fromRate = rates[fromCurrency] ?? 1;
  const toRate = rates[toCurrency] ?? 1;
  const inInr = amount * fromRate;
  return roundMoney(inInr / (toRate || 1));
}
