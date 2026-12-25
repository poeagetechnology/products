import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { LayoutGrid, List, Wrench, Sparkles, CheckCircle2, DoorOpen } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { deriveRoomStatus } from '@/domain/calculations/hospitality';
import { logActivity } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button, Card, SelectNative, Badge } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { generateId } from '@/utils/id';
import type { DerivedRoomStatus, Room, Stay, Reservation, RoomBlock } from '@/types/models';
import { toast } from 'sonner';

interface DerivedRoomEntry {
  id: string;
  room: Room;
  roomNumber: string;
  floorNumber: number;
  roomTypeName: string;
  status: DerivedRoomStatus;
  housekeepingStatus: string;
  activeStay?: Stay;
  arrivalReservation?: Reservation;
  activeBlock?: RoomBlock;
}

const CARD_STYLE: Record<DerivedRoomStatus, string> = {
  vacant_clean: 'border-success/35 bg-success/5 hover:border-success',
  vacant_dirty: 'border-warning/40 bg-warning/8 hover:border-warning',
  occupied: 'border-info/35 bg-info/6 hover:border-info',
  reserved: 'border-champagne/50 bg-champagne/10 hover:border-champagne',
  cleaning: 'border-warning/40 bg-warning/8 hover:border-warning',
  inspection_pending: 'border-info/35 bg-info/8 hover:border-info',
  out_of_order: 'border-destructive/40 bg-destructive/8 hover:border-destructive',
  out_of_service: 'border-border bg-muted/60 hover:border-foreground/30',
};

