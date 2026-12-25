import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, formatINR } from '@/utils/format';

export function AuditsPage({ filterType, title = 'Audit Engagements' }: { filterType?: string; title?: string }) {
  const audits = useLiveQuery(async () => {
    const all = await db.auditEngagements.filter((a) => !a.isArchived).toArray();
    return filterType ? all.filter((a) => a.auditType === filterType) : all;
  }, [filterType]) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Plan and track audit workflows, independence checklists, planned vs actual hours, and review stages. Demonstration material only."
        badge="Demo Audit Records"
      />
      <DataTable
        data={audits}
        exportTitle={title}
        exportFilename="poeage-ca-audits"
        columns={[
          { accessorKey: 'auditCode', header: 'Audit ID' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'auditType', header: 'Type' },
          { accessorKey: 'financialYear', header: 'FY' },
          { accessorKey: 'riskClassification', header: 'Risk', cell: ({ row }) => <StatusBadge status={row.original.riskClassification} /> },
          { id: 'hours', header: 'Hrs (Act/Plan)', cell: ({ row }) => <span className="tabular-nums">{row.original.actualHours}/{row.original.plannedHours}h</span> },
          { accessorKey: 'completionPercent', header: 'Progress', cell: ({ row }) => (
            <div className="flex items-center gap-2 min-w-[90px]">
              <div className="h-1.5 flex-1 rounded-full bg-muted overflow-hidden"><div className="h-full bg-tealbrand" style={{ width: `${row.original.completionPercent}%` }} /></div>
              <span className="text-[11px] tabular-nums">{row.original.completionPercent}%</span>
            </div>
          ) },
          { accessorKey: 'professionalFee', header: 'Fee', cell: ({ row }) => formatINR(row.original.professionalFee) },
          { accessorKey: 'targetCompletionDate', header: 'Target Date', cell: ({ row }) => formatDate(row.original.targetCompletionDate) },
          { accessorKey: 'status', header: 'Stage', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
