import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { addDaysISO, formatDate, formatINR, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Departure } from '@/types/models';
import { toast } from 'sonner';

export const DeparturesPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const departures = useLiveQuery(() => db.departures.toArray(), []) || [];
  const packages = useLiveQuery(() => db.packages.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];

  const [form, setForm] = useState({
    packageId: 'pkg-1',
    departureDate: addDaysISO(toISODate(), 30),
    totalCapacity: 24,
    coordinatorId: 'emp-17',
  });

  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const pkg = packages.find((p) => p.id === form.packageId);
    if (!pkg) return;
    const ref = await nextReference('departure');
    const now = new Date().toISOString();
    await db.departures.add({
      id: uid('dep'),
      referenceNumber: ref,
      branchId: 'br-erode',
      packageId: pkg.id,
      packageName: pkg.name,
      destinationName: pkg.destinationName,
      originCity: 'Erode',
      departureDate: form.departureDate,
      returnDate: addDaysISO(form.departureDate, pkg.days - 1),
      minGroupSize: 10,
      totalCapacity: form.totalCapacity,
      confirmedTravelers: 0,
      tentativeTravelers: 0,
      availableCapacity: form.totalCapacity,
      sellingPrice: pkg.adultPrice,
      coordinatorId: form.coordinatorId,
      bookingDeadline: addDaysISO(form.departureDate, -7),
      notes: '',
      status: 'Open for Booking — Demo',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Departure ${ref} scheduled.`);
    setOpen(false);
  };

  const columns: ColumnDef<Departure>[] = [
    { accessorKey: 'referenceNumber', header: 'Departure Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'packageName', header: 'Package', cell: ({ getValue }) => <div className="max-w-[200px] truncate font-medium">{String(getValue())}</div> },
    { accessorKey: 'departureDate', header: 'Start Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'returnDate', header: 'Return Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    {
      id: 'capacity',
      header: 'Capacity Utilization',
      cell: ({ row }) => {
        const d = row.original;
        const pct = d.totalCapacity > 0 ? Math.min(100, Math.round((d.confirmedTravelers / d.totalCapacity) * 100)) : 0;
        return (
          <div className="w-32">
            <div className="flex justify-between text-[11px] tabular-nums mb-0.5">
              <span className="font-semibold">{d.confirmedTravelers}/{d.totalCapacity}</span>
              <span className="text-muted-foreground">{d.availableCapacity} left</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-surface-secondary overflow-hidden">
              <div className={`h-full ${pct >= 90 ? 'bg-danger' : pct >= 70 ? 'bg-warning' : 'bg-success'}`} style={{ width: `${pct}%` }} />
            </div>
          </div>
        );
      },
    },
    { accessorKey: 'sellingPrice', header: 'Group Price', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'coordinatorId', header: 'Coordinator', cell: ({ row }) => empName(row.original.coordinatorId) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Fixed Departures & Group Tours"
        subtitle="Manage group tour seat capacity, coordinator assignments, and overbooking prevention."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create Departure</Button>}
      />
      <DataTable data={departures} columns={columns} searchPlaceholder="Search departure ref, destination, package..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Fixed Group Departure">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <Label>Tour Package *</Label>
            <Select value={form.packageId} onChange={(e) => setForm({ ...form, packageId: e.target.value })}>
              {packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.days}D/{p.nights}N)</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Departure Date</Label><Input type="date" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} /></div>
            <div><Label>Total Capacity (Seats)</Label><Input type="number" min={1} value={form.totalCapacity} onChange={(e) => setForm({ ...form, totalCapacity: Number(e.target.value) })} /></div>
          </div>
          <div>
            <Label>Assigned Coordinator</Label>
            <Select value={form.coordinatorId} onChange={(e) => setForm({ ...form, coordinatorId: e.target.value })}>
              {employees.filter((e) => e.department === 'Tour Operations').map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </Select>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Schedule Departure</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
