import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextRef, logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import type { CustomerCategory, Lead, LeadStatus, SolarSystemCategory } from '@/types/entities';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative, Textarea } from '@/components/ui/input';
import { formatDate, formatINR, formatRupeesToPaise, generateId, todayISO } from '@/utils/format';

const LEAD_STATUSES: LeadStatus[] = ['New', 'Contacted', 'Assessment Pending', 'Site Survey Required', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
const CATEGORIES: CustomerCategory[] = ['Residential Homeowner', 'Apartment Association', 'Retail Business', 'Commercial Office', 'Industrial Facility', 'Educational Institution', 'Hospital', 'Warehouse', 'Agricultural Business', 'Hospitality Business'];
const SYS_TYPES: SolarSystemCategory[] = ['Residential Solar', 'Commercial Solar', 'Industrial Solar', 'Hybrid Solar', 'Grid-Connected Rooftop Solar', 'Off-Grid Solar', 'Ground-Mounted Solar'];

export function LeadsPage() {
  const { currentRole, selectedBranchId } = useAppStore();
  const leads = useLiveQuery(() => db.leads.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const [statusFilter, setStatusFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    customerName: '',
    companyName: '',
    phoneMasked: '+91 98XXX 00000',
    email: '',
    city: 'Coimbatore',
    customerCategory: 'Residential Homeowner' as CustomerCategory,
    monthlyConsumptionKwh: 450,
    monthlyExpenseRupees: 3500,
    preferredSystemType: 'Residential Solar' as SolarSystemCategory,
    estimatedValueRupees: 250000,
    reportedRoofAreaSqFt: 500,
    source: 'Website enquiry' as Lead['source'],
    followUpDate: todayISO(),
    notes: '',
  });

  const filtered = useMemo(
    () =>
      leads.filter((l) => {
        if (selectedBranchId !== 'all' && l.branchId !== selectedBranchId) return false;
        if (statusFilter !== 'all' && l.status !== statusFilter) return false;
        return true;
      }),
    [leads, selectedBranchId, statusFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) {
      toast.error('Customer name is required.');
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await generateNextRef('lead');
    const id = generateId();
    const branchId = selectedBranchId === 'all' ? branches[0]?.id || 'br-cbe' : selectedBranchId;
    await db.leads.add({
      id,
      refNumber,
      customerName: form.customerName.trim(),
      companyName: form.companyName.trim() || undefined,
      phoneMasked: form.phoneMasked,
      email: form.email || 'lead@example.com',
      city: form.city,
      branchId,
      propertyType: form.customerCategory === 'Residential Homeowner' ? 'Residential' : 'Commercial',
      customerCategory: form.customerCategory,
      connectionCategory: 'LT Demo Connection',
      monthlyConsumptionKwh: Number(form.monthlyConsumptionKwh) || 0,
      monthlyExpensePaise: formatRupeesToPaise(Number(form.monthlyExpenseRupees) || 0),
      preferredSystemType: form.preferredSystemType,
      estimatedBudgetPaise: formatRupeesToPaise(Number(form.estimatedValueRupees) || 0),
      estimatedValuePaise: formatRupeesToPaise(Number(form.estimatedValueRupees) || 0),
      reportedRoofAreaSqFt: Number(form.reportedRoofAreaSqFt) || 0,
      preferredPeriod: 'Next 30 Days',
      source: form.source,
      assignedExecutiveId: employees.find((em) => em.role === 'sales_executive')?.id,
      followUpDate: form.followUpDate,
      status: 'New',
      notes: form.notes,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      role: currentRole,
      module: 'Leads',
      action: 'Created',
      recordRef: refNumber,
      description: `Added solar enquiry for ${form.customerName}.`,
      linkPath: '/leads',
    });
    toast.success(`Lead ${refNumber} created.`);
    setModalOpen(false);
    setForm({ ...form, customerName: '', companyName: '', email: '', notes: '' });
  };

  const handleConvert = async (lead: Lead) => {
    if (lead.convertedCustomerId) {
      toast.info('This lead is already converted.');
      return;
    }
    const now = new Date().toISOString();
    const cusRef = await generateNextRef('customer');
    const siteRef = await generateNextRef('site');
    const cusId = generateId();
    const siteId = generateId();

    await db.transaction('rw', [db.customers, db.customerSites, db.leads], async () => {
      await db.customers.add({
        id: cusId,
        refNumber: cusRef,
        name: lead.customerName,
        companyName: lead.companyName,
        contactPerson: lead.customerName,
        phoneMasked: lead.phoneMasked,
        email: lead.email,
        billingAddress: `Fictional Address, ${lead.city}`,
        city: lead.city,
        state: 'Tamil Nadu',
        postalCode: '641001',
        category: lead.customerCategory,
        paymentTermsDays: 15,
        assignedExecutiveId: lead.assignedExecutiveId,
        branchId: lead.branchId,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
      await db.customerSites.add({
        id: siteId,
        refNumber: siteRef,
        customerId: cusId,
        siteName: `${lead.customerName} — Primary Site`,
        propertyCategory: lead.customerCategory === 'Residential Homeowner' ? 'Residential Rooftop' : 'Commercial Rooftop',
        address: `Fictional Site Address, ${lead.city}`,
        city: lead.city,
        siteContact: lead.customerName,
        buildingType: 'Standard Structure',
        roofType: 'RCC Flat Roof',
        availableAreaSqFt: lead.reportedRoofAreaSqFt,
        areaCount: 1,
        preferredWorkHours: '09:00–17:30',
        existingSolarKw: 0,
        utilityRefMasked: 'EB-XXXX-DEMO',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
      await db.leads.update(lead.id, {
        status: 'Won',
        convertedCustomerId: cusId,
        convertedSiteId: siteId,
        updatedAt: now,
      });
    });
    await logActivity({
      role: currentRole,
      module: 'Leads',
      action: 'Converted',
      recordRef: lead.refNumber,
      description: `Converted lead to Customer ${cusRef} and Site ${siteRef}.`,
      linkPath: `/customers/${cusId}`,
    });
    toast.success(`Converted to ${cusRef} & ${siteRef}.`);
  };

  const columns: ColumnDef<Lead, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Lead ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    {
      accessorKey: 'customerName',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.customerName}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.customerCategory}</div>
        </div>
      ),
    },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'monthlyConsumptionKwh', header: 'Monthly Usage', cell: ({ row }) => <span className="tabular-nums">{row.original.monthlyConsumptionKwh} kWh</span> },
    { accessorKey: 'preferredSystemType', header: 'System Type' },
    { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedValuePaise)}</span> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ row }) => formatDate(row.original.followUpDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.convertedCustomerId ? (
          <span className="text-[11px] text-muted-foreground">Converted</span>
        ) : (
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); handleConvert(row.original); }}>
            <UserPlus className="h-3 w-3" /> Convert
          </Button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Leads & Enquiries"
        description="Track solar enquiries from initial interest to site survey, proposal, and customer conversion."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Leads & Enquiries' }]}
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Solar Lead
          </Button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search lead ID, customer, city..."
        exportFilename="poeage-leads"
        exportHeaders={['Lead ID', 'Customer', 'Category', 'City', 'Monthly kWh', 'System Type', 'Est Value (INR)', 'Status']}
        exportRowMapper={(l) => [l.refNumber, l.customerName, l.customerCategory, l.city, l.monthlyConsumptionKwh, l.preferredSystemType, l.estimatedValuePaise / 100, l.status]}
        toolbarExtra={
          <SelectNative value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-44 h-9">
            <option value="all">All Statuses</option>
            {LEAD_STATUSES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </SelectNative>
        }
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Solar Lead" description="Record a new fictional demonstration solar enquiry." size="lg">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <Label>Customer Name *</Label>
            <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required placeholder="e.g. Sunrise Residency" />
          </div>
          <div>
            <Label>Company Name</Label>
            <Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} placeholder="Optional" />
          </div>
          <div>
            <Label>Category</Label>
            <SelectNative value={form.customerCategory} onChange={(e) => setForm({ ...form, customerCategory: e.target.value as CustomerCategory })}>
              {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </SelectNative>
          </div>
          <div>
            <Label>City</Label>
            <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} />
          </div>
          <div>
            <Label>Masked Phone</Label>
            <Input value={form.phoneMasked} onChange={(e) => setForm({ ...form, phoneMasked: e.target.value })} />
          </div>
          <div>
            <Label>Email</Label>
            <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="customer@example.com" />
          </div>
          <div>
            <Label>Monthly Electricity Usage (kWh)</Label>
            <Input type="number" min={0} value={form.monthlyConsumptionKwh} onChange={(e) => setForm({ ...form, monthlyConsumptionKwh: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Approx. Monthly Bill (₹)</Label>
            <Input type="number" min={0} value={form.monthlyExpenseRupees} onChange={(e) => setForm({ ...form, monthlyExpenseRupees: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Preferred System Type</Label>
            <SelectNative value={form.preferredSystemType} onChange={(e) => setForm({ ...form, preferredSystemType: e.target.value as SolarSystemCategory })}>
              {SYS_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </SelectNative>
          </div>
          <div>
            <Label>Estimated Value (₹)</Label>
            <Input type="number" min={0} value={form.estimatedValueRupees} onChange={(e) => setForm({ ...form, estimatedValueRupees: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Reported Roof Area (sq ft)</Label>
            <Input type="number" min={0} value={form.reportedRoofAreaSqFt} onChange={(e) => setForm({ ...form, reportedRoofAreaSqFt: Number(e.target.value) })} />
          </div>
          <div>
            <Label>Follow-up Date</Label>
            <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <Label>Notes</Label>
            <Textarea value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Customer requirements and observations..." />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Lead</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
