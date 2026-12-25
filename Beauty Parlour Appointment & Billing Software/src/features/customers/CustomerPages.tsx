import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Plus, Star } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, Modal, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { formatDate, formatINR, generateId, rupeesToPaise, todayISO } from '@/utils/format';
import type { Customer, CustomerEnquiry, CustomerFeedback, CustomerFollowUp } from '@/types/models';

export const CustomersPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedBranchId, activeUserName } = useAppStore();
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('+91 98*** ***88');
  const [email, setEmail] = useState('customer.demo@example.com');
  const [city, setCity] = useState('Erode');

  const brMap = useMemo(() => new Map(branches.map((b) => [b.id, b])), [branches]);
  const data = useMemo(
    () => customers.filter((c) => (selectedBranchId === 'all' ? true : c.branchId === selectedBranchId)),
    [customers, selectedBranchId],
  );

  const handleAdd = async () => {
    if (!name.trim()) return toast.error('Customer name is required.');
    const ref = await nextRef('CUS', false);
    const id = generateId();
    const now = new Date().toISOString();
    const branchId = selectedBranchId === 'all' ? 'br-erode' : selectedBranchId;
    await db.customers.add({
      id,
      ref,
      branchId,
      preferredBranchId: branchId,
      name: name.trim(),
      phone,
      email,
      city,
      preferredServices: [],
      communicationPreference: 'Phone',
      loyaltyPoints: 0,
      notes: 'Fictional customer added locally.',
      tags: ['New'],
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    await logActivity({ branchId, module: 'Customers', recordRef: ref, action: 'Create', summary: `Added customer ${name}.` });
    toast.success(`Customer ${ref} created.`);
    setName('');
    setOpen(false);
  };

  const columns: ColumnDef<Customer>[] = [
    { key: 'ref', header: 'ID', sortValue: (c) => c.ref, exportValue: (c) => c.ref, render: (c) => <span className="font-mono text-xs font-semibold text-primary">{c.ref}</span> },
    { key: 'name', header: 'Customer Name', sortValue: (c) => c.name, exportValue: (c) => c.name, render: (c) => <div><p className="font-semibold text-text">{c.name}</p><p className="text-[11px] text-text-muted">{c.phone} • {c.email}</p></div> },
    { key: 'branch', header: 'Branch', exportValue: (c) => brMap.get(c.branchId)?.city ?? '', render: (c) => brMap.get(c.branchId)?.city ?? '—' },
    {
      key: 'visits',
      header: 'Visits',
      sortValue: (c) => appointments.filter((a) => a.customerId === c.id).length,
      render: (c) => <span className="tabular-nums font-medium">{appointments.filter((a) => a.customerId === c.id).length}</span>,
    },
    { key: 'loyalty', header: 'Loyalty Pts', sortValue: (c) => c.loyaltyPoints, exportValue: (c) => c.loyaltyPoints, render: (c) => <span className="tabular-nums font-semibold text-lavender">{c.loyaltyPoints} pts</span> },
    {
      key: 'sales',
      header: 'Recorded Sales',
      render: (c) => <span className="tabular-nums font-semibold">{formatINR(invoices.filter((i) => i.customerId === c.id && i.status !== 'Void').reduce((s, i) => s + i.grandTotalPaise, 0))}</span>,
    },
    { key: 'status', header: 'Status', exportValue: (c) => c.status, render: (c) => <Badge>{c.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers (CRM)"
        description="Fictional customer profiles, visit histories, loyalty balances, and beauty preferences."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Customer</Button>}
      />
      <DataTable
        data={data}
        columns={columns}
        searchPlaceholder="Search by name, ID, email..."
        statusOptions={['Active', 'VIP', 'Inactive', 'Archived']}
        getStatus={(c) => c.status}
        exportFilename="poeage-customers"
        onRowClick={(c) => navigate(`/customers/${c.id}`)}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Fictional Customer">
        <div className="space-y-4">
          <div><Label>Full Name *</Label><Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g., Priya Anand" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Masked Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
            <div><Label>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} /></div>
          </div>
          <div><Label>Example Email</Label><Input value={email} onChange={(e) => setEmail(e.target.value)} /></div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleAdd}>Save Customer</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export const CustomerDetailPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'appointments' | 'invoices' | 'packages' | 'preferences'>('overview');
  const customer = useLiveQuery(() => (id ? db.customers.get(id) : undefined), [id]);
  const appointments = useLiveQuery(() => (id ? db.appointments.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const packages = useLiveQuery(() => (id ? db.customerPackages.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const pref = useLiveQuery(() => (id ? db.customerPreferences.where('customerId').equals(id).first() : undefined), [id]);

  if (!customer) {
    return <Card className="p-10 text-center text-sm text-text-muted">Customer record not found.</Card>;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={`${customer.name}`}
        description={`${customer.ref} • ${customer.phone} • ${customer.city}`}
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/customers')}><ArrowLeft className="h-4 w-4" /> Back</Button>
            <Button onClick={() => navigate('/appointments/new')}>Book Appointment</Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {(['overview', 'appointments', 'invoices', 'packages', 'preferences'] as const).map((t) => (
          <Button key={t} size="sm" variant={tab === t ? 'primary' : 'ghost'} onClick={() => setTab(t)} className="capitalize">
            {t}
          </Button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <Card className="p-4"><p className="text-xs text-text-muted">Status</p><div className="mt-2"><Badge>{customer.status}</Badge></div></Card>
          <Card className="p-4"><p className="text-xs text-text-muted">Total Appointments</p><p className="text-2xl font-bold mt-1 tabular-nums">{appointments.length}</p></Card>
          <Card className="p-4"><p className="text-xs text-text-muted">Loyalty Balance</p><p className="text-2xl font-bold mt-1 text-lavender tabular-nums">{customer.loyaltyPoints} pts</p></Card>
          <Card className="p-4"><p className="text-xs text-text-muted">Total Invoiced</p><p className="text-2xl font-bold mt-1 text-primary tabular-nums">{formatINR(invoices.reduce((s, i) => s + i.grandTotalPaise, 0))}</p></Card>
        </div>
      )}

      {tab === 'appointments' && (
        <Card className="p-4 divide-y divide-border">
          {appointments.length === 0 ? <p className="py-6 text-center text-sm text-text-muted">No appointments yet.</p> : appointments.map((a) => (
            <div key={a.id} onClick={() => navigate(`/appointments/${a.id}`)} className="flex items-center justify-between py-3 hover:bg-soft-accent/30 px-2 cursor-pointer">
              <div><p className="text-sm font-semibold">{a.ref} — {formatDate(a.date)}</p><p className="text-xs text-text-muted">{a.startTime} to {a.endTime}</p></div>
              <Badge>{a.status}</Badge>
            </div>
          ))}
        </Card>
      )}

      {tab === 'invoices' && (
        <Card className="p-4 divide-y divide-border">
          {invoices.length === 0 ? <p className="py-6 text-center text-sm text-text-muted">No invoices yet.</p> : invoices.map((i) => (
            <div key={i.id} className="flex items-center justify-between py-3 px-2">
              <div><p className="text-sm font-semibold font-mono">{i.ref}</p><p className="text-xs text-text-muted">{formatDate(i.invoiceDate)} • {i.invoiceType}</p></div>
              <div className="flex items-center gap-3"><span className="font-bold tabular-nums">{formatINR(i.grandTotalPaise)}</span><Badge>{i.status}</Badge></div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'packages' && (
        <Card className="p-4 space-y-3">
          {packages.length === 0 ? <p className="py-6 text-center text-sm text-text-muted">This customer has no active beauty packages.</p> : packages.map((p) => (
            <div key={p.id} className="rounded-lg border border-border p-3">
              <div className="flex items-center justify-between"><p className="font-semibold text-sm">{p.packageName}</p><Badge>{p.status}</Badge></div>
              <p className="text-xs text-text-muted mt-1">Expires: {formatDate(p.expiryDate)}</p>
            </div>
          ))}
        </Card>
      )}

      {tab === 'preferences' && (
        <Card className="p-5 space-y-2 text-sm">
          <p className="text-xs text-text-muted mb-3">Staff manual reminder notes only — not a medical assessment.</p>
          <p><strong>Preferred Hairstyle:</strong> {pref?.preferredHairstyle ?? 'Not recorded'}</p>
          <p><strong>Preferred Makeup Style:</strong> {pref?.preferredMakeupStyle ?? 'Not recorded'}</p>
          <p><strong>Colour Preference:</strong> {pref?.colourPreference ?? 'Not recorded'}</p>
          <p><strong>Fragrance Preference:</strong> {pref?.fragrancePreference ?? 'Not recorded'}</p>
          <p><strong>Products to Avoid (Manual Check):</strong> {pref?.productsToAvoid ?? 'None noted'}</p>
        </Card>
      )}
    </div>
  );
};

export const EnquiriesPage: React.FC = () => {
  const { selectedBranchId, activeUserName } = useAppStore();
  const enquiries = useLiveQuery(() => db.customerEnquiries.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [customerName, setCustomerName] = useState('');
  const [requestedService, setRequestedService] = useState('Traditional Bridal Makeup');
  const [category, setCategory] = useState<CustomerEnquiry['category']>('Bridal Makeup');
  const [budget, setBudget] = useState('25000');

  const data = useMemo(
    () => enquiries.filter((e) => (selectedBranchId === 'all' ? true : e.branchId === selectedBranchId)),
    [enquiries, selectedBranchId],
  );

  const addEnquiry = async () => {
    if (!customerName.trim()) return toast.error('Customer name required.');
    const ref = await nextRef('ENQ', true);
    const now = new Date().toISOString();
    await db.customerEnquiries.add({
      id: generateId(),
      ref,
      branchId: selectedBranchId === 'all' ? 'br-erode' : selectedBranchId,
      customerName: customerName.trim(),
      phone: '+91 98*** ***45',
      category,
      preferredDate: todayISO(),
      requestedService,
      estimatedBudgetPaise: rupeesToPaise(Number(budget || 0)),
      assignedExecutiveId: 'emp-7',
      nextFollowUpDate: todayISO(),
      source: 'Phone Enquiry',
      notes: 'Created locally in demonstration mode.',
      status: 'New',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Enquiry ${ref} added.`);
    setCustomerName('');
    setOpen(false);
  };

  const columns: ColumnDef<CustomerEnquiry>[] = [
    { key: 'ref', header: 'Ref', exportValue: (e) => e.ref, render: (e) => <span className="font-mono text-xs font-semibold text-primary">{e.ref}</span> },
    { key: 'name', header: 'Lead / Customer', exportValue: (e) => e.customerName, render: (e) => <div><p className="font-semibold">{e.customerName}</p><p className="text-[11px] text-text-muted">{e.phone}</p></div> },
    { key: 'cat', header: 'Category', exportValue: (e) => e.category, render: (e) => e.category },
    { key: 'srv', header: 'Requested Service', exportValue: (e) => e.requestedService, render: (e) => e.requestedService },
    { key: 'budget', header: 'Est. Budget', sortValue: (e) => e.estimatedBudgetPaise, render: (e) => <span className="tabular-nums font-semibold">{formatINR(e.estimatedBudgetPaise)}</span> },
    { key: 'flw', header: 'Follow-Up', render: (e) => formatDate(e.nextFollowUpDate) },
    { key: 'status', header: 'Status', exportValue: (e) => e.status, render: (e) => <Badge>{e.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Enquiries"
        description="Track bridal, package, and salon enquiries from first contact to booking."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Enquiry</Button>}
      />
      <DataTable
        data={data}
        columns={columns}
        statusOptions={['New', 'Contacted', 'Consultation Scheduled', 'Quotation Prepared', 'Follow-Up Pending', 'Negotiation', 'Converted', 'Lost']}
        getStatus={(e) => e.status}
        exportFilename="poeage-enquiries"
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Customer Enquiry">
        <div className="space-y-4">
          <div><Label>Name *</Label><Input value={customerName} onChange={(e) => setCustomerName(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Select value={category} onChange={(e) => setCategory(e.target.value as CustomerEnquiry['category'])}>{['Bridal Makeup', 'Engagement Makeup', 'Party Makeup', 'Regular Beauty Services', 'Beauty Package', 'Membership'].map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
            <div><Label>Budget (₹)</Label><Input type="number" value={budget} onChange={(e) => setBudget(e.target.value)} /></div>
          </div>
          <div><Label>Requested Service</Label><Input value={requestedService} onChange={(e) => setRequestedService(e.target.value)} /></div>
          <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={addEnquiry}>Save Enquiry</Button></div>
        </div>
      </Modal>
    </div>
  );
};

export const FollowUpsPage: React.FC = () => {
  const followUps = useLiveQuery(() => db.customerFollowUps.toArray(), []) ?? [];
  const columns: ColumnDef<CustomerFollowUp>[] = [
    { key: 'name', header: 'Customer', exportValue: (f) => f.customerName, render: (f) => <span className="font-semibold">{f.customerName}</span> },
    { key: 'purpose', header: 'Purpose', exportValue: (f) => f.purpose, render: (f) => f.purpose },
    { key: 'channel', header: 'Channel (Local Note)', render: (f) => f.channel },
    { key: 'date', header: 'Due Date', render: (f) => formatDate(f.followUpDate) },
    { key: 'status', header: 'Status', render: (f) => <Badge>{f.status}</Badge> },
    {
      key: 'act',
      header: 'Action',
      render: (f) => f.status === 'Pending' ? (
        <Button size="sm" variant="outline" onClick={() => db.customerFollowUps.update(f.id, { status: 'Completed' })}>
          Mark Done
        </Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Follow-Ups" description="Local call & message reminders. No external SMS/WhatsApp is sent." />
      <DataTable data={followUps} columns={columns} statusOptions={['Pending', 'Completed', 'Rescheduled', 'Cancelled']} getStatus={(f) => f.status} exportFilename="poeage-followups" />
    </div>
  );
};

export const FeedbackPage: React.FC = () => {
  const feedback = useLiveQuery(() => db.customerFeedback.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const avg = feedback.length ? (feedback.reduce((s, f) => s + f.overallRating, 0) / feedback.length).toFixed(2) : '0';

  const columns: ColumnDef<CustomerFeedback>[] = [
    { key: 'cust', header: 'Customer', render: (f) => custMap.get(f.customerId)?.name ?? 'Customer' },
    { key: 'rating', header: 'Overall', render: (f) => <span className="inline-flex items-center gap-1 font-bold text-warning"><Star className="h-3.5 w-3.5 fill-current" /> {f.overallRating}/5</span> },
    { key: 'comment', header: 'Feedback (Demo)', render: (f) => <span className="text-xs text-text-secondary line-clamp-2 max-w-md">{f.comment}</span> },
    { key: 'status', header: 'Status', render: (f) => <Badge>{f.status}</Badge> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customer Feedback"
        description={`Fictional satisfaction ratings — Average: ${avg} / 5.0 across ${feedback.length} sample reviews.`}
      />
      <DataTable data={feedback} columns={columns} statusOptions={['New', 'Reviewed', 'Follow-Up Pending', 'Resolved']} getStatus={(f) => f.status} />
    </div>
  );
};
