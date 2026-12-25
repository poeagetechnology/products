import type { Shipment, Vehicle } from '@/types'
import { roundTo } from '@/domain/cargo-measurements'

export interface LoadPlanSummary {
  totalShipments: number
  totalPackages: number
  totalActualWeightKg: number
  totalVolumeM3: number
  payloadCapacityKg: number
  volumeCapacityM3: number
  remainingPayloadKg: number
  remainingVolumeM3: number
  payloadUtilisationPercent: number
  volumeUtilisationPercent: number
  exceedsPayload: boolean
  exceedsVolume: boolean
  canDispatch: boolean
  warnings: string[]
}

export function evaluateLoadPlan(
  vehicle: Pick<Vehicle, 'payloadCapacityKg' | 'volumeCapacityM3' | 'status' | 'code'>,
  shipments: Array<Pick<Shipment, 'id' | 'shipmentNo' | 'packageCount' | 'actualWeightKg' | 'volumeM3' | 'destinationCity'>>
): LoadPlanSummary {
  const seenIds = new Set<string>()
  const warnings: string[] = []

  let totalPackages = 0
  let totalActualWeightKg = 0
  let totalVolumeM3 = 0

  for (const s of shipments) {
    if (seenIds.has(s.id)) {
      warnings.push(`Duplicate shipment detected: ${s.shipmentNo}`)
      continue
    }
    seenIds.add(s.id)
    totalPackages += s.packageCount
    totalActualWeightKg += s.actualWeightKg
    totalVolumeM3 += s.volumeM3
  }

  totalActualWeightKg = roundTo(totalActualWeightKg, 2)
  totalVolumeM3 = roundTo(totalVolumeM3, 3)

  const remainingPayloadKg = roundTo(vehicle.payloadCapacityKg - totalActualWeightKg, 2)
  const remainingVolumeM3 = roundTo(vehicle.volumeCapacityM3 - totalVolumeM3, 3)

  const payloadUtilisationPercent =
    vehicle.payloadCapacityKg > 0
      ? roundTo((totalActualWeightKg / vehicle.payloadCapacityKg) * 100, 1)
      : 0
  const volumeUtilisationPercent =
    vehicle.volumeCapacityM3 > 0
      ? roundTo((totalVolumeM3 / vehicle.volumeCapacityM3) * 100, 1)
      : 0

  const exceedsPayload = totalActualWeightKg > vehicle.payloadCapacityKg
  const exceedsVolume = totalVolumeM3 > vehicle.volumeCapacityM3

  if (exceedsPayload) {
    warnings.push(
      `Configured payload limit exceeded by ${Math.abs(remainingPayloadKg).toFixed(1)} kg on ${vehicle.code}.`
    )
  }
  if (exceedsVolume) {
    warnings.push(
      `Configured volume limit exceeded by ${Math.abs(remainingVolumeM3).toFixed(2)} m³ on ${vehicle.code}.`
    )
  }
  if (vehicle.status === 'under_maintenance' || vehicle.status === 'inactive') {
    warnings.push(`Vehicle ${vehicle.code} is currently marked as ${vehicle.status.replace(/_/g, ' ')}.`)
  }

  const canDispatch =
    shipments.length > 0 &&
    !exceedsPayload &&
    !exceedsVolume &&
    warnings.filter((w) => w.startsWith('Duplicate')).length === 0 &&
    vehicle.status !== 'under_maintenance' &&
    vehicle.status !== 'inactive'

  return {
    totalShipments: seenIds.size,
    totalPackages,
    totalActualWeightKg,
    totalVolumeM3,
    payloadCapacityKg: vehicle.payloadCapacityKg,
    volumeCapacityM3: vehicle.volumeCapacityM3,
    remainingPayloadKg,
    remainingVolumeM3,
    payloadUtilisationPercent,
    volumeUtilisationPercent,
    exceedsPayload,
    exceedsVolume,
    canDispatch,
    warnings,
  }
}
