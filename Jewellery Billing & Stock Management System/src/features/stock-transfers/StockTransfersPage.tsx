import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';
import type { StockTransfer } from '@/types';
import { PageHeader, Badge, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const StockTransfersPage: React.FC = () => {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.shortName])), [branches]);

  const columns = useMemo<ColumnDef<StockTransfer>[]>(
    () => [
      { header: 'Transfer #', accessorKey: 'transferNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'From Branch', cell: ({ row }) => bMap.get(row.original.fromBranchId) ?? row.original.fromBranchId },
      { header: 'To Branch', cell: ({ row }) => bMap.get(row.original.toBranchId) ?? row.original.toBranchId },
      { header: 'Items', cell: ({ row }) => row.original.items.length },
      { header: 'Date', accessorKey: 'transferDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Expected', accessorKey: 'expectedReceiptDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Staff', accessorKey: 'responsibleStaff' },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    [bMap]
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Inter-Branch Stock Transfers" subtitle="Prevents double availability across branches; transfers never create sales revenue." />
      <DataTable data={transfers} columns={columns} searchPlaceholder="Search transfer #…" />
    </div>
  );
};
