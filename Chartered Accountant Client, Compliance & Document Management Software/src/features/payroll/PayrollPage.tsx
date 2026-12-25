import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, formatINR } from '@/utils/format';

export function PayrollPage() {
  const records = useLiveQuery(() => db.payrollAssignments.filter((p) => !p.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payroll Compliance"
        description="Track client PF, ESI, Professional Tax, and Salary TDS monthly schedules using synthetic demonstration data."
        badge="Configurable Rules"
      />
      <DataTable
        data={records}
        exportTitle="Payroll Compliance"
        exportFilename="poeage-ca-payroll"
        columns={[
          { accessorKey: 'referenceNo', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'payrollMonth', header: 'Month' },
          { accessorKey: 'employeeCount', header: 'Employees' },
          { accessorKey: 'grossPayroll', header: 'Gross', cell: ({ row }) => formatINR(row.original.grossPayroll) },
          { accessorKey: 'pfContribution', header: 'PF', cell: ({ row }) => formatINR(row.original.pfContribution) },
          { accessorKey: 'esiContribution', header: 'ESI', cell: ({ row }) => formatINR(row.original.esiContribution) },
          { accessorKey: 'salaryTds', header: 'TDS', cell: ({ row }) => formatINR(row.original.salaryTds) },
          { accessorKey: 'netPayroll', header: 'Net', cell: ({ row }) => <span className="font-medium tabular-nums">{formatINR(row.original.netPayroll)}</span> },
          { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => formatDate(row.original.dueDate) },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
