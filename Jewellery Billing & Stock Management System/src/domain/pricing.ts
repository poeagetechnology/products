import type {
  MakingChargeMethod,
  PricingMethod,
  WastageMethod,
  InvoiceLineSnapshot,
  MetalType,
} from '@/types';
import { calculateFineWeightMg } from './weights';

/**
 * Jewellery Pricing Engine (Integer Paise Precision)
 * --------------------------------------------------
 * - All monetary amounts are integers in paise (₹1 = 100 paise)
 * - Percentages passed in basis points (1% = 100 bps) or explicit percent numbers
 * - Deterministic Math.round rounding at each line component boundary
 */

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

export interface LinePricingInput {
  id: string;
  itemId: string;
  sku: string;
  barcode: string;
  name: string;
  categoryName: string;
  metal: MetalType;
  purityLabel: string;
  fineness: number;
  pricingMethod: PricingMethod;
  grossWeightMg: number;
  stoneWeightMg: number;
  otherWeightMg: number;
  netWeightMg: number;
  appliedMetalRatePaise: number; // per gram in paise
  wastageMethod: WastageMethod;
  wastageValue: number; // bps for PERCENT_OF_NET, mg for FIXED_WEIGHT_MG, paise for FIXED_AMOUNT
  makingChargeMethod: MakingChargeMethod;
  makingChargeValue: number; // bps for PERCENT_OF_METAL, paise/gram for PER_GRAM, paise for FIXED
  stoneAmountPaise: number;
  additionalChargePaise?: number;
  fixedSellingPricePaise?: number;
  lineDiscountType?: 'PERCENT' | 'FIXED';
  lineDiscountValue?: number; // bps for PERCENT, paise for FIXED
  invoiceDiscountAllocPaise?: number;
  taxRatePercent: number;
  taxInclusive?: boolean;
  acquisitionCostSnapshotPaise: number;
}

export function calculateMetalAmountPaise(netWeightMg: number, ratePerGramPaise: number): number {
  if (netWeightMg <= 0 || ratePerGramPaise <= 0) return 0;
  // netWeightMg is grams * 1000
  return Math.round((netWeightMg * ratePerGramPaise) / 1000);
}

export function calculateWastage(
  method: WastageMethod,
  value: number,
  netWeightMg: number,
  ratePerGramPaise: number
): { wastageWeightMg: number; wastageAmountPaise: number } {
  if (method === 'NONE' || value <= 0) {
    return { wastageWeightMg: 0, wastageAmountPaise: 0 };
  }
  if (method === 'PERCENT_OF_NET') {
    // value is in basis points (e.g., 5% = 500 bps)
    const wastageWeightMg = Math.round((netWeightMg * value) / 10000);
    const wastageAmountPaise = calculateMetalAmountPaise(wastageWeightMg, ratePerGramPaise);
    return { wastageWeightMg, wastageAmountPaise };
  }
  if (method === 'FIXED_WEIGHT_MG') {
    const wastageWeightMg = Math.round(value);
    const wastageAmountPaise = calculateMetalAmountPaise(wastageWeightMg, ratePerGramPaise);
    return { wastageWeightMg, wastageAmountPaise };
  }
  // FIXED_AMOUNT
  return { wastageWeightMg: 0, wastageAmountPaise: Math.round(value) };
}

export function calculateMakingChargePaise(
  method: MakingChargeMethod,
  value: number,
  metalAmountPaise: number,
  netWeightMg: number
): number {
  if (method === 'NONE' || value <= 0) return 0;
  if (method === 'PERCENT_OF_METAL') {
    // value is in basis points (e.g., 8% = 800 bps)
    return Math.round((metalAmountPaise * value) / 10000);
  }
  if (method === 'PER_GRAM') {
    // value is paise per gram
    return Math.round((netWeightMg * value) / 1000);
  }
  // FIXED_PER_PIECE or FIXED_PER_LINE
  return Math.round(value);
}

