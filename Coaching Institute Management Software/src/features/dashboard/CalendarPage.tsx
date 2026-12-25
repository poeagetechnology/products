import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calendar as CalIcon, Clock } from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/format';

export function CalendarPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [filter, setFilter] = useState<'all' | 'class' | 'demo' | 'counselling' | 'event'>('all');

  const data = useLiveQuery(async () => {
    const [sessions, demos, counselling, events, batches, courses] = await Promise.all([
      db.classSessions.toArray(),
      db.demoClasses.toArray(),
      db.counselling.toArray(),
      db.events.toArray(),
      db.batches.toArray(),
      db.courses.toArray(),
    ]);
    return { sessions, demos, counselling, events, batches, courses };
  }, []);

  const items = useMemo(() => {
    if (!data) return [];
    const inBr = (bId: string) => branchId === 'all' || bId === branchId;
    const list: Array<{ id: string; date: string; time: string; title: string; subtitle: string; kind: 'class' | 'demo' | 'counselling' | 'event'; status: string }> = [];

    data.sessions.filter((s) => inBr(s.branchId) && s.date >= BRAND.demoReferenceDate).forEach((s) => {
      const b = data.batches.find((x) => x.id === s.batchId);
      list.push({ id: s.id, date: s.date, time: s.startTime, title: s.topicName, subtitle: b?.name ?? s.batchId, kind: 'class', status: s.status });
    });
    data.demos.filter((d) => inBr(d.branchId)).forEach((d) => {
      list.push({ id: d.id, date: d.date, time: d.startTime, title: d.title, subtitle: `${d.demoCode} • ${d.mode}`, kind: 'demo', status: d.status });
    });
    data.counselling.filter((c) => inBr(c.branchId)).forEach((c) => {
      list.push({ id: c.id, date: c.appointmentDate, time: c.startTime, title: `Counselling: ${c.studentName}`, subtitle: c.counsellor, kind: 'counselling', status: c.status });
    });
    data.events.filter((e) => inBr(e.branchId)).forEach((e) => {
      list.push({ id: e.id, date: e.startDate, time: '10:00', title: e.title, subtitle: e.venue, kind: 'event', status: e.status });
    });

    return list
      .filter((i) => filter === 'all' || i.kind === filter)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time))
      .slice(0, 60);
  }, [data, branchId, filter]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Unified Schedule & Calendar"
        description="Upcoming class sessions, demo classes, counselling appointments, and institute events."
        actions={
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'class', 'demo', 'counselling', 'event'] as const).map((k) => (
              <button
                key={k}
                onClick={() => setFilter(k)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1.5 text-xs font-medium capitalize transition-colors ${
                  filter === k
                    ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                    : 'border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {k === 'all' ? 'All' : k}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((item) => (
          <div key={item.id} className="card-surface flex flex-col justify-between p-4">
            <div>
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1 rounded bg-[var(--primary)]/10 px-2 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">
                  <CalIcon className="h-3 w-3" />
                  {item.kind}
                </span>
                <StatusBadge status={item.status} />
              </div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
              <p className="mt-0.5 text-xs text-[var(--text-secondary)]">{item.subtitle}</p>
            </div>
            <div className="mt-3 flex items-center gap-3 border-t border-[var(--border-color)] pt-2.5 text-[11px] font-medium text-[var(--text-secondary)]">
              <span>{formatDate(item.date)}</span>
              <span className="flex items-center gap-1">
                <Clock className="h-3 w-3" />
                {item.time}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
