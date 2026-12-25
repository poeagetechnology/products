import { describe, expect, it } from 'vitest';
import {
  calcActivityProgress,
  calcContractorBill,
  calcDailyWage,
  calcEquipmentUtilization,
  calcMeasurementQuantities,
  calcMusterRollSummary,
  calcPieceRateEarnings,
  calcProductivity,
  calcPurchaseOrderTotal,
  calcWorkedHours,
  checkMaterialReconciliation,
  computeInventoryBalances,
  splitRegularAndOvertimeHours,
} from '../services/business/calculations';
import type { AttendanceRecord, StockTransaction } from '../types/models';

describe('Poeage Civil Site Manager — Domain Calculations', () => {
  it('calculates work activity progress safely', () => {
    expect(calcActivityProgress(50, 100)).toBe(50);
    expect(calcActivityProgress(120, 100)).toBe(100);
    expect(calcActivityProgress(10, 0)).toBe(0);
  });

  it('calculates worked hours including overnight shifts', () => {
    expect(calcWorkedHours('08:30', '17:30', 60)).toBe(8);
    expect(calcWorkedHours('22:00', '06:00', 60)).toBe(7);
    expect(splitRegularAndOvertimeHours(10.5, 8)).toEqual({ regularHours: 8, overtimeHours: 2.5 });
  });

  it('calculates daily wages with integer paise precision', () => {
    const res = calcDailyWage({
      dailyRate: 950,
      payableDayFraction: 1,
      overtimeHours: 2,
      overtimeRate: 178,
      allowances: 50,
      advanceRecovery: 200,
    });
    expect(res.regularEarnings).toBe(950);
    expect(res.overtimeEarnings).toBe(356);
    expect(res.grossEarnings).toBe(1356);
    expect(res.netWages).toBe(1156);
  });

  it('calculates piece-rate earnings', () => {
    expect(calcPieceRateEarnings(12.5, 320)).toBe(4000);
  });

  it('aggregates muster roll summary from non-rejected records', () => {
    const base: AttendanceRecord = {
      id: '1', code: 'ATT-1', attendanceDate: '2026-12-01', siteId: 'site-1', workerId: 'lab-1',
      shift: 'Day', checkIn: '08:30', checkOut: '17:30', breakMinutes: 60,
      regularHours: 8, overtimeHours: 2, payableDayFraction: 1,
      status: 'present', approvalStatus: 'approved', entryMode: 'manual',
      createdAt: '', updatedAt: '', createdBy: '', updatedBy: '',
    };
    const res = calcMusterRollSummary([
      base,
      { ...base, id: '2', status: 'half_day', payableDayFraction: 0.5, overtimeHours: 0 },
      { ...base, id: '3', status: 'absent', payableDayFraction: 0, overtimeHours: 0 },
      { ...base, id: '4', status: 'present', approvalStatus: 'rejected', payableDayFraction: 1, overtimeHours: 4 },
    ]);
    expect(res.presentDays).toBe(1);
    expect(res.halfDays).toBe(1);
    expect(res.absentDays).toBe(1);
    expect(res.payableDays).toBe(1.5);
    expect(res.overtimeHours).toBe(2);
  });

  it('computes productivity safely with zero denominator handling', () => {
    const zero = calcProductivity({ completedQty: 0, totalLabourHours: 0, workerDays: 0, labourCost: 1000 });
    expect(zero.outputPerHour).toBe(0);
    expect(zero.costPerUnit).toBeNull();
    const ok = calcProductivity({ completedQty: 40, totalLabourHours: 20, workerDays: 5, labourCost: 4000, plannedProductivity: 1.5 });
    expect(ok.outputPerHour).toBe(2);
    expect(ok.outputPerWorkerDay).toBe(8);
    expect(ok.costPerUnit).toBe(100);
    expect(ok.variance).toBe(0.5);
  });

  it('computes weighted-average inventory balances from posted transactions', () => {
    const base: StockTransaction = {
      id: '1', code: 'STX-1', txDate: '2026-12-01', txType: 'opening', siteId: 'site-1', materialId: 'mat-1',
      qtyDelta: 100, unitCost: 380, totalValue: 38000, status: 'posted',
      createdAt: '', updatedAt: '', createdBy: '', updatedBy: '',
    };
    const map = computeInventoryBalances([
      base,
      { ...base, id: '2', txType: 'receipt', qtyDelta: 100, unitCost: 420, totalValue: 42000 },
      { ...base, id: '3', txType: 'issue', qtyDelta: -50, unitCost: 400, totalValue: 20000 },
      { ...base, id: '4', txType: 'issue', qtyDelta: -500, unitCost: 400, totalValue: 200000, status: 'reversed' },
    ]);
    const row = map.get('site-1::mat-1')!;
    expect(row.closingQty).toBe(150);
    expect(row.avgUnitCost).toBe(400);
    expect(row.stockValue).toBe(60000);
  });

  it('calculates measurement book gross and net quantities', () => {
    expect(calcMeasurementQuantities('volume', 2, 5, 3, 0.5, 1.5)).toEqual({ grossQty: 15, netQty: 13.5 });
    expect(calcMeasurementQuantities('area', 4, 3, 2, 1, 2)).toEqual({ grossQty: 24, netQty: 22 });
    expect(calcMeasurementQuantities('linear', 3, 10, 1, 1, 0)).toEqual({ grossQty: 30, netQty: 30 });
  });

  it('calculates purchase order totals accurately', () => {
    const po = calcPurchaseOrderTotal({ qty: 100, unitRate: 400, discountPct: 5, taxPct: 18, freight: 2000 });
    expect(po.lineAmount).toBe(40000);
    expect(po.discountAmount).toBe(2000);
    expect(po.taxAmount).toBe(6840);
    expect(po.totalAmount).toBe(46840);
  });

  it('calculates contractor RA bills with retention & advance recovery', () => {
    const bill = calcContractorBill({ certifiedQty: 100, rate: 1000, retentionPct: 5, taxPct: 12, advanceRecovery: 4000 });
    expect(bill.grossAmount).toBe(100000);
    expect(bill.retentionAmount).toBe(5000);
    expect(bill.taxAmount).toBe(12000);
    expect(bill.netPayable).toBe(103000);
  });

  it('checks material reconciliation invariant', () => {
    expect(checkMaterialReconciliation({ issuedQty: 100, consumedQty: 85, returnedQty: 5, wastageQty: 3, remainingQty: 7 }).isReconciled).toBe(true);
    expect(checkMaterialReconciliation({ issuedQty: 100, consumedQty: 90, returnedQty: 5, wastageQty: 3, remainingQty: 7 }).isReconciled).toBe(false);
  });

  it('calculates equipment utilization percentage safely', () => {
    expect(calcEquipmentUtilization(6, 8)).toBe(75);
    expect(calcEquipmentUtilization(10, 0)).toBe(0);
  });
});
