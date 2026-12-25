import { useLiveQuery } from 'dexie-react-hooks';
import { Building2 } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/format';

export function HostelPage() {
  const rooms = useLiveQuery(() => db.hostelRooms.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.hostelAllocations.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Hostel & Accommodation" description="Optional residential coaching module. Can be hidden in Settings." />
      <div className="grid gap-4 md:grid-cols-2">
        {rooms.map((r) => {
          const roomAllocs = allocations.filter((a) => a.roomId === r.id && a.status === 'Active');
          return (
            <div key={r.id} className="card-surface p-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)]"><Building2 className="h-3.5 w-3.5" />Room {r.roomNo}</span>
                  <h3 className="text-sm font-bold text-[var(--text-primary)]">{r.hostelName}</h3>
                </div>
                <StatusBadge status={r.status} />
              </div>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{r.roomType} • {formatINR(r.monthlyFeePaise)}/mo • {r.occupiedBeds}/{r.capacity} beds occupied</p>
              <div className="mt-3 space-y-1">
                {roomAllocs.map((a) => (
                  <div key={a.id} className="rounded bg-[var(--bg)] px-2.5 py-1.5 text-xs">
                    <strong>{a.bedLabel}:</strong> {students.find((s) => s.id === a.studentId)?.name ?? a.studentId}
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
