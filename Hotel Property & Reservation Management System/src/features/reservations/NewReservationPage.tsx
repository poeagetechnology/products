import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { calculateNightlyRates, getAvailableRoomCount } from '@/domain/calculations/hospitality';
import { createReservationWorkflow } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, SelectNative, Textarea } from '@/components/ui/primitives';
import { addISODays, calcNights, formatINR } from '@/utils/format';
import type { BookingSource } from '@/types/models';
import { toast } from 'sonner';

const SOURCES: BookingSource[] = [
  'Direct Reservation',
  'Walk-in',
  'Phone Enquiry — Demo',
  'Website Enquiry — Demo',
  'Travel Agent',
  'Corporate Booking',
  'Online Travel Agency — Simulated',
];

export function NewReservationPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const activePropId = isAllProperties ? 'prop-poeage-erode' : propertyId;

  const [guestId, setGuestId] = useState('');
  const [roomTypeId, setRoomTypeId] = useState(searchParams.get('roomTypeId') ?? '');
  const [assignedRoomId, setAssignedRoomId] = useState(searchParams.get('roomId') ?? '');
  const [ratePlanId, setRatePlanId] = useState(searchParams.get('ratePlanId') ?? '');
  const [checkInDate, setCheckInDate] = useState(searchParams.get('checkIn') ?? businessDate);
  const [checkOutDate, setCheckOutDate] = useState(searchParams.get('checkOut') ?? addISODays(businessDate, 2));
  const [expectedArrivalTime, setExpectedArrivalTime] = useState('14:00');
  const [adults, setAdults] = useState(Number(searchParams.get('adults') ?? 2));
  const [children, setChildren] = useState(Number(searchParams.get('children') ?? 0));
  const [bookingSource, setBookingSource] = useState<BookingSource>('Direct Reservation');
  const [depositAmount, setDepositAmount] = useState(0);
  const [specialRequests, setSpecialRequests] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const data = useLiveQuery(async () => {
    const [guests, roomTypes, rooms, reservations, blocks, ratePlans, seasonalRates, settings] = await Promise.all([
      db.guests.orderBy('fullName').toArray(),
      db.roomTypes.where('propertyId').equals(activePropId).toArray(),
      db.rooms.where('propertyId').equals(activePropId).toArray(),
      db.reservations.where('propertyId').equals(activePropId).toArray(),
      db.roomBlocks.where('propertyId').equals(activePropId).toArray(),
      db.ratePlans.where('propertyId').equals(activePropId).toArray(),
      db.seasonalRates.where('propertyId').equals(activePropId).toArray(),
      db.settings.get('default'),
    ]);
    return { guests, roomTypes, rooms, reservations, blocks, ratePlans, seasonalRates, taxRate: settings?.defaultTaxRate ?? 12 };
  }, [activePropId]);

  const effectiveRoomTypeId = roomTypeId || data?.roomTypes[0]?.id || '';
  const effectiveRatePlanId = ratePlanId || data?.ratePlans[0]?.id || '';
  const effectiveGuestId = guestId || data?.guests[0]?.id || '';

  const preview = useMemo(() => {
    if (!data || !effectiveRoomTypeId) return null;
    const rt = data.roomTypes.find((t) => t.id === effectiveRoomTypeId);
    const rp = data.ratePlans.find((r) => r.id === effectiveRatePlanId);
    if (!rt) return null;
    const avail = getAvailableRoomCount(rt.id, checkInDate, checkOutDate, data.rooms, data.reservations, data.blocks);
    const pricing = calculateNightlyRates(rt, rp, data.seasonalRates, checkInDate, checkOutDate, adults, data.taxRate);
    const availableRooms = data.rooms.filter((rm) => avail.availableRoomIds.includes(rm.id));
    return { rt, rp, avail, pricing, availableRooms };
  }, [data, effectiveRoomTypeId, effectiveRatePlanId, checkInDate, checkOutDate, adults]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!effectiveGuestId || !effectiveRoomTypeId || !effectiveRatePlanId) {
      toast.error('Please select guest, room type, and rate plan.');
      return;
    }
    if (calcNights(checkInDate, checkOutDate) <= 0) {
      toast.error('Check-out date must be later than check-in date.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await createReservationWorkflow({
        propertyId: activePropId,
        guestId: effectiveGuestId,
        roomTypeId: effectiveRoomTypeId,
        assignedRoomId: assignedRoomId || undefined,
        ratePlanId: effectiveRatePlanId,
        checkInDate,
        checkOutDate,
        expectedArrivalTime,
        adults,
        children,
        bookingSource,
        depositAmount,
        specialRequests,
        notes,
      });
      toast.success(`Reservation ${created.referenceNumber} confirmed!`);
      navigate('/reservations');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to create reservation.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="New Reservation"
        description="Create a validated booking with real-time availability checks and nightly rate breakdown."
        actions={
          <Button variant="outline" size="sm" onClick={() => navigate('/reservations')}>
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Reservations
          </Button>
        }
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle>Reservation Details</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="res-guest">Guest</Label>
              <SelectNative id="res-guest" value={effectiveGuestId} onChange={(e) => setGuestId(e.target.value)}>
                {data?.guests.map((g) => (
                  <option key={g.id} value={g.id}>{g.fullName} ({g.referenceNumber} — {g.city})</option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-in">Arrival Date</Label>
              <Input id="res-in" type="date" value={checkInDate} onChange={(e) => setCheckInDate(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-out">Departure Date</Label>
              <Input id="res-out" type="date" value={checkOutDate} onChange={(e) => setCheckOutDate(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-rt">Room Type</Label>
              <SelectNative
                id="res-rt"
                value={effectiveRoomTypeId}
                onChange={(e) => {
                  setRoomTypeId(e.target.value);
                  setAssignedRoomId('');
                }}
              >
                {data?.roomTypes.map((rt) => (
                  <option key={rt.id} value={rt.id}>{rt.name} ({formatINR(rt.baseRate)}/night)</option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-room">Assign Specific Room (Optional)</Label>
              <SelectNative id="res-room" value={assignedRoomId} onChange={(e) => setAssignedRoomId(e.target.value)}>
                <option value="">Assign later</option>
                {preview?.availableRooms.map((rm) => (
                  <option key={rm.id} value={rm.id}>Room {rm.roomNumber} (Floor {rm.floorNumber})</option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-rp">Rate Plan</Label>
              <SelectNative id="res-rp" value={effectiveRatePlanId} onChange={(e) => setRatePlanId(e.target.value)}>
                {data?.ratePlans.map((rp) => (
                  <option key={rp.id} value={rp.id}>{rp.name} — {rp.mealPlan}</option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-src">Booking Source</Label>
              <SelectNative id="res-src" value={bookingSource} onChange={(e) => setBookingSource(e.target.value as BookingSource)}>
                {SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </SelectNative>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-adults">Adults</Label>
              <Input id="res-adults" type="number" min={1} max={6} value={adults} onChange={(e) => setAdults(Math.max(1, Number(e.target.value)))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-children">Children</Label>
              <Input id="res-children" type="number" min={0} max={4} value={children} onChange={(e) => setChildren(Math.max(0, Number(e.target.value)))} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-arr-time">Expected Arrival Time</Label>
              <Input id="res-arr-time" type="time" value={expectedArrivalTime} onChange={(e) => setExpectedArrivalTime(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="res-dep">Deposit Amount (Demo INR)</Label>
              <Input id="res-dep" type="number" min={0} value={depositAmount} onChange={(e) => setDepositAmount(Math.max(0, Number(e.target.value)))} />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="res-req">Special Requests</Label>
              <Textarea id="res-req" value={specialRequests} onChange={(e) => setSpecialRequests(e.target.value)} placeholder="e.g., High floor, early check-in, extra pillow" />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label htmlFor="res-notes">Administrative Notes</Label>
              <Textarea id="res-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Internal front office notes…" />
            </div>
          </CardContent>
        </Card>

        <Card className="h-fit">
          <CardHeader><CardTitle>Rate &amp; Availability Summary</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-[13px]">
            {preview ? (
              <>
                <div className="rounded-lg border border-border bg-surface-secondary/60 p-3 flex items-center justify-between">
                  <span className="text-muted-foreground">Available Inventory</span>
                  <span className={`font-semibold tabular-nums ${preview.avail.availableCount > 0 ? 'text-success' : 'text-destructive'}`}>
                    {preview.avail.availableCount} / {preview.avail.totalRooms} rooms
                  </span>
                </div>
                <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                  {preview.pricing.nightlyRates.map((n) => (
                    <div key={n.date} className="flex justify-between text-[12px] border-b border-border/50 pb-1">
                      <span className="text-muted-foreground tabular-nums">{n.date}</span>
                      <span className="font-medium tabular-nums">{formatINR(n.effectiveRate)}</span>
                    </div>
                  ))}
                </div>
                <div className="space-y-1.5 pt-2 border-t border-border">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal ({preview.pricing.nights} nights)</span>
                    <span className="tabular-nums">{formatINR(preview.pricing.subtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax ({data?.taxRate ?? 12}%)</span>
                    <span className="tabular-nums">{formatINR(preview.pricing.taxAmount)}</span>
                  </div>
                  <div className="flex justify-between text-[15px] font-semibold text-foreground pt-1 border-t border-border">
                    <span>Estimated Total</span>
                    <span className="tabular-nums">{formatINR(preview.pricing.totalAmount)}</span>
                  </div>
                </div>
                <Button type="submit" className="w-full" disabled={submitting || preview.avail.availableCount <= 0}>
                  <CheckCircle2 className="h-4 w-4" />
                  {submitting ? 'Confirming…' : 'Confirm Reservation'}
                </Button>
              </>
            ) : (
              <p className="text-muted-foreground">Select valid stay dates to view pricing.</p>
            )}
          </CardContent>
        </Card>
      </form>
    </div>
  );
}
