import { format, parseISO, isValid, differenceInYears } from 'date-fns';

export type SupportedDateFormat = 'dd/MM/yyyy' | 'dd-MMM-yyyy' | 'yyyy-MM-dd';
export type SupportedTimeFormat = '12h' | '24h';

export function formatDateDisplay(
  isoOrDate: string | Date | undefined | null,
  pattern: SupportedDateFormat = 'dd-MMM-yyyy'
): string {
  if (!isoOrDate) return '—';
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  if (!isValid(d)) return '—';
  return format(d, pattern);
}

export function formatDateTimeDisplay(
  isoOrDate: string | Date | undefined | null,
  datePattern: SupportedDateFormat = 'dd-MMM-yyyy',
  timeFormat: SupportedTimeFormat = '12h'
): string {
  if (!isoOrDate) return '—';
  const d = typeof isoOrDate === 'string' ? parseISO(isoOrDate) : isoOrDate;
  if (!isValid(d)) return '—';
  const timePattern = timeFormat === '24h' ? 'HH:mm' : 'hh:mm a';
  return format(d, `${datePattern} ${timePattern}`);
}

export function formatTimeDisplay(
  timeStr: string | undefined | null,
  timeFormat: SupportedTimeFormat = '12h'
): string {
  if (!timeStr) return '—';
  if (timeStr.includes('T')) {
    const d = parseISO(timeStr);
    if (!isValid(d)) return timeStr;
    return format(d, timeFormat === '24h' ? 'HH:mm' : 'hh:mm a');
  }
  const [hStr, mStr] = timeStr.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (Number.isNaN(h) || Number.isNaN(m)) return timeStr;
  if (timeFormat === '24h') {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function calculateAgeYears(dobIso: string | undefined | null, refDate = new Date()): number {
  if (!dobIso) return 0;
  const dob = parseISO(dobIso);
  if (!isValid(dob)) return 0;
  return Math.max(0, differenceInYears(refDate, dob));
}

export function todayIsoDate(): string {
  return format(new Date(), 'yyyy-MM-dd');
}

export function maskMobile(mobile: string): string {
  const digits = mobile.replace(/\D/g, '');
  if (digits.length < 4) return mobile;
  return `${digits.slice(0, 2)}XXXX${digits.slice(-4)}`;
}
