import { describe, expect, it } from 'vitest';
import { calcLineTotalsPaise, formatINR, rupeesToPaise } from '@/utils/money';
import { formatReferenceNumber } from '@/utils/id';
import { calculateAge } from '@/utils/date';
import { isValidFDI, getToothMeta } from '@/config/dental';
import { hasPermission } from '@/config/roles';
import {
  calculateInvoiceTotals,
  calculatePayrollTotals,
  calculateTreatmentProgress,
  calculateWorkedHours,
  deriveInvoiceStatus,
  detectChairConflict,
  detectDentistConflict,
  isDentistOnApprovedLeave,
} from '@/domain/calculations';
import { validateBackupPayload } from '@/database/backup';
import type { Appointment, InvoiceLine, LeaveRequest, TreatmentPlanItem } from '@/types/models';

describe('Reference & Currency helpers', () => {
  it('formats patient and yearly references accurately', () => {
    expect(formatReferenceNumber('DEN-PAT', 1, false, 6)).toBe('DEN-PAT-000001');
    expect(formatReferenceNumber('APT', 42, true, 5, 2026)).toBe('APT-2026-00042');
  });

  it('computes integer-paise line totals without floating point drift', () => {
    const res = calcLineTotalsPaise(2, rupeesToPaise(1500), rupeesToPaise(200), 18);
    expect(res.lineAmountPaise).toBe(300000);
    expect(res.netAmountPaise).toBe(280000);
    expect(res.taxPaise).toBe(50400);
    expect(res.totalPaise).toBe(330400);
    expect(formatINR(330400)).toContain('3,304');
  });

  it('calculates age safely', () => {
    expect(calculateAge('2000-01-01')).toBeGreaterThanOrEqual(25);
  });
});

describe('FDI Dental Chart Validation', () => {
  it('validates adult and primary FDI identifiers correctly', () => {
    expect(isValidFDI(11)).toBe(true);
    expect(isValidFDI(48)).toBe(true);
    expect(isValidFDI(51)).toBe(true);
    expect(isValidFDI(85)).toBe(true);
    expect(isValidFDI(19)).toBe(false);
    expect(isValidFDI(56)).toBe(false);
    expect(getToothMeta(16)?.name).toContain('Upper Right First Molar');
    expect(getToothMeta(75)?.isPrimary).toBe(true);
  });
});

describe('Appointment Conflict & Leave Logic', () => {
  const existing: Appointment[] = [
    {
      id: 'a1',
      referenceNumber: 'APT-2026-00001',
      branchId: 'br-erode',
      patientId: 'p1',
      dentistId: 'd1',
      chairId: 'c1',
      category: 'Initial Consultation',
      date: '2026-12-21',
      startTime: '10:00',
      durationMinutes: 30,
      bookingSource: 'Reception',
      visitReason: 'Review',
      status: 'Scheduled',
      createdAt: '',
      updatedAt: '',
    },
  ];

  it('prevents overlapping dentist and chair bookings', () => {
    expect(detectDentistConflict(existing, 'd1', '2026-12-21', '10:15', 30)).not.toBeNull();
    expect(detectChairConflict(existing, 'c1', '2026-12-21', '10:00', 30)).not.toBeNull();
    expect(detectDentistConflict(existing, 'd1', '2026-12-21', '11:00', 30)).toBeNull();
  });

  it('ignores cancelled appointments for conflicts', () => {
    const cancelled = [{ ...existing[0], status: 'Cancelled' as const }];
    expect(detectDentistConflict(cancelled, 'd1', '2026-12-21', '10:00', 30)).toBeNull();
  });

  it('blocks dentist on approved leave', () => {
    const leaves: LeaveRequest[] = [
      {
        id: 'l1',
        referenceNumber: 'LV-1',
        employeeId: 'e1',
        dentistId: 'd1',
        branchId: 'br-erode',
        leaveType: 'Casual Leave',
        startDate: '2026-12-20',
        endDate: '2026-12-22',
        reason: 'Demo',
        status: 'Approved',
        createdAt: '',
        updatedAt: '',
      },
    ];
    expect(isDentistOnApprovedLeave(leaves, 'd1', '2026-12-21')).not.toBeNull();
    expect(isDentistOnApprovedLeave(leaves, 'd1', '2026-12-25')).toBeNull();
  });
});

describe('Treatment, Billing, Attendance & Payroll', () => {
  it('calculates treatment plan progress excluding cancelled items', () => {
    const items = [
      { status: 'Recorded Complete' },
      { status: 'In Progress' },
      { status: 'Cancelled' },
    ] as TreatmentPlanItem[];
    expect(calculateTreatmentProgress(items)).toBe(50);
  });

  it('calculates invoice totals and derives payment status', () => {
    const lines: InvoiceLine[] = [
      { id: '1', category: 'General', description: 'Consult', quantity: 1, unitPricePaise: 30000, discountPaise: 0, taxRatePercent: 0, netAmountPaise: 30000, taxPaise: 0, totalPaise: 30000 },
      { id: '2', category: 'Restorative', description: 'Filling', quantity: 1, unitPricePaise: 150000, discountPaise: 10000, taxRatePercent: 0, netAmountPaise: 140000, taxPaise: 0, totalPaise: 140000 },
    ];
    const totals = calculateInvoiceTotals(lines);
    expect(totals.totalPaise).toBe(170000);
    expect(deriveInvoiceStatus({ totalPaise: 170000, paidAmountPaise: 50000, creditAmountPaise: 0, dueDate: '2026-12-30', status: 'Issued' }, '2026-12-21').status).toBe('Partially Paid');
    expect(deriveInvoiceStatus({ totalPaise: 170000, paidAmountPaise: 170000, creditAmountPaise: 0, dueDate: '2026-12-30', status: 'Issued' }, '2026-12-21').status).toBe('Paid');
    expect(deriveInvoiceStatus({ totalPaise: 170000, paidAmountPaise: 0, creditAmountPaise: 0, dueDate: '2026-12-01', status: 'Issued' }, '2026-12-21').status).toBe('Overdue');
  });

  it('handles overnight shift hours and payroll totals', () => {
    expect(calculateWorkedHours('22:00', '06:00')).toBe(8);
    const pay = calculatePayrollTotals(6000000, 1000000, 500000, 30, 30);
    expect(pay.grossPayPaise).toBe(7000000);
    expect(pay.netPayPaise).toBe(6500000);
  });
});

describe('Permissions & Backup Validation', () => {
  it('enforces simulated role permissions', () => {
    expect(hasPermission('super_admin', 'settings', 'manage_settings')).toBe(true);
    expect(hasPermission('receptionist', 'payroll', 'approve')).toBe(false);
    expect(hasPermission('accountant', 'billing', 'create')).toBe(true);
  });

  it('rejects invalid backup files safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 99, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 1, tables: { patients: [{ id: 'p1' }] } }).valid).toBe(true);
  });
});
