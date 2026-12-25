import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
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
import { ChevronLeft, ChevronRight, Plus, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, todayISO } from '@/utils/format';
import { isHoldActive } from '@/domain/calculations';
import { cn } from '@/utils/cn';

export const BookingCalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [hallFilter, setHallFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'month' | 'agenda'>('month');
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [halls, bookings, holds, specialDates, maint] = await Promise.all([
      db.halls.toArray(),
      db.bookings.toArray(),
      db.bookingHolds.toArray(),
      db.specialDates.toArray(),
      db.maintenanceRecords.toArray(),
    ]);
    return { halls, bookings, holds, specialDates, maint };
  }, []);

  const days = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth));
    const end = endOfWeek(endOfMonth(currentMonth));
    return eachDayOfInterval({ start, end });
  }, [currentMonth]);

  if (!data) return null;

  const filterHall = (hid: string) => hallFilter === 'all' || hid === hallFilter;
  const bookings = data.bookings.filter((b) => filterHall(b.hallId) && b.status !== 'Cancelled');
  const holds = data.holds.filter((h) => filterHall(h.hallId) && isHoldActive(h));
  const maint = data.maint.filter((m) => filterHall(m.hallId) && m.blocksAvailability && !['Completed', 'Cancelled'].includes(m.status));

  const monthStr = format(currentMonth, 'yyyy-MM');
  const agendaItems = bookings
    .filter((b) => b.functionDate.startsWith(monthStr))
    .sort((a, b) => a.functionDate.localeCompare(b.functionDate));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Booking Calendar"
        description="Unified schedule for confirmed weddings, tentative holds, maintenance blocks and configured special dates."
        actions={
          <>
            <Select value={hallFilter} onChange={(e) => setHallFilter(e.target.value)} className="w-48">
              <option value="all">All Halls</option>
              {data.halls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            <div className="flex rounded-[7px] border border-border overflow-hidden">
              <button
                type="button"
                onClick={() => setViewMode('month')}
                className={cn('px-3 h-9 text-xs font-medium', viewMode === 'month' ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-surface-secondary')}
              >
                Month
              </button>
              <button
                type="button"
                onClick={() => setViewMode('agenda')}
                className={cn('px-3 h-9 text-xs font-medium border-l border-border', viewMode === 'agenda' ? 'bg-primary text-primary-foreground' : 'bg-surface hover:bg-surface-secondary')}
              >
                Agenda
              </button>
            </div>
            <Button variant="outline" onClick={() => window.print()} className="no-print">
              <Printer className="w-4 h-4" /> Print
            </Button>
            <Button onClick={() => navigate('/bookings/new')}>
              <Plus className="w-4 h-4" /> New Booking
            </Button>
          </>
        }
      />

      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} aria-label="Previous month">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <h2 className="text-lg font-bold min-w-[160px] text-center">{format(currentMonth, 'MMMM yyyy')}</h2>
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} aria-label="Next month">
              <ChevronRight className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="sm" onClick={() => setCurrentMonth(new Date())}>
              Today
            </Button>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-foreground-secondary">
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-primary" /> Confirmed</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-warning" /> Tentative Hold</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-danger" /> Maintenance</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded bg-gold" /> Special Date (Demo)</span>
          </div>
        </div>

        {viewMode === 'month' ? (
          <div className="overflow-x-auto">
            <div className="grid grid-cols-7 min-w-[720px] border-t border-l border-border">
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} className="px-2 py-2 text-center text-[11px] font-semibold uppercase tracking-wider bg-surface-secondary border-r border-b border-border text-foreground-secondary">
                  {d}
                </div>
              ))}
              {days.map((day) => {
                const ds = format(day, 'yyyy-MM-dd');
                const dayBookings = bookings.filter((b) => b.functionDate === ds);
                const dayHolds = holds.filter((h) => h.functionDate === ds);
                const dayMaint = maint.filter((m) => m.scheduledDate === ds);
                const special = data.specialDates.find((s) => s.date === ds);
                const inMonth = isSameMonth(day, currentMonth);
                return (
                  <div
                    key={ds}
                    className={cn(
                      'min-h-[108px] p-1.5 border-r border-b border-border flex flex-col gap-1',
                      !inMonth && 'opacity-45 bg-surface-secondary/30',
                      special && 'bg-gold-bg/40',
                      ds === today && 'ring-2 ring-inset ring-primary/40'
                    )}
                  >
                    <div className="flex items-center justify-between">
                      <span className={cn('text-xs font-semibold', ds === today ? 'text-primary font-bold' : 'text-foreground-secondary')}>
                        {format(day, 'd')}
                      </span>
                      <button
                        type="button"
                        onClick={() => navigate(`/bookings/new?date=${ds}${hallFilter !== 'all' ? `&hallId=${hallFilter}` : ''}`)}
                        className="text-[10px] text-muted hover:text-primary px-1 rounded"
                        title={`Add booking on ${formatDate(ds)}`}
                      >
                        +
                      </button>
                    </div>
                    {special && (
                      <div className="text-[9px] font-semibold text-gold truncate" title={special.label}>
                        ★ {special.label}
                      </div>
                    )}
                    {dayBookings.slice(0, 2).map((b) => (
                      <button
                        key={b.id}
                        type="button"
                        onClick={() => navigate(`/bookings/${b.id}`)}
                        className="w-full text-left px-1.5 py-1 rounded bg-primary/12 border border-primary/30 text-[10px] font-medium text-primary truncate hover:bg-primary/20"
                        title={`${b.refNo} — ${b.functionName} (${b.status})`}
                      >
                        {b.functionName}
                      </button>
                    ))}
                    {dayBookings.length > 2 && (
                      <div className="text-[9px] text-muted font-medium px-1">+{dayBookings.length - 2} more</div>
                    )}
                    {dayHolds.slice(0, 1).map((h) => (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => navigate('/bookings/tentative')}
                        className="w-full text-left px-1.5 py-0.5 rounded bg-warning/15 border border-warning/35 text-[10px] text-warning truncate"
                      >
                        Hold: {h.customerName}
                      </button>
                    ))}
                    {dayMaint.map((m) => (
                      <div key={m.id} className="px-1.5 py-0.5 rounded bg-danger/15 border border-danger/35 text-[10px] text-danger truncate">
                        Maint: {m.category}
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {agendaItems.length === 0 ? (
              <div className="py-10 text-center text-sm text-muted">No bookings scheduled for {format(currentMonth, 'MMMM yyyy')}.</div>
            ) : (
              agendaItems.map((b) => {
                const hall = data.halls.find((h) => h.id === b.hallId);
                return (
                  <div
                    key={b.id}
                    onClick={() => navigate(`/bookings/${b.id}`)}
                    className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-surface-secondary/50 px-2 rounded cursor-pointer"
                  >
                    <div>
                      <div className="text-sm font-bold text-foreground">
                        {formatDate(b.functionDate)} — {b.functionName}
                      </div>
                      <div className="text-xs text-muted">
                        {b.refNo} • {b.customerName} • {hall?.name} • {b.session} • {b.expectedGuests} guests
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-semibold tabular-nums">{formatINR(b.totalPaise)}</span>
                      <StatusBadge status={b.status} />
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </Card>
    </div>
  );
};
