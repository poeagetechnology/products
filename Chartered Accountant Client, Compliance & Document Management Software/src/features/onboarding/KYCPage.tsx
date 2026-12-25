import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import type { KYCStatus } from '@/types/models';

export function KYCPage() {
  const kyc = useLiveQuery(() => db.kycRecords.filter((k) => !k.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  const updateStatus = async (id: string, status: KYCStatus) => {
    await db.kycRecords.update(id, { status, updatedAt: new Date().toISOString() });
    toast.success(`KYC status updated to ${status} (internal review only)`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="KYC Management"
        description="Internal synthetic document review workflow. Clearly distinct from official government identity verification. Never store real Aadhaar numbers."
        badge="Internal Review Only"
      />
      <DataTable
        data={kyc}
        exportTitle="KYC Status Report"
        exportFilename="poeage-ca-kyc"
        columns={[
          { accessorKey: 'referenceLabel', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'documentType', header: 'Document Type' },
          { accessorKey: 'status', header: 'Review Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Update Review',
            cell: ({ row }) => (
              <select
                value={row.original.status}
                onChange={(e) => updateStatus(row.original.id, e.target.value as KYCStatus)}
                className="h-7 rounded border border-input bg-background px-1.5 text-xs"
              >
                {['Not Requested', 'Requested', 'Received', 'Under Review', 'Accepted Internally', 'Rejected', 'Expired', 'Not Applicable'].map((st) => (
                  <option key={st} value={st}>{st}</option>
                ))}
              </select>
            ),
          },
        ]}
      />
    </div>
  );
}
