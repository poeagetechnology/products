import { format, parseISO, isValid } from 'date-fns'

export function formatCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const formatted = new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Math.abs(safe))
  return `${safe < 0 ? '-' : ''}${symbol}${formatted}`
}

export function formatCompactCurrency(amount: number, symbol = '₹'): string {
  const safe = Number.isFinite(amount) ? amount : 0
  const abs = Math.abs(safe)
  const sign = safe < 0 ? '-' : ''
  if (abs >= 10000000) return `${sign}${symbol}${(abs / 10000000).toFixed(2)} Cr`
  if (abs >= 100000) return `${sign}${symbol}${(abs / 100000).toFixed(2)} L`
  if (abs >= 1000) return `${sign}${symbol}${(abs / 1000).toFixed(1)}k`
  return `${sign}${symbol}${abs.toFixed(0)}`
}

export function formatNumber(value: number, decimals = 0): string {
  const safe = Number.isFinite(value) ? value : 0
  return new Intl.NumberFormat('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  }).format(safe)
}

export function formatWeight(kg: number): string {
  if (kg >= 1000) {
    return `${(kg / 1000).toFixed(2)} t`
  }
  return `${formatNumber(kg, kg % 1 === 0 ? 0 : 1)} kg`
}

export function formatVolume(m3: number): string {
  return `${Number.isFinite(m3) ? m3.toFixed(2) : '0.00'} m³`
}

export function formatDate(value?: string | Date | null, pattern = 'dd MMM yyyy'): string {
  if (!value) return '—'
  const date = typeof value === 'string' ? parseISO(value) : value
  if (!isValid(date)) return '—'
  return format(date, pattern)
}

export function formatDateTime(value?: string | Date | null): string {
  return formatDate(value, 'dd MMM yyyy, hh:mm a')
}

export function formatStatusLabel(status: string): string {
  return status
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export function escapeCsvCell(value: unknown): string {
  const str = String(value ?? '')
  // Mitigate CSV formula injection
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`
  }
  return neutralized
}
