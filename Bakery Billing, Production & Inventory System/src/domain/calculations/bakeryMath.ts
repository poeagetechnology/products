import type { UnitCode } from '@/types/models';
import { roundMoney } from '@/utils/format';

// Weight & volume conversions strictly within the same dimension.
const WEIGHT_TO_G: Partial<Record<UnitCode, number>> = {
  kg: 1000,
  g: 1,
};

const VOLUME_TO_ML: Partial<Record<UnitCode, number>> = {
  l: 1000,
  ml: 1,
};

export function canConvertUnits(from: UnitCode, to: UnitCode): boolean {
  if (from === to) return true;
  if (from in WEIGHT_TO_G && to in WEIGHT_TO_G) return true;
  if (from in VOLUME_TO_ML && to in VOLUME_TO_ML) return true;
  return false;
}

export function convertUnit(qty: number, from: UnitCode, to: UnitCode): number {
  if (!Number.isFinite(qty)) return 0;
  if (from === to) return qty;
  if (from in WEIGHT_TO_G && to in WEIGHT_TO_G) {
    const grams = qty * (WEIGHT_TO_G[from] as number);
    return grams / (WEIGHT_TO_G[to] as number);
  }
  if (from in VOLUME_TO_ML && to in VOLUME_TO_ML) {
    const ml = qty * (VOLUME_TO_ML[from] as number);
    return ml / (VOLUME_TO_ML[to] as number);
  }
  throw new Error(`Incompatible unit conversion: cannot convert '${from}' to '${to}' without an explicit conversion factor.`);
}

export function formatReferenceNumber(
  prefix: string,
  year: number | null,
  sequence: number,
  padLength = 5
): string {
  const padded = String(Math.max(1, sequence)).padStart(padLength, '0');
  return year ? `${prefix}-${year}-${padded}` : `${prefix}-${padded}`;
}

export interface CostingInput {
  materialCost: number;
  packagingCost: number;
  laborAllowance: number;
  overheadAllowance: number;
  expectedOutput: number;
  expectedLossPercent?: number;
}

export interface CostingResult {
  materialCost: number;
  packagingCost: number;
  conversionCost: number;
  estimatedBatchCost: number;
  sellableOutput: number;
  estimatedUnitCost: number;
}

export function calculateRecipeCosting(input: CostingInput): CostingResult {
  const materialCost = roundMoney(Math.max(0, input.materialCost));
  const packagingCost = roundMoney(Math.max(0, input.packagingCost));
  const conversionCost = roundMoney(Math.max(0, input.laborAllowance) + Math.max(0, input.overheadAllowance));
  const estimatedBatchCost = roundMoney(materialCost + packagingCost + conversionCost);
  const lossFactor = 1 - Math.min(0.95, Math.max(0, input.expectedLossPercent ?? 0) / 100);
  const sellableOutput = Math.max(0, input.expectedOutput * lossFactor);
  const estimatedUnitCost = sellableOutput > 0 ? roundMoney(estimatedBatchCost / sellableOutput) : 0;

  return {
    materialCost,
    packagingCost,
    conversionCost,
    estimatedBatchCost,
    sellableOutput: Math.round(sellableOutput * 100) / 100,
    estimatedUnitCost,
  };
}

export function calculateIngredientLineCost(convertedQty: number, unitCost: number): number {
  return roundMoney(Math.max(0, convertedQty) * Math.max(0, unitCost));
}

export function calculateScalingFactor(recipeOutput: number, plannedQty: number): number {
  if (!Number.isFinite(recipeOutput) || recipeOutput <= 0) return 0;
  return Math.max(0, plannedQty) / recipeOutput;
}

export function calculateSuggestedProduction(params: {
  confirmedDemand: number;
  safetyStock: number;
  forecast?: number;
  availableStock: number;
  incomingProduction: number;
}): number {
  const required = params.confirmedDemand + params.safetyStock + (params.forecast ?? 0);
  const supply = params.availableStock + params.incomingProduction;
  return Math.max(0, Math.ceil(required - supply));
}

export function calculateShortage(requiredQty: number, eligibleAvailableQty: number): number {
  return Math.max(0, roundMoney(requiredQty - Math.max(0, eligibleAvailableQty)));
}

export function calculateBatchYield(plannedQty: number, totalOutput: number, acceptableOutput: number) {
  const safePlanned = Math.max(0, plannedQty);
  const safeTotal = Math.max(0, totalOutput);
  const safeAcceptable = Math.min(safeTotal, Math.max(0, acceptableOutput));
  const rejectedQty = Math.max(0, safeTotal - safeAcceptable);
  const yieldPercent = safePlanned > 0 ? Math.round((safeAcceptable / safePlanned) * 10000) / 100 : 0;
  return {
    acceptableOutput: safeAcceptable,
    rejectedQty,
    yieldPercent,
  };
}

export function calculateActualUnitCost(allocatedBatchCost: number, acceptableOutput: number): number {
  if (acceptableOutput <= 0) return 0;
  return roundMoney(Math.max(0, allocatedBatchCost) / acceptableOutput);
}

