import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { exportTableToPdf } from '@/services/export.service';
import { usePreferenceStore } from '@/stores/preference.store';
import type { Engagement } from '@/types/models';
import { formatDate, formatINR, generateId } from '@/utils/format';

export function EngagementsPage() {
  const { financialYear } = usePreferenceStore();
  const [open, setOpen] = useState(false);
  const engagements = useLiveQuery(() => db.engagements.filter((e) => !e.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.filter((s) => !s.isArchived).toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.legalBusinessName])), [clients]);

  const [form, setForm] = useState({
    clientId: '',
    serviceId: '',
    agreedFee: 25000,
    billingSchedule: 'Annual' as Engagement['billingSchedule'],
    status: 'Active' as Engagement['status'],
  });

  const handleSave = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients[0];
    const svc = services.find((s) => s.id === form.serviceId) || services[0];
    if (!client || !svc) return;
    const now = new Date().toISOString();
    await db.engagements.add({
      id: generateId(),
      engagementCode: `ENG-${financialYear.slice(2, 4)}-${String(engagements.length + 1).padStart(4, '0')}`,
      clientId: client.id,
      serviceId: svc.id,
      serviceName: svc.name,
      serviceCategory: svc.category,
      financialYear,
      scopeOfWork: `${svc.name} for ${client.legalBusinessName}`,
      deliverables: svc.defaultChecklist,
      startDate: `${financialYear.slice(0, 4)}-04-01`,
      endDate: `${parseInt(financialYear.slice(0, 4), 10) + 1}-03-31`,
      assignedPartnerId: client.assignedPartnerId,
      assignedManagerId: client.assignedManagerId,
      teamIds: [client.assignedExecutiveId],
      agreedFee: Number(form.agreedFee) || svc.standardFee,
      billingSchedule: form.billingSchedule,
      status: form.status,
      terms: 'DEMO ENGAGEMENT LETTER — Subject to standard practice terms.',
      notes: '',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('Engagement created');
    setOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Engagement Letters & Services"
        description="Manage client engagement lifecycles, scope templates, renewals, and demonstration engagement letters."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Plus className="h-3.5 w-3.5" /> New Engagement
          </button>
        }
      />

      <DataTable
        data={engagements}
        exportTitle="Engagements List"
        exportFilename="poeage-ca-engagements"
        columns={[
          { accessorKey: 'engagementCode', header: 'Code' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
          { accessorKey: 'serviceName', header: 'Service' },
          { accessorKey: 'financialYear', header: 'FY' },
          { accessorKey: 'agreedFee', header: 'Agreed Fee', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.agreedFee)}</span> },
          { accessorKey: 'billingSchedule', header: 'Billing' },
          { accessorKey: 'endDate', header: 'End Date', cell: ({ row }) => formatDate(row.original.endDate) },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          {
            id: 'actions',
            header: 'Letter',
            cell: ({ row }) => (
              <button
                type="button"
                onClick={() =>
                  exportTableToPdf(
                    `Engagement Letter (DEMO) — ${row.original.engagementCode}`,
                    `Client: ${clientMap.get(row.original.clientId) || '—'} | FY ${row.original.financialYear}`,
                    ['Item', 'Details'],
                    [
                      ['Service', row.original.serviceName],
                      ['Scope', row.original.scopeOfWork],
                      ['Agreed Fee', formatINR(row.original.agreedFee)],
                      ['Billing Schedule', row.original.billingSchedule],
                      ['Terms', row.original.terms],
                    ],
                    `${row.original.engagementCode}.pdf`,
                  )
                }
                className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-muted"
              >
                <Download className="h-3 w-3" /> PDF
              </button>
            ),
          },
        ]}
      />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Engagement" footer={
        <>
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleSave} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Save</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Client</label><select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{clients.map((c) => <option key={c.id} value={c.id}>{c.legalBusinessName}</option>)}</select></div>
          <div><label className="font-medium">Service</label><select value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{services.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></div>
          <div><label className="font-medium">Agreed Fee (INR)</label><input type="number" value={form.agreedFee} onChange={(e) => setForm({ ...form, agreedFee: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Billing Schedule</label><select value={form.billingSchedule} onChange={(e) => setForm({ ...form, billingSchedule: e.target.value as Engagement['billingSchedule'] })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{['Monthly', 'Quarterly', 'Annual', 'One-Time', 'Milestone'].map((b) => <option key={b}>{b}</option>)}</select></div>
        </div>
      </Modal>
    </div>
  );
}
