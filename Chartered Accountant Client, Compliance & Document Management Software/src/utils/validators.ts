/**
 * Structural validation helpers for Indian tax/corporate identifiers.
 * NOTE: Validation is purely structural (format-level).
 * Identifiers are NOT verified against any government authority or portal.
 */

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const TAN_REGEX = /^[A-Z]{4}[0-9]{5}[A-Z]$/;
export const CIN_REGEX = /^[UL][0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/;
export const LLPIN_REGEX = /^[A-Z]{3}-[0-9]{4}$/;
export const INDIAN_MOBILE_REGEX = /^[6-9][0-9]{9}$/;
export const PINCODE_REGEX = /^[1-9][0-9]{5}$/;

export function isValidPAN(value: string): boolean {
  return !value || PAN_REGEX.test(value.trim().toUpperCase());
}

export function isValidGSTIN(value: string): boolean {
  return !value || GSTIN_REGEX.test(value.trim().toUpperCase());
}

export function isValidTAN(value: string): boolean {
  return !value || TAN_REGEX.test(value.trim().toUpperCase());
}

export function isValidCIN(value: string): boolean {
  return !value || CIN_REGEX.test(value.trim().toUpperCase());
}

export function isValidLLPIN(value: string): boolean {
  return !value || LLPIN_REGEX.test(value.trim().toUpperCase());
}

export function isValidIndianMobile(value: string): boolean {
  const digits = value.replace(/\D/g, '').slice(-10);
  return INDIAN_MOBILE_REGEX.test(digits);
}

export function isValidPincode(value: string): boolean {
  return !value || PINCODE_REGEX.test(value.trim());
}

export function sanitizeText(value: string): string {
  return value.replace(/[<>]/g, '').trim();
}
