import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { checkGuideConflict, checkVehicleConflict } from '@/domain/validators/rules';
import { DataTable } from '@/components/data-table/DataTable';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs } from '@/components/ui/primitives';
import { formatDate, formatINR, toISODate, addDaysISO } from '@/utils/format';
import { uid } from '@/utils/cn';
import type {
  GuideAssignment,
  HotelArrangement,
  TransportArrangement,
  TravelDocumentStatus,
  TravelVoucher,
  VehicleAssignment,
} from '@/types/models';
import { toast } from 'sonner';

export const HotelsOpsPage: React.FC = () => {
  const rows = useLiveQuery(() => db.hotelArrangements.toArray(), []) || [];
  const columns: ColumnDef<HotelArrangement>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'hotelName', header: 'Hotel Partner', cell: ({ getValue }) => <div className="max-w-[200px] truncate font-medium">{String(getValue())}</div> },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'checkInDate', header: 'Check-in', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'nights', header: 'Nights', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'roomsCount', header: 'Rooms', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'totalSupplierCost', header: 'Supplier Cost', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'confirmationRef', header: 'Demo Conf #' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Hotel Arrangements" subtitle="Track simulated accommodation requests, nightly supplier costs, and local confirmation references." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search hotel, booking ref, destination..." />
    </div>
  );
};

