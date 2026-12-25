import { describe, expect, it } from 'vitest';
import {
  calculateActualUnitCost,
  calculateBatchYield,
  calculateCartTotals,
  calculateCashReconciliation,
  calculateDepositBalance,
  calculateExpiryStatus,
  calculatePayroll,
  calculateProfitMetrics,
  calculateRecipeCosting,
  calculateScalingFactor,
  calculateShortage,
  calculateStockVariance,
  calculateSuggestedProduction,
  calculateWastageCost,
  convertUnit,
  formatReferenceNumber,
  validatePaymentAllocation,
  validateRefundAmount,
} from '@/domain/calculations/bakeryMath';
import { validateBackupPayload } from '@/database/backup/backupService';

describe('Poeage Bakery ERP — Domain Calculations', () => {
  it('formats reference numbers with and without year', () => {
    expect(formatReferenceNumber('PRD', null, 7)).toBe('PRD-00007');
    expect(formatReferenceNumber('PRO', 2026, 42)).toBe('PRO-2026-00042');
    expect(formatReferenceNumber('CUS', null, 12, 6)).toBe('CUS-000012');
  });

  it('converts compatible weight and volume units and rejects incompatible mixes', () => {
    expect(convertUnit(2.5, 'kg', 'g')).toBe(2500);
    expect(convertUnit(500, 'g', 'kg')).toBe(0.5);
    expect(convertUnit(1.5, 'l', 'ml')).toBe(1500);
    expect(() => convertUnit(1, 'kg', 'l')).toThrow();
  });

  it('calculates recipe costing with loss allowance', () => {
    const res = calculateRecipeCosting({
      materialCost: 800,
      packagingCost: 120,
      laborAllowance: 200,
      overheadAllowance: 80,
      expectedOutput: 20,
      expectedLossPercent: 0,
    });
    expect(res.estimatedBatchCost).toBe(1200);
    expect(res.estimatedUnitCost).toBe(60);
  });

  it('handles zero output gracefully in costing', () => {
    const res = calculateRecipeCosting({
      materialCost: 500,
      packagingCost: 0,
      laborAllowance: 0,
      overheadAllowance: 0,
      expectedOutput: 0,
    });
    expect(res.estimatedUnitCost).toBe(0);
  });

  it('scales production and computes shortages', () => {
    expect(calculateScalingFactor(12, 36)).toBe(3);
    expect(calculateShortage(45, 30)).toBe(15);
    expect(calculateShortage(20, 50)).toBe(0);
    expect(
      calculateSuggestedProduction({
        confirmedDemand: 40,
        safetyStock: 10,
        availableStock: 15,
        incomingProduction: 5,
      })
    ).toBe(30);
  });

  it('calculates batch yield and actual unit cost', () => {
    const y = calculateBatchYield(50, 48, 45);
    expect(y.rejectedQty).toBe(3);
    expect(y.yieldPercent).toBe(90);
    expect(calculateActualUnitCost(4500, 45)).toBe(100);
  });

  it('distinguishes gross margin and markup', () => {
    const m = calculateProfitMetrics(100, 60);
    expect(m.grossProfit).toBe(40);
    expect(m.grossMarginPercent).toBe(40);
    expect(m.markupPercent).toBeCloseTo(66.67, 2);
  });

  it('computes POS cart totals with tax, bill discount, and rounding', () => {
    const t = calculateCartTotals(
      [
        { quantity: 2, unitPrice: 95, discountAmount: 0, taxRate: 5 },
        { quantity: 1, unitPrice: 60, discountAmount: 0, taxRate: 0 },
      ],
      10
    );
    expect(t.subtotal).toBe(250);
    expect(t.totalDiscount).toBe(10);
    expect(t.finalTotal).toBe(Math.round(t.rawTotal));
  });

  it('reconciles cash counter shifts accurately', () => {
    const r = calculateCashReconciliation({
      openingBalance: 5000,
      cashSales: 8200,
      cashRefunds: 200,
      cashExpenses: 500,
      countedClosingCash: 12450,
    });
    expect(r.expectedClosingCash).toBe(12500);
    expect(r.variance).toBe(-50);
  });

  it('calculates payroll, wastage, variance, deposits, and validations', () => {
    expect(calculatePayroll({ basicSalary: 30000, allowances: 5000, deductions: 1200 })).toEqual({
      grossPay: 35000,
      netPay: 33800,
    });
    expect(calculateWastageCost(4, 95)).toBe(380);
    expect(calculateStockVariance(48, 50)).toBe(-2);
    expect(calculateDepositBalance(2500, 1000)).toBe(1500);
    expect(validateRefundAmount(500, 800)).toBe(true);
    expect(validateRefundAmount(900, 800)).toBe(false);
    expect(validatePaymentAllocation(500, 500)).toBe(true);
    expect(validatePaymentAllocation(600, 500)).toBe(false);
  });

  it('computes expiry status alerts accurately', () => {
    const ref = new Date('2026-12-22T00:00:00.000Z');
    expect(calculateExpiryStatus('2026-12-20T00:00:00.000Z', 3, ref)).toBe('Recorded Expired');
    expect(calculateExpiryStatus('2026-12-24T00:00:00.000Z', 3, ref)).toBe('Approaching Recorded Expiry');
    expect(calculateExpiryStatus('2026-12-30T00:00:00.000Z', 3, ref)).toBe('Available');
  });

  it('rejects invalid backup JSON safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app: 'OTHER' }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'POEAGE_BAKERY_ERP', schemaVersion: 99, tables: {} }).valid).toBe(false);
    expect(
      validateBackupPayload({
        app: 'POEAGE_BAKERY_ERP',
        schemaVersion: 1,
        tables: { branches: [{ id: 'b1' }] },
      }).valid
    ).toBe(true);
  });
});
