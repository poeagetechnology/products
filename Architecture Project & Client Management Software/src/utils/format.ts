import { format, parseISO, isValid } from 'date-fns';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrPreciseFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const numberFormatter = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 2,
});

export function formatINR(value: number | undefined | null, precise = false): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  return precise ? inrPreciseFormatter.format(num) : inrFormatter.format(Math.round(num));
}

export function formatINRCompact(value: number | undefined | null): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatNumber(value: number | undefined | null): string {
  return numberFormatter.format(Number.isFinite(value) ? (value as number) : 0);
}

export function formatPercent(value: number | undefined | null, digits = 1): string {
  const num = Number.isFinite(value) ? (value as number) : 0;
  return `${num.toFixed(digits)}%`;
}

export function formatDate(dateStr: string | undefined | null, fmt = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  const d = typeof dateStr === 'string' ? parseISO(dateStr) : dateStr;
  if (!isValid(d)) return String(dateStr);
  return format(d, fmt);
}

export function formatArea(value: number | undefined | null, unit: 'sq.ft' | 'sq.m' = 'sq.ft'): string {
  return `${formatNumber(value)} ${unit}`;
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function safeDiv(numerator: number, denominator: number, fallback = 0): number {
  if (!Number.isFinite(denominator) || denominator === 0) return fallback;
  const result = numerator / denominator;
  return Number.isFinite(result) ? result : fallback;
}

export function csvSafe(value: unknown): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/^[=+\-@\t\r]/.test(s)) return `'${s}`;
  return s;
}

export function statusTone(status: string | undefined): {
  bg: string;
  text: string;
  border: string;
} {
  const s = (status ?? '').toLowerCase();
  if (
    s.includes('approved') ||
    s.includes('completed') ||
    s.includes('paid') ||
    s.includes('confirmed') ||
    s.includes('accepted') ||
    s.includes('closed') ||
    s.includes('appointed') ||
    s.includes('active') ||
    s.includes('verified') ||
    s.includes('issued') ||
    s.includes('recovered')
  ) {
    return {
      bg: 'bg-emerald-500/10',
      text: 'text-emerald-700 dark:text-emerald-400',
      border: 'border-emerald-500/25',
    };
  }
  if (
    s.includes('overdue') ||
    s.includes('rejected') ||
    s.includes('lost') ||
    s.includes('cancelled') ||
    s.includes('expired') ||
    s.includes('blocked') ||
    s.includes('high') ||
    s.includes('critical') ||
    s.includes('discrepancy') ||
    s.includes('delayed')
  ) {
    return {
      bg: 'bg-rose-500/10',
      text: 'text-rose-700 dark:text-rose-400',
      border: 'border-rose-500/25',
    };
  }
  if (
    s.includes('pending') ||
    s.includes('review') ||
    s.includes('revision') ||
    s.includes('partial') ||
    s.includes('clarification') ||
    s.includes('hold') ||
    s.includes('negotiation') ||
    s.includes('requested') ||
    s.includes('medium')
  ) {
    return {
      bg: 'bg-amber-500/10',
      text: 'text-amber-700 dark:text-amber-400',
      border: 'border-amber-500/25',
    };
  }
  if (
    s.includes('progress') ||
    s.includes('submitted') ||
    s.includes('scheduled') ||
    s.includes('concept') ||
    s.includes('schematic') ||
    s.includes('development') ||
    s.includes('construction') ||
    s.includes('tender')
  ) {
    return {
      bg: 'bg-sky-500/10',
      text: 'text-sky-700 dark:text-sky-400',
      border: 'border-sky-500/25',
    };
  }
  return {
    bg: 'bg-slate-500/10',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-500/25',
  };
}
