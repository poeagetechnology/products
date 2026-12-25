import { addDays, addMonths, addYears, differenceInCalendarDays, parseISO, format } from 'date-fns'
import type {
  SubscriptionPlan,
  Subscription,
  ClassCreditTransaction,
  ClassOccurrence,
  Invoice,
  InvoiceItem,
  StudentPayment,
  RefundRecord,
} from '@/types/models'

/**
 * Compute exclusive expiry date from inclusive activation date and plan duration.
 */
export function calculateExpiryDate(activationDateISO: string, durationValue: number, durationUnit: SubscriptionPlan['durationUnit']): string {
  const start = parseISO(activationDateISO)
  let end: Date
  if (durationUnit === 'days') {
    end = addDays(start, durationValue)
  } else if (durationUnit === 'months') {
    end = addMonths(start, durationValue)
  } else {
    end = addYears(start, durationValue)
  }
  return format(end, 'yyyy-MM-dd')
}

/**
 * Derive effective subscription status using start-inclusive, end-exclusive convention.
 */
export function deriveSubscriptionStatus(sub: Pick<Subscription, 'status' | 'activationDate' | 'expiryDate'>, todayDateISO: string): Subscription['status'] {
  if (sub.status === 'Cancelled' || sub.status === 'Draft' || sub.status === 'Pending Payment' || sub.status === 'Frozen') {
    return sub.status
  }
  if (todayDateISO < sub.activationDate) return 'Scheduled Activation'
  if (todayDateISO >= sub.expiryDate) return 'Expired'
  return 'Active'
}

/**
 * Days remaining until expiry (exclusive). Returns 0 if already expired.
 */
export function daysUntilExpiry(expiryDateISO: string, todayDateISO: string): number {
  const diff = differenceInCalendarDays(parseISO(expiryDateISO), parseISO(todayDateISO))
  return Math.max(0, diff)
}

/**
 * Calculate duration of a freeze request in inclusive calendar days.
 */
export function calculateFreezeDays(startDateISO: string, endDateISO: string): number {
  const diff = differenceInCalendarDays(parseISO(endDateISO), parseISO(startDateISO)) + 1
  return Math.max(0, diff)
}

/**
 * Validate whether a freeze request fits within plan rules and remaining allowance.
 */
export function validateFreezeRequest(
  sub: Subscription,
  startDateISO: string,
  endDateISO: string,
): { valid: boolean; reason?: string; durationDays: number } {
  if (!sub.planSnapshot.freezeEligible) {
    return { valid: false, reason: 'This subscription plan does not permit freezing.', durationDays: 0 }
  }
  if (endDateISO < startDateISO) {
    return { valid: false, reason: 'Freeze end date cannot be earlier than start date.', durationDays: 0 }
  }
  const durationDays = calculateFreezeDays(startDateISO, endDateISO)
  const remaining = sub.planSnapshot.maxFreezeDays - sub.freezeDaysUsed
  if (durationDays > remaining) {
    return {
      valid: false,
      reason: `Requested ${durationDays} days exceeds remaining freeze allowance of ${remaining} days.`,
      durationDays,
    }
  }
  return { valid: true, durationDays }
}

/**
 * Apply an approved freeze extension exactly once to an expiry date.
 */
export function extendExpiryDate(expiryDateISO: string, extensionDays: number): string {
  return format(addDays(parseISO(expiryDateISO), extensionDays), 'yyyy-MM-dd')
}

/**
 * Compute student class credit wallet summary from ledger transactions.
 * Guarantees non-negative available credits.
 */
export function summarizeCreditWallet(transactions: ClassCreditTransaction[]) {
  let issued = 0
  let reserved = 0
  let redeemed = 0
  let restored = 0
  let expired = 0
  let adjustments = 0

  for (const tx of transactions) {
    if (tx.status === 'Reversed') continue
    switch (tx.type) {
      case 'Issued':
      case 'Carried Forward':
        issued += Math.abs(tx.quantity)
        break
      case 'Reserved':
        reserved += Math.abs(tx.quantity)
        break
      case 'Reservation Released':
        reserved = Math.max(0, reserved - Math.abs(tx.quantity))
        break
      case 'Redeemed':
        redeemed += Math.abs(tx.quantity)
        break
      case 'Restored':
        restored += Math.abs(tx.quantity)
        break
      case 'Expired':
        expired += Math.abs(tx.quantity)
        break
      case 'Approved Adjustment':
        adjustments += tx.quantity
        break
    }
  }

  const rawAvailable = issued + restored + adjustments - redeemed - reserved - expired
  return {
    issued,
    reserved,
    redeemed,
    restored,
    expired,
    adjustments,
    available: Math.max(0, rawAvailable),
  }
}

/**
 * Convert HH:mm to minutes from midnight.
 */
export function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

/**
 * Convert minutes from midnight back to HH:mm.
 */
