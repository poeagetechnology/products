import type {
  DeliveryRecord,
  LeadPriority,
  LeadStage,
  PDIChecklistItem,
  SalesInvoice,
  SalesLead,
  TestDrive,
  VehicleStock,
  Expense,
} from '@/types/models';
import { daysSince } from '@/lib/utils';

export interface OnRoadPriceInput {
  exShowroomPaise: number;
  dealerDiscountPaise: number;
  registrationChargePaise: number;
  insuranceEstimatePaise: number;
  accessoriesPaise: number;
  extendedWarrantyPaise: number;
  additionalChargesPaise: number;
  taxRatePct: number;
  exchangeCreditEstimatePaise?: number;
}

export interface OnRoadPriceResult {
  taxableValuePaise: number;
  taxPaise: number;
  grossOnRoadPaise: number;
  netPayablePaise: number;
}

/**
 * Deterministic automobile on-road price calculation in integer paise.
 */
export function calculateOnRoadPrice(input: OnRoadPriceInput): OnRoadPriceResult {
  const base = Math.max(0, Math.round(input.exShowroomPaise));
  const discount = Math.max(0, Math.min(base, Math.round(input.dealerDiscountPaise)));
  const netVehicle = base - discount;
  const taxPaise = Math.round((netVehicle * Math.max(0, input.taxRatePct)) / 100);
  const extras =
    Math.max(0, Math.round(input.registrationChargePaise)) +
    Math.max(0, Math.round(input.insuranceEstimatePaise)) +
    Math.max(0, Math.round(input.accessoriesPaise)) +
    Math.max(0, Math.round(input.extendedWarrantyPaise)) +
    Math.max(0, Math.round(input.additionalChargesPaise));
  const grossOnRoadPaise = netVehicle + taxPaise + extras;
  const exchange = Math.max(0, Math.round(input.exchangeCreditEstimatePaise ?? 0));
  const netPayablePaise = Math.max(0, grossOnRoadPaise - exchange);

  return {
    taxableValuePaise: netVehicle,
    taxPaise,
    grossOnRoadPaise,
    netPayablePaise,
  };
}

export interface EmiRow {
  month: number;
  emiPaise: number;
  principalPaise: number;
  interestPaise: number;
  balancePaise: number;
}

export interface EmiResult {
  principalPaise: number;
  monthlyEmiPaise: number;
  totalRepaymentPaise: number;
  totalInterestPaise: number;
  schedule: EmiRow[];
}

/**
 * Reducing-balance EMI calculator in integer paise. Correctly handles 0% interest.
 */
export function calculateEMI(
  principalPaise: number,
  annualRatePct: number,
  tenureMonths: number
): EmiResult {
  const P = Math.max(0, Math.round(principalPaise));
  const n = Math.max(1, Math.round(tenureMonths));
  const r = Math.max(0, annualRatePct) / 12 / 100;

  if (P === 0) {
    return {
      principalPaise: 0,
      monthlyEmiPaise: 0,
      totalRepaymentPaise: 0,
      totalInterestPaise: 0,
      schedule: [],
    };
  }

  let monthlyEmiPaise: number;
  if (r === 0) {
    monthlyEmiPaise = Math.round(P / n);
  } else {
    const pow = Math.pow(1 + r, n);
    monthlyEmiPaise = Math.round((P * r * pow) / (pow - 1));
  }

  let balance = P;
  let totalInterestPaise = 0;
  let totalRepaymentPaise = 0;
  const schedule: EmiRow[] = [];

  for (let m = 1; m <= n; m++) {
    const interest = r === 0 ? 0 : Math.round(balance * r);
    let principal = monthlyEmiPaise - interest;
    let emi = monthlyEmiPaise;
    if (m === n || principal >= balance) {
      principal = balance;
      emi = principal + interest;
      balance = 0;
    } else {
      balance = balance - principal;
    }
    totalInterestPaise += interest;
    totalRepaymentPaise += emi;
    schedule.push({
      month: m,
      emiPaise: emi,
      principalPaise: principal,
      interestPaise: interest,
      balancePaise: balance,
    });
  }

  return {
    principalPaise: P,
    monthlyEmiPaise,
    totalRepaymentPaise,
    totalInterestPaise,
    schedule,
  };
}

