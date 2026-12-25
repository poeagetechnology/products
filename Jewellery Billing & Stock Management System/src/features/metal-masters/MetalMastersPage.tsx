import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { MetalPurity } from '@/types';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const MetalMastersPage: React.FC = () => {
  const purities = useLiveQuery(() => db.metalPurities.toArray(), [], []);
  const columns = useMemo<ColumnDef<MetalPurity>[]>(
    () => [
      { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Metal', accessorKey: 'metal' },
      { header: 'Display Name', accessorKey: 'displayName' },
      { header: 'Fineness', accessorKey: 'fineness', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{getValue<number>()}</span> },
      { header: 'Unit', accessorKey: 'weightUnit' },
      { header: 'Rate Source', accessorKey: 'rateSource', cell: ({ getValue }) => <Badge tone="gold">{getValue<string>().replace('_', ' ')}</Badge> },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">ARCHIVED</Badge> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Metal & Purity Masters" subtitle="Configurable demonstration purity records (not claims of legal item certification)." />
      <DataTable data={purities} columns={columns} searchPlaceholder="Search metal or purity…" />
    </div>
  );
};
