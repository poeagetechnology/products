import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Archive, Eye, Plus, RotateCcw, Edit } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ENTITY_TYPES, INDIAN_STATES, type EntityType } from '@/constants/branding';
import { db, logActivity } from '@/database/db';
import type { Client } from '@/types/models';
import { formatINR, generateId, maskPAN, todayISO } from '@/utils/format';
import { isValidGSTIN, isValidIndianMobile, isValidPAN, isValidTAN } from '@/utils/validators';

export function ClientsPage() {
  const navigate = useNavigate();
  const [showArchived, setShowArchived] = useState(false);
  const [entityFilter, setEntityFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);

  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];

  const [form, setForm] = useState({
    legalBusinessName: '',
    tradeName: '',
    entityType: 'Private Limited Company' as EntityType,
    industry: 'Manufacturing',
    category: 'Standard' as Client['category'],
    pan: '',
    tan: '',
    gstin: '',
    cin: '',
    contactPerson: '',
    mobile: '',
    email: '',
    addressLine1: '',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641018',
    agreedAnnualFee: 60000,
    billingFrequency: 'Monthly' as Client['billingFrequency'],
    status: 'Active' as Client['status'],
    internalNotes: '',
  });
  const [errors, setErrors] = useState<string[]>([]);

  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const outstandingByClient = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      if (inv.isArchived || inv.status === 'Cancelled') continue;
      map.set(inv.clientId, (map.get(inv.clientId) || 0) + inv.outstandingBalance);
    }
    return map;
  }, [invoices]);

  const filtered = useMemo(
    () =>
      clients.filter(
        (c) =>
          c.isArchived === showArchived &&
          (entityFilter === 'all' || c.entityType === entityFilter),
      ),
    [clients, showArchived, entityFilter],
  );

  const openCreate = () => {
    setEditing(null);
    setForm({
      legalBusinessName: '',
      tradeName: '',
      entityType: 'Private Limited Company',
      industry: 'Manufacturing',
      category: 'Standard',
      pan: '',
      tan: '',
      gstin: '',
      cin: '',
      contactPerson: '',
      mobile: '',
      email: '',
      addressLine1: '',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641018',
      agreedAnnualFee: 60000,
      billingFrequency: 'Monthly',
      status: 'Active',
      internalNotes: '',
    });
    setErrors([]);
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setForm({
      legalBusinessName: c.legalBusinessName,
      tradeName: c.tradeName,
      entityType: c.entityType,
      industry: c.industry,
      category: c.category,
      pan: c.pan,
      tan: c.tan || '',
      gstin: c.gstin || '',
      cin: c.cin || '',
      contactPerson: c.contactPerson,
      mobile: c.mobile,
      email: c.email,
      addressLine1: c.addressLine1,
      city: c.city,
      state: c.state,
      pincode: c.pincode,
      agreedAnnualFee: c.agreedAnnualFee,
      billingFrequency: c.billingFrequency,
      status: c.status,
      internalNotes: c.internalNotes,
    });
    setErrors([]);
    setModalOpen(true);
  };

  const handleSave = async () => {
    const errs: string[] = [];
    if (!form.legalBusinessName.trim()) errs.push('Legal business name is required.');
    if (!form.contactPerson.trim()) errs.push('Primary contact person is required.');
    if (!isValidIndianMobile(form.mobile)) errs.push('Enter a valid 10-digit Indian mobile number.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.push('Enter a valid email address.');
    if (form.pan && !isValidPAN(form.pan)) errs.push('PAN format is invalid (structural check only, e.g., ABCDE1234F).');
    if (form.gstin && !isValidGSTIN(form.gstin)) errs.push('GSTIN format is invalid (structural check only).');
    if (form.tan && !isValidTAN(form.tan)) errs.push('TAN format is invalid (structural check only).');

    if (!editing && form.pan) {
      const dup = clients.find((c) => !c.isArchived && c.pan.toUpperCase() === form.pan.trim().toUpperCase());
      if (dup) errs.push(`Duplicate PAN detected for existing client ${dup.clientCode}.`);
    }

    if (errs.length > 0) {
      setErrors(errs);
      return;
    }

    const now = new Date().toISOString();
    if (editing) {
      await db.clients.update(editing.id, {
        ...form,
        name: form.legalBusinessName.trim(),
        legalBusinessName: form.legalBusinessName.trim(),
        tradeName: form.tradeName.trim() || form.legalBusinessName.trim(),
        pan: form.pan.trim().toUpperCase(),
        gstin: form.gstin.trim().toUpperCase() || undefined,
        tan: form.tan.trim().toUpperCase() || undefined,
        cin: form.cin.trim().toUpperCase() || undefined,
        updatedAt: now,
      });
      await logActivity({
        actorId: 'emp-0001',
        actorName: 'Demo Admin',
        action: 'Updated client',
        module: 'Clients',
        entityType: 'Client',
        entityId: editing.id,
        summary: `Updated client profile: ${form.legalBusinessName}`,
      });
      toast.success('Client updated successfully');
    } else {
      const newClient: Client = {
        id: generateId(),
        clientCode: `CL-${String(clients.length + 1).padStart(4, '0')}`,
        name: form.legalBusinessName.trim(),
        legalBusinessName: form.legalBusinessName.trim(),
        tradeName: form.tradeName.trim() || form.legalBusinessName.trim(),
        entityType: form.entityType,
        industry: form.industry,
        category: form.category,
        source: 'Manual Entry',
        pan: form.pan.trim().toUpperCase() || 'DEMO00000D',
        tan: form.tan.trim().toUpperCase() || undefined,
        gstin: form.gstin.trim().toUpperCase() || undefined,
        cin: form.cin.trim().toUpperCase() || undefined,
        contactPerson: form.contactPerson.trim(),
        mobile: form.mobile.trim(),
        email: form.email.trim(),
        addressLine1: form.addressLine1.trim() || 'Coimbatore',
        city: form.city,
        district: form.city,
        state: form.state,
        pincode: form.pincode,
        country: 'India',
        assignedPartnerId: employees[0]?.id || 'emp-0001',
        assignedManagerId: employees[3]?.id || 'emp-0004',
        assignedExecutiveId: employees[6]?.id || 'emp-0007',
        branchId: branches[0]?.id || 'br-0001',
        onboardingDate: todayISO(),
        selectedServices: [],
        billingFrequency: form.billingFrequency,
        agreedAnnualFee: Number(form.agreedAnnualFee) || 0,
        internalNotes: form.internalNotes,
        status: form.status,
        createdAt: now,
        updatedAt: now,
        createdBy: 'emp-0001',
        updatedBy: 'emp-0001',
        isArchived: false,
      };
      await db.clients.add(newClient);
      await logActivity({
        actorId: 'emp-0001',
        actorName: 'Demo Admin',
        action: 'Created client',
        module: 'Clients',
        entityType: 'Client',
        entityId: newClient.id,
        summary: `Added new client: ${newClient.legalBusinessName} (${newClient.clientCode})`,
      });
      toast.success(`Client ${newClient.clientCode} created`);
    }
    setModalOpen(false);
  };

  const toggleArchive = async (c: Client) => {
    await db.clients.update(c.id, { isArchived: !c.isArchived, status: !c.isArchived ? 'Inactive' : 'Active', updatedAt: new Date().toISOString() });
    toast.success(c.isArchived ? 'Client restored' : 'Client archived');
  };

  const columns: ColumnDef<Client, unknown>[] = [
    {
      accessorKey: 'clientCode',
      header: 'ID',
      cell: ({ row }) => <span className="font-mono text-xs font-semibold text-tealbrand">{row.original.clientCode}</span>,
    },
    {
      accessorKey: 'legalBusinessName',
      header: 'Client / Business',
      cell: ({ row }) => (
        <button type="button" onClick={() => navigate(`/clients/${row.original.id}`)} className="text-left hover:underline">
          <div className="font-medium text-foreground">{row.original.legalBusinessName}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.contactPerson} • {row.original.city}</div>
        </button>
      ),
    },
    { accessorKey: 'entityType', header: 'Entity Type' },
    {
      accessorKey: 'pan',
      header: 'Masked PAN',
      cell: ({ row }) => <span className="font-mono text-xs">{maskPAN(row.original.pan)}</span>,
    },
    {
      accessorKey: 'gstin',
      header: 'GSTIN',
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.gstin || '—'}</span>,
    },
    {
      accessorKey: 'assignedPartnerId',
      header: 'Partner',
      cell: ({ row }) => <span className="text-xs">{empMap.get(row.original.assignedPartnerId) || '—'}</span>,
    },
    {
      id: 'outstanding',
      header: 'Outstanding',
      cell: ({ row }) => (
        <span className="font-medium tabular-nums">
          {formatINR(outstandingByClient.get(row.original.id) || 0)}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1">
          <button type="button" onClick={() => navigate(`/clients/${row.original.id}`)} className="rounded p-1 hover:bg-muted" title="View client 360°">
            <Eye className="h-3.5 w-3.5 text-tealbrand" />
          </button>
          <button type="button" onClick={() => openEdit(row.original)} className="rounded p-1 hover:bg-muted" title="Edit client">
            <Edit className="h-3.5 w-3.5 text-muted-foreground" />
          </button>
          <button type="button" onClick={() => toggleArchive(row.original)} className="rounded p-1 hover:bg-muted" title={row.original.isArchived ? 'Restore' : 'Archive'}>
            {row.original.isArchived ? <RotateCcw className="h-3.5 w-3.5 text-emerald-600" /> : <Archive className="h-3.5 w-3.5 text-amber-600" />}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Management"
        description={`${filtered.length} ${showArchived ? 'archived' : 'active'} clients (synthetic demo identifiers only — structural validation, not government verified)`}
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3.5 py-2 text-xs font-semibold text-white hover:bg-tealbrand transition-colors"
          >
            <Plus className="h-4 w-4" /> Add Client
          </button>
        }
      />

      <DataTable
        data={filtered}
        columns={columns}
        exportTitle="Client Directory"
        exportFilename="poeage-ca-clients"
        searchPlaceholder="Search name, code, PAN, GSTIN, city..."
        toolbarExtra={
          <div className="flex items-center gap-1.5">
            <select
              value={entityFilter}
              onChange={(e) => setEntityFilter(e.target.value)}
              className="h-8 rounded-md border border-input bg-background px-2 text-xs"
            >
              <option value="all">All Entities</option>
              {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <button
              type="button"
              onClick={() => setShowArchived((v) => !v)}
              className={`h-8 rounded-md border px-2.5 text-xs font-medium ${showArchived ? 'border-amber-500 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300' : 'border-border bg-background hover:bg-muted'}`}
            >
              {showArchived ? 'Viewing Archived' : 'Show Archived'}
            </button>
          </div>
        }
      />

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Client — ${editing.clientCode}` : 'Register New Client'}
        subtitle="Identifier checks are structural only and are never verified against government portals."
        size="xl"
        footer={
          <>
            <button type="button" onClick={() => setModalOpen(false)} className="rounded-md border border-border px-3.5 py-1.5 text-xs font-medium hover:bg-muted">
              Cancel
            </button>
            <button type="button" onClick={handleSave} className="rounded-md bg-navy px-4 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              {editing ? 'Save Changes' : 'Create Client'}
            </button>
          </>
        }
      >
        {errors.length > 0 && (
          <div className="mb-3 rounded-md border border-red-200 bg-red-50 p-3 text-xs text-red-700 dark:bg-red-950/40 dark:border-red-800 dark:text-red-300">
            <ul className="list-disc pl-4 space-y-0.5">
              {errors.map((e) => <li key={e}>{e}</li>)}
            </ul>
          </div>
        )}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 text-xs">
          <div className="sm:col-span-2">
            <label className="font-medium">Legal Business / Client Name *</label>
            <input value={form.legalBusinessName} onChange={(e) => setForm({ ...form, legalBusinessName: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">Entity Type</label>
            <select value={form.entityType} onChange={(e) => setForm({ ...form, entityType: e.target.value as EntityType })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2">
              {ENTITY_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium">Trade Name</label>
            <input value={form.tradeName} onChange={(e) => setForm({ ...form, tradeName: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">PAN (Structural Check)</label>
            <input value={form.pan} onChange={(e) => setForm({ ...form, pan: e.target.value.toUpperCase() })} placeholder="ABCDE1234F" className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono" />
          </div>
          <div>
            <label className="font-medium">GSTIN (Structural Check)</label>
            <input value={form.gstin} onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })} placeholder="33ABCDE1234F1Z5" className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono" />
          </div>
          <div>
            <label className="font-medium">TAN</label>
            <input value={form.tan} onChange={(e) => setForm({ ...form, tan: e.target.value.toUpperCase() })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 font-mono" />
          </div>
          <div>
            <label className="font-medium">Primary Contact *</label>
            <input value={form.contactPerson} onChange={(e) => setForm({ ...form, contactPerson: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">Mobile *</label>
            <input value={form.mobile} onChange={(e) => setForm({ ...form, mobile: e.target.value })} placeholder="9842200001" className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">Email *</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">City</label>
            <input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5" />
          </div>
          <div>
            <label className="font-medium">State</label>
            <select value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2">
              {INDIAN_STATES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium">Agreed Annual Fee (INR)</label>
            <input type="number" value={form.agreedAnnualFee} onChange={(e) => setForm({ ...form, agreedAnnualFee: Number(e.target.value) })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2.5 tabular-nums" />
          </div>
          <div>
            <label className="font-medium">Billing Frequency</label>
            <select value={form.billingFrequency} onChange={(e) => setForm({ ...form, billingFrequency: e.target.value as Client['billingFrequency'] })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2">
              {['Monthly', 'Quarterly', 'Annual', 'One-Time'].map((f) => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>
          <div>
            <label className="font-medium">Status</label>
            <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Client['status'] })} className="mt-1 h-9 w-full rounded-md border border-input bg-background px-2">
              {['Active', 'Onboarding', 'On Hold', 'Inactive'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>
      </Modal>
    </div>
  );
}
