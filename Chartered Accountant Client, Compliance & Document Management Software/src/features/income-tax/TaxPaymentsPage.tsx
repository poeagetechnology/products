import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { db } from '@/database/db';
import { formatDate, formatINR } from '@/utils/format';

export function TaxPaymentsPage({ title = 'Tax Payments & Advance Tax' }: { title?: string }) {
  const payments = useLiveQuery(() => db.taxPayments.filter((p) => !p.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Track estimated vs actual advance tax, self-assessment tax, and challan references. Never initiates real tax payments."
      />
      <DataTable
        data={payments}
        exportTitle={title}
        exportFilename="poeage-ca-tax-payments"
        columns={[
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'taxCategory', header: 'Category' },
          { accessorKey: 'instalment', header: 'Instalment' },
          { accessorKey: 'estimatedLiability', header: 'Estimated', cell: ({ row }) => formatINR(row.original.estimatedLiability) },
          { accessorKey: 'actualPayment', header: 'Paid', cell: ({ row }) => formatINR(row.original.actualPayment) },
          { id: 'balance', header: 'Balance', cell: ({ row }) => <span className={row.original.estimatedLiability > row.original.actualPayment ? 'text-red-600 font-semibold' : 'text-emerald-600'}>{formatINR(Math.max(0, row.original.estimatedLiability - row.original.actualPayment))}</span> },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
          { accessorKey: 'challanRef', header: 'Challan Ref', cell: ({ row }) => row.original.challanRef || '—' },
        ]}
      />
    </div>
  );
}
