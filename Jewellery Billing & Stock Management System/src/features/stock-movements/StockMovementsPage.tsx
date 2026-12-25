import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatGrams, formatDateTime } from '@/utils/format';
import type { StockMovement } from '@/types';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const StockMovementsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const movements = useLiveQuery(() => db.stockMovements.toArray(), [], []);
  const scoped = useMemo(
    () =>
      movements
        .filter((m) => branchId === 'ALL' || m.branchId === branchId)
        .sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    [movements, branchId]
  );

  const columns = useMemo<ColumnDef<StockMovement>[]>(
    () => [
      { header: 'Movement #', accessorKey: 'movementNumber', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date & Time', accessorKey: 'timestamp', cell: ({ getValue }) => formatDateTime(getValue<string>()) },
      { header: 'Item / SKU', cell: ({ row }) => <div><div className="font-medium text-xs">{row.original.itemName}</div><div className="text-[10px] font-mono text-muted-foreground">{row.original.itemSku}</div></div> },
      { header: 'Type', accessorKey: 'movementType', cell: ({ getValue }) => <Badge tone="info">{getValue<string>().replace(/_/g, ' ')}</Badge> },
      { header: 'Net Wt', accessorKey: 'weightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Origin', accessorKey: 'originLocation' },
      { header: 'Destination', accessorKey: 'destinationLocation' },
      { header: 'Ref Doc', accessorKey: 'referenceDoc', cell: ({ getValue }) => <span className="font-mono text-xs">{getValue<string>()}</span> },
      { header: 'By', accessorKey: 'performedBy' },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Stock Movement Ledger" subtitle="Immutable chronological log of every physical and allocation jewellery movement." />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search movement #, SKU or ref doc…"
        exportTitle="Stock Movements"
        exportHeaders={['Movement #', 'Date', 'SKU', 'Type', 'Weight (g)', 'Ref Doc']}
        exportRowMapper={(m) => [m.movementNumber, formatDateTime(m.timestamp), m.itemSku, m.movementType, formatGrams(m.weightMg, false), m.referenceDoc]}
      />
    </div>
  );
};
