import { addDays, format, parseISO, isValid } from 'date-fns';
import type {
  AMCContract,
  Invoice,
  LineItem,
  Paise,
  PurifierComponent,
  Appointment,
  WarrantyRecord,
} from '@/types/entities';
import { daysUntil } from '@/utils/format';

export interface TotalsBreakdown {
  subtotalPaise: Paise;
  discountPaise: Paise;
  coveredDiscountPaise: Paise;
  taxPaise: Paise;
  roundOffPaise: Paise;
  totalPaise: Paise;
}

export function calculateLineTotals(
  items: LineItem[],
  extraChargePaise = 0,
  applyRoundOff = true
): TotalsBreakdown {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let coveredDiscountPaise = 0;
  let taxPaise = 0;

  for (const item of items) {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Math.round(item.unitPricePaise) || 0);
    const gross = Math.round(qty * rate);
    const disc = Math.min(gross, Math.max(0, Math.round(item.discountPaise) || 0));
    subtotalPaise += gross;

    if (item.covered) {
      coveredDiscountPaise += gross - disc;
      continue;
    }

    discountPaise += disc;
    const taxable = Math.max(0, gross - disc);
    taxPaise += Math.round((taxable * (Math.max(0, item.taxPercent) || 0)) / 100);
  }

  subtotalPaise += Math.max(0, Math.round(extraChargePaise));
  const rawTotal = subtotalPaise - discountPaise - coveredDiscountPaise + taxPaise;
  let roundOffPaise = 0;
  let totalPaise = rawTotal;

  if (applyRoundOff) {
    const roundedRupees = Math.round(rawTotal / 100) * 100;
    roundOffPaise = roundedRupees - rawTotal;
    totalPaise = roundedRupees;
  }

  return {
    subtotalPaise,
    discountPaise,
    coveredDiscountPaise,
    taxPaise,
    roundOffPaise,
    totalPaise: Math.max(0, totalPaise),
  };
}

export function calculateInvoiceOutstanding(inv: Pick<Invoice, 'totalPaise' | 'paidPaise' | 'creditPaise' | 'status'>): Paise {
  if (inv.status === 'Voided') return 0;
  return Math.max(0, inv.totalPaise - (inv.paidPaise || 0) - (inv.creditPaise || 0));
}

export function deriveInvoiceStatus(
  totalPaise: Paise,
  paidPaise: Paise,
  creditPaise: Paise,
  dueDate: string,
  currentStatus?: Invoice['status']
): Invoice['status'] {
  if (currentStatus === 'Voided') return 'Voided';
  if (currentStatus === 'Draft') return 'Draft';
  const outstanding = Math.max(0, totalPaise - paidPaise - creditPaise);
  if (outstanding <= 0) return 'Paid';
  if (paidPaise > 0) return 'Partially Paid';
  if (daysUntil(dueDate) < 0) return 'Overdue';
  return 'Unpaid';
}

export function calculateAgingBucket(inv: Invoice): string {
  const out = calculateInvoiceOutstanding(inv);
  if (out <= 0) return 'Settled';
  const overdue = -daysUntil(inv.dueDate);
  if (overdue <= 0) return 'Not Due';
  if (overdue <= 30) return '1-30 Days Overdue';
  if (overdue <= 60) return '31-60 Days Overdue';
  if (overdue <= 90) return '61-90 Days Overdue';
  return '90+ Days Overdue';
}

export function calculateNextReviewDate(installedDate: string, intervalDays: number): string {
  const d = parseISO(installedDate);
  if (!isValid(d)) return installedDate;
  const safeDays = Math.max(1, Math.round(intervalDays) || 180);
  return format(addDays(d, safeDays), 'yyyy-MM-dd');
}

export function deriveComponentReviewStatus(comp: Pick<PurifierComponent, 'nextReviewDate' | 'status'>): PurifierComponent['status'] {
  if (comp.status === 'Replacement Recorded' || comp.status === 'Deferred' || comp.status === 'Not Applicable' || comp.status === 'Appointment Scheduled') {
    return comp.status;
  }
  const rem = daysUntil(comp.nextReviewDate);
  if (rem < 0) return 'Overdue Review';
  if (rem <= 15) return 'Due for Review';
  return 'Upcoming';
}

export function deriveAMCStatus(contract: Pick<AMCContract, 'startDate' | 'expiryDate' | 'status' | 'renewalReminderDays'>): AMCContract['status'] {
  if (['Draft', 'Suspended', 'Cancelled', 'Renewed'].includes(contract.status)) {
    return contract.status;
  }
  const rem = daysUntil(contract.expiryDate);
  if (rem < 0) return 'Expired';
  if (rem <= (contract.renewalReminderDays || 30)) return 'Expiring Soon';
  return 'Active';
}

