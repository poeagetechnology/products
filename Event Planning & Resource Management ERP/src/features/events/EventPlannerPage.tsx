import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/utils/format';

export function EventPlannerPage({ mode = 'planner' }: { mode?: 'planner' | 'timeline' }) {
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const milestones = useLiveQuery(() => db.eventMilestones.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.eventTasks.toArray(), []) ?? [];
  const [selectedEventId, setSelectedEventId] = useState<string>('evt-01');

  const evt = events.find((e) => e.id === selectedEventId) ?? events[0];
  const evtMilestones = milestones.filter((m) => m.eventId === evt?.id);
  const evtTasks = tasks.filter((t) => t.eventId === evt?.id);

  return (
    <div className="space-y-5">
      <PageHeader
        title={mode === 'timeline' ? 'Event Timeline & Gantt Planner' : 'Event Planner & Milestones'}
        description="Track operational milestones, phase progression and relative task schedules."
        actions={
          <select
            value={evt?.id || ''}
            onChange={(e) => setSelectedEventId(e.target.value)}
            aria-label="Select event"
            className="h-9 rounded-btn border border-border bg-card px-3 text-xs text-foreground"
          >
            {events.slice(0, 20).map((e) => <option key={e.id} value={e.id}>{e.refNumber} — {e.name}</option>)}
          </select>
        }
      />

      {mode === 'planner' ? (
        <SectionCard title={evt?.name || 'Event Milestones'} subtitle={`${evtMilestones.length} milestones`}>
          <div className="space-y-3">
            {evtMilestones.map((m) => (
              <div key={m.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-border p-3.5">
                <div>
                  <div className="text-xs font-semibold text-foreground">{m.title}</div>
                  <div className="text-[11px] text-muted-foreground">{m.phase} · Due {formatDate(m.dueDate)}</div>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={m.priority} showIcon={false} />
                  <StatusBadge status={m.status} />
                </div>
              </div>
            ))}
          </div>
        </SectionCard>
      ) : (
        <SectionCard title="Visual Timeline (Gantt Bars)" subtitle={evt ? `${evt.name} — Event date ${formatDate(evt.startDate)}` : ''}>
          <div className="space-y-3">
            {evtTasks.map((t, idx) => {
              const offset = Math.min(72, idx * 7);
              const width = Math.max(18, 28 - (idx % 3) * 4);
              return (
                <div key={t.id} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 text-xs">
                  <div className="sm:col-span-4 truncate font-medium text-foreground">{t.title}</div>
                  <div className="sm:col-span-6 h-7 rounded bg-secondary/70 relative overflow-hidden">
                    <div
                      className={`h-full rounded flex items-center px-2 text-[10px] font-medium text-white ${
                        t.status === 'Completed' ? 'bg-emerald-600' : t.status === 'Blocked' ? 'bg-red-600' : 'bg-indigo-600'
                      }`}
                      style={{ marginLeft: `${offset}%`, width: `${width}%` }}
                    >
                      {t.progress}%
                    </div>
                  </div>
                  <div className="sm:col-span-2 text-right text-[11px] text-muted-foreground tabular-nums">{formatDate(t.dueDate)}</div>
                </div>
              );
            })}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
