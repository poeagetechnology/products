import Decimal from "decimal.js";
import type { OrderLine, TaxGroup } from "@/types";

Decimal.set({ precision: 20, rounding: Decimal.ROUND_HALF_UP });

export function roundMoney(val: number | Decimal): number {
  return new Decimal(val).toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toNumber();
}

export interface LinePricingResult {
  billableQty: number;
  baseAmount: number;
  modifierAmount: number;
  grossAmount: number;
  discountAmount: number;
  netBeforeTax: number;
  taxAmount: number;
  lineTotal: number;
}

export function calculateLinePricing(line: Pick<
  OrderLine,
  "quantity" | "cancelledQuantity" | "unitPrice" | "modifierPrice" | "lineDiscount" | "taxRatePercent" | "taxInclusive"
>): LinePricingResult {
  const billableQty = Math.max(0, line.quantity - (line.cancelledQuantity || 0));
  if (billableQty === 0) {
    return {
      billableQty: 0,
      baseAmount: 0,
      modifierAmount: 0,
      grossAmount: 0,
      discountAmount: 0,
      netBeforeTax: 0,
      taxAmount: 0,
      lineTotal: 0,
    };
  }
  const qty = new Decimal(billableQty);
  const base = qty.mul(new Decimal(line.unitPrice));
  const mod = qty.mul(new Decimal(line.modifierPrice || 0));
  const gross = base.plus(mod);
  const rawDiscount = new Decimal(Math.max(0, line.lineDiscount || 0));
  const discount = Decimal.min(rawDiscount, gross);
  const afterDiscount = gross.minus(discount);
  const rate = new Decimal(Math.max(0, line.taxRatePercent || 0));

  let tax: Decimal;
  let netBeforeTax: Decimal;
  let lineTotal: Decimal;

  if (line.taxInclusive) {
    // Tax = Inclusive Amount * Rate / (100 + Rate)
    tax = afterDiscount.mul(rate).div(new Decimal(100).plus(rate));
    netBeforeTax = afterDiscount.minus(tax);
    lineTotal = afterDiscount;
  } else {
    // Tax = Exclusive Amount * Rate / 100
    tax = afterDiscount.mul(rate).div(100);
    netBeforeTax = afterDiscount;
    lineTotal = afterDiscount.plus(tax);
  }

  return {
    billableQty,
    baseAmount: roundMoney(base),
    modifierAmount: roundMoney(mod),
    grossAmount: roundMoney(gross),
    discountAmount: roundMoney(discount),
    netBeforeTax: roundMoney(netBeforeTax),
    taxAmount: roundMoney(tax),
    lineTotal: roundMoney(lineTotal),
  };
}

export interface OrderPricingInput {
  lines: OrderLine[];
  orderDiscountType?: "fixed" | "percent";
  orderDiscountValue?: number;
  serviceChargePercent?: number;
  packagingCharge?: number;
  deliveryCharge?: number;
  roundingMode?: "nearest_rupee" | "none" | "nearest_50_paise";
  taxGroups?: TaxGroup[];
}

export interface OrderPricingSummary {
  subtotal: number;
  lineDiscountTotal: number;
  orderDiscountAmount: number;
  discountTotal: number;
  chargeTotal: number;
  taxTotal: number;
  taxBreakdown: { label: string; ratePercent: number; amount: number }[];
  preRoundTotal: number;
  roundingAdjustment: number;
  grandTotal: number;
}

