import { useState, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, ArrowLeft, MapPin, Droplets, FileSignature, Receipt, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { Customer, CustomerCategory } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, Textarea, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { nowISO, uid } from '@/utils/format';
import { calculateInvoiceOutstanding } from '@/domain/calculations';

const CATEGORIES: CustomerCategory[] = [
  'Residential', 'Apartment Association', 'Retail Store', 'Restaurant',
  'Office', 'Educational Institution', 'Hospital', 'Hotel', 'Industrial Establishment', 'Commercial Property',
];

export function CustomersPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const customers = useLiveQuery(() => db.customers.reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];

  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState({
    name: '', contactPerson: '', phone: '', email: '', billingAddress: '',
    city: 'Erode', locality: 'Erode', postalCode: '638001',
    category: 'Residential' as CustomerCategory, branchId: 'br-erode',
    preferredWindow: '10:00 AM - 01:00 PM', paymentTerms: 'Net 15 Days', notes: '',
  });

  const purifierCounts = useMemo(() => {
    const m = new Map<string, number>();
    purifiers.forEach((p) => m.set(p.customerId, (m.get(p.customerId) || 0) + 1));
    return m;
  }, [purifiers]);

  const filtered = useMemo(
    () => (catFilter === 'all' ? customers : customers.filter((c) => c.category === catFilter)),
    [customers, catFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) {
      toast.error('Customer name and phone placeholder are required.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-CUS');
    const locCode = await nextRef('POEAGE-LOC');
    const cid = uid();
    await db.transaction('rw', db.customers, db.locations, async () => {
      await db.customers.add({
        id: cid, customerCode: code, name: form.name.trim(), contactPerson: form.contactPerson.trim() || form.name.trim(),
        phone: form.phone.trim(), email: form.email.trim() || 'customer@example.com',
        billingAddress: form.billingAddress || `${form.locality}, ${form.city} (Fictional)`,
        city: form.city, locality: form.locality, postalCode: form.postalCode, category: form.category,
        branchId: form.branchId, preferredWindow: form.preferredWindow, paymentTerms: form.paymentTerms,
        notes: form.notes, active: true, createdAt: ts, updatedAt: ts,
      });
      await db.locations.add({
        id: uid(), locationCode: locCode, customerId: cid, name: `${form.name.trim()} — Primary`,
        propertyCategory: form.category, address: form.billingAddress || `${form.locality}, ${form.city} (Fictional)`,
        city: form.city, locality: form.locality, postalCode: form.postalCode,
        contactPerson: form.contactPerson.trim() || form.name.trim(), phone: form.phone.trim(),
        preferredWindow: form.preferredWindow, waterSource: 'Municipal Supply', active: true, createdAt: ts, updatedAt: ts,
      });
    });
    await logActivity({ module: 'Customers', action: 'Created', recordRef: code, description: `Registered customer ${form.name}`, path: `/customers/${cid}` });
    toast.success(`Customer ${code} added`);
    setModalOpen(false);
    navigate(`/customers/${cid}`);
  };

  const columns: ColumnDef<Customer>[] = [
    { accessorKey: 'customerCode', header: 'Customer ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.customerCode}</span> },
    { accessorKey: 'name', header: 'Customer Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'phone', header: 'Phone', cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone}</span> },
    { id: 'purifiers', header: 'Purifiers', cell: ({ row }) => <span className="tabular-nums font-medium">{purifierCounts.get(row.original.id) || 0}</span> },
    { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customers"
        description="Central directory of residential and commercial water purifier customers (fictional demo records)."
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Customer</Button>}
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search customers..."
        onRowClick={(row) => navigate(`/customers/${row.id}`)}
        exportTitle="Customers"
        exportColumns={[
          { header: 'Customer ID', accessor: (r) => r.customerCode },
          { header: 'Name', accessor: (r) => r.name },
          { header: 'Category', accessor: (r) => r.category },
          { header: 'City', accessor: (r) => r.city },
          { header: 'Phone', accessor: (r) => r.phone },
        ]}
        filters={
          <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="w-48">
            <option value="all">All Categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </Select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Register Customer"
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreate}>Save Customer</Button>
          </>
        }
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div><Label>Customer / Business Name *</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
          <div><Label>Contact Person</Label><Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
          <div><Label>Phone Placeholder *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98400 00000" required /></div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Branch</Label><Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Locality</Label><Input value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Billing Address (Fictional)</Label><Input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} /></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'locations' | 'purifiers' | 'requests' | 'amc' | 'invoices'>('overview');

  const details = useLiveQuery(async () => {
    if (!id) return null;
    const customer = await db.customers.get(id);
    if (!customer) return null;
    const [locations, purifiers, requests, amcs, invoices] = await Promise.all([
      db.locations.where('customerId').equals(id).toArray(),
      db.installedPurifiers.where('customerId').equals(id).toArray(),
      db.serviceRequests.where('customerId').equals(id).toArray(),
      db.amcContracts.where('customerId').equals(id).toArray(),
      db.invoices.where('customerId').equals(id).toArray(),
    ]);
    return { customer, locations, purifiers, requests, amcs, invoices };
  }, [id]);

  if (details === undefined) return <div className="text-sm text-muted-foreground p-6">Loading customer...</div>;
  if (!details) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm font-medium">Customer record not found.</p>
        <Button className="mt-4" variant="outline" onClick={() => navigate('/customers')}>Back to Customers</Button>
      </Card>
    );
  }

  const { customer, locations, purifiers, requests, amcs, invoices } = details;
  const totalInvoiced = invoices.reduce((s, i) => s + i.totalPaise, 0);
  const totalPaid = invoices.reduce((s, i) => s + i.paidPaise, 0);
  const totalOut = invoices.reduce((s, i) => s + calculateInvoiceOutstanding(i), 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/customers')}>
          <ArrowLeft className="h-4 w-4" /> Customers
        </Button>
      </div>
      <PageHeader
        title={customer.name}
        description={`${customer.customerCode} • ${customer.category} • ${customer.city}`}
        badge={<StatusBadge status={customer.active ? 'Active' : 'Inactive'} />}
      />

      {/* Financial summary strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Installed Purifiers</div><div className="text-xl font-heading font-semibold tabular-nums mt-0.5">{purifiers.length}</div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Total Invoiced</div><div className="text-xl font-heading font-semibold mt-0.5"><CurrencyDisplay paise={totalInvoiced} /></div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Total Collected</div><div className="text-xl font-heading font-semibold text-[#15803D] mt-0.5"><CurrencyDisplay paise={totalPaid} /></div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Outstanding Balance</div><div className="text-xl font-heading font-semibold text-[#DC2626] mt-0.5"><CurrencyDisplay paise={totalOut} /></div></Card>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {([
          ['overview', 'Overview', null],
          ['locations', `Locations (${locations.length})`, MapPin],
          ['purifiers', `Purifiers (${purifiers.length})`, Droplets],
          ['requests', `Service (${requests.length})`, AlertCircle],
          ['amc', `AMC (${amcs.length})`, FileSignature],
          ['invoices', `Invoices (${invoices.length})`, Receipt],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setTab(key)}
            className={`px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === key ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div><div className="text-xs text-muted-foreground">Contact Person</div><div className="font-medium">{customer.contactPerson}</div></div>
          <div><div className="text-xs text-muted-foreground">Phone Placeholder</div><div className="font-mono text-xs">{customer.phone}</div></div>
          <div><div className="text-xs text-muted-foreground">Email</div><div>{customer.email}</div></div>
          <div><div className="text-xs text-muted-foreground">Billing Address</div><div>{customer.billingAddress}</div></div>
          <div><div className="text-xs text-muted-foreground">Preferred Window</div><div>{customer.preferredWindow}</div></div>
          <div><div className="text-xs text-muted-foreground">Payment Terms</div><div>{customer.paymentTerms}</div></div>
          {customer.notes && <div className="sm:col-span-2 lg:col-span-3"><div className="text-xs text-muted-foreground">Notes</div><div>{customer.notes}</div></div>}
        </Card>
      )}

      {tab === 'locations' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {locations.map((loc) => (
            <Card key={loc.id} className="p-4 text-sm space-y-1">
              <div className="flex items-center justify-between"><span className="font-semibold">{loc.name}</span><span className="font-mono text-xs text-primary">{loc.locationCode}</span></div>
              <div className="text-xs text-muted-foreground">{loc.address}</div>
              <div className="text-xs">Customer-reported water source: <span className="font-medium">{loc.waterSource}</span></div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'purifiers' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {purifiers.map((p) => (
            <Card key={p.id} className="p-4 cursor-pointer hover:border-primary/40" onClick={() => navigate(`/installed-purifiers/${p.id}`)}>
              <div className="flex items-center justify-between"><span className="font-semibold">{p.brand} {p.model}</span><StatusBadge status={p.status} /></div>
              <div className="text-xs font-mono text-muted-foreground mt-1">{p.assetCode} • SN: {p.serialNumber}</div>
              <div className="text-xs text-muted-foreground mt-1">Installed: <DateDisplay date={p.installationDate} /> • Warranty until: <DateDisplay date={p.warrantyExpiry} /></div>
            </Card>
          ))}
        </div>
      )}

      {tab === 'requests' && (
        <Card className="divide-y divide-border">
          {requests.length === 0 ? <div className="p-6 text-xs text-muted-foreground text-center">No service requests yet.</div> : requests.map((r) => (
            <div key={r.id} className="p-3.5 flex items-center justify-between gap-2 text-sm">
              <div><div className="font-medium"><span className="font-mono text-xs text-primary mr-2">{r.ticketNumber}</span>{r.category}</div><div className="text-xs text-muted-foreground">{r.reportedComplaint}</div></div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'amc' && (
        <Card className="divide-y divide-border">
          {amcs.length === 0 ? <div className="p-6 text-xs text-muted-foreground text-center">No AMC contracts linked.</div> : amcs.map((a) => (
            <div key={a.id} className="p-3.5 flex items-center justify-between gap-2 text-sm cursor-pointer hover:bg-secondary/40" onClick={() => navigate(`/amc-contracts/${a.id}`)}>
              <div><div className="font-medium"><span className="font-mono text-xs text-primary mr-2">{a.contractNumber}</span>{a.planName}</div><div className="text-xs text-muted-foreground">Visits: {a.completedVisits}/{a.includedVisits} • Expires <DateDisplay date={a.expiryDate} /></div></div>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'invoices' && (
        <Card className="divide-y divide-border">
          {invoices.length === 0 ? <div className="p-6 text-xs text-muted-foreground text-center">No invoices recorded.</div> : invoices.map((inv) => (
            <div key={inv.id} className="p-3.5 flex items-center justify-between gap-2 text-sm">
              <div><div className="font-medium"><span className="font-mono text-xs text-primary mr-2">{inv.invoiceNumber}</span>{inv.sourceCategory}</div><div className="text-xs text-muted-foreground"><DateDisplay date={inv.invoiceDate} /> • Outstanding: <CurrencyDisplay paise={calculateInvoiceOutstanding(inv)} /></div></div>
              <div className="flex items-center gap-2"><CurrencyDisplay paise={inv.totalPaise} /><StatusBadge status={inv.status} /></div>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
