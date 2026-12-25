import type {
  AttendanceRecord,
  MeasurementRecord,
  StockTransaction,
} from '../../types/models';
import { fromPaise, safeDivide, toPaise } from '../../utils/format';

/**
 * Work Activity Progress (%)
 */
export function calcActivityProgress(completedQty: number, plannedQty: number): number {
  if (plannedQty <= 0) return 0;
  return Math.min(100, Math.max(0, Number(((completedQty / plannedQty) * 100).toFixed(2))));
}

/**
 * Calculate hours worked supporting overnight shifts.
 */
export function calcWorkedHours(
  checkIn: string,
  checkOut: string,
  breakMinutes = 60,
): number {
  if (!checkIn || !checkOut) return 0;
  const [inH, inM] = checkIn.split(':').map(Number);
  const [outH, outM] = checkOut.split(':').map(Number);
  if ([inH, inM, outH, outM].some((v) => !Number.isFinite(v))) return 0;
  let startMin = inH * 60 + inM;
  let endMin = outH * 60 + outM;
  if (endMin <= startMin) {
    // Overnight shift crosses midnight
    endMin += 24 * 60;
  }
  const netMinutes = Math.max(0, endMin - startMin - Math.max(0, breakMinutes));
  return Number((netMinutes / 60).toFixed(2));
}

export function splitRegularAndOvertimeHours(
  workedHours: number,
  regularLimit = 8,
): { regularHours: number; overtimeHours: number } {
  const safeWorked = Math.max(0, workedHours);
  const regularHours = Math.min(safeWorked, regularLimit);
  const overtimeHours = Math.max(0, Number((safeWorked - regularLimit).toFixed(2)));
  return { regularHours: Number(regularHours.toFixed(2)), overtimeHours };
}

/**
 * Daily wage calculation using integer paise arithmetic.
 */
export function calcDailyWage(params: {
  dailyRate: number;
  payableDayFraction: number;
  overtimeHours: number;
  overtimeRate: number;
  allowances?: number;
  deductions?: number;
  advanceRecovery?: number;
}): {
  regularEarnings: number;
  overtimeEarnings: number;
  grossEarnings: number;
  netWages: number;
} {
  const regularPaise = Math.round(toPaise(params.dailyRate) * Math.max(0, params.payableDayFraction));
  const otPaise = Math.round(toPaise(params.overtimeRate) * Math.max(0, params.overtimeHours));
  const allowPaise = toPaise(params.allowances ?? 0);
  const grossPaise = regularPaise + otPaise + allowPaise;
  const dedPaise = toPaise(params.deductions ?? 0) + toPaise(params.advanceRecovery ?? 0);
  const netPaise = Math.max(0, grossPaise - dedPaise);

  return {
    regularEarnings: fromPaise(regularPaise),
    overtimeEarnings: fromPaise(otPaise),
    grossEarnings: fromPaise(grossPaise),
    netWages: fromPaise(netPaise),
  };
}

/**
 * Piece-rate earnings calculation.
 */
export function calcPieceRateEarnings(certifiedQty: number, ratePerUnit: number): number {
  return fromPaise(Math.round(Math.max(0, certifiedQty) * toPaise(ratePerUnit)));
}

/**
 * Muster roll summary for a set of attendance records (derived from approved records).
 */
export function calcMusterRollSummary(records: AttendanceRecord[]): {
  presentDays: number;
  halfDays: number;
  absentDays: number;
  leaveDays: number;
  holidayDays: number;
  weeklyOffDays: number;
  overtimeHours: number;
  payableDays: number;
} {
  let presentDays = 0;
  let halfDays = 0;
  let absentDays = 0;
  let leaveDays = 0;
  let holidayDays = 0;
  let weeklyOffDays = 0;
  let overtimeHours = 0;
  let payableDays = 0;

  for (const r of records) {
    if (r.approvalStatus === 'rejected') continue;
    if (r.status === 'present') presentDays++;
    else if (r.status === 'half_day') halfDays++;
    else if (r.status === 'absent') absentDays++;
    else if (r.status === 'leave') leaveDays++;
    else if (r.status === 'holiday') holidayDays++;
    else if (r.status === 'weekly_off') weeklyOffDays++;
    overtimeHours += r.overtimeHours || 0;
    payableDays += r.payableDayFraction || 0;
  }

  return {
    presentDays,
    halfDays,
    absentDays,
    leaveDays,
    holidayDays,
    weeklyOffDays,
    overtimeHours: Number(overtimeHours.toFixed(2)),
    payableDays: Number(payableDays.toFixed(2)),
  };
}

