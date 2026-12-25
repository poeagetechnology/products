import type { ComparableVehicle, ConditionGrade } from '@/types/models';

export interface ValuationInput {
  manufacturingYear: number;
  odometerKm: number;
  conditionGrade: ConditionGrade;
  comparables: ComparableVehicle[];
  estimatedRefurbishmentCost: number;
  estimatedSellingExpenses: number;
  targetGrossMarginPct: number; // e.g. 12 means 12%
  sellerExpectedPrice: number;
  referenceYear?: number;
}

export interface ValuationResult {
  hasSufficientData: boolean;
  dataSufficiencyNote: string;
  baselineComparableValue: number;
  ageAdjustment: number;
  odometerAdjustment: number;
  conditionAdjustment: number;
  indicativeResaleValue: number;
  estimatedRefurbishmentCost: number;
  estimatedSellingExpenses: number;
  targetGrossMarginAmount: number;
  suggestedAcquisitionCeiling: number;
  proposedPurchaseOffer: number;
  estimatedTotalInvestment: number;
  estimatedGrossProfit: number;
  explanation: string;
}

export function calculateMedian(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 0) {
    return Math.round((sorted[mid - 1] + sorted[mid]) / 2);
  }
  return Math.round(sorted[mid]);
}

/**
 * Explainable local comparable-based valuation engine.
 * Note: To avoid double-counting condition-related repair costs,
 * conditionAdjustment reflects market desirability variance for the grade
 * (e.g., Grade A premium vs Grade B baseline), while documented refurbishment
 * costs are deducted explicitly from the resale ceiling to arrive at acquisition ceiling.
 */
export function calculateVehicleValuation(input: ValuationInput): ValuationResult {
  const { comparables, manufacturingYear, odometerKm, conditionGrade } = input;
  if (!comparables || comparables.length === 0) {
    return {
      hasSufficientData: false,
      dataSufficiencyNote: 'Insufficient comparable records selected. Select at least 1 local comparable to compute an illustrative estimate.',
      baselineComparableValue: 0,
      ageAdjustment: 0,
      odometerAdjustment: 0,
      conditionAdjustment: 0,
      indicativeResaleValue: 0,
      estimatedRefurbishmentCost: input.estimatedRefurbishmentCost,
      estimatedSellingExpenses: input.estimatedSellingExpenses,
      targetGrossMarginAmount: 0,
      suggestedAcquisitionCeiling: 0,
      proposedPurchaseOffer: 0,
      estimatedTotalInvestment: 0,
      estimatedGrossProfit: 0,
      explanation: 'No comparable records available; valuation cannot be fabricated.',
    };
  }

  // Prefer completed sale prices over asking prices when available
  const values = comparables.map((c) => c.completedSalePrice ?? c.askingPrice);
  const baselineComparableValue = calculateMedian(values);

  const avgCompYear =
    comparables.reduce((sum, c) => sum + c.manufacturingYear, 0) / comparables.length;
  const yearDiff = manufacturingYear - avgCompYear;
  // ~4% per year difference capped at +/- 20%
  const ageFactor = Math.max(-0.2, Math.min(0.2, yearDiff * 0.04));
  const ageAdjustment = Math.round(baselineComparableValue * ageFactor);

  const avgCompOdo =
    comparables.reduce((sum, c) => sum + c.odometerMid, 0) / comparables.length;
  const odoDiffPer10k = (odometerKm - avgCompOdo) / 10000;
  // -1.5% per 10,000 km above comparable average, capped at +/- 12%
  const odoFactor = Math.max(-0.12, Math.min(0.12, -odoDiffPer10k * 0.015));
  const odometerAdjustment = Math.round(baselineComparableValue * odoFactor);

  // Market desirability grade adjustment (non-double-counted with explicit refurb estimate)
  const gradeFactors: Record<ConditionGrade, number> = {
    A: 0.03,
    B: 0,
    C: -0.025,
    D: -0.06,
    Incomplete: -0.04,
  };
  const conditionAdjustment = Math.round(baselineComparableValue * gradeFactors[conditionGrade]);

  const indicativeResaleValue = Math.max(
    0,
    baselineComparableValue + ageAdjustment + odometerAdjustment + conditionAdjustment
  );

  const targetGrossMarginAmount = Math.round(
    indicativeResaleValue * (input.targetGrossMarginPct / 100)
  );

  // Acquisition ceiling explicitly subtracts refurb, selling expenses, and target margin once
  const suggestedAcquisitionCeiling = Math.max(
    0,
    indicativeResaleValue -
      input.estimatedRefurbishmentCost -
      input.estimatedSellingExpenses -
      targetGrossMarginAmount
  );

  const proposedPurchaseOffer =
    input.sellerExpectedPrice > 0
      ? Math.min(suggestedAcquisitionCeiling, Math.round(input.sellerExpectedPrice * 0.96))
      : Math.round(suggestedAcquisitionCeiling * 0.95);

  const estimatedTotalInvestment =
    proposedPurchaseOffer + input.estimatedRefurbishmentCost;

  const estimatedGrossProfit =
    indicativeResaleValue - estimatedTotalInvestment;

  const completedCount = comparables.filter((c) => c.completedSalePrice !== undefined).length;
  const dataSufficiencyNote =
    comparables.length >= 3
      ? `Good sample (${comparables.length} records, ${completedCount} completed sales)`
      : `Limited sample (${comparables.length} record${comparables.length > 1 ? 's' : ''}, ${completedCount} completed sales) — treat with caution`;

  const explanation = [
    `Median baseline from ${comparables.length} selected comparable(s): ₹${baselineComparableValue.toLocaleString('en-IN')}.`,
    `Age adjustment (${yearDiff >= 0 ? '+' : ''}${yearDiff.toFixed(1)} yrs vs avg): ${ageAdjustment >= 0 ? '+' : ''}₹${ageAdjustment.toLocaleString('en-IN')}.`,
    `Odometer adjustment (${Math.round(odometerKm - avgCompOdo).toLocaleString('en-IN')} km vs avg): ${odometerAdjustment >= 0 ? '+' : ''}₹${odometerAdjustment.toLocaleString('en-IN')}.`,
    `Grade ${conditionGrade} market desirability adjustment: ${conditionAdjustment >= 0 ? '+' : ''}₹${conditionAdjustment.toLocaleString('en-IN')} (excludes explicit refurb estimate of ₹${input.estimatedRefurbishmentCost.toLocaleString('en-IN')} to prevent double-counting).`,
    `Deducting refurb, selling expenses (₹${input.estimatedSellingExpenses.toLocaleString('en-IN')}) & ${input.targetGrossMarginPct}% target margin yields an illustrative ceiling of ₹${suggestedAcquisitionCeiling.toLocaleString('en-IN')}.`,
  ].join(' ');

  return {
    hasSufficientData: true,
    dataSufficiencyNote,
    baselineComparableValue,
    ageAdjustment,
    odometerAdjustment,
    conditionAdjustment,
    indicativeResaleValue,
    estimatedRefurbishmentCost: input.estimatedRefurbishmentCost,
    estimatedSellingExpenses: input.estimatedSellingExpenses,
    targetGrossMarginAmount,
    suggestedAcquisitionCeiling,
    proposedPurchaseOffer,
    estimatedTotalInvestment,
    estimatedGrossProfit,
    explanation,
  };
}
