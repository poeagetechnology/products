import { format, parseISO, isValid } from 'date-fns';

/**
 * Format an amount in Indian Rupees (INR) using Indian numbering system.
 */
export function formatINR(amount: number | undefined | null, decimals = 0): string {
  const value = Number.isFinite(amount) ? (amount as number) : 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(value);
}

/**
 * Compact INR display for KPI cards (e.g., ₹12.4 L, ₹2.3 Cr).
 */
export function formatINRCompact(amount: number | undefined | null): string {
  const value = Number.isFinite(amount) ? (amount as number) : 0;
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  return `${sign}₹${abs.toFixed(0)}`;
}

/**
 * Integer-safe paise arithmetic helpers
 */
export function toPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(paise) / 100;
}

export function formatNumber(value: number | undefined | null, decimals = 0): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatQty(value: number | undefined | null, unit?: string, decimals = 2): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  const formatted = Number.isInteger(num)
    ? formatNumber(num, 0)
    : num.toLocaleString('en-IN', { minimumFractionDigits: 0, maximumFractionDigits: decimals });
  return unit ? `${formatted} ${unit}` : formatted;
}

export function formatPercent(value: number | undefined | null, decimals = 1): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  return `${num.toFixed(decimals)}%`;
}

export function safeDivide(numerator: number, denominator: number, fallback = 0): number {
  if (!Number.isFinite(denominator) || denominator === 0) return fallback;
  const res = numerator / denominator;
  return Number.isFinite(res) ? res : fallback;
}

export function formatDate(dateStr: string | undefined | null, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(d, pattern);
}

export function formatDateTime(dateStr: string | undefined | null): string {
  if (!dateStr) return '—';
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(d, 'dd MMM yyyy, hh:mm a');
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function titleCaseStatus(status: string | undefined | null): string {
  if (!status) return '—';
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2, 11) + '-' + Date.now().toString(36);
}
