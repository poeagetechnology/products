import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Copy } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';

export function DocumentRequestsPage() {
  const requests = useLiveQuery(() => db.documentRequests.filter((d) => !d.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  const copyDraft = async (reqId: string) => {
    const req = requests.find((r) => r.id === reqId);
    if (!req) return;
    const text = `Dear ${clientMap.get(req.clientId) || 'Client'},\n\nPlease share the following pending documents for ${req.relatedService} (${req.financialYear}) by ${formatDate(req.dueDate)}:\n${req.items.filter((i) => i.status === 'Pending').map((i) => `- ${i.name}`).join('\n')}\n\n(Draft created via Poeage CA Practice Manager — Simulated)`;
    await navigator.clipboard?.writeText(text);
    toast.success('Message draft copied to clipboard (no external message sent)');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Document Requests"
        description="Track pending document checklists and generate copyable email/WhatsApp drafts. Never claims external delivery."
      />
      <DataTable
        data={requests}
        exportTitle="Document Requests"
        exportFilename="poeage-ca-doc-requests"
        columns={[
          { accessorKey: 'requestCode', header: 'ID' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'relatedService', header: 'Service' },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
          { id: 'items', header: 'Checklist', cell: ({ row }) => {
            const done = row.original.items.filter((i) => i.status === 'Accepted Internally' || i.status === 'Received').length;
            return <span className="tabular-nums">{done}/{row.original.items.length}</span>;
          } },
          { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Draft',
            cell: ({ row }) => (
              <button type="button" onClick={() => copyDraft(row.original.id)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted">
                <Copy className="h-3 w-3" /> Copy Draft
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}