export function RoomStatusBoardPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [floorFilter, setFloorFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [selected, setSelected] = useState<DerivedRoomEntry | null>(null);

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(arr: T[]) =>
      isAllProperties ? arr : arr.filter((x) => x.propertyId === propertyId);
    const [rooms, roomTypes, stays, reservations, blocks] = await Promise.all([
      db.rooms.toArray(),
      db.roomTypes.toArray(),
      db.stays.toArray(),
      db.reservations.toArray(),
      db.roomBlocks.toArray(),
    ]);
    return {
      rooms: scope(rooms).filter((r) => r.status === 'active').sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
      roomTypes: scope(roomTypes),
      stays: scope(stays).filter((s) => s.status === 'active'),
      reservations: scope(reservations),
      blocks: scope(blocks).filter((b) => b.status === 'active'),
    };
  }, [propertyId, isAllProperties]);

  const entries = useMemo<DerivedRoomEntry[]>(() => {
    if (!data) return [];
    return data.rooms.map((room) => {
      const rt = data.roomTypes.find((t) => t.id === room.roomTypeId);
      const derived = deriveRoomStatus(room, data.stays, data.reservations, data.blocks, businessDate);
      return {
        id: room.id,
        room,
        roomNumber: room.roomNumber,
        floorNumber: room.floorNumber,
        roomTypeName: rt?.name ?? 'Room',
        status: derived.status,
        housekeepingStatus: room.housekeepingStatus,
        activeStay: derived.activeStay,
        arrivalReservation: derived.arrivalReservation,
        activeBlock: derived.activeBlock,
      };
    });
  }, [data, businessDate]);

  const filtered = entries.filter((e) => {
    if (floorFilter !== 'all' && String(e.floorNumber) !== floorFilter) return false;
    if (statusFilter !== 'all' && e.status !== statusFilter) return false;
    if (typeFilter !== 'all' && e.room.roomTypeId !== typeFilter) return false;
    return true;
  });

  const handleRequestCleaning = async (entry: DerivedRoomEntry) => {
    const now = new Date().toISOString();
    const ref = await nextReference('HK', Number(businessDate.slice(0, 4)));
    await db.rooms.update(entry.room.id, { housekeepingStatus: 'dirty', updatedAt: now });
    await db.housekeepingTasks.add({
      id: generateId(),
      referenceNumber: ref,
      propertyId: entry.room.propertyId,
      roomId: entry.room.id,
      roomNumber: entry.roomNumber,
      floorNumber: entry.floorNumber,
      category: entry.activeStay ? 'Stayover Service' : 'General Cleaning',
      priority: 'high',
      scheduledDate: businessDate,
      dueTime: '15:00',
      checklist: ['Change linen', 'Sanitize bathroom', 'Restock amenities'],
      status: 'pending',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      propertyId: entry.room.propertyId,
      businessDate,
      module: 'Housekeeping',
      action: 'Cleaning Requested',
      reference: ref,
      description: `Cleaning task ${ref} created for Room ${entry.roomNumber}.`,
      linkPath: '/housekeeping',
    });
    toast.success(`Housekeeping task ${ref} created for Room ${entry.roomNumber}`);
    setSelected(null);
  };

  const handleMarkClean = async (entry: DerivedRoomEntry) => {
    await db.rooms.update(entry.room.id, { housekeepingStatus: 'clean', updatedAt: new Date().toISOString() });
    await logActivity({
      propertyId: entry.room.propertyId,
      businessDate,
      module: 'Housekeeping',
      action: 'Inspection Passed',
      reference: entry.roomNumber,
      description: `Room ${entry.roomNumber} marked Clean & Ready.`,
    });
    toast.success(`Room ${entry.roomNumber} marked Clean`);
    setSelected(null);
  };

  const tableCols: SimpleColumn<DerivedRoomEntry>[] = [
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'floorNumber', header: 'Floor', render: (e) => `Floor ${e.floorNumber}` },
    { key: 'roomTypeName', header: 'Room Type' },
    { key: 'status', header: 'Derived Status', render: (e) => <StatusBadge status={e.status} /> },
    { key: 'housekeepingStatus', header: 'Housekeeping', render: (e) => <StatusBadge status={e.housekeepingStatus} /> },
    {
      key: 'guest',
      header: 'Current Guest / Arrival',
      render: (e) => e.activeStay?.guestName ?? e.arrivalReservation?.guestName ?? '—',
      exportValue: (e) => e.activeStay?.guestName ?? e.arrivalReservation?.guestName ?? '',
    },
  ];

  const floorsGrouped = useMemo(() => {
    const map = new Map<number, DerivedRoomEntry[]>();
    for (const e of filtered) {
      const list = map.get(e.floorNumber) ?? [];
      list.push(e);
      map.set(e.floorNumber, list);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [filtered]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Room Status Board"
        description="Live Room Rack derived from stays, arrivals, housekeeping, and maintenance blocks."
        actions={
          <div className="flex items-center gap-1 rounded-lg border border-border p-0.5 bg-surface-secondary">
            <Button variant={viewMode === 'grid' ? 'default' : 'ghost'} size="sm" className="h-7 px-2.5" onClick={() => setViewMode('grid')}>
              <LayoutGrid className="h-3.5 w-3.5" /> Grid
            </Button>
            <Button variant={viewMode === 'table' ? 'default' : 'ghost'} size="sm" className="h-7 px-2.5" onClick={() => setViewMode('table')}>
              <List className="h-3.5 w-3.5" /> Table
            </Button>
          </div>
        }
      />

      <Card className="p-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <SelectNative value={floorFilter} onChange={(e) => setFloorFilter(e.target.value)} className="h-8 w-32 text-[12px]">
            <option value="all">All Floors</option>
            {[1, 2, 3, 4].map((f) => <option key={f} value={String(f)}>Floor {f}</option>)}
          </SelectNative>
          <SelectNative value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="h-8 w-44 text-[12px]">
            <option value="all">All Room Types</option>
            {data?.roomTypes.map((rt) => <option key={rt.id} value={rt.id}>{rt.name}</option>)}
          </SelectNative>
          <SelectNative value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-44 text-[12px]">
            <option value="all">All Statuses</option>
            <option value="vacant_clean">Vacant Clean</option>
            <option value="vacant_dirty">Vacant Dirty</option>
            <option value="occupied">Occupied</option>
            <option value="reserved">Reserved</option>
            <option value="cleaning">Cleaning</option>
            <option value="inspection_pending">Inspection Pending</option>
            <option value="out_of_order">Out of Order</option>
            <option value="out_of_service">Out of Service</option>
          </SelectNative>
        </div>
        <Badge variant="outline" className="tabular-nums">{filtered.length} rooms shown</Badge>
      </Card>

      {viewMode === 'grid' ? (
        <div className="space-y-4">
          {floorsGrouped.map(([floorNo, items]) => (
            <div key={floorNo} className="space-y-2.5">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted-foreground">Floor {floorNo}</h2>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2.5">
                {items.map((entry) => (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => setSelected(entry)}
                    className={`rounded-[10px] border p-3 text-left transition-all hover:shadow-card-hover ${CARD_STYLE[entry.status]}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-heading text-[16px] font-bold tabular-nums text-foreground">{entry.roomNumber}</span>
                      <StatusBadge status={entry.status} className="text-[9.5px] px-1.5 py-0" />
                    </div>
                    <div className="text-[11px] font-medium text-muted-foreground truncate mt-1">{entry.roomTypeName}</div>
                    <div className="text-[11px] text-foreground truncate mt-2 font-medium min-h-[16px]">
                      {entry.activeStay
                        ? entry.activeStay.guestName
                        : entry.arrivalReservation
                          ? `Arr: ${entry.arrivalReservation.guestName}`
                          : entry.activeBlock
                            ? entry.activeBlock.reason
                            : 'Ready'}
                    </div>
                    <div className="mt-1.5 pt-1.5 border-t border-border/50 flex items-center justify-between text-[10px] text-muted-foreground">
                      <span>HK: {entry.housekeepingStatus.replace(/_/g, ' ')}</span>
                      {entry.activeStay && <span className="tabular-nums">Out {entry.activeStay.expectedCheckOutDate.slice(5)}</span>}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <DataTable
          data={filtered}
          columns={tableCols}
          exportTitle="Room Status Report"
          exportFilename="poeage-room-status"
          onRowClick={(row) => setSelected(row)}
        />
      )}

      {/* Action Modal */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Room {selected?.roomNumber}</DialogTitle>
            <DialogDescription>
              Floor {selected?.floorNumber} • {selected?.roomTypeName}
            </DialogDescription>
          </DialogHeader>
          {selected && (
            <div className="space-y-3 text-[13px]">
              <div className="flex items-center gap-2 flex-wrap">
                <StatusBadge status={selected.status} />
                <StatusBadge status={selected.housekeepingStatus} />
              </div>
              {selected.activeStay && (
                <div className="rounded-lg bg-surface-secondary p-3">
                  <div className="text-[11px] text-muted-foreground">Occupied by</div>
                  <div className="font-semibold text-foreground">{selected.activeStay.guestName}</div>
                  <div className="text-[11.5px] text-muted-foreground tabular-nums">
                    {selected.activeStay.referenceNumber} • Departs {selected.activeStay.expectedCheckOutDate}
                  </div>
                </div>
              )}
              {selected.arrivalReservation && (
                <div className="rounded-lg bg-surface-secondary p-3">
                  <div className="text-[11px] text-muted-foreground">Expected Arrival</div>
                  <div className="font-semibold text-foreground">{selected.arrivalReservation.guestName}</div>
                  <div className="text-[11.5px] text-muted-foreground">{selected.arrivalReservation.referenceNumber}</div>
                </div>
              )}
              <div className="grid grid-cols-2 gap-2 pt-1">
                {selected.arrivalReservation && (
                  <Button size="sm" onClick={() => { navigate(`/check-in?resId=${selected.arrivalReservation!.id}`); setSelected(null); }}>
                    <DoorOpen className="h-3.5 w-3.5" /> Check-in
                  </Button>
                )}
                {selected.activeStay && (
                  <Button size="sm" onClick={() => { navigate('/check-out'); setSelected(null); }}>
                    Check-out
                  </Button>
                )}
                <Button variant="outline" size="sm" onClick={() => handleRequestCleaning(selected)}>
                  <Sparkles className="h-3.5 w-3.5" /> Request Clean
                </Button>
                <Button variant="outline" size="sm" onClick={() => handleMarkClean(selected)}>
                  <CheckCircle2 className="h-3.5 w-3.5" /> Mark Clean
                </Button>
                <Button variant="outline" size="sm" onClick={() => { navigate('/maintenance'); setSelected(null); }}>
                  <Wrench className="h-3.5 w-3.5" /> Maintenance
                </Button>
                {selected.activeStay && (
                  <Button variant="outline" size="sm" onClick={() => { navigate('/room-transfers'); setSelected(null); }}>
                    Transfer Room
                  </Button>
                )}
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="ghost" size="sm" onClick={() => setSelected(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
