import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2, RefreshCcw, Info } from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { BRAND } from '@/config/brand';
import type { ApprovalRecord, CreativeDeliverable } from '@/types/entities';
import { formatDate, formatShortDate } from '@/utils/format';
import { countOriginalVsPlacements } from '@/domain/deliverables';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';

const KANBAN_COLS: CreativeDeliverable['status'][] = [
  'Brief Received',
  'Assigned',
  'In Production',
  'Internal Review',
  'Client Review',
  'Revision Required',
  'Approved',
  'Completed',
];

export function ProductionPipelinePage() {
  const deliverables = useLiveQuery(() => db.creativeDeliverables.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const moveStatus = async (del: CreativeDeliverable, status: CreativeDeliverable['status']) => {
    await db.creativeDeliverables.update(del.id, { status, updatedAt: new Date().toISOString() });
    await logActivity({
      module: 'Production Pipeline',
      recordRef: del.ref,
      action: 'Moved',
      description: `Moved "${del.title}" to ${status}.`,
    });
    toast.success(`Updated to ${status}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Pipeline"
        description="Synchronized Kanban workflow for original creative deliverables. Use the accessible status selector on each card to advance items."
        badge={`${deliverables.length} Deliverables`}
      />
      <div className="flex gap-3 overflow-x-auto pb-3">
        {KANBAN_COLS.map((col) => {
          const items = deliverables.filter((d) => d.status === col);
          return (
            <div key={col} className="w-[260px] flex-shrink-0 rounded-xl border border-border bg-secondary/40 flex flex-col max-h-[70vh]">
              <div className="flex items-center justify-between border-b border-border px-3 py-2.5">
                <span className="text-[12px] font-bold">{col}</span>
                <span className="rounded-full bg-card border border-border px-1.5 py-0.5 text-[10px] font-semibold tabular-nums">{items.length}</span>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {items.map((del) => (
                  <div key={del.id} className="rounded-lg border border-border bg-card overflow-hidden shadow-sm">
                    <div className="h-14 px-2.5 flex items-center justify-between text-white text-[11px] font-semibold" style={{ backgroundColor: del.previewColor }}>
                      <span>{del.kind}</span>
                      <span>v{del.currentVersion}</span>
                    </div>
                    <div className="p-2.5 space-y-1.5">
                      <div className="text-[12px] font-semibold leading-snug">{del.title}</div>
                      <div className="text-[10.5px] text-muted-foreground">
                        {clients.find((c) => c.id === del.clientId)?.businessName ?? '—'}
                      </div>
                      <div className="flex items-center justify-between text-[10.5px] text-muted-foreground">
                        <span>{employees.find((e) => e.id === del.assignedToId)?.name.split(' ')[0] ?? '—'}</span>
                        <span>Due {formatShortDate(del.dueDate)}</span>
                      </div>
                      <select
                        aria-label={`Change status for ${del.title}`}
                        value={del.status}
                        onChange={(e) => void moveStatus(del, e.target.value as CreativeDeliverable['status'])}
                        className="h-7 w-full rounded border border-input bg-background px-1.5 text-[11px]"
                      >
                        {KANBAN_COLS.map((c) => <option key={c} value={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CreativeLibraryPage() {
  const deliverables = useLiveQuery(() => db.creativeDeliverables.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const [kindFilter, setKindFilter] = useState('all');

  const filtered = kindFilter === 'all' ? deliverables : deliverables.filter((d) => d.kind === kindFilter);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Creative Asset Library"
        description="Searchable visual gallery of fictional demonstration creative deliverables and versioned metadata."
        badge={`${filtered.length} Assets`}
        actions={
          <select value={kindFilter} onChange={(e) => setKindFilter(e.target.value)} className="h-8 rounded-md border border-input bg-card px-2.5 text-[12px]">
            <option value="all">All Types</option>
            <option value="Poster">Posters</option>
            <option value="Carousel">Carousels</option>
            <option value="Reel">Reels</option>
            <option value="Copy">Copy / Captions</option>
          </select>
        }
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {filtered.map((d) => (
          <div key={d.id} className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="h-32 flex flex-col items-center justify-center p-3 text-center text-white" style={{ backgroundColor: d.previewColor }}>
              <span className="font-heading text-lg font-bold">{d.kind}</span>
              <span className="text-[11px] opacity-85">{d.dimensions} • v{d.currentVersion}</span>
            </div>
            <div className="p-3 space-y-1.5">
              <div className="font-mono text-[10.5px] text-primary font-semibold">{d.ref}</div>
              <div className="text-[13px] font-semibold truncate">{d.title}</div>
              <div className="text-[11.5px] text-muted-foreground truncate">
                {clients.find((c) => c.id === d.clientId)?.businessName ?? '—'}
              </div>
              <div className="pt-1 flex items-center justify-between">
                <StatusBadge status={d.status} />
                <span className="text-[10.5px] text-muted-foreground">{d.language}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ContentCalendarPage() {
  const entries = useLiveQuery(() => db.contentCalendar.orderBy('plannedDate').toArray(), []) ?? [];
  const deliverables = useLiveQuery(() => db.creativeDeliverables.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const counts = countOriginalVsPlacements(deliverables, entries);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Content Calendar"
        description="Editorial publishing plan showing original creative deliverables vs separate multi-platform placements."
        badge="Local Plan Only"
      />
      <div className="flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:bg-amber-950/30 dark:border-amber-800/50 px-3.5 py-2 text-[12px] text-amber-900 dark:text-amber-200">
        <Info className="h-4 w-4 flex-shrink-0" />
        <span><strong>{BRAND.publishingNotice}</strong> Original posters: {counts.originalPostersCount} • Reels: {counts.originalReelsCount} • Platform placements: {counts.platformPlacementsCount}</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {entries.map((e) => (
          <div key={e.id} className="rounded-xl border border-border bg-card p-3.5 space-y-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="rounded bg-secondary px-2 py-0.5 text-[11px] font-semibold text-primary">{e.platform}</span>
              <span className="text-[11px] text-muted-foreground tabular-nums">{formatDate(e.plannedDate)} • {e.plannedTime}</span>
            </div>
            <div className="text-[13px] font-semibold">{e.title}</div>
            <div className="text-[11.5px] text-muted-foreground">
              {clients.find((c) => c.id === e.clientId)?.businessName ?? '—'} • {e.accountLabel}
            </div>
            {e.approvalStatus !== 'Approved' && (
              <div className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                Warning: Creative not yet approved for scheduling.
              </div>
            )}
            <div className="flex items-center justify-between pt-1">
              <StatusBadge status={e.publishingStatus} />
              <span className="font-mono text-[10px] text-muted-foreground">{e.ref}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ApprovalsPage() {
  const approvals = useLiveQuery(() => db.approvals.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const updateApproval = async (apr: ApprovalRecord, status: ApprovalRecord['status']) => {
    const now = new Date().toISOString();
    await db.transaction('rw', [db.approvals, db.creativeDeliverables], async () => {
      await db.approvals.update(apr.id, { status, updatedAt: now });
      if (status === 'Recorded Approved') {
        await db.creativeDeliverables.update(apr.deliverableId, { status: 'Approved', updatedAt: now });
      } else if (status === 'Changes Requested') {
        await db.creativeDeliverables.update(apr.deliverableId, { status: 'Revision Required', updatedAt: now });
      }
    });
    await logActivity({
      module: 'Approvals',
      recordRef: apr.ref,
      action: status,
      description: `Marked v${apr.versionNumber} of "${apr.deliverableTitle}" as ${status}.`,
    });
    toast.success(`${apr.ref} marked as ${status}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Approvals"
        description="Version-specific recorded creative approvals. Approving or requesting changes updates the linked deliverable status."
        badge="Simulated Approvals"
      />
      <div className="space-y-2.5">
        {approvals.map((apr) => (
          <div key={apr.id} className="rounded-xl border border-border bg-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono text-[11.5px] font-semibold text-primary">{apr.ref}</span>
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[10.5px] font-semibold">v{apr.versionNumber}</span>
                <StatusBadge status={apr.status} />
              </div>
              <div className="font-semibold text-[14px] truncate">{apr.deliverableTitle}</div>
              <div className="text-[12px] text-muted-foreground">
                {clients.find((c) => c.id === apr.clientId)?.businessName ?? '—'} • Due {formatDate(apr.dueDate)} • {apr.feedback}
              </div>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <button
                type="button"
                onClick={() => void updateApproval(apr, 'Recorded Approved')}
                className="inline-flex h-8 items-center gap-1 rounded-md bg-emerald-600 px-3 text-[12px] font-semibold text-white hover:bg-emerald-700"
              >
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </button>
              <button
                type="button"
                onClick={() => void updateApproval(apr, 'Changes Requested')}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-background px-3 text-[12px] font-medium hover:bg-secondary"
              >
                <RefreshCcw className="h-3.5 w-3.5 text-violet-600" /> Request Changes
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
