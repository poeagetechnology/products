import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, XCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, nowISO } from '@/utils/format';
import type { Announcement, ApprovalRequest, TrainingSession } from '@/types/models';

export function ApprovalsPage() {
  const approvals = useLiveQuery(() => db.approvals.toArray(), []) ?? [];
  const handleAction = async (id: string, status: 'Approved' | 'Rejected') => {
    await db.approvals.update(id, { status, updatedAt: nowISO() });
    toast.success(`Request ${status.toLowerCase()}.`);
  };
  const cols: ColumnDef<ApprovalRequest>[] = [
    { key: 'requestNo', header: 'Request ID', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.requestNo}</span> },
    { key: 'type', header: 'Category' },
    { key: 'requestedBy', header: 'Requested By' },
    { key: 'summary', header: 'Summary' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Decision',
      render: (r) =>
        r.status === 'Pending' ? (
          <div className="flex gap-1.5">
            <button onClick={(e) => { e.stopPropagation(); handleAction(r.id, 'Approved'); }} className="inline-flex items-center gap-1 rounded bg-emerald-600 px-2 py-1 text-[11px] font-semibold text-white">
              <CheckCircle2 className="h-3 w-3" /> Approve
            </button>
            <button onClick={(e) => { e.stopPropagation(); handleAction(r.id, 'Rejected'); }} className="inline-flex items-center gap-1 rounded bg-red-600 px-2 py-1 text-[11px] font-semibold text-white">
              <XCircle className="h-3 w-3" /> Reject
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-[var(--text-secondary)]">Closed</span>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Central Approval Queue" subtitle="Review discounts, refunds, lab reservations, batch transfers, and purchase orders." />
      <DataTable data={approvals} columns={cols} exportFilename="poeage-approvals" />
    </div>
  );
}

export function CommunicationPage() {
  const rows = useLiveQuery(() => db.announcements.toArray(), []) ?? [];
  const cols: ColumnDef<Announcement>[] = [
    { key: 'title', header: 'Announcement' },
    { key: 'audience', header: 'Audience' },
    { key: 'channel', header: 'Channel', render: (r) => <StatusBadge status={r.channel} /> },
    { key: 'publishDate', header: 'Date', render: (r) => formatDate(r.publishDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Announcements & Communication" subtitle="SMS, email, and WhatsApp entries are clearly marked as simulated local records." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-announcements" />
    </div>
  );
}

export function TimetablePage() {
  const sessions = useLiveQuery(() => db.trainingSessions.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const trainers = useLiveQuery(() => db.trainers.toArray(), []) ?? [];
  const cols: ColumnDef<TrainingSession>[] = [
    { key: 'date', header: 'Date', render: (r) => <span className="font-mono-num text-xs font-semibold">{formatDate(r.date)}</span> },
    { key: 'startTime', header: 'Time Slot', render: (r) => <span className="font-mono-num text-xs">{r.startTime} – {r.endTime}</span> },
    { key: 'batchId', header: 'Batch', render: (r) => batches.find((b) => b.id === r.batchId)?.code ?? r.batchId },
    { key: 'topicName', header: 'Topic' },
    { key: 'trainerId', header: 'Trainer', render: (r) => trainers.find((t) => t.id === r.trainerId)?.name ?? r.trainerId },
    { key: 'room', header: 'Lab / Room', render: (r) => r.labId ?? r.classroom ?? '—' },
    { key: 'sessionType', header: 'Type', render: (r) => <StatusBadge status={r.sessionType} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Training Timetable" subtitle="Weekly theory and practical lab schedules across batches and trainers." />
      <DataTable data={sessions} columns={cols} exportFilename="poeage-timetable" />
    </div>
  );
}
