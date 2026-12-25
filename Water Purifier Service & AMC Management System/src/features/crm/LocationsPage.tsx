import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { CustomerLocation, WaterSource } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Input, Label, Select, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { nowISO, uid } from '@/utils/format';

const SOURCES: WaterSource[] = ['Municipal Supply', 'Borewell', 'Tanker Supply', 'Mixed Source', 'Other Customer-Reported Source'];

export function LocationsPage() {
  const locations = useLiveQuery(() => db.locations.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '', name: '', address: '', city: 'Erode', locality: 'Erode',
    postalCode: '638001', contactPerson: '', phone: '', preferredWindow: '10:00 AM - 01:00 PM',
    waterSource: 'Municipal Supply' as WaterSource,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerId || !form.name.trim()) {
      toast.error('Select a customer and enter a location name.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-LOC');
    await db.locations.add({
      id: uid(), locationCode: code, customerId: form.customerId, name: form.name.trim(),
      propertyCategory: 'Residential', address: form.address || `${form.locality}, ${form.city} (Fictional)`,
      city: form.city, locality: form.locality, postalCode: form.postalCode,
      contactPerson: form.contactPerson || 'Site Contact', phone: form.phone || '+91 90000 00000',
      preferredWindow: form.preferredWindow, waterSource: form.waterSource, active: true, createdAt: ts, updatedAt: ts,
    });
    await logActivity({ module: 'Locations', action: 'Created', recordRef: code, description: `Added location ${form.name}` });
    toast.success(`Location ${code} created`);
    setOpen(false);
  };

  const columns: ColumnDef<CustomerLocation>[] = [
    { accessorKey: 'locationCode', header: 'Location ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.locationCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'name', header: 'Location Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'waterSource', header: 'Reported Water Source' },
    { accessorKey: 'preferredWindow', header: 'Preferred Window' },
    { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Locations"
        description="Manage multiple installation and service addresses per customer. Water source categories are customer-reported only."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Location</Button>}
      />
      <DataTable data={locations} columns={columns} searchPlaceholder="Search locations..." exportTitle="Customer Locations"
        exportColumns={[
          { header: 'ID', accessor: (r) => r.locationCode },
          { header: 'Customer', accessor: (r) => cusMap.get(r.customerId) || '' },
          { header: 'Name', accessor: (r) => r.name },
          { header: 'City', accessor: (r) => r.city },
          { header: 'Water Source', accessor: (r) => r.waterSource },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Customer Location"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Location</Button></>}
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.name}</option>)}</Select></div>
          <div><Label>Location Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g., First Floor Kitchen" required /></div>
          <div><Label>Reported Water Source</Label><Select value={form.waterSource} onChange={(e) => setForm({ ...form, waterSource: e.target.value as WaterSource })}>{SOURCES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Locality</Label><Input value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Address (Fictional)</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
