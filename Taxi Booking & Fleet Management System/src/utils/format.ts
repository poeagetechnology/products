import { format, parseISO, isValid } from 'date-fns';

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return Math.round(paise) / 100;
}

export function formatINR(paise: number, showDecimals = false): string {
  const value = paiseToRupees(paise);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(value);
}

export function formatNumber(n: number): string {
  return new Intl.NumberFormat('en-IN').format(Number.isFinite(n) ? n : 0);
}

export function formatKm(km: number): string {
  return `${new Intl.NumberFormat('en-IN', { maximumFractionDigits: 1 }).format(km || 0)} km`;
}

export function formatDate(iso?: string, fmt = 'dd/MM/yyyy'): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, fmt) : iso;
}

export function formatDateTime(iso?: string, fmt = 'dd/MM/yyyy hh:mm a'): string {
  if (!iso) return '—';
  const d = parseISO(iso);
  return isValid(d) ? format(d, fmt) : iso;
}

export function formatDuration(minutes: number): string {
  if (!minutes || minutes <= 0) return '0 min';
  const h = Math.floor(minutes / 60);
  const m = Math.round(minutes % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function makeId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function safePercent(numerator: number, denominator: number): number {
  if (!denominator || denominator <= 0) return 0;
  return Math.round((numerator / denominator) * 1000) / 10;
}

export function intervalsOverlap(
  aStartIso: string,
  aEndIso: string,
  bStartIso: string,
  bEndIso: string,
  bufferMinutes = 0
): boolean {
  const buf = bufferMinutes * 60 * 1000;
  const aS = new Date(aStartIso).getTime() - buf;
  const aE = new Date(aEndIso).getTime() + buf;
  const bS = new Date(bStartIso).getTime();
  const bE = new Date(bEndIso).getTime();
  if ([aS, aE, bS, bE].some((x) => Number.isNaN(x))) return false;
  return aS < bE && bS < aE;
}

export function toInputDateTime(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
