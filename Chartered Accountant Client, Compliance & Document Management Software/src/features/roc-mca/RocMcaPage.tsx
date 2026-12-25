import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate, maskDIN } from '@/utils/format';

export function RocMcaPage({ defaultTab = 'compliances', title = 'ROC & MCA Compliance' }: { defaultTab?: 'compliances' | 'directors'; title?: string }) {
  const [tab, setTab] = useState<'compliances' | 'directors'>(defaultTab);
  const compliances = useLiveQuery(() => db.rocCompliances.filter((r) => !r.isArchived).toArray(), []) ?? [];
  const directors = useLiveQuery(() => db.directors.filter((d) => !d.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Manage AOC-4, MGT-7, DIR-3 KYC, LLP Forms 8 & 11, director records, and board/AGM compliance."
      />
      <div className="flex gap-1 border-b border-border pb-2">
        <button type="button" onClick={() => setTab('compliances')} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'compliances' ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
          Corporate Filings ({compliances.length})
        </button>
        <button type="button" onClick={() => setTab('directors')} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === 'directors' ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
          Directors ({directors.length})
        </button>
      </div>
      {tab === 'compliances' ? (
        <DataTable
          data={compliances}
          exportTitle="ROC Compliances"
          exportFilename="poeage-ca-roc"
          columns={[
            { accessorKey: 'referenceNo', header: 'Ref' },
            { id: 'client', header: 'Company / LLP', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
            { accessorKey: 'cinOrLlpin', header: 'CIN / LLPIN', cell: ({ row }) => <span className="font-mono text-xs">{row.original.cinOrLlpin}</span> },
            { accessorKey: 'complianceType', header: 'Form / Event' },
            { accessorKey: 'financialYear', header: 'FY' },
            { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      ) : (
        <DataTable
          data={directors}
          exportTitle="Directors Register"
          exportFilename="poeage-ca-directors"
          columns={[
            { accessorKey: 'name', header: 'Director Name' },
            { accessorKey: 'din', header: 'Masked DIN', cell: ({ row }) => <span className="font-mono text-xs">{maskDIN(row.original.din)}</span> },
            { accessorKey: 'designation', header: 'Designation' },
            { accessorKey: 'appointmentDate', header: 'Appointed', cell: ({ row }) => formatDate(row.original.appointmentDate) },
            { accessorKey: 'mobile', header: 'Mobile' },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      )}
    </div>
  );
}
