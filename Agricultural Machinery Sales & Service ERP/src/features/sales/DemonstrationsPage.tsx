import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { findDemoConflicts } from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { daysFromNowISO, formatDate } from '@/utils/dates';
import type { EquipmentDemonstration } from '@/types/erp';

export function DemonstrationsPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    customerId: '',
    machineryUnitId: '',
    operatorId: '',
    demoDate: daysFromNowISO(2),
    windowStart: '10:00',
    windowEnd: '12:00',
    location: '',
    requirements: '',
  });

  const data = useLiveQuery(async () => {
    const [demos, customers, units, products, employees] = await Promise.all([
      db.demonstrations.toArray(),
      db.customers.toArray(),
      db.machineryStockUnits.toArray(),
      db.products.toArray(),
      db.employees.toArray(),
    ]);
    return { demos, customers, units, products, employees };
  }, [], { demos: [], customers: [], units: [], products: [], employees: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c])), [data.customers]);
  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p.name])), [data.products]);
  const empMap = useMemo(() => new Map(data.employees.map((e) => [e.id, e.name])), [data.employees]);
  const demoUnits = useMemo(() => data.units.filter((u) => u.status === 'Demonstration Unit' || u.status === 'Available'), [data.units]);
  const operators = useMemo(() => data.employees.filter((e) => e.isTechnician), [data.employees]);

  const handleSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    const customerId = form.customerId || data.customers[0]?.id;
    const unitId = form.machineryUnitId || demoUnits[0]?.id;
    const operatorId = form.operatorId || operators[0]?.id;
    if (!customerId || !unitId) return;
    if (form.windowStart >= form.windowEnd) {
      toast.error('End time must be after start time.');
      return;
    }
    const conflicts = findDemoConflicts(
      { date: form.demoDate, windowStart: form.windowStart, windowEnd: form.windowEnd, machineryUnitId: unitId, operatorId },
      data.demos,
    );
    if (conflicts.length > 0) {
      toast.error(`Scheduling conflict detected with ${conflicts[0].demoCode} (unit or operator already booked).`);
      return;
    }
    const unit = data.units.find((u) => u.id === unitId)!;
    const cust = custMap.get(customerId);
    const demoCode = await nextReferenceCode('POEAGE-DEMO');
    const now = new Date().toISOString();
    await db.demonstrations.add({
      id: createId(),
      demoCode,
      customerId,
      productId: unit.productId,
      machineryUnitId: unitId,
      operatorId,
      branchId: unit.branchId,
      demoDate: form.demoDate,
      windowStart: form.windowStart,
      windowEnd: form.windowEnd,
      location: form.location || `${cust?.village ?? ''}, ${cust?.district ?? ''}`,
      requirements: form.requirements || 'Administrative demo scheduling record.',
      status: 'Scheduled',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Demonstration ${demoCode} scheduled cleanly`);
    setOpen(false);
  };

  const columns: ColumnDef<EquipmentDemonstration, any>[] = [
    { accessorKey: 'demoCode', header: 'Demo ID', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue()))?.name ?? '—' },
    { accessorKey: 'productId', header: 'Machinery', cell: ({ getValue }) => prodMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'demoDate', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { id: 'window', header: 'Window', accessorFn: (r) => `${r.windowStart}–${r.windowEnd}`, cell: ({ getValue }) => <span className="tabular-nums text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'operatorId', header: 'Operator', cell: ({ getValue }) => empMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'location', header: 'Location' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Equipment Demonstrations"
        subtitle="Plan customer field demonstrations with automatic machinery unit and operator overlap detection."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground hover:opacity-90">
            <Plus className="h-4 w-4" /> Schedule Demonstration
          </button>
        }
      />
      <DataTable data={data.demos} columns={columns} searchPlaceholder="Search demo ID, customer, location…" exportFilename="poeage-agromach-demos" exportTitle="Equipment Demonstrations" />
      <Modal open={open} onOpenChange={setOpen} title="Schedule Equipment Demonstration" description="Conflict check prevents overlapping bookings for the same demo unit or operator." size="md">
        <form onSubmit={handleSchedule} className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px]">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Customer</label>
            <select value={form.customerId || data.customers[0]?.id || ''} onChange={(e) => setForm({ ...form, customerId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.customerCode} — {c.name}</option>)}
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Demonstration Unit</label>
            <select value={form.machineryUnitId || demoUnits[0]?.id || ''} onChange={(e) => setForm({ ...form, machineryUnitId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {demoUnits.slice(0, 30).map((u) => <option key={u.id} value={u.id}>{u.unitCode} — {prodMap.get(u.productId)} ({u.status})</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Assigned Operator</label>
            <select value={form.operatorId || operators[0]?.id || ''} onChange={(e) => setForm({ ...form, operatorId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {operators.map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Demo Date</label>
            <input type="date" required value={form.demoDate} onChange={(e) => setForm({ ...form, demoDate: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div>
            <label className="block font-medium mb-1">Start Window</label>
            <input type="time" required value={form.windowStart} onChange={(e) => setForm({ ...form, windowStart: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div>
            <label className="block font-medium mb-1">End Window</label>
            <input type="time" required value={form.windowEnd} onChange={(e) => setForm({ ...form, windowEnd: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3.5 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Schedule Demo</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