export function minutesToTime(totalMinutes: number): string {
  const clamped = ((totalMinutes % 1440) + 1440) % 1440
  const h = Math.floor(clamped / 60)
  const m = clamped % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

/**
 * Detect whether two time intervals overlap (including optional buffer minutes).
 */
export function timesOverlap(
  startA: string,
  endA: string,
  startB: string,
  endB: string,
  bufferMinutes = 0,
): boolean {
  const a1 = timeToMinutes(startA)
  const a2 = timeToMinutes(endA) + bufferMinutes
  const b1 = timeToMinutes(startB)
  const b2 = timeToMinutes(endB) + bufferMinutes
  return a1 < b2 && b1 < a2
}

/**
 * Check instructor or studio conflicts among occurrences on the same date.
 */
export function findScheduleConflicts(
  candidate: {
    id?: string
    date: string
    startTime: string
    endTime: string
    instructorId: string
    studioId: string
  },
  existingOccurrences: ClassOccurrence[],
  bufferMinutes = 10,
): { instructorConflict?: ClassOccurrence; studioConflict?: ClassOccurrence } {
  let instructorConflict: ClassOccurrence | undefined
  let studioConflict: ClassOccurrence | undefined

  for (const occ of existingOccurrences) {
    if (occ.id === candidate.id) continue
    if (occ.date !== candidate.date) continue
    if (occ.status === 'Cancelled') continue
    if (!timesOverlap(candidate.startTime, candidate.endTime, occ.startTime, occ.endTime, bufferMinutes)) {
      continue
    }
    const assignedInst = occ.substituteInstructorId || occ.instructorId
    if (assignedInst === candidate.instructorId && !instructorConflict) {
      instructorConflict = occ
    }
    if (occ.studioId === candidate.studioId && !studioConflict) {
      studioConflict = occ
    }
  }

  return { instructorConflict, studioConflict }
}

/**
 * Compute class line item and invoice totals using integer paise.
 */
export function calculateInvoiceItemTotal(item: Omit<InvoiceItem, 'totalPaise'>): InvoiceItem {
  const lineSubtotal = item.quantity * item.unitRatePaise
  const taxable = Math.max(0, lineSubtotal - item.discountPaise)
  const tax = Math.round((taxable * item.taxRatePercent) / 100)
  return {
    ...item,
    totalPaise: taxable + tax,
  }
}

export function calculateInvoiceTotals(items: InvoiceItem[]) {
  let subtotalPaise = 0
  let discountPaise = 0
  let taxPaise = 0
  for (const item of items) {
    const lineSub = item.quantity * item.unitRatePaise
    const taxable = Math.max(0, lineSub - item.discountPaise)
    const tax = Math.round((taxable * item.taxRatePercent) / 100)
    subtotalPaise += lineSub
    discountPaise += item.discountPaise
    taxPaise += tax
  }
  return {
    subtotalPaise,
    discountPaise,
    taxPaise,
    grandTotalPaise: Math.max(0, subtotalPaise - discountPaise) + taxPaise,
  }
}

/**
 * Outstanding balance for a valid invoice.
 */
export function invoiceOutstandingPaise(inv: Pick<Invoice, 'grandTotalPaise' | 'paidPaise' | 'status'>): number {
  if (inv.status === 'Void' || inv.status === 'Draft') return 0
  return Math.max(0, inv.grandTotalPaise - inv.paidPaise)
}

/**
 * Calculate eligible remaining refundable amount against a payment/invoice.
 */
export function calculateRefundableBalance(
  payment: Pick<StudentPayment, 'amountPaise' | 'status'>,
  existingRefunds: Pick<RefundRecord, 'approvedPaise' | 'status'>[],
): number {
  if (payment.status === 'Reversed') return 0
  const alreadyRefunded = existingRefunds
    .filter((r) => r.status === 'Approved' || r.status === 'Refund Recorded')
    .reduce((acc, r) => acc + r.approvedPaise, 0)
  return Math.max(0, payment.amountPaise - alreadyRefunded)
}

/**
 * Calculate class occupancy percentage safely.
 */
export function occupancyRate(reserved: number, capacity: number): number {
  if (capacity <= 0) return 0
  return Math.min(100, Math.round((reserved / capacity) * 100))
}

/**
 * Calculate expected cash closing balance.
 */
export function calculateExpectedCash(params: {
  openingCashPaise: number
  subscriptionCashPaise: number
  privateCashPaise: number
  workshopCashPaise: number
  retailCashPaise: number
  refundsPaise: number
  cashExpensesPaise: number
}): number {
  return (
    params.openingCashPaise +
    params.subscriptionCashPaise +
    params.privateCashPaise +
    params.workshopCashPaise +
    params.retailCashPaise -
    params.refundsPaise -
    params.cashExpensesPaise
  )
}
