import { format, parseISO, isValid, differenceInCalendarDays, addDays } from 'date-fns';

export function toPaise(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function roundCurrency(amount: number): number {
  return Math.round((Number.isFinite(amount) ? amount : 0) * 100) / 100;
}

export function formatINR(amount: number, showDecimals = false): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatDate(dateStr?: string | null, pattern = 'dd/MM/yyyy'): string {
  if (!dateStr) return '—';
  try {
    const parsed = dateStr.length === 10 ? parseISO(dateStr + 'T00:00:00') : parseISO(dateStr);
    if (!isValid(parsed)) return dateStr;
    return format(parsed, pattern);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const parsed = parseISO(dateStr);
    if (!isValid(parsed)) return dateStr;
    return format(parsed, 'dd/MM/yyyy, hh:mm a');
  } catch {
    return dateStr;
  }
}

export function formatShortDate(dateStr?: string | null): string {
  return formatDate(dateStr, 'dd MMM');
}

export function todayISODate(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function addISODays(dateStr: string, days: number): string {
  const parsed = parseISO(dateStr.length === 10 ? dateStr + 'T00:00:00' : dateStr);
  return format(addDays(parsed, days), 'yyyy-MM-dd');
}

export function calcNights(checkIn: string, checkOut: string): number {
  const start = parseISO(checkIn.length === 10 ? checkIn + 'T00:00:00' : checkIn);
  const end = parseISO(checkOut.length === 10 ? checkOut + 'T00:00:00' : checkOut);
  if (!isValid(start) || !isValid(end)) return 0;
  return Math.max(0, differenceInCalendarDays(end, start));
}

export function eachDateBetween(start: string, endExclusive: string): string[] {
  const nights = calcNights(start, endExclusive);
  const dates: string[] = [];
  for (let i = 0; i < nights; i++) {
    dates.push(addISODays(start, i));
  }
  return dates;
}

export function intervalsOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  // Arrival-inclusive, departure-exclusive: [aStart, aEnd) overlaps [bStart, bEnd) iff aStart < bEnd && bStart < aEnd
  return aStart < bEnd && bStart < aEnd;
}

export function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');
}

export function statusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}
