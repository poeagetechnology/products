import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2 } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatINR } from '@/utils/format';
import type { PayrollRecord } from '@/types/entities';

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  const columns = useMemo<ColumnDef<PayrollRecord, any>[]>(
    () => [
      { accessorKey: 'payrollNo', header: 'Payroll No', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'staffId', header: 'Employee', cell: ({ getValue }) => staff.find((s) => s.id === getValue())?.name ?? getValue() },
      { accessorKey: 'monthLabel', header: 'Month' },
      { accessorKey: 'eligibleHours', header: 'Hours' },
      { accessorKey: 'baseEarningsPaise', header: 'Base', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'hourlyEarningsPaise', header: 'Hourly', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'deductionsPaise', header: 'Deductions', cell: ({ getValue }) => <span className="font-num text-[#DC2626]">{formatINR(getValue())}</span> },
      { accessorKey: 'netSalaryPaise', header: 'Net Salary', cell: ({ getValue }) => <span className="font-num font-bold text-emerald-600">{formatINR(getValue())}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        cell: ({ row }) =>
          row.original.status !== 'Paid' ? (
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                await db.payroll.update(row.original.id, { status: 'Paid', paidDate: BRAND.demoReferenceDate });
                toast.success('Payroll marked Paid (demo).');
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" /> Mark Paid
            </Button>
          ) : null,
      },
    ],
    [staff]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Faculty & Staff Payroll" description="Fixed monthly and hourly teaching remuneration with configurable incentives and deductions." />
      <DataTable data={payroll} columns={columns} exportTitle="Monthly Payroll" exportFilename="poeage-payroll" />
    </div>
  );
}
