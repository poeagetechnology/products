import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, CardContent, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { cn } from '@/utils/cn';
import { formatDate } from '@/utils/format';

interface CalEvent {
  id: string;
  date: string;
  title: string;
  type: 'Departure' | 'Booking' | 'Follow-up' | 'Payment Due';
  link: string;
  status: string;
}

export const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const [cursor, setCursor] = useState(new Date());
  const [view, setView] = useState<'month' | 'list'>('month');
  const [typeFilter, setTypeFilter] = useState<string>('all');

  const data = useLiveQuery(async () => {
    const [departures, bookings, followUps, installments] = await Promise.all([
      db.departures.toArray(),
      db.bookings.toArray(),
      db.followUps.toArray(),
      db.installments.toArray(),
    ]);
    return { departures, bookings, followUps, installments };
  }, []);

  const events = useMemo<CalEvent[]>(() => {
    if (!data) return [];
    const list: CalEvent[] = [];
    data.departures.forEach((d) =>
      list.push({
        id: `d-${d.id}`,
        date: d.departureDate,
        title: `${d.destinationName} (${d.confirmedTravelers}/${d.totalCapacity})`,
        type: 'Departure',
        link: '/departures',
        status: d.status,
      }),
    );
    data.bookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) =>
        list.push({
          id: `b-${b.id}`,
          date: b.departureDate,
          title: `${b.referenceNumber} · ${b.customerName}`,
          type: 'Booking',
          link: '/bookings',
          status: b.status,
        }),
      );
    data.followUps
      .filter((f) => ['Scheduled', 'Due', 'Overdue'].includes(f.status))
      .forEach((f) =>
        list.push({
          id: `f-${f.id}`,
          date: f.followUpDate,
          title: `Follow-up: ${f.customerName}`,
          type: 'Follow-up',
          link: '/follow-ups',
          status: f.status,
        }),
      );
    data.installments
      .filter((i) => i.status !== 'Paid')
      .forEach((i) =>
        list.push({
          id: `i-${i.id}`,
          date: i.dueDate,
          title: `Due: ${i.bookingRef} (${i.label})`,
          type: 'Payment Due',
          link: '/finance/installments',
          status: i.status,
        }),
      );
    return typeFilter === 'all' ? list : list.filter((e) => e.type === typeFilter);
  }, [data, typeFilter]);

  const monthStart = startOfMonth(cursor);
  const gridDays = eachDayOfInterval({
    start: startOfWeek(monthStart),
    end: endOfWeek(endOfMonth(monthStart)),
  });

  const badgeTone: Record<CalEvent['type'], string> = {
    Departure: 'bg-primary/15 text-primary border-primary/25',
    Booking: 'bg-success/15 text-success border-success/25',
    'Follow-up': 'bg-info/15 text-info border-info/25',
    'Payment Due': 'bg-accent/15 text-accent border-accent/30',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tour Departure & Operations Calendar"
        subtitle="Unified schedule of fixed group departures, customized bookings, follow-ups, and payment deadlines."
        actions={
          <>
            <Select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="w-40">
              <option value="all">All Categories</option>
              <option value="Departure">Departures</option>
              <option value="Booking">Bookings</option>
              <option value="Follow-up">Follow-ups</option>
              <option value="Payment Due">Payment Due</option>
            </Select>
            <Button variant={view === 'month' ? 'primary' : 'outline'} size="sm" onClick={() => setView('month')}>
              Month
            </Button>
            <Button variant={view === 'list' ? 'primary' : 'outline'} size="sm" onClick={() => setView('list')}>
              List
            </Button>
          </>
        }
      />

      <Card>
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <Button variant="outline" size="sm" onClick={() => setCursor(subMonths(cursor, 1))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <div className="font-heading text-base font-semibold">{format(cursor, 'MMMM yyyy')}</div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setCursor(new Date())}>Today</Button>
            <Button variant="outline" size="sm" onClick={() => setCursor(addMonths(cursor, 1))}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <CardContent className="p-3 overflow-x-auto">
          {view === 'month' ? (
            <div className="min-w-[700px]">
              <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[11px] font-semibold uppercase text-muted-foreground">
                {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                  <div key={d} className="py-1">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {gridDays.map((day) => {
                  const iso = format(day, 'yyyy-MM-dd');
                  const dayEvents = events.filter((e) => e.date === iso);
                  return (
                    <div
                      key={iso}
                      className={cn(
                        'min-h-[96px] rounded-lg border border-border p-1.5',
                        !isSameMonth(day, cursor) && 'opacity-45 bg-surface-secondary/30',
                      )}
                    >
                      <div className="text-[11px] font-semibold text-muted-foreground tabular-nums mb-1">
                        {format(day, 'd')}
                      </div>
                      <div className="space-y-1">
                        {dayEvents.slice(0, 3).map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => navigate(ev.link)}
                            className={cn(
                              'w-full truncate rounded border px-1.5 py-0.5 text-left text-[10px] font-medium hover:opacity-80',
                              badgeTone[ev.type],
                            )}
                            title={`${ev.type}: ${ev.title}`}
                          >
                            {ev.title}
                          </button>
                        ))}
                        {dayEvents.length > 3 && (
                          <div className="text-[10px] text-subtle-foreground px-1">+{dayEvents.length - 3} more</div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {events
                .filter((e) => e.date.startsWith(format(cursor, 'yyyy-MM')))
                .sort((a, b) => a.date.localeCompare(b.date))
                .map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => navigate(ev.link)}
                    className="flex w-full items-center justify-between gap-3 px-3 py-2.5 text-left hover:bg-surface-secondary/40 text-xs"
                  >
                    <div>
                      <span className="font-semibold text-primary tabular-nums mr-2">{formatDate(ev.date)}</span>
                      <span className="font-medium text-foreground">{ev.title}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={cn('rounded border px-2 py-0.5 text-[10px] font-medium', badgeTone[ev.type])}>
                        {ev.type}
                      </span>
                      <StatusBadge status={ev.status} />
                    </div>
                  </button>
                ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};
