import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';
import { Plus, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId, nextReferenceCode } from '@/database/numbering';
import { logActivity } from '@/database/activity';
import { calculateInvoiceOutstandingPaise, deriveInvoiceStatus, getAgingBucket } from '@/domain/calculations';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { EXPENSE_CATEGORIES } from '@/config/defaults';
import { formatINR, formatINRCompact, paiseToRupees, rupeesToPaise } from '@/utils/currency';
import { formatDate, todayISO } from '@/utils/dates';
import type { CustomerPayment, Expense, Invoice } from '@/types/erp';

export function InvoicesPage() {
  const { activeBranchId, activeUserName, activeRole } = useUIStore();
  const [payingInv, setPayingInv] = useState<Invoice | null>(null);
  const [payAmountRupees, setPayAmountRupees] = useState<number>(0);
  const [payMethod, setPayMethod] = useState<CustomerPayment['method']>('UPI');

  const data = useLiveQuery(async () => {
    const [invoices, customers] = await Promise.all([db.invoices.toArray(), db.customers.toArray()]);
    return { invoices, customers };
  }, [], { invoices: [], customers: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const filtered = useMemo(
    () => data.invoices.filter((i) => activeBranchId === 'all' || i.branchId === activeBranchId).sort((a, b) => b.invoiceDate.localeCompare(a.invoiceDate)),
    [data.invoices, activeBranchId],
  );

  const openPaymentModal = (inv: Invoice) => {
    setPayingInv(inv);
    setPayAmountRupees(paiseToRupees(calculateInvoiceOutstandingPaise(inv)));
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInv) return;
    const amtPaise = rupeesToPaise(Number(payAmountRupees) || 0);
    const outstanding = calculateInvoiceOutstandingPaise(payingInv);
    if (amtPaise <= 0 || amtPaise > outstanding) {
      toast.error(`Payment must be between ₹1 and ${formatINR(outstanding)}.`);
      return;
    }
    const payCode = await nextReferenceCode('POEAGE-PAY');
    const now = new Date().toISOString();
    const nextPaid = payingInv.paidPaise + amtPaise;
    const nextStatus = deriveInvoiceStatus({ ...payingInv, paidPaise: nextPaid });
    await db.transaction('rw', db.customerPayments, db.invoices, async () => {
      await db.customerPayments.add({
        id: createId(),
        paymentCode: payCode,
        customerId: payingInv.customerId,
        branchId: payingInv.branchId,
        paymentDate: todayISO(),
        amountPaise: amtPaise,
        method: payMethod,
        reference: `DEMO-${Date.now().toString().slice(-6)}`,
        isAdvance: false,
        allocations: [{ invoiceId: payingInv.id, amountPaise: amtPaise }],
        createdAt: now,
        updatedAt: now,
      });
      await db.invoices.update(payingInv.id, { paidPaise: nextPaid, status: nextStatus, updatedAt: now });
    });
    await logActivity({ user: activeUserName, role: activeRole, module: 'Finance', action: 'Payment Recorded', entityCode: payCode, description: `Recorded ${formatINR(amtPaise)} against ${payingInv.invoiceCode} (${nextStatus}).`, relatedPath: '/payments' });
    toast.success(`Recorded ${formatINR(amtPaise)} (${payCode}) — Invoice ${nextStatus}`);
    setPayingInv(null);
  };

  const columns: ColumnDef<Invoice, any>[] = [
    { accessorKey: 'invoiceCode', header: 'Invoice #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-[#15803D]">{formatINR(Number(getValue()))}</span> },
    { id: 'outstanding', header: 'Outstanding', accessorFn: (r) => calculateInvoiceOutstandingPaise(r), cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Pay',
      enableHiding: false,
      cell: ({ row }) =>
        calculateInvoiceOutstandingPaise(row.original) > 0 ? (
          <button type="button" onClick={() => openPaymentModal(row.original)} className="inline-flex items-center gap-1 rounded-[6px] bg-primary/10 px-2 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20">
            <Wallet className="h-3 w-3" /> Pay
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" subtitle="Machinery sales, implements, workshop services, and AMC billing with simulated payment allocation." />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search invoice #, customer…" exportFilename="poeage-agromach-invoices" exportTitle="Customer Invoices" />
      <Modal open={Boolean(payingInv)} onOpenChange={(o) => !o && setPayingInv(null)} title={`Record Payment — ${payingInv?.invoiceCode ?? ''}`} size="sm">
        {payingInv && (
          <form onSubmit={handleRecordPayment} className="space-y-3 text-[13px]">
            <div className="rounded-[6px] bg-surface-secondary p-3 flex justify-between">
              <span>Outstanding Balance</span>
              <span className="font-bold tabular-nums">{formatINR(calculateInvoiceOutstandingPaise(payingInv))}</span>
            </div>
            <div>
              <label className="block font-medium mb-1">Amount (₹)</label>
              <input type="number" step="0.01" min={1} required value={payAmountRupees} onChange={(e) => setPayAmountRupees(Number(e.target.value))} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
            </div>
            <div>
              <label className="block font-medium mb-1">Method (Simulated)</label>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as CustomerPayment['method'])} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
                <option>UPI</option>
                <option>Bank Transfer</option>
                <option>Cheque</option>
                <option>Cash</option>
                <option>Recorded Third-Party Payment</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayingInv(null)} className="rounded-[6px] border border-border px-3 py-1.5">Cancel</button>
              <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Post Payment</button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function CustomerPaymentsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.customerPayments.toArray(), db.customers.toArray()]);
    return { rows: rows.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)), customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const columns: ColumnDef<CustomerPayment, any>[] = [
    { accessorKey: 'paymentCode', header: 'Receipt #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-bold text-[#15803D]">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'reference', header: 'Txn Ref (Demo)', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'isAdvance', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Scheduled' : 'Completed'} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Customer Payments" subtitle="Simulated customer payment receipts. Expected finance/subsidy amounts are kept separate until posted." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search receipt #, customer…" exportFilename="poeage-agromach-payments" exportTitle="Customer Payments" />
    </div>
  );
}

export function CollectionsPage() {
  const data = useLiveQuery(async () => {
    const [invoices, customers] = await Promise.all([db.invoices.toArray(), db.customers.toArray()]);
    return { invoices, customers };
  }, [], { invoices: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const receivables = useMemo(() => {
    return data.invoices
      .map((inv) => ({ ...inv, outstanding: calculateInvoiceOutstandingPaise(inv), bucket: getAgingBucket(inv.dueDate) }))
      .filter((r) => r.outstanding > 0);
  }, [data.invoices]);

  const bucketTotals = useMemo(() => {
    const buckets: Record<string, number> = { 'Not Due': 0, '1–30 Days': 0, '31–60 Days': 0, '61–90 Days': 0, '90+ Days': 0 };
    for (const r of receivables) buckets[r.bucket] = (buckets[r.bucket] ?? 0) + r.outstanding;
    return buckets;
  }, [receivables]);

  const columns: ColumnDef<typeof receivables[number], any>[] = [
    { accessorKey: 'invoiceCode', header: 'Invoice #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'outstanding', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums font-bold text-[#DC2626]">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'bucket', header: 'Aging Bucket' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Outstanding Collections" subtitle="Accounts receivable aging breakdown across unpaid and partially paid invoices." />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {Object.entries(bucketTotals).map(([label, paise]) => (
          <div key={label} className="rounded-[8px] border border-border bg-surface p-3.5">
            <div className="text-[11px] uppercase font-semibold text-text-muted">{label}</div>
            <div className="font-heading text-lg font-bold tabular-nums mt-1">{formatINRCompact(paise)}</div>
          </div>
        ))}
      </div>
      <DataTable data={receivables} columns={columns} searchPlaceholder="Search invoice #, customer…" exportFilename="poeage-agromach-collections" exportTitle="Outstanding Collections" />
    </div>
  );
}

export function ExpensesPage() {
  const { activeBranchId } = useUIStore();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ category: EXPENSE_CATEGORIES[0] as string, amountRupees: 2500, paymentMethod: 'UPI' as Expense['paymentMethod'], notes: '' });
  const rows = useLiveQuery(() => db.expenses.toArray(), [], []);
  const filtered = useMemo(() => rows.filter((r) => activeBranchId === 'all' || r.branchId === activeBranchId).sort((a, b) => b.date.localeCompare(a.date)), [rows, activeBranchId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const expenseCode = await nextReferenceCode('POEAGE-EXP');
    const now = new Date().toISOString();
    await db.expenses.add({
      id: createId(),
      expenseCode,
      date: todayISO(),
      category: form.category,
      amountPaise: rupeesToPaise(Number(form.amountRupees) || 0),
      branchId: activeBranchId !== 'all' ? activeBranchId : 'br-erode',
      paymentMethod: form.paymentMethod,
      approvalStatus: 'Approved',
      posted: true,
      notes: form.notes || undefined,
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Expense ${expenseCode} recorded`);
    setOpen(false);
    setForm({ ...form, notes: '' });
  };

  const columns: ColumnDef<Expense, any>[] = [
    { accessorKey: 'expenseCode', header: 'Ref #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'paymentMethod', header: 'Method' },
    { accessorKey: 'approvalStatus', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Expenses"
        subtitle="Dealership operating expenses. Only posted expenses affect profitability reports."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground">
            <Plus className="h-4 w-4" /> Add Expense
          </button>
        }
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search expense #, category…" exportFilename="poeage-agromach-expenses" exportTitle="Operating Expenses" />
      <Modal open={open} onOpenChange={setOpen} title="Record Operating Expense" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-[13px]">
          <div>
            <label className="block font-medium mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Amount (₹)</label>
            <input type="number" min={1} required value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Method</label>
            <select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as Expense['paymentMethod'] })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              <option>UPI</option><option>Bank Transfer</option><option>Cash</option><option>Reimbursement</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Notes</label>
            <input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Post Expense</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ProfitabilityPage() {
  const data = useLiveQuery(async () => {
    const [invoices, expenses, units, branches] = await Promise.all([
      db.invoices.toArray(),
      db.expenses.toArray(),
      db.machineryStockUnits.toArray(),
      db.branches.toArray(),
    ]);
    return { invoices, expenses, units, branches };
  }, [], { invoices: [], expenses: [], units: [], branches: [] });

  const metrics = useMemo(() => {
    const postedInv = data.invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft');
    const machineryRev = postedInv.filter((i) => i.type === 'Machinery Sale').reduce((s, i) => s + i.totalPaise, 0);
    const serviceRev = postedInv.filter((i) => i.type === 'Workshop Service' || i.type === 'Field Service').reduce((s, i) => s + i.totalPaise, 0);
    const soldCost = data.units.filter((u) => u.status === 'Sold and Delivered').reduce((s, u) => s + u.purchaseCostPaise, 0);
    const postedExp = data.expenses.filter((e) => e.posted).reduce((s, e) => s + e.amountPaise, 0);
    const byBranch = data.branches.map((b) => {
      const rev = postedInv.filter((i) => i.branchId === b.id).reduce((s, i) => s + i.totalPaise, 0);
      const exp = data.expenses.filter((e) => e.posted && e.branchId === b.id).reduce((s, e) => s + e.amountPaise, 0);
      return { branch: b.city, Revenue: Math.round(rev / 100), Expenses: Math.round(exp / 100) };
    });
    return { machineryRev, serviceRev, soldCost, postedExp, grossContribution: machineryRev + serviceRev - soldCost - postedExp, byBranch };
  }, [data]);

  return (
    <div className="space-y-5">
      <PageHeader title="Sales & Service Profitability" subtitle="Separates invoiced machinery/service revenue, acquisition costs, and posted dealership expenses." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-[8px] border border-border bg-surface p-4"><div className="text-[11px] uppercase font-semibold text-text-muted">Machinery Revenue</div><div className="font-heading text-2xl font-bold tabular-nums mt-1">{formatINRCompact(metrics.machineryRev)}</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-4"><div className="text-[11px] uppercase font-semibold text-text-muted">Service Revenue</div><div className="font-heading text-2xl font-bold tabular-nums mt-1">{formatINRCompact(metrics.serviceRev)}</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-4"><div className="text-[11px] uppercase font-semibold text-text-muted">Posted Expenses</div><div className="font-heading text-2xl font-bold tabular-nums text-[#B45309] mt-1">{formatINRCompact(metrics.postedExp)}</div></div>
        <div className="rounded-[8px] border border-border bg-surface p-4"><div className="text-[11px] uppercase font-semibold text-text-muted">Est. Gross Contribution</div><div className="font-heading text-2xl font-bold tabular-nums text-[#15803D] mt-1">{formatINRCompact(metrics.grossContribution)}</div></div>
      </div>
      <div className="rounded-[8px] border border-border bg-surface p-4">
        <h2 className="font-heading text-[17px] font-bold mb-3">Revenue vs Posted Expenses by Branch</h2>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={metrics.byBranch}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
              <XAxis dataKey="branch" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
              <YAxis tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip formatter={(v: number) => formatINR(v * 100)} />
              <Legend />
              <Bar dataKey="Revenue" fill="#49652C" radius={[4, 4, 0, 0]} />
              <Bar dataKey="Expenses" fill="#E6A425" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
