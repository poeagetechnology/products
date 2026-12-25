import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate } from '@/utils/format';
import type { PaymentRecord } from '@/types';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const PaymentsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const payments = useLiveQuery(() => db.payments.toArray(), [], []);

  const scoped = useMemo(
    () =>
      payments
        .filter((p) => branchId === 'ALL' || p.branchId === branchId)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [payments, branchId]
  );

  const columns = useMemo<ColumnDef<PaymentRecord>[]>(
    () => [
      { header: 'Receipt #', accessorKey: 'receiptNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date', accessorKey: 'paymentDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Party', accessorKey: 'partyName' },
      { header: 'Reference', accessorKey: 'referenceDocNumber', cell: ({ getValue }) => getValue<string>() ?? '—' },
      { header: 'Method', accessorKey: 'method', cell: ({ getValue }) => <Badge tone="info">{getValue<string>().replace('_', ' ')}</Badge> },
      {
        header: 'Type',
        accessorKey: 'direction',
        cell: ({ getValue }) =>
          getValue<string>() === 'IN' ? <Badge tone="success">RECEIPT</Badge> : <Badge tone="warning">OUTFLOW</Badge>,
      },
      { header: 'Amount', accessorKey: 'amountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Received By', accessorKey: 'receivedBy' },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Payment Receipts"
        subtitle="Simulated local cash and digital receipts tracked separately from non-cash exchange credits."
      />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search receipt # or party…"
        exportTitle="Payment Receipts"
        exportHeaders={['Receipt #', 'Date', 'Party', 'Reference', 'Method', 'Amount (₹)', 'Direction']}
        exportRowMapper={(p) => [p.receiptNumber, formatDate(p.paymentDate), p.partyName, p.referenceDocNumber ?? '', p.method, (p.amountPaise / 100).toFixed(2), p.direction]}
      />
    </div>
  );
};