/**
 * Transparent lead priority scoring based on actual recorded factors.
 */
export function scoreLeadPriority(params: {
  purchaseTimeline: SalesLead['purchaseTimeline'];
  budgetPaise: number;
  vehiclePricePaise: number;
  stage: LeadStage;
  hasTestDrive: boolean;
}): { score: number; priority: LeadPriority; reasons: string[] } {
  let score = 20;
  const reasons: string[] = [];

  if (params.purchaseTimeline === 'Immediate') {
    score += 35;
    reasons.push('Immediate purchase timeline (+35)');
  } else if (params.purchaseTimeline === 'Within 1 Month') {
    score += 25;
    reasons.push('Buying within 1 month (+25)');
  } else if (params.purchaseTimeline === '1-3 Months') {
    score += 15;
    reasons.push('Buying within 1–3 months (+15)');
  } else {
    score += 5;
    reasons.push('Longer purchase timeline (+5)');
  }

  if (params.vehiclePricePaise > 0) {
    const ratio = params.budgetPaise / params.vehiclePricePaise;
    if (ratio >= 0.95) {
      score += 20;
      reasons.push('Budget closely matches variant (+20)');
    } else if (ratio >= 0.8) {
      score += 10;
      reasons.push('Budget within 20% of variant (+10)');
    }
  }

  if (params.hasTestDrive) {
    score += 15;
    reasons.push('Test drive engaged (+15)');
  }

  if (['Quotation Provided', 'Negotiation', 'Booking Confirmed', 'Vehicle Delivered', 'Won'].includes(params.stage)) {
    score += 15;
    reasons.push(`Advanced stage: ${params.stage} (+15)`);
  }

  score = Math.min(100, score);
  const priority: LeadPriority = score >= 70 ? 'Hot' : score >= 45 ? 'Warm' : 'Cold';
  return { score, priority, reasons };
}

export function validateLeadStageTransition(
  toStage: LeadStage,
  context: { hasTestDrive?: boolean; hasBooking?: boolean; hasDelivery?: boolean }
): { valid: boolean; reason?: string } {
  if ((toStage === 'Test Drive Scheduled' || toStage === 'Test Drive Completed') && !context.hasTestDrive) {
    return {
      valid: false,
      reason: 'A valid test-drive appointment is required before moving to this stage.',
    };
  }
  if (toStage === 'Booking Confirmed' && !context.hasBooking) {
    return {
      valid: false,
      reason: 'A linked vehicle booking is required before marking Booking Confirmed.',
    };
  }
  if (toStage === 'Vehicle Delivered' && !context.hasDelivery) {
    return {
      valid: false,
      reason: 'A completed delivery record is required before marking Vehicle Delivered.',
    };
  }
  return { valid: true };
}

export function hasTestDriveConflict(
  existing: TestDrive[],
  candidate: { id?: string; demoVehicleId: string; consultantId: string; date: string; time: string }
): { conflict: boolean; reason?: string } {
  const active = existing.filter(
    (td) =>
      td.id !== candidate.id &&
      td.date === candidate.date &&
      td.time === candidate.time &&
      !['Cancelled', 'Completed', 'No Show'].includes(td.status)
  );
  if (active.some((td) => td.demoVehicleId === candidate.demoVehicleId)) {
    return { conflict: true, reason: 'Selected demo vehicle is already booked at this date and time.' };
  }
  if (active.some((td) => td.consultantId === candidate.consultantId)) {
    return { conflict: true, reason: 'Assigned consultant already has a test drive at this date and time.' };
  }
  return { conflict: false };
}

