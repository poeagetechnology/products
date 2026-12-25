import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { DoorOpen } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';

export function ClassroomsPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const rooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const filtered = useMemo(() => rooms.filter((r) => branchId === 'all' || r.branchId === branchId), [rooms, branchId]);

  return (
    <div className="space-y-4">
      <PageHeader title="Classrooms & Resources" description="Manage physical classrooms, smart rooms, labs, seating capacity, and equipment availability." />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {filtered.map((r) => (
          <div key={r.id} className="card-surface p-4">
            <div className="flex items-start justify-between">
              <span className="inline-flex items-center gap-1.5 font-num text-xs font-bold text-[var(--primary)]"><DoorOpen className="h-3.5 w-3.5" />{r.code}</span>
              <StatusBadge status={r.status} />
            </div>
            <h3 className="mt-1.5 text-sm font-semibold text-[var(--text-primary)]">{r.name}</h3>
            <p className="text-[11px] text-[var(--text-secondary)]">{branches.find((b) => b.id === r.branchId)?.city} • {r.floor} • {r.capacity} seats</p>
            <div className="mt-2.5 flex flex-wrap gap-1">
              {r.facilities.map((f) => (
                <span key={f} className="rounded bg-[var(--bg)] px-1.5 py-0.5 text-[10px] text-[var(--text-secondary)]">{f}</span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