export function calculateAMCRemainingVisits(contract: Pick<AMCContract, 'includedVisits' | 'completedVisits'>): number {
  return Math.max(0, (contract.includedVisits || 0) - (contract.completedVisits || 0));
}

export interface CoverageAssessment {
  contractValid: boolean;
  labourCovered: boolean;
  remainingVisits: number;
  coveredComponents: string[];
  chargeableComponents: string[];
  excludedComponents: string[];
  note: string;
}

export function assessAMCCoverage(
  contract: AMCContract | undefined,
  purifierId: string | undefined,
  componentCategories: string[] = []
): CoverageAssessment {
  if (!contract || !purifierId) {
    return {
      contractValid: false,
      labourCovered: false,
      remainingVisits: 0,
      coveredComponents: [],
      chargeableComponents: componentCategories,
      excludedComponents: [],
      note: 'No active AMC contract selected for this purifier.',
    };
  }
  const status = deriveAMCStatus(contract);
  const validDate = status === 'Active' || status === 'Expiring Soon';
  const coversAsset = contract.purifierIds.includes(purifierId);
  const remainingVisits = calculateAMCRemainingVisits(contract);

  if (!validDate || !coversAsset) {
    return {
      contractValid: false,
      labourCovered: false,
      remainingVisits,
      coveredComponents: [],
      chargeableComponents: componentCategories,
      excludedComponents: [],
      note: !coversAsset
        ? 'Purifier asset is not listed under this AMC contract.'
        : `AMC contract status is ${status}.`,
    };
  }

  const coveredComponents: string[] = [];
  const chargeableComponents: string[] = [];
  const excludedComponents: string[] = [];

  for (const cat of componentCategories) {
    if (contract.excludedItems.some((ex) => ex.toLowerCase() === cat.toLowerCase())) {
      excludedComponents.push(cat);
      continue;
    }
    const allowance = contract.componentAllowances.find((a) => a.category.toLowerCase() === cat.toLowerCase());
    if (allowance && allowance.allowedQty - allowance.usedQty > 0) {
      coveredComponents.push(cat);
    } else {
      chargeableComponents.push(cat);
    }
  }

  const labourCovered = contract.labourCovered && remainingVisits > 0;
  return {
    contractValid: true,
    labourCovered,
    remainingVisits,
    coveredComponents,
    chargeableComponents,
    excludedComponents,
    note: labourCovered
      ? `Labour covered (${remainingVisits} visit(s) remaining).`
      : remainingVisits <= 0
      ? 'Visit allowance exhausted; labour is chargeable.'
      : 'Labour is chargeable under selected plan terms.',
  };
}

export function deriveWarrantyStatus(w: Pick<WarrantyRecord, 'expiryDate' | 'status'>): WarrantyRecord['status'] {
  if (['Claim Requested', 'Claim In Progress', 'Claim Resolved'].includes(w.status)) {
    return w.status;
  }
  const rem = daysUntil(w.expiryDate);
  if (rem < 0) return 'Expired';
  if (rem <= 30) return 'Expiring Soon';
  return 'Active';
}

export function calculateWeightedAvgCost(
  existingQty: number,
  existingAvgCostPaise: Paise,
  incomingQty: number,
  incomingCostPaise: Paise
): Paise {
  const safeExisting = Math.max(0, existingQty);
  const safeIncoming = Math.max(0, incomingQty);
  const totalQty = safeExisting + safeIncoming;
  if (totalQty === 0) return Math.round(incomingCostPaise || existingAvgCostPaise || 0);
  const totalValue = safeExisting * existingAvgCostPaise + safeIncoming * incomingCostPaise;
  return Math.round(totalValue / totalQty);
}

export function hasAppointmentConflict(
  appointments: Appointment[],
  technicianId: string,
  date: string,
  startTime: string,
  endTime: string,
  excludeId?: string
): Appointment | undefined {
  const toMin = (t: string) => {
    const [h, m] = t.split(':').map((x) => parseInt(x, 10) || 0);
    return h * 60 + m;
  };
  const s = toMin(startTime);
  const e = toMin(endTime);
  if (e <= s) return undefined;

  return appointments.find((a) => {
    if (excludeId && a.id === excludeId) return false;
    if (a.status === 'Cancelled' || a.status === 'Completed') return false;
    if (a.technicianId !== technicianId || a.date !== date) return false;
    const as = toMin(a.startTime);
    const ae = toMin(a.endTime);
    return s < ae && e > as;
  });
}

export function validateStockAvailability(onHandQty: number, reservedQty: number, requestedQty: number): boolean {
  if (requestedQty <= 0) return false;
  return onHandQty - reservedQty >= requestedQty;
}
