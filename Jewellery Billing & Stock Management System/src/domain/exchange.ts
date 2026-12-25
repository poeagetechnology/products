import { calculateFineWeightMg } from './weights';
import { calculateMetalAmountPaise } from './pricing';

export interface ExchangeCalculationInput {
  grossWeightMg: number;
  nonMetalWeightMg: number;
  assessedFineness: number; // 1..1000
  ratePurityBasis: 'FINE_24K' | 'ASSESSED_PURITY';
  buyingRatePerGramPaise: number;
  deductionPercent: number; // e.g. 2 for 2%
  additionalChargePaise?: number;
}

export interface ExchangeCalculationResult {
  valid: boolean;
  error?: string;
  acceptedNetWeightMg: number;
  fineWeightMg: number;
  grossValuationPaise: number;
  deductionAmountPaise: number;
  calculatedValuePaise: number;
}

/**
 * Old Gold Exchange Valuation
 * ---------------------------
 * Guarantees purity reduction is NEVER double-applied:
 * - If ratePurityBasis === 'FINE_24K', multiply fineWeightMg by the pure-metal rate.
 * - If ratePurityBasis === 'ASSESSED_PURITY', multiply acceptedNetWeightMg by the assessed-purity rate.
 */
export function calculateOldGoldExchange(
  input: ExchangeCalculationInput
): ExchangeCalculationResult {
  if (input.grossWeightMg <= 0) {
    return {
      valid: false,
      error: 'Gross weight must be positive.',
      acceptedNetWeightMg: 0,
      fineWeightMg: 0,
      grossValuationPaise: 0,
      deductionAmountPaise: 0,
      calculatedValuePaise: 0,
    };
  }
  if (input.nonMetalWeightMg < 0 || input.nonMetalWeightMg >= input.grossWeightMg) {
    return {
      valid: false,
      error: 'Non-metal weight must be non-negative and less than gross weight.',
      acceptedNetWeightMg: 0,
      fineWeightMg: 0,
      grossValuationPaise: 0,
      deductionAmountPaise: 0,
      calculatedValuePaise: 0,
    };
  }
  if (input.assessedFineness <= 0 || input.assessedFineness > 1000) {
    return {
      valid: false,
      error: 'Assessed fineness must be between 1 and 1000.',
      acceptedNetWeightMg: 0,
      fineWeightMg: 0,
      grossValuationPaise: 0,
      deductionAmountPaise: 0,
      calculatedValuePaise: 0,
    };
  }

  const acceptedNetWeightMg = input.grossWeightMg - input.nonMetalWeightMg;
  const fineWeightMg = calculateFineWeightMg(acceptedNetWeightMg, input.assessedFineness);

  const basisWeightMg =
    input.ratePurityBasis === 'FINE_24K' ? fineWeightMg : acceptedNetWeightMg;
  const grossValuationPaise = calculateMetalAmountPaise(
    basisWeightMg,
    input.buyingRatePerGramPaise
  );

  const deductionPercent = Math.min(Math.max(0, input.deductionPercent), 50);
  const deductionAmountPaise = Math.round((grossValuationPaise * deductionPercent) / 100);
  const additionalChargePaise = Math.max(0, Math.round(input.additionalChargePaise ?? 0));
  const calculatedValuePaise = Math.max(
    0,
    grossValuationPaise - deductionAmountPaise - additionalChargePaise
  );

  return {
    valid: true,
    acceptedNetWeightMg,
    fineWeightMg,
    grossValuationPaise,
    deductionAmountPaise,
    calculatedValuePaise,
  };
}
