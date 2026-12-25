import type { InventoryBalance, Invoice, Paise, ProductionOrder } from '@/types/entities';
import { daysBetweenISO, todayISO } from '@/utils/format';

/**
 * Calculate line & invoice totals in integer paise with deterministic rounding.
 */
export function calculateInvoiceTotals(
  items: { quantity: number; unitPricePaise: Paise; discountPercent: number; taxPercent: number }[]
): { subtotalPaise: Paise; discountPaise: Paise; taxPaise: Paise; roundOffPaise: Paise; totalPaise: Paise } {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;

  for (const item of items) {
    const gross = Math.round(Math.max(0, item.quantity) * Math.max(0, item.unitPricePaise));
    const disc = Math.round((gross * Math.max(0, item.discountPercent)) / 100);
    const taxable = gross - disc;
    const tax = Math.round((taxable * Math.max(0, item.taxPercent)) / 100);
    subtotalPaise += gross;
    discountPaise += disc;
    taxPaise += tax;
  }

  const rawTotal = subtotalPaise - discountPaise + taxPaise;
  const roundedRupeesTotal = Math.round(rawTotal / 100) * 100;
  const roundOffPaise = roundedRupeesTotal - rawTotal;

  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    roundOffPaise,
    totalPaise: roundedRupeesTotal,
  };
}

/**
 * Weighted-average unit cost calculation when receiving new stock.
 */
export function calculateWeightedAverageCost(
  existingQty: number,
  existingAvgCostPaise: Paise,
  incomingQty: number,
  incomingUnitCostPaise: Paise
): Paise {
  const safeExistingQty = Math.max(0, existingQty);
  const safeIncomingQty = Math.max(0, incomingQty);
  const totalQty = safeExistingQty + safeIncomingQty;
  if (totalQty <= 0) return Math.round(incomingUnitCostPaise);
  const totalVal = safeExistingQty * existingAvgCostPaise + safeIncomingQty * incomingUnitCostPaise;
  return Math.round(totalVal / totalQty);
}

/**
 * Calculate available inventory excluding reservations and quality holds.
 */
export function calculateAvailableInventory(bal: Pick<InventoryBalance, 'onHandQty' | 'reservedQty' | 'qualityHoldQty'>): number {
  return Math.max(0, Math.round((bal.onHandQty - bal.reservedQty - bal.qualityHoldQty) * 1000) / 1000);
}

/**
 * Receivable aging bucket classification.
 */
export type AgingBucket = 'Not Due' | '1–30 Days' | '31–60 Days' | '61–90 Days' | '90+ Days';

export function getInvoiceAgingBucket(inv: Pick<Invoice, 'dueDate' | 'totalPaise' | 'paidPaise' | 'creditPaise' | 'status'>): {
  outstandingPaise: Paise;
  overdueDays: number;
  bucket: AgingBucket;
} {
  if (inv.status === 'Voided' || inv.status === 'Draft') {
    return { outstandingPaise: 0, overdueDays: 0, bucket: 'Not Due' };
  }
  const outstandingPaise = Math.max(0, inv.totalPaise - inv.paidPaise - inv.creditPaise);
  if (outstandingPaise <= 0) {
    return { outstandingPaise: 0, overdueDays: 0, bucket: 'Not Due' };
  }
  const overdueDays = Math.max(0, daysBetweenISO(inv.dueDate, todayISO()));
  let bucket: AgingBucket = 'Not Due';
  if (overdueDays > 90) bucket = '90+ Days';
  else if (overdueDays > 60) bucket = '61–90 Days';
  else if (overdueDays > 30) bucket = '31–60 Days';
  else if (overdueDays > 0) bucket = '1–30 Days';
  return { outstandingPaise, overdueDays, bucket };
}

/**
 * Production order recorded cost summary & unit cost (guards against zero accepted output).
 */
export function calculateProductionOrderCosting(order: ProductionOrder) {
  const totalActualPaise =
    order.actualMaterialCostPaise +
    order.actualLabourCostPaise +
    order.actualMachineCostPaise +
    order.actualSubcontractCostPaise +
    order.actualOverheadCostPaise +
    order.actualReworkCostPaise +
    order.actualScrapCostPaise;

  const unitCostPaise = order.acceptedQty > 0 ? Math.round(totalActualPaise / order.acceptedQty) : 0;
  const variancePaise = totalActualPaise - order.plannedCostPaise;
  const variancePercent =
    order.plannedCostPaise > 0 ? Math.round((variancePaise / order.plannedCostPaise) * 1000) / 10 : 0;

  return {
    totalActualPaise,
    unitCostPaise,
    variancePaise,
    variancePercent,
  };
}
