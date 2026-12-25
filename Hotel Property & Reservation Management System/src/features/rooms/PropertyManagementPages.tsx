import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeftRight } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { roomTransferWorkflow } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, CardContent, CardHeader, CardTitle, Label, SelectNative, Textarea } from '@/components/ui/primitives';
import { formatDateTime, formatINR } from '@/utils/format';
import type { Property, Room, RoomTransfer, RoomType } from '@/types/models';
import { toast } from 'sonner';

export function RoomDirectoryPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rooms = useLiveQuery(async () => {
    const all = isAllProperties ? await db.rooms.toArray() : await db.rooms.where('propertyId').equals(propertyId).toArray();
    return all.sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));
  }, [propertyId, isAllProperties]) ?? [];
  const roomTypes = useLiveQuery(() => db.roomTypes.toArray(), []) ?? [];

  const cols: SimpleColumn<Room>[] = [
    { key: 'roomNumber', header: 'Room No.', className: 'font-semibold tabular-nums' },
    { key: 'floorNumber', header: 'Floor', render: (r) => `Floor ${r.floorNumber}` },
    { key: 'roomTypeId', header: 'Room Type', render: (r) => roomTypes.find((t) => t.id === r.roomTypeId)?.name ?? '—' },
    { key: 'bedConfiguration', header: 'Bed Config' },
    { key: 'maxOccupancy', header: 'Max Occ', align: 'right' },
    { key: 'viewCategory', header: 'View' },
    { key: 'housekeepingStatus', header: 'Housekeeping', render: (r) => <StatusBadge status={r.housekeepingStatus} /> },
    { key: 'maintenanceStatus', header: 'Maintenance', render: (r) => <StatusBadge status={r.maintenanceStatus} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Room Directory" description="Complete physical room inventory with attributes, capacities, and operational states." />
      <DataTable data={rooms} columns={cols} exportTitle="Room Directory" exportFilename="poeage-rooms" />
    </div>
  );
}

