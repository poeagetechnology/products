export interface SolarEstimateInput {
  moduleWattage: number;
  moduleQty: number;
  inverterAcKw: number;
  inverterQty: number;
  sunHoursPerDay: number;
  performanceFactor: number;
  operatingDaysPerMonth: number;
  operatingDaysPerYear: number;
  selfConsumptionPct: number;
  exportPct: number;
  variableRatePaise: number;
  exportCreditPaise: number;
  equipmentCostPaise: number;
  labourCostPaise: number;
  installationChargesPaise: number;
  transportCostPaise: number;
  documentationChargesPaise: number;
  maintenancePackagePaise: number;
  discountPaise: number;
  demoTaxPct: number;
}

export interface SolarEstimateResult {
  dcCapacityKwp: number;
  acCapacityKw: number;
  dailyGenerationKwh: number;
  monthlyGenerationKwh: number;
  annualGenerationKwh: number;
  normalizedSelfConsumptionPct: number;
  normalizedExportPct: number;
  annualSelfConsumedKwh: number;
  annualExportedKwh: number;
  annualBillReductionPaise: number;
  annualExportCreditPaise: number;
  annualTotalBenefitPaise: number;
  subtotalPaise: number;
  taxPaise: number;
  totalEstimatedCostPaise: number;
  simplePaybackYears: number | null;
}

function clampNonNegative(n: number): number {
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function roundTo(n: number, decimals: number): number {
  const f = Math.pow(10, decimals);
  return Math.round(n * f) / f;
}

export function calculateSolarEstimate(input: SolarEstimateInput): SolarEstimateResult {
  const moduleWattage = clampNonNegative(input.moduleWattage);
  const moduleQty = Math.floor(clampNonNegative(input.moduleQty));
  const inverterAcKw = clampNonNegative(input.inverterAcKw);
  const inverterQty = Math.floor(clampNonNegative(input.inverterQty));

  // DC Array Capacity (kWp) = (moduleWattage * moduleQty) / 1000
  const dcCapacityKwp = roundTo((moduleWattage * moduleQty) / 1000, 3);
  // AC Inverter Capacity (kW) — kept strictly distinct from DC capacity
  const acCapacityKw = roundTo(inverterAcKw * inverterQty, 3);

  const sunHours = clampNonNegative(input.sunHoursPerDay);
  const pf = Math.min(1, clampNonNegative(input.performanceFactor));
  const daysPerMonth = Math.min(31, clampNonNegative(input.operatingDaysPerMonth));
  const daysPerYear = Math.min(366, clampNonNegative(input.operatingDaysPerYear));

  // Illustrative generation calculations
  const dailyGenerationKwh = roundTo(dcCapacityKwp * sunHours * pf, 2);
  const monthlyGenerationKwh = roundTo(dailyGenerationKwh * daysPerMonth, 2);
  const annualGenerationKwh = roundTo(dailyGenerationKwh * daysPerYear, 2);

  // Prevent allocated self-consumption + export from exceeding 100%
  const rawSelf = clampNonNegative(input.selfConsumptionPct);
  const rawExport = clampNonNegative(input.exportPct);
  let normalizedSelfConsumptionPct = rawSelf;
  let normalizedExportPct = rawExport;
  if (rawSelf + rawExport > 100) {
    const scale = 100 / (rawSelf + rawExport);
    normalizedSelfConsumptionPct = roundTo(rawSelf * scale, 1);
    normalizedExportPct = roundTo(100 - normalizedSelfConsumptionPct, 1);
  }

  const annualSelfConsumedKwh = roundTo(annualGenerationKwh * (normalizedSelfConsumptionPct / 100), 2);
  const annualExportedKwh = roundTo(annualGenerationKwh * (normalizedExportPct / 100), 2);

  // Illustrative financial scenario (excludes fixed charges, degradation, financing, tariff changes)
  const variableRatePaise = clampNonNegative(input.variableRatePaise);
  const exportCreditPaise = clampNonNegative(input.exportCreditPaise);

  const annualBillReductionPaise = Math.round(annualSelfConsumedKwh * variableRatePaise);
  const annualExportCreditPaise = Math.round(annualExportedKwh * exportCreditPaise);
  const annualTotalBenefitPaise = annualBillReductionPaise + annualExportCreditPaise;

  const grossCost =
    clampNonNegative(input.equipmentCostPaise) +
    clampNonNegative(input.labourCostPaise) +
    clampNonNegative(input.installationChargesPaise) +
    clampNonNegative(input.transportCostPaise) +
    clampNonNegative(input.documentationChargesPaise) +
    clampNonNegative(input.maintenancePackagePaise);

  const discountPaise = Math.min(grossCost, clampNonNegative(input.discountPaise));
  const subtotalPaise = Math.round(grossCost - discountPaise);
  const taxPct = Math.min(100, clampNonNegative(input.demoTaxPct));
  const taxPaise = Math.round((subtotalPaise * taxPct) / 100);
  const totalEstimatedCostPaise = subtotalPaise + taxPaise;

  // Simple hypothetical payback: null ("Not available") if benefit <= 0
  const simplePaybackYears =
    annualTotalBenefitPaise > 0 && totalEstimatedCostPaise > 0
      ? roundTo(totalEstimatedCostPaise / annualTotalBenefitPaise, 2)
      : null;

  return {
    dcCapacityKwp,
    acCapacityKw,
    dailyGenerationKwh,
    monthlyGenerationKwh,
    annualGenerationKwh,
    normalizedSelfConsumptionPct,
    normalizedExportPct,
    annualSelfConsumedKwh,
    annualExportedKwh,
    annualBillReductionPaise,
    annualExportCreditPaise,
    annualTotalBenefitPaise,
    subtotalPaise,
    taxPaise,
    totalEstimatedCostPaise,
    simplePaybackYears,
  };
}