export function calculateOrderTotals(input: OrderPricingInput): OrderPricingSummary {
  let subtotal = new Decimal(0);
  let lineDiscountTotal = new Decimal(0);
  let taxablePool = new Decimal(0);
  let baseTaxTotal = new Decimal(0);

  const lineResults = input.lines.map((l) => ({
    line: l,
    calc: calculateLinePricing(l),
  }));

  for (const { calc } of lineResults) {
    subtotal = subtotal.plus(calc.grossAmount);
    lineDiscountTotal = lineDiscountTotal.plus(calc.discountAmount);
    taxablePool = taxablePool.plus(calc.grossAmount).minus(calc.discountAmount);
    baseTaxTotal = baseTaxTotal.plus(calc.taxAmount);
  }

  // Order-level discount capped at eligible remaining subtotal
  let orderDiscountAmount = new Decimal(0);
  const discVal = new Decimal(Math.max(0, input.orderDiscountValue || 0));
  if (input.orderDiscountType === "percent") {
    const cappedPct = Decimal.min(discVal, 100);
    orderDiscountAmount = taxablePool.mul(cappedPct).div(100);
  } else if (input.orderDiscountType === "fixed") {
    orderDiscountAmount = Decimal.min(discVal, taxablePool);
  }

  const discountTotal = lineDiscountTotal.plus(orderDiscountAmount);

  // Proportionally reduce tax if order-level discount applies
  const taxRatio = taxablePool.gt(0)
    ? taxablePool.minus(orderDiscountAmount).div(taxablePool)
    : new Decimal(1);

  const taxMap = new Map<string, { label: string; ratePercent: number; amount: Decimal }>();

  for (const { line, calc } of lineResults) {
    if (calc.taxAmount <= 0) continue;
    const adjustedTax = new Decimal(calc.taxAmount).mul(taxRatio);
    const tg = input.taxGroups?.find((t) => t.id === line.taxGroupId);
    if (tg && tg.components.length > 0 && tg.totalRatePercent > 0) {
      for (const comp of tg.components) {
        const share = adjustedTax.mul(comp.ratePercent).div(tg.totalRatePercent);
        const key = `${comp.label}_${comp.ratePercent}`;
        const existing = taxMap.get(key);
        if (existing) {
          existing.amount = existing.amount.plus(share);
        } else {
          taxMap.set(key, { label: comp.label, ratePercent: comp.ratePercent, amount: share });
        }
      }
    } else {
      const key = `Tax_${line.taxRatePercent}`;
      const existing = taxMap.get(key);
      if (existing) {
        existing.amount = existing.amount.plus(adjustedTax);
      } else {
        taxMap.set(key, { label: `Tax (${line.taxRatePercent}%)`, ratePercent: line.taxRatePercent, amount: adjustedTax });
      }
    }
  }

  const taxBreakdown = Array.from(taxMap.values()).map((b) => ({
    label: b.label,
    ratePercent: b.ratePercent,
    amount: roundMoney(b.amount),
  }));

  const taxTotal = taxBreakdown.reduce((acc, b) => acc.plus(b.amount), new Decimal(0));

  const netAfterDiscount = taxablePool.minus(orderDiscountAmount);
  const serviceCharge = netAfterDiscount.mul(Math.max(0, input.serviceChargePercent || 0)).div(100);
  const packaging = new Decimal(Math.max(0, input.packagingCharge || 0));
  const delivery = new Decimal(Math.max(0, input.deliveryCharge || 0));
  const chargeTotal = serviceCharge.plus(packaging).plus(delivery);

  // Sum lineTotals adjusted by order discount
  let sumLineTotals = new Decimal(0);
  for (const { line, calc } of lineResults) {
    if (line.taxInclusive) {
      sumLineTotals = sumLineTotals.plus(new Decimal(calc.lineTotal).mul(taxRatio));
    } else {
      sumLineTotals = sumLineTotals.plus(new Decimal(calc.netBeforeTax).mul(taxRatio));
    }
  }
  const hasExclusive = lineResults.some((r) => !r.line.taxInclusive);
  const preRoundTotal = hasExclusive
    ? netAfterDiscount.plus(taxTotal).plus(chargeTotal)
    : sumLineTotals.plus(chargeTotal);

  let roundedTotal = preRoundTotal;
  if (input.roundingMode === "nearest_rupee") {
    roundedTotal = preRoundTotal.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  } else if (input.roundingMode === "nearest_50_paise") {
    roundedTotal = preRoundTotal.mul(2).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).div(2);
  }
  const roundingAdjustment = roundedTotal.minus(preRoundTotal);

  return {
    subtotal: roundMoney(subtotal),
    lineDiscountTotal: roundMoney(lineDiscountTotal),
    orderDiscountAmount: roundMoney(orderDiscountAmount),
    discountTotal: roundMoney(discountTotal),
    chargeTotal: roundMoney(chargeTotal),
    taxTotal: roundMoney(taxTotal),
    taxBreakdown,
    preRoundTotal: roundMoney(preRoundTotal),
    roundingAdjustment: roundMoney(roundingAdjustment),
    grandTotal: roundMoney(roundedTotal),
  };
}

export function calculateCashChange(cashTendered: number, appliedAmount: number): number {
  const tendered = new Decimal(Math.max(0, cashTendered));
  const applied = new Decimal(Math.max(0, appliedAmount));
  if (tendered.lt(applied)) return 0;
  return roundMoney(tendered.minus(applied));
}

export function calculateOutstanding(finalBillAmount: number, netPaid: number, refunded = 0): number {
  const bill = new Decimal(Math.max(0, finalBillAmount));
  const paid = new Decimal(Math.max(0, netPaid));
  const ref = new Decimal(Math.max(0, refunded));
  return roundMoney(Decimal.max(0, bill.minus(paid.minus(ref))));
}

export function splitAmountEqually(total: number, parts: number): number[] {
  if (parts <= 0) return [];
  const totalD = new Decimal(total);
  const base = totalD.div(parts).toDecimalPlaces(2, Decimal.ROUND_DOWN);
  const result = Array.from({ length: parts }, () => base);
  const remainder = totalD.minus(base.mul(parts));
  result[0] = result[0].plus(remainder);
  return result.map((r) => roundMoney(r));
}

export function validateSplitAmounts(total: number, splits: number[]): { valid: boolean; diff: number } {
  const sum = splits.reduce((acc, v) => acc.plus(new Decimal(v || 0)), new Decimal(0));
  const diff = roundMoney(new Decimal(total).minus(sum));
  return { valid: Math.abs(diff) <= 0.01, diff };
}
