import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button, Field, inputCls, selectCls } from '@/components/common/Button';
import { Modal } from '@/components/common/Modal';
import { formatDate, formatINR, rupeesToPaise } from '@/utils/format';
import { makeCode, makeId } from '@/utils/id';
import type { Expense } from '@/types/entities';

export function ExpensesPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ branchId: 'br-salem', category: 'Electricity', vendor: '', description: '', amountRupees: '', method: 'Bank transfer' as Expense['method'] });

  const expenses = useLiveQuery(() => db.expenses.reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const filtered = useMemo(() => expenses.filter((e) => branchId === 'all' || e.branchId === branchId), [expenses, branchId]);

  const handleSave = async () => {
    const amt = rupeesToPaise(form.amountRupees);
    if (amt <= 0 || !form.vendor.trim()) return toast.error('Vendor and positive amount required.');
    const now = new Date().toISOString();
    await db.expenses.put({
      id: makeId('exp'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      voucherNo: makeCode('VCH', expenses.length + 1),
      date: BRAND.demoReferenceDate,
      branchId: form.branchId,
      category: form.category,
      vendor: form.vendor.trim(),
      description: form.description.trim() || `${form.category} expense`,
      amountPaise: amt,
      method: form.method,
      reference: `EXP-${Date.now().toString().slice(-5)}`,
      enteredBy: 'Demo Accountant',
      status: 'Approved',
    });
    toast.success('Expense voucher recorded.');
    setOpen(false);
  };

  const columns = useMemo<ColumnDef<Expense, any>[]>(
    () => [
      { accessorKey: 'voucherNo', header: 'Voucher', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'vendor', header: 'Vendor' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-num font-semibold">{formatINR(getValue())}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    [branches]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Expenses & Cashbook" description="Track operating expenditure separately from fee collections." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Expense</Button>} />
      <DataTable data={filtered} columns={columns} exportTitle="Expense Register" exportFilename="poeage-expenses" />
      <Modal open={open} onOpenChange={setOpen} title="Record Expense Voucher">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Branch"><select className={selectCls} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></Field>
          <Field label="Category"><select className={selectCls} value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{['Faculty salary', 'Classroom rent', 'Electricity', 'Internet', 'Marketing', 'Printing', 'Maintenance'].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Vendor" required><input className={inputCls} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} /></Field>
          <Field label="Amount (₹)" required><input type="number" className={inputCls} value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} /></Field>
          <div className="sm:col-span-2"><Field label="Description"><input className={inputCls} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field></div>
        </div>
        <div className="mt-5 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Save Voucher</Button></div>
      </Modal>
    </div>
  );
}
