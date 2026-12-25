import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Input, Label, SelectNative } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { addISODays, formatDate, formatINR } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { GroupBooking, WaitlistEntry } from '@/types/models';
import { toast } from 'sonner';

export function GroupReservationsPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [open, setOpen] = useState(false);
  const [groupName, setGroupName] = useState('');
  const [organizerName, setOrganizerName] = useState('');
  const [category, setCategory] = useState<GroupBooking['category']>('Corporate Group');
  const [roomsBlocked, setRoomsBlocked] = useState(8);

  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.groupBookings.toArray() : await db.groupBookings.where('propertyId').equals(propertyId).toArray();
    return all.reverse();
  }, [propertyId, isAllProperties]) ?? [];

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('GRP', Number(businessDate.slice(0, 4)));
    const now = new Date().toISOString();
    const activeProp = isAllProperties ? 'prop-poeage-erode' : propertyId;
    await db.groupBookings.add({
      id: generateId(),
      referenceNumber: ref,
      propertyId: activeProp,
      groupName,
      category,
      organizerName,
      organizerPhone: '+91 90003-99999',
      organizerEmail: 'organizer@example.com',
      checkInDate: addISODays(businessDate, 7),
      checkOutDate: addISODays(businessDate, 10),
      releaseDate: addISODays(businessDate, 4),
      allocations: [],
      totalRoomsBlocked: roomsBlocked,
      totalRoomsAssigned: 0,
      totalGuests: roomsBlocked * 2,
      depositRequired: roomsBlocked * 2500,
      depositPaid: 0,
      estimatedAmount: roomsBlocked * 3200 * 3,
      billingArrangement: 'master_folio',
      status: 'confirmed',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Group booking ${ref} created`);
    setOpen(false);
    setGroupName('');
    setOrganizerName('');
  };

  const cols: SimpleColumn<GroupBooking>[] = [
    { key: 'referenceNumber', header: 'Group No.', className: 'font-mono text-[12px]' },
    { key: 'groupName', header: 'Group Name', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'organizerName', header: 'Organizer' },
    { key: 'checkInDate', header: 'Arrival', render: (g) => formatDate(g.checkInDate) },
    { key: 'checkOutDate', header: 'Departure', render: (g) => formatDate(g.checkOutDate) },
    { key: 'totalRoomsBlocked', header: 'Blocked', align: 'right' },
    { key: 'totalRoomsAssigned', header: 'Assigned', align: 'right' },
    { key: 'estimatedAmount', header: 'Est. Amount', align: 'right', render: (g) => formatINR(g.estimatedAmount) },
    { key: 'status', header: 'Status', render: (g) => <StatusBadge status={g.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Group Reservations & Room Blocks"
        description="Manage corporate groups, weddings, tours, rooming lists, and master folios."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Group Booking</Button>}
      />
      <DataTable data={rows} columns={cols} exportTitle="Group Reservations" exportFilename="poeage-groups" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Group Booking</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div className="space-y-1"><Label>Group Name</Label><Input required value={groupName} onChange={(e) => setGroupName(e.target.value)} /></div>
            <div className="space-y-1"><Label>Organizer Name</Label><Input required value={organizerName} onChange={(e) => setOrganizerName(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Category</Label>
                <SelectNative value={category} onChange={(e) => setCategory(e.target.value as GroupBooking['category'])}>
                  {['Corporate Group', 'Wedding Group', 'Tour Group', 'Conference Group', 'Family Gathering', 'Educational Group'].map((c) => <option key={c}>{c}</option>)}
                </SelectNative>
              </div>
              <div className="space-y-1"><Label>Rooms Blocked</Label><Input type="number" min={2} max={40} value={roomsBlocked} onChange={(e) => setRoomsBlocked(Number(e.target.value))} /></div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Create Group</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function WaitlistPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.waitlist.toArray() : await db.waitlist.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];
  const roomTypes = useLiveQuery(() => db.roomTypes.toArray(), []) ?? [];

  const cols: SimpleColumn<WaitlistEntry>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'guestName', header: 'Guest' },
    { key: 'roomTypeId', header: 'Requested Type', render: (w) => roomTypes.find((t) => t.id === w.roomTypeId)?.name ?? '—' },
    { key: 'checkInDate', header: 'Check-in', render: (w) => formatDate(w.checkInDate) },
    { key: 'checkOutDate', header: 'Check-out', render: (w) => formatDate(w.checkOutDate) },
    { key: 'priority', header: 'Priority', render: (w) => <StatusBadge status={w.priority} /> },
    { key: 'status', header: 'Status', render: (w) => <StatusBadge status={w.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Reservation Waitlist" description="Guests waiting for room availability during peak dates." />
      <DataTable data={rows} columns={cols} exportTitle="Waitlist" exportFilename="poeage-waitlist" />
    </div>
  );
}
