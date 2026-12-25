import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowRightLeft, Archive, Plus, RotateCcw } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { logActivity } from '@/domain/services/activityService';
import { convertLeadToEnquiry } from '@/domain/workflows/travelWorkflows';
import { detectDuplicateLead } from '@/domain/validators/rules';
import {
  LEAD_SOURCES,
  LOST_LEAD_REASONS,
  PIPELINE_STAGES,
  PRIORITIES,
  TRAVEL_CATEGORIES,
  type LeadSource,
  type PipelineStage,
  type Priority,
  type TravelCategory,
} from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui/primitives';
import { formatDate, formatINR, toISODate } from '@/utils/format';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/utils/export';
import { uid } from '@/utils/cn';
import type { Lead } from '@/types/models';
import { toast } from 'sonner';

export const LeadsPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const can = useAppStore((s) => s.can);
  const [tab, setTab] = useState<'all' | 'qualified' | 'lost' | 'archived'>('all');
  const [stageFilter, setStageFilter] = useState<string>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [lostModal, setLostModal] = useState<Lead | null>(null);
  const [lostReason, setLostReason] = useState<string>(LOST_LEAD_REASONS[0]);

  const [form, setForm] = useState({
    customerName: '',
    phone: '+91 98XXX XX',
    email: '',
    homeCity: 'Erode',
    destinationInterest: 'Ooty',
    travelCategory: 'Family Holiday' as TravelCategory,
    travelMonth: 'Mar 2027',
    adults: 2,
    children: 0,
    approxBudget: 45000,
    source: 'Walk-in' as LeadSource,
    assignedConsultantId: 'emp-7',
    priority: 'Normal' as Priority,
    followUpDate: toISODate(),
    requirements: '',
    notes: '',
  });

  const allLeads = useLiveQuery(() => db.leads.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const destinations = useLiveQuery(() => db.destinations.toArray(), []) || [];
  const consultants = employees.filter((e) => e.department === 'Sales' || e.role === 'Branch Manager');
  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const scopedLeads = useMemo(() => {
    const base = branchId === 'all' ? allLeads : allLeads.filter((l) => l.branchId === branchId);
    const byTab =
      tab === 'qualified'
        ? base.filter((l) => l.stage === 'Qualified' && l.status !== 'Archived')
        : tab === 'lost'
          ? base.filter((l) => l.stage === 'Lost' || l.status === 'Lost')
          : tab === 'archived'
            ? base.filter((l) => l.status === 'Archived')
            : base.filter((l) => l.status !== 'Archived');
    return stageFilter === 'all' ? byTab : byTab.filter((l) => l.stage === stageFilter);
  }, [allLeads, branchId, tab, stageFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      customerName: '',
      phone: '+91 98XXX XX123',
      email: '',
      homeCity: 'Erode',
      destinationInterest: destinations[0]?.name || 'Ooty',
      travelCategory: 'Family Holiday',
      travelMonth: 'Mar 2027',
      adults: 2,
      children: 0,
      approxBudget: 45000,
      source: 'Walk-in',
      assignedConsultantId: consultants[0]?.id || 'emp-7',
      priority: 'Normal',
      followUpDate: toISODate(),
      requirements: '',
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (lead: Lead) => {
    setEditing(lead);
    setForm({
      customerName: lead.customerName,
      phone: lead.phone,
      email: lead.email,
      homeCity: lead.homeCity,
      destinationInterest: lead.destinationInterest,
      travelCategory: lead.travelCategory,
      travelMonth: lead.travelMonth,
      adults: lead.adults,
      children: lead.children,
      approxBudget: lead.approxBudget,
      source: lead.source,
      assignedConsultantId: lead.assignedConsultantId,
      priority: lead.priority,
      followUpDate: lead.followUpDate,
      requirements: lead.requirements,
      notes: lead.notes,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.customerName.trim()) {
      toast.error('Customer name is required.');
      return;
    }
    const isDup = detectDuplicateLead(allLeads, {
      id: editing?.id,
      customerName: form.customerName,
      phone: form.phone,
      destinationInterest: form.destinationInterest,
    });
    if (isDup && !editing) {
      toast.warning('Similar lead detected (same name/contact & destination) — saved with notice.');
    }
    const now = new Date().toISOString();
    if (editing) {
      await db.leads.update(editing.id, { ...form, updatedAt: now });
      await logActivity({
        module: 'Leads',
        action: 'Lead Updated',
        relatedRef: editing.referenceNumber,
        description: `Updated lead ${editing.referenceNumber} for ${form.customerName}.`,
      });
      toast.success(`Lead ${editing.referenceNumber} updated.`);
    } else {
      const ref = await nextReference('lead');
      const lead: Lead = {
        id: uid('lead'),
        referenceNumber: ref,
        branchId: branchId === 'all' ? 'br-erode' : branchId,
        ...form,
        email: form.email || `${form.customerName.toLowerCase().replace(/[^a-z]+/g, '.')}@example.com`,
        stage: 'New Lead' as PipelineStage,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
      await db.leads.add(lead);
      await db.leadActivities.add({
        id: uid('la'),
        leadId: lead.id,
        type: 'Created',
        description: `Lead ${ref} created for ${lead.destinationInterest}.`,
        toStage: 'New Lead',
        performedBy: 'System',
        timestamp: now,
      });
      await logActivity({
        module: 'Leads',
        action: 'Lead Created',
        relatedRef: ref,
        description: `Created lead ${ref} — ${lead.customerName} (${lead.destinationInterest}).`,
      });
      toast.success(`Lead ${ref} created.`);
    }
    setModalOpen(false);
  };

  const handleConvert = async (lead: Lead) => {
    try {
      const { enquiry } = await convertLeadToEnquiry(lead.id);
      toast.success(`Converted to Enquiry ${enquiry.referenceNumber}`);
      navigate('/enquiries');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Conversion failed.');
    }
  };

  const handleMarkLost = async () => {
    if (!lostModal) return;
    await db.leads.update(lostModal.id, {
      stage: 'Lost',
      status: 'Lost',
      lostReason,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Lead ${lostModal.referenceNumber} marked Lost.`);
    setLostModal(null);
  };

  const columns: ColumnDef<Lead>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Lead ID',
      cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span>,
    },
    {
      accessorKey: 'customerName',
      header: 'Customer',
      cell: ({ row }) => (
        <div>
          <div className="font-medium text-foreground">{row.original.customerName}</div>
          <div className="text-[11px] text-muted-foreground">{row.original.phone}</div>
        </div>
      ),
    },
    { accessorKey: 'destinationInterest', header: 'Destination' },
    { accessorKey: 'travelMonth', header: 'Travel Month' },
    {
      id: 'pax',
      header: 'Travelers',
      cell: ({ row }) => (
        <span className="tabular-nums">
          {row.original.adults}A{row.original.children ? ` + ${row.original.children}C` : ''}
        </span>
      ),
    },
    {
      accessorKey: 'approxBudget',
      header: 'Est. Budget',
      cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span>,
    },
    {
      accessorKey: 'assignedConsultantId',
      header: 'Consultant',
      cell: ({ row }) => empName(row.original.assignedConsultantId),
    },
    {
      accessorKey: 'followUpDate',
      header: 'Follow-up',
      cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span>,
    },
    {
      accessorKey: 'stage',
      header: 'Stage',
      cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
    },
    {
      accessorKey: 'priority',
      header: 'Priority',
      cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const l = row.original;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            {l.status !== 'Converted' && l.status !== 'Archived' && (
              <Button size="sm" variant="outline" onClick={() => handleConvert(l)} title="Convert to Enquiry">
                <ArrowRightLeft className="h-3.5 w-3.5" />
              </Button>
            )}
            {l.status !== 'Archived' ? (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setLostModal(l)}
                title="Mark Lost"
              >
                Lost
              </Button>
            ) : null}
            {can('archive') && (
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await db.leads.update(l.id, {
                    status: l.status === 'Archived' ? 'Active' : 'Archived',
                    updatedAt: new Date().toISOString(),
                  });
                  toast.success(l.status === 'Archived' ? 'Lead restored' : 'Lead archived');
                }}
                title={l.status === 'Archived' ? 'Restore' : 'Archive'}
              >
                {l.status === 'Archived' ? <RotateCcw className="h-3.5 w-3.5" /> : <Archive className="h-3.5 w-3.5" />}
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  const exportCols = [
    { key: 'referenceNumber', label: 'Lead ID' },
    { key: 'customerName', label: 'Customer Name' },
    { key: 'destinationInterest', label: 'Destination' },
    { key: 'travelMonth', label: 'Travel Month' },
    { key: 'approxBudget', label: 'Budget (INR)' },
    { key: 'source', label: 'Source' },
    { key: 'stage', label: 'Stage' },
    { key: 'priority', label: 'Priority' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Lead Management"
        subtitle="Track incoming travel leads, assign consultants, detect duplicates, and convert qualified leads into enquiries."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/pipeline')}>
              Pipeline Board
            </Button>
            <Button onClick={openCreate}>
              <Plus className="h-4 w-4" /> Add Lead
            </Button>
          </>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'all', label: 'All Active Leads', count: allLeads.filter((l) => l.status !== 'Archived').length },
          { id: 'qualified', label: 'Qualified', count: allLeads.filter((l) => l.stage === 'Qualified').length },
          { id: 'lost', label: 'Lost Leads', count: allLeads.filter((l) => l.stage === 'Lost').length },
          { id: 'archived', label: 'Archived', count: allLeads.filter((l) => l.status === 'Archived').length },
        ]}
      />

      <DataTable
        data={scopedLeads}
        columns={columns}
        onRowClick={openEdit}
        searchPlaceholder="Search lead ID, customer, destination..."
        toolbarExtra={
          <Select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="w-48"
            aria-label="Filter by stage"
          >
            <option value="all">All Stages</option>
            {PIPELINE_STAGES.map((st) => (
              <option key={st} value={st}>{st}</option>
            ))}
          </Select>
        }
        onExportCsv={(rows) => exportToCsv('poeage-leads', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportExcel={(rows) => exportToExcel('poeage-leads', 'Leads', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportPdf={(rows) =>
          exportTablePdf(
            'poeage-leads',
            'Leads Register',
            exportCols.map((c) => c.label),
            rows.map((r) => [r.referenceNumber, r.customerName, r.destinationInterest, r.travelMonth, r.approxBudget, r.source, r.stage, r.priority]),
          )
        }
      />

      {/* Add/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? `Edit Lead ${editing.referenceNumber}` : 'Add New Travel Lead'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Customer Name (Fictional) *</Label>
              <Input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} required />
            </div>
            <div>
              <Label>Masked Contact Placeholder</Label>
              <Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            </div>
            <div>
              <Label>Demo Email (example.com)</Label>
              <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@example.com" />
            </div>
            <div>
              <Label>Home City</Label>
              <Input value={form.homeCity} onChange={(e) => setForm({ ...form, homeCity: e.target.value })} />
            </div>
            <div>
              <Label>Interested Destination</Label>
              <Select value={form.destinationInterest} onChange={(e) => setForm({ ...form, destinationInterest: e.target.value })}>
                {destinations.map((d) => (
                  <option key={d.id} value={d.name}>{d.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Travel Category</Label>
              <Select value={form.travelCategory} onChange={(e) => setForm({ ...form, travelCategory: e.target.value as TravelCategory })}>
                {TRAVEL_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Adults</Label>
              <Input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Children</Label>
              <Input type="number" min={0} value={form.children} onChange={(e) => setForm({ ...form, children: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Approximate Budget (INR)</Label>
              <Input type="number" min={0} value={form.approxBudget} onChange={(e) => setForm({ ...form, approxBudget: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Lead Source</Label>
              <Select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as LeadSource })}>
                {LEAD_SOURCES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Assigned Consultant</Label>
              <Select value={form.assignedConsultantId} onChange={(e) => setForm({ ...form, assignedConsultantId: e.target.value })}>
                {consultants.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Priority &amp; Follow-up Date</Label>
              <div className="grid grid-cols-2 gap-2">
                <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </Select>
                <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
              </div>
            </div>
          </div>
          <div>
            <Label>Customer Requirements</Label>
            <Textarea rows={2} value={form.requirements} onChange={(e) => setForm({ ...form, requirements: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">{editing ? 'Update Lead' : 'Create Lead'}</Button>
          </div>
        </form>
      </Modal>

      {/* Lost Reason Modal */}
      <Modal
        open={Boolean(lostModal)}
        onClose={() => setLostModal(null)}
        title={`Mark ${lostModal?.referenceNumber || ''} as Lost`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setLostModal(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleMarkLost}>Confirm Lost</Button>
          </>
        }
      >
        <div>
          <Label>Lost-Lead Reason</Label>
          <Select value={lostReason} onChange={(e) => setLostReason(e.target.value)}>
            {LOST_LEAD_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </Select>
        </div>
      </Modal>
    </div>
  );
};
