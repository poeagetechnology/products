import { format, parseISO, differenceInDays, isValid } from 'date-fns';
import type { Paise } from '@/types/entities';

export function formatINR(paise: Paise | undefined | null): string {
  const value = (paise ?? 0) / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(value);
}

export function formatCompactINR(paise: Paise): string {
  const val = paise / 100;
  if (Math.abs(val) >= 10000000) return `₹${(val / 10000000).toFixed(2)}Cr`;
  if (Math.abs(val) >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
  if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
  return formatINR(paise);
}

export function toPaise(rupees: number | string): Paise {
  const n = typeof rupees === 'string' ? parseFloat(rupees) : rupees;
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function fromPaise(paise: Paise): number {
  return Math.round(paise) / 100;
}

export function formatDate(dateStr?: string | null, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  const d = parseISO(dateStr);
  if (!isValid(d)) return dateStr;
  return format(d, pattern);
}

export function daysUntil(dateStr?: string | null): number {
  if (!dateStr) return 0;
  const d = parseISO(dateStr);
  if (!isValid(d)) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return differenceInDays(d, today);
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function uid(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Escape potentially dangerous spreadsheet formula prefixes in CSV/Excel exports. */
export function sanitizeExportCell(value: unknown): string {
  const str = String(value ?? '');
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

export function exportToCSV(filename: string, headers: string[], rows: unknown[][]): void {
  const esc = (v: unknown) => {
    const s = sanitizeExportCell(v).replace(/"/g, '""');
    return `"${s}"`;
  };
  const csv = [headers.map(esc).join(','), ...rows.map((r) => r.map(esc).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
