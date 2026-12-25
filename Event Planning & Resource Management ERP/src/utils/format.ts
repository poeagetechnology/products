import { format, parseISO, isValid, differenceInCalendarDays } from 'date-fns';

/** Convert rupees (float/int) to integer paise */
export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

/** Convert integer paise to rupees */
export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

/** Format integer paise as INR currency string: ₹1,23,456 */
export function formatINR(paise: number, showDecimals = false): string {
  const value = fromPaise(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

/** Format integer paise as compact INR string: ₹12.4L / ₹1.2Cr */
export function formatINRCompact(paise: number): string {
  const value = fromPaise(paise);
  const abs = Math.abs(value);
  const sign = value < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)}Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)}L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}K`;
  return `${sign}₹${Math.round(abs)}`;
}

/** Format rupee number for PDF (avoids glyph issues in standard Helvetica by using Rs.) */
export function formatPdfINR(paise: number): string {
  const value = fromPaise(paise);
  return `Rs. ${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value)}`;
}

/** Format ISO date string to DD/MM/YYYY */
export function formatDate(dateStr?: string | null, pattern = 'dd/MM/yyyy'): string {
  if (!dateStr) return '—';
  const d = parseISO(dateStr);
  if (!isValid(d)) {
    const fallback = new Date(dateStr);
    return isValid(fallback) ? format(fallback, pattern) : '—';
  }
  return format(d, pattern);
}

/** Format ISO date-time string to DD/MM/YYYY HH:mm */
export function formatDateTime(dateStr?: string | null): string {
  return formatDate(dateStr, 'dd/MM/yyyy HH:mm');
}

/** Days remaining until an ISO date */
export function daysUntil(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const d = parseISO(dateStr);
  if (!isValid(d)) return 0;
  return differenceInCalendarDays(d, new Date());
}

/** Generate a UUID v4 */
export function uuid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/** Format percentage safely */
export function formatPercent(value: number, decimals = 0): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

/** CSV export helper */
export function downloadCSV(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]): void {
  const escape = (v: unknown) => {
    const s = v == null ? '' : String(v);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/** Relative ISO date helper for seed data */
export function addDaysISO(base: Date, days: number, hours = 0, minutes = 0): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

export function dateOnlyISO(base: Date, days = 0): string {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return format(d, 'yyyy-MM-dd');
}
