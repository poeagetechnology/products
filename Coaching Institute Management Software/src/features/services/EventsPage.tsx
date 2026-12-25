import { useLiveQuery } from 'dexie-react-hooks';
import { Calendar } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';

export function EventsPage() {
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Events & Workshops" description="Seminars, revision workshops, career guidance, and parent-teacher meetings." />
      <div className="grid gap-4 md:grid-cols-3">
        {events.map((e) => (
          <div key={e.id} className="card-surface p-4">
            <div className="flex items-start justify-between">
              <span className="font-num text-[11px] font-semibold text-[var(--primary)]">{e.code}</span>
              <StatusBadge status={e.status} />
            </div>
            <h3 className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">{e.title}</h3>
            <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{e.category} • {branches.find((b) => b.id === e.branchId)?.city}</p>
            <div className="mt-3 flex items-center justify-between border-t border-[var(--border-color)] pt-2.5 text-[11px] text-[var(--text-secondary)]">
              <span className="flex items-center gap-1"><Calendar className="h-3 w-3" />{formatDate(e.startDate)}</span>
              <span className="font-num">{e.registeredCount}/{e.capacity} reg</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
