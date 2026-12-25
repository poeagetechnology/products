import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatDate, formatINR, generateId, nowISO, todayISO } from '@/utils/format';
import type { MaintenanceTicket } from '@/types/models';

export function MaintenancePage() {
  const { activeBranchId } = useAppStore();
  const tickets = useLiveQuery(() => db.maintenanceTickets.toArray(), []) ?? [];
  const pcs = useLiveQuery(() => db.computers.toArray(), []) ?? [];
  const labs = useLiveQuery(() => db.labs.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ computerAssetId: 'PC-001', category: 'Display issue', priority: 'High' as MaintenanceTicket['priority'], description: '' });

  const filtered = tickets.filter((t) => activeBranchId === 'ALL' || t.branchId === activeBranchId);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const pc = pcs.find((p) => p.id === form.computerAssetId);
    if (!pc) return;
    const now = nowISO();
    const ticketNo = `TCK-26-${Date.now().toString().slice(-4)}`;
    await db.transaction('rw', [db.maintenanceTickets, db.computers], async () => {
      await db.maintenanceTickets.put({
        id: generateId('MNT'),
        ticketNo,
        computerAssetId: pc.id,
        labId: pc.labId,
        branchId: pc.branchId,
        reportedBy: 'IT Coordinator',
        reportDate: todayISO(),
        category: form.category,
        description: form.description || 'Recorded hardware issue requiring inspection.',
        priority: form.priority,
        assignedTechnician: 'Dinesh Babu M',
        expectedResolutionDate: todayISO(),
        costPaise: 0,
        status: 'Reported',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
      await db.computers.update(pc.id, { status: 'Under Maintenance', condition: 'Requires Maintenance', updatedAt: now });
    });
    toast.warning(`Ticket ${ticketNo} opened and ${pc.code} marked Under Maintenance.`);
    setOpen(false);
    setForm({ ...form, description: '' });
  };

  const handleResolve = async (t: MaintenanceTicket) => {
    const now = nowISO();
    await db.transaction('rw', [db.maintenanceTickets, db.computers], async () => {
      await db.maintenanceTickets.update(t.id, {
        status: 'Resolved',
        resolution: 'Repaired and verified ready for lab practical sessions.',
        updatedAt: now,
      });
      await db.computers.update(t.computerAssetId, {
        status: 'Available',
        condition: 'Good',
        lastServiceDate: todayISO(),
        updatedAt: now,
      });
    });
    toast.success(`Ticket ${t.ticketNo} resolved. Computer restored to Available.`);
  };

  const cols: ColumnDef<MaintenanceTicket>[] = [
    { key: 'ticketNo', header: 'Ticket', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.ticketNo}</span> },
    { key: 'computerAssetId', header: 'Computer', render: (r) => <span className="font-mono-num text-xs">{pcs.find((p) => p.id === r.computerAssetId)?.code ?? r.computerAssetId}</span> },
    { key: 'labId', header: 'Lab', render: (r) => labs.find((l) => l.id === r.labId)?.code ?? r.labId },
    { key: 'category', header: 'Problem' },
    { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'reportDate', header: 'Reported', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.reportDate)}</span> },
    { key: 'costPaise', header: 'Cost', render: (r) => <span className="font-mono-num">{formatINR(r.costPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (r) =>
        !['Resolved', 'Verified', 'Closed'].includes(r.status) ? (
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleResolve(r);
            }}
            className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-700 hover:bg-emerald-100"
          >
            <CheckCircle2 className="h-3 w-3" /> Resolve
          </button>
        ) : (
          <span className="text-[11px] text-[var(--text-secondary)]">Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Computer Maintenance Management"
        subtitle="Opening a ticket sets the workstation to Under Maintenance; resolving restores it to Available."
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white">
            <Plus className="h-4 w-4" /> Raise Ticket
          </button>
        }
      />
      <DataTable data={filtered} columns={cols} exportFilename="poeage-maintenance" />

      <Modal open={open} onClose={() => setOpen(false)} title="Create Maintenance Ticket">
        <form onSubmit={handleCreate} className="space-y-3">
          <div>
            <label className="text-xs font-medium">Computer Asset</label>
            <select value={form.computerAssetId} onChange={(e) => setForm({ ...form, computerAssetId: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
              {pcs.slice(0, 60).map((p) => <option key={p.id} value={p.id}>{p.code} — {p.status}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Problem Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                {['Startup issue', 'Display issue', 'Keyboard or mouse', 'Storage problem', 'Network connectivity', 'Software issue', 'Power supply'].map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-medium">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as MaintenanceTicket['priority'] })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                {['Critical', 'High', 'Medium', 'Low'].map((p) => <option key={p}>{p}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Description</label>
            <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" placeholder="Describe observed issue..." />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-lg bg-purple-700 px-4 py-2 text-xs font-semibold text-white">Open Ticket</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
