import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Wallet, CreditCard, TrendingDown, CheckCircle2, Receipt, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { applyPaymentToDemand } from '@/services/business';
import { downloadFeeReceiptPDF } from '@/services/pdf';
import { formatDate, formatINR, generateId, nowISO, rupeesToPaise, todayISO } from '@/utils/format';
import type { Expense, FeeDemand, Payment } from '@/types/models';

export function FinanceDashboardPage() {
  const { activeBranchId } = useAppStore();
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const fDem = demands.filter((d) => activeBranchId === 'ALL' || d.branchId === activeBranchId);
  const fPay = payments.filter((p) => (activeBranchId === 'ALL' || p.branchId === activeBranchId) && p.status === 'Completed');
  const fExp = expenses.filter((e) => activeBranchId === 'ALL' || e.branchId === activeBranchId);

  const grossDemand = fDem.reduce((s, d) => s + d.grossAmountPaise, 0);
  const netDemand = fDem.reduce((s, d) => s + d.netAmountPaise, 0);
  const collected = fPay.reduce((s, p) => s + p.amountPaise, 0);
  const outstanding = fDem.reduce((s, d) => s + d.balancePaise, 0);
  const expTotal = fExp.reduce((s, e) => s + e.amountPaise, 0);
  const surplus = collected - expTotal;

  return (
    <div className="space-y-5">
      <PageHeader title="Finance Dashboard" subtitle="Exact integer paise accounting. Fee collections are never double-counted as separate income." />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Gross Fee Demand" value={formatINR(grossDemand)} icon={Wallet} tone="blue" />
        <KpiCard label="Net Collectible" value={formatINR(netDemand)} icon={CheckCircle2} tone="cyan" />
        <KpiCard label="Cash Collected" value={formatINR(collected)} icon={Receipt} tone="green" to="/finance/collections" />
        <KpiCard label="Outstanding" value={formatINR(outstanding)} icon={CreditCard} tone="amber" to="/finance/installments" />
        <KpiCard label="Total Expenses" value={formatINR(expTotal)} icon={TrendingDown} tone="red" to="/finance/expenses" />
        <KpiCard label="Operating Surplus" value={formatINR(surplus)} icon={Wallet} tone={surplus >= 0 ? 'green' : 'red'} />
      </div>
    </div>
  );
}

