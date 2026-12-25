import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { CUSTOMER_CATEGORIES, type CustomerCategory } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Customer } from '@/types/models';
import { toast } from 'sonner';

export const CustomersPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [createOpen, setCreateOpen] = useState(false);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [profileTab, setProfileTab] = useState<'overview' | 'bookings' | 'payments' | 'leads'>('overview');

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) || [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) || [];

  const [form, setForm] = useState({
    name: '',
    phone: '+91 98XXX XX444',
    email: '',
    city: 'Erode',
    category: 'Family' as CustomerCategory,
    preferredLanguage: 'Tamil',
    travelPreferences: '',
    notes: '',
  });

  const enriched = useMemo(() => {
    const base = branchId === 'all' ? customers : customers.filter((c) => c.branchId === branchId);
    return base.map((c) => {
      const cBookings = bookings.filter((b) => b.customerId === c.id && b.status !== 'Cancelled');
      const spending = cBookings.reduce((s, b) => s + b.amountPaid, 0);
      const outstanding = cBookings.reduce((s, b) => s + b.outstandingAmount, 0);
      return { ...c, totalBookings: cBookings.length, spending, outstanding };
    });
  }, [customers, bookings, branchId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Customer name is required.');
    const ref = await nextReference('customer');
    const now = new Date().toISOString();
    await db.customers.add({
      id: uid('cus'),
      referenceNumber: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      name: form.name.trim(),
      phone: form.phone,
      email: form.email || `${form.name.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
      city: form.city,
      district: form.city,
      state: 'Tamil Nadu',
      preferredLanguage: form.preferredLanguage,
      preferredDestinations: [],
      travelPreferences: form.travelPreferences,
      category: form.category,
      assignedConsultantId: 'emp-7',
      notes: form.notes,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Customer ${ref} registered.`);
    setCreateOpen(false);
    setForm({ ...form, name: '', email: '', travelPreferences: '', notes: '' });
  };

  type Row = (typeof enriched)[number];
  const columns: ColumnDef<Row>[] = [
    { accessorKey: 'referenceNumber', header: 'Customer ID', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    {
      accessorKey: 'name',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.phone}</div>
        </div>
      ),
    },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'totalBookings', header: 'Bookings', cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())}</span> },
    { accessorKey: 'spending', header: 'Lifetime Paid', cell: ({ getValue }) => <span className="tabular-nums text-success font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums text-warning font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const selBookings = selected ? bookings.filter((b) => b.customerId === selected.id) : [];
  const selPayments = selected ? payments.filter((p) => p.customerId === selected.id) : [];
  const selLeads = selected ? leads.filter((l) => l.customerId === selected.id) : [];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Directory"
        subtitle="Unified fictional CRM profiles with booking history, lifetime spending, and outstanding balances."
        actions={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" /> Add Customer
          </Button>
        }
      />

      <DataTable
        data={enriched}
        columns={columns}
        onRowClick={(r) => {
          setSelected(r);
          setProfileTab('overview');
        }}
        searchPlaceholder="Search customer ID, name, city..."
      />

      <Modal open={createOpen} onClose={() => setCreateOpen(false)} title="Register Fictional Customer">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><Label>Full Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
            <div><Label>Masked Phone</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>Demo Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
            <div>
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}>
                {CUSTOMER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div><Label>Preferred Language</Label><Input value={form.preferredLanguage} onChange={(e) => setForm({ ...form, preferredLanguage: e.target.value })} /></div>
          </div>
          <div><Label>Travel Preferences</Label><Textarea rows={2} value={form.travelPreferences} onChange={(e) => setForm({ ...form, travelPreferences: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button type="submit">Register Customer</Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `${selected.name} (${selected.referenceNumber})` : ''}
        subtitle={selected ? `${selected.city}, ${selected.state} · ${selected.category}` : ''}
        size="lg"
      >
        {selected && (
          <div className="space-y-4">
            <Tabs
              activeTab={profileTab}
              onChange={(t) => setProfileTab(t as typeof profileTab)}
              tabs={[
                { id: 'overview', label: 'Overview' },
                { id: 'bookings', label: 'Bookings', count: selBookings.length },
                { id: 'payments', label: 'Payments', count: selPayments.length },
                { id: 'leads', label: 'Leads', count: selLeads.length },
              ]}
            />
            {profileTab === 'overview' && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-lg border border-border p-3"><div className="text-xs text-muted-foreground">Phone Placeholder</div><div className="font-medium mt-0.5">{selected.phone}</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-xs text-muted-foreground">Demo Email</div><div className="font-medium mt-0.5">{selected.email}</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-xs text-muted-foreground">Preferred Language</div><div className="font-medium mt-0.5">{selected.preferredLanguage}</div></div>
                <div className="rounded-lg border border-border p-3"><div className="text-xs text-muted-foreground">Travel Preferences</div><div className="font-medium mt-0.5">{selected.travelPreferences || '—'}</div></div>
              </div>
            )}
            {profileTab === 'bookings' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selBookings.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No bookings recorded.</div> : selBookings.map((b) => (
                  <div key={b.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold text-primary">{b.referenceNumber} — {b.packageName}</div><div className="text-muted-foreground">{formatDate(b.departureDate)} · {formatINR(b.totalBookingValue)}</div></div>
                    <StatusBadge status={b.status} />
                  </div>
                ))}
              </div>
            )}
            {profileTab === 'payments' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selPayments.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No payments recorded.</div> : selPayments.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{p.referenceNumber} — {p.bookingRef}</div><div className="text-muted-foreground">{formatDate(p.paymentDate)} · {p.method}</div></div>
                    <span className="font-bold text-success tabular-nums">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            {profileTab === 'leads' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selLeads.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No leads linked.</div> : selLeads.map((l) => (
                  <div key={l.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{l.referenceNumber} — {l.destinationInterest}</div><div className="text-muted-foreground">Est. {formatINR(l.approxBudget)}</div></div>
                    <StatusBadge status={l.stage} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