export function calculateLineSnapshot(input: LinePricingInput): InvoiceLineSnapshot {
  const fineWeightMg = calculateFineWeightMg(input.netWeightMg, input.fineness);
  const additionalChargePaise = Math.max(0, Math.round(input.additionalChargePaise ?? 0));

  let metalAmountPaise = 0;
  let wastageWeightMg = 0;
  let wastageAmountPaise = 0;
  let makingChargeAmountPaise = 0;
  let stoneAmountPaise = 0;
  let grossLineAmountPaise = 0;

  if (input.pricingMethod === 'FIXED_PRICE' && (input.fixedSellingPricePaise ?? 0) > 0) {
    // Fixed-price items must NOT add weight-based metal charges again
    grossLineAmountPaise = Math.round(input.fixedSellingPricePaise ?? 0) + additionalChargePaise;
    stoneAmountPaise = 0;
  } else {
    metalAmountPaise = calculateMetalAmountPaise(input.netWeightMg, input.appliedMetalRatePaise);
    const wastage = calculateWastage(
      input.wastageMethod,
      input.wastageValue,
      input.netWeightMg,
      input.appliedMetalRatePaise
    );
    wastageWeightMg = wastage.wastageWeightMg;
    wastageAmountPaise = wastage.wastageAmountPaise;
    makingChargeAmountPaise = calculateMakingChargePaise(
      input.makingChargeMethod,
      input.makingChargeValue,
      metalAmountPaise,
      input.netWeightMg
    );
    stoneAmountPaise = Math.max(0, Math.round(input.stoneAmountPaise));
    grossLineAmountPaise =
      metalAmountPaise +
      wastageAmountPaise +
      makingChargeAmountPaise +
      stoneAmountPaise +
      additionalChargePaise;
  }

  const lineDiscountType = input.lineDiscountType ?? 'FIXED';
  const lineDiscountValue = Math.max(0, Math.round(input.lineDiscountValue ?? 0));
  let lineDiscountAmountPaise = 0;
  if (lineDiscountType === 'PERCENT') {
    lineDiscountAmountPaise = Math.round((grossLineAmountPaise * Math.min(lineDiscountValue, 10000)) / 10000);
  } else {
    lineDiscountAmountPaise = Math.min(lineDiscountValue, grossLineAmountPaise);
  }

  const afterLineDiscount = Math.max(0, grossLineAmountPaise - lineDiscountAmountPaise);
  const invoiceDiscountAllocPaise = Math.min(
    Math.max(0, Math.round(input.invoiceDiscountAllocPaise ?? 0)),
    afterLineDiscount
  );
  const netBeforeTax = Math.max(0, afterLineDiscount - invoiceDiscountAllocPaise);

  const taxRatePercent = Math.max(0, input.taxRatePercent);
  let taxableAmountPaise = netBeforeTax;
  let taxAmountPaise = 0;

  if (input.taxInclusive && taxRatePercent > 0) {
    taxableAmountPaise = Math.round((netBeforeTax * 100) / (100 + taxRatePercent));
    taxAmountPaise = netBeforeTax - taxableAmountPaise;
  } else {
    taxAmountPaise = Math.round((netBeforeTax * taxRatePercent) / 100);
  }

  const lineTotalPaise = taxableAmountPaise + taxAmountPaise;

  return {
    id: input.id,
    itemId: input.itemId,
    sku: input.sku,
    barcode: input.barcode,
    name: input.name,
    categoryName: input.categoryName,
    metal: input.metal,
    purityLabel: input.purityLabel,
    fineness: input.fineness,
    pricingMethod: input.pricingMethod,
    grossWeightMg: input.grossWeightMg,
    stoneWeightMg: input.stoneWeightMg,
    otherWeightMg: input.otherWeightMg,
    netWeightMg: input.netWeightMg,
    fineWeightMg,
    appliedMetalRatePaise: input.appliedMetalRatePaise,
    metalAmountPaise,
    wastageMethod: input.wastageMethod,
    wastageValue: input.wastageValue,
    wastageWeightMg,
    wastageAmountPaise,
    makingChargeMethod: input.makingChargeMethod,
    makingChargeValue: input.makingChargeValue,
    makingChargeAmountPaise,
    stoneAmountPaise,
    additionalChargePaise,
    grossLineAmountPaise,
    lineDiscountType,
    lineDiscountValue,
    lineDiscountAmountPaise,
    invoiceDiscountAllocPaise,
    taxableAmountPaise,
    taxRatePercent,
    taxAmountPaise,
    lineTotalPaise,
    acquisitionCostSnapshotPaise: input.acquisitionCostSnapshotPaise,
  };
}

export interface InvoiceTotals {
  metalValuePaise: number;
  wastageValuePaise: number;
  makingChargeValuePaise: number;
  stoneValuePaise: number;
  additionalChargePaise: number;
  subtotalPaise: number;
  lineDiscountTotalPaise: number;
  invoiceDiscountPaise: number;
  taxableAmountPaise: number;
  taxAmountPaise: number;
  roundingAdjustmentPaise: number;
  invoiceTotalPaise: number;
  totalAcquisitionCostPaise: number;
}

