import { describe, expect, it } from 'vitest';
import {
  calculateAMCEntitlement,
  calculateAvailablePartQty,
  calculateDocumentTotals,
  calculateInvoiceOutstandingPaise,
  calculateLineTotalPaise,
  calculateWeightedAverageCostPaise,
  canAssignJobToBay,
  deriveInvoiceStatus,
  findDemoConflicts,
  isUnitReservable,
  timeWindowsOverlap,
  validateOperatingHourReading,
} from '@/domain/calculations';
import { escapeCSVField, escapeSpreadsheetCell } from '@/utils/export';
import { validateBackupPayload } from '@/database/backup';
import { formatReferenceCode } from '@/database/numbering';

describe('Poeage AgroMach Core Domain Logic', () => {
  it('formats unique sequential reference numbers consistently', () => {
    expect(formatReferenceCode('POEAGE-ALD', 1)).toBe('POEAGE-ALD-0001');
    expect(formatReferenceCode('POEAGE-MCH', 42)).toBe('POEAGE-MCH-0042');
    expect(formatReferenceCode('POEAGE-INV', 1234)).toBe('POEAGE-INV-1234');
  });

  it('calculates quotation line & document totals in integer paise', () => {
    const line = calculateLineTotalPaise(1, 59500000, 1000000, 12);
    expect(line.taxablePaise).toBe(58500000);
    expect(line.taxPaise).toBe(7020000);
    expect(line.totalPaise).toBe(65520000);

    const totals = calculateDocumentTotals(
      [{ id: '1', description: 'Tractor', quantity: 1, unitPricePaise: 59500000, discountPaise: 1000000, taxPercent: 12, totalPaise: line.totalPaise }],
      500000,
      0,
      2000000,
    );
    expect(totals.totalPaise).toBe(64020000);
  });

  it('calculates available spare part stock and never returns negative', () => {
    expect(
      calculateAvailablePartQty({ onHandQty: 20, reservedQty: 4, workshopIssuedQty: 3, mechanicHeldQty: 2 }),
    ).toBe(11);
    expect(
      calculateAvailablePartQty({ onHandQty: 2, reservedQty: 5, workshopIssuedQty: 0, mechanicHeldQty: 0 }),
    ).toBe(0);
  });

  it('calculates weighted-average inventory cost accurately', () => {
    expect(calculateWeightedAverageCostPaise(10, 10000, 10, 12000)).toBe(11000);
    expect(calculateWeightedAverageCostPaise(0, 0, 5, 8500)).toBe(8500);
  });

  it('computes invoice outstanding balance and payment-derived statuses', () => {
    expect(calculateInvoiceOutstandingPaise({ totalPaise: 100000, paidPaise: 40000, creditNotePaise: 10000, status: 'Partially Paid' })).toBe(50000);
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 100000, creditNotePaise: 0, dueDate: '2026-01-01', status: 'Unpaid' })).toBe('Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 20000, creditNotePaise: 0, dueDate: '2026-01-01', status: 'Unpaid' })).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ totalPaise: 100000, paidPaise: 0, creditNotePaise: 0, dueDate: '2020-01-01', status: 'Unpaid' })).toBe('Overdue');
  });

  it('validates machinery reservation eligibility', () => {
    expect(isUnitReservable({ status: 'Available', reservationId: undefined })).toBe(true);
    expect(isUnitReservable({ status: 'Reserved', reservationId: 'res-1' })).toBe(false);
    expect(isUnitReservable({ status: 'Sold and Delivered', reservationId: undefined })).toBe(false);
  });

  it('detects demonstration equipment & operator schedule conflicts', () => {
    expect(timeWindowsOverlap('09:00', '11:00', '10:30', '12:00')).toBe(true);
    expect(timeWindowsOverlap('09:00', '11:00', '11:00', '13:00')).toBe(false);
    const existing = [
      {
        id: 'd1', demoCode: 'POEAGE-DEMO-0001', customerId: 'c1', productId: 'p1', machineryUnitId: 'm1',
        operatorId: 'op1', branchId: 'b1', demoDate: '2026-12-25', windowStart: '10:00', windowEnd: '12:00',
        location: 'Erode', status: 'Scheduled', createdAt: '', updatedAt: '',
      },
    ] as const;
    expect(findDemoConflicts({ date: '2026-12-25', windowStart: '11:00', windowEnd: '13:00', machineryUnitId: 'm1' }, [...existing]).length).toBe(1);
    expect(findDemoConflicts({ date: '2026-12-25', windowStart: '12:00', windowEnd: '14:00', machineryUnitId: 'm1' }, [...existing]).length).toBe(0);
  });

  it('enforces workshop bay capacity limits', () => {
    const bay = { id: 'bay-1', capacity: 1, status: 'Available' as const };
    const jobs = [{ id: 'j1', bayId: 'bay-1', status: 'In Progress' as const }];
    expect(canAssignJobToBay(bay, jobs).allowed).toBe(false);
    expect(canAssignJobToBay(bay, jobs, 'j1').allowed).toBe(true);
  });

  it('validates operating-hour progression and explicit corrections', () => {
    expect(validateOperatingHourReading(250, 300, false).valid).toBe(true);
    expect(validateOperatingHourReading(250, 200, false).valid).toBe(false);
    expect(validateOperatingHourReading(250, 200, true).valid).toBe(true);
  });

  it('calculates AMC remaining visits and parts allowance', () => {
    const ent = calculateAMCEntitlement({ includedVisits: 4, usedVisits: 1, partsAllowancePaise: 350000, usedPartsPaise: 100000 });
    expect(ent.remainingVisits).toBe(3);
    expect(ent.remainingPartsPaise).toBe(250000);
  });

  it('escapes CSV formula injection payloads', () => {
    expect(escapeSpreadsheetCell('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
    expect(escapeCSVField('+cmd|calc')).toBe("'+cmd|calc");
    expect(escapeCSVField('Hello, "World"')).toBe('"Hello, ""World"""');
  });

  it('validates JSON backup payloads before restoring', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ app: 'OTHER', schemaVersion: 1, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ app: 'Poeage AgroMach', schemaVersion: 1, exportedAt: '', tables: { branches: [{ id: '1' }] } }).recordCount).toBe(1);
  });
});
