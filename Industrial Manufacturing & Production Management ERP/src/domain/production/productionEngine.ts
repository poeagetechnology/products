import type { BreakdownRecord, RoutingOperation, ShopFloorJobCard, WorkCentre } from '@/types/entities';

export interface WorkCentreCapacitySummary {
  workCentreId: string;
  workCentreCode: string;
  workCentreName: string;
  availableHours: number;
  allocatedHours: number;
  maintenanceDeductionHours: number;
  effectiveAvailableHours: number;
  remainingHours: number;
  utilizationPercent: number;
  isOverloaded: boolean;
}

/**
 * Compute work centre capacity utilization for a period (in days).
 * Explicitly handles zero available capacity without division-by-zero.
 */
export function computeWorkCentreCapacity(
  workCentres: WorkCentre[],
  jobCards: ShopFloorJobCard[],
  breakdowns: BreakdownRecord[],
  periodDays = 7
): WorkCentreCapacitySummary[] {
  return workCentres.map((wc) => {
    const availableHours = Math.max(0, wc.plannedCapacityHoursPerDay * Math.max(1, periodDays));
    const allocatedHours = Math.round(
      jobCards
        .filter((jc) => jc.workCentreId === wc.id && !['Cancelled', 'Completed'].includes(jc.status))
        .reduce((sum, jc) => sum + Math.max(0, jc.plannedHours), 0) * 100
    ) / 100;

    const maintenanceDeductionHours = Math.round(
      breakdowns
        .filter((b) => b.workCentreId === wc.id && !['Closed', 'Recorded Restored'].includes(b.status))
        .reduce((sum, b) => sum + Math.max(0, b.downtimeHours), 0) * 100
    ) / 100;

    const effectiveAvailableHours = Math.max(0, availableHours - maintenanceDeductionHours);
    const remainingHours = Math.round((effectiveAvailableHours - allocatedHours) * 100) / 100;
    const utilizationPercent =
      effectiveAvailableHours > 0
        ? Math.round((allocatedHours / effectiveAvailableHours) * 1000) / 10
        : allocatedHours > 0
        ? 100
        : 0;

    return {
      workCentreId: wc.id,
      workCentreCode: wc.code,
      workCentreName: wc.name,
      availableHours,
      allocatedHours,
      maintenanceDeductionHours,
      effectiveAvailableHours,
      remainingHours,
      utilizationPercent,
      isOverloaded: effectiveAvailableHours > 0 ? allocatedHours > effectiveAvailableHours : allocatedHours > 0,
    };
  });
}

/**
 * Detect overlapping machine scheduling conflicts.
 */
export function detectScheduleConflict(
  candidate: { machineId?: string; plannedStart: string; plannedFinish: string; excludeId?: string },
  existingJobCards: ShopFloorJobCard[]
): ShopFloorJobCard | null {
  if (!candidate.machineId) return null;
  const cStart = new Date(candidate.plannedStart).getTime();
  const cEnd = new Date(candidate.plannedFinish).getTime();
  if (!Number.isFinite(cStart) || !Number.isFinite(cEnd) || cEnd <= cStart) return null;

  for (const jc of existingJobCards) {
    if (candidate.excludeId && jc.id === candidate.excludeId) continue;
    if (jc.machineId !== candidate.machineId) continue;
    if (jc.status === 'Cancelled' || jc.status === 'Completed') continue;
    const jStart = new Date(jc.plannedStart).getTime();
    const jEnd = new Date(jc.plannedFinish).getTime();
    if (cStart < jEnd && cEnd > jStart) {
      return jc;
    }
  }
  return null;
}

/**
 * Validate routing operation dependencies to prevent circular dependencies.
 */
export function detectRoutingCycle(operations: Pick<RoutingOperation, 'sequence' | 'dependsOnSeq'>[]): boolean {
  const map = new Map<number, number | undefined>();
  for (const op of operations) {
    map.set(op.sequence, op.dependsOnSeq);
  }
  for (const op of operations) {
    const seen = new Set<number>();
    let curr: number | undefined = op.sequence;
    while (curr !== undefined) {
      if (seen.has(curr)) return true;
      seen.add(curr);
      curr = map.get(curr);
    }
  }
  return false;
}

/**
 * Quality metrics — handles zero denominators safely.
 */
export function calculateFirstPassYield(acceptedWithoutRework: number, totalFirstPass: number): number {
  if (totalFirstPass <= 0) return 0;
  return Math.round((Math.max(0, acceptedWithoutRework) / totalFirstPass) * 1000) / 10;
}

export function calculateRate(numerator: number, denominator: number): number {
  if (denominator <= 0) return 0;
  return Math.round((Math.max(0, numerator) / denominator) * 1000) / 10;
}

/**
 * Illustrative record-based OEE calculation (NOT live machine telemetry).
 */
export function calculateIllustrativeOEE(params: {
  plannedHours: number;
  downtimeHours: number;
  totalProcessedQty: number;
  acceptedQty: number;
  standardOutputPerHour: number;
}): { availability: number; performance: number; quality: number; oee: number } {
  const { plannedHours, downtimeHours, totalProcessedQty, acceptedQty, standardOutputPerHour } = params;
  const operatingHours = Math.max(0, plannedHours - downtimeHours);
  const availability = plannedHours > 0 ? Math.min(1, operatingHours / plannedHours) : 0;
  const targetForOperating = operatingHours * standardOutputPerHour;
  const performance = targetForOperating > 0 ? Math.min(1, totalProcessedQty / targetForOperating) : 0;
  const quality = totalProcessedQty > 0 ? Math.min(1, acceptedQty / totalProcessedQty) : 0;
  const oee = availability * performance * quality;
  return {
    availability: Math.round(availability * 1000) / 10,
    performance: Math.round(performance * 1000) / 10,
    quality: Math.round(quality * 1000) / 10,
    oee: Math.round(oee * 1000) / 10,
  };
}
