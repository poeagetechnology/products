export interface PackageDimensionInput {
  lengthCm: number
  widthCm: number
  heightCm: number
  quantity: number
}

export function calculateVolumeM3(input: PackageDimensionInput): number {
  const { lengthCm, widthCm, heightCm, quantity } = input
  if (lengthCm < 0 || widthCm < 0 || heightCm < 0 || quantity < 0) {
    throw new Error('Dimensions and quantity must be non-negative.')
  }
  const volumeCm3 = lengthCm * widthCm * heightCm * quantity
  return roundTo(volumeCm3 / 1_000_000, 4)
}

export function calculateVolumetricWeightKg(
  volumeM3: number,
  conversionFactorKgPerM3: number
): number {
  if (volumeM3 < 0 || conversionFactorKgPerM3 <= 0) {
    throw new Error('Volume must be non-negative and conversion factor must be positive.')
  }
  return roundTo(volumeM3 * conversionFactorKgPerM3, 2)
}

export function calculateChargeableWeightKg(
  actualWeightKg: number,
  volumeM3: number,
  conversionFactorKgPerM3: number
): {
  actualWeightKg: number
  volumeM3: number
  volumetricWeightKg: number
  chargeableWeightKg: number
  basis: 'actual' | 'volumetric'
} {
  if (actualWeightKg < 0) {
    throw new Error('Actual weight must be non-negative.')
  }
  const volumetricWeightKg = calculateVolumetricWeightKg(volumeM3, conversionFactorKgPerM3)
  const chargeableWeightKg = Math.max(actualWeightKg, volumetricWeightKg)
  return {
    actualWeightKg: roundTo(actualWeightKg, 2),
    volumeM3: roundTo(volumeM3, 4),
    volumetricWeightKg,
    chargeableWeightKg: roundTo(chargeableWeightKg, 2),
    basis: volumetricWeightKg > actualWeightKg ? 'volumetric' : 'actual',
  }
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals
  return Math.round((value + Number.EPSILON) * factor) / factor
}
