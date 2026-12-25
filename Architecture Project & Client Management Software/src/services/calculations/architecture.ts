import { FT_TO_M, M_TO_FT, SQFT_TO_SQM, SQM_TO_SQFT } from '@/config/constants';
import { safeDiv } from '@/utils/format';

// 1. Unit Conversions
export function convertArea(value: number, from: 'sq.ft' | 'sq.m', to: 'sq.ft' | 'sq.m'): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (from === to) return value;
  return from === 'sq.ft' ? value * SQFT_TO_SQM : value * SQM_TO_SQFT;
}

export function convertLength(value: number, from: 'ft' | 'm', to: 'ft' | 'm'): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  if (from === to) return value;
  return from === 'ft' ? value * FT_TO_M : value * M_TO_FT;
}

// 2. Area Calculations & Deductions
export function calculateRectangularArea(length: number, width: number, quantity = 1): number {
  if (length < 0 || width < 0 || quantity < 0) return 0;
  return Number((length * width * quantity).toFixed(2));
}

export function calculateNetArea(grossArea: number, deductions: number): number {
  if (grossArea < 0) return 0;
  const safeDeduction = Math.max(0, Math.min(deductions, grossArea));
  return Number((grossArea - safeDeduction).toFixed(2));
}

export function calculateAreaVariance(requiredTotal: number, proposedTotal: number): {
  variance: number;
  variancePct: number;
} {
  const variance = Number((proposedTotal - requiredTotal).toFixed(2));
  const variancePct = Number((safeDiv(variance, requiredTotal, 0) * 100).toFixed(2));
  return { variance, variancePct };
}

export function calculateNetToGrossEfficiency(netUsableArea: number, grossFloorArea: number): number {
  return Number((safeDiv(netUsableArea, grossFloorArea, 0) * 100).toFixed(2));
}

// 3. Preliminary Development Parameter Calculations
export interface DevelopmentParamsInput {
  plotArea: number;
  permissibleFsi: number;
  proposedFsiCountedArea: number;
  maxGroundCoveragePct: number;
  proposedFootprintArea: number;
  plotWidth: number;
  plotDepth: number;
  frontSetback: number;
  rearSetback: number;
  leftSetback: number;
  rightSetback: number;
}

export interface DevelopmentParamsResult {
  permissibleFsiArea: number;
  proposedFsi: number;
  fsiExceeded: boolean;
  maxGroundCoverageArea: number;
  proposedGroundCoveragePct: number;
  coverageExceeded: boolean;
  envelopeWidth: number;
  envelopeDepth: number;
  envelopeArea: number;
  warnings: string[];
}

export function calculateDevelopmentParameters(input: DevelopmentParamsInput): DevelopmentParamsResult {
  const plotArea = Math.max(0, input.plotArea);
  const permissibleFsiArea = Number((plotArea * Math.max(0, input.permissibleFsi)).toFixed(2));
  const proposedFsi = Number(safeDiv(Math.max(0, input.proposedFsiCountedArea), plotArea, 0).toFixed(2));
  const maxGroundCoverageArea = Number(
    (plotArea * (Math.max(0, input.maxGroundCoveragePct) / 100)).toFixed(2),
  );
  const proposedGroundCoveragePct = Number(
    (safeDiv(Math.max(0, input.proposedFootprintArea), plotArea, 0) * 100).toFixed(2),
  );

  const envelopeWidth = Number(
    Math.max(0, input.plotWidth - Math.max(0, input.leftSetback) - Math.max(0, input.rightSetback)).toFixed(2),
  );
  const envelopeDepth = Number(
    Math.max(0, input.plotDepth - Math.max(0, input.frontSetback) - Math.max(0, input.rearSetback)).toFixed(2),
  );
  const envelopeArea = Number((envelopeWidth * envelopeDepth).toFixed(2));

  const warnings: string[] = [];
  const fsiExceeded = input.permissibleFsi > 0 && proposedFsi > input.permissibleFsi;
  const coverageExceeded =
    input.maxGroundCoveragePct > 0 && proposedGroundCoveragePct > input.maxGroundCoveragePct;

  if (fsiExceeded) {
    warnings.push(`Proposed FSI (${proposedFsi}) exceeds recorded permissible FSI (${input.permissibleFsi}).`);
  }
  if (coverageExceeded) {
    warnings.push(
      `Proposed ground coverage (${proposedGroundCoveragePct}%) exceeds recorded limit (${input.maxGroundCoveragePct}%).`,
    );
  }
  if (input.plotWidth > 0 && envelopeWidth === 0) {
    warnings.push('Left + right setbacks consume the entire plot width.');
  }
  if (input.plotDepth > 0 && envelopeDepth === 0) {
    warnings.push('Front + rear setbacks consume the entire plot depth.');
  }

  return {
    permissibleFsiArea,
    proposedFsi,
    fsiExceeded,
    maxGroundCoverageArea,
    proposedGroundCoveragePct,
    coverageExceeded,
    envelopeWidth,
    envelopeDepth,
    envelopeArea,
    warnings,
  };
}

