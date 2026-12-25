import { format, parseISO, isValid } from 'date-fns';

/**
 * Format integer paise to INR rupee string (e.g. 99900 -> "₹999" or "₹999.00")
 */
export function formatCurrency(paise: number, showDecimals = false): string {
  const rupees = paise / 100;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : rupees % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(rupees);
}

/**
 * Format rupees directly (helper when displaying numeric rupee inputs)
 */
export function formatRupees(rupees: number, showDecimals = false): string {
  return formatCurrency(Math.round(rupees * 100), showDecimals);
}

/**
 * Format ISO date string or Date object to DD/MM/YYYY
 */
export function formatDate(input?: string | Date | null): string {
  if (!input) return '—';
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) return '—';
  return format(date, 'dd/MM/yyyy');
}

export function formatDateTime(input?: string | Date | null): string {
  if (!input) return '—';
  const date = typeof input === 'string' ? parseISO(input) : input;
  if (!isValid(date)) return '—';
  return format(date, 'dd/MM/yyyy HH:mm');
}

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function newId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'id-' + Math.random().toString(36).slice(2) + '-' + Date.now().toString(36);
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return '******' + digits;
  return '******' + digits.slice(-4);
}

export function formatPercent(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

export function downloadCSV(filename: string, headers: string[], rows: (string | number | null | undefined)[][]): void {
  const escape = (val: string | number | null | undefined) => {
    const s = val == null ? '' : String(val);
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
