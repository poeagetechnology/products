import { useState, useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, UserCheck } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { CustomerCategory, Lead, LeadStatus, WaterSource } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Input, Label, Select, Textarea, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { formatINR, nowISO, toPaise, todayISO, uid } from '@/utils/format';

const STATUSES: LeadStatus[] = [
  'New', 'Contacted', 'Follow-up Scheduled', 'Customer Visit Required',
  'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold',
];
const REQUIREMENTS = [
  'New Water Purifier', 'Replacement Purifier', 'New Installation',
  'Existing Purifier Service', 'Filter Replacement', 'Membrane Replacement',
  'AMC Enquiry', 'Commercial Purifier Enquiry', 'General Product Enquiry',
];
const CATEGORIES: CustomerCategory[] = [
  'Residential', 'Apartment Association', 'Retail Store', 'Restaurant',
  'Office', 'Educational Institution', 'Hospital', 'Hotel', 'Industrial Establishment', 'Commercial Property',
];
const WATER_SOURCES: WaterSource[] = ['Municipal Supply', 'Borewell', 'Tanker Supply', 'Mixed Source', 'Other Customer-Reported Source'];

export function LeadsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const leads = useLiveQuery(() => db.leads.reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.filter((s) => s.role === 'sales' || s.role === 'admin').toArray(), []) ?? [];

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(searchParams.get('new') === '1');
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState({
    customerName: '', phone: '', email: '', city: 'Erode', locality: 'Erode',
    category: 'Residential' as CustomerCategory, waterSource: 'Municipal Supply' as WaterSource,
    requirementCategory: 'New Water Purifier', preferredProductCategory: 'RO + UV Purifiers',
    estimatedRupees: '12499', source: 'Referral', branchId: 'br-erode',
    assignedExecutiveId: 'st-sales1', followUpDate: todayISO(), status: 'New' as LeadStatus, notes: '',
  });

  const filtered = useMemo(
    () => (statusFilter === 'all' ? leads : leads.filter((l) => l.status === statusFilter)),
    [leads, statusFilter]
  );

  const openNew = () => {
    setEditing(null);
    setForm({
      customerName: '', phone: '', email: '', city: 'Erode', locality: 'Erode',
      category: 'Residential', waterSource: 'Municipal Supply',
      requirementCategory: 'New Water Purifier', preferredProductCategory: 'RO + UV Purifiers',
      estimatedRupees: '12499', source: 'Referral', branchId: branches[0]?.id || 'br-erode',
      assignedExecutiveId: staff[0]?.id || '', followUpDate: todayISO(), status: 'New', notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (l: Lead) => {
    setEditing(l);
    setForm({
      customerName: l.customerName, phone: l.phone, email: l.email, city: l.city, locality: l.locality,
      category: l.category, waterSource: l.waterSource, requirementCategory: l.requirementCategory,
      preferredProductCategory: l.preferredProductCategory,
      estimatedRupees: String(l.estimatedValuePaise / 100), source: l.source,
      branchId: l.branchId, assignedExecutiveId: l.assignedExecutiveId || '',
      followUpDate: l.followUpDate, status: l.status, notes: l.notes || '',
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim() || !form.phone.trim()) {
      toast.error('Customer name and contact placeholder are required.');
      return;
    }
    const ts = nowISO();
    if (editing) {
      await db.leads.update(editing.id, {
        customerName: form.customerName.trim(), phone: form.phone.trim(), email: form.email.trim(),
        city: form.city, locality: form.locality, category: form.category, waterSource: form.waterSource,
        requirementCategory: form.requirementCategory, preferredProductCategory: form.preferredProductCategory,
        estimatedValuePaise: toPaise(form.estimatedRupees), source: form.source,
        branchId: form.branchId, assignedExecutiveId: form.assignedExecutiveId || undefined,
        followUpDate: form.followUpDate, status: form.status, notes: form.notes, updatedAt: ts,
      });
      await logActivity({ module: 'Leads', action: 'Updated', recordRef: editing.leadCode, description: `Updated lead ${form.customerName}` });
      toast.success('Lead updated');
    } else {
      const code = await nextRef('POEAGE-LD');
      await db.leads.add({
        id: uid(), leadCode: code, customerName: form.customerName.trim(), phone: form.phone.trim(),
        email: form.email.trim() || 'prospect@example.com', city: form.city, locality: form.locality,
        category: form.category, waterSource: form.waterSource, hasExistingPurifier: false,
        requirementCategory: form.requirementCategory, preferredProductCategory: form.preferredProductCategory,
        estimatedValuePaise: toPaise(form.estimatedRupees), installationRequired: true, source: form.source,
        branchId: form.branchId, assignedExecutiveId: form.assignedExecutiveId || undefined,
        followUpDate: form.followUpDate, status: form.status, notes: form.notes, createdAt: ts, updatedAt: ts,
      });
      await logActivity({ module: 'Leads', action: 'Created', recordRef: code, description: `Added lead ${form.customerName}` });
      toast.success(`Lead ${code} created`);
    }
    setModalOpen(false);
  };

  const convertToCustomer = async (lead: Lead) => {
    if (lead.convertedCustomerId) {
      navigate(`/customers/${lead.convertedCustomerId}`);
      return;
    }
    const ts = nowISO();
    const cusCode = await nextRef('POEAGE-CUS');
    const locCode = await nextRef('POEAGE-LOC');
    const cid = uid();
    await db.transaction('rw', db.customers, db.locations, db.leads, async () => {
      await db.customers.add({
        id: cid, customerCode: cusCode, name: lead.customerName, contactPerson: lead.customerName,
        phone: lead.phone, email: lead.email, billingAddress: `${lead.locality}, ${lead.city} (Fictional)`,
        city: lead.city, locality: lead.locality, postalCode: '638001', category: lead.category,
        branchId: lead.branchId, preferredWindow: '10:00 AM - 01:00 PM', paymentTerms: 'Net 15 Days',
        notes: `Converted from lead ${lead.leadCode}. ${lead.notes || ''}`, active: true, createdAt: ts, updatedAt: ts,
      });
      await db.locations.add({
        id: uid(), locationCode: locCode, customerId: cid, name: `${lead.customerName} — Primary`,
        propertyCategory: lead.category, address: `${lead.locality}, ${lead.city} (Fictional)`,
        city: lead.city, locality: lead.locality, postalCode: '638001', contactPerson: lead.customerName,
        phone: lead.phone, preferredWindow: '10:00 AM - 01:00 PM', waterSource: lead.waterSource,
        active: true, createdAt: ts, updatedAt: ts,
      });
      await db.leads.update(lead.id, { status: 'Won', convertedCustomerId: cid, updatedAt: ts });
    });
    await logActivity({ module: 'Leads', action: 'Converted', recordRef: lead.leadCode, description: `Converted to customer ${cusCode}`, path: `/customers/${cid}` });
    toast.success(`Converted to customer ${cusCode}`);
    navigate(`/customers/${cid}`);
  };

  const columns: ColumnDef<Lead>[] = [
    { accessorKey: 'leadCode', header: 'Lead ID', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.leadCode}</span> },
    { accessorKey: 'customerName', header: 'Customer Name', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'phone', header: 'Contact', cell: ({ row }) => <span className="font-mono text-xs">{row.original.phone}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'requirementCategory', header: 'Requirement' },
    { accessorKey: 'city', header: 'Location' },
    { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: ({ row }) => <CurrencyDisplay paise={row.original.estimatedValuePaise} /> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ row }) => <DateDisplay date={row.original.followUpDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => openEdit(row.original)}>Edit</Button>
          {!row.original.convertedCustomerId && row.original.status !== 'Lost' && (
            <Button variant="secondary" size="sm" onClick={() => convertToCustomer(row.original)} title="Convert to Customer">
              <UserCheck className="h-3.5 w-3.5" /> Convert
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Leads & Enquiries"
        description="Track purifier sales enquiries, service requests, follow-ups and lead-to-customer conversions."
        actions={<Button onClick={openNew}><Plus className="h-4 w-4" /> New Lead</Button>}
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search leads..."
        exportTitle="Leads"
        exportColumns={[
          { header: 'Lead ID', accessor: (r) => r.leadCode },
          { header: 'Customer', accessor: (r) => r.customerName },
          { header: 'Phone', accessor: (r) => r.phone },
          { header: 'Requirement', accessor: (r) => r.requirementCategory },
          { header: 'Est. Value', accessor: (r) => formatINR(r.estimatedValuePaise) },
          { header: 'Status', accessor: (r) => r.status },
        ]}
        filters={
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44">
            <option value="all">All Statuses</option>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Lead ${editing.leadCode}` : 'Add New Lead'}
        footer={
          <>
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>{editing ? 'Save Changes' : 'Create Lead'}</Button>
          </>
        }
      >
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div><Label>Customer Name *</Label><Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required /></div>
          <div><Label>Phone Placeholder *</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 90000 00000" required /></div>
          <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" /></div>
          <div><Label>Customer Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}>{CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Locality</Label><Input value={form.locality} onChange={(e) => setForm({ ...form, locality: e.target.value })} /></div>
          <div><Label>Requirement</Label><Select value={form.requirementCategory} onChange={(e) => setForm({ ...form, requirementCategory: e.target.value })}>{REQUIREMENTS.map((r) => <option key={r} value={r}>{r}</option>)}</Select></div>
          <div><Label>Customer-Reported Water Source</Label><Select value={form.waterSource} onChange={(e) => setForm({ ...form, waterSource: e.target.value as WaterSource })}>{WATER_SOURCES.map((w) => <option key={w} value={w}>{w}</option>)}</Select></div>
          <div><Label>Estimated Value (₹)</Label><Input type="number" min="0" value={form.estimatedRupees} onChange={(e) => setForm({ ...form, estimatedRupees: e.target.value })} /></div>
          <div><Label>Follow-up Date</Label><Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} /></div>
          <div><Label>Status</Label><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>{STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}</Select></div>
          <div><Label>Branch</Label><Select value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Notes</Label><Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}