/**
 * Labour productivity metrics (safe against zero denominators).
 */
export function calcProductivity(params: {
  completedQty: number;
  totalLabourHours: number;
  workerDays: number;
  labourCost: number;
  plannedProductivity?: number;
}): {
  outputPerHour: number;
  outputPerWorkerDay: number;
  costPerUnit: number | null;
  variance: number | null;
  achievementPct: number | null;
} {
  const outputPerHour = Number(safeDivide(params.completedQty, params.totalLabourHours).toFixed(3));
  const outputPerWorkerDay = Number(safeDivide(params.completedQty, params.workerDays).toFixed(3));
  const costPerUnit = params.completedQty > 0 ? Number((params.labourCost / params.completedQty).toFixed(2)) : null;
  const variance =
    params.plannedProductivity !== undefined
      ? Number((outputPerHour - params.plannedProductivity).toFixed(3))
      : null;
  const achievementPct =
    params.plannedProductivity && params.plannedProductivity > 0
      ? Number(((outputPerHour / params.plannedProductivity) * 100).toFixed(1))
      : null;

  return { outputPerHour, outputPerWorkerDay, costPerUnit, variance, achievementPct };
}

/**
 * Stock balance and weighted-average valuation computed from posted StockTransactions.
 */
export interface SiteMaterialStock {
  siteId: string;
  materialId: string;
  openingQty: number;
  receivedQty: number;
  issuedQty: number;
  returnedQty: number;
  transferInQty: number;
  transferOutQty: number;
  wastageQty: number;
  adjustmentQty: number;
  closingQty: number;
  avgUnitCost: number;
  stockValue: number;
}

export function computeInventoryBalances(
  transactions: StockTransaction[],
): Map<string, SiteMaterialStock> {
  const map = new Map<string, SiteMaterialStock>();
  const inflowValue = new Map<string, number>();
  const inflowQty = new Map<string, number>();

  for (const tx of transactions) {
    if (tx.status !== 'posted') continue;
    const key = `${tx.siteId}::${tx.materialId}`;
    let row = map.get(key);
    if (!row) {
      row = {
        siteId: tx.siteId,
        materialId: tx.materialId,
        openingQty: 0,
        receivedQty: 0,
        issuedQty: 0,
        returnedQty: 0,
        transferInQty: 0,
        transferOutQty: 0,
        wastageQty: 0,
        adjustmentQty: 0,
        closingQty: 0,
        avgUnitCost: tx.unitCost,
        stockValue: 0,
      };
      map.set(key, row);
      inflowValue.set(key, 0);
      inflowQty.set(key, 0);
    }

    if (tx.txType === 'opening') {
      row.openingQty += tx.qtyDelta;
      inflowQty.set(key, (inflowQty.get(key) ?? 0) + Math.max(0, tx.qtyDelta));
      inflowValue.set(key, (inflowValue.get(key) ?? 0) + Math.max(0, tx.qtyDelta) * tx.unitCost);
    } else if (tx.txType === 'receipt') {
      row.receivedQty += tx.qtyDelta;
      inflowQty.set(key, (inflowQty.get(key) ?? 0) + Math.max(0, tx.qtyDelta));
      inflowValue.set(key, (inflowValue.get(key) ?? 0) + Math.max(0, tx.qtyDelta) * tx.unitCost);
    } else if (tx.txType === 'issue') {
      row.issuedQty += Math.abs(tx.qtyDelta);
    } else if (tx.txType === 'return') {
      row.returnedQty += Math.max(0, tx.qtyDelta);
    } else if (tx.txType === 'transfer_in') {
      row.transferInQty += Math.max(0, tx.qtyDelta);
      inflowQty.set(key, (inflowQty.get(key) ?? 0) + Math.max(0, tx.qtyDelta));
      inflowValue.set(key, (inflowValue.get(key) ?? 0) + Math.max(0, tx.qtyDelta) * tx.unitCost);
    } else if (tx.txType === 'transfer_out') {
      row.transferOutQty += Math.abs(tx.qtyDelta);
    } else if (tx.txType === 'wastage') {
      row.wastageQty += Math.abs(tx.qtyDelta);
    } else if (tx.txType === 'adjustment') {
      row.adjustmentQty += tx.qtyDelta;
    }

    row.closingQty = Number((row.closingQty + tx.qtyDelta).toFixed(3));
  }

  for (const [key, row] of map.entries()) {
    const tQty = inflowQty.get(key) ?? 0;
    const tVal = inflowValue.get(key) ?? 0;
    row.avgUnitCost = tQty > 0 ? Number((tVal / tQty).toFixed(2)) : row.avgUnitCost;
    row.stockValue = fromPaise(Math.round(Math.max(0, row.closingQty) * toPaise(row.avgUnitCost)));
  }

  return map;
}

