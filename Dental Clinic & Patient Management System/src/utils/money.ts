/**
 * Integer-paise safe currency arithmetic helpers.
 * Never use floating point math directly for billing totals.
 */
export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function formatINR(paise: number, options?: { compact?: boolean; decimals?: number }): string {
  const rupees = paiseToRupees(paise);
  if (options?.compact) {
    if (Math.abs(rupees) >= 10000000) return `₹${(rupees / 10000000).toFixed(2)}Cr`;
    if (Math.abs(rupees) >= 100000) return `₹${(rupees / 100000).toFixed(2)}L`;
    if (Math.abs(rupees) >= 1000) return `₹${(rupees / 1000).toFixed(1)}k`;
  }
  const hasFraction = Math.abs(Math.round(paise) % 100) !== 0;
  const decimals = options?.decimals ?? (hasFraction ? 2 : 0);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(rupees);
}

export function calcLineTotalsPaise(
  quantity: number,
  unitPricePaise: number,
  discountPaise = 0,
  taxRatePercent = 0
): {
  lineAmountPaise: number;
  discountPaise: number;
  netAmountPaise: number;
  taxPaise: number;
  totalPaise: number;
} {
  const safeQty = Math.max(0, Number.isFinite(quantity) ? quantity : 0);
  const safeUnit = Math.max(0, Math.round(unitPricePaise || 0));
  const lineAmountPaise = Math.round(safeQty * safeUnit);
  const clampedDiscount = Math.min(lineAmountPaise, Math.max(0, Math.round(discountPaise || 0)));
  const netAmountPaise = lineAmountPaise - clampedDiscount;
  const safeTaxRate = Math.max(0, Number.isFinite(taxRatePercent) ? taxRatePercent : 0);
  const taxPaise = Math.round((netAmountPaise * safeTaxRate) / 100);
  return {
    lineAmountPaise,
    discountPaise: clampedDiscount,
    netAmountPaise,
    taxPaise,
    totalPaise: netAmountPaise + taxPaise,
  };
}
