import { format, differenceInDays, parseISO } from 'date-fns';

export function formatCurrency(amount: number, compact = false): string {
  if (!Number.isFinite(amount)) return '₹0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';
  if (compact) {
    if (abs >= 10000000) {
      return `${sign}₹${(abs / 10000000).toFixed(2)} Cr`;
    }
    if (abs >= 100000) {
      return `${sign}₹${(abs / 100000).toFixed(2)} L`;
    }
    if (abs >= 1000) {
      return `${sign}₹${(abs / 1000).toFixed(1)}k`;
    }
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0';
  return Math.round(value).toLocaleString('en-IN');
}

export function formatOdometer(km: number): string {
  return `${Math.round(km).toLocaleString('en-IN')} km`;
}

export function formatDate(iso?: string, pattern = 'dd MMM yyyy'): string {
  if (!iso) return '—';
  try {
    const parsed = parseISO(iso);
    if (Number.isNaN(parsed.getTime())) return iso;
    return format(parsed, pattern);
  } catch {
    return iso;
  }
}

export function daysSince(iso?: string, refDate = new Date()): number {
  if (!iso) return 0;
  try {
    const parsed = parseISO(iso);
    if (Number.isNaN(parsed.getTime())) return 0;
    return Math.max(0, differenceInDays(refDate, parsed));
  } catch {
    return 0;
  }
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

export function formatPercent(value: number, digits = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(digits)}%`;
}

export function sanitizeCsvCell(value: unknown): string {
  const str = String(value ?? '');
  // Guard against spreadsheet formula injection
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
