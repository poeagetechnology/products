import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, endOfMonth, format, startOfMonth, startOfWeek } from 'date-fns';
import { CalendarPlus, ChevronLeft, ChevronRight, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, PageHeader, Select } from '@/components/ui/primitives';
import { formatDuration, formatINR, formatTime, todayISO } from '@/utils/format';

export const CalendarPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedBranchId } = useAppStore();
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [view, setView] = useState<'day' | 'week' | 'month' | 'staff' | 'station' | 'agenda'>('day');
  const [statusFilter, setStatusFilter] = useState('All');

  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const stations = useLiveQuery(() => db.serviceStations.toArray(), []) ?? [];
  const bridalTrials = useLiveQuery(() => db.bridalTrials.toArray(), []) ?? [];

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const stMap = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations]);

  const filteredApts = useMemo(() => {
    return appointments.filter((a) => {
      if (selectedBranchId !== 'all' && a.branchId !== selectedBranchId) return false;
      if (statusFilter !== 'All' && a.status !== statusFilter) return false;
      return true;
    });
  }, [appointments, selectedBranchId, statusFilter]);

  const shiftDate = (delta: number) => {
    const d = new Date(selectedDate + 'T00:00:00');
    setSelectedDate(format(addDays(d, delta), 'yyyy-MM-dd'));
  };

  const dayApts = useMemo(
    () => filteredApts.filter((a) => a.date === selectedDate).sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [filteredApts, selectedDate],
  );

  const dayTrials = useMemo(
    () => bridalTrials.filter((t) => t.date === selectedDate && (selectedBranchId === 'all' || t.branchId === selectedBranchId)),
    [bridalTrials, selectedDate, selectedBranchId],
  );

  const weekDays = useMemo(() => {
    const start = startOfWeek(new Date(selectedDate + 'T00:00:00'), { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => format(addDays(start, i), 'yyyy-MM-dd'));
  }, [selectedDate]);

  const monthDays = useMemo(() => {
    const d = new Date(selectedDate + 'T00:00:00');
    const start = startOfWeek(startOfMonth(d), { weekStartsOn: 1 });
    const end = endOfMonth(d);
    const days: string[] = [];
    let cur = start;
    while (cur <= end || days.length % 7 !== 0) {
      days.push(format(cur, 'yyyy-MM-dd'));
      cur = addDays(cur, 1);
    }
    return days;
  }, [selectedDate]);

  const activeStaff = useMemo(
    () => employees.filter((e) => (selectedBranchId === 'all' || e.branchId === selectedBranchId) && e.status === 'Active').slice(0, 8),
    [employees, selectedBranchId],
  );

  const activeStations = useMemo(
    () => stations.filter((s) => selectedBranchId === 'all' || s.branchId === selectedBranchId).slice(0, 8),
    [stations, selectedBranchId],
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Master Appointment Calendar"
        description="Unified scheduling view across beauticians, service stations, bridal trials, and studio bookings."
        actions={
          <>
            <Button variant="outline" onClick={() => window.print()} className="no-print">
              <Printer className="h-4 w-4" /> Print Schedule
            </Button>
            <Button onClick={() => navigate('/appointments/new')} className="no-print">
              <CalendarPlus className="h-4 w-4" /> New Appointment
            </Button>
          </>
        }
      />

      <Card className="p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between no-print">
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => shiftDate(view === 'month' ? -30 : view === 'week' ? -7 : -1)}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-8 rounded-lg border border-border bg-card px-2.5 text-xs font-medium text-text"
          />
          <Button variant="outline" size="sm" onClick={() => shiftDate(view === 'month' ? 30 : view === 'week' ? 7 : 1)}>
            <ChevronRight className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="sm" onClick={() => setSelectedDate(todayISO())}>
            Today
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-40 text-xs">
            <option value="All">All Statuses</option>
            {['Requested', 'Tentative', 'Confirmed', 'Arrived', 'In Service', 'Completed', 'Cancelled'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </Select>
          <div className="flex rounded-lg border border-border bg-surface p-0.5">
            {(['day', 'week', 'month', 'staff', 'station', 'agenda'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium capitalize cursor-pointer transition-colors ${
                  view === v ? 'bg-card text-primary shadow-xs' : 'text-text-secondary hover:text-text'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {view === 'day' && (
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-bold text-text">
            Schedule for {format(new Date(selectedDate + 'T00:00:00'), 'EEEE, dd/MM/yyyy')} ({dayApts.length} appointments, {dayTrials.length} trials)
          </h2>
          {dayApts.length === 0 && dayTrials.length === 0 ? (
            <p className="py-10 text-center text-sm text-text-muted">No appointments scheduled for the selected date.</p>
          ) : (
            <div className="space-y-2.5">
              {dayApts.map((a) => (
                <div
                  key={a.id}
                  onClick={() => navigate(`/appointments/${a.id}`)}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border bg-surface/35 p-3.5 hover:border-primary/40 cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-card border border-border px-3 py-1.5 text-center min-w-[90px]">
                      <p className="text-xs font-bold tabular-nums">{formatTime(a.startTime)}</p>
                      <p className="text-[10px] text-text-muted">to {formatTime(a.endTime)}</p>
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text">
                        {custMap.get(a.customerId)?.name ?? 'Customer'}{' '}
                        <span className="font-mono text-xs text-text-muted">{a.ref}</span>
                      </p>
                      <p className="text-xs text-text-secondary">
                        Beautician: {empMap.get(a.primaryBeauticianId)?.name ?? '—'} • Station:{' '}
                        {a.primaryStationId ? stMap.get(a.primaryStationId)?.name ?? '—' : '—'} •{' '}
                        {formatDuration(a.totalDurationMin)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold tabular-nums">{formatINR(a.estimatedTotalPaise)}</span>
                    <Badge>{a.status}</Badge>
                  </div>
                </div>
              ))}
              {dayTrials.map((t) => (
                <div
                  key={t.id}
                  onClick={() => navigate('/bridal-trials')}
                  className="flex items-center justify-between rounded-xl border border-lavender/40 bg-lavender/8 p-3.5 cursor-pointer"
                >
                  <div>
                    <p className="text-sm font-semibold text-text">
                      Bridal Trial — {custMap.get(t.customerId)?.name ?? 'Bride'} ({formatTime(t.startTime)})
                    </p>
                    <p className="text-xs text-text-secondary">
                      Artist: {empMap.get(t.artistId)?.name ?? '—'} • {t.styleReference}
                    </p>
                  </div>
                  <Badge tone="lavender">{t.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {view === 'week' && (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-7">
          {weekDays.map((d) => {
            const list = filteredApts.filter((a) => a.date === d).sort((a, b) => a.startTime.localeCompare(b.startTime));
            return (
              <Card key={d} className={`p-3 min-h-[180px] ${d === todayISO() ? 'border-primary/60' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setView('day');
                  }}
                  className="mb-2 text-left w-full cursor-pointer"
                >
                  <p className="text-xs font-bold text-text">{format(new Date(d + 'T00:00:00'), 'EEE dd/MM')}</p>
                  <p className="text-[10px] text-text-muted">{list.length} bookings</p>
                </button>
                <div className="space-y-1.5">
                  {list.slice(0, 5).map((a) => (
                    <div
                      key={a.id}
                      onClick={() => navigate(`/appointments/${a.id}`)}
                      className="rounded-lg bg-soft-accent p-2 text-[11px] hover:bg-primary/15 cursor-pointer"
                    >
                      <p className="font-semibold text-primary tabular-nums">{formatTime(a.startTime)}</p>
                      <p className="truncate font-medium text-text">{custMap.get(a.customerId)?.name}</p>
                    </div>
                  ))}
                  {list.length > 5 && <p className="text-[10px] text-text-muted">+{list.length - 5} more</p>}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'month' && (
        <Card className="p-4">
          <div className="grid grid-cols-7 gap-1 mb-2 text-center text-xs font-semibold text-text-muted">
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((h) => (
              <div key={h}>{h}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {monthDays.map((d) => {
              const count = filteredApts.filter((a) => a.date === d).length;
              const isToday = d === todayISO();
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => {
                    setSelectedDate(d);
                    setView('day');
                  }}
                  className={`rounded-lg border p-2 text-left min-h-[72px] transition-colors cursor-pointer hover:border-primary/50 ${
                    isToday ? 'border-primary bg-soft-accent/60' : 'border-border bg-card'
                  }`}
                >
                  <p className={`text-xs font-semibold ${isToday ? 'text-primary' : 'text-text'}`}>
                    {d.slice(8, 10)}
                  </p>
                  {count > 0 && (
                    <span className="mt-1 inline-block rounded-full bg-primary/12 px-2 py-0.5 text-[10px] font-semibold text-primary">
                      {count} apt{count > 1 ? 's' : ''}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </Card>
      )}

      {view === 'staff' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {activeStaff.map((emp) => {
            const list = dayApts.filter((a) => a.primaryBeauticianId === emp.id);
            return (
              <Card key={emp.id} className="p-4">
                <p className="text-sm font-bold text-text">{emp.name}</p>
                <p className="text-xs text-text-muted mb-3">{emp.designation}</p>
                <div className="space-y-2">
                  {list.length === 0 ? (
                    <p className="text-xs text-text-muted italic">Open all day</p>
                  ) : (
                    list.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => navigate(`/appointments/${a.id}`)}
                        className="rounded-lg border border-border p-2.5 text-xs hover:border-primary/40 cursor-pointer"
                      >
                        <p className="font-semibold tabular-nums">{formatTime(a.startTime)} – {formatTime(a.endTime)}</p>
                        <p className="text-text-secondary">{custMap.get(a.customerId)?.name}</p>
                        <Badge className="mt-1">{a.status}</Badge>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'station' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {activeStations.map((st) => {
            const list = dayApts.filter((a) => a.primaryStationId === st.id);
            return (
              <Card key={st.id} className="p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <p className="text-sm font-bold text-text">{st.name}</p>
                    <p className="text-xs text-text-muted">{st.category}</p>
                  </div>
                  <Badge>{st.status}</Badge>
                </div>
                <div className="space-y-2">
                  {list.length === 0 ? (
                    <p className="text-xs text-text-muted italic">No reservations today</p>
                  ) : (
                    list.map((a) => (
                      <div
                        key={a.id}
                        onClick={() => navigate(`/appointments/${a.id}`)}
                        className="rounded-lg border border-border p-2.5 text-xs cursor-pointer"
                      >
                        <p className="font-semibold tabular-nums">{formatTime(a.startTime)} – {formatTime(a.endTime)}</p>
                        <p className="text-text-secondary">{custMap.get(a.customerId)?.name}</p>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {view === 'agenda' && (
        <Card className="p-4 divide-y divide-border">
          {filteredApts
            .filter((a) => a.date >= selectedDate)
            .sort((a, b) => `${a.date}${a.startTime}`.localeCompare(`${b.date}${b.startTime}`))
            .slice(0, 25)
            .map((a) => (
              <div
                key={a.id}
                onClick={() => navigate(`/appointments/${a.id}`)}
                className="flex items-center justify-between py-3 px-2 hover:bg-soft-accent/30 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-text">
                    {a.date} • {formatTime(a.startTime)} — {custMap.get(a.customerId)?.name}
                  </p>
                  <p className="text-xs text-text-muted">
                    {a.ref} • {empMap.get(a.primaryBeauticianId)?.name}
                  </p>
                </div>
                <Badge>{a.status}</Badge>
              </div>
            ))}
        </Card>
      )}
    </div>
  );
};
