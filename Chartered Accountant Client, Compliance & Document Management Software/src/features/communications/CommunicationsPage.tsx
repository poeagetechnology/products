import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';

export function CommunicationsPage() {
  const comms = useLiveQuery(() => db.communications.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Communication Centre"
        description="Internal communication log and message drafts. All external channels are transparently labelled as Draft Created, Copied, or Simulated."
        badge="Simulated"
      />
      <DataTable
        data={comms}
        exportTitle="Communication Log"
        exportFilename="poeage-ca-communications"
        columns={[
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'type', header: 'Type' },
          { accessorKey: 'subject', header: 'Subject' },
          { accessorKey: 'outcome', header: 'Outcome' },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Copy',
            cell: ({ row }) => (
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard?.writeText(row.original.message);
                  toast.success('Copied message draft (simulated)');
                }}
                className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
              >
                <Copy className="h-3 w-3" /> Copy
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
