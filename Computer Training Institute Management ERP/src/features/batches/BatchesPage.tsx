import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';
import type { Batch } from '@/types/models';

export function BatchesPage() {
  const { activeBranchId } = useAppStore();
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const memberships = useLiveQuery(() => db.batchMemberships.toArray(), []) ?? [];

  const filtered = batches.filter((b) => activeBranchId === 'ALL' || b.branchId === activeBranchId);
  const occupancy = (bid: string) => memberships.filter((m) => m.batchId === bid && m.status === 'Active').length;

  const cols: ColumnDef<Batch>[] = [
    { key: 'code', header: 'Batch Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Batch Name' },
    { key: 'courseId', header: 'Course', render: (r) => courses.find((c) => c.id === r.courseId)?.name ?? r.courseId },
    { key: 'trainerId', header: 'Trainer', render: (r) => trainers.find((t) => t.id === r.trainerId)?.name ?? r.trainerId },
    { key: 'labId', header: 'Lab', render: (r) => labs.find((l) => l.id === r.labId)?.code ?? '—' },
    { key: 'batchType', header: 'Type' },
    { key: 'occupancy', header: 'Occupancy', render: (r) => <span className="font-mono-num text-xs font-semibold">{occupancy(r.id)} / {r.maxStudents}</span>, sortValue: (r) => occupancy(r.id) },
    { key: 'startDate', header: 'Start', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.startDate)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Batch Management & Allocation" subtitle="Occupancy is calculated dynamically from active batch memberships." />
      <DataTable data={filtered} columns={cols} exportFilename="poeage-batches" />
    </div>
  );
}
