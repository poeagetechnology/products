import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { formatDate, formatGrams } from '@/utils/format';
import type { StockAudit } from '@/types';
import { PageHeader, Badge, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const StockAuditsPage: React.FC = () => {
  const audits = useLiveQuery(() => db.stockAudits.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.shortName])), [branches]);

  const columns = useMemo<ColumnDef<StockAudit>[]>(
    () => [
      { header: 'Audit #', accessorKey: 'auditNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Branch', cell: ({ row }) => bMap.get(row.original.branchId) ?? row.original.branchId },
      { header: 'Type', accessorKey: 'auditType' },
      { header: 'Date', accessorKey: 'auditDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Verified', cell: ({ row }) => `${row.original.lines.filter((l) => l.verified).length}/${row.original.lines.length}` },
      {
        header: 'Variance',
        cell: ({ row }) => {
          const totalVar = row.original.lines.reduce((s, l) => s + l.varianceMg, 0);
          return <span className={totalVar === 0 ? 'text-[var(--poeage-success)] tabular-nums' : 'text-[var(--poeage-danger)] font-semibold tabular-nums'}>{formatGrams(totalVar)}</span>;
        },
      },
      { header: 'Assigned To', accessorKey: 'assignedStaff' },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    [bMap]
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Stock Audits & Verification" subtitle="Physical weight verification with preserved count snapshots and discrepancy review." />
      <DataTable data={audits} columns={columns} searchPlaceholder="Search audit #…" />
    </div>
  );
};
