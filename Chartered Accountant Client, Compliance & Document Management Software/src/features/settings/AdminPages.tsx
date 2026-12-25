import { useLiveQuery } from 'dexie-react-hooks';
import { ExternalLink, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { DeveloperCredit } from '@/components/common/DeveloperCredit';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { BRANDING } from '@/constants/branding';
import { db } from '@/database/db';
import { formatDateTime } from '@/utils/format';

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(200).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" description="Local demonstration activity log. Not a tamper-proof production audit trail." />
      <DataTable
        data={logs}
        exportTitle="Activity History"
        exportFilename="poeage-ca-activity"
        columns={[
          { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ row }) => formatDateTime(row.original.timestamp) },
          { accessorKey: 'actorName', header: 'Actor' },
          { accessorKey: 'module', header: 'Module' },
          { accessorKey: 'action', header: 'Action' },
          { accessorKey: 'summary', header: 'Summary' },
        ]}
      />
    </div>
  );
}

export function RecycleBinPage() {
  const archivedClients = useLiveQuery(() => db.clients.filter((c) => c.isArchived).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Recycle Bin" description="Restore archived client records back to active status." />
      <DataTable
        data={archivedClients}
        exportTitle="Archived Records"
        exportFilename="poeage-ca-recycle-bin"
        columns={[
          { accessorKey: 'clientCode', header: 'ID' },
          { accessorKey: 'legalBusinessName', header: 'Client Name' },
          { accessorKey: 'entityType', header: 'Entity Type' },
          { accessorKey: 'city', header: 'City' },
          {
            id: 'actions',
            header: 'Restore',
            cell: ({ row }) => (
              <button
                type="button"
                onClick={async () => {
                  await db.clients.update(row.original.id, { isArchived: false, status: 'Active' });
                  toast.success(`Restored ${row.original.legalBusinessName}`);
                }}
                className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
              >
                <RotateCcw className="h-3 w-3" /> Restore
              </button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Help & About Software" description="Product identity, architecture notes, and demonstration limitations." />
      <div className="max-w-3xl rounded-lg border border-border bg-card p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-4">
          <BrandLogo size="lg" />
          <div>
            <h2 className="font-heading text-lg font-bold text-foreground">{BRANDING.productName}</h2>
            <p className="text-xs text-muted-foreground">Version {BRANDING.version} • {BRANDING.tagline}</p>
            <div className="mt-1"><DeveloperCredit /></div>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-3 pt-2 text-xs sm:grid-cols-2">
          <div className="rounded-md border border-border p-3">
            <div className="font-semibold mb-1">Company Website</div>
            <a href={BRANDING.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-tealbrand hover:underline">
              {BRANDING.website} <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <div className="rounded-md border border-border p-3">
            <div className="font-semibold mb-1">Architecture</div>
            <p className="text-muted-foreground">100% Frontend-Only React + TypeScript + Vite + Tailwind + Dexie.js (IndexedDB). Zero backend required.</p>
          </div>
        </div>
        <div className="rounded-md border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200 space-y-1">
          <div className="font-bold">Important Demonstration Limitations</div>
          <ul className="list-disc pl-4 space-y-0.5">
            <li>No real government portal filing, PAN/GSTIN verification, e-invoicing/IRN, or statutory certification is performed.</li>
            <li>No real payment gateway, cloud sync, email, or WhatsApp delivery integration is active.</li>
            <li>All seeded data and tax computations are illustrative synthetic demonstration records.</li>
            <li>Browser-local permissions are simulated UI states and are not production-grade security.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
