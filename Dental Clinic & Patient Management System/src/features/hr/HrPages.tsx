import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Printer, XCircle } from 'lucide-react';
import { db } from '@/database/db';
import { formatDateDisplay, nowISO } from '@/utils/date';
import { formatINR } from '@/utils/money';
import { logActivity } from '@/domain/services';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, PageHeader, StatCard, StatusBadge } from '@/components/ui/primitives';
import { generateDocumentPDF } from '@/utils/pdf';
import { toast } from 'sonner';

export const EmployeesPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [employees, branches] = await Promise.all([db.employees.toArray(), db.branches.toArray()]);
    const bm = new Map(branches.map((b) => [b.id, b.city]));
    return employees.map((e) => ({ ...e, branchCity: bm.get(e.branchId) || '—' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff & HR Directory" description="Fictional clinic employees, designations, shifts, and compensation profiles." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Emp ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'name', header: 'Employee Name' },
          { accessorKey: 'designation', header: 'Designation' },
          { accessorKey: 'branchCity', header: 'Branch' },
          { accessorKey: 'shift', header: 'Shift' },
          { accessorKey: 'basicSalaryPaise', header: 'Basic Salary', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.basicSalaryPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Employee Directory — Demo"
        exportFilename="poeage-dental-employees"
      />
    </div>
  );
};

export const AttendancePage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [records, employees] = await Promise.all([db.attendance.orderBy('date').reverse().toArray(), db.employees.toArray()]);
    const em = new Map(employees.map((e) => [e.id, e.name]));
    return records.map((r) => ({ ...r, employeeName: em.get(r.employeeId) || 'Unknown' }));
  }, []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Staff Attendance" description="Calculated working hours from recorded demonstration timestamps." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.date))}</span> },
          { accessorKey: 'employeeName', header: 'Employee' },
          { accessorKey: 'shift', header: 'Shift' },
          { accessorKey: 'checkIn', header: 'Check In' },
          { accessorKey: 'checkOut', header: 'Check Out' },
          { accessorKey: 'workedHours', header: 'Hours', cell: ({ row }) => <span className="tabular-nums text-xs">{String(row.original.workedHours)}h</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Attendance Register — Demo"
        exportFilename="poeage-dental-attendance"
      />
    </div>
  );
};