export const RoomingListPage: React.FC = () => {
  const groups = useLiveQuery(() => db.roomingGroups.toArray(), []) || [];
  const travelers = useLiveQuery(() => db.travelers.toArray(), []) || [];
  const trvName = (id: string) => travelers.find((t) => t.id === id)?.name || id;
  return (
    <div className="space-y-5">
      <PageHeader title="Rooming Lists" subtitle="Assign fictional travelers into single, twin, double, triple, or family room groups." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {groups.map((g) => (
          <Card key={g.id}>
            <CardHeader className="py-3 px-4">
              <div>
                <CardTitle className="text-sm">{g.roomLabel} · {g.roomType}</CardTitle>
                <div className="text-[11px] text-muted-foreground tabular-nums">{g.bookingRef}</div>
              </div>
              <StatusBadge status={`${g.travelerIds.length}/${g.capacity} Filled`} />
            </CardHeader>
            <CardContent className="p-4 space-y-1.5 text-xs">
              {g.travelerIds.map((id) => (
                <div key={id} className="rounded bg-surface-secondary/60 px-2.5 py-1.5 font-medium">
                  {trvName(id)}
                </div>
              ))}
              {g.extraBed && <div className="text-[11px] text-accent font-medium pt-1">Extra bed noted</div>}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const TransportOpsPage: React.FC<{ modeFilter?: 'Flight' | 'RailBus' }> = ({ modeFilter }) => {
  const all = useLiveQuery(() => db.transportArrangements.toArray(), []) || [];
  const rows = useMemo(() => {
    if (modeFilter === 'Flight') return all.filter((t) => t.mode === 'Flight');
    if (modeFilter === 'RailBus') return all.filter((t) => t.mode === 'Train' || t.mode === 'Bus');
    return all;
  }, [all, modeFilter]);

  const columns: ColumnDef<TransportArrangement>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'operatorName', header: 'Operator (Demo)' },
    { accessorKey: 'transportCode', header: 'Code' },
    { id: 'route', header: 'Route', cell: ({ row }) => `${row.original.fromLocation} → ${row.original.toLocation}` },
    { accessorKey: 'travelerCount', header: 'Pax', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'confirmedCost', header: 'Est./Conf Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reservationRef', header: 'Demo Ref #' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const title = modeFilter === 'Flight' ? 'Flight Records — Demo' : modeFilter === 'RailBus' ? 'Train & Bus Records — Demo' : 'Transport Arrangements';
  return (
    <div className="space-y-5">
      <PageHeader title={title} subtitle="Administrative tracking only. Not connected to GDS, airlines, or live ticketing platforms." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search transport ref, operator, route..." />
    </div>
  );
};

export const GroundTransportPage: React.FC = () => {
  const [tab, setTab] = useState<'assignments' | 'vehicles' | 'drivers'>('assignments');
  const [open, setOpen] = useState(false);

  const assignments = useLiveQuery(() => db.vehicleAssignments.toArray(), []) || [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const drivers = useLiveQuery(() => db.drivers.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];

  const [form, setForm] = useState({
    bookingId: 'bk-1',
    vehicleId: 'veh-1',
    driverId: 'drv-1',
    startDate: addDaysISO(toISODate(), 10),
    endDate: addDaysISO(toISODate(), 13),
  });

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const conflict = checkVehicleConflict(assignments, form);
    if (conflict.conflict) {
      return toast.error(conflict.reason || 'Schedule conflict detected!');
    }
    const bk = bookings.find((b) => b.id === form.bookingId);
    const veh = vehicles.find((v) => v.id === form.vehicleId);
    const drv = drivers.find((d) => d.id === form.driverId);
    if (!bk || !veh || !drv) return;
    const ref = await nextReference('vehicleAssignment');
    const now = new Date().toISOString();
    await db.vehicleAssignments.add({
      id: uid('vas'),
      referenceNumber: ref,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      vehicleId: veh.id,
      vehicleName: `${veh.modelName} (${veh.registrationPlaceholder})`,
      driverId: drv.id,
      driverName: drv.name,
      pickupCity: 'Erode',
      dropLocation: bk.destinationName,
      startDate: form.startDate,
      endDate: form.endDate,
      travelerCount: bk.totalTravelers,
      contractedCost: veh.dailyPrice * 3,
      notes: '',
      status: 'Confirmed — Demo',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Vehicle assigned (${ref}).`);
    setOpen(false);
  };

  const assCols: ColumnDef<VehicleAssignment>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'vehicleName', header: 'Vehicle' },
    { accessorKey: 'driverName', header: 'Driver' },
    { accessorKey: 'dropLocation', header: 'Destination' },
    { accessorKey: 'startDate', header: 'Start', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'endDate', header: 'End', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'contractedCost', header: 'Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Ground Transportation & Fleet Coordination"
        subtitle="Manage fictional vehicles, drivers, and conflict-checked trip assignments."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Assign Vehicle</Button>}
      />
      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'assignments', label: 'Vehicle Assignments', count: assignments.length },
          { id: 'vehicles', label: 'Vehicle Directory', count: vehicles.length },
          { id: 'drivers', label: 'Driver Directory', count: drivers.length },
        ]}
      />
      {tab === 'assignments' && <DataTable data={assignments} columns={assCols} searchPlaceholder="Search assignments..." />}
      {tab === 'vehicles' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {vehicles.map((v) => (
            <Card key={v.id}><CardContent className="p-4 text-xs space-y-1">
              <div className="flex justify-between"><span className="font-bold text-primary tabular-nums">{v.referenceNumber}</span><StatusBadge status={v.status} /></div>
              <div className="text-sm font-semibold">{v.modelName}</div>
              <div className="text-muted-foreground">{v.category} · {v.seatCapacity} seats · {v.registrationPlaceholder}</div>
              <div className="font-medium pt-1 tabular-nums">{formatINR(v.dailyPrice)} / day</div>
            </CardContent></Card>
          ))}
        </div>
      )}
      {tab === 'drivers' && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {drivers.map((d) => (
            <Card key={d.id}><CardContent className="p-4 text-xs space-y-1">
              <div className="flex justify-between"><span className="font-bold text-primary tabular-nums">{d.referenceNumber}</span><StatusBadge status={d.status} /></div>
              <div className="text-sm font-semibold">{d.name}</div>
              <div className="text-muted-foreground">{d.phone} · {d.languages}</div>
              <div className="text-[11px] text-subtle-foreground">{d.licensePlaceholder}</div>
            </CardContent></Card>
          ))}
        </div>
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Assign Vehicle & Driver (Conflict-Checked)">
        <form onSubmit={handleAssign} className="space-y-3">
          <div><Label>Booking</Label><Select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>{bookings.map((b) => <option key={b.id} value={b.id}>{b.referenceNumber} — {b.destinationName}</option>)}</Select></div>
          <div><Label>Vehicle</Label><Select value={form.vehicleId} onChange={(e) => setForm({ ...form, vehicleId: e.target.value })}>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.modelName} ({v.seatCapacity} seats)</option>)}</Select></div>
          <div><Label>Driver</Label><Select value={form.driverId} onChange={(e) => setForm({ ...form, driverId: e.target.value })}>{drivers.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Confirm Assignment</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export const GuidesPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const guides = useLiveQuery(() => db.guides.toArray(), []) || [];
  const assignments = useLiveQuery(() => db.guideAssignments.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];
  const [form, setForm] = useState({ bookingId: 'bk-1', guideId: 'gde-1', startDate: addDaysISO(toISODate(), 10), endDate: addDaysISO(toISODate(), 13) });

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    const conflict = checkGuideConflict(assignments, form);
    if (conflict.conflict) return toast.error(conflict.reason || 'Guide conflict detected.');
    const bk = bookings.find((b) => b.id === form.bookingId);
    const gde = guides.find((g) => g.id === form.guideId);
    if (!bk || !gde) return;
    const ref = await nextReference('guideAssignment');
    const now = new Date().toISOString();
    await db.guideAssignments.add({
      id: uid('gas'),
      referenceNumber: ref,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      guideId: gde.id,
      guideName: gde.name,
      coordinatorId: bk.assignedCoordinatorId || 'emp-17',
      destinationName: bk.destinationName,
      startDate: form.startDate,
      endDate: form.endDate,
      contractedFee: gde.dailyFee * 3,
      notes: '',
      status: 'Assigned',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Guide assigned (${ref}).`);
    setOpen(false);
  };

  const cols: ColumnDef<GuideAssignment>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'guideName', header: 'Guide (Fictional)' },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'startDate', header: 'Start', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'endDate', header: 'End', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'contractedFee', header: 'Fee', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Tour Guides & Coordinator Assignments" subtitle="Schedule fictional tour guides with overlap conflict detection." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Assign Guide</Button>} />
      <DataTable data={assignments} columns={cols} searchPlaceholder="Search guide assignments..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Assign Tour Guide">
        <form onSubmit={handleAssign} className="space-y-3">
          <div><Label>Booking</Label><Select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>{bookings.map((b) => <option key={b.id} value={b.id}>{b.referenceNumber} — {b.destinationName}</option>)}</Select></div>
          <div><Label>Guide</Label><Select value={form.guideId} onChange={(e) => setForm({ ...form, guideId: e.target.value })}>{guides.map((g) => <option key={g.id} value={g.id}>{g.name} ({g.destinationName})</option>)}</Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start Date</Label><Input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} /></div>
            <div><Label>End Date</Label><Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Assign Guide</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const DocumentTrackerPage: React.FC = () => {
  const rows = useLiveQuery(() => db.documentStatuses.toArray(), []) || [];
  const cols: ColumnDef<TravelDocumentStatus>[] = [
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'travelerName', header: 'Traveler / Lead' },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'category', header: 'Document Placeholder' },
    { accessorKey: 'requiredByDate', header: 'Required By', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'fictionalRef', header: 'Demo Ref' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Visa & Travel Document Tracker" subtitle="Fictional administrative status tracker only. No real passports, visas, or immigration advice." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search document tracker..." />
    </div>
  );
};

export const VouchersPage: React.FC = () => {
  const rows = useLiveQuery(() => db.vouchers.toArray(), []) || [];
  const [preview, setPreview] = useState<TravelVoucher | null>(null);
  const cols: ColumnDef<TravelVoucher>[] = [
    { accessorKey: 'referenceNumber', header: 'Voucher #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'voucherType', header: 'Type' },
    { accessorKey: 'travelerOrGroup', header: 'Traveler / Group' },
    { accessorKey: 'supplierName', header: 'Supplier', cell: ({ getValue }) => <div className="max-w-[180px] truncate">{String(getValue())}</div> },
    { accessorKey: 'serviceDate', header: 'Service Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { id: 'act', header: 'Print', enableSorting: false, cell: ({ row }) => <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); setPreview(row.original); }}><Printer className="h-3.5 w-3.5" /></Button> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Travel Vouchers" subtitle="Generate demonstration vouchers clearly watermarked as non-valid travel documents." />
      <DataTable data={rows} columns={cols} onRowClick={(v) => setPreview(v)} searchPlaceholder="Search vouchers..." />
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview ? `Voucher Preview — ${preview.referenceNumber}` : ''}
        size="lg"
        footer={<><Button variant="outline" onClick={() => setPreview(null)}>Close</Button><Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Voucher</Button></>}
      >
        {preview && (
          <div className="print-document rounded-lg bg-white p-6 text-slate-900 space-y-4">
            <PrintableDocumentHeader title={preview.voucherType} reference={preview.referenceNumber} dateLabel={`Service Date: ${formatDate(preview.serviceDate)}`} />
            <div className="grid grid-cols-2 gap-3 text-xs border border-slate-200 rounded-lg p-4">
              <div><div className="text-slate-500">Booking Reference</div><div className="font-bold">{preview.bookingRef}</div></div>
              <div><div className="text-slate-500">Traveler / Group</div><div className="font-bold">{preview.travelerOrGroup}</div></div>
              <div><div className="text-slate-500">Supplier (Demo)</div><div className="font-semibold">{preview.supplierName}</div></div>
              <div><div className="text-slate-500">Location</div><div className="font-semibold">{preview.location}</div></div>
              <div className="col-span-2"><div className="text-slate-500">Service Description</div><div className="font-medium mt-0.5">{preview.serviceDescription}</div></div>
              <div><div className="text-slate-500">Arrangement Ref</div><div className="font-semibold">{preview.arrangementRef}</div></div>
              <div><div className="text-slate-500">Quantity / Pax</div><div className="font-semibold">{preview.quantity}</div></div>
            </div>
            <div className="flex justify-end pt-2"><PoweredByPoeage /></div>
          </div>
        )}
      </Modal>
    </div>
  );
};
