import { format, parseISO, isValid } from 'date-fns';

/**
 * Format integer paise into Indian Rupee string (e.g. ₹1,25,000 or ₹1,25,000.50)
 */
export function formatINR(paise: number, options?: { showDecimals?: boolean; compact?: boolean }): string {
  const rupees = (Number.isFinite(paise) ? paise : 0) / 100;
  if (options?.compact) {
    const abs = Math.abs(rupees);
    const sign = rupees < 0 ? '-' : '';
    if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
    if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
    if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)}k`;
  }
  const hasDecimals = options?.showDecimals ?? false;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  }).format(rupees);
}

export function formatRupeesToPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100);
}

export function paiseToRupees(paise: number): number {
  return (Number.isFinite(paise) ? paise : 0) / 100;
}

export function formatCapacity(value: number, unit: 'kWp' | 'kW' = 'kWp', decimals = 2): string {
  const num = Number.isFinite(value) ? value : 0;
  const formatted = Number.isInteger(num) ? num.toString() : num.toFixed(decimals).replace(/\.?0+$/, '');
  return `${formatted} ${unit}`;
}

export function formatEnergy(kwh: number, decimals = 0): string {
  const num = Number.isFinite(kwh) ? kwh : 0;
  return `${new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num)} kWh`;
}

export function formatNumber(value: number, decimals = 0): string {
  const num = Number.isFinite(value) ? value : 0;
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(num);
}

export function formatDate(dateStr?: string | null, pattern = 'dd MMM yyyy'): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, pattern);
}

export function formatDateTime(dateStr?: string | null): string {
  if (!dateStr) return '—';
  const parsed = parseISO(dateStr);
  if (!isValid(parsed)) return dateStr;
  return format(parsed, 'dd MMM yyyy, hh:mm a');
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2, 11) + '-' + Date.now().toString(36);
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}
