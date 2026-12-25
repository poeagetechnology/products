import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatCarats, formatINR } from '@/utils/format';
import type { GemstoneLot } from '@/types';
import { PageHeader, Badge, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const GemstonesPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const lots = useLiveQuery(() => db.gemstoneLots.toArray(), [], []);
  const scoped = useMemo(
    () => lots.filter((l) => branchId === 'ALL' || l.branchId === branchId),
    [lots, branchId]
  );

  const columns = useMemo<ColumnDef<GemstoneLot>[]>(
    () => [
      { header: 'Stone ID', accessorKey: 'stoneCode', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Type', accessorKey: 'stoneType' },
      { header: 'Class', accessorKey: 'classification' },
      { header: 'Shape / Cut', cell: ({ row }) => `${row.original.shape} • ${row.original.cut}` },
      { header: 'Carats', accessorKey: 'caratMct', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCarats(getValue<number>())}</span> },
      { header: 'Colour / Clarity', cell: ({ row }) => `${row.original.colour} / ${row.original.clarity}` },
      { header: 'Qty', accessorKey: 'quantity' },
      { header: 'Selling / ct', accessorKey: 'sellingValuePerCaratPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Diamond & Gemstone Stock" subtitle="Independent loose gemstone inventory stored in integer millicarats (1 ct = 0.200 g)." />
      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search stone code or type…"
        exportTitle="Gemstone Stock"
        exportHeaders={['Stone ID', 'Type', 'Class', 'Carats', 'Qty', 'Status']}
        exportRowMapper={(g) => [g.stoneCode, g.stoneType, g.classification, formatCarats(g.caratMct, false), g.quantity, g.status]}
      />
    </div>
  );
};
