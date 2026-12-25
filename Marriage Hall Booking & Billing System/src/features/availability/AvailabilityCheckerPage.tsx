import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Building2, CalendarCheck, Car, BedDouble, Users } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, Input, Label, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, todayISO } from '@/utils/format';
import { checkHallAvailability, resolveBaseRate } from '@/domain/calculations';
import type { BookingSession } from '@/types/models';

export const AvailabilityCheckerPage: React.FC = () => {
  const navigate = useNavigate();
  const [date, setDate] = useState(todayISO());
  const [session, setSession] = useState<BookingSession>('Full Day');
  const [minGuests, setMinGuests] = useState(300);
  const [minRooms, setMinRooms] = useState(0);
  const [acOnly, setAcOnly] = useState(false);

  const data = useLiveQuery(async () => {
    const [halls, bookings, holds, maintenance, tariffs, specialDates] = await Promise.all([
      db.halls.toArray(),
      db.bookings.toArray(),
      db.bookingHolds.toArray(),
      db.maintenanceRecords.toArray(),
      db.hallTariffs.toArray(),
      db.specialDates.toArray(),
    ]);
    return { halls, bookings, holds, maintenance, tariffs, specialDates };
  }, []);

  const results = useMemo(() => {
    if (!data) return [];
    const intervalStart = session === 'Evening Session' ? `${date}T15:00:00` : `${date}T06:00:00`;
    const intervalEnd = session === 'Morning Session' ? `${date}T14:00:00` : `${date}T23:55:00`;

    return data.halls
      .filter((h) => h.status !== 'Archived')
      .filter((h) => !acOnly || h.airConditioned)
      .filter((h) => h.seatingCapacity >= minGuests)
      .filter((h) => h.guestRoomCount >= minRooms)
      .map((hall) => {
        const conflict = checkHallAvailability({
          hallId: hall.id,
          intervalStart,
          intervalEnd,
          bookings: data.bookings,
          holds: data.holds,
          maintenance: data.maintenance,
        });
        const rate = resolveBaseRate({
          hallId: hall.id,
          hallBaseRentalPaise: hall.baseRentalPaise,
          date,
          session,
          specialDates: data.specialDates,
          tariffs: data.tariffs,
        });
        return { hall, conflict, rate };
      });
  }, [data, date, session, minGuests, minRooms, acOnly]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hall Availability Checker"
        description="Real-time interval conflict detection including setup and cleaning buffers across all halls."
      />

      <Card className="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 items-end">
          <div>
            <Label htmlFor="av-date">Function Date</Label>
            <Input id="av-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div>
            <Label htmlFor="av-session">Session</Label>
            <Select id="av-session" value={session} onChange={(e) => setSession(e.target.value as BookingSession)}>
              <option value="Full Day">Full Day</option>
              <option value="Morning Session">Morning Session</option>
              <option value="Evening Session">Evening Session</option>
              <option value="Half Day">Half Day</option>
              <option value="Multi-Day">Multi-Day</option>
            </Select>
          </div>
          <div>
            <Label htmlFor="av-guests">Expected Guests</Label>
            <Input id="av-guests" type="number" min={50} step={50} value={minGuests} onChange={(e) => setMinGuests(Number(e.target.value) || 0)} />
          </div>
          <div>
            <Label htmlFor="av-rooms">Min Guest Rooms</Label>
            <Input id="av-rooms" type="number" min={0} max={20} value={minRooms} onChange={(e) => setMinRooms(Number(e.target.value) || 0)} />
          </div>
          <label className="flex items-center gap-2 h-9 text-sm text-foreground cursor-pointer">
            <input type="checkbox" checked={acOnly} onChange={(e) => setAcOnly(e.target.checked)} className="rounded" />
            Air-Conditioned Only
          </label>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {results.length === 0 ? (
          <Card className="p-8 col-span-full text-center text-sm text-muted">
            No marriage halls match your capacity and filter criteria. Try reducing the minimum guest count.
          </Card>
        ) : (
          results.map(({ hall, conflict, rate }) => (
            <Card key={hall.id} className="p-5 flex flex-col justify-between gap-4">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-muted">{hall.refNo}</div>
                    <h3 className="text-base font-bold text-foreground">{hall.name}</h3>
                    <div className="text-xs text-foreground-secondary">{hall.location} • {hall.category}</div>
                  </div>
                  <StatusBadge status={conflict.status} />
                </div>

                <div className="grid grid-cols-3 gap-2 mt-4 text-xs">
                  <div className="p-2 rounded bg-surface-secondary/70">
                    <div className="text-muted flex items-center gap-1"><Users className="w-3 h-3" /> Seating</div>
                    <div className="font-bold mt-0.5">{hall.seatingCapacity}</div>
                  </div>
                  <div className="p-2 rounded bg-surface-secondary/70">
                    <div className="text-muted flex items-center gap-1"><BedDouble className="w-3 h-3" /> Rooms</div>
                    <div className="font-bold mt-0.5">{hall.guestRoomCount}</div>
                  </div>
                  <div className="p-2 rounded bg-surface-secondary/70">
                    <div className="text-muted flex items-center gap-1"><Car className="w-3 h-3" /> Parking</div>
                    <div className="font-bold mt-0.5">{hall.parkingCapacity}</div>
                  </div>
                </div>

                <div className="mt-3 p-3 rounded-[8px] bg-gold-bg/60 border border-border/70">
                  <div className="text-[11px] text-muted">{rate.source}</div>
                  <div className="text-lg font-bold text-primary tabular-nums mt-0.5">
                    {formatINR(rate.baseAmountPaise)}{' '}
                    <span className="text-xs font-normal text-muted">+ {rate.taxPercent}% demo tax</span>
                  </div>
                </div>

                {conflict.hasConflict && (
                  <div className="mt-2 text-[11px] text-danger">
                    Conflicts:{' '}
                    {[...conflict.conflictingBookingRefs, ...conflict.conflictingHoldRefs, ...conflict.conflictingMaintenanceRefs].join(', ')}
                  </div>
                )}
              </div>

              <div className="flex gap-2">
                {!conflict.hasConflict ? (
                  <Button
                    className="flex-1"
                    onClick={() => navigate(`/bookings/new?hallId=${hall.id}&date=${date}&session=${encodeURIComponent(session)}`)}
                  >
                    <CalendarCheck className="w-4 h-4" /> Book for {formatDate(date)}
                  </Button>
                ) : (
                  <Button variant="outline" className="flex-1" onClick={() => navigate('/booking-calendar')}>
                    <Building2 className="w-4 h-4" /> View Calendar
                  </Button>
                )}
              </div>
            </Card>
          ))
        )}
      </div>
    </div>
  );
};
