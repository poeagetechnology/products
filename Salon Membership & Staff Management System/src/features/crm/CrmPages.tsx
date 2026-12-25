import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, Star, Users, TrendingUp, PhoneCall } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge, Tabs } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';

export function CustomersPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '', email: '', city: 'Erode', branchId: 'br-erode' });

  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const memberships = useLiveQuery(() => db.memberships.toArray(), []) || [];

  const rows = useMemo(() => {
    const brMap = new Map(branches.map((b) => [b.id, b.city]));
    const memMap = new Map<string, string>();
    for (const m of memberships) {
      if (m.status === 'Active' || !memMap.has(m.customerId)) memMap.set(m.customerId, m.status);
    }
    return customers
      .filter((c) => activeBranchId === 'all' || c.branchId === activeBranchId)
      .map((c) => ({
        ...c,
        branchCity: brMap.get(c.branchId) || c.city,
        membershipStatus: memMap.get(c.id) || 'None',
      }));
  }, [customers, branches, memberships, activeBranchId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Customer name is required');
    const now = new Date().toISOString();
    const refNumber = await nextRef('CUS');
    await db.customers.add({
      id: newId(),
      refNumber,
      branchId: form.branchId,
      name: form.name.trim(),
      phoneMasked: form.phone ? '******' + form.phone.slice(-4) : '******0000',
      email: form.email || 'demo@example.com',
      city: form.city,
      preferredLanguage: 'English',
      segment: 'New Customers',
      referralSource: 'Walk-In',
      commPreference: 'In-Person',
      totalVisits: 0,
      totalSpentPaise: 0,
      outstandingPaise: 0,
      advanceBalancePaise: 0,
      loyaltyPoints: 0,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    toast.success(`Customer ${refNumber} added`);
    setOpen(false);
    setForm({ name: '', phone: '', email: '', city: 'Erode', branchId: 'br-erode' });
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'ID', cell: ({ getValue }) => <span className="ref-code text-xs text-primary font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Customer Name' },
    { accessorKey: 'phoneMasked', header: 'Phone', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'segment', header: 'Segment' },
    { accessorKey: 'membershipStatus', header: 'Membership', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'totalVisits', header: 'Visits', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'totalSpentPaise', header: 'Lifetime Value', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'lastVisitDate', header: 'Last Visit', cell: ({ getValue }) => formatDate(getValue() as string) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Customer Directory"
        description="Unified customer CRM across all branches (fictional masked contacts only)."
        actions={<Button onClick={() => setOpen(true)}><Plus className="w-4 h-4" /> Add Customer</Button>}
      />
      <DataTable data={rows} columns={columns} title="Customers" exportFilename="poeage-customers" onRowClick={(r) => navigate(`/customers/${r.id}`)} />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Fictional Customer">
        <form onSubmit={handleAdd} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Full Name" required><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Phone (last 4 masked)"><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          <Field label="Example Email"><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></Field>
          <Field label="Home Branch">
            <Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </Select>
          </Field>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Customer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CustomerDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const data = useLiveQuery(async () => {
    if (!id) return null;
    const customer = await db.customers.get(id);
    if (!customer) return null;
    const [memberships, appointments, invoices, followUps] = await Promise.all([
      db.memberships.where('customerId').equals(id).toArray(),
      db.appointments.where('customerId').equals(id).toArray(),
      db.invoices.where('customerId').equals(id).toArray(),
      db.customerFollowUps.where('customerId').equals(id).toArray(),
    ]);
    return { customer, memberships, appointments, invoices, followUps };
  }, [id]);

  if (!data) return <Card className="p-8 text-center text-sm text-muted-foreground">Customer not found.</Card>;
  const { customer, memberships, appointments, invoices, followUps } = data;

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="ref-code text-xs text-primary font-semibold">{customer.refNumber}</span>
          <h1 className="font-heading text-2xl font-semibold mt-1">{customer.name}</h1>
          <p className="text-xs text-muted-foreground">{customer.phoneMasked} · {customer.email} · {customer.city} · {customer.segment}</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={() => navigate('/memberships/new')}>Enroll Plan</Button>
          <Button size="sm" onClick={() => navigate('/billing/pos')}>Open POS</Button>
        </div>
      </Card>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Total Visits" value={customer.totalVisits} />
        <KpiCard label="Lifetime Value" value={formatCurrency(customer.totalSpentPaise)} tone="primary" />
        <KpiCard label="Loyalty Points" value={customer.loyaltyPoints} tone="bronze" />
        <KpiCard label="Outstanding" value={formatCurrency(customer.outstandingPaise)} tone={customer.outstandingPaise > 0 ? 'warning' : 'success'} />
      </div>
      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: 'Overview' },
          { key: 'memberships', label: 'Memberships', count: memberships.length },
          { key: 'appointments', label: 'Appointments', count: appointments.length },
          { key: 'invoices', label: 'Invoices', count: invoices.length },
          { key: 'followups', label: 'Follow-Ups', count: followUps.length },
        ]}
      />
      {tab === 'overview' && (
        <Card className="p-5 grid sm:grid-cols-2 gap-4 text-sm">
          <div><div className="text-xs text-muted-foreground">Preferred Language</div><div className="font-medium">{customer.preferredLanguage}</div></div>
          <div><div className="text-xs text-muted-foreground">Referral Source</div><div className="font-medium">{customer.referralSource}</div></div>
          <div><div className="text-xs text-muted-foreground">Communication Preference</div><div className="font-medium">{customer.commPreference}</div></div>
          <div><div className="text-xs text-muted-foreground">Service Preferences</div><div className="font-medium">{customer.preferences || 'None noted'}</div></div>
        </Card>
      )}
      {tab === 'memberships' && (
        <Card className="p-4 space-y-2">
          {memberships.length === 0 ? <p className="text-xs text-muted-foreground">No memberships yet.</p> : memberships.map((m) => (
            <button key={m.id} onClick={() => navigate(`/memberships/${m.id}`)} className="w-full p-3 rounded-lg bg-secondary/50 flex justify-between text-xs hover:bg-secondary">
              <span><strong className="ref-code mr-2">{m.refNumber}</strong>{m.planSnapshotName}</span>
              <StatusBadge status={m.status} />
            </button>
          ))}
        </Card>
      )}
      {tab === 'appointments' && (
        <Card className="p-4 space-y-2">
          {appointments.map((a) => (
            <div key={a.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between text-xs">
              <span><strong className="ref-code mr-2">{a.date}</strong>{a.serviceName}</span>
              <StatusBadge status={a.status} />
            </div>
          ))}
        </Card>
      )}
      {tab === 'invoices' && (
        <Card className="p-4 space-y-2">
          {invoices.map((i) => (
            <div key={i.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between text-xs">
              <span><strong className="ref-code mr-2">{i.refNumber}</strong>{i.invoiceType} · {formatCurrency(i.grandTotalPaise)}</span>
              <StatusBadge status={i.status} />
            </div>
          ))}
        </Card>
      )}
      {tab === 'followups' && (
        <Card className="p-4 space-y-2">
          {followUps.map((f) => (
            <div key={f.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between text-xs">
              <span>{f.category} · {formatDate(f.scheduledDate)}</span>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

export function CustomerSegmentsPage() {
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const grouped = useMemo(() => {
    const map = new Map<string, { count: number; value: number }>();
    for (const c of customers) {
      const prev = map.get(c.segment) || { count: 0, value: 0 };
      map.set(c.segment, { count: prev.count + 1, value: prev.value + c.totalSpentPaise });
    }
    return Array.from(map.entries()).map(([segment, stats]) => ({ segment, ...stats }));
  }, [customers]);

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Segments" description="Rule-based transparent segmentation driven by visits, spend, and membership status." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {grouped.map((g) => (
          <Card key={g.segment} className="p-4">
            <div className="flex items-start justify-between">
              <h3 className="font-heading text-sm font-semibold">{g.segment}</h3>
              <Users className="w-4 h-4 text-primary" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-heading text-2xl font-semibold tabular-nums">{g.count}</span>
              <span className="text-xs text-muted-foreground tabular-nums">{formatCurrency(g.value)}</span>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function VisitHistoryPage() {
  const checkIns = useLiveQuery(() => db.memberCheckIns.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = checkIns.map((c) => ({ ...c, customerName: cMap.get(c.customerId) || 'Customer' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Visit ID', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'serviceRequested', header: 'Service Requested' },
    { accessorKey: 'checkInTime', header: 'Visit Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Visit History" description="Complete log of member check-ins and branch visits." />
      <DataTable data={rows} columns={columns} title="Visit History" exportFilename="poeage-visits" />
    </div>
  );
}

export function FollowUpsPage() {
  const followUps = useLiveQuery(() => db.customerFollowUps.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = followUps.map((f) => ({ ...f, customerName: cMap.get(f.customerId) || 'Member' }));

  const markDone = async (id: string) => {
    await db.customerFollowUps.update(id, { status: 'Completed', outcome: 'Contacted (Local Demo)' });
    toast.success('Follow-up marked completed');
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'category', header: 'Follow-Up Type' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'scheduledTime', header: 'Time' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button size="sm" variant="outline" onClick={() => markDone(row.original.id)}>Complete</Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Follow-Ups" description="Local retention reminders and callback logs (no external SMS/WhatsApp sent)." />
      <DataTable data={rows} columns={columns} title="Follow-Ups" exportFilename="poeage-followups" />
    </div>
  );
}

export function RetentionPage() {
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const memberships = useLiveQuery(() => db.memberships.toArray(), []) || [];
  const active = memberships.filter((m) => m.status === 'Active').length;
  const expired = memberships.filter((m) => m.status === 'Expired').length;
  const inactive = customers.filter((c) => c.segment === 'Inactive Members' || c.segment === 'Recently Expired Members');

  return (
    <div className="space-y-5">
      <PageHeader title="Customer Retention Engine" description="Rule-based retention metrics and recovery worklists." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Active Club Members" value={active} icon={<TrendingUp className="w-4 h-4" />} tone="success" />
        <KpiCard label="Recently Expired" value={expired} icon={<Users className="w-4 h-4" />} tone="error" />
        <KpiCard label="Recovery Candidates" value={inactive.length} icon={<PhoneCall className="w-4 h-4" />} tone="warning" />
      </div>
      <Card className="p-4">
        <h3 className="font-heading text-sm font-semibold mb-3">Members Requiring Recovery Outreach</h3>
        <div className="divide-y divide-border/60">
          {inactive.slice(0, 15).map((c) => (
            <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
              <div>
                <div className="font-medium">{c.name} <span className="ref-code text-muted-foreground ml-1">{c.refNumber}</span></div>
                <div className="text-muted-foreground">{c.segment} · Last visit {formatDate(c.lastVisitDate)}</div>
              </div>
              <StatusBadge status="Follow-Up Required" />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function FeedbackPage() {
  const feedback = useLiveQuery(() => db.customerFeedback.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = feedback.map((f) => ({ ...f, customerName: cMap.get(f.customerId) || 'Customer' }));
  const avg = feedback.length ? (feedback.reduce((s, f) => s + f.overallRating, 0) / feedback.length).toFixed(1) : '0.0';

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'overallRating', header: 'Rating', cell: ({ getValue }) => <span className="inline-flex items-center gap-1 font-semibold"><Star className="w-3.5 h-3.5 text-bronze fill-bronze" />{String(getValue())}/5</span> },
    { accessorKey: 'comments', header: 'Comments' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Feedback & Quality" description={`Internal demonstration feedback (Average rating: ${avg}/5).`} />
      <DataTable data={rows} columns={columns} title="Customer Feedback" exportFilename="poeage-feedback" />
    </div>
  );
}
