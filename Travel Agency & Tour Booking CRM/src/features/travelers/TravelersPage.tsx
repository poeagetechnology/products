import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';
import { exportToCsv } from '@/utils/export';
import { uid } from '@/utils/cn';
import type { Traveler } from '@/types/models';
import { toast } from 'sonner';

export const TravelersPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const travelers = useLiveQuery(() => db.travelers.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];

  const [form, setForm] = useState({
    bookingId: 'bk-1',
    name: '',
    age: 32,
    gender: 'Male' as Traveler['gender'],
    category: 'Adult' as Traveler['category'],
    mealPreference: 'Vegetarian',
    roomGroupLabel: 'Room-1',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const bk = bookings.find((b) => b.id === form.bookingId);
    if (!bk) return toast.error('Select a booking.');
    const ref = await nextReference('traveler');
    const now = new Date().toISOString();
    await db.travelers.add({
      id: uid('trv'),
      referenceNumber: ref,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      destinationName: bk.destinationName,
      departureDate: bk.departureDate,
      name: form.name,
      age: form.age,
      gender: form.gender,
      category: form.category,
      nationality: 'Indian (Demo)',
      phone: '+91 98XXX XX555',
      emergencyContact: '+91 98XXX XX999',
      roomGroupLabel: form.roomGroupLabel,
      mealPreference: form.mealPreference,
      accessibilityNotes: '',
      documentStatus: 'Pending',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Traveler ${ref} added to ${bk.referenceNumber}.`);
    setOpen(false);
    setForm({ ...form, name: '' });
  };

  const columns: ColumnDef<Traveler>[] = [
    { accessorKey: 'referenceNumber', header: 'Traveler ID', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name (Fictional)', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'age', header: 'Age', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'departureDate', header: 'Departure', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'roomGroupLabel', header: 'Room Group' },
    { accessorKey: 'documentStatus', header: 'Doc Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Traveler Records & Passenger Manifests"
        subtitle="Fictional traveler records linked to bookings. No real passport or government IDs are collected."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Traveler</Button>}
      />
      <DataTable
        data={travelers}
        columns={columns}
        searchPlaceholder="Search traveler ID, name, booking ref..."
        onExportCsv={(rows) =>
          exportToCsv('poeage-traveler-manifest', rows as unknown as Record<string, unknown>[], [
            { key: 'referenceNumber', label: 'Traveler ID' },
            { key: 'name', label: 'Name' },
            { key: 'bookingRef', label: 'Booking Ref' },
            { key: 'destinationName', label: 'Destination' },
            { key: 'category', label: 'Category' },
            { key: 'roomGroupLabel', label: 'Room Group' },
          ])
        }
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Fictional Traveler">
        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <Label>Booking *</Label>
            <Select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
              {bookings.map((b) => <option key={b.id} value={b.id}>{b.referenceNumber} — {b.customerName} ({b.destinationName})</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Fictional Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Age</Label><Input type="number" min={0} value={form.age} onChange={(e) => setForm({ ...form, age: Number(e.target.value) })} /></div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Traveler['category'] })}>
                <option value="Adult">Adult</option>
                <option value="Child">Child</option>
                <option value="Infant">Infant</option>
              </Select>
            </div>
            <div><Label>Room Group</Label><Input value={form.roomGroupLabel} onChange={(e) => setForm({ ...form, roomGroupLabel: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Add Traveler</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
