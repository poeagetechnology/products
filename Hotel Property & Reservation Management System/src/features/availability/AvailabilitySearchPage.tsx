import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, BedDouble, Users, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { getAvailableRoomCount, calculateNightlyRates } from '@/domain/calculations/hospitality';
import { PageHeader, EmptyState } from '@/components/shared/PagePrimitives';
import { Button, Card, CardContent, Input, Label, SelectNative, Badge } from '@/components/ui/primitives';
import { addISODays, calcNights, formatINR } from '@/utils/format';

export function AvailabilitySearchPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [checkIn, setCheckIn] = useState(businessDate);
  const [checkOut, setCheckOut] = useState(addISODays(businessDate, 2));
  const [adults, setAdults] = useState(2);
  const [children, setChildren] = useState(0);
  const [roomsCount, setRoomsCount] = useState(1);
  const [ratePlanCode, setRatePlanCode] = useState('BAR');

  const activePropId = isAllProperties ? 'prop-poeage-erode' : propertyId;
  const nights = calcNights(checkIn, checkOut);

  const data = useLiveQuery(async () => {
    const [roomTypes, rooms, reservations, blocks, ratePlans, seasonalRates, settings] = await Promise.all([
      db.roomTypes.where('propertyId').equals(activePropId).toArray(),
      db.rooms.where('propertyId').equals(activePropId).toArray(),
      db.reservations.where('propertyId').equals(activePropId).toArray(),
      db.roomBlocks.where('propertyId').equals(activePropId).toArray(),
      db.ratePlans.where('propertyId').equals(activePropId).toArray(),
      db.seasonalRates.where('propertyId').equals(activePropId).toArray(),
      db.settings.get('default'),
    ]);
    return { roomTypes, rooms, reservations, blocks, ratePlans, seasonalRates, taxRate: settings?.defaultTaxRate ?? 12 };
  }, [activePropId]);

  const results = useMemo(() => {
    if (!data || nights <= 0) return [];
    const rp = data.ratePlans.find((r) => r.code === ratePlanCode) ?? data.ratePlans[0];
    return data.roomTypes
      .filter((rt) => rt.status === 'active')
      .map((rt) => {
        const avail = getAvailableRoomCount(rt.id, checkIn, checkOut, data.rooms, data.reservations, data.blocks);
        const pricing = calculateNightlyRates(rt, rp, data.seasonalRates, checkIn, checkOut, adults, data.taxRate);
        const fitsCapacity = adults + children <= rt.maxOccupancy;
        return {
          roomType: rt,
          ratePlan: rp,
          ...avail,
          ...pricing,
          fitsCapacity,
          bookable: avail.availableCount >= roomsCount && fitsCapacity,
        };
      });
  }, [data, checkIn, checkOut, adults, children, roomsCount, ratePlanCode, nights]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Room Availability Search"
        description="Real-time inventory check across room types, seasonal rates, and active reservations."
      />

      <Card>
        <CardContent className="p-4 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 items-end">
          <div className="space-y-1.5">
            <Label htmlFor="avail-in">Check-in</Label>
            <Input id="avail-in" type="date" value={checkIn} onChange={(e) => setCheckIn(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avail-out">Check-out</Label>
            <Input id="avail-out" type="date" value={checkOut} onChange={(e) => setCheckOut(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avail-adults">Adults</Label>
            <Input id="avail-adults" type="number" min={1} max={6} value={adults} onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avail-children">Children</Label>
            <Input id="avail-children" type="number" min={0} max={4} value={children} onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avail-rooms">Rooms</Label>
            <Input id="avail-rooms" type="number" min={1} max={10} value={roomsCount} onChange={(e) => setRoomsCount(Math.max(1, Number(e.target.value)))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="avail-plan">Rate Plan</Label>
            <SelectNative id="avail-plan" value={ratePlanCode} onChange={(e) => setRatePlanCode(e.target.value)}>
              {data?.ratePlans.map((rp) => (
                <option key={rp.id} value={rp.code}>{rp.name}</option>
              ))}
            </SelectNative>
          </div>
        </CardContent>
      </Card>

      {nights <= 0 ? (
        <EmptyState icon={Search} title="Select valid stay dates" description="Check-out date must be later than check-in date." />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {results.map((r) => (
            <Card key={r.roomType.id} className="flex flex-col overflow-hidden">
              <div className="h-1.5" style={{ backgroundColor: r.roomType.color }} />
              <CardContent className="p-4 flex flex-col flex-1 gap-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-heading text-[16px] font-semibold text-foreground">{r.roomType.name}</h3>
                    <p className="text-[11.5px] text-muted-foreground">{r.roomType.bedConfiguration}</p>
                  </div>
                  <Badge variant={r.availableCount >= roomsCount ? 'success' : 'danger'}>
                    {r.availableCount} / {r.totalRooms} avail
                  </Badge>
                </div>

                <div className="flex items-center gap-3 text-[12px] text-muted-foreground">
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> Max {r.roomType.maxOccupancy}</span>
                  <span className="inline-flex items-center gap-1"><BedDouble className="h-3.5 w-3.5" /> {nights} night{nights > 1 ? 's' : ''}</span>
                </div>

                <div className="rounded-lg bg-surface-secondary/70 p-3 space-y-1 text-[12px]">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Avg. Nightly Rate</span>
                    <span className="tabular-nums font-medium">{formatINR(r.subtotal / nights)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax ({data?.taxRate ?? 12}%)</span>
                    <span className="tabular-nums">{formatINR(r.taxAmount * roomsCount)}</span>
                  </div>
                  <div className="flex justify-between pt-1 border-t border-border text-[13.5px] font-semibold text-foreground">
                    <span>Estimated Total</span>
                    <span className="tabular-nums">{formatINR(r.totalAmount * roomsCount)}</span>
                  </div>
                </div>

                <div className="mt-auto pt-1">
                  <Button
                    className="w-full"
                    size="sm"
                    disabled={!r.bookable}
                    onClick={() =>
                      navigate(
                        `/reservations/new?roomTypeId=${r.roomType.id}&checkIn=${checkIn}&checkOut=${checkOut}&adults=${adults}&children=${children}&ratePlanId=${r.ratePlan?.id ?? ''}`
                      )
                    }
                  >
                    {r.bookable ? (
                      <>Reserve Now <ArrowRight className="h-3.5 w-3.5" /></>
                    ) : !r.fitsCapacity ? (
                      'Exceeds Room Capacity'
                    ) : (
                      'Insufficient Rooms'
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
