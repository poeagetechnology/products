import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { downloadPayslipPDF } from '@/services/pdf';
import { formatINR } from '@/utils/format';
import type { Employee, PayrollRecord, Trainer } from '@/types/models';

export function TrainersPage() {
  const [tab, setTab] = useState<'trainers' | 'staff'>('trainers');
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const tCols: ColumnDef<Trainer>[] = [
    { key: 'trainerId', header: 'ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.trainerId}</span> },
    { key: 'name', header: 'Trainer Name' },
    { key: 'specialization', header: 'Specialization' },
    { key: 'experienceYears', header: 'Exp', render: (r) => `${r.experienceYears} yrs` },
    { key: 'employmentType', header: 'Type' },
    { key: 'salaryType', header: 'Pay Mode' },
    { key: 'baseSalaryPaise', header: 'Base / Rate', render: (r) => <span className="font-mono-num">{r.salaryType === 'Hourly' ? `${formatINR(r.hourlyRatePaise)}/hr` : formatINR(r.baseSalaryPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const eCols: ColumnDef<Employee>[] = [
    { key: 'employeeId', header: 'ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.employeeId}</span> },
    { key: 'name', header: 'Employee' },
    { key: 'role', header: 'Role' },
    { key: 'department', header: 'Department' },
    { key: 'phone', header: 'Phone' },
    { key: 'baseSalaryPaise', header: 'Salary', render: (r) => <span className="font-mono-num">{formatINR(r.baseSalaryPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Trainers & Staff Directory" subtitle="Manage teaching faculty, technical instructors, and non-teaching operations staff." />
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab('trainers')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'trainers' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>Trainers ({trainers.length})</button>
        <button onClick={() => setTab('staff')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'staff' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>Non-Teaching Staff ({employees.length})</button>
      </div>
      {tab === 'trainers' ? <DataTable data={trainers} columns={tCols} exportFilename="poeage-trainers" /> : <DataTable data={employees} columns={eCols} exportFilename="poeage-staff" />}
    </div>
  );
}

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray(), []) ?? [];
  const cols: ColumnDef<PayrollRecord>[] = [
    { key: 'employeeName', header: 'Employee' },
    { key: 'employeeType', header: 'Type' },
    { key: 'month', header: 'Month', render: (r) => <span className="font-mono-num">{r.month}</span> },
    { key: 'baseSalaryPaise', header: 'Base', render: (r) => <span className="font-mono-num">{formatINR(r.baseSalaryPaise)}</span> },
    { key: 'hourlyEarningsPaise', header: 'Hourly', render: (r) => <span className="font-mono-num">{formatINR(r.hourlyEarningsPaise)}</span> },
    { key: 'netSalaryPaise', header: 'Net Salary', render: (r) => <span className="font-mono-num font-bold text-emerald-600">{formatINR(r.netSalaryPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Payslip',
      render: (r) => (
        <button onClick={(e) => { e.stopPropagation(); downloadPayslipPDF(r); }} className="rounded border px-2 py-1 text-[11px] font-medium hover:border-blue-400">
          PDF
        </button>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Payroll & Payslips" subtitle="Demo payroll calculation with downloadable PDF payslips (no statutory payroll compliance claimed)." />
      <DataTable data={payroll} columns={cols} exportFilename="poeage-payroll" />
    </div>
  );
}
