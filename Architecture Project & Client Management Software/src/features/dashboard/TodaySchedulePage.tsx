import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { format } from 'date-fns';
import { db } from '@/database/db';
import { Badge, Card, PageHeader } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';

export const TodaySchedulePage: React.FC = () => {
  const today = format(new Date(), 'yyyy-MM-dd');
  const consultations = useLiveQuery(() => db.consultations.toArray(), []) ?? [];
  const visits = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const meetings = useLiveQuery(() => db.coordinationMeetings.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];

  const todayEvents = [
    ...consultations.filter((c) => c.date === today || c.status === 'Scheduled').slice(0, 5).map((c) => ({
      time: c.startTime,
      date: c.date,
      type: 'Consultation',
      title: `${c.clientName} — ${c.consultationType}`,
      location: c.location,
      person: c.assignedArchitectName,
      status: c.status,
    })),
    ...visits.filter((v) => v.scheduledDate === today || v.status === 'Scheduled').slice(0, 5).map((v) => ({
      time: v.startTime,
      date: v.scheduledDate,
      type: 'Site Visit',
      title: `${v.projectName} — ${v.purpose}`,
      location: 'Project Site',
      person: v.assignedArchitect,
      status: v.status,
    })),
    ...meetings.filter((m) => m.date === today || m.status === 'Scheduled').slice(0, 4).map((m) => ({
      time: m.startTime,
      date: m.date,
      type: 'Meeting',
      title: m.title,
      location: m.location,
      person: m.chairperson,
      status: m.status,
    })),
  ].sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Today's Schedule"
        subtitle={`Upcoming consultations, site visits, coordination meetings, and due deliverables for ${format(new Date(), 'dd MMMM yyyy')}.`}
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <h3 className="text-sm font-semibold mb-3">Scheduled Events</h3>
          <div className="divide-y divide-[var(--border)]">
            {todayEvents.map((ev, idx) => (
              <div key={idx} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="flex items-start gap-3">
                  <div className="font-mono-tech text-xs px-2 py-1 rounded bg-[var(--surface-alt)] border border-[var(--border)] shrink-0">
                    {formatDate(ev.date, 'dd MMM')} · {ev.time}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="accent">{ev.type}</Badge>
                      <span className="text-xs font-semibold">{ev.title}</span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      {ev.location} · {ev.person}
                    </div>
                  </div>
                </div>
                <Badge variant="status">{ev.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-3">Priority Studio Tasks</h3>
          <div className="divide-y divide-[var(--border)]">
            {tasks
              .filter((t) => t.status !== 'Completed')
              .slice(0, 8)
              .map((t) => (
                <div key={t.id} className="py-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium truncate">{t.title}</span>
                    <Badge variant="status">{t.priority}</Badge>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {t.projectName} · Due {formatDate(t.dueDate, 'dd MMM')}
                  </div>
                </div>
              ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
