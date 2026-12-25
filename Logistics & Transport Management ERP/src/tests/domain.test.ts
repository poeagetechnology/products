import { describe, it, expect } from 'vitest'
import {
  calculateVolumeM3,
  calculateVolumetricWeightKg,
  calculateChargeableWeightKg,
} from '@/domain/cargo-measurements'
import { calculateFreightBreakdown } from '@/domain/freight-pricing'
import { evaluateLoadPlan } from '@/domain/load-planning'
import {
  checkVehicleScheduleConflict,
  checkDriverScheduleConflict,
} from '@/domain/scheduling'
import {
  reconcileTripSettlement,
  allocateTripCostToShipments,
} from '@/domain/settlements'

describe('Cargo Measurements', () => {
  it('calculates package volume in m3 accurately', () => {
    expect(calculateVolumeM3({ lengthCm: 60, widthCm: 50, heightCm: 50, quantity: 24 })).toBe(3.6)
  })

  it('matches flagship sample POEAGE-SHP-000125 chargeable weight', () => {
    const res = calculateChargeableWeightKg(480, 3.6, 166.67)
    expect(res.actualWeightKg).toBe(480)
    expect(res.volumetricWeightKg).toBeCloseTo(600.01, 1)
    expect(res.chargeableWeightKg).toBeCloseTo(600.01, 1)
    expect(res.basis).toBe('volumetric')
  })

  it('uses actual weight when higher than volumetric weight', () => {
    const res = calculateChargeableWeightKg(850, 2.0, 166.67)
    expect(res.chargeableWeightKg).toBe(850)
    expect(res.basis).toBe('actual')
  })

  it('rejects negative weights', () => {
    expect(() => calculateChargeableWeightKg(-5, 1, 166.67)).toThrow()
    expect(() => calculateVolumetricWeightKg(1, 0)).toThrow()
  })
})

describe('Freight Pricing Engine', () => {
  it('matches flagship sample POEAGE-SHP-000125 subtotal before demo tax', () => {
    const res = calculateFreightBreakdown({
      pricingMethod: 'per_kg',
      unitRate: 7.5,
      actualWeightKg: 480,
      chargeableWeightKg: 600,
      volumeM3: 3.6,
      packageCount: 24,
      handlingCharge: 350,
      deliveryCharge: 250,
      taxRatePercent: 18,
    })
    expect(res.baseFreight).toBe(4500)
    expect(res.taxableSubtotal).toBe(5100)
    expect(res.taxAmount).toBe(918)
    expect(res.totalAmount).toBe(6018)
  })

  it('applies minimum freight charge when raw freight is lower', () => {
    const res = calculateFreightBreakdown({
      pricingMethod: 'per_kg',
      unitRate: 5,
      actualWeightKg: 20,
      chargeableWeightKg: 20,
      volumeM3: 0.1,
      packageCount: 1,
      minCharge: 1200,
      taxRatePercent: 18,
    })
    expect(res.baseFreight).toBe(1200)
    expect(res.minChargeApplied).toBe(true)
  })
})

