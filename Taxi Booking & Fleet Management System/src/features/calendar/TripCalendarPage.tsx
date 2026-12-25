import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format, startOfWeek } from 'date-fns';
import { CalendarRange, Car, UserCheck, List } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDateTime } from '@/utils/format';
import { Card, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';

export function TripCalendarPage({ mode = 'bookings' }: { mode?: 'bookings' | 'fleet' }) {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [view, setView] = useState<'week' | 'driver' | 'vehicle' | 'list'>(mode === 'fleet' ? 'vehicle' : 'week');
  const [anchorDate, setAnchorDate] = useState(() => new Date());

  const data = useLiveQuery(async () => {
    const [bookings, drivers, vehicles, maintenance] = await Promise.all([
      db.bookings.toArray(),
      db.drivers.toArray(),
      db.vehicles.toArray(),
      db.maintenanceRecords.toArray(),
    ]);
    const f = <T extends { branchId?: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);
    return { bookings: f(bookings), drivers: f(drivers), vehicles: f(vehicles), maintenance: f(maintenance) };
  }, [branchId]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(anchorDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [anchorDate]);

  if (!data) {
    return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading calendar...</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'fleet' ? 'Fleet Schedule Calendar' : 'Trip Calendar & Scheduling'}
        subtitle="Weekly schedule timeline grouped by date, driver, or vehicle with maintenance block visibility."
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <div className="inline-flex rounded-md border border-border overflow-hidden text-[12px]">
              {([
                ['week', 'Week', CalendarRange],
                ['driver', 'Drivers', UserCheck],
                ['vehicle', 'Vehicles', Car],
                ['list', 'List', List],
              ] as const).map(([key, label, Icon]) => (
                <button
                  key={key}
                  onClick={() => setView(key)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 font-medium ${
                    view === key ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {label}
                </button>
              ))}
            </div>
            <button onClick={() => setAnchorDate((d) => addDays(d, -7))} className="rounded border border-border bg-card px-2.5 py-1.5 text-[12px] hover:bg-muted">← Prev</button>
            <button onClick={() => setAnchorDate(new Date())} className="rounded border border-border bg-card px-2.5 py-1.5 text-[12px] font-medium hover:bg-muted">Today</button>
            <button onClick={() => setAnchorDate((d) => addDays(d, 7))} className="rounded border border-border bg-card px-2.5 py-1.5 text-[12px] hover:bg-muted">Next →</button>
          </div>
        }
      />

      {view === 'week' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-2.5">
          {weekDays.map((day) => {
            const key = format(day, 'yyyy-MM-dd');
            const items = data.bookings.filter((b) => b.pickupDateTime.slice(0, 10) === key && b.status !== 'Cancelled');
            const isToday = key === format(new Date(), 'yyyy-MM-dd');
            return (
              <Card key={key} className={`p-2.5 min-h-[220px] ${isToday ? 'ring-2 ring-primary/60' : ''}`}>
                <div className="border-b border-border pb-1.5 mb-2 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-medium text-muted-foreground uppercase">{format(day, 'EEE')}</p>
                    <p className="font-heading text-[16px] font-bold tabular-nums">{format(day, 'dd MMM')}</p>
                  </div>
                  <span className="rounded-full bg-muted px-2 py-0.5 text-[10.5px] font-semibold tabular-nums">{items.length}</span>
                </div>
                <div className="space-y-1.5">
                  {items.slice(0, 6).map((b) => (
                    <Link
                      key={b.id}
                      to={`/bookings/${b.id}`}
                      className="block rounded-md border border-border bg-muted/40 p-1.5 hover:border-primary/50 text-[11px]"
                    >
                      <p className="font-semibold text-primary tabular-nums">{b.referenceNumber}</p>
                      <p className="truncate font-medium text-foreground">{b.pickupCity} → {b.dropCity}</p>
                      <p className="truncate text-muted-foreground">{b.assignedDriverName ?? 'Unassigned'}</p>
                    </Link>
                  ))}
                  {items.length > 6 && (
                    <p className="text-[10.5px] text-center text-muted-foreground">+{items.length - 6} more</p>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {(view === 'driver' || view === 'vehicle') && (
        <Card className="overflow-x-auto p-0">
          <table className="w-full border-collapse text-left min-w-[780px]">
            <thead className="bg-muted/60 border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
              <tr>
                <th className="p-3 sticky left-0 bg-muted/90">{view === 'driver' ? 'Driver' : 'Vehicle'}</th>
                {weekDays.map((d) => (
                  <th key={d.toISOString()} className="p-2.5 text-center">{format(d, 'EEE dd')}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[11.5px]">
              {(view === 'driver' ? data.drivers.slice(0, 18) : data.vehicles.slice(0, 18)).map((res: any) => (
                <tr key={res.id}>
                  <td className="p-2.5 font-medium sticky left-0 bg-card border-r border-border whitespace-nowrap">
                    {view === 'driver' ? res.name : `${res.vehicleIdentifier} (${res.make})`}
                  </td>
                  {weekDays.map((d) => {
                    const ds = format(d, 'yyyy-MM-dd');
                    const bk = data.bookings.find(
                      (b) =>
                        (view === 'driver' ? b.assignedDriverId === res.id : b.assignedVehicleId === res.id) &&
                        b.pickupDateTime.slice(0, 10) === ds &&
                        b.status !== 'Cancelled'
                    );
                    const maint =
                      view === 'vehicle'
                        ? data.maintenance.find((m) => m.vehicleId === res.id && m.blockVehicle && m.startDate <= ds && m.expectedCompletionDate >= ds)
                        : undefined;
                    return (
                      <td key={ds} className="p-1.5 text-center align-top">
                        {maint ? (
                          <div className="rounded bg-[#FCEBED] text-[#C63D4C] px-1.5 py-1 text-[10px] font-medium truncate">
                            Maint.
                          </div>
                        ) : bk ? (
                          <Link to={`/bookings/${bk.id}`} className="block rounded bg-[#FEF3C7] text-[#92400E] px-1.5 py-1 text-[10px] font-semibold truncate hover:opacity-80">
                            {bk.pickupCity} → {bk.dropCity}
                          </Link>
                        ) : (
                          <span className="text-muted-foreground/40">—</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {view === 'list' && (
        <Card className="p-4">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Ref</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Pickup</th>
                  <th className="py-2 pr-3">Driver</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.bookings.slice(0, 40).map((b) => (
                  <tr key={b.id}>
                    <td className="py-2 pr-3 font-medium text-primary"><Link to={`/bookings/${b.id}`}>{b.referenceNumber}</Link></td>
                    <td className="py-2 pr-3">{b.customerName}</td>
                    <td className="py-2 pr-3">{b.pickupCity} → {b.dropCity}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDateTime(b.pickupDateTime)}</td>
                    <td className="py-2 pr-3">{b.assignedDriverName ?? 'Unassigned'}</td>
                    <td className="py-2"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
