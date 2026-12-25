import { describe, expect, it } from 'vitest';
import { calculateInvoiceLine, calculateInvoiceTotals, toPaise } from '@/utils/money';
import { deriveInvoiceStatus } from '@/domain/services/billingService';
import { calculateBedOccupancyStats, calculateLengthOfStayDays } from '@/domain/services/admissionService';
import { calculatePayrollAmounts, calculateWorkedMinutes } from '@/domain/services/hrService';
import { isBatchExpired } from '@/domain/services/pharmacyInventoryService';
import { validateBackupJson } from '@/database/backup/backupService';
import { DEFAULT_PERMISSION_MATRIX, hasModulePermission } from '@/config/permissions';
import type { Bed } from '@/types/models';

describe('Domain Calculations & Validators', () => {
  it('computes invoice lines and totals in integer paise with rounding', () => {
    const line = calculateInvoiceLine({
      quantity: 2,
      unitPricePaise: toPaise(450),
      discountPaise: toPaise(100),
      taxRatePercent: 5,
    });
    expect(line.lineSubtotalPaise).toBe(90000);
    expect(line.taxableAmountPaise).toBe(80000);
    expect(line.taxAmountPaise).toBe(4000);
    expect(line.lineTotalPaise).toBe(84000);

    const totals = calculateInvoiceTotals(
      [{ quantity: 1, unitPricePaise: 10055, discountPaise: 0, taxRatePercent: 0 }],
      'nearest_rupee'
    );
    expect(totals.netAmountPaise).toBe(10100);
    expect(totals.roundOffPaise).toBe(45);
  });

  it('derives invoice status accurately from paid & credit amounts', () => {
    expect(
      deriveInvoiceStatus({
        status: 'Issued',
        netAmountPaise: 10000,
        paidAmountPaise: 0,
        creditAmountPaise: 0,
        dueDate: '2099-01-01',
      })
    ).toBe('Issued');

    expect(
      deriveInvoiceStatus({
        status: 'Issued',
        netAmountPaise: 10000,
        paidAmountPaise: 4000,
        creditAmountPaise: 0,
        dueDate: '2099-01-01',
      })
    ).toBe('Partially Paid');

    expect(
      deriveInvoiceStatus({
        status: 'Partially Paid',
        netAmountPaise: 10000,
        paidAmountPaise: 10000,
        creditAmountPaise: 0,
        dueDate: '2099-01-01',
      })
    ).toBe('Paid');
  });

  it('calculates bed occupancy percentage and length of stay policies', () => {
    const beds: Bed[] = [
      { id: '1', bedNumber: 'B1', wardId: 'w1', roomId: 'r1', dailyChargePaise: 1000, status: 'Occupied', createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', revision: 1 },
      { id: '2', bedNumber: 'B2', wardId: 'w1', roomId: 'r1', dailyChargePaise: 1000, status: 'Available', createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', revision: 1 },
      { id: '3', bedNumber: 'B3', wardId: 'w1', roomId: 'r1', dailyChargePaise: 1000, status: 'Cleaning', createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', revision: 1 },
      { id: '4', bedNumber: 'B4', wardId: 'w1', roomId: 'r1', dailyChargePaise: 1000, status: 'Inactive', createdAt: '', updatedAt: '', createdBy: '', updatedBy: '', revision: 1 },
    ];
    const stats = calculateBedOccupancyStats(beds);
    expect(stats.totalActive).toBe(3);
    expect(stats.occupied).toBe(1);
    expect(stats.occupancyPercent).toBe(33.3);

    expect(calculateLengthOfStayDays('2026-12-01T10:00:00', '2026-12-03T11:00:00', 'calendar_day')).toBe(3);
    expect(calculateLengthOfStayDays('2026-12-01T10:00:00', '2026-12-02T09:00:00', '24_hour_block')).toBe(1);
  });

  it('handles overnight shift attendance and payroll pro-rata calculation', () => {
    expect(calculateWorkedMinutes('21:30', '07:30', true)).toBe(600);
    expect(calculateWorkedMinutes('09:00', '17:30', false)).toBe(510);

    const pay = calculatePayrollAmounts({
      basicSalaryPaise: toPaise(26000),
      allowancesPaise: toPaise(5200),
      defaultDeductionsPaise: toPaise(1300),
      workingDaysPerMonth: 26,
      payableDays: 13,
      attendanceBased: true,
    });
    expect(pay.basicSalaryPaise).toBe(toPaise(13000));
    expect(pay.grossPayPaise).toBe(toPaise(15600));
    expect(pay.netPayPaise).toBe(toPaise(14300));
  });

  it('detects expired batches and invalid backup payloads', () => {
    expect(isBatchExpired('2026-12-01', '2026-12-21')).toBe(true);
    expect(isBatchExpired('2027-01-01', '2026-12-21')).toBe(false);

    const bad = validateBackupJson('{"appName":"WrongApp"}');
    expect(bad.valid).toBe(false);
    expect(bad.errors.length).toBeGreaterThan(0);
  });

  it('enforces simulated module permissions', () => {
    expect(hasModulePermission(DEFAULT_PERMISSION_MATRIX, 'super_admin', 'settings', 'manage_settings')).toBe(true);
    expect(hasModulePermission(DEFAULT_PERMISSION_MATRIX, 'receptionist', 'payroll', 'approve')).toBe(false);
    expect(hasModulePermission(DEFAULT_PERMISSION_MATRIX, 'pharmacist', 'pharmacy', 'approve')).toBe(true);
  });
});
