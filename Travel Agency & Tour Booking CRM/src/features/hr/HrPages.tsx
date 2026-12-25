import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { calculatePayroll } from '@/domain/calculations/tourMath';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { AttendanceRecord, CustomerFeedback, Employee, LeaveRequest, PayrollRecord } from '@/types/models';
import { toast } from 'sonner';

export const EmployeesPage: React.FC = () => {
  const rows = useLiveQuery(() => db.employees.toArray(), []) || [];
  const cols: ColumnDef<Employee>[] = [
    { accessorKey: 'referenceNumber', header: 'Emp ID', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name (Fictional)', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'department', header: 'Department' },
    { accessorKey: 'role', header: 'Demo Role' },
    { accessorKey: 'basicSalary', header: 'Basic Salary', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Employee Directory" subtitle="Fictional staff across Erode, Salem, and Coimbatore branches." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search employees..." />
    </div>
  );
};

export const AttendancePage: React.FC = () => {
  const rows = useLiveQuery(() => db.attendance.toArray(), []) || [];
  const cols: ColumnDef<AttendanceRecord>[] = [
    { accessorKey: 'employeeName', header: 'Employee', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'shift', header: 'Shift' },
    { accessorKey: 'checkIn', header: 'Check-in', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue() || '—')}</span> },
    { accessorKey: 'checkOut', header: 'Check-out', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue() || '—')}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance Register" subtitle="Daily demonstration attendance logs with duplicate prevention." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search attendance..." />
    </div>
  );
};

export const LeavePage: React.FC = () => {
  const rows = useLiveQuery(() => db.leaveRequests.toArray(), []) || [];
  const cols: ColumnDef<LeaveRequest>[] = [
    { accessorKey: 'employeeName', header: 'Employee', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'leaveType', header: 'Type' },
    { accessorKey: 'startDate', header: 'From', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'endDate', header: 'To', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'reason', header: 'Reason' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'act',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'Pending' ? (
          <Button size="sm" variant="outline" onClick={async () => { await db.leaveRequests.update(row.original.id, { status: 'Approved' }); toast.success('Leave approved.'); }}>
            Approve
          </Button>
        ) : <span className="text-xs text-subtle-foreground">—</span>,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Leave Management" subtitle="Review fictional staff leave requests." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search leave requests..." />
    </div>
  );
};

export const PayrollPage: React.FC = () => {
  const rows = useLiveQuery(() => db.payroll.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const [open, setOpen] = useState(false);
  const [empId, setEmpId] = useState('emp-1');
  const [ded, setDed] = useState(1800);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const emp = employees.find((x) => x.id === empId);
    if (!emp) return;
    const period = toISODate().slice(0, 7);
    const exists = rows.some((r) => r.employeeId === emp.id && r.period === period);
    if (exists) return toast.error(`Payroll already exists for ${emp.name} (${period}).`);
    const calc = calculatePayroll({ basicSalary: emp.basicSalary, allowances: emp.allowances, approvedCommissions: 0, deductions: ded });
    const ref = await nextReference('payroll');
    const now = new Date().toISOString();
    await db.payroll.add({
      id: uid('pay'),
      referenceNumber: ref,
      branchId: emp.branchId,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      period,
      basicSalary: emp.basicSalary,
      allowances: emp.allowances,
      approvedCommissions: 0,
      deductions: ded,
      grossPay: calc.grossPay,
      netPay: calc.netPay,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Payroll ${ref} generated.`);
    setOpen(false);
  };

  const cols: ColumnDef<PayrollRecord>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Employee' },
    { accessorKey: 'period', header: 'Period' },
    { accessorKey: 'basicSalary', header: 'Basic', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'allowances', header: 'Allowances', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'approvedCommissions', header: 'Commissions', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'netPay', header: 'Net Pay', cell: ({ getValue }) => <span className="tabular-nums font-bold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Payroll (Demonstration)" subtitle="Non-statutory demonstration payroll calculation with duplicate period prevention." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Generate Payroll</Button>} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search payroll..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Generate Monthly Demo Payroll" size="sm">
        <form onSubmit={handleGenerate} className="space-y-3">
          <div><Label>Employee</Label><Select value={empId} onChange={(e) => setEmpId(e.target.value)}>{employees.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}</Select></div>
          <div><Label>Demo Deductions (INR)</Label><Input type="number" min={0} value={ded} onChange={(e) => setDed(Number(e.target.value))} /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Generate</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const FeedbackPage: React.FC = () => {
  const rows = useLiveQuery(() => db.feedback.toArray(), []) || [];
  const cols: ColumnDef<CustomerFeedback>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'rating', header: 'Rating', cell: ({ getValue }) => <span className="font-bold text-warning tabular-nums">{'★'.repeat(Number(getValue()))} ({String(getValue())}/5)</span> },
    { accessorKey: 'feedbackText', header: 'Comments', cell: ({ getValue }) => <div className="max-w-[260px] truncate">{String(getValue())}</div> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Feedback & Repeat Opportunities" subtitle="Fictional post-tour feedback records — not genuine customer testimonials." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search feedback..." />
    </div>
  );
};
