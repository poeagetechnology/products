import { describe, expect, it } from "vitest";
import {
  calculateCashChange,
  calculateLinePricing,
  calculateOrderTotals,
  calculateOutstanding,
  splitAmountEqually,
  validateSplitAmounts,
} from "@/services/pricing.service";
import {
  calculateExpectedCash,
  calculateFoodCostPercent,
  calculateItemContribution,
  calculateRecipeCost,
  calculateStockVariance,
  convertUnit,
  isLowStock,
} from "@/services/inventory.service";
import { validateBackupJSON } from "@/services/backup.service";
import { deriveKOTStatus } from "@/services/kitchen.service";
import type { OrderLine, TaxGroup } from "@/types";

const makeLine = (overrides: Partial<OrderLine> = {}): OrderLine => ({
  id: "ol_1",
  menuItemId: "item_1",
  itemNameSnapshot: "Masala Dosa",
  quantity: 2,
  sentQuantity: 0,
  servedQuantity: 0,
  cancelledQuantity: 0,
  unitPrice: 100,
  modifierPrice: 0,
  modifiers: [],
  lineDiscount: 0,
  taxRatePercent: 5,
  taxInclusive: false,
  taxGroupId: "tax_gst5",
  stationId: "st_1",
  stationNameSnapshot: "South Indian",
  requiresKitchen: true,
  itemStatus: "unsent",
  stockConsumedQty: 0,
  ...overrides,
});

const gst5: TaxGroup = {
  id: "tax_gst5",
  name: "Demo GST 5%",
  inclusive: false,
  components: [
    { id: "c1", label: "CGST", ratePercent: 2.5 },
    { id: "c2", label: "SGST", ratePercent: 2.5 },
  ],
  totalRatePercent: 5,
  isDemoConfig: true,
  status: "active",
  createdAt: "",
  updatedAt: "",
};

describe("Pricing Service (Decimal.js exact calculations)", () => {
  it("calculates tax-exclusive line pricing with modifiers", () => {
    const res = calculateLinePricing(makeLine({ quantity: 2, unitPrice: 100, modifierPrice: 20, taxRatePercent: 5, taxInclusive: false }));
    expect(res.baseAmount).toBe(200);
    expect(res.modifierAmount).toBe(40);
    expect(res.grossAmount).toBe(240);
    expect(res.taxAmount).toBe(12);
    expect(res.lineTotal).toBe(252);
  });

  it("calculates tax-inclusive line pricing accurately", () => {
    const res = calculateLinePricing(makeLine({ quantity: 1, unitPrice: 105, taxRatePercent: 5, taxInclusive: true }));
    expect(res.taxAmount).toBe(5);
    expect(res.netBeforeTax).toBe(100);
    expect(res.lineTotal).toBe(105);
  });

  it("ignores cancelled quantities and prevents negative totals", () => {
    const res = calculateLinePricing(makeLine({ quantity: 2, cancelledQuantity: 2, unitPrice: 100 }));
    expect(res.billableQty).toBe(0);
    expect(res.lineTotal).toBe(0);
  });

  it("caps excessive discount at eligible line gross", () => {
    const res = calculateLinePricing(makeLine({ quantity: 1, unitPrice: 100, lineDiscount: 500 }));
    expect(res.discountAmount).toBe(100);
    expect(res.lineTotal).toBe(0);
  });

  it("computes order totals with percent discount, charges, GST split, and rounding", () => {
    const summary = calculateOrderTotals({
      lines: [makeLine({ quantity: 2, unitPrice: 200, taxRatePercent: 5 })],
      orderDiscountType: "percent",
      orderDiscountValue: 10,
      packagingCharge: 20,
      roundingMode: "nearest_rupee",
      taxGroups: [gst5],
    });
    expect(summary.subtotal).toBe(400);
    expect(summary.orderDiscountAmount).toBe(40);
    expect(summary.taxTotal).toBe(18); // 5% of 360
    expect(summary.taxBreakdown.length).toBe(2);
    expect(summary.grandTotal).toBe(398); // 360 + 18 + 20
  });

  it("calculates cash change without counting overpayment as revenue", () => {
    expect(calculateCashChange(500, 342.5)).toBe(157.5);
    expect(calculateCashChange(300, 342.5)).toBe(0);
  });

  it("calculates outstanding bill amount with refunds", () => {
    expect(calculateOutstanding(1000, 600, 0)).toBe(400);
    expect(calculateOutstanding(1000, 1000, 200)).toBe(200);
  });

  it("splits bill amounts equally and assigns rounding remainder cleanly", () => {
    const splits = splitAmountEqually(100, 3);
    expect(splits).toEqual([33.34, 33.33, 33.33]);
    expect(validateSplitAmounts(100, splits).valid).toBe(true);
    expect(validateSplitAmounts(100, [50, 40]).valid).toBe(false);
  });
});

describe("Inventory, Recipe & Shift Services", () => {
  it("converts kg<->g and l<->ml accurately", () => {
    expect(convertUnit(1.5, "kg", "g")).toBe(1500);
    expect(convertUnit(250, "g", "kg")).toBe(0.25);
    expect(convertUnit(2, "l", "ml")).toBe(2000);
  });

  it("calculates recipe cost including waste factor and food cost %", () => {
    const cost = calculateRecipeCost({
      components: [
        { ingredientId: "i1", ingredientName: "Rice", quantity: 0.2, unit: "kg", baseUnitQuantity: 0.2, unitCost: 100, wasteFactorPercent: 10 },
      ],
    });
    expect(cost).toBe(22);
    expect(calculateFoodCostPercent(22, 110)).toBe(20);
    expect(calculateFoodCostPercent(22, 0)).toBe(0);
    expect(calculateItemContribution(110, 22, 8)).toBe(80);
  });

  it("calculates stock variance and low stock flag", () => {
    expect(calculateStockVariance(10, 8.5)).toBe(-1.5);
    expect(calculateStockVariance(10, 12)).toBe(2);
    expect(isLowStock({ currentStock: 5, reorderLevel: 5 })).toBe(true);
    expect(isLowStock({ currentStock: 6, reorderLevel: 5 })).toBe(false);
  });

  it("reconciles cashier shift expected physical cash", () => {
    expect(calculateExpectedCash(5000, 12000, 2000, 500, 1000)).toBe(17500);
  });
});

describe("KOT Status & Backup Validation", () => {
  it("derives KOT status from individual line statuses", () => {
    expect(
      deriveKOTStatus([
        { id: "1", orderLineId: "o1", menuItemId: "m1", itemName: "Dosa", quantity: 1, modifiers: [], status: "ready" },
        { id: "2", orderLineId: "o2", menuItemId: "m2", itemName: "Coffee", quantity: 1, modifiers: [], status: "preparing" },
      ])
    ).toBe("partially_ready");
    expect(
      deriveKOTStatus([
        { id: "1", orderLineId: "o1", menuItemId: "m1", itemName: "Dosa", quantity: 1, modifiers: [], status: "served" },
      ])
    ).toBe("completed");
  });

  it("rejects invalid JSON backups safely", () => {
    expect(validateBackupJSON(null).valid).toBe(false);
    expect(validateBackupJSON({ appId: "wrong" }).valid).toBe(false);
    expect(validateBackupJSON({ appId: "poeage-dineflow360", tables: {} }).valid).toBe(true);
  });
});
