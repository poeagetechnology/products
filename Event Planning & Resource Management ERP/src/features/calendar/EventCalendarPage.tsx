import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  startOfMonth, endOfMonth, startOfWeek, endOfWeek, eachDayOfInterval,
  format, isSameMonth, isSameDay, addMonths, subMonths, parseISO,
} from 'date-fns';
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { formatDate } from '@/utils/format';

export function EventCalendarPage() {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState<'month' | 'agenda'>('month');
  const [statusFilter, setStatusFilter] = useState('ALL');

  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray(), []) ?? [];

  const filtered = useMemo(
    () =>
      events.filter((e) => {
        if (e.status === 'Archived') return false;
        if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
        return true;
      }),
    [events, statusFilter],
  );

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(cursor));
    const end = endOfWeek(endOfMonth(cursor));
    return eachDayOfInterval({ start, end });
  }, [cursor]);

  const sortedAgenda = useMemo(
    () => [...filtered].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()),
    [filtered],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Event Calendar & Master Schedule"
        description="Unified month and agenda view across confirmed, tentative, live and completed events."
        actions={
          <button type="button" onClick={() => navigate('/events?create=1')} className={btnPrimary}>
            <Plus className="h-4 w-4" /> Schedule Event
          </button>
        }
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setCursor(subMonths(cursor, 1))} className={btnSecondary} aria-label="Previous month">
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[150px] text-center font-heading text-base font-semibold text-foreground">
            {format(cursor, 'MMMM yyyy')}
          </span>
          <button type="button" onClick={() => setCursor(addMonths(cursor, 1))} className={btnSecondary} aria-label="Next month">
            <ChevronRight className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => setCursor(new Date())} className={btnSecondary}>Today</button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="h-9 rounded-btn border border-border bg-card px-2.5 text-xs text-foreground"
          >
            <option value="ALL">All Statuses</option>
            {['Live', 'Ready', 'Setup in Progress', 'Confirmed', 'Planning', 'Tentative', 'Completed', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <div className="inline-flex rounded-btn border border-border bg-card p-0.5">
            {(['month', 'agenda'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded px-3 py-1 text-xs font-medium capitalize ${view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </div>

      {view === 'month' ? (
        <div className="overflow-x-auto rounded-card border border-border bg-card shadow-card">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 border-b border-border bg-secondary/60 text-center text-xs font-semibold text-muted-foreground">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="py-2">{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 divide-x divide-y divide-border">
              {monthDays.map((day) => {
                const dayEvents = filtered.filter((e) => {
                  const s = parseISO(e.startDate);
                  const en = parseISO(e.endDate);
                  return isSameDay(day, s) || isSameDay(day, en) || (day >= s && day <= en);
                });
                const isToday = isSameDay(day, new Date());
                return (
                  <div
                    key={day.toISOString()}
                    className={`min-h-[104px] p-1.5 ${!isSameMonth(day, cursor) ? 'bg-secondary/30 opacity-60' : ''}`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <span
                        className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                          isToday ? 'bg-primary text-primary-foreground font-bold' : 'text-foreground'
                        }`}
                      >
                        {format(day, 'd')}
                      </span>
                    </div>
                    <div className="space-y-1">
                      {dayEvents.slice(0, 3).map((evt) => (
                        <button
                          key={evt.id}
                          type="button"
                          onClick={() => navigate(`/events/${evt.id}`)}
                          className={`block w-full truncate rounded px-1.5 py-0.5 text-left text-[10px] font-medium transition-opacity hover:opacity-85 ${
                            evt.status === 'Live'
                              ? 'bg-indigo-600 text-white'
                              : evt.status === 'Cancelled'
                                ? 'bg-red-100 text-red-800 dark:bg-red-950 dark:text-red-300 line-through'
                                : evt.status === 'Completed'
                                  ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                                  : 'bg-indigo-50 text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200'
                          }`}
                        >
                          {evt.name}
                        </button>
                      ))}
                      {dayEvents.length > 3 && (
                        <div className="px-1 text-[10px] text-muted-foreground">+{dayEvents.length - 3} more</div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <SectionCard title="Chronological Event Agenda" subtitle={`${sortedAgenda.length} scheduled records`}>
          <div className="divide-y divide-border">
            {sortedAgenda.map((evt) => (
              <button
                key={evt.id}
                type="button"
                onClick={() => navigate(`/events/${evt.id}`)}
                className="flex w-full flex-col gap-2 py-3 text-left sm:flex-row sm:items-center sm:justify-between hover:bg-secondary/40 px-2 rounded"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">{evt.refNumber}</span>
                    <span className="text-sm font-semibold text-foreground">{evt.name}</span>
                    <StatusBadge status={evt.status} />
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(evt.startDate)} – {formatDate(evt.endDate)}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" /> {venues.find((v) => v.id === evt.venueId)?.name || evt.city}</span>
                  </div>
                </div>
                <span className="text-xs text-primary font-medium shrink-0">Open Workspace →</span>
              </button>
            ))}
          </div>
        </SectionCard>
      )}
    </div>
  );
}