/**
 * Measurement Book gross and net quantity calculations.
 */
export function calcMeasurementQuantities(
  method: MeasurementRecord['method'],
  count: number,
  length: number,
  breadth: number,
  height: number,
  deductions = 0,
): { grossQty: number; netQty: number } {
  let gross = 0;
  if (method === 'count') gross = count;
  else if (method === 'linear') gross = count * length;
  else if (method === 'area') gross = count * length * breadth;
  else if (method === 'volume') gross = count * length * breadth * height;
  else gross = length;

  const grossQty = Number(Math.max(0, gross).toFixed(3));
  const netQty = Number(Math.max(0, grossQty - Math.max(0, deductions)).toFixed(3));
  return { grossQty, netQty };
}

/**
 * Purchase Order total calculation.
 */
export function calcPurchaseOrderTotal(params: {
  qty: number;
  unitRate: number;
  discountPct?: number;
  taxPct?: number;
  freight?: number;
}): {
  lineAmount: number;
  discountAmount: number;
  taxAmount: number;
  totalAmount: number;
} {
  const linePaise = Math.round(Math.max(0, params.qty) * toPaise(params.unitRate));
  const discPaise = Math.round(linePaise * (Math.max(0, params.discountPct ?? 0) / 100));
  const taxablePaise = linePaise - discPaise;
  const taxPaise = Math.round(taxablePaise * (Math.max(0, params.taxPct ?? 0) / 100));
  const freightPaise = toPaise(Math.max(0, params.freight ?? 0));
  return {
    lineAmount: fromPaise(linePaise),
    discountAmount: fromPaise(discPaise),
    taxAmount: fromPaise(taxPaise),
    totalAmount: fromPaise(taxablePaise + taxPaise + freightPaise),
  };
}

/**
 * Contractor Bill net payable calculation.
 */
export function calcContractorBill(params: {
  certifiedQty: number;
  rate: number;
  retentionPct?: number;
  advanceRecovery?: number;
  taxPct?: number;
  deductions?: number;
}): {
  grossAmount: number;
  retentionAmount: number;
  taxAmount: number;
  netPayable: number;
} {
  const grossPaise = Math.round(Math.max(0, params.certifiedQty) * toPaise(params.rate));
  const retentionPaise = Math.round(grossPaise * (Math.max(0, params.retentionPct ?? 0) / 100));
  const taxPaise = Math.round(grossPaise * (Math.max(0, params.taxPct ?? 0) / 100));
  const advPaise = toPaise(Math.max(0, params.advanceRecovery ?? 0));
  const dedPaise = toPaise(Math.max(0, params.deductions ?? 0));
  const netPaise = Math.max(0, grossPaise + taxPaise - retentionPaise - advPaise - dedPaise);
  return {
    grossAmount: fromPaise(grossPaise),
    retentionAmount: fromPaise(retentionPaise),
    taxAmount: fromPaise(taxPaise),
    netPayable: fromPaise(netPaise),
  };
}

/**
 * Material reconciliation check: Issued = Consumed + Returned + Wastage + Remaining
 */
export function checkMaterialReconciliation(params: {
  issuedQty: number;
  consumedQty: number;
  returnedQty: number;
  wastageQty: number;
  remainingQty: number;
}): { accounted: number; variance: number; isReconciled: boolean } {
  const accounted = Number(
    (params.consumedQty + params.returnedQty + params.wastageQty + params.remainingQty).toFixed(3),
  );
  const variance = Number((accounted - params.issuedQty).toFixed(3));
  return { accounted, variance, isReconciled: Math.abs(variance) < 0.001 };
}

/**
 * Equipment utilization percentage.
 */
export function calcEquipmentUtilization(operatingHours: number, availableHours: number): number {
  return Number(Math.min(100, safeDivide(operatingHours * 100, availableHours)).toFixed(1));
}