describe('Load Planning Engine', () => {
  const vehicle = {
    code: 'POEAGE-VEH-01',
    payloadCapacityKg: 1000,
    volumeCapacityM3: 8,
    status: 'available' as const,
  }

  it('allows valid loads within configured capacity', () => {
    const res = evaluateLoadPlan(vehicle, [
      { id: '1', shipmentNo: 'S1', packageCount: 10, actualWeightKg: 400, volumeM3: 3, destinationCity: 'Chennai' },
      { id: '2', shipmentNo: 'S2', packageCount: 8, actualWeightKg: 350, volumeM3: 2.5, destinationCity: 'Chennai' },
    ])
    expect(res.canDispatch).toBe(true)
    expect(res.payloadUtilisationPercent).toBe(75)
    expect(res.remainingPayloadKg).toBe(250)
  })

  it('rejects loads exceeding payload or containing duplicate shipments', () => {
    const res = evaluateLoadPlan(vehicle, [
      { id: '1', shipmentNo: 'S1', packageCount: 10, actualWeightKg: 700, volumeM3: 4, destinationCity: 'Chennai' },
      { id: '2', shipmentNo: 'S2', packageCount: 10, actualWeightKg: 450, volumeM3: 2, destinationCity: 'Chennai' },
    ])
    expect(res.exceedsPayload).toBe(true)
    expect(res.canDispatch).toBe(false)

    const dup = evaluateLoadPlan(vehicle, [
      { id: '1', shipmentNo: 'S1', packageCount: 5, actualWeightKg: 200, volumeM3: 1, destinationCity: 'Chennai' },
      { id: '1', shipmentNo: 'S1', packageCount: 5, actualWeightKg: 200, volumeM3: 1, destinationCity: 'Chennai' },
    ])
    expect(dup.canDispatch).toBe(false)
    expect(dup.warnings.some((w) => w.includes('Duplicate'))).toBe(true)
  })
})

describe('Resource Scheduling & Conflict Detection', () => {
  const existingTrips = [
    {
      id: 't1',
      tripNo: 'POEAGE-TRP-001',
      vehicleId: 'v1',
      driverId: 'd1',
      scheduledDeparture: '2026-12-23T08:00:00Z',
      expectedArrival: '2026-12-23T16:00:00Z',
      status: 'in_transit' as const,
    },
  ]

  it('detects overlapping vehicle assignment with turnaround buffer', () => {
    const overlap = checkVehicleScheduleConflict(
      'v1',
      '2026-12-23T17:00:00Z', // only 60 min gap vs 90 min buffer
      '2026-12-23T22:00:00Z',
      existingTrips,
      [],
      { turnaroundBufferMinutes: 90 }
    )
    expect(overlap.hasConflict).toBe(true)
    expect(overlap.conflictingTripNo).toBe('POEAGE-TRP-001')
  })

  it('blocks vehicle during active maintenance window', () => {
    const conflict = checkVehicleScheduleConflict(
      'v2',
      '2026-12-24T09:00:00Z',
      '2026-12-24T15:00:00Z',
      [],
      [
        {
          vehicleId: 'v2',
          scheduledDate: '2026-12-24T06:00:00Z',
          expectedCompletion: '2026-12-24T18:00:00Z',
          status: 'in_service',
        },
      ]
    )
    expect(conflict.hasConflict).toBe(true)
  })

  it('allows non-overlapping driver assignment', () => {
    const res = checkDriverScheduleConflict(
      'd1',
      '2026-12-24T08:00:00Z',
      '2026-12-24T14:00:00Z',
      existingTrips,
      { turnaroundBufferMinutes: 90 }
    )
    expect(res.hasConflict).toBe(false)
  })
})

describe('Trip Settlement & Profitability Reconciliation', () => {
  it('reconciles driver advance without double-counting costs', () => {
    const res = reconcileTripSettlement({
      driverAdvanceTotal: 10000,
      approvedExpensesPaidFromAdvance: 8600,
      otherApprovedDirectExpenses: 1400,
      allocatedRevenue: 18000,
    })
    expect(res.remainingAdvance).toBe(1400)
    expect(res.reimbursementDue).toBe(0)
    expect(res.actualEligibleCost).toBe(10000) // 8600 + 1400 (NOT + 10000 advance)
    expect(res.tripContribution).toBe(8000)
  })

  it('allocates consolidated trip cost across shipments reconciling to total', () => {
    const alloc = allocateTripCostToShipments(
      10000,
      [
        { shipmentId: 's1', actualWeightKg: 200, chargeableWeightKg: 300, netRevenue: 4000 },
        { shipmentId: 's2', actualWeightKg: 500, chargeableWeightKg: 700, netRevenue: 6000 },
      ],
      'chargeable_weight'
    )
    expect(alloc.s1).toBe(3000)
    expect(alloc.s2).toBe(7000)
    expect(alloc.s1 + alloc.s2).toBe(10000)
  })
})
