import { format, parseISO, isValid } from 'date-fns';
import type { Paise } from '@/types/entities';

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
  minimumFractionDigits: 2,
});

const inrCompactFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

export function formatINR(paise: Paise | undefined | null, compact = false): string {
  const safe = typeof paise === 'number' && Number.isFinite(paise) ? paise : 0;
  const rupees = safe / 100;
  return compact ? inrCompactFormatter.format(rupees) : inrFormatter.format(rupees);
}

export function formatINRCompact(paise: Paise): string {
  const rupees = (paise || 0) / 100;
  if (Math.abs(rupees) >= 10000000) return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  if (Math.abs(rupees) >= 100000) return `₹${(rupees / 100000).toFixed(2)} L`;
  return inrCompactFormatter.format(rupees);
}

export function rupeesToPaise(rupees: number): Paise {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: Paise): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function formatQty(value: number | undefined | null, uom?: string): string {
  const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  const formatted = numberFormatter.format(safe);
  return uom ? `${formatted} ${uom}` : formatted;
}

export function formatDate(dateStr: string | undefined | null, fmt = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  try {
    const d = parseISO(dateStr);
    if (!isValid(d)) return dateStr;
    return format(d, fmt);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr: string | undefined | null): string {
  return formatDate(dateStr, 'dd MMM yyyy, HH:mm');
}

export function formatDuration(hours: number | undefined | null): string {
  const safe = typeof hours === 'number' && Number.isFinite(hours) ? hours : 0;
  const h = Math.floor(safe);
  const m = Math.round((safe - h) * 60);
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function formatPercent(value: number | undefined | null, digits = 1): string {
  const safe = typeof value === 'number' && Number.isFinite(value) ? value : 0;
  return `${safe.toFixed(digits)}%`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function addDaysISO(base: string, days: number): string {
  const d = new Date(base + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function daysBetweenISO(from: string, to: string): number {
  const a = new Date(from + 'T00:00:00').getTime();
  const b = new Date(to + 'T00:00:00').getTime();
  return Math.round((b - a) / 86400000);
}
