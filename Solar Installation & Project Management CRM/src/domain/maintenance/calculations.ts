import { addDays, addMonths, differenceInCalendarDays, format, parseISO } from 'date-fns';

export type MaintenanceFrequency = 'Monthly' | 'Every Two Months' | 'Quarterly' | 'Half-Yearly' | 'Annually';

export function getNextMaintenanceDate(startDateStr: string, frequency: MaintenanceFrequency): string {
  const base = parseISO(startDateStr);
  switch (frequency) {
    case 'Monthly':
      return format(addMonths(base, 1), 'yyyy-MM-dd');
    case 'Every Two Months':
      return format(addMonths(base, 2), 'yyyy-MM-dd');
    case 'Quarterly':
      return format(addMonths(base, 3), 'yyyy-MM-dd');
    case 'Half-Yearly':
      return format(addMonths(base, 6), 'yyyy-MM-dd');
    case 'Annually':
      return format(addMonths(base, 12), 'yyyy-MM-dd');
    default:
      return format(addDays(base, 90), 'yyyy-MM-dd');
  }
}

export function getExpiryStatus(expiryDateStr: string, warningDays = 30, referenceDate = new Date()): {
  status: 'Active' | 'Expiring Soon' | 'Expired';
  daysRemaining: number;
} {
  const daysRemaining = differenceInCalendarDays(parseISO(expiryDateStr), referenceDate);
  if (daysRemaining < 0) return { status: 'Expired', daysRemaining };
  if (daysRemaining <= warningDays) return { status: 'Expiring Soon', daysRemaining };
  return { status: 'Active', daysRemaining };
}

export function getRemainingVisits(includedVisits: number, completedVisits: number): number {
  return Math.max(0, includedVisits - completedVisits);
}
