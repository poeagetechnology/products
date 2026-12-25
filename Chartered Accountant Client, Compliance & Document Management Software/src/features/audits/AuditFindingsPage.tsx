import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, formatINR } from '@/utils/format';

export function AuditFindingsPage() {
  const findings = useLiveQuery(() => db.auditFindings.filter((f) => !f.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Audit Findings & Observations"
        description="Track control gaps, financial impact, recommendations, and management responses."
      />
      <DataTable
        data={findings}
        exportTitle="Audit Findings"
        exportFilename="poeage-ca-audit-findings"
        columns={[
          { accessorKey: 'findingRef', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'area', header: 'Area' },
          { accessorKey: 'description', header: 'Observation' },
          { accessorKey: 'severity', header: 'Severity', cell: ({ row }) => <StatusBadge status={row.original.severity} /> },
          { accessorKey: 'financialImpact', header: 'Impact', cell: ({ row }) => formatINR(row.original.financialImpact) },
          { accessorKey: 'targetResolutionDate', header: 'Target Date', cell: ({ row }) => formatDate(row.original.targetResolutionDate) },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />
    </div>
  );
}
