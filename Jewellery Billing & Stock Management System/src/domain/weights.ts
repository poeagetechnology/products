/**
 * Jewellery Weight & Precision Engine
 * -----------------------------------
 * - Metal weights are stored as integer milligrams (mg): 1 g = 1000 mg
 * - Gemstone weights are stored as integer millicarats (mct): 1 ct = 1000 mct
 * - Conversion standard: 1 carat = 0.2 grams = 200 mg (1 mct = 0.2 mg)
 * - Never subtract raw carat values directly from gram values.
 */

export const MG_PER_GRAM = 1000;
export const MCT_PER_CARAT = 1000;
export const MG_PER_CARAT = 200; // 1 ct = 0.2 g = 200 mg

export function gramsToMg(grams: number): number {
  if (!Number.isFinite(grams)) return 0;
  return Math.round(grams * MG_PER_GRAM);
}

export function mgToGrams(mg: number): number {
  if (!Number.isFinite(mg)) return 0;
  return mg / MG_PER_GRAM;
}

export function caratsToMct(carats: number): number {
  if (!Number.isFinite(carats)) return 0;
  return Math.round(carats * MCT_PER_CARAT);
}

export function mctToCarats(mct: number): number {
  if (!Number.isFinite(mct)) return 0;
  return mct / MCT_PER_CARAT;
}

export function caratsToMg(carats: number): number {
  if (!Number.isFinite(carats)) return 0;
  return Math.round(carats * MG_PER_CARAT);
}

export function mctToMg(mct: number): number {
  if (!Number.isFinite(mct)) return 0;
  return Math.round((mct * MG_PER_CARAT) / MCT_PER_CARAT);
}

export interface WeightValidationResult {
  valid: boolean;
  error?: string;
  netWeightMg: number;
}

export function calculateNetWeightMg(
  grossWeightMg: number,
  stoneWeightMg = 0,
  otherWeightMg = 0
): WeightValidationResult {
  if (!Number.isInteger(grossWeightMg) || grossWeightMg <= 0) {
    return { valid: false, error: 'Gross weight must be a positive value.', netWeightMg: 0 };
  }
  if (!Number.isInteger(stoneWeightMg) || stoneWeightMg < 0) {
    return { valid: false, error: 'Stone weight cannot be negative.', netWeightMg: 0 };
  }
  if (!Number.isInteger(otherWeightMg) || otherWeightMg < 0) {
    return { valid: false, error: 'Other non-metal weight cannot be negative.', netWeightMg: 0 };
  }
  if (stoneWeightMg > grossWeightMg) {
    return { valid: false, error: 'Stone weight cannot exceed gross weight.', netWeightMg: 0 };
  }
  const netWeightMg = grossWeightMg - stoneWeightMg - otherWeightMg;
  if (netWeightMg < 0) {
    return {
      valid: false,
      error: 'Combined stone and non-metal weights cannot exceed gross weight.',
      netWeightMg: 0,
    };
  }
  return { valid: true, netWeightMg };
}

export function calculateFineWeightMg(netWeightMg: number, fineness: number): number {
  if (!Number.isFinite(netWeightMg) || netWeightMg <= 0) return 0;
  if (!Number.isFinite(fineness) || fineness <= 0 || fineness > 1000) {
    throw new Error(`Invalid fineness value: ${fineness}. Must be between 1 and 1000.`);
  }
  return Math.round((netWeightMg * fineness) / 1000);
}

/**
 * Derive purity-adjusted rate per gram (in paise) from a base purity rate (e.g. 24K / 999)
 */
export function derivePurityRatePaise(
  baseRatePerGramPaise: number,
  targetFineness: number,
  baseFineness = 999
): number {
  if (baseRatePerGramPaise <= 0 || targetFineness <= 0 || baseFineness <= 0) return 0;
  return Math.round((baseRatePerGramPaise * targetFineness) / baseFineness);
}