export function calculateProfitMetrics(netSellingPrice: number, unitCost: number) {
  const grossProfit = roundMoney(netSellingPrice - unitCost);
  const grossMarginPercent = netSellingPrice > 0 ? Math.round((grossProfit / netSellingPrice) * 10000) / 100 : 0;
  const markupPercent = unitCost > 0 ? Math.round((grossProfit / unitCost) * 10000) / 100 : 0;
  return {
    grossProfit,
    grossMarginPercent,
    markupPercent,
  };
}

export interface CartCalcItem {
  quantity: number;
  unitPrice: number;
  discountAmount: number;
  taxRate: number;
}

export interface CartTotals {
  subtotal: number;
  lineDiscounts: number;
  billDiscount: number;
  totalDiscount: number;
  taxableAmount: number;
  taxAmount: number;
  rawTotal: number;
  roundingAdjustment: number;
  finalTotal: number;
}

export function calculateCartTotals(items: CartCalcItem[], billDiscount = 0): CartTotals {
  let subtotal = 0;
  let lineDiscounts = 0;
  let taxAmount = 0;
  let taxableAmount = 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    const gross = roundMoney(qty * Math.max(0, item.unitPrice));
    const disc = roundMoney(Math.min(gross, Math.max(0, item.discountAmount)));
    subtotal = roundMoney(subtotal + gross);
    lineDiscounts = roundMoney(lineDiscounts + disc);
  }

  const afterLine = Math.max(0, roundMoney(subtotal - lineDiscounts));
  const safeBillDisc = roundMoney(Math.min(afterLine, Math.max(0, billDiscount)));
  const totalDiscount = roundMoney(lineDiscounts + safeBillDisc);

  // Proportionally distribute bill discount before tax calculation
  const billDiscRatio = afterLine > 0 ? safeBillDisc / afterLine : 0;

  for (const item of items) {
    const qty = Math.max(0, item.quantity);
    const gross = roundMoney(qty * Math.max(0, item.unitPrice));
    const lineDisc = roundMoney(Math.min(gross, Math.max(0, item.discountAmount)));
    const netBeforeBill = Math.max(0, gross - lineDisc);
    const lineTaxable = roundMoney(netBeforeBill * (1 - billDiscRatio));
    taxableAmount = roundMoney(taxableAmount + lineTaxable);
    taxAmount = roundMoney(taxAmount + lineTaxable * (Math.max(0, item.taxRate) / 100));
  }

  const rawTotal = roundMoney(taxableAmount + taxAmount);
  const rounded = Math.round(rawTotal);
  const roundingAdjustment = roundMoney(rounded - rawTotal);

  return {
    subtotal,
    lineDiscounts,
    billDiscount: safeBillDisc,
    totalDiscount,
    taxableAmount,
    taxAmount,
    rawTotal,
    roundingAdjustment,
    finalTotal: rounded,
  };
}

export function calculateCashReconciliation(params: {
  openingBalance: number;
  cashSales: number;
  cashRefunds: number;
  cashExpenses: number;
  countedClosingCash: number;
}) {
  const expectedClosingCash = roundMoney(
    params.openingBalance + params.cashSales - params.cashRefunds - params.cashExpenses
  );
  const variance = roundMoney(params.countedClosingCash - expectedClosingCash);
  return { expectedClosingCash, variance };
}

export function calculatePayroll(params: {
  basicSalary: number;
  allowances: number;
  deductions: number;
}) {
  const grossPay = roundMoney(Math.max(0, params.basicSalary) + Math.max(0, params.allowances));
  const netPay = roundMoney(Math.max(0, grossPay - Math.max(0, params.deductions)));
  return { grossPay, netPay };
}

export function calculateWastageCost(quantity: number, unitCost: number): number {
  return roundMoney(Math.max(0, quantity) * Math.max(0, unitCost));
}

export function calculateStockVariance(countedQty: number, systemQty: number): number {
  return roundMoney(countedQty - systemQty);
}

export function calculateExpiryStatus(
  expiryDateIso: string | undefined,
  alertDays = 3,
  referenceDate: Date = new Date()
): 'Available' | 'Approaching Recorded Expiry' | 'Recorded Expired' {
  if (!expiryDateIso) return 'Available';
  const exp = new Date(expiryDateIso);
  if (Number.isNaN(exp.getTime())) return 'Available';
  const startOfRef = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate()).getTime();
  const startOfExp = new Date(exp.getFullYear(), exp.getMonth(), exp.getDate()).getTime();
  const diffDays = Math.floor((startOfExp - startOfRef) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'Recorded Expired';
  if (diffDays <= alertDays) return 'Approaching Recorded Expiry';
  return 'Available';
}

export function calculateDepositBalance(totalAmount: number, depositPaid: number): number {
  return roundMoney(Math.max(0, Math.max(0, totalAmount) - Math.max(0, depositPaid)));
}

export function validateRefundAmount(requestedRefund: number, maxEligibleAmount: number): boolean {
  return requestedRefund > 0 && roundMoney(requestedRefund) <= roundMoney(maxEligibleAmount);
}

export function validatePaymentAllocation(amount: number, outstandingBalance: number): boolean {
  return amount > 0 && roundMoney(amount) <= roundMoney(outstandingBalance);
}
