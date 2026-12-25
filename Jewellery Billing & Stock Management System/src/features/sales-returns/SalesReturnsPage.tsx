import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate } from '@/utils/format';
import type { SalesReturn } from '@/types';
import { PageHeader, Badge, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const SalesReturnsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const returns = useLiveQuery(() => db.salesReturns.toArray(), [], []);

  const scoped = useMemo(
    () =>
      returns
        .filter((r) => branchId === 'ALL' || r.branchId === branchId)
        .sort((a, b) => b.returnDate.localeCompare(a.returnDate)),
    [returns, branchId]
  );

  const columns = useMemo<ColumnDef<SalesReturn>[]>(
    () => [
      { header: 'Return #', accessorKey: 'returnNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Invoice #', accessorKey: 'invoiceNumber' },
      { header: 'Date', accessorKey: 'returnDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Reason', accessorKey: 'returnReason' },
      { header: 'Refund Total', accessorKey: 'totalRefundPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Settlement', accessorKey: 'settlementMethod', cell: ({ getValue }) => <Badge tone="info">{getValue<string>().replace('_', ' ')}</Badge> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Returns"
        subtitle="Linked reversal records preserving original sales snapshots and inventory disposition."
      />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search return # or invoice #…"
        exportTitle="Sales Returns Register"
        exportHeaders={['Return #', 'Invoice #', 'Date', 'Customer', 'Refund (₹)', 'Settlement']}
        exportRowMapper={(r) => [r.returnNumber, r.invoiceNumber, formatDate(r.returnDate), r.customerName, (r.totalRefundPaise / 100).toFixed(2), r.settlementMethod]}
      />
    </div>
  );
};
