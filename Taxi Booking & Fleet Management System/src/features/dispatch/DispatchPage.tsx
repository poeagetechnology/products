import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import {
  Radio,
  AlertTriangle,
  CheckCircle2,
  UserCheck,
  Car,
  Handshake,
  Clock,
  ExternalLink,
  Search,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { validateAssignment } from '@/domain/validators/dispatchValidator';
import { assignResourcesToBooking } from '@/domain/services/workflowService';
import { formatDateTime, formatINR, toInputDateTime } from '@/utils/format';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { InputField, inputCls, selectCls } from '@/components/shared/Modal';

export function DispatchPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const actor = useAppStore((s) => s.activeUserName);
  const [queueFilter, setQueueFilter] = useState<'unassigned' | 'assigned' | 'all'>('unassigned');
  const [search, setSearch] = useState('');
  const [selectedBookingId, setSelectedBookingId] = useState<string>('');
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [startDt, setStartDt] = useState('');
  const [endDt, setEndDt] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const data = useLiveQuery(async () => {
    const [bookings, drivers, vehicles, vendors, assignments, maintenance, leaves, settings] =
      await Promise.all([
        db.bookings.toArray(),
        db.drivers.toArray(),
        db.vehicles.toArray(),
        db.vendors.toArray(),
        db.assignments.toArray(),
        db.maintenanceRecords.toArray(),
        db.leaveRequests.toArray(),
        db.settings.get('default'),
      ]);
    const f = <T extends { branchId?: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);
    return {
      bookings: f(bookings),
      drivers: f(drivers),
      vehicles: f(vehicles),
      vendors: vendors.filter((v) => v.status === 'Active'),
      assignments,
      maintenance,
      leaves,
      bufferMinutes: settings?.turnaroundBufferMinutes ?? 30,
    };
  }, [branchId]);

  const queue = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    return data.bookings
      .filter((b) => {
        if (queueFilter === 'unassigned') return b.status === 'Pending Assignment' || b.status === 'Confirmed';
        if (queueFilter === 'assigned') return b.status === 'Assigned' || b.status === 'Trip Started';
        return b.status !== 'Cancelled' && b.status !== 'Closed';
      })
      .filter((b) =>
        !q ||
        b.referenceNumber.toLowerCase().includes(q) ||
        b.customerName.toLowerCase().includes(q) ||
        b.pickupCity.toLowerCase().includes(q) ||
        b.dropCity.toLowerCase().includes(q)
      )
      .sort((a, b) => a.pickupDateTime.localeCompare(b.pickupDateTime));
  }, [data, queueFilter, search]);

  const selectedBooking = useMemo(
    () => queue.find((b) => b.id === selectedBookingId) ?? queue[0],
    [queue, selectedBookingId]
  );

  const selectBooking = (id: string) => {
    setSelectedBookingId(id);
    const bk = data?.bookings.find((b) => b.id === id);
    if (bk) {
      setDriverId(bk.assignedDriverId ?? '');
      setVehicleId(bk.assignedVehicleId ?? '');
      setVendorId(bk.assignedVendorId ?? '');
      setStartDt(toInputDateTime(bk.pickupDateTime));
      const estEnd = new Date(
        new Date(bk.pickupDateTime).getTime() + Math.max(120, bk.estimatedDurationMinutes) * 60000
      ).toISOString();
      setEndDt(toInputDateTime(bk.returnDateTime ?? estEnd));
      setNotes('');
    }
  };

  const effectiveStart = startDt ? new Date(startDt).toISOString() : selectedBooking?.pickupDateTime ?? '';
  const effectiveEnd = endDt
    ? new Date(endDt).toISOString()
    : selectedBooking
      ? new Date(
          new Date(selectedBooking.pickupDateTime).getTime() +
            Math.max(120, selectedBooking.estimatedDurationMinutes) * 60000
        ).toISOString()
      : '';

  const conflicts = useMemo(() => {
    if (!data || !selectedBooking || !effectiveStart || !effectiveEnd) return [];
    return validateAssignment({
      booking: selectedBooking,
      driver: data.drivers.find((d) => d.id === driverId),
      vehicle: data.vehicles.find((v) => v.id === vehicleId),
      vendor: data.vendors.find((v) => v.id === vendorId),
      startDateTime: effectiveStart,
      endDateTime: effectiveEnd,
      existingAssignments: data.assignments,
      maintenanceRecords: data.maintenance,
      leaveRequests: data.leaves,
      bufferMinutes: data.bufferMinutes,
    });
  }, [data, selectedBooking, driverId, vehicleId, vendorId, effectiveStart, effectiveEnd]);

  const hasErrorConflict = conflicts.some((c) => c.type === 'error');

  const handleAssign = async () => {
    if (!selectedBooking) return;
    if (!driverId && !vehicleId && !vendorId) {
      toast.error('Select at least a driver, vehicle, or vendor partner to assign.');
      return;
    }
    setSubmitting(true);
    try {
      await assignResourcesToBooking({
        bookingId: selectedBooking.id,
        driverId: driverId || undefined,
        vehicleId: vehicleId || undefined,
        vendorId: vendorId || undefined,
        startDateTime: effectiveStart,
        endDateTime: effectiveEnd,
        actor,
        notes,
      });
      toast.success(`Assignment committed for ${selectedBooking.referenceNumber}.`);
    } catch (err: any) {
      toast.error(err.message || 'Assignment failed validation.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!data) {
    return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading dispatch command centre...</div>;
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Dispatch Command Centre"
        subtitle="Three-panel operational assignment workspace with real-time schedule conflict & maintenance validation (no live GPS)."
        badge={
          <span className="inline-flex items-center gap-1 rounded-full bg-[#FEF3C7] dark:bg-[#35280D] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309] dark:text-[#F4B740]">
            <Radio className="h-3 w-3" /> {queue.length} in queue
          </span>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL — Booking Queue */}
        <Card className="lg:col-span-4 flex flex-col max-h-[calc(100vh-220px)]">
          <div className="border-b border-border p-3 space-y-2">
            <div className="flex rounded-md border border-border overflow-hidden text-[11.5px]">
              {([
                ['unassigned', 'Unassigned'],
                ['assigned', 'Assigned'],
                ['all', 'All Active'],
              ] as const).map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => setQueueFilter(key)}
                  className={`flex-1 py-1.5 font-medium transition-colors ${
                    queueFilter === key ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter queue..."
                className="h-8 w-full rounded-[7px] border border-input bg-background pl-8 pr-2.5 text-[12px]"
              />
            </div>
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-border">
            {queue.length === 0 ? (
              <p className="p-6 text-center text-[12.5px] text-muted-foreground">No bookings in this queue.</p>
            ) : (
              queue.map((b) => {
                const active = selectedBooking?.id === b.id;
                return (
                  <button
                    key={b.id}
                    onClick={() => selectBooking(b.id)}
                    className={`w-full p-3 text-left transition-colors hover:bg-muted/50 ${
                      active ? 'bg-[#FEF3C7]/40 dark:bg-[#35280D]/40 border-l-4 border-primary' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-bold text-primary tabular-nums">{b.referenceNumber}</span>
                      <StatusBadge status={b.priority} />
                    </div>
                    <p className="mt-1 text-[13px] font-medium text-foreground truncate">{b.customerName}</p>
                    <p className="text-[12px] text-muted-foreground truncate">
                      {b.pickupCity} → {b.dropCity}
                    </p>
                    <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Clock className="h-3 w-3" /> {formatDateTime(b.pickupDateTime, 'dd MMM, hh:mm a')}
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">{formatINR(b.estimatedFarePaise)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[11px]">
                      <span className="text-muted-foreground">{b.vehicleCategoryName} · {b.passengers} pax</span>
                      <StatusBadge status={b.status} />
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </Card>

        {/* CENTER PANEL — Assignment Workspace */}
        <Card className="lg:col-span-5 p-4 space-y-4">
          {!selectedBooking ? (
            <p className="py-12 text-center text-[13px] text-muted-foreground">Select a booking from the queue to assign driver and vehicle.</p>
          ) : (
            <>
              <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="font-heading text-[20px] font-bold text-foreground tabular-nums">
                      {selectedBooking.referenceNumber}
                    </h2>
                    <StatusBadge status={selectedBooking.status} />
                  </div>
                  <p className="text-[13px] text-muted-foreground">
                    {selectedBooking.customerName} · {selectedBooking.serviceTypeName}
                  </p>
                </div>
                <Link to={`/bookings/${selectedBooking.id}`}>
                  <Button variant="outline" size="sm">
                    <ExternalLink className="h-3.5 w-3.5" />
                    Details
                  </Button>
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 rounded-lg bg-muted/40 p-3 text-[12.5px]">
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Route</p>
                  <p className="font-semibold">{selectedBooking.pickupCity} → {selectedBooking.dropCity}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Vehicle Required</p>
                  <p className="font-semibold">{selectedBooking.vehicleCategoryName} ({selectedBooking.passengers} pax)</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Est. Distance</p>
                  <p className="font-semibold tabular-nums">{selectedBooking.estimatedKm} km</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground uppercase">Estimated Fare</p>
                  <p className="font-semibold tabular-nums text-primary">{formatINR(selectedBooking.estimatedFarePaise)}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <InputField label="Assignment Start">
                  <input
                    type="datetime-local"
                    value={startDt || toInputDateTime(selectedBooking.pickupDateTime)}
                    onChange={(e) => setStartDt(e.target.value)}
                    className={inputCls}
                  />
                </InputField>
                <InputField label="Expected Completion">
                  <input
                    type="datetime-local"
                    value={endDt || toInputDateTime(effectiveEnd)}
                    onChange={(e) => setEndDt(e.target.value)}
                    className={inputCls}
                  />
                </InputField>
              </div>

              <div className="space-y-3">
                <InputField label="Select Driver (schedule-validated)">
                  <select value={driverId} onChange={(e) => setDriverId(e.target.value)} className={selectCls}>
                    <option value="">— Unassigned —</option>
                    {data.drivers.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name} ({d.referenceNumber}) · {d.status} · {d.city}
                      </option>
                    ))}
                  </select>
                </InputField>

                <InputField label="Select Vehicle (capacity & maintenance-validated)">
                  <select value={vehicleId} onChange={(e) => setVehicleId(e.target.value)} className={selectCls}>
                    <option value="">— Unassigned —</option>
                    {data.vehicles.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.vehicleIdentifier} · {v.make} {v.model} ({v.seatingCapacity}S) · {v.status}
                      </option>
                    ))}
                  </select>
                </InputField>

                <InputField label="Assign Partner Vendor (optional)">
                  <select value={vendorId} onChange={(e) => setVendorId(e.target.value)} className={selectCls}>
                    <option value="">— Company Fleet —</option>
                    {data.vendors.map((vn) => (
                      <option key={vn.id} value={vn.id}>
                        {vn.companyName} ({vn.city})
                      </option>
                    ))}
                  </select>
                </InputField>

                <InputField label="Dispatch Notes">
                  <input
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Pickup coordination instructions (Demo)"
                    className={inputCls}
                  />
                </InputField>
              </div>

              {/* Conflict Panel */}
              {conflicts.length > 0 ? (
                <div className="space-y-1.5">
                  {conflicts.map((c, idx) => (
                    <div
                      key={idx}
                      className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-[12px] ${
                        c.type === 'error'
                          ? 'border-[#F3C2C7] bg-[#FCEBED] text-[#C63D4C] dark:bg-[#361A1E] dark:text-[#F17D89]'
                          : 'border-[#F2D9A2] bg-[#FDF6E7] text-[#B7791F] dark:bg-[#332710] dark:text-[#EAC06C]'
                      }`}
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>{c.message}</span>
                    </div>
                  ))}
                </div>
              ) : (driverId || vehicleId) ? (
                <div className="flex items-center gap-2 rounded-lg border border-[#B7DFCC] bg-[#E6F4EE] px-3 py-2 text-[12px] text-[#16835D] dark:bg-[#132E24] dark:text-[#58C995]">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>No scheduling, capacity, leave, or maintenance conflicts detected.</span>
                </div>
              ) : null}

              <Button
                className="w-full"
                onClick={handleAssign}
                disabled={submitting || hasErrorConflict || (!driverId && !vehicleId && !vendorId)}
              >
                {submitting ? 'Assigning...' : 'Commit Atomic Assignment'}
              </Button>
            </>
          )}
        </Card>

        {/* RIGHT PANEL — Driver & Vehicle Availability */}
        <Card className="lg:col-span-3 p-3.5 space-y-4 max-h-[calc(100vh-220px)] overflow-y-auto">
          <div>
            <h3 className="flex items-center gap-1.5 font-heading text-[14px] font-bold text-foreground mb-2">
              <UserCheck className="h-4 w-4 text-[#16835D]" /> Available Drivers ({data.drivers.filter((d) => d.status === 'Available').length})
            </h3>
            <div className="space-y-1.5">
              {data.drivers
                .filter((d) => d.status === 'Available')
                .slice(0, 8)
                .map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDriverId(d.id)}
                    className={`w-full flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                      driverId === d.id ? 'border-primary bg-[#FEF3C7]/40' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate">{d.name}</p>
                      <p className="text-[10.5px] text-muted-foreground">{d.city} · {d.shift}</p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#16835D]">Select</span>
                  </button>
                ))}
            </div>
          </div>

          <div className="border-t border-border pt-3">
            <h3 className="flex items-center gap-1.5 font-heading text-[14px] font-bold text-foreground mb-2">
              <Car className="h-4 w-4 text-[#2878C2]" /> Available Vehicles ({data.vehicles.filter((v) => v.status === 'Available').length})
            </h3>
            <div className="space-y-1.5">
              {data.vehicles
                .filter((v) => v.status === 'Available')
                .slice(0, 8)
                .map((v) => (
                  <button
                    key={v.id}
                    onClick={() => setVehicleId(v.id)}
                    className={`w-full flex items-center justify-between rounded-md border px-2.5 py-1.5 text-left text-[12px] transition-colors ${
                      vehicleId === v.id ? 'border-primary bg-[#FEF3C7]/40' : 'border-border hover:bg-muted/50'
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="font-medium truncate tabular-nums">{v.vehicleIdentifier}</p>
                      <p className="text-[10.5px] text-muted-foreground">{v.make} {v.model} · {v.seatingCapacity}S</p>
                    </div>
                    <span className="text-[10px] font-semibold text-[#2878C2]">Select</span>
                  </button>
                ))}
            </div>
          </div>

          <div className="border-t border-border pt-3">
            <h3 className="flex items-center gap-1.5 font-heading text-[14px] font-bold text-foreground mb-2">
              <Handshake className="h-4 w-4 text-[#D97706]" /> Active Vendors ({data.vendors.length})
            </h3>
            <p className="text-[11.5px] text-muted-foreground">
              {data.vehicles.filter((v) => v.ownershipType === 'Vendor Vehicle' && v.status === 'Available').length} vendor vehicles currently available for overflow dispatch.
            </p>
          </div>
        </Card>
      </div>
    </div>
  );
}