export function calculateInvoiceTotals(
  lines: InvoiceLineSnapshot[],
  invoiceDiscountType: 'PERCENT' | 'FIXED',
  invoiceDiscountValue: number,
  roundingPolicy: 'NONE' | 'NEAREST_RUPEE' = 'NEAREST_RUPEE'
): { lines: InvoiceLineSnapshot[]; totals: InvoiceTotals } {
  const afterLineDiscountSum = lines.reduce(
    (sum, l) => sum + (l.grossLineAmountPaise - l.lineDiscountAmountPaise),
    0
  );

  let invoiceDiscountPaise = 0;
  if (invoiceDiscountType === 'PERCENT') {
    invoiceDiscountPaise = Math.round(
      (afterLineDiscountSum * Math.min(Math.max(0, invoiceDiscountValue), 10000)) / 10000
    );
  } else {
    invoiceDiscountPaise = Math.min(Math.max(0, Math.round(invoiceDiscountValue)), afterLineDiscountSum);
  }

  // Allocate invoice discount proportionally across lines
  let remainingAlloc = invoiceDiscountPaise;
  const allocatedLines = lines.map((line, idx) => {
    const lineNet = line.grossLineAmountPaise - line.lineDiscountAmountPaise;
    let alloc = 0;
    if (invoiceDiscountPaise > 0 && afterLineDiscountSum > 0) {
      if (idx === lines.length - 1) {
        alloc = Math.min(remainingAlloc, lineNet);
      } else {
        alloc = Math.min(Math.round((invoiceDiscountPaise * lineNet) / afterLineDiscountSum), lineNet);
      }
      remainingAlloc -= alloc;
    }
    const taxableAmountPaise = Math.max(0, lineNet - alloc);
    const taxAmountPaise = Math.round((taxableAmountPaise * line.taxRatePercent) / 100);
    return {
      ...line,
      invoiceDiscountAllocPaise: alloc,
      taxableAmountPaise,
      taxAmountPaise,
      lineTotalPaise: taxableAmountPaise + taxAmountPaise,
    };
  });

  const metalValuePaise = allocatedLines.reduce((s, l) => s + l.metalAmountPaise, 0);
  const wastageValuePaise = allocatedLines.reduce((s, l) => s + l.wastageAmountPaise, 0);
  const makingChargeValuePaise = allocatedLines.reduce((s, l) => s + l.makingChargeAmountPaise, 0);
  const stoneValuePaise = allocatedLines.reduce((s, l) => s + l.stoneAmountPaise, 0);
  const additionalChargePaise = allocatedLines.reduce((s, l) => s + l.additionalChargePaise, 0);
  const subtotalPaise = allocatedLines.reduce((s, l) => s + l.grossLineAmountPaise, 0);
  const lineDiscountTotalPaise = allocatedLines.reduce((s, l) => s + l.lineDiscountAmountPaise, 0);
  const taxableAmountPaise = allocatedLines.reduce((s, l) => s + l.taxableAmountPaise, 0);
  const taxAmountPaise = allocatedLines.reduce((s, l) => s + l.taxAmountPaise, 0);
  const preRoundTotal = taxableAmountPaise + taxAmountPaise;

  let roundingAdjustmentPaise = 0;
  let invoiceTotalPaise = preRoundTotal;
  if (roundingPolicy === 'NEAREST_RUPEE') {
    invoiceTotalPaise = Math.round(preRoundTotal / 100) * 100;
    roundingAdjustmentPaise = invoiceTotalPaise - preRoundTotal;
  }

  const totalAcquisitionCostPaise = allocatedLines.reduce(
    (s, l) => s + l.acquisitionCostSnapshotPaise,
    0
  );

  return {
    lines: allocatedLines,
    totals: {
      metalValuePaise,
      wastageValuePaise,
      makingChargeValuePaise,
      stoneValuePaise,
      additionalChargePaise,
      subtotalPaise,
      lineDiscountTotalPaise,
      invoiceDiscountPaise,
      taxableAmountPaise,
      taxAmountPaise,
      roundingAdjustmentPaise,
      invoiceTotalPaise,
      totalAcquisitionCostPaise,
    },
  };
}
