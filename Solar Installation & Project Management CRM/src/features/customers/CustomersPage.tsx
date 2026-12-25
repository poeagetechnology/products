import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextRef, logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import type { Customer, CustomerCategory } from '@/types/entities';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { formatCapacity, formatINR, generateId } from '@/utils/format';

export function CustomersPage() {
  const navigate = useNavigate();
  const { currentRole, selectedBranchId } = useAppStore();
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.customerSites.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const systems = useLiveQuery(() => db.installedSolarSystems.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    companyName: '',
    contactPerson: '',
    phoneMasked: '+91 97XXX 00000',
    email: '',
    city: 'Coimbatore',
    category: 'Residential Homeowner' as CustomerCategory,
    billingAddress: '',
  });

  const rows = customers
    .filter((c) => selectedBranchId === 'all' || c.branchId === selectedBranchId)
    .map((c) => ({
      ...c,
      siteCount: sites.filter((s) => s.customerId === c.id).length,
      activeProjects: projects.filter((p) => p.customerId === c.id && !['Completed', 'Cancelled'].includes(p.status)).length,
      installedDcKwp: systems.filter((s) => s.customerId === c.id).reduce((sum, s) => sum + s.installedDcKwp, 0),
      outstandingPaise: invoices
        .filter((i) => i.customerId === c.id && i.status !== 'Draft' && i.status !== 'Voided')
        .reduce((sum, i) => sum + Math.max(0, i.totalPaise - i.paidPaise - i.creditPaise), 0),
    }));

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    const refNumber = await generateNextRef('customer');
    const id = generateId();
    await db.customers.add({
      id,
      refNumber,
      name: form.name.trim(),
      companyName: form.companyName.trim() || undefined,
      contactPerson: form.contactPerson.trim() || form.name.trim(),
      phoneMasked: form.phoneMasked,
      email: form.email || 'customer@example.com',
      billingAddress: form.billingAddress || `Fictional Address, ${form.city}`,
      city: form.city,
      state: 'Tamil Nadu',
      postalCode: '641001',
      category: form.category,
      paymentTermsDays: 15,
      branchId: selectedBranchId === 'all' ? branches[0]?.id || 'br-cbe' : selectedBranchId,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ role: currentRole, module: 'Customers', action: 'Created', recordRef: refNumber, description: `Added customer ${form.name}.`, linkPath: `/customers/${id}` });
    toast.success(`Customer ${refNumber} added.`);
    setModalOpen(false);
    setForm({ ...form, name: '', companyName: '', contactPerson: '', email: '', billingAddress: '' });
  };

  type Row = (typeof rows)[number];
  const columns: ColumnDef<Row, unknown>[] = [
    { accessorKey: 'refNumber', header: 'Customer ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    {
      accessorKey: 'name',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.category}</div>
        </div>
      ),
    },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'siteCount', header: 'Sites', cell: ({ row }) => <span className="tabular-nums">{row.original.siteCount}</span> },
    { accessorKey: 'activeProjects', header: 'Active Projects', cell: ({ row }) => <span className="tabular-nums">{row.original.activeProjects}</span> },
    { accessorKey: 'installedDcKwp', header: 'Installed DC', cell: ({ row }) => <span className="tabular-nums">{formatCapacity(row.original.installedDcKwp, 'kWp', 1)}</span> },
    { accessorKey: 'outstandingPaise', header: 'Outstanding', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.outstandingPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Customers"
        description="Manage residential, commercial, industrial, and institutional customer accounts separately from installation sites."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customers' }]}
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" /> Add Customer</Button>}
      />
      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search customer ID, name, city..."
        onRowClick={(r) => navigate(`/customers/${r.id}`)}
        exportFilename="poeage-customers"
        exportHeaders={['ID', 'Name', 'Category', 'City', 'Sites', 'Active Projects', 'Installed kWp', 'Outstanding (INR)', 'Status']}
        exportRowMapper={(r) => [r.refNumber, r.name, r.category, r.city, r.siteCount, r.activeProjects, r.installedDcKwp, r.outstandingPaise / 100, r.status]}
      />
      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Customer" size="md">
        <form onSubmit={handleCreate} className="space-y-3">
          <div><Label>Customer Name *</Label><Input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Company Name</Label><Input value={form.companyName} onChange={(e) => setForm({ ...form, companyName: e.target.value })} /></div>
            <div><Label>Category</Label>
              <SelectNative value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as CustomerCategory })}>
                <option value="Residential Homeowner">Residential Homeowner</option>
                <option value="Apartment Association">Apartment Association</option>
                <option value="Commercial Office">Commercial Office</option>
                <option value="Industrial Facility">Industrial Facility</option>
                <option value="Educational Institution">Educational Institution</option>
                <option value="Hospital">Hospital</option>
                <option value="Warehouse">Warehouse</option>
              </SelectNative>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Contact Person</Label><Input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} /></div>
            <div><Label>City</Label><Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Masked Phone</Label><Input value={form.phoneMasked} onChange={(e) => setForm({ ...form, phoneMasked: e.target.value })} /></div>
            <div><Label>Email</Label><Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          </div>
          <div><Label>Billing Address</Label><Input value={form.billingAddress} onChange={(e) => setForm({ ...form, billingAddress: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Customer</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
