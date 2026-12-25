import { format, parseISO, isValid } from 'date-fns';
import { BRAND } from '@/config/brand';

/**
 * Format integer paise as Indian Rupee currency string (e.g., ₹1,25,450.00)
 */
export function formatINR(paise: number, showDecimals = true): string {
  const safePaise = Number.isFinite(paise) ? paise : 0;
  const rupees = safePaise / 100;
  return new Intl.NumberFormat(BRAND.locale, {
    style: 'currency',
    currency: BRAND.currencyCode,
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(rupees);
}

/**
 * Format compact INR for chart axes / tight cards
 */
export function formatINRCompact(paise: number): string {
  const rupees = (Number.isFinite(paise) ? paise : 0) / 100;
  if (Math.abs(rupees) >= 10000000) return `₹${(rupees / 10000000).toFixed(2)} Cr`;
  if (Math.abs(rupees) >= 100000) return `₹${(rupees / 100000).toFixed(2)} L`;
  if (Math.abs(rupees) >= 1000) return `₹${(rupees / 1000).toFixed(1)}K`;
  return `₹${rupees.toFixed(0)}`;
}

/**
 * Format integer milligrams as grams to 3 decimal places (e.g., 12.350 g)
 */
export function formatGrams(mg: number, withUnit = true): string {
  const safeMg = Number.isFinite(mg) ? mg : 0;
  const g = safeMg / 1000;
  return withUnit ? `${g.toFixed(3)} g` : g.toFixed(3);
}

/**
 * Format integer millicarats as carats to 3 decimal places (e.g., 0.850 ct)
 */
export function formatCarats(mct: number, withUnit = true): string {
  const safeMct = Number.isFinite(mct) ? mct : 0;
  const ct = safeMct / 1000;
  return withUnit ? `${ct.toFixed(3)} ct` : ct.toFixed(3);
}

/**
 * Format percentage from basis points (100 bps = 1.00%) or direct percentage number
 */
export function formatPercent(value: number, decimals = 2): string {
  return `${(Number.isFinite(value) ? value : 0).toFixed(decimals)}%`;
}

/**
 * Format ISO date string to DD MMM YYYY
 */
export function formatDate(iso?: string | null, pattern: string = BRAND.defaultDateFormat): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  if (!isValid(d)) {
    const fallback = new Date(iso);
    return isValid(fallback) ? format(fallback, pattern) : '—';
  }
  return format(d, pattern);
}

export function formatDateTime(iso?: string | null): string {
  return formatDate(iso, 'dd MMM yyyy, hh:mm a');
}

/**
 * Mask fictional demonstration phone numbers for table display
 */
export function maskPhone(phone?: string | null): string {
  if (!phone) return '—';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return phone;
  return `${phone.slice(0, 3)}••••${digits.slice(-4)}`;
}

/**
 * Escape CSV field to prevent spreadsheet formula injection
 */
export function escapeCSV(value: unknown): string {
  const str = String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
