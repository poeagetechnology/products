import { format, differenceInMonths, differenceInYears, differenceInMinutes, parseISO } from 'date-fns';

export function formatINRFromPaise(paise: number): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: rupees % 1 === 0 ? 0 : 2,
  }).format(rupees);
}

export function formatINR(rupees: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(rupees);
}

export function formatDate(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy, hh:mm a');
  } catch {
    return dateStr;
  }
}

export function formatAgeFromDob(dob: string, refDateStr?: string): string {
  try {
    const birth = parseISO(dob);
    const ref = refDateStr ? parseISO(refDateStr) : new Date();
    const years = differenceInYears(ref, birth);
    const totalMonths = differenceInMonths(ref, birth);
    const months = totalMonths % 12;
    if (years <= 0) return `${Math.max(0, totalMonths)} mo`;
    if (months === 0) return `${years} yr`;
    return `${years}y ${months}m`;
  } catch {
    return '—';
  }
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function nowTimeHHMM(): string {
  return format(new Date(), 'HH:mm');
}

export function minutesBetweenHHMM(start: string, end: string): number {
  const [sh, sm] = start.split(':').map(Number);
  const [eh, em] = end.split(':').map(Number);
  if ([sh, sm, eh, em].some((n) => Number.isNaN(n))) return 0;
  return eh * 60 + em - (sh * 60 + sm);
}

export function formatDurationMinutes(mins: number): string {
  if (mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function calcMinutesBetweenISO(startIso: string, endIso: string): number {
  try {
    return Math.max(0, differenceInMinutes(parseISO(endIso), parseISO(startIso)));
  } catch {
    return 0;
  }
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 7).toUpperCase();
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${rand}`;
}