export const LeavePage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [leaves, employees] = await Promise.all([db.leaveRequests.toArray(), db.employees.toArray()]);
    const em = new Map(employees.map((e) => [e.id, e.name]));
    return leaves.map((l) => ({ ...l, employeeName: em.get(l.employeeId) || 'Unknown' }));
  }, []) ?? [];

  const updateLeave = async (id: string, status: 'Approved' | 'Rejected') => {
    await db.leaveRequests.update(id, { status, updatedAt: nowISO() });
    await logActivity('Leave', status, `${status} leave request`);
    toast.success(`Leave request ${status}. Approved dentist leave blocks conflicting appointments.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Leave Management" description="Approved dentist leave automatically blocks conflicting appointment scheduling." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Leave ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'employeeName', header: 'Employee' },
          { accessorKey: 'leaveType', header: 'Type' },
          { accessorKey: 'startDate', header: 'From', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.startDate))}</span> },
          { accessorKey: 'endDate', header: 'To', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.endDate))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          {
            id: 'act',
            header: 'Action',
            cell: ({ row }) =>
              row.original.status === 'Pending' ? (
                <div className="flex gap-1">
                  <Button size="xs" variant="ghost" onClick={() => updateLeave(String(row.original.id), 'Approved')} title="Approve"><CheckCircle2 className="h-3.5 w-3.5 text-success" /></Button>
                  <Button size="xs" variant="ghost" onClick={() => updateLeave(String(row.original.id), 'Rejected')} title="Reject"><XCircle className="h-3.5 w-3.5 text-danger" /></Button>
                </div>
              ) : null,
          },
        ]}
        exportTitle="Leave Requests — Demo"
        exportFilename="poeage-dental-leave"
      />
    </div>
  );
};

export const PayrollPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [payroll, employees] = await Promise.all([db.payrollRecords.toArray(), db.employees.toArray()]);
    const em = new Map(employees.map((e) => [e.id, e.name]));
    return payroll.map((p) => ({ ...p, employeeName: em.get(p.employeeId) || 'Unknown' }));
  }, []) ?? [];

  const handlePayslip = async (r: (typeof data)[number]) => {
    await generateDocumentPDF(
      {
        title: 'Demonstration Payslip',
        referenceNumber: r.referenceNumber,
        metaRows: [
          { label: 'Employee', value: r.employeeName },
          { label: 'Pay Period', value: r.payPeriod },
          { label: 'Payable Days', value: String(r.payableDays) },
          { label: 'Status', value: r.status },
        ],
        columns: [{ header: 'Component', dataKey: 'c' }, { header: 'Amount', dataKey: 'a' }],
        rows: [
          { c: 'Basic Salary', a: formatINR(r.basicSalaryPaise) },
          { c: 'Allowances', a: formatINR(r.allowancesPaise) },
          { c: 'Gross Pay', a: formatINR(r.grossPayPaise) },
          { c: 'Deductions (Demo)', a: `- ${formatINR(r.deductionsPaise)}` },
        ],
        footerSummary: [{ label: 'Net Pay:', value: formatINR(r.netPayPaise) }],
        watermark: 'DEMONSTRATION PAYSLIP — NOT STATUTORY PAYROLL',
      },
      `payslip-${r.referenceNumber}`
    );
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Payroll Management (Demo)" description="Demonstration salary calculations and printable payslips. Not statutory tax/payroll compliant." />
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'Payroll ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'employeeName', header: 'Employee' },
          { accessorKey: 'payPeriod', header: 'Period' },
          { accessorKey: 'grossPayPaise', header: 'Gross Pay', cell: ({ row }) => <span className="tabular-nums text-xs">{formatINR(Number(row.original.grossPayPaise))}</span> },
          { accessorKey: 'deductionsPaise', header: 'Deductions', cell: ({ row }) => <span className="tabular-nums text-xs text-danger">{formatINR(Number(row.original.deductionsPaise))}</span> },
          { accessorKey: 'netPayPaise', header: 'Net Pay', cell: ({ row }) => <span className="tabular-nums text-xs font-bold text-success">{formatINR(Number(row.original.netPayPaise))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
          { id: 'pdf', header: 'Payslip', cell: ({ row }) => <Button size="xs" variant="outline" onClick={() => handlePayslip(row.original as (typeof data)[number])}><Printer className="h-3 w-3" /> PDF</Button> },
        ]}
        exportTitle="Payroll Summary — Demo"
        exportFilename="poeage-dental-payroll"
      />
    </div>
  );
};

export const FeedbackPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [tickets, patients] = await Promise.all([db.feedbackTickets.toArray(), db.patients.toArray()]);
    const pm = new Map(patients.map((p) => [p.id, p.fullName]));
    return tickets.map((t) => ({ ...t, patientName: pm.get(t.patientId || '') || 'Anonymous (Demo)' }));
  }, []) ?? [];

  const avgRating = useMemo(() => {
    if (data.length === 0) return '0.0';
    return (data.reduce((s, d) => s + d.rating, 0) / data.length).toFixed(1);
  }, [data]);

  return (
    <div className="space-y-4">
      <PageHeader title="Patient Feedback & Help Desk" description="Fictional demonstration feedback and ratings — not verified testimonials." />
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Total Feedback" value={data.length} tone="primary" />
        <StatCard label="Avg Demo Rating" value={`${avgRating} / 5`} tone="success" />
        <StatCard label="Open Tickets" value={data.filter((d) => d.status === 'Open').length} tone="warning" />
        <StatCard label="Resolved" value={data.filter((d) => d.status === 'Resolved').length} tone="info" />
      </div>
      <DataTable
        data={data as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'referenceNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{String(row.original.referenceNumber)}</span> },
          { accessorKey: 'patientName', header: 'Patient' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'rating', header: 'Rating', cell: ({ row }) => <span className="tabular-nums text-xs font-bold">{'★'.repeat(Number(row.original.rating))}</span> },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.date))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={String(row.original.status)} /> },
        ]}
        exportTitle="Patient Feedback — Demo"
        exportFilename="poeage-dental-feedback"
      />
    </div>
  );
};
