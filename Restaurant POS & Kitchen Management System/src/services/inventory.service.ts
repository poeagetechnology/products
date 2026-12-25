import Decimal from "decimal.js";
import type { BaseUnit, Ingredient, Recipe } from "@/types";

/**
 * Convert a quantity between compatible units (kg<->g, l<->ml).
 */
export function convertUnit(qty: number, from: BaseUnit, to: BaseUnit): number {
  if (from === to) return qty;
  const d = new Decimal(qty);
  if (from === "kg" && to === "g") return d.mul(1000).toNumber();
  if (from === "g" && to === "kg") return d.div(1000).toNumber();
  if (from === "l" && to === "ml") return d.mul(1000).toNumber();
  if (from === "ml" && to === "l") return d.div(1000).toNumber();
  return qty;
}

export function calculateRecipeCost(recipe: Pick<Recipe, "components">): number {
  return recipe.components
    .reduce((acc, c) => {
      const wasteMultiplier = new Decimal(1).plus(new Decimal(c.wasteFactorPercent || 0).div(100));
      const cost = new Decimal(c.baseUnitQuantity).mul(c.unitCost).mul(wasteMultiplier);
      return acc.plus(cost);
    }, new Decimal(0))
    .toDecimalPlaces(2)
    .toNumber();
}

export function calculateFoodCostPercent(recipeCost: number, netSellingPrice: number): number {
  if (netSellingPrice <= 0) return 0;
  return new Decimal(recipeCost).div(netSellingPrice).mul(100).toDecimalPlaces(2).toNumber();
}

export function calculateItemContribution(netSellingPrice: number, recipeCost: number, otherVarCost = 0): number {
  return new Decimal(netSellingPrice).minus(recipeCost).minus(otherVarCost).toDecimalPlaces(2).toNumber();
}

export function calculateStockVariance(expectedQty: number, countedQty: number): number {
  return new Decimal(countedQty).minus(expectedQty).toDecimalPlaces(3).toNumber();
}

export function isLowStock(ing: Pick<Ingredient, "currentStock" | "reorderLevel">): boolean {
  return ing.currentStock <= ing.reorderLevel;
}

export function calculateExpectedCash(
  openingCash: number,
  cashReceipts: number,
  cashAdditions: number,
  cashRefunds: number,
  cashWithdrawals: number
): number {
  return new Decimal(openingCash)
    .plus(cashReceipts)
    .plus(cashAdditions)
    .minus(cashRefunds)
    .minus(cashWithdrawals)
    .toDecimalPlaces(2)
    .toNumber();
}
