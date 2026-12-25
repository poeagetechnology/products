import { roundTo } from '@/domain/cargo-measurements'

export interface AdvanceReconciliationInput {
  driverAdvanceTotal: number
  approvedExpensesPaidFromAdvance: number
  otherApprovedDirectExpenses: number
  allocatedRevenue: number
}

export interface AdvanceReconciliationResult {
  driverAdvanceTotal: number
  expensesPaidFromAdvance: number
  remainingAdvance: number // Positive = driver owes return
  reimbursementDue: number // Positive = company owes driver
  actualEligibleCost: number // Total operating cost (advance issue NOT counted separately)
  tripContribution: number
  marginPercent: number
}

export function reconcileTripSettlement(
  input: AdvanceReconciliationInput
): AdvanceReconciliationResult {
  const advance = roundTo(Math.max(0, input.driverAdvanceTotal), 2)
  const paidFromAdv = roundTo(Math.max(0, input.approvedExpensesPaidFromAdvance), 2)
  const otherDirect = roundTo(Math.max(0, input.otherApprovedDirectExpenses), 2)
  const revenue = roundTo(Math.max(0, input.allocatedRevenue), 2)

  const diff = roundTo(advance - paidFromAdv, 2)
  const remainingAdvance = diff > 0 ? diff : 0
  const reimbursementDue = diff < 0 ? Math.abs(diff) : 0

  // Crucial accounting rule: never count advance issue + expense posting + settlement as separate costs
  const actualEligibleCost = roundTo(paidFromAdv + otherDirect, 2)
  const tripContribution = roundTo(revenue - actualEligibleCost, 2)
  const marginPercent = revenue > 0 ? roundTo((tripContribution / revenue) * 100, 1) : 0

  return {
    driverAdvanceTotal: advance,
    expensesPaidFromAdvance: paidFromAdv,
    remainingAdvance,
    reimbursementDue,
    actualEligibleCost,
    tripContribution,
    marginPercent,
  }
}

export interface ShipmentAllocationInput {
  shipmentId: string
  actualWeightKg: number
  chargeableWeightKg: number
  netRevenue: number
}

export function allocateTripCostToShipments(
  totalTripCost: number,
  shipments: ShipmentAllocationInput[],
  method: 'chargeable_weight' | 'actual_weight' | 'revenue_share' = 'chargeable_weight'
): Record<string, number> {
  if (shipments.length === 0) return {}
  const getBasis = (s: ShipmentAllocationInput) => {
    if (method === 'actual_weight') return Math.max(0, s.actualWeightKg)
    if (method === 'revenue_share') return Math.max(0, s.netRevenue)
    return Math.max(0, s.chargeableWeightKg)
  }

  const totalBasis = shipments.reduce((sum, s) => sum + getBasis(s), 0)
  const result: Record<string, number> = {}
  let allocatedRunning = 0

  shipments.forEach((s, idx) => {
    if (idx === shipments.length - 1) {
      result[s.shipmentId] = roundTo(totalTripCost - allocatedRunning, 2)
    } else {
      const share = totalBasis > 0 ? getBasis(s) / totalBasis : 1 / shipments.length
      const amount = roundTo(totalTripCost * share, 2)
      result[s.shipmentId] = amount
      allocatedRunning += amount
    }
  })

  return result
}
