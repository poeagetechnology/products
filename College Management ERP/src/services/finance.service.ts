export interface FeeBalanceResult {
  grossDemandPaise: number
  totalAdjustmentsPaise: number
  netDemandPaise: number
  netPaymentsPaise: number
  outstandingPaise: number
  accountCreditPaise: number
  status: 'Paid' | 'Partial' | 'Unpaid' | 'Waived'
}

export function rupeesToPaise(rupees: number): number {
  if (!Number.isFinite(rupees) || rupees < 0) return 0
  return Math.round(rupees * 100)
}

export function paiseToRupees(paise: number): number {
  if (!Number.isFinite(paise)) return 0
  return Number((paise / 100).toFixed(2))
}

export function calculateFeeBalance(params: {
  grossDemandPaise: number
  waiverPaise?: number
  scholarshipPaise?: number
  postedPaymentsPaise: number
  reversedPaymentsPaise?: number
  refundsPaise?: number
}): FeeBalanceResult {
  const gross = Math.max(0, Math.round(params.grossDemandPaise))
  const waiver = Math.max(0, Math.round(params.waiverPaise ?? 0))
  const scholarship = Math.max(0, Math.round(params.scholarshipPaise ?? 0))
  const totalAdjustments = Math.min(gross, waiver + scholarship)
  const netDemand = Math.max(0, gross - totalAdjustments)

  const posted = Math.max(0, Math.round(params.postedPaymentsPaise))
  const reversed = Math.max(0, Math.round(params.reversedPaymentsPaise ?? 0))
  const refunds = Math.max(0, Math.round(params.refundsPaise ?? 0))
  const netPayments = Math.max(0, posted - reversed - refunds)

  const diff = netDemand - netPayments
  const outstandingPaise = diff > 0 ? diff : 0
  const accountCreditPaise = diff < 0 ? Math.abs(diff) : 0

  let status: FeeBalanceResult['status'] = 'Unpaid'
  if (netDemand === 0 && gross > 0) status = 'Waived'
  else if (outstandingPaise === 0) status = 'Paid'
  else if (netPayments > 0) status = 'Partial'

  return {
    grossDemandPaise: gross,
    totalAdjustmentsPaise: totalAdjustments,
    netDemandPaise: netDemand,
    netPaymentsPaise: netPayments,
    outstandingPaise,
    accountCreditPaise,
    status,
  }
}

export function isBalancedJournalEntry(
  lines: Array<{ debitPaise: number; creditPaise: number }>,
): boolean {
  if (lines.length < 2) return false
  const totalDebit = lines.reduce((s, l) => s + Math.round(l.debitPaise), 0)
  const totalCredit = lines.reduce((s, l) => s + Math.round(l.creditPaise), 0)
  return totalDebit > 0 && totalDebit === totalCredit
}
