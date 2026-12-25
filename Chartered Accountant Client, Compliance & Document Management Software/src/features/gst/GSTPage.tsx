import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { usePreferenceStore } from '@/stores/preference.store';
import type { FilingWorkflowStatus, GSTReturn } from '@/types/models';
import { addDaysISO, formatDate, formatINR, generateId, roundMoney, todayISO } from '@/utils/format';

export function GSTPage() {
  const { financialYear } = usePreferenceStore();
  const [tab, setTab] = useState<'returns' | 'registrations' | 'reconciliation'>('returns');
  const [modalOpen, setModalOpen] = useState(false);

  const returns = useLiveQuery(() => db.gstReturns.filter((g) => !g.isArchived).toArray(), []) ?? [];
  const regs = useLiveQuery(() => db.gstRegistrations.filter((r) => !r.isArchived).toArray(), []) ?? [];
  const recs = useLiveQuery(() => db.gstReconciliations.filter((r) => !r.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const [form, setForm] = useState({
    clientId: '',
    returnType: 'GSTR-3B' as GSTReturn['returnType'],
    taxPeriod: 'Dec 2026',
    taxableTurnover: 250000,
    interState: false,
    eligibleItc: 22000,
    dueDate: addDaysISO(todayISO(), 15),
  });

  const handleCreate = async () => {
    const client = clients.find((c) => c.id === form.clientId) || clients.find((c) => c.gstin) || clients[0];
    if (!client) return;
    const taxTotal = roundMoney(form.taxableTurnover * 0.18);
    const igst = form.interState ? taxTotal : 0;
    const cgst = form.interState ? 0 : roundMoney(taxTotal / 2);
    const sgst = form.interState ? 0 : roundMoney(taxTotal / 2);
    const payable = Math.max(0, roundMoney(taxTotal - form.eligibleItc));
    const now = new Date().toISOString();
    await db.gstReturns.add({
      id: generateId(),
      referenceNo: `GST-${String(returns.length + 1).padStart(4, '0')}`,
      clientId: client.id,
      gstin: client.gstin || '33DEMO0000D1Z5',
      returnType: form.returnType,
      financialYear,
      taxPeriod: form.taxPeriod,
      dueDate: form.dueDate,
      taxableTurnover: form.taxableTurnover,
      exemptTurnover: 0,
      nilRatedTurnover: 0,
      igst,
      cgst,
      sgst,
      cess: 0,
      eligibleItc: form.eligibleItc,
      reverseCharge: 0,
      interest: 0,
      lateFee: 0,
      estimatedPayable: payable,
      assignedEmployeeId: client.assignedExecutiveId,
      reviewStatus: 'Pending',
      status: 'Not Started',
      remarks: 'Simulated demo GST return — not submitted to any GST portal.',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('GST return assignment created');
    setModalOpen(false);
  };

  const updateReturnStatus = async (id: string, status: FilingWorkflowStatus) => {
    await db.gstReturns.update(id, {
      status,
      filingRecordedDate: status === 'Filing Recorded' || status === 'Completed' ? todayISO() : undefined,
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Status updated to ${status}`);
  };

  const toggleReviewed = async (id: string, current: boolean) => {
    await db.gstReconciliations.update(id, { reviewed: !current, updatedAt: new Date().toISOString() });
    toast.success(!current ? 'Discrepancy marked reviewed' : 'Marked pending review');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="GST Compliance Management"
        description="Manage registrations, applicability-based returns (GSTR-1/3B/9/CMP-08), and GSTR-2B reconciliation. 'Filing Recorded' is manual/simulated only."
        badge="Simulated Filing"
        actions={
          <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Plus className="h-3.5 w-3.5" /> New GST Assignment
          </button>
        }
      />

      <div className="flex gap-1 border-b border-border pb-2">
        {([
          ['returns', `GST Returns (${returns.length})`],
          ['registrations', `Registrations (${regs.length})`],
          ['reconciliation', `GSTR-2B Recon (${recs.length})`],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === key ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'returns' && (
        <DataTable
          data={returns}
          exportTitle="GST Returns Register"
          exportFilename="poeage-ca-gst-returns"
          columns={[
            { accessorKey: 'referenceNo', header: 'Ref' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId)?.tradeName || '—' },
            { accessorKey: 'gstin', header: 'GSTIN', cell: ({ row }) => <span className="font-mono text-xs">{row.original.gstin}</span> },
            { accessorKey: 'returnType', header: 'Type' },
            { accessorKey: 'taxPeriod', header: 'Period' },
            { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
            { accessorKey: 'taxableTurnover', header: 'Turnover', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.taxableTurnover)}</span> },
            { accessorKey: 'eligibleItc', header: 'Est. ITC', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.eligibleItc)}</span> },
            { accessorKey: 'estimatedPayable', header: 'Est. Payable', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedPayable)}</span> },
            {
              accessorKey: 'status',
              header: 'Workflow',
              cell: ({ row }) => (
                <select
                  value={row.original.status}
                  onChange={(e) => updateReturnStatus(row.original.id, e.target.value as FilingWorkflowStatus)}
                  className="h-7 rounded border border-input bg-background px-1.5 text-[11px]"
                >
                  {['Not Started', 'Documents Requested', 'Documents Received', 'Preparation In Progress', 'Reconciliation Pending', 'Prepared', 'Under Review', 'Corrections Required', 'Approved Internally', 'Ready for Filing', 'Filing Recorded', 'Completed'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              ),
            },
          ]}
        />
      )}

      {tab === 'registrations' && (
        <DataTable
          data={regs}
          exportTitle="GST Registrations"
          exportFilename="poeage-ca-gst-registrations"
          columns={[
            { accessorKey: 'gstin', header: 'GSTIN', cell: ({ row }) => <span className="font-mono text-xs">{row.original.gstin}</span> },
            { accessorKey: 'legalName', header: 'Legal Name' },
            { accessorKey: 'state', header: 'State' },
            { accessorKey: 'registrationType', header: 'Type' },
            { accessorKey: 'filingFrequency', header: 'Frequency' },
            { accessorKey: 'registrationDate', header: 'Reg Date', cell: ({ row }) => formatDate(row.original.registrationDate) },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      )}

      {tab === 'reconciliation' && (
        <DataTable
          data={recs}
          exportTitle="GSTR-2B Reconciliation"
          exportFilename="poeage-ca-gstr2b-recon"
          columns={[
            { accessorKey: 'invoiceNo', header: 'Invoice No' },
            { accessorKey: 'supplierGstin', header: 'Supplier GSTIN', cell: ({ row }) => <span className="font-mono text-xs">{row.original.supplierGstin}</span> },
            { accessorKey: 'booksTaxableValue', header: 'Books Value', cell: ({ row }) => formatINR(row.original.booksTaxableValue) },
            { accessorKey: 'gstr2bTaxableValue', header: '2B Value', cell: ({ row }) => formatINR(row.original.gstr2bTaxableValue) },
            { accessorKey: 'matchStatus', header: 'Match Status', cell: ({ row }) => <StatusBadge status={row.original.matchStatus} /> },
            {
              id: 'reviewed',
              header: 'Reviewed',
              cell: ({ row }) => (
                <button
                  type="button"
                  onClick={() => toggleReviewed(row.original.id, row.original.reviewed)}
                  className={`rounded border px-2 py-0.5 text-[11px] font-medium ${row.original.reviewed ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-border hover:bg-muted'}`}
                >
                  {row.original.reviewed ? 'Reviewed' : 'Mark Reviewed'}
                </button>
              ),
            },
          ]}
        />
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create GST Return Assignment" footer={
        <>
          <button type="button" onClick={() => setModalOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={handleCreate} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Create</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Client</label><select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{clients.map((c) => <option key={c.id} value={c.id}>{c.legalBusinessName}</option>)}</select></div>
          <div><label className="font-medium">Return Type</label><select value={form.returnType} onChange={(e) => setForm({ ...form, returnType: e.target.value as GSTReturn['returnType'] })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{['GSTR-1', 'GSTR-3B', 'GSTR-9', 'GSTR-9C', 'CMP-08', 'GSTR-4'].map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="font-medium">Tax Period</label><input value={form.taxPeriod} onChange={(e) => setForm({ ...form, taxPeriod: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Configured Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Taxable Turnover (INR)</label><input type="number" value={form.taxableTurnover} onChange={(e) => setForm({ ...form, taxableTurnover: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Eligible ITC (INR)</label><input type="number" value={form.eligibleItc} onChange={(e) => setForm({ ...form, eligibleItc: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <label className="flex items-center gap-2 sm:col-span-2"><input type="checkbox" checked={form.interState} onChange={(e) => setForm({ ...form, interState: e.target.checked })} /> Inter-State Supply (IGST instead of CGST/SGST)</label>
        </div>
      </Modal>
    </div>
  );
}
