import type {
  AMCContract,
  CustomerEquipmentAsset,
  EquipmentDemonstration,
  InventoryBalance,
  Invoice,
  MachineryStockUnit,
  OperatingHourRecord,
  QuotationLineItem,
  WorkshopBay,
  WorkshopJobCard,
} from '@/types/erp';
import { daysBetween, todayISO } from '@/utils/dates';
import { roundOffPaise } from '@/utils/currency';

/**
 * Deterministic quotation / invoice line calculation in integer paise.
 */
export function calculateLineTotalPaise(
  quantity: number,
  unitPricePaise: number,
  discountPaise: number,
  taxPercent: number,
): { taxablePaise: number; taxPaise: number; totalPaise: number } {
  const qty = Math.max(0, quantity);
  const gross = Math.round(qty * Math.max(0, unitPricePaise));
  const discount = Math.min(gross, Math.max(0, discountPaise));
  const taxablePaise = gross - discount;
  const taxPaise = Math.round((taxablePaise * Math.max(0, taxPercent)) / 100);
  return { taxablePaise, taxPaise, totalPaise: taxablePaise + taxPaise };
}

export function calculateDocumentTotals(
  items: QuotationLineItem[],
  transportChargePaise = 0,
  otherChargePaise = 0,
  exchangeCreditPaise = 0,
  roundPolicy: 'nearest_rupee' | 'none' = 'nearest_rupee',
) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;
  for (const item of items) {
    const gross = Math.round(Math.max(0, item.quantity) * Math.max(0, item.unitPricePaise));
    const disc = Math.min(gross, Math.max(0, item.discountPaise));
    const taxable = gross - disc;
    const tax = Math.round((taxable * Math.max(0, item.taxPercent)) / 100);
    subtotalPaise += gross;
    discountPaise += disc;
    taxPaise += tax;
  }
  const preRound =
    subtotalPaise -
    discountPaise +
    taxPaise +
    Math.max(0, transportChargePaise) +
    Math.max(0, otherChargePaise) -
    Math.max(0, exchangeCreditPaise);
  const clampedPreRound = Math.max(0, preRound);
  const rOff = roundOffPaise(clampedPreRound, roundPolicy);
  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    roundOffPaise: rOff,
    totalPaise: clampedPreRound + rOff,
  };
}

/**
 * Available spare part quantity = onHand - reserved - workshopIssued - mechanicHeld (never negative)
 */
export function calculateAvailablePartQty(balance: Pick<InventoryBalance, 'onHandQty' | 'reservedQty' | 'workshopIssuedQty' | 'mechanicHeldQty'>): number {
  return Math.max(0, balance.onHandQty - balance.reservedQty - balance.workshopIssuedQty - balance.mechanicHeldQty);
}

/**
 * Weighted average unit cost (integer paise) on goods receipt
 */
export function calculateWeightedAverageCostPaise(
  existingQty: number,
  existingAvgCostPaise: number,
  receivedQty: number,
  receivedUnitCostPaise: number,
): number {
  const safeExistingQty = Math.max(0, existingQty);
  const safeReceivedQty = Math.max(0, receivedQty);
  const totalQty = safeExistingQty + safeReceivedQty;
  if (totalQty === 0) return Math.max(0, receivedUnitCostPaise);
  const totalValue = safeExistingQty * existingAvgCostPaise + safeReceivedQty * receivedUnitCostPaise;
  return Math.round(totalValue / totalQty);
}

/**
 * Outstanding balance for an invoice
 */
export function calculateInvoiceOutstandingPaise(invoice: Pick<Invoice, 'totalPaise' | 'paidPaise' | 'creditNotePaise' | 'status'>): number {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return 0;
  return Math.max(0, invoice.totalPaise - invoice.paidPaise - invoice.creditNotePaise);
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'totalPaise' | 'paidPaise' | 'creditNotePaise' | 'dueDate' | 'status'>,
): Invoice['status'] {
  if (invoice.status === 'Voided' || invoice.status === 'Draft') return invoice.status;
  const outstanding = calculateInvoiceOutstandingPaise(invoice);
  if (outstanding <= 0) return 'Paid';
  if (invoice.paidPaise > 0) return 'Partially Paid';
  if (invoice.dueDate && invoice.dueDate < todayISO()) return 'Overdue';
  return 'Unpaid';
}

export function getAgingBucket(dueDate: string): 'Not Due' | '1–30 Days' | '31–60 Days' | '61–90 Days' | '90+ Days' {
  const overdueDays = daysBetween(dueDate, todayISO());
  if (overdueDays <= 0) return 'Not Due';
  if (overdueDays <= 30) return '1–30 Days';
  if (overdueDays <= 60) return '31–60 Days';
  if (overdueDays <= 90) return '61–90 Days';
  return '90+ Days';
}