// 4. Professional Fee Estimation & Margins
export function calculateMarkupPct(billingRate: number, costRate: number): number {
  return Number((safeDiv(billingRate - costRate, costRate, 0) * 100).toFixed(2));
}

export function calculateGrossMarginPct(billingRate: number, costRate: number): number {
  return Number((safeDiv(billingRate - costRate, billingRate, 0) * 100).toFixed(2));
}

export function calculateBillingRateFromTargetMargin(costRate: number, targetMarginPct: number): number {
  if (costRate < 0 || targetMarginPct < 0 || targetMarginPct >= 100) return costRate;
  return Number((costRate / (1 - targetMarginPct / 100)).toFixed(2));
}

export interface FeeEstimateInput {
  method: 'Fixed' | 'Percentage' | 'Area-based' | 'Time-based' | 'Hybrid';
  fixedFee?: number;
  constructionBudget?: number;
  feePercentage?: number;
  minFee?: number;
  maxFee?: number;
  designArea?: number;
  areaRate?: number;
  hours?: number;
  hourlyBillingRate?: number;
  consultantCost?: number;
  siteVisitsCount?: number;
  siteVisitFee?: number;
  internalHourlyCost?: number;
  overheadPct?: number;
  discount?: number;
  taxRate?: number;
}

export function calculateProfessionalFeeEstimate(input: FeeEstimateInput) {
  let baseFee = 0;
  if (input.method === 'Fixed') {
    baseFee = Math.max(0, input.fixedFee ?? 0);
  } else if (input.method === 'Percentage') {
    const raw = (Math.max(0, input.constructionBudget ?? 0) * Math.max(0, input.feePercentage ?? 0)) / 100;
    const withMin = input.minFee ? Math.max(raw, input.minFee) : raw;
    baseFee = input.maxFee ? Math.min(withMin, input.maxFee) : withMin;
  } else if (input.method === 'Area-based') {
    baseFee = Math.max(0, input.designArea ?? 0) * Math.max(0, input.areaRate ?? 0);
  } else if (input.method === 'Time-based') {
    baseFee = Math.max(0, input.hours ?? 0) * Math.max(0, input.hourlyBillingRate ?? 0);
  } else {
    // Hybrid
    baseFee =
      Math.max(0, input.fixedFee ?? 0) +
      Math.max(0, input.consultantCost ?? 0) +
      Math.max(0, input.siteVisitsCount ?? 0) * Math.max(0, input.siteVisitFee ?? 0);
  }

  const discount = Math.max(0, Math.min(input.discount ?? 0, baseFee));
  const netFee = Math.round(baseFee - discount);
  const internalDesignCost = Math.round(
    Math.max(0, input.hours ?? 0) * Math.max(0, input.internalHourlyCost ?? 0),
  );
  const consultantCost = Math.round(Math.max(0, input.consultantCost ?? 0));
  const overhead = Math.round(((internalDesignCost + consultantCost) * Math.max(0, input.overheadPct ?? 0)) / 100);
  const totalEstimatedCost = internalDesignCost + consultantCost + overhead;
  const grossProfit = netFee - totalEstimatedCost;
  const grossMarginPct = Number((safeDiv(grossProfit, netFee, 0) * 100).toFixed(2));
  const taxRate = Math.max(0, input.taxRate ?? 18);
  const taxAmount = Math.round((netFee * taxRate) / 100);
  const finalFeeWithTax = netFee + taxAmount;

  return {
    baseFee: Math.round(baseFee),
    discount: Math.round(discount),
    netFee,
    internalDesignCost,
    consultantCost,
    overhead,
    totalEstimatedCost,
    grossProfit,
    grossMarginPct,
    taxRate,
    taxAmount,
    finalFeeWithTax,
  };
}

