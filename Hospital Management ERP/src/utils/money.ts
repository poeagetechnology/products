/**
 * Integer paise arithmetic helpers to avoid floating-point rounding drift.
 * 1 INR = 100 paise.
 */

export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export type RoundingPolicy = 'nearest_rupee' | 'exact_paise' | 'round_up_rupee';

export function applyRounding(paise: number, policy: RoundingPolicy = 'exact_paise'): number {
  if (policy === 'nearest_rupee') {
    return Math.round(paise / 100) * 100;
  }
  if (policy === 'round_up_rupee') {
    return Math.ceil(paise / 100) * 100;
  }
  return Math.round(paise);
}

export interface LineCalcInput {
  quantity: number;
  unitPricePaise: number;
  discountPaise: number;
  taxRatePercent: number;
}

export interface LineCalcResult {
  lineSubtotalPaise: number;
  discountPaise: number;
  taxableAmountPaise: number;
  taxAmountPaise: number;
  lineTotalPaise: number;
}

export function calculateInvoiceLine(input: LineCalcInput): LineCalcResult {
  const qty = Math.max(0, input.quantity);
  const unitPrice = Math.max(0, Math.round(input.unitPricePaise));
  const lineSubtotalPaise = Math.round(qty * unitPrice);
  const discountPaise = Math.min(lineSubtotalPaise, Math.max(0, Math.round(input.discountPaise)));
  const taxableAmountPaise = Math.max(0, lineSubtotalPaise - discountPaise);
  const taxRate = Math.max(0, input.taxRatePercent);
  const taxAmountPaise = Math.round((taxableAmountPaise * taxRate) / 100);
  const lineTotalPaise = taxableAmountPaise + taxAmountPaise;
  return {
    lineSubtotalPaise,
    discountPaise,
    taxableAmountPaise,
    taxAmountPaise,
    lineTotalPaise,
  };
}

export function calculateInvoiceTotals(
  lines: LineCalcInput[],
  roundingPolicy: RoundingPolicy = 'exact_paise'
) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxablePaise = 0;
  let taxPaise = 0;

  for (const line of lines) {
    const res = calculateInvoiceLine(line);
    subtotalPaise += res.lineSubtotalPaise;
    discountPaise += res.discountPaise;
    taxablePaise += res.taxableAmountPaise;
    taxPaise += res.taxAmountPaise;
  }

  const rawTotalPaise = taxablePaise + taxPaise;
  const netAmountPaise = applyRounding(rawTotalPaise, roundingPolicy);
  const roundOffPaise = netAmountPaise - rawTotalPaise;

  return {
    subtotalPaise,
    discountPaise,
    taxablePaise,
    taxPaise,
    roundOffPaise,
    netAmountPaise,
  };
}

export function formatINR(paise: number, showSymbol = true): string {
  const rupees = fromPaise(paise);
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(rupees);
  return showSymbol ? `₹${formatted}` : formatted;
}
