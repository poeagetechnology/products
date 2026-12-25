import { describe, it, expect } from 'vitest'
import {
  calculateExpiryDate,
  deriveSubscriptionStatus,
  daysUntilExpiry,
  calculateFreezeDays,
  validateFreezeRequest,
  extendExpiryDate,
  summarizeCreditWallet,
  timesOverlap,
  findScheduleConflicts,
  calculateInvoiceTotals,
  invoiceOutstandingPaise,
  calculateRefundableBalance,
  occupancyRate,
  calculateExpectedCash,
} from '@/domain/calculations'
import type { Subscription, ClassCreditTransaction, ClassOccurrence } from '@/types/models'

describe('Subscription Lifecycle Calculations', () => {
  it('calculates exclusive expiry date for days, months, and years', () => {
    expect(calculateExpiryDate('2026-01-01', 7, 'days')).toBe('2026-01-08')
    expect(calculateExpiryDate('2026-01-15', 1, 'months')).toBe('2026-02-15')
    expect(calculateExpiryDate('2026-03-01', 1, 'years')).toBe('2027-03-01')
  })

  it('derives start-inclusive, end-exclusive subscription statuses', () => {
    expect(deriveSubscriptionStatus({ status: 'Active', activationDate: '2026-05-01', expiryDate: '2026-06-01' }, '2026-04-30')).toBe('Scheduled Activation')
    expect(deriveSubscriptionStatus({ status: 'Active', activationDate: '2026-05-01', expiryDate: '2026-06-01' }, '2026-05-01')).toBe('Active')
    expect(deriveSubscriptionStatus({ status: 'Active', activationDate: '2026-05-01', expiryDate: '2026-06-01' }, '2026-06-01')).toBe('Expired')
    expect(deriveSubscriptionStatus({ status: 'Frozen', activationDate: '2026-05-01', expiryDate: '2026-06-01' }, '2026-05-10')).toBe('Frozen')
  })

  it('computes days remaining without negative numbers', () => {
    expect(daysUntilExpiry('2026-05-10', '2026-05-01')).toBe(9)
    expect(daysUntilExpiry('2026-04-20', '2026-05-01')).toBe(0)
  })

  it('validates freeze allowance and applies single extension', () => {
    const sub = {
      freezeDaysUsed: 4,
      planSnapshot: { freezeEligible: true, maxFreezeDays: 10 },
    } as Subscription
    expect(calculateFreezeDays('2026-05-01', '2026-05-05')).toBe(5)
    expect(validateFreezeRequest(sub, '2026-05-01', '2026-05-05').valid).toBe(true)
    expect(validateFreezeRequest(sub, '2026-05-01', '2026-05-10').valid).toBe(false)
    expect(extendExpiryDate('2026-06-01', 5)).toBe('2026-06-06')
  })
})

describe('Class Credit Wallet Ledger', () => {
  it('calculates available balance and prevents negative balances', () => {
    const txs = [
      { type: 'Issued', quantity: 12, status: 'Completed' },
      { type: 'Reserved', quantity: -2, status: 'Completed' },
      { type: 'Redeemed', quantity: -5, status: 'Completed' },
      { type: 'Reservation Released', quantity: 1, status: 'Completed' },
      { type: 'Restored', quantity: 1, status: 'Completed' },
    ] as ClassCreditTransaction[]
    const summary = summarizeCreditWallet(txs)
    expect(summary.issued).toBe(12)
    expect(summary.reserved).toBe(1)
    expect(summary.redeemed).toBe(5)
    expect(summary.restored).toBe(1)
    expect(summary.available).toBe(7)

    const overdrawn = [{ type: 'Redeemed', quantity: -5, status: 'Completed' }] as ClassCreditTransaction[]
    expect(summarizeCreditWallet(overdrawn).available).toBe(0)
  })
})

describe('Scheduling Overlap Detection', () => {
  it('detects time overlaps with buffer minutes', () => {
    expect(timesOverlap('06:30', '07:30', '07:00', '08:00', 0)).toBe(true)
    expect(timesOverlap('06:30', '07:30', '07:35', '08:30', 10)).toBe(true)
    expect(timesOverlap('06:30', '07:30', '08:00', '09:00', 10)).toBe(false)
  })

  it('flags instructor and studio conflicts while ignoring cancelled classes', () => {
    const existing: ClassOccurrence[] = [
      {
        id: 'occ-1',
        date: '2026-12-22',
        startTime: '06:30',
        endTime: '07:30',
        instructorId: 'ins-1',
        studioId: 'std-1',
        status: 'Registration Open',
      } as ClassOccurrence,
      {
        id: 'occ-2',
        date: '2026-12-22',
        startTime: '09:00',
        endTime: '10:00',
        instructorId: 'ins-1',
        studioId: 'std-1',
        status: 'Cancelled',
      } as ClassOccurrence,
    ]
    const conflict = findScheduleConflicts(
      { date: '2026-12-22', startTime: '06:45', endTime: '07:45', instructorId: 'ins-1', studioId: 'std-1' },
      existing,
      10,
    )
    expect(conflict.instructorConflict?.id).toBe('occ-1')
    expect(conflict.studioConflict?.id).toBe('occ-1')

    const clear = findScheduleConflicts(
      { date: '2026-12-22', startTime: '09:00', endTime: '10:00', instructorId: 'ins-1', studioId: 'std-1' },
      existing,
      10,
    )
    expect(clear.instructorConflict).toBeUndefined()
    expect(clear.studioConflict).toBeUndefined()
  })
})

describe('Financial & Operational Calculations', () => {
  it('computes invoice totals, discounts, illustrative tax, and outstanding balance in paise', () => {
    const totals = calculateInvoiceTotals([
      { id: '1', description: 'Quarterly Plan', quantity: 1, unitRatePaise: 320000, discountPaise: 20000, taxRatePercent: 5, totalPaise: 315000 },
    ])
    expect(totals.subtotalPaise).toBe(320000)
    expect(totals.discountPaise).toBe(20000)
    expect(totals.taxPaise).toBe(15000)
    expect(totals.grandTotalPaise).toBe(315000)
    expect(invoiceOutstandingPaise({ grandTotalPaise: 315000, paidPaise: 150000, status: 'Partially Paid' })).toBe(165000)
    expect(invoiceOutstandingPaise({ grandTotalPaise: 315000, paidPaise: 0, status: 'Void' })).toBe(0)
  })

  it('enforces eligible refundable balance limit', () => {
    expect(
      calculateRefundableBalance(
        { amountPaise: 120000, status: 'Recorded' },
        [{ approvedPaise: 40000, status: 'Refund Recorded' }],
      ),
    ).toBe(80000)
  })

  it('calculates safe occupancy rate and daily expected cash', () => {
    expect(occupancyRate(15, 20)).toBe(75)
    expect(occupancyRate(0, 0)).toBe(0)
    expect(
      calculateExpectedCash({
        openingCashPaise: 250000,
        subscriptionCashPaise: 360000,
        privateCashPaise: 70000,
        workshopCashPaise: 60000,
        retailCashPaise: 45000,
        refundsPaise: 20000,
        cashExpensesPaise: 50000,
      }),
    ).toBe(715000)
  })
})
