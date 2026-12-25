import { calculateFineWeightMg } from './weights';

export interface WorkshopReconciliationInput {
  fineness: number;
  issuedNetWeightMg: number;
  actualFinishedWeightMg: number;
  unusedMetalReturnedMg: number;
  scrapRecoveredMg: number;
  recordedLossMg: number;
  toleranceMg: number;
}

export interface WorkshopReconciliationResult {
  issuedFineMg: number;
  finishedFineMg: number;
  returnedFineMg: number;
  scrapFineMg: number;
  lossFineMg: number;
  accountedFineMg: number;
  unexplainedVarianceFineMg: number;
  isWithinTolerance: boolean;
}

/**
 * Reconciles fine metal on a consistent purity basis.
 * Scrap and unused returned metal are accounted separately (no double counting).
 */
export function reconcileWorkshopMetal(
  input: WorkshopReconciliationInput
): WorkshopReconciliationResult {
  const issuedFineMg = calculateFineWeightMg(Math.max(0, input.issuedNetWeightMg), input.fineness);
  const finishedFineMg = calculateFineWeightMg(
    Math.max(0, input.actualFinishedWeightMg),
    input.fineness
  );
  const returnedFineMg = calculateFineWeightMg(
    Math.max(0, input.unusedMetalReturnedMg),
    input.fineness
  );
  const scrapFineMg = calculateFineWeightMg(Math.max(0, input.scrapRecoveredMg), input.fineness);
  const lossFineMg = calculateFineWeightMg(Math.max(0, input.recordedLossMg), input.fineness);

  const accountedFineMg = finishedFineMg + returnedFineMg + scrapFineMg + lossFineMg;
  const unexplainedVarianceFineMg = issuedFineMg - accountedFineMg;
  const isWithinTolerance = Math.abs(unexplainedVarianceFineMg) <= input.toleranceMg;

  return {
    issuedFineMg,
    finishedFineMg,
    returnedFineMg,
    scrapFineMg,
    lossFineMg,
    accountedFineMg,
    unexplainedVarianceFineMg,
    isWithinTolerance,
  };
}
