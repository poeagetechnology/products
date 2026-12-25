import type {
  Appointment,
  Invoice,
  InvoiceLine,
  LeaveRequest,
  Payment,
  TreatmentPlanItem,
} from '@/types/models';
import { calcLineTotalsPaise } from '@/utils/money';
import { timeRangesOverlap } from '@/utils/date';

const NON_BLOCKING_APPT_STATUSES = new Set(['Cancelled', 'No Show', 'Rescheduled']);

export function detectDentistConflict(
  existing: Appointment[],
  dentistId: string,
  date: string,
  startTime: string,
  durationMinutes: number,
  options?: { excludeId?: string; bufferMinutes?: number }
): Appointment | null {
  const buffer = options?.bufferMinutes ?? 0;
  for (const appt of existing) {
    if (options?.excludeId && appt.id === options.excludeId) continue;
    if (NON_BLOCKING_APPT_STATUSES.has(appt.status)) continue;
    if (appt.dentistId !== dentistId || appt.date !== date) continue;
    if (timeRangesOverlap(appt.startTime, appt.durationMinutes, startTime, durationMinutes, buffer)) {
      return appt;
    }
  }
  return null;
}

export function detectChairConflict(
  existing: Appointment[],
  chairId: string,
  date: string,
  startTime: string,
  durationMinutes: number,
  options?: { excludeId?: string; bufferMinutes?: number }
): Appointment | null {
  const buffer = options?.bufferMinutes ?? 0;
  for (const appt of existing) {
    if (options?.excludeId && appt.id === options.excludeId) continue;
    if (NON_BLOCKING_APPT_STATUSES.has(appt.status)) continue;
    if (appt.chairId !== chairId || appt.date !== date) continue;
    if (timeRangesOverlap(appt.startTime, appt.durationMinutes, startTime, durationMinutes, buffer)) {
      return appt;
    }
  }
  return null;
}

export function isDentistOnApprovedLeave(
  leaves: LeaveRequest[],
  dentistId: string,
  date: string
): LeaveRequest | null {
  for (const l of leaves) {
    if (l.status !== 'Approved') continue;
    if (l.dentistId !== dentistId) continue;
    if (date >= l.startDate && date <= l.endDate) return l;
  }
  return null;
}

export function calculateTreatmentProgress(items: TreatmentPlanItem[]): number {
  const active = items.filter((i) => i.status !== 'Cancelled');
  if (active.length === 0) return 0;
  const completed = active.filter((i) => i.status === 'Recorded Complete').length;
  return Math.round((completed / active.length) * 100);
}

export function calculateInvoiceTotals(lines: InvoiceLine[]): {
  subtotalPaise: number;
  discountPaise: number;
  taxPaise: number;
  totalPaise: number;
} {
  let subtotalPaise = 0;
  let discountPaise = 0;
  let taxPaise = 0;
  let totalPaise = 0;

  for (const line of lines) {
    const calc = calcLineTotalsPaise(line.quantity, line.unitPricePaise, line.discountPaise, line.taxRatePercent);
    subtotalPaise += calc.lineAmountPaise;
    discountPaise += calc.discountPaise;
    taxPaise += calc.taxPaise;
    totalPaise += calc.totalPaise;
  }

  return { subtotalPaise, discountPaise, taxPaise, totalPaise };
}

export function deriveInvoiceStatus(
  invoice: Pick<Invoice, 'totalPaise' | 'paidAmountPaise' | 'creditAmountPaise' | 'dueDate' | 'status'>,
  todayISO: string
): { outstandingPaise: number; status: Invoice['status'] } {
  if (invoice.status === 'Cancelled') return { outstandingPaise: 0, status: 'Cancelled' };
  const settled = Math.max(0, invoice.paidAmountPaise) + Math.max(0, invoice.creditAmountPaise);
  const outstandingPaise = Math.max(0, invoice.totalPaise - settled);
  if (invoice.status === 'Draft') return { outstandingPaise, status: 'Draft' };
  if (invoice.creditAmountPaise >= invoice.totalPaise && invoice.totalPaise > 0) {
    return { outstandingPaise: 0, status: 'Credited' };
  }
  if (outstandingPaise === 0 && invoice.totalPaise > 0) return { outstandingPaise: 0, status: 'Paid' };
  if (invoice.paidAmountPaise > 0) return { outstandingPaise, status: 'Partially Paid' };
  if (invoice.dueDate && invoice.dueDate < todayISO) return { outstandingPaise, status: 'Overdue' };
  return { outstandingPaise, status: 'Issued' };
}

export function calculatePayrollTotals(
  basicSalaryPaise: number,
  allowancesPaise: number,
  deductionsPaise: number,
  payableDays: number,
  totalDaysInMonth = 30
): { grossPayPaise: number; netPayPaise: number } {
  const ratio = Math.max(0, Math.min(1, totalDaysInMonth > 0 ? payableDays / totalDaysInMonth : 1));
  const proBasic = Math.round(Math.max(0, basicSalaryPaise) * ratio);
  const proAllow = Math.round(Math.max(0, allowancesPaise) * ratio);
  const grossPayPaise = proBasic + proAllow;
  const safeDed = Math.min(grossPayPaise, Math.max(0, Math.round(deductionsPaise)));
  return {
    grossPayPaise,
    netPayPaise: Math.max(0, grossPayPaise - safeDed),
  };
}

export function calculateWorkedHours(checkIn?: string, checkOut?: string): number {
  if (!checkIn || !checkOut) return 0;
  const [h1, m1] = checkIn.split(':').map(Number);
  const [h2, m2] = checkOut.split(':').map(Number);
  if ([h1, m1, h2, m2].some(Number.isNaN)) return 0;
  let diff = h2 * 60 + m2 - (h1 * 60 + m1);
  if (diff < 0) diff += 1440; // overnight shift handling
  return Math.round((diff / 60) * 100) / 100;
}

export function calculatePatientBalance(invoices: Invoice[], payments: Payment[], patientId: string): {
  totalBilledPaise: number;
  totalPaidPaise: number;
  outstandingPaise: number;
  unallocatedAdvancePaise: number;
} {
  const activeInvoices = invoices.filter(
    (i) => i.patientId === patientId && i.status !== 'Cancelled' && i.status !== 'Draft' && !i.archivedAt
  );
  const totalBilledPaise = activeInvoices.reduce((s, i) => s + i.totalPaise, 0);
  const outstandingPaise = activeInvoices.reduce((s, i) => s + i.outstandingPaise, 0);
  const patientPayments = payments.filter((p) => p.patientId === patientId && p.status !== 'Cancelled');
  const totalPaidPaise = patientPayments.reduce((s, p) => s + Math.max(0, p.amountPaise - p.refundedPaise), 0);
  const unallocatedAdvancePaise = patientPayments
    .filter((p) => !p.invoiceId)
    .reduce((s, p) => s + Math.max(0, p.amountPaise - p.refundedPaise), 0);
  return { totalBilledPaise, totalPaidPaise, outstandingPaise, unallocatedAdvancePaise };
}
