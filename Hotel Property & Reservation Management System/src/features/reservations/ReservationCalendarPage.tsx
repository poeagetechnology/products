import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronLeft, ChevronRight, Plus, Calendar as CalIcon, List } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button, SelectNative, Card } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { addISODays, formatDate, formatINR, formatShortDate } from '@/utils/format';
import { updateDocStatus } from '@/features/reservations/reservationHelpers';
import type { Reservation } from '@/types/models';
import { toast } from 'sonner';

const BAR_COLORS: Record<string, string> = {
  checked_in: 'bg-success text-white border-success/80',
  room_assigned: 'bg-primary text-white border-primary/80',
  confirmed: 'bg-info text-white border-info/80',
  tentative: 'bg-warning text-white border-warning/80',
  checked_out: 'bg-muted text-foreground border-border',
};

export function ReservationCalendarPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [daysCount, setDaysCount] = useState<7 | 14 | 30>(14);
  const [startDate, setStartDate] = useState<string>(addISODays(businessDate, -2));
  const [viewMode, setViewMode] = useState<'tape' | 'list'>('tape');
  const [roomTypeFilter, setRoomTypeFilter] = useState('all');
  const [floorFilter, setFloorFilter] = useState('all');
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(arr: T[]) =>
      isAllProperties ? arr : arr.filter((x) => x.propertyId === propertyId);
    const [rooms, roomTypes, reservations, blocks] = await Promise.all([
      db.rooms.toArray(),
      db.roomTypes.toArray(),
      db.reservations.toArray(),
      db.roomBlocks.toArray(),
    ]);
    return {
      rooms: scope(rooms).filter((r) => r.status === 'active').sort((a, b) => a.roomNumber.localeCompare(b.roomNumber)),
      roomTypes: scope(roomTypes),
      reservations: scope(reservations).filter((r) => r.status !== 'cancelled' && r.status !== 'no_show'),
      blocks: scope(blocks).filter((b) => b.status === 'active'),
    };
  }, [propertyId, isAllProperties]);

  const dateCols = useMemo(
    () => Array.from({ length: daysCount }).map((_, i) => addISODays(startDate, i)),
    [startDate, daysCount]
  );

  const filteredRooms = useMemo(() => {
    if (!data) return [];
    return data.rooms.filter((r) => {
      if (roomTypeFilter !== 'all' && r.roomTypeId !== roomTypeFilter) return false;
      if (floorFilter !== 'all' && String(r.floorNumber) !== floorFilter) return false;
      return true;
    });
  }, [data, roomTypeFilter, floorFilter]);

  const colWidth = daysCount === 30 ? 52 : daysCount === 14 ? 76 : 112;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reservation Calendar (Tape Chart)"
        description="Interactive horizontal timeline showing room allocations, stays, and maintenance blocks."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => setStartDate(addISODays(businessDate, -2))}>
              Today
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => setStartDate(addISODays(startDate, -7))} aria-label="Previous week">
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="icon-sm" onClick={() => setStartDate(addISODays(startDate, 7))} aria-label="Next week">
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button size="sm" onClick={() => navigate('/reservations/new')}>
              <Plus className="h-3.5 w-3.5" /> New Reservation
            </Button>
          </>
        }
      />

      <Card className="p-3 flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-lg border border-border p-0.5 bg-surface-secondary">
            {([7, 14, 30] as const).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDaysCount(d)}
                className={`px-2.5 py-1 text-[12px] font-medium rounded-md ${
                  daysCount === d ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'
                }`}
              >
                {d} Days
              </button>
            ))}
          </div>
          <SelectNative value={roomTypeFilter} onChange={(e) => setRoomTypeFilter(e.target.value)} className="h-8 w-44 text-[12px]">
            <option value="all">All Room Types</option>
            {data?.roomTypes.map((rt) => (
              <option key={rt.id} value={rt.id}>{rt.name}</option>
            ))}
          </SelectNative>
          <SelectNative value={floorFilter} onChange={(e) => setFloorFilter(e.target.value)} className="h-8 w-32 text-[12px]">
            <option value="all">All Floors</option>
            {[1, 2, 3, 4].map((f) => (
              <option key={f} value={String(f)}>Floor {f}</option>
            ))}
          </SelectNative>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-success" /> Checked In</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-primary" /> Assigned</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-info" /> Confirmed</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-warning" /> Tentative</span>
            <span className="inline-flex items-center gap-1"><span className="h-2.5 w-2.5 rounded-sm bg-destructive/75" /> Block</span>
          </div>
          <div className="flex items-center rounded-lg border border-border p-0.5 bg-surface-secondary">
            <Button variant={viewMode === 'tape' ? 'default' : 'ghost'} size="sm" className="h-7 px-2" onClick={() => setViewMode('tape')}>
              <CalIcon className="h-3.5 w-3.5" />
            </Button>
            <Button variant={viewMode === 'list' ? 'default' : 'ghost'} size="sm" className="h-7 px-2" onClick={() => setViewMode('list')}>
              <List className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      </Card>

      {viewMode === 'tape' ? (
        <div className="surface-card overflow-x-auto">
          <div style={{ minWidth: 160 + dateCols.length * colWidth }}>
            {/* Header Dates */}
            <div className="flex border-b border-border bg-surface-secondary/80 sticky top-0 z-10">
              <div className="w-[160px] shrink-0 px-3 py-2.5 text-[11.5px] font-semibold uppercase tracking-wide text-muted-foreground border-r border-border">
                Room / Type
              </div>
              {dateCols.map((d) => {
                const isToday = d === businessDate;
                return (
                  <div
                    key={d}
                    style={{ width: colWidth }}
                    className={`shrink-0 px-1 py-2 text-center border-r border-border/60 text-[11px] tabular-nums ${
                      isToday ? 'bg-primary/12 text-primary font-semibold' : 'text-muted-foreground'
                    }`}
                  >
                    <div>{formatShortDate(d)}</div>
                    <div className="text-[9.5px] uppercase">{new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' })}</div>
                  </div>
                );
              })}
            </div>

            {/* Room Rows */}
            <div className="divide-y divide-border">
              {filteredRooms.map((room) => {
                const rt = data?.roomTypes.find((t) => t.id === room.roomTypeId);
                const roomRes = data?.reservations.filter((r) => r.assignedRoomId === room.id) ?? [];
                const roomBlks = data?.blocks.filter((b) => b.roomId === room.id) ?? [];
                const endRange = addISODays(startDate, daysCount);

                return (
                  <div key={room.id} className="flex h-11 relative">
                    <div className="w-[160px] shrink-0 px-3 flex flex-col justify-center border-r border-border bg-card">
                      <span className="text-[12.5px] font-semibold tabular-nums text-foreground">Room {room.roomNumber}</span>
                      <span className="text-[10.5px] text-muted-foreground truncate">{rt?.name}</span>
                    </div>
                    <div className="relative flex flex-1">
                      {dateCols.map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => navigate(`/reservations/new?roomId=${room.id}&roomTypeId=${room.roomTypeId}&checkIn=${d}`)}
                          style={{ width: colWidth }}
                          title={`Click to book Room ${room.roomNumber} starting ${formatDate(d)}`}
                          className={`shrink-0 h-full border-r border-border/40 hover:bg-primary/5 transition-colors ${
                            d === businessDate ? 'bg-primary/5' : ''
                          }`}
                        />
                      ))}

                      {/* Blocks */}
                      {roomBlks
                        .filter((b) => b.startDate < endRange && b.endDate > startDate)
                        .map((b) => {
                          const sIdx = Math.max(0, Math.round((new Date(b.startDate + 'T00:00:00').getTime() - new Date(startDate + 'T00:00:00').getTime()) / 86400000));
                          const eIdx = Math.min(daysCount, Math.round((new Date(b.endDate + 'T00:00:00').getTime() - new Date(startDate + 'T00:00:00').getTime()) / 86400000));
                          const span = Math.max(1, eIdx - sIdx);
                          return (
                            <div
                              key={b.id}
                              style={{ left: sIdx * colWidth + 2, width: span * colWidth - 4 }}
                              className="absolute top-1.5 bottom-1.5 rounded-md bg-destructive/80 text-white text-[10.5px] font-medium px-2 flex items-center truncate pointer-events-none"
                              title={`Maintenance Block: ${b.reason}`}
                            >
                              Block: {b.reason}
                            </div>
                          );
                        })}

                      {/* Reservation Bars */}
                      {roomRes
                        .filter((r) => r.checkInDate < endRange && r.checkOutDate > startDate)
                        .map((r) => {
                          const sIdx = Math.max(0, Math.round((new Date(r.checkInDate + 'T00:00:00').getTime() - new Date(startDate + 'T00:00:00').getTime()) / 86400000));
                          const eIdx = Math.min(daysCount, Math.round((new Date(r.checkOutDate + 'T00:00:00').getTime() - new Date(startDate + 'T00:00:00').getTime()) / 86400000));
                          const span = Math.max(0.75, eIdx - sIdx);
                          return (
                            <button
                              key={r.id}
                              type="button"
                              onClick={() => setSelectedRes(r)}
                              style={{ left: sIdx * colWidth + 2, width: span * colWidth - 4 }}
                              title={`${r.guestName} (${r.referenceNumber}) • ${formatDate(r.checkInDate)} → ${formatDate(r.checkOutDate)}`}
                              className={`absolute top-1.5 bottom-1.5 rounded-md border px-2 text-left text-[11px] font-medium shadow-sm flex items-center truncate transition-opacity hover:opacity-90 ${
                                BAR_COLORS[r.status] ?? 'bg-primary text-white'
                              }`}
                            >
                              <span className="truncate">{r.guestName}</span>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="surface-card divide-y divide-border">
          {(data?.reservations ?? []).slice(0, 40).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRes(r)}
              className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-secondary/60"
            >
              <div>
                <div className="text-[13px] font-medium text-foreground">{r.guestName}</div>
                <div className="text-[11.5px] text-muted-foreground tabular-nums">
                  {r.referenceNumber} • {formatDate(r.checkInDate)} → {formatDate(r.checkOutDate)} ({r.nights} nights)
                </div>
              </div>
              <StatusBadge status={r.status} />
            </button>
          ))}
        </div>
      )}

      {/* Reservation Details Dialog */}
      <Dialog open={Boolean(selectedRes)} onOpenChange={(open) => !open && setSelectedRes(null)}>
        <DialogContent size="md">
          <DialogHeader>
            <DialogTitle>{selectedRes?.guestName}</DialogTitle>
            <DialogDescription>
              {selectedRes?.referenceNumber} • {formatDate(selectedRes?.checkInDate)} → {formatDate(selectedRes?.checkOutDate)}
            </DialogDescription>
          </DialogHeader>
          {selectedRes && (
            <div className="space-y-3 text-[13px]">
              <div className="grid grid-cols-2 gap-3 rounded-lg bg-surface-secondary p-3">
                <div><span className="text-muted-foreground">Status:</span> <div className="mt-1"><StatusBadge status={selectedRes.status} /></div></div>
                <div><span className="text-muted-foreground">Source:</span> <div className="font-medium mt-1">{selectedRes.bookingSource}</div></div>
                <div><span className="text-muted-foreground">Guests:</span> <div className="font-medium mt-1 tabular-nums">{selectedRes.adults} Adult(s), {selectedRes.children} Child</div></div>
                <div><span className="text-muted-foreground">Total Amount:</span> <div className="font-semibold mt-1 tabular-nums">{formatINR(selectedRes.totalAmount)}</div></div>
              </div>
              {selectedRes.specialRequests && (
                <p className="text-[12.5px] text-muted-foreground">Requests: {selectedRes.specialRequests}</p>
              )}
            </div>
          )}
          <DialogFooter>
            {selectedRes && (selectedRes.status === 'confirmed' || selectedRes.status === 'room_assigned') && (
              <>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    await updateDocStatus(selectedRes.id, 'cancelled', 'Cancelled from Tape Chart');
                    toast.success(`Cancelled ${selectedRes.referenceNumber}`);
                    setSelectedRes(null);
                  }}
                >
                  Cancel Reservation
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    navigate(`/check-in?resId=${selectedRes.id}`);
                    setSelectedRes(null);
                  }}
                >
                  Proceed to Check-in
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={() => setSelectedRes(null)}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
