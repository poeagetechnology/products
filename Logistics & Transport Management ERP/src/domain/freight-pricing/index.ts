import type { PricingMethod } from '@/types'
import { roundTo } from '@/domain/cargo-measurements'

export interface FreightCalculationInput {
  pricingMethod: PricingMethod
  unitRate: number
  actualWeightKg: number
  chargeableWeightKg: number
  volumeM3: number
  packageCount: number
  distanceKm?: number
  minCharge?: number
  handlingCharge?: number
  pickupCharge?: number
  deliveryCharge?: number
  fuelSurchargePercent?: number
  otherCharges?: number
  discountAmount?: number
  taxRatePercent?: number
}

export interface FreightCalculationResult {
  rawBaseFreight: number
  baseFreight: number
  minChargeApplied: boolean
  pickupCharge: number
  handlingCharge: number
  deliveryCharge: number
  fuelSurcharge: number
  otherCharges: number
  grossSubtotal: number
  discountAmount: number
  taxableSubtotal: number
  taxRatePercent: number
  taxAmount: number
  totalAmount: number
}

export function calculateFreightBreakdown(
  input: FreightCalculationInput
): FreightCalculationResult {
  const {
    pricingMethod,
    unitRate,
    chargeableWeightKg,
    volumeM3,
    packageCount,
    distanceKm = 0,
    minCharge = 0,
    handlingCharge = 0,
    pickupCharge = 0,
    deliveryCharge = 0,
    fuelSurchargePercent = 0,
    otherCharges = 0,
    discountAmount = 0,
    taxRatePercent = 18,
  } = input

  let rawBaseFreight = 0
  switch (pricingMethod) {
    case 'per_kg':
      rawBaseFreight = chargeableWeightKg * unitRate
      break
    case 'per_tonne':
      rawBaseFreight = (chargeableWeightKg / 1000) * unitRate
      break
    case 'per_package':
      rawBaseFreight = packageCount * unitRate
      break
    case 'per_km':
      rawBaseFreight = distanceKm * unitRate
      break
    case 'per_m3':
      rawBaseFreight = volumeM3 * unitRate
      break
    case 'per_vehicle':
    case 'fixed_route':
      rawBaseFreight = unitRate
      break
  }

  rawBaseFreight = roundTo(Math.max(0, rawBaseFreight), 2)
  const minChargeApplied = minCharge > 0 && rawBaseFreight < minCharge
  const baseFreight = minChargeApplied ? roundTo(minCharge, 2) : rawBaseFreight

  const fuelSurcharge = roundTo((baseFreight * Math.max(0, fuelSurchargePercent)) / 100, 2)
  const grossSubtotal = roundTo(
    baseFreight + pickupCharge + handlingCharge + deliveryCharge + fuelSurcharge + otherCharges,
    2
  )
  const appliedDiscount = roundTo(Math.min(Math.max(0, discountAmount), grossSubtotal), 2)
  const taxableSubtotal = roundTo(grossSubtotal - appliedDiscount, 2)
  const taxAmount = roundTo((taxableSubtotal * Math.max(0, taxRatePercent)) / 100, 2)
  const totalAmount = roundTo(taxableSubtotal + taxAmount, 2)

  return {
    rawBaseFreight,
    baseFreight,
    minChargeApplied,
    pickupCharge: roundTo(pickupCharge, 2),
    handlingCharge: roundTo(handlingCharge, 2),
    deliveryCharge: roundTo(deliveryCharge, 2),
    fuelSurcharge,
    otherCharges: roundTo(otherCharges, 2),
    grossSubtotal,
    discountAmount: appliedDiscount,
    taxableSubtotal,
    taxRatePercent,
    taxAmount,
    totalAmount,
  }
}
