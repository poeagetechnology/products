import { describe, it, expect } from 'vitest';
import {
  calculateLineTotals,
  calculateInvoiceOutstanding,
  deriveInvoiceStatus,
  calculateNextReviewDate,
  calculateAMCRemainingVisits,
  assessAMCCoverage,
  calculateWeightedAvgCost,
  hasAppointmentConflict,
  validateStockAvailability,
} from '@/domain/calculations';
import { sanitizeExportCell, formatINR, toPaise } from '@/utils/format';
import { validateBackupPayload } from '@/database/backup';
import type { AMCContract, Appointment } from '@/types/entities';
import { addDays } from 'date-fns';

describe('Poeage AquaCare Domain Calculations', () => {
  it('formats INR from integer paise accurately', () => {
    expect(formatINR(1249900)).toContain('12,499');
    expect(toPaise(899.5)).toBe(89950);
  });

  it('calculates invoice line totals with AMC covered exclusion and tax', () => {
    const res = calculateLineTotals(
      [
        { id: '1', description: 'Filter', quantity: 2, unitPricePaise: 35000, discountPaise: 0, taxPercent: 18, covered: false },
        { id: '2', description: 'Covered Labour', quantity: 1, unitPricePaise: 45000, discountPaise: 0, taxPercent: 18, covered: true },
      ],
      0,
      true
    );
    expect(res.subtotalPaise).toBe(115000);
    expect(res.coveredDiscountPaise).toBe(45000);
    expect(res.taxPaise).toBe(12600);
    expect(res.totalPaise).toBe(82600);
  });

  it('derives invoice status and outstanding balances correctly', () => {
    expect(calculateInvoiceOutstanding({ totalPaise: 100000, paidPaise: 40000, creditPaise: 0, status: 'Partially Paid' })).toBe(60000);
    expect(deriveInvoiceStatus(100000, 100000, 0, '2026-01-01')).toBe('Paid');
    expect(deriveInvoiceStatus(100000, 50000, 0, '2030-01-01')).toBe('Partially Paid');
    expect(deriveInvoiceStatus(100000, 0, 0, '2020-01-01')).toBe('Overdue');
    expect(deriveInvoiceStatus(100000, 0, 0, '2030-01-01')).toBe('Unpaid');
  });

  it('calculates next configurable filter review date', () => {
    expect(calculateNextReviewDate('2026-01-01', 180)).toBe('2026-06-30');
  });

  it('calculates AMC remaining visits and coverage assessment respecting exclusions', () => {
    const today = new Date().toISOString().slice(0, 10);
    const future = addDays(new Date(), 90).toISOString().slice(0, 10);
    const contract: AMCContract = {
      id: 'amc-1',
      contractNumber: 'POEAGE-AMC-0001',
      customerId: 'cus-1',
      locationIds: ['loc-1'],
      purifierIds: ['pur-1'],
      branchId: 'br-1',
      planName: 'Aqua Standard Care',
      planCategory: 'Filter-Inclusive AMC',
      startDate: today,
      expiryDate: future,
      contractAmountPaise: 249900,
      billingFrequency: 'Annual',
      includedVisits: 3,
      completedVisits: 1,
      maintenanceFrequency: 'Quarterly',
      labourCovered: true,
      componentAllowances: [{ category: 'Sediment Filter', allowedQty: 2, usedQty: 1 }],
      excludedItems: ['RO Membrane'],
      renewalReminderDays: 30,
      paymentStatus: 'Paid',
      status: 'Active',
      createdAt: today,
      updatedAt: today,
    };
    expect(calculateAMCRemainingVisits(contract)).toBe(2);
    const assessment = assessAMCCoverage(contract, 'pur-1', ['Sediment Filter', 'RO Membrane', 'UV Lamp']);
    expect(assessment.contractValid).toBe(true);
    expect(assessment.labourCovered).toBe(true);
    expect(assessment.coveredComponents).toContain('Sediment Filter');
    expect(assessment.excludedComponents).toContain('RO Membrane');
    expect(assessment.chargeableComponents).toContain('UV Lamp');
  });

  it('calculates weighted average inventory cost and availability', () => {
    expect(calculateWeightedAvgCost(10, 10000, 10, 20000)).toBe(15000);
    expect(validateStockAvailability(10, 4, 6)).toBe(true);
    expect(validateStockAvailability(10, 4, 7)).toBe(false);
    expect(validateStockAvailability(10, 4, 0)).toBe(false);
  });

  it('detects overlapping technician appointments', () => {
    const existing: Appointment[] = [
      {
        id: 'a1', title: 'Visit 1', category: 'Service Visit', customerId: 'c1', locationId: 'l1',
        technicianId: 't1', branchId: 'b1', date: '2026-05-01', startTime: '10:00', endTime: '11:30',
        priority: 'Normal', status: 'Scheduled', createdAt: '', updatedAt: '',
      },
    ];
    expect(hasAppointmentConflict(existing, 't1', '2026-05-01', '11:00', '12:00')).toBeTruthy();
    expect(hasAppointmentConflict(existing, 't1', '2026-05-01', '11:30', '13:00')).toBeUndefined();
    expect(hasAppointmentConflict(existing, 't2', '2026-05-01', '10:30', '11:30')).toBeUndefined();
  });

  it('escapes formula injection prefixes in exported spreadsheet cells', () => {
    expect(sanitizeExportCell('=CMD()')).toBe("'=CMD()");
    expect(sanitizeExportCell('+123')).toBe("'+123");
    expect(sanitizeExportCell('Normal')).toBe('Normal');
  });

  it('validates JSON backup payloads and rejects invalid ones', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app: 'WrongApp', schemaVersion: 1, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage AquaCare', schemaVersion: 99, tables: {} }).valid).toBe(false);
    const ok = validateBackupPayload({ app: 'Poeage AquaCare', schemaVersion: 1, tables: { customers: [{ id: '1' }] } });
    expect(ok.valid).toBe(true);
    expect(ok.recordCount).toBe(1);
  });
});
