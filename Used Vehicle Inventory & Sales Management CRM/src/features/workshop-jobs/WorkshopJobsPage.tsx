import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { postWorkshopJobCost } from '@/database/transactions/businessTransactions';
import { useAppStore, usePermission } from '@/stores/useAppStore';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Field, Input, Modal, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency } from '@/utils/format';
import type { WorkshopJob } from '@/types/models';

export function WorkshopJobsPage() {
  const currentRole = useAppStore((s) => s.currentRole);
  const canManage = usePermission('manageRefurbishment');
  const jobs = useLiveQuery(() => db.workshopJobs.toArray(), []) || [];
  const [postJob, setPostJob] = useState<WorkshopJob | null>(null);
  const [actualAmount, setActualAmount] = useState(0);

  const handlePostCost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postJob) return;
    try {
      await postWorkshopJobCost(postJob, Number(actualAmount), 'Demo User', currentRole);
      toast.success(`Posted ${formatCurrency(actualAmount)} to ${postJob.stockRef} cost ledger.`);
      setPostJob(null);
    } catch (err: any) {
      toast.error(err?.message || 'Failed to post workshop cost');
    }
  };

  const columns = useMemo<ColumnDef<WorkshopJob, any>[]>(
    () => [
      { accessorKey: 'reference', header: 'Job Ref', cell: ({ getValue }) => <span className="font-mono-id font-semibold">{getValue()}</span> },
      { accessorKey: 'stockRef', header: 'Stock Ref', cell: ({ getValue }) => <span className="font-mono-id">{getValue()}</span> },
      { accessorKey: 'vehicleLabel', header: 'Vehicle' },
      { accessorKey: 'workshopName', header: 'Workshop Partner' },
      { accessorKey: 'estimatedCost', header: 'Estimated', cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span> },
      {
        accessorKey: 'actualCost',
        header: 'Actual',
        cell: ({ getValue }) => {
          const v = getValue() as number;
          return <span className="tabular-nums font-medium">{v > 0 ? formatCurrency(v) : '—'}</span>;
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
      {
        id: 'ledger',
        header: 'Cost Ledger',
        cell: ({ row }) =>
          row.original.postedToCostLedger ? (
            <span className="text-[11px] font-medium text-[#16834D]">Posted</span>
          ) : canManage ? (
            <Button
              size="xs"
              variant="outline"
              onClick={() => {
                setPostJob(row.original);
                setActualAmount(row.original.estimatedCost);
              }}
            >
              <CheckCircle2 className="h-3 w-3" /> Complete &amp; Post
            </Button>
          ) : (
            <span className="text-[11px] text-muted-foreground">Pending</span>
          ),
      },
    ],
    [canManage]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Workshop Jobs & Refurbishment"
        description="Track repair estimates, workshop assignments, and atomic cost posting to each vehicle's cost ledger (prevents duplicate posting)."
      />
      <DataTable
        data={jobs}
        columns={columns}
        searchPlaceholder="Search job ref, stock ref, workshop…"
        exportFilename="poeage-workshop-jobs"
        exportTitle="Workshop Jobs"
        exportColumns={[
          { header: 'Job Ref', accessor: (r) => r.reference },
          { header: 'Stock Ref', accessor: (r) => r.stockRef },
          { header: 'Vehicle', accessor: (r) => r.vehicleLabel },
          { header: 'Workshop', accessor: (r) => r.workshopName },
          { header: 'Estimated', accessor: (r) => r.estimatedCost },
          { header: 'Actual', accessor: (r) => r.actualCost },
          { header: 'Status', accessor: (r) => r.status },
        ]}
      />

      <Modal
        open={Boolean(postJob)}
        onClose={() => setPostJob(null)}
        title="Complete Job & Post Cost"
        description={postJob ? `${postJob.reference} • ${postJob.stockRef} (${postJob.workshopName})` : ''}
      >
        <form onSubmit={handlePostCost} className="space-y-3">
          <Field label="Actual Capitalised Cost (₹)" required>
            <Input type="number" min="0" value={actualAmount} onChange={(e) => setActualAmount(Number(e.target.value))} />
          </Field>
          <p className="text-xs text-muted-foreground">
            This will mark the workshop job as Completed and atomically add one capitalised entry to the vehicle&apos;s cost ledger.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setPostJob(null)}>Cancel</Button>
            <Button type="submit">Post Cost &amp; Complete</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