export function FeeCollectionsPage() {
  const { activeBranchId } = useAppStore();
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    demandId: '',
    amountRupees: 0,
    method: 'UPI Reference' as Payment['method'],
    reference: 'DEMO-UPI-2026',
  });

  const openDemands = demands.filter((d) => d.balancePaise > 0 && (activeBranchId === 'ALL' || d.branchId === activeBranchId));
  const fPayments = payments.filter((p) => activeBranchId === 'ALL' || p.branchId === activeBranchId);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    const demand = demands.find((d) => d.id === form.demandId) ?? openDemands[0];
    if (!demand) {
      toast.error('Select an outstanding fee demand.');
      return;
    }
    const amtPaise = rupeesToPaise(form.amountRupees);
    if (amtPaise <= 0) {
      toast.error('Payment amount must be greater than zero.');
      return;
    }
    const { updatedDemand, excessCreditPaise } = applyPaymentToDemand(demand, amtPaise);
    const receiptNo = `RCP-26-${Date.now().toString().slice(-5)}`;
    const now = nowISO();
    const payment: Payment = {
      id: generateId('PAY'),
      receiptNo,
      studentId: demand.studentId,
      enrollmentId: demand.enrollmentId,
      demandId: demand.id,
      branchId: demand.branchId,
      paymentDate: todayISO(),
      amountPaise: amtPaise,
      method: form.method,
      reference: form.reference,
      collectedBy: 'Subramanian K (Accountant)',
      remarks: excessCreditPaise > 0 ? `Includes ${formatINR(excessCreditPaise)} unallocated credit` : undefined,
      status: 'Completed',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    };
    await db.transaction('rw', [db.feeDemands, db.payments], async () => {
      await db.feeDemands.put(updatedDemand);
      await db.payments.put(payment);
    });
    toast.success(`Payment recorded! Receipt ${receiptNo} generated.`);
    setOpen(false);
    downloadFeeReceiptPDF(payment, students.find((s) => s.id === demand.studentId), demand.description);
  };

  const cols: ColumnDef<Payment>[] = [
    { key: 'receiptNo', header: 'Receipt No', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.receiptNo}</span> },
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'paymentDate', header: 'Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.paymentDate)}</span> },
    { key: 'method', header: 'Method' },
    { key: 'reference', header: 'Ref' },
    { key: 'amountPaise', header: 'Amount', render: (r) => <span className="font-mono-num font-bold text-emerald-600">{formatINR(r.amountPaise, true)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'actions',
      header: 'Receipt',
      render: (r) => (
        <button
          onClick={(e) => {
            e.stopPropagation();
            downloadFeeReceiptPDF(r, students.find((s) => s.id === r.studentId));
          }}
          className="rounded border px-2 py-1 text-[11px] font-medium hover:border-blue-400"
        >
          PDF
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fee Collection & Receipts"
        subtitle="Record full or partial demo payments with automatic demand balance update and PDF receipt download."
        actions={
          <button
            onClick={() => {
              const first = openDemands[0];
              setForm({
                demandId: first?.id ?? '',
                amountRupees: first ? Math.round(first.balancePaise / 100) : 0,
                method: 'UPI Reference',
                reference: `DEMO-TXN-${Date.now().toString().slice(-4)}`,
              });
              setOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            <Plus className="h-4 w-4" /> Collect Fee
          </button>
        }
      />
      <DataTable data={fPayments} columns={cols} exportFilename="poeage-fee-receipts" />

      <Modal open={open} onClose={() => setOpen(false)} title="Record Demo Fee Payment">
        <form onSubmit={handleCollect} className="space-y-3">
          <div>
            <label className="text-xs font-medium">Outstanding Fee Demand</label>
            <select
              value={form.demandId}
              onChange={(e) => {
                const d = openDemands.find((x) => x.id === e.target.value);
                setForm({ ...form, demandId: e.target.value, amountRupees: d ? Math.round(d.balancePaise / 100) : 0 });
              }}
              className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm"
            >
              {openDemands.slice(0, 60).map((d) => (
                <option key={d.id} value={d.id}>
                  {d.demandNo} — {students.find((s) => s.id === d.studentId)?.name ?? d.studentId} (Due: {formatINR(d.balancePaise)})
                </option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-medium">Amount (₹)</label>
              <input type="number" min={1} value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: Number(e.target.value) })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" />
            </div>
            <div>
              <label className="text-xs font-medium">Method</label>
              <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as Payment['method'] })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm">
                {['UPI Reference', 'Cash', 'Bank Transfer', 'Cheque', 'Card Reference'].map((m) => <option key={m}>{m}</option>)}
              </select>
            </div>
          </div>
          <div>
            <label className="text-xs font-medium">Reference Number</label>
            <input value={form.reference} onChange={(e) => setForm({ ...form, reference: e.target.value })} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono" />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-lg border px-4 py-2 text-xs">Cancel</button>
            <button type="submit" className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white">Save &amp; Download Receipt</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function InstallmentsPage() {
  const { activeBranchId } = useAppStore();
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const filtered = demands.filter((d) => activeBranchId === 'ALL' || d.branchId === activeBranchId);

  const cols: ColumnDef<FeeDemand>[] = [
    { key: 'demandNo', header: 'Invoice', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.demandNo}</span> },
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'description', header: 'Installment' },
    { key: 'dueDate', header: 'Due Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.dueDate)}</span> },
    { key: 'netAmountPaise', header: 'Net', render: (r) => <span className="font-mono-num">{formatINR(r.netAmountPaise)}</span> },
    { key: 'paidAmountPaise', header: 'Paid', render: (r) => <span className="font-mono-num text-emerald-600">{formatINR(r.paidAmountPaise)}</span> },
    { key: 'balancePaise', header: 'Balance', render: (r) => <span className="font-mono-num font-bold">{formatINR(r.balancePaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Installments & Outstanding Dues" subtitle="Track due, partially paid, paid, and overdue fee installments." />
      <DataTable data={filtered} columns={cols} exportFilename="poeage-installments" />
    </div>
  );
}

export function ExpensesPage() {
  const { activeBranchId } = useAppStore();
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const filtered = expenses.filter((e) => activeBranchId === 'ALL' || e.branchId === activeBranchId);
  const cols: ColumnDef<Expense>[] = [
    { key: 'voucherNo', header: 'Voucher', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.voucherNo}</span> },
    { key: 'date', header: 'Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.date)}</span> },
    { key: 'category', header: 'Category' },
    { key: 'vendor', header: 'Vendor' },
    { key: 'amountPaise', header: 'Amount', render: (r) => <span className="font-mono-num font-semibold">{formatINR(r.amountPaise)}</span> },
    { key: 'paymentMethod', header: 'Method' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Institute Expenses" subtitle="Track branch operational, salary, hardware repair, and license renewal expenses." />
      <DataTable data={filtered} columns={cols} exportFilename="poeage-expenses" />
    </div>
  );
}
