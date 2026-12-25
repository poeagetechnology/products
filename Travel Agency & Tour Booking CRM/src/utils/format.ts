import { format, isValid, parseISO, differenceInCalendarDays } from 'date-fns';

export function roundMoney(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function formatINR(value: number, showDecimals = false): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(safe);
}

export function formatCompactINR(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(2)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(2)} L`;
  }
  if (abs >= 1_000) {
    return `${sign}₹${(abs / 1_000).toFixed(1)}k`;
  }
  return formatINR(safe);
}

export function formatNumber(value: number): string {
  const safe = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN').format(safe);
}

export function formatPercent(value: number, decimals = 1): string {
  const safe = Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(decimals)}%`;
}

export function formatDate(input?: string | Date | null, pattern = 'dd/MM/yyyy'): string {
  if (!input) return '—';
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) {
    const fallback = new Date(input as string);
    if (!isValid(fallback)) return String(input);
    return format(fallback, pattern);
  }
  return format(date, pattern);
}

export function formatDateTime(input?: string | Date | null): string {
  return formatDate(input, 'dd/MM/yyyy HH:mm');
}

export function toISODate(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function daysBetween(start?: string, end?: string): number {
  if (!start || !end) return 0;
  const s = parseISO(start);
  const e = parseISO(end);
  if (!isValid(s) || !isValid(e)) return 0;
  return differenceInCalendarDays(e, s);
}

export function addDaysISO(baseDate: string, days: number): string {
  const d = parseISO(baseDate);
  if (!isValid(d)) return baseDate;
  const copy = new Date(d.getTime());
  copy.setDate(copy.getDate() + days);
  return format(copy, 'yyyy-MM-dd');
}

export function normalizeText(value?: string): string {
  return (value ?? '').trim().toLowerCase();
}