/**
 * Check if a machinery unit is eligible for reservation
 */
export function isUnitReservable(unit: Pick<MachineryStockUnit, 'status' | 'reservationId'>): boolean {
  return unit.status === 'Available' && !unit.reservationId;
}

/**
 * Check if two time windows on the same date overlap
 */
export function timeWindowsOverlap(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string,
): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Detect demonstration scheduling conflict (same unit or operator, overlapping window, active status)
 */
export function findDemoConflicts(
  candidate: { date: string; windowStart: string; windowEnd: string; machineryUnitId?: string; operatorId?: string },
  existing: EquipmentDemonstration[],
  excludeId?: string,
): EquipmentDemonstration[] {
  const activeStatuses = new Set(['Requested', 'Scheduled', 'Assigned', 'Rescheduled']);
  return existing.filter((demo) => {
    if (excludeId && demo.id === excludeId) return false;
    if (!activeStatuses.has(demo.status)) return false;
    if (demo.demoDate !== candidate.date) return false;
    if (!timeWindowsOverlap(candidate.windowStart, candidate.windowEnd, demo.windowStart, demo.windowEnd)) return false;
    const unitConflict = Boolean(candidate.machineryUnitId && demo.machineryUnitId === candidate.machineryUnitId);
    const opConflict = Boolean(candidate.operatorId && demo.operatorId === candidate.operatorId);
    return unitConflict || opConflict;
  });
}

/**
 * Check workshop bay capacity before assigning a job card
 */
export function canAssignJobToBay(
  bay: Pick<WorkshopBay, 'id' | 'capacity' | 'status'>,
  jobs: Pick<WorkshopJobCard, 'id' | 'bayId' | 'status'>[],
  excludeJobId?: string,
): { allowed: boolean; occupiedCount: number; reason?: string } {
  if (bay.status === 'Inactive' || bay.status === 'Maintenance') {
    return { allowed: false, occupiedCount: 0, reason: `Bay is currently marked ${bay.status}.` };
  }
  const activeBayStatuses = new Set(['Assessment Pending', 'Approved', 'In Progress', 'Awaiting Parts', 'Review Pending']);
  const occupiedCount = jobs.filter(
    (j) => j.bayId === bay.id && j.id !== excludeJobId && activeBayStatuses.has(j.status),
  ).length;
  if (occupiedCount >= bay.capacity) {
    return {
      allowed: false,
      occupiedCount,
      reason: `Bay capacity reached (${occupiedCount}/${bay.capacity} active jobs).`,
    };
  }
  return { allowed: true, occupiedCount };
}

/**
 * Validate operating-hour reading progression
 */
export function validateOperatingHourReading(
  previousHours: number,
  newHours: number,
  isCorrection: boolean,
): { valid: boolean; reason?: string } {
  if (!Number.isFinite(newHours) || newHours < 0) {
    return { valid: false, reason: 'Operating hours must be a non-negative number.' };
  }
  if (newHours < previousHours && !isCorrection) {
    return {
      valid: false,
      reason: `New reading (${newHours} hrs) is lower than previous reading (${previousHours} hrs). Mark as an approved correction to preserve audit trail.`,
    };
  }
  return { valid: true };
}

export function getLatestHours(records: OperatingHourRecord[], fallback = 0): number {
  if (records.length === 0) return fallback;
  const sorted = [...records].sort((a, b) => b.readingDate.localeCompare(a.readingDate) || b.createdAt.localeCompare(a.createdAt));
  return sorted[0].recordedHours;
}

/**
 * Indicative warranty eligibility check (NOT manufacturer approval)
 */
export function checkWarrantyStatus(asset: Pick<CustomerEquipmentAsset, 'warrantyExpiry'>, asOfDate = todayISO()) {
  const daysRemaining = daysBetween(asOfDate, asset.warrantyExpiry);
  if (daysRemaining < 0) return { active: false, label: 'Expired', daysRemaining };
  if (daysRemaining <= 30) return { active: true, label: 'Expiring Soon', daysRemaining };
  return { active: true, label: 'Active (Indicative)', daysRemaining };
}

/**
 * AMC remaining visits & parts allowance
 */
export function calculateAMCEntitlement(contract: Pick<AMCContract, 'includedVisits' | 'usedVisits' | 'partsAllowancePaise' | 'usedPartsPaise'>) {
  return {
    remainingVisits: Math.max(0, contract.includedVisits - contract.usedVisits),
    remainingPartsPaise: Math.max(0, contract.partsAllowancePaise - contract.usedPartsPaise),
  };
}
