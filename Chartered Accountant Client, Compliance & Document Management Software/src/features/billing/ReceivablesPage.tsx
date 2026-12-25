import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { computeReceivablesAgeing } from '@/services/calculation.service';
import { formatDate, formatINR } from '@/utils/format';

export function ReceivablesPage() {
  const invoices = useLiveQuery(() => db.invoices.filter((i) => !i.isArchived && i.outstandingBalance > 0 && i.status !== 'Cancelled' && i.status !== 'Draft').toArray(), []) ?? [];
  const ageing = useMemo(() => computeReceivablesAgeing(invoices), [invoices]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Outstanding Receivables & Ageing"
        description="Dynamic ageing buckets calculated from unpaid and partially paid invoice due dates."
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard label="Current" value={formatINR(ageing.current)} tone="success" />
        <KpiCard label="1–30 Days" value={formatINR(ageing.days1to30)} tone="info" />
        <KpiCard label="31–60 Days" value={formatINR(ageing.days31to60)} tone="warning" />
        <KpiCard label="61–90 Days" value={formatINR(ageing.days61to90)} tone="danger" />
        <KpiCard label="90+ Days" value={formatINR(ageing.over90)} tone="danger" />
        <KpiCard label="Total Receivable" value={formatINR(ageing.total)} />
      </div>
      <DataTable
        data={invoices}
        exportTitle="Outstanding Receivables Ageing"
        exportFilename="poeage-ca-receivables"
        columns={[
          { accessorKey: 'invoiceNo', header: 'Invoice' },
          { accessorKey: 'billingName', header: 'Client' },
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
          { accessorKey: 'invoiceTotal', header: 'Total', cell: ({ row }) => formatINR(row.original.invoiceTotal) },
          { accessorKey: 'amountPaid', header: 'Paid', cell: ({ row }) => formatINR(row.original.amountPaid) },
          { accessorKey: 'outstandingBalance', header: 'Balance', cell: ({ row }) => <span className="font-bold text-red-600 tabular-nums">{formatINR(row.original.outstandingBalance)}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
