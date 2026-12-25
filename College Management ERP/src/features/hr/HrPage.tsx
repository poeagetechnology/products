import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Printer, CheckCircle2, XCircle, Building2, Wallet, Calendar } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { generatePayslipPDF } from '@/services/document.service'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatDate, formatINR, formatINRFromPaise } from '@/utils/format'
import type { Employee, LeaveRequest, PayrollRecord } from '@/types/erp'

export function HrPage({ mode = 'directory' }: { mode?: 'directory' | 'leaves' | 'payroll' }) {
  const employees = useLiveQuery(() => db.employees.toArray(), []) || []
  const leaves = useLiveQuery(() => db.leaveRequests.toArray(), []) || []
  const payrolls = useLiveQuery(() => db.payrollRecords.toArray(), []) || []

  if (mode === 'leaves') {
    const cols: ColumnDef<LeaveRequest, any>[] = [
      { accessorKey: 'applicantName', header: 'Applicant', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'applicantType', header: 'Type' },
      { accessorKey: 'leaveType', header: 'Leave Category' },
      { accessorKey: 'startDate', header: 'From', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'workingDays', header: 'Days', cell: (i) => `${i.getValue()}d` },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status === 'Pending' ? (
            <div className="flex gap-1">
              <button
                type="button"
                onClick={async () => {
                  await db.leaveRequests.update(row.original.id, { status: 'Approved' })
                  toast.success('Leave request approved.')
                }}
                className="rounded p-1 text-emerald-600 hover:bg-emerald-50 cursor-pointer"
                title="Approve"
              >
                <CheckCircle2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  await db.leaveRequests.update(row.original.id, { status: 'Rejected' })
                  toast.info('Leave request rejected.')
                }}
                className="rounded p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Reject"
              >
                <XCircle className="h-4 w-4" />
              </button>
            </div>
          ) : null,
      },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Leave Management" subtitle="Faculty, staff, and student leave requests with approval workflow" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Pending Requests" value={leaves.filter((l) => l.status === 'Pending').length} icon={Calendar} tone="amber" />
          <KpiCard title="Approved" value={leaves.filter((l) => l.status === 'Approved').length} icon={CheckCircle2} tone="emerald" />
          <KpiCard title="Total Records" value={leaves.length} icon={Building2} tone="navy" />
        </div>
        <DataTable data={leaves} columns={cols} searchPlaceholder="Search leave requests..." exportFilename="poeage-leaves" />
      </div>
    )
  }

  if (mode === 'payroll') {
    const cols: ColumnDef<PayrollRecord, any>[] = [
      { accessorKey: 'employeeId', header: 'ID', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'employeeName', header: 'Employee', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'month', header: 'Month', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'grossPaise', header: 'Gross', cell: (i) => <span className="font-numeric">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'totalDeductionPaise', header: 'Deductions', cell: (i) => <span className="font-numeric text-rose-600">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'netPaise', header: 'Net Payable', cell: (i) => <span className="font-numeric font-bold text-emerald-600">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
      {
        id: 'pdf',
        header: 'Payslip',
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => generatePayslipPDF(row.original)}
            className="inline-flex items-center gap-1 rounded bg-indigo-50 px-2 py-1 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
          >
            <Printer className="h-3 w-3" /> PDF
          </button>
        ),
      },
    ]
    const totalNet = payrolls.reduce((s, p) => s + p.netPaise, 0) / 100
    return (
      <div className="space-y-4">
        <PageHeader title="Payroll & Payslips" subtitle="Monthly configurable demo salary register with PDF payslip export" />
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <KpiCard title="Payroll Records" value={payrolls.length} icon={Building2} tone="navy" />
          <KpiCard title="Net Disbursal" value={formatINR(totalNet)} icon={Wallet} tone="emerald" />
          <KpiCard title="Paid Count" value={payrolls.filter((p) => p.status === 'Paid').length} icon={CheckCircle2} tone="indigo" />
        </div>
        <DataTable data={payrolls} columns={cols} searchPlaceholder="Search payroll..." exportFilename="poeage-payroll" />
      </div>
    )
  }

  const empCols: ColumnDef<Employee, any>[] = [
    { accessorKey: 'employeeId', header: 'ID', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
    { accessorKey: 'fullName', header: 'Employee Name', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'employmentType', header: 'Type' },
    { accessorKey: 'basicSalary', header: 'Basic Pay', cell: (i) => <span className="font-numeric">{formatINR(i.getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]
  return (
    <div className="space-y-4">
      <PageHeader title="HR & Employee Directory" subtitle="Non-teaching staff records, salary structures, and employment status" />
      <DataTable data={employees} columns={empCols} searchPlaceholder="Search employees..." exportFilename="poeage-employees" />
    </div>
  )
}
