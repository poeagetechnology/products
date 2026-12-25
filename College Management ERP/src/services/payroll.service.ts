export interface PayrollInput {
  basicRupees: number
  hraRupees: number
  daRupees: number
  taRupees: number
  specialAllowanceRupees: number
  incentivesRupees?: number
  pfRupees: number
  esiRupees: number
  professionalTaxRupees: number
  incomeTaxRupees?: number
  otherDeductionRupees?: number
  unpaidLeaveDays?: number
  workingDaysInMonth?: number
}

export interface PayrollOutput {
  grossPaise: number
  leaveDeductionPaise: number
  totalDeductionPaise: number
  netPaise: number
}

export function calculatePayroll(input: PayrollInput): PayrollOutput {
  const toPaise = (r: number) => Math.max(0, Math.round((Number.isFinite(r) ? r : 0) * 100))

  const grossPaise =
    toPaise(input.basicRupees) +
    toPaise(input.hraRupees) +
    toPaise(input.daRupees) +
    toPaise(input.taRupees) +
    toPaise(input.specialAllowanceRupees) +
    toPaise(input.incentivesRupees ?? 0)

  const workingDays = input.workingDaysInMonth && input.workingDaysInMonth > 0 ? input.workingDaysInMonth : 30
  const unpaidDays = Math.max(0, input.unpaidLeaveDays ?? 0)
  const leaveDeductionPaise = Math.round((toPaise(input.basicRupees) / workingDays) * unpaidDays)

  const totalDeductionPaise =
    toPaise(input.pfRupees) +
    toPaise(input.esiRupees) +
    toPaise(input.professionalTaxRupees) +
    toPaise(input.incomeTaxRupees ?? 0) +
    toPaise(input.otherDeductionRupees ?? 0) +
    leaveDeductionPaise

  const netPaise = Math.max(0, grossPaise - totalDeductionPaise)

  return {
    grossPaise,
    leaveDeductionPaise,
    totalDeductionPaise,
    netPaise,
  }
}
