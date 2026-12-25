/**
 * Generate a persistent UUID using Web Crypto API with deterministic fallback
 */
export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

/**
 * Format sequential document reference number (e.g., Poeage/INV/2627/00042)
 */
export function formatDocNumber(prefix: string, seq: number, pad = 5): string {
  return `${prefix}-${String(seq).padStart(pad, '0')}`;
}

/**
 * Relative ISO date helper from today (positive = future, negative = past)
 */
export function relativeISO(daysOffset = 0, hour = 11, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function todayDateOnly(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