// 5. Weighted Design Stage Progress
export function calculateWeightedProgress(items: { progress: number; weight: number }[]): number {
  const totalWeight = items.reduce((acc, it) => acc + Math.max(0, it.weight), 0);
  if (totalWeight === 0) return 0;
  const weighted = items.reduce(
    (acc, it) => acc + Math.min(100, Math.max(0, it.progress)) * Math.max(0, it.weight),
    0,
  );
  return Number((weighted / totalWeight).toFixed(1));
}

// 6. Resource Capacity & Utilization
export function calculateEmployeeCapacity(
  weeklyHours: number,
  leaveHours: number,
  allocatedHours: number,
) {
  const availableCapacity = Math.max(0, weeklyHours - Math.max(0, leaveHours));
  const remainingCapacity = availableCapacity - Math.max(0, allocatedHours);
  const allocationPct = Number((safeDiv(allocatedHours, availableCapacity, 0) * 100).toFixed(1));
  return {
    availableCapacity,
    remainingCapacity,
    allocationPct,
    isOverAllocated: allocationPct > 100,
  };
}

// 7. Timesheet Calculations
export function calculateWorkedHours(startHours: number, endHours: number, breakHours = 0): number {
  if (endHours <= startHours) return 0;
  return Number(Math.max(0, endHours - startHours - Math.max(0, breakHours)).toFixed(2));
}

// 8. Project Profitability
export interface ProjectProfitabilityInput {
  contractedFee: number;
  approvedAdditionalServices: number;
  feeReductions?: number;
  recognizedLabourCost: number;
  recognizedConsultantCost: number;
  recognizedDirectExpenses: number;
  estimatedRemainingCost: number;
  approvedHours: number;
}

export function calculateProjectProfitability(input: ProjectProfitabilityInput) {
  const revisedContractedFee =
    Math.max(0, input.contractedFee) +
    Math.max(0, input.approvedAdditionalServices) -
    Math.max(0, input.feeReductions ?? 0);
  const recognizedDirectCost =
    Math.max(0, input.recognizedLabourCost) +
    Math.max(0, input.recognizedConsultantCost) +
    Math.max(0, input.recognizedDirectExpenses);
  const projectedFinalCost = recognizedDirectCost + Math.max(0, input.estimatedRemainingCost);
  const projectedGrossProfit = revisedContractedFee - projectedFinalCost;
  const projectedGrossMarginPct = Number(
    (safeDiv(projectedGrossProfit, revisedContractedFee, 0) * 100).toFixed(2),
  );
  const recognizedGrossProfit = revisedContractedFee - recognizedDirectCost;
  const effectiveHourlyRevenue = Math.round(
    safeDiv(revisedContractedFee, Math.max(0, input.approvedHours), 0),
  );

  return {
    revisedContractedFee,
    recognizedDirectCost,
    projectedFinalCost,
    projectedGrossProfit,
    projectedGrossMarginPct,
    recognizedGrossProfit,
    effectiveHourlyRevenue,
  };
}

// 9. Drawing Number Generator
export function formatDrawingNumber(parts: {
  projectCode: string;
  disciplineCode: string;
  buildingCode: string;
  floorCode: string;
  typeCode: string;
  sequence: number;
  separator?: string;
}): string {
  const sep = parts.separator ?? '-';
  const seq = String(Math.max(1, parts.sequence)).padStart(3, '0');
  return [
    parts.projectCode.toUpperCase(),
    parts.disciplineCode.toUpperCase(),
    parts.buildingCode.toUpperCase(),
    parts.floorCode.toUpperCase(),
    parts.typeCode.toUpperCase(),
    seq,
  ].join(sep);
}

// 10. Next Drawing Revision
export function getNextRevision(current: string): string {
  const m = current.match(/^([A-Za-z]+)(\d+)$/);
  if (!m) return 'R01';
  const prefix = m[1].toUpperCase();
  const num = parseInt(m[2], 10) + 1;
  return `${prefix}${String(num).padStart(2, '0')}`;
}

// 11. BOQ Line Amount
export function calculateBOQLineAmount(quantity: number, rate: number): number {
  if (quantity < 0 || rate < 0) return 0;
  return Number((quantity * rate).toFixed(2));
}

// 12. Weighted Opportunity Value
export function calculateWeightedOpportunity(estimatedFee: number, probabilityPct: number): number {
  return Math.round((Math.max(0, estimatedFee) * Math.min(100, Math.max(0, probabilityPct))) / 100);
}