export function hasDeliveryConflict(
  existing: DeliveryRecord[],
  candidate: { id?: string; deliveryBay: string; coordinatorName: string; scheduledDate: string; scheduledTime: string }
): { conflict: boolean; reason?: string } {
  const active = existing.filter(
    (d) =>
      d.id !== candidate.id &&
      d.scheduledDate === candidate.scheduledDate &&
      d.scheduledTime === candidate.scheduledTime &&
      !['Cancelled', 'Delivered'].includes(d.status)
  );
  if (active.some((d) => d.deliveryBay === candidate.deliveryBay)) {
    return { conflict: true, reason: `${candidate.deliveryBay} is already scheduled for this time slot.` };
  }
  if (active.some((d) => d.coordinatorName === candidate.coordinatorName)) {
    return { conflict: true, reason: `${candidate.coordinatorName} already has a handover in this time slot.` };
  }
  return { conflict: false };
}

export function getStockAgeBucket(receivingDate: string): '0–30 Days' | '31–60 Days' | '61–90 Days' | '91–180 Days' | 'Over 180 Days' {
  const days = daysSince(receivingDate);
  if (days <= 30) return '0–30 Days';
  if (days <= 60) return '31–60 Days';
  if (days <= 90) return '61–90 Days';
  if (days <= 180) return '91–180 Days';
  return 'Over 180 Days';
}

export function isStockSellable(v: VehicleStock): boolean {
  return v.status === 'Available' && !v.allocatedBookingId;
}

export function defaultPDIChecklist(): PDIChecklistItem[] {
  return [
    { group: 'Exterior', item: 'Visible body panel condition', passed: true },
    { group: 'Exterior', item: 'Paint finish uniformity', passed: true },
    { group: 'Exterior', item: 'Windshield & window glass condition', passed: true },
    { group: 'Exterior', item: 'Tyre condition & spare wheel check', passed: true },
    { group: 'Interior', item: 'Seat upholstery condition', passed: true },
    { group: 'Interior', item: 'Interior trim & dashboard appearance', passed: true },
    { group: 'Interior', item: 'Ordered accessories fitted & checked', passed: true },
    { group: 'Documentation & Equipment', item: 'Demonstration VIN/chassis reference matched', passed: true },
    { group: 'Documentation & Equipment', item: 'Key count recorded (2 keys)', passed: true },
    { group: 'Documentation & Equipment', item: 'Owner manual & tool kit checklist', passed: true },
    { group: 'Functional Checks', item: 'Lighting & indicator observation', passed: true },
    { group: 'Functional Checks', item: 'Climate control observation', passed: true },
    { group: 'Functional Checks', item: 'Infotainment & dashboard indicator check', passed: true },
  ];
}

export interface ProfitabilitySummary {
  grossSalesPaise: number;
  discountsPaise: number;
  netRevenueExclTaxPaise: number;
  acquisitionCostPaise: number;
  grossProfitPaise: number;
  grossMarginPct: number;
  operatingExpensesPaise: number;
  operatingResultPaise: number;
}

export function calculateProfitability(
  invoices: SalesInvoice[],
  expenses: Expense[]
): ProfitabilitySummary {
  const valid = invoices.filter((i) => i.status !== 'Reversed');
  const grossSalesPaise = valid.reduce((s, i) => s + i.exShowroomPaise + i.accessoriesPaise + i.warrantyPaise, 0);
  const discountsPaise = valid.reduce((s, i) => s + i.discountPaise, 0);
  const netRevenueExclTaxPaise = valid.reduce((s, i) => s + i.netSalesPaise, 0);
  const acquisitionCostPaise = valid.reduce((s, i) => s + i.acquisitionCostPaise, 0);
  const grossProfitPaise = netRevenueExclTaxPaise - acquisitionCostPaise;
  const grossMarginPct = netRevenueExclTaxPaise > 0 ? (grossProfitPaise / netRevenueExclTaxPaise) * 100 : 0;
  const operatingExpensesPaise = expenses.reduce((s, e) => s + e.amountPaise, 0);
  const operatingResultPaise = grossProfitPaise - operatingExpensesPaise;

  return {
    grossSalesPaise,
    discountsPaise,
    netRevenueExclTaxPaise,
    acquisitionCostPaise,
    grossProfitPaise,
    grossMarginPct,
    operatingExpensesPaise,
    operatingResultPaise,
  };
}