export function RoomTypesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.roomTypes.toArray() : await db.roomTypes.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<RoomType>[] = [
    { key: 'code', header: 'Code', className: 'font-mono font-semibold' },
    { key: 'name', header: 'Room Type' },
    { key: 'bedConfiguration', header: 'Bed Config' },
    { key: 'defaultOccupancy', header: 'Default Occ', align: 'right' },
    { key: 'maxOccupancy', header: 'Max Occ', align: 'right' },
    { key: 'baseRate', header: 'Base Rate', align: 'right', render: (r) => formatINR(r.baseRate) },
    { key: 'extraGuestRate', header: 'Extra Guest', align: 'right', render: (r) => formatINR(r.extraGuestRate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Room Type Catalogue" description="Configured accommodation categories and illustrative nightly base tariffs (INR)." />
      <DataTable data={rows} columns={cols} exportTitle="Room Types" exportFilename="poeage-room-types" />
    </div>
  );
}

export function FloorsBuildingsPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [buildings, floors, rooms] = await Promise.all([db.buildings.toArray(), db.floors.toArray(), db.rooms.toArray()]);
    return { buildings: scope(buildings), floors: scope(floors), rooms: scope(rooms) };
  }, [propertyId, isAllProperties]);

  return (
    <div className="space-y-4">
      <PageHeader title="Floors & Buildings" description="Structural property hierarchy grouping floors and rooms." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {(data?.buildings ?? []).map((b) => (
          <Card key={b.id}>
            <CardHeader>
              <CardTitle>{b.name} ({b.code})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {(data?.floors ?? []).filter((f) => f.buildingId === b.id).map((f) => {
                const count = (data?.rooms ?? []).filter((r) => r.floorId === f.id).length;
                return (
                  <div key={f.id} className="flex items-center justify-between rounded-lg bg-surface-secondary px-3 py-2 text-[13px]">
                    <span className="font-medium">{f.name} (Floor {f.floorNumber})</span>
                    <span className="tabular-nums text-muted-foreground">{count} rooms</span>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function PropertiesPage() {
  const props = useLiveQuery(() => db.properties.toArray(), []) ?? [];
  const cols: SimpleColumn<Property>[] = [
    { key: 'code', header: 'Code', className: 'font-mono font-semibold' },
    { key: 'name', header: 'Property Name', className: 'font-medium' },
    { key: 'city', header: 'Location', render: (p) => `${p.city}, ${p.state}` },
    { key: 'propertyType', header: 'Type' },
    { key: 'totalRooms', header: 'Rooms', align: 'right' },
    { key: 'businessDate', header: 'Business Date', className: 'tabular-nums' },
    { key: 'managerName', header: 'Manager' },
    { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Property Directory" description="Fictional hotel properties inside Poeage Hotels & Resorts — Demo." />
      <DataTable data={props} columns={cols} exportTitle="Properties Directory" exportFilename="poeage-properties" />
    </div>
  );
}

export function RoomTransfersPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const [stayId, setStayId] = useState('');
  const [toRoomId, setToRoomId] = useState('');
  const [reason, setReason] = useState<RoomTransfer['reason']>('Guest Preference');
  const [notes, setNotes] = useState('');

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [stays, rooms, transfers] = await Promise.all([
      db.stays.toArray(),
      db.rooms.toArray(),
      db.roomTransfers.toArray(),
    ]);
    const activeStays = scope(stays).filter((s) => s.status === 'active');
    const occupiedIds = new Set(activeStays.map((s) => s.roomId));
    return {
      activeStays,
      availableRooms: scope(rooms).filter((r) => r.maintenanceStatus === 'operational' && !occupiedIds.has(r.id)),
      transfers: scope(transfers).reverse(),
    };
  }, [propertyId, isAllProperties]);

  const effectiveStayId = stayId || data?.activeStays[0]?.id || '';
  const effectiveToRoomId = toRoomId || data?.availableRooms[0]?.id || '';

  const handleTransfer = async () => {
    if (!effectiveStayId || !effectiveToRoomId) {
      toast.error('Select an active stay and destination room.');
      return;
    }
    try {
      const tr = await roomTransferWorkflow({ stayId: effectiveStayId, toRoomId: effectiveToRoomId, reason, notes });
      toast.success(`Transferred ${tr.guestName} from ${tr.fromRoomNumber} → ${tr.toRoomNumber}. Turnover task created.`);
      setNotes('');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Room transfer failed.');
    }
  };

  const cols: SimpleColumn<RoomTransfer>[] = [
    { key: 'guestName', header: 'Guest' },
    { key: 'fromRoomNumber', header: 'From Room', className: 'tabular-nums' },
    { key: 'toRoomNumber', header: 'To Room', className: 'tabular-nums font-semibold' },
    { key: 'reason', header: 'Reason' },
    { key: 'transferDate', header: 'Date/Time', render: (t) => formatDateTime(t.transferDate) },
    { key: 'authorizedBy', header: 'Authorized By' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Room Transfers" description="Atomically relocate in-house guests, preserve folio links, and queue housekeeping turnover." />
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><ArrowLeftRight className="h-4 w-4 text-primary" /> Execute Room Transfer</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
          <div className="space-y-1.5">
            <Label>Active Stay</Label>
            <SelectNative value={effectiveStayId} onChange={(e) => setStayId(e.target.value)}>
              {data?.activeStays.map((s) => <option key={s.id} value={s.id}>Rm {s.roomNumber} — {s.guestName}</option>)}
            </SelectNative>
          </div>
          <div className="space-y-1.5">
            <Label>Destination Room</Label>
            <SelectNative value={effectiveToRoomId} onChange={(e) => setToRoomId(e.target.value)}>
              {data?.availableRooms.map((r) => <option key={r.id} value={r.id}>Room {r.roomNumber} (Fl {r.floorNumber})</option>)}
            </SelectNative>
          </div>
          <div className="space-y-1.5">
            <Label>Reason</Label>
            <SelectNative value={reason} onChange={(e) => setReason(e.target.value as RoomTransfer['reason'])}>
              {['Guest Preference', 'Room Upgrade', 'Maintenance Request', 'Administrative Reassignment', 'Room Category Change'].map((r) => <option key={r}>{r}</option>)}
            </SelectNative>
          </div>
          <Button onClick={handleTransfer}>Transfer Guest</Button>
          <div className="md:col-span-4 space-y-1">
            <Label>Administrative Notes</Label>
            <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} className="min-h-[54px]" placeholder="Optional transfer remarks…" />
          </div>
        </CardContent>
      </Card>
      <DataTable data={data?.transfers ?? []} columns={cols} exportTitle="Room Transfer History" exportFilename="poeage-room-transfers" />
    </div>
  );
}
