import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import type { Amenity, AmenityBooking, EventBooking, EventVenue } from '@/types/models';

export function AmenitiesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const amenities = useLiveQuery(async () => isAllProperties ? db.amenities.toArray() : db.amenities.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const bookings = useLiveQuery(async () => isAllProperties ? db.amenityBookings.toArray() : db.amenityBookings.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];

  const bCols: SimpleColumn<AmenityBooking>[] = [
    { key: 'referenceNumber', header: 'Ref', className: 'font-mono text-[12px]' },
    { key: 'amenityName', header: 'Service' },
    { key: 'guestName', header: 'Guest' },
    { key: 'roomNumber', header: 'Room' },
    { key: 'bookingDate', header: 'Date', render: (b) => formatDate(b.bookingDate) },
    { key: 'startTime', header: 'Time' },
    { key: 'amount', header: 'Charge', align: 'right', render: (b) => b.amount > 0 ? formatINR(b.amount) : 'Complimentary' },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Guest Amenities & Activities" description="Spa slots, pool, fitness centre, business boardroom, and simulated transport." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {amenities.map((a: Amenity) => (
          <Card key={a.id}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-[14.5px]">{a.name}</CardTitle>
                <Badge variant={a.complimentary ? 'success' : 'champagne'}>
                  {a.complimentary ? 'Complimentary' : formatINR(a.price)}
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="text-[12px] text-muted-foreground">
              {a.category} • {a.durationMinutes} min • Cap {a.capacity}
            </CardContent>
          </Card>
        ))}
      </div>
      <DataTable data={bookings} columns={bCols} exportTitle="Amenity Bookings" exportFilename="poeage-amenities" />
    </div>
  );
}

export function EventsPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const venues = useLiveQuery(async () => isAllProperties ? db.eventVenues.toArray() : db.eventVenues.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const bookings = useLiveQuery(async () => isAllProperties ? db.eventBookings.toArray() : db.eventBookings.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<EventBooking>[] = [
    { key: 'referenceNumber', header: 'Event Ref', className: 'font-mono text-[12px]' },
    { key: 'eventName', header: 'Event Name', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'venueName', header: 'Venue' },
    { key: 'eventDate', header: 'Date', render: (e) => formatDate(e.eventDate) },
    { key: 'expectedAttendees', header: 'Guests', align: 'right' },
    { key: 'totalAmount', header: 'Total', align: 'right', render: (e) => formatINR(e.totalAmount) },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Banquets & Events" description="Manage banquet halls, conferences, weddings, estimates, and venue conflict prevention." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {venues.map((v: EventVenue) => (
          <Card key={v.id}>
            <CardHeader className="pb-2"><CardTitle>{v.name}</CardTitle></CardHeader>
            <CardContent className="text-[12.5px] space-y-1 text-muted-foreground">
              <div>Capacity: <strong className="text-foreground">{v.capacity}</strong> • {v.setupCategory}</div>
              <div>Daily Rate: <strong className="text-foreground tabular-nums">{formatINR(v.dailyRate)}</strong></div>
            </CardContent>
          </Card>
        ))}
      </div>
      <DataTable data={bookings} columns={cols} exportTitle="Event Bookings" exportFilename="poeage-events" />
    </div>
  );
}
