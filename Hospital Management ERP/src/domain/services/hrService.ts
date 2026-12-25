import { differenceInCalendarDays, parseISO } from 'date-fns';
import { db, type PoeageHospitalDatabase } from '@/database/db';
import type { Attendance, AttendanceStatus, LeaveRequest, PayrollRecord } from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { logActivity } from './auditService';

export function calculateWorkedMinutes(
  checkInTime: string | undefined,
  checkOutTime: string | undefined,
  isOvernight = false
): number {
  if (!checkInTime || !checkOutTime) return 0;
  const [inH, inM] = checkInTime.split(':').map(Number);
  const [outH, outM] = checkOutTime.split(':').map(Number);
  if ([inH, inM, outH, outM].some((v) => Number.isNaN(v))) return 0;
  const inTotal = inH * 60 + inM;
  let outTotal = outH * 60 + outM;
  if (isOvernight || outTotal < inTotal) {
    outTotal += 24 * 60;
  }
  return Math.max(0, outTotal - inTotal);
}

export async function recordAttendance(
  input: {
    employeeId: string;
    attendanceDate: string;
    shiftId: string;
    checkInTime?: string;
    checkOutTime?: string;
    status: AttendanceStatus;
    notes?: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Attendance> {
  const existing = await database.attendance
    .where('employeeId')
    .equals(input.employeeId)
    .filter((a) => a.attendanceDate === input.attendanceDate)
    .first();

  if (existing) {
    throw new Error(`Attendance already recorded for this employee on ${input.attendanceDate}. Use correction instead.`);
  }

  const emp = await database.employees.get(input.employeeId);
  const shift = await database.shifts.get(input.shiftId);
  const workedMinutes =
    input.status === 'Present' || input.status === 'Half Day'
      ? calculateWorkedMinutes(input.checkInTime, input.checkOutTime, shift?.isOvernight ?? false)
      : 0;

  const now = new Date().toISOString();
  const record: Attendance = {
    id: crypto.randomUUID(),
    employeeId: input.employeeId,
    attendanceDate: input.attendanceDate,
    shiftId: input.shiftId,
    checkInTime: input.checkInTime,
    checkOutTime: input.checkOutTime,
    workedMinutes,
    notes: input.notes,
    branchId: emp?.branchId,
    status: input.status,
    createdAt: now,
    updatedAt: now,
    createdBy: actor.name,
    updatedBy: actor.name,
    archivedAt: null,
    revision: 1,
  };
  await database.attendance.add(record);
  return record;
}

export async function submitLeaveRequest(
  input: {
    employeeId: string;
    leaveType: LeaveRequest['leaveType'];
    startDate: string;
    endDate: string;
    isHalfDay: boolean;
    reason: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<LeaveRequest> {
  if (input.endDate < input.startDate) {
    throw new Error('Leave end date cannot be earlier than start date.');
  }

  const existing = await database.leaveRequests
    .where('employeeId')
    .equals(input.employeeId)
    .filter((l) => l.status !== 'Rejected' && l.status !== 'Cancelled')
    .toArray();

  const overlaps = existing.some(
    (l) => input.startDate <= l.endDate && input.endDate >= l.startDate
  );
  if (overlaps) {
    throw new Error('Leave request overlaps an existing pending or approved leave.');
  }

  const emp = await database.employees.get(input.employeeId);
  const linkedDoc = await database.doctors
    .filter((d) => d.employeeId === input.employeeId)
    .first();

  const daysCount = input.isHalfDay
    ? 0.5
    : Math.max(1, differenceInCalendarDays(parseISO(input.endDate), parseISO(input.startDate)) + 1);

  const now = new Date().toISOString();
  const req: LeaveRequest = {
    id: crypto.randomUUID(),
    employeeId: input.employeeId,
    doctorId: linkedDoc?.id,
    leaveType: input.leaveType,
    startDate: input.startDate,
    endDate: input.endDate,
    isHalfDay: input.isHalfDay,
    daysCount,
    reason: input.reason,
    branchId: emp?.branchId,
    status: 'Pending',
    createdAt: now,
    updatedAt: now,
    createdBy: actor.name,
    updatedBy: actor.name,
    archivedAt: null,
    revision: 1,
  };
  await database.leaveRequests.add(req);
  return req;
}

export async function decideLeaveRequest(
  leaveId: string,
  decision: 'Approved' | 'Rejected',
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<LeaveRequest> {
  const req = await database.leaveRequests.get(leaveId);
  if (!req) throw new Error('Leave request not found.');
  const now = new Date().toISOString();
  const updated: LeaveRequest = {
    ...req,
    status: decision,
    reviewerName: actor.name,
    reviewedAt: now,
    updatedAt: now,
    updatedBy: actor.name,
    revision: req.revision + 1,
  };
  await database.leaveRequests.put(updated);
  await logActivity(
    {
      module: 'Leave',
      action: `Leave ${decision}`,
      recordId: req.id,
      recordReference: req.employeeId,
      demoUser: actor.name,
      role: actor.role,
      branchId: req.branchId,
      summary: `${decision} leave request (${req.startDate} to ${req.endDate}).`,
      route: '/leave',
    },
    database
  );
  return updated;
}

export function calculatePayrollAmounts(input: {
  basicSalaryPaise: number;
  allowancesPaise: number;
  defaultDeductionsPaise: number;
  manualAdjustmentPaise?: number;
  workingDaysPerMonth: number;
  payableDays: number;
  attendanceBased: boolean;
}) {
  const ratio = input.attendanceBased && input.workingDaysPerMonth > 0
    ? Math.max(0, Math.min(1, input.payableDays / input.workingDaysPerMonth))
    : 1;
  const proratedBasic = Math.round(input.basicSalaryPaise * ratio);
  const proratedAllowance = Math.round(input.allowancesPaise * ratio);
  const adj = input.manualAdjustmentPaise ?? 0;
  const grossPayPaise = Math.max(0, proratedBasic + proratedAllowance + adj);
  const deductionsPaise = Math.min(grossPayPaise, Math.max(0, input.defaultDeductionsPaise));
  const netPayPaise = Math.max(0, grossPayPaise - deductionsPaise);
  return {
    basicSalaryPaise: proratedBasic,
    allowancesPaise: proratedAllowance,
    grossPayPaise,
    deductionsPaise,
    netPayPaise,
  };
}

export async function generateEmployeePayroll(
  input: {
    employeeId: string;
    payPeriod: string; // YYYY-MM
    unpaidLeaveDays?: number;
    manualAdjustmentPaise?: number;
    finalize?: boolean;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<PayrollRecord> {
  const existingFinalized = await database.payrollRecords
    .where('employeeId')
    .equals(input.employeeId)
    .filter(
      (p) =>
        p.payPeriod === input.payPeriod &&
        (p.status === 'Approved' || p.status === 'Marked Paid' || p.status === 'Generated')
    )
    .first();

  if (existingFinalized) {
    throw new Error(`Payroll for ${input.payPeriod} already exists (${existingFinalized.status}).`);
  }

  const emp = await database.employees.get(input.employeeId);
  if (!emp) throw new Error('Employee not found.');

  const settings = await database.appSettings.get('singleton');
  const workingDays = settings?.hr.workingDaysPerMonth ?? 26;
  const attendanceBased = settings?.hr.attendanceBasedPayroll ?? true;
  const unpaid = Math.max(0, input.unpaidLeaveDays ?? 0);
  const payableDays = Math.max(0, workingDays - unpaid);

  const calc = calculatePayrollAmounts({
    basicSalaryPaise: emp.basicSalaryPaise,
    allowancesPaise: emp.allowancesPaise,
    defaultDeductionsPaise: emp.defaultDeductionsPaise,
    manualAdjustmentPaise: input.manualAdjustmentPaise ?? 0,
    workingDaysPerMonth: workingDays,
    payableDays,
    attendanceBased,
  });

  const now = new Date().toISOString();
  const record: PayrollRecord = {
    id: crypto.randomUUID(),
    employeeId: emp.id,
    payPeriod: input.payPeriod,
    payableDays,
    unpaidLeaveDays: unpaid,
    basicSalaryPaise: calc.basicSalaryPaise,
    allowancesPaise: calc.allowancesPaise,
    manualAdjustmentPaise: input.manualAdjustmentPaise ?? 0,
    grossPayPaise: calc.grossPayPaise,
    deductionsPaise: calc.deductionsPaise,
    netPayPaise: calc.netPayPaise,
    branchId: emp.branchId,
    status: input.finalize ? 'Approved' : 'Generated',
    createdAt: now,
    updatedAt: now,
    createdBy: actor.name,
    updatedBy: actor.name,
    archivedAt: null,
    revision: 1,
  };
  await database.payrollRecords.add(record);
  await logActivity(
    {
      module: 'Payroll',
      action: 'Payroll Generated',
      recordId: record.id,
      recordReference: `${emp.referenceNumber}-${input.payPeriod}`,
      demoUser: actor.name,
      role: actor.role,
      branchId: emp.branchId,
      summary: `Generated demo payroll for ${emp.name} (${input.payPeriod}).`,
      route: '/payroll',
    },
    database
  );
  return record;
}
