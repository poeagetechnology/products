import type { Buyer, ConditionGrade, VehicleStock } from '@/types/models';

export interface MatchWeights {
  budget: number;
  category: number;
  brand: number;
  fuel: number;
  transmission: number;
  year: number;
  odometer: number;
  condition: number;
  branch: number;
}

export const DEFAULT_MATCH_WEIGHTS: MatchWeights = {
  budget: 25,
  category: 15,
  brand: 15,
  fuel: 12,
  transmission: 10,
  year: 8,
  odometer: 5,
  condition: 5,
  branch: 5,
};

const GRADE_RANK: Record<ConditionGrade, number> = {
  A: 4,
  B: 3,
  C: 2,
  D: 1,
  Incomplete: 0,
};

export interface VehicleMatchResult {
  vehicle: VehicleStock;
  score: number;
  matched: string[];
  unmatched: string[];
  isEligible: boolean;
}

export function matchBuyerToVehicles(
  buyer: Buyer,
  vehicles: VehicleStock[],
  weights: MatchWeights = DEFAULT_MATCH_WEIGHTS
): VehicleMatchResult[] {
  const results: VehicleMatchResult[] = [];

  for (const v of vehicles) {
    // Only eligible active inventory can be matched
    if (v.status !== 'Ready for Sale' && v.status !== 'Ready for Photography') {
      continue;
    }

    // Mandatory filter checks: hard budget ceiling (+10% grace), mandatory fuel/transmission if single strict list is omitted?
    // Here: budget must not exceed budgetMax * 1.15; minYear if specified must be met.
    if (v.askingPrice > buyer.budgetMax * 1.15) {
      continue;
    }
    if (buyer.minYear && v.manufacturingYear < buyer.minYear) {
      continue;
    }

    const matched: string[] = [];
    const unmatched: string[] = [];
    let score = 0;

    // Budget
    if (v.askingPrice >= buyer.budgetMin && v.askingPrice <= buyer.budgetMax) {
      score += weights.budget;
      matched.push('Within budget');
    } else if (v.askingPrice < buyer.budgetMin) {
      score += Math.round(weights.budget * 0.75);
      matched.push('Below budget range');
    } else {
      score += Math.round(weights.budget * 0.35);
      unmatched.push('Slightly above budget');
    }

    // Category
    if (
      buyer.preferredCategories.length === 0 ||
      buyer.preferredCategories.includes(v.category)
    ) {
      score += weights.category;
      matched.push(`Category (${v.category})`);
    } else {
      unmatched.push(`Category mismatch (${v.category})`);
    }

    // Brand
    if (
      buyer.preferredBrands.length === 0 ||
      buyer.preferredBrands.some((b) => b.toLowerCase() === v.brand.toLowerCase())
    ) {
      score += weights.brand;
      matched.push(`Brand (${v.brand})`);
    } else {
      unmatched.push(`Brand (${v.brand})`);
    }

    // Fuel
    if (buyer.preferredFuel.length === 0 || buyer.preferredFuel.includes(v.fuelType)) {
      score += weights.fuel;
      matched.push(`Fuel (${v.fuelType})`);
    } else {
      unmatched.push(`Fuel (${v.fuelType})`);
    }

    // Transmission
    if (
      buyer.preferredTransmission.length === 0 ||
      buyer.preferredTransmission.includes(v.transmission)
    ) {
      score += weights.transmission;
      matched.push(`Transmission (${v.transmission})`);
    } else {
      unmatched.push(`Transmission (${v.transmission})`);
    }

    // Year
    if (!buyer.minYear || v.manufacturingYear >= buyer.minYear) {
      score += weights.year;
      matched.push(`Year (${v.manufacturingYear})`);
    } else {
      unmatched.push(`Year (${v.manufacturingYear})`);
    }

    // Odometer
    if (!buyer.maxOdometerKm || v.odometerKm <= buyer.maxOdometerKm) {
      score += weights.odometer;
      matched.push('Odometer within limit');
    } else {
      unmatched.push('Higher odometer');
    }

    // Condition
    if (
      !buyer.minConditionGrade ||
      GRADE_RANK[v.conditionGrade] >= GRADE_RANK[buyer.minConditionGrade]
    ) {
      score += weights.condition;
      matched.push(`Grade ${v.conditionGrade}`);
    } else {
      unmatched.push(`Grade ${v.conditionGrade} below preference`);
    }

    // Branch
    if (!buyer.preferredBranchId || v.branchId === buyer.preferredBranchId) {
      score += weights.branch;
      matched.push('Preferred branch');
    } else {
      unmatched.push('Different branch');
    }

    results.push({
      vehicle: v,
      score: Math.min(100, score),
      matched,
      unmatched,
      isEligible: true,
    });
  }

  return results.sort((a, b) => b.score - a.score);
}
