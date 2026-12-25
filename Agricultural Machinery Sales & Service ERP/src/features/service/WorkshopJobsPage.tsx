import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { logActivity } from '@/database/activity';
import { canAssignJobToBay } from '@/domain/calculations';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { SERVICE_REQUEST_CATEGORIES } from '@/config/defaults';
import { formatINR, rupeesToPaise } from '@/utils/currency';
import { daysFromNowISO, formatDate, todayISO } from '@/utils/dates';
import type { WorkshopJobCard } from '@/types/erp';

export function WorkshopJobsPage() {
  const navigate = useNavigate();
  const { activeBranchId, activeUserName, activeRole } = useUIStore();
  const [open, setOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState('all');

  const [form, setForm] = useState({
    assetId: '',
    bayId: '',
    mechanicId: '',
    complaint: SERVICE_REQUEST_CATEGORIES[0] as string,
    estLabourRupees: 1500,
    estPartsRupees: 1200,
    expectedCompletionDate: daysFromNowISO(2),
    warrantyCovered: false,
  });

  const data = useLiveQuery(async () => {
    const [jobs, customers, assets, bays, employees, workshops] = await Promise.all([
      db.workshopJobCards.toArray(),
      db.customers.toArray(),
      db.customerEquipment.toArray(),
      db.workshopBays.toArray(),
      db.employees.toArray(),
      db.workshops.toArray(),
    ]);
    return { jobs, customers, assets, bays, employees, workshops };
  }, [], { jobs: [], customers: [], assets: [], bays: [], employees: [], workshops: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const empMap = useMemo(() => new Map(data.employees.map((e) => [e.id, e.name])), [data.employees]);
  const bayMap = useMemo(() => new Map(data.bays.map((b) => [b.id, b.name])), [data.bays]);
  const techs = useMemo(() => data.employees.filter((e) => e.isTechnician), [data.employees]);

  const filtered = useMemo(() => {
    return data.jobs.filter((j) => {
      if (activeBranchId !== 'all' && j.branchId !== activeBranchId) return false;
      if (statusFilter !== 'all' && j.status !== statusFilter) return false;
      return true;
    }).sort((a, b) => b.receivedDate.localeCompare(a.receivedDate));
  }, [data.jobs, activeBranchId, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const asset = data.assets.find((a) => a.id === (form.assetId || data.assets[0]?.id));
    if (!asset) return;
    const bay = data.bays.find((b) => b.id === (form.bayId || data.bays[0]?.id));
    if (bay) {
      const check = canAssignJobToBay(bay, data.jobs);
      if (!check.allowed) {
        toast.error(check.reason ?? 'Bay is unavailable');
        return;
      }
    }
    const jobCode = await nextReferenceCode('POEAGE-JC');
    const now = new Date().toISOString();
    const id = createId();
    const mechanicId = form.mechanicId || techs[0]?.id;
    await db.workshopJobCards.add({
      id,
      jobCode,
      customerId: asset.customerId,
      assetId: asset.id,
      branchId: asset.branchId,
      workshopId: bay?.workshopId ?? data.workshops[0]?.id ?? 'ws-erd-main',
      bayId: bay?.id,
      mechanicId,
      receivedDate: todayISO(),
      expectedCompletionDate: form.expectedCompletionDate,
      recordedHours: asset.recordedHours,
      reportedComplaint: form.complaint,
      estimatedLabourPaise: rupeesToPaise(form.estLabourRupees),
      estimatedPartsPaise: rupeesToPaise(form.estPartsRupees),
      actualLabourPaise: 0,
      actualPartsPaise: 0,
      warrantyCovered: form.warrantyCovered,
      tasks: [{ id: createId(), description: 'Initial equipment intake & scope confirmation', assignedMechanicId: mechanicId, status: 'Pending', labourPaise: rupeesToPaise(form.estLabourRupees) }],
      consumedParts: [],
      status: 'Received',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({ user: activeUserName, role: activeRole, module: 'Workshop', action: 'Job Card Created', entityCode: jobCode, description: `Opened workshop job card ${jobCode} for ${asset.assetCode}.`, relatedPath: `/workshop-jobs/${id}` });
    toast.success(`Job card ${jobCode} created`);
    setOpen(false);
  };

  const columns: ColumnDef<WorkshopJobCard, any>[] = [
    { accessorKey: 'jobCode', header: 'Job Card #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'reportedComplaint', header: 'Reported Concern' },
    { accessorKey: 'bayId', header: 'Bay', cell: ({ getValue }) => bayMap.get(String(getValue())) ?? 'Unassigned' },
    { accessorKey: 'mechanicId', header: 'Mechanic', cell: ({ getValue }) => empMap.get(String(getValue())) ?? 'Unassigned' },
    { id: 'est', header: 'Estimate', accessorFn: (r) => r.estimatedLabourPaise + r.estimatedPartsPaise, cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'expectedCompletionDate', header: 'Est. Completion', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Workshop Job Cards"
        subtitle="Manage equipment intake, workshop bay capacity, mechanic assignment, and billing readiness."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Create Job Card
          </button>
        }
      />
      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search job card #, customer, concern…"
        exportFilename="poeage-agromach-job-cards"
        exportTitle="Workshop Job Cards"
        onRowClick={(j) => navigate(`/workshop-jobs/${j.id}`)}
        filterSlot={
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px]">
            <option value="all">All Statuses</option>
            {['Received', 'Assessment Pending', 'Estimate Prepared', 'Awaiting Approval', 'Approved', 'In Progress', 'Awaiting Parts', 'Ready for Collection', 'Delivered', 'Closed'].map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        }
      />
      <Modal open={open} onOpenChange={setOpen} title="Create Workshop Job Card" description="Validates configured bay capacity before assigning." size="md">
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer Equipment Asset</label>
            <select value={form.assetId || data.assets[0]?.id || ''} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.assets.map((a) => <option key={a.id} value={a.id}>{a.assetCode} — {a.model} ({custMap.get(a.customerId)})</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer-Reported Concern</label>
            <select value={form.complaint} onChange={(e) => setForm({ ...form, complaint: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {SERVICE_REQUEST_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Workshop Bay</label>
            <select value={form.bayId || data.bays[0]?.id || ''} onChange={(e) => setForm({ ...form, bayId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.bays.map((b) => <option key={b.id} value={b.id}>{b.name} (Cap: {b.capacity})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Assigned Mechanic</label>
            <select value={form.mechanicId || techs[0]?.id || ''} onChange={(e) => setForm({ ...form, mechanicId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {techs.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Est. Labour (₹)</label>
            <input type="number" min={0} value={form.estLabourRupees} onChange={(e) => setForm({ ...form, estLabourRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Est. Parts (₹)</label>
            <input type="number" min={0} value={form.estPartsRupees} onChange={(e) => setForm({ ...form, estPartsRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Expected Completion</label>
            <input type="date" value={form.expectedCompletionDate} onChange={(e) => setForm({ ...form, expectedCompletionDate: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="flex items-end pb-1.5">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.warrantyCovered} onChange={(e) => setForm({ ...form, warrantyCovered: e.target.checked })} className="accent-primary" />
              <span>Warranty review applicable</span>
            </label>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Create Job Card</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
