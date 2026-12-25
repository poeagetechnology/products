import { differenceInYears, format, isValid, parseISO } from 'date-fns';

export function todayISO(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function formatDateDisplay(iso?: string | null, timeFormat?: '12h' | '24h'): string {
  if (!iso) return '—';
  const d = iso.length === 10 ? parseISO(`${iso}T00:00:00`) : new Date(iso);
  if (!isValid(d)) return '—';
  if (timeFormat) {
    return format(d, timeFormat === '24h' ? 'dd/MM/yyyy HH:mm' : 'dd/MM/yyyy hh:mm a');
  }
  return format(d, 'dd/MM/yyyy');
}

export function formatTimeDisplay(hhmm?: string | null, timeFormat: '12h' | '24h' = '12h'): string {
  if (!hhmm) return '—';
  const parts = hhmm.split(':').map(Number);
  if (parts.length < 2 || parts.some(Number.isNaN)) return hhmm;
  const [h, m] = parts;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

export function calculateAge(dobISO?: string | null): number {
  if (!dobISO) return 0;
  const dob = parseISO(dobISO);
  if (!isValid(dob)) return 0;
  return Math.max(0, differenceInYears(new Date(), dob));
}

export function addMinutesToHHMM(hhmm: string, minutes: number): string {
  const [h, m] = hhmm.split(':').map(Number);
  const total = h * 60 + m + minutes;
  const nh = Math.floor(((total % 1440) + 1440) % 1440 / 60);
  const nm = ((total % 60) + 60) % 60;
  return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
}

export function hhmmToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return (h || 0) * 60 + (m || 0);
}

export function timeRangesOverlap(
  startA: string,
  durationA: number,
  startB: string,
  durationB: number,
  bufferMinutes = 0
): boolean {
  const a1 = hhmmToMinutes(startA);
  const a2 = a1 + durationA + bufferMinutes;
  const b1 = hhmmToMinutes(startB);
  const b2 = b1 + durationB + bufferMinutes;
  return a1 < b2 && b1 < a2;
}
