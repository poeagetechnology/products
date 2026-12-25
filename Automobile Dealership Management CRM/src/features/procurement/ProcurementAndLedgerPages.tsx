import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextDocNumber } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { KpiCard, PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import { calculateProfitability } from '@/domain/calculations';
import { formatDate, formatINR, formatPercent, nowISO, todayISO, toPaise, uid } from '@/lib/utils';
import { BadgeIndianRupee, TrendingUp, Wallet, Receipt } from 'lucide-react';
import type { Expense } from '@/types/models';

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Manufacturers & Suppliers" subtitle="Vehicle OEMs, regional distributors, wholesalers, and accessory vendors (Demo)" />
      <DataTable
        data={suppliers}
        exportFilename="suppliers"
        columns={[
          { key: 'code', header: 'Code', render: (s) => <span className="font-code text-[12px]">{s.code}</span>, accessor: (s) => s.code },
          { key: 'name', header: 'Supplier Name', accessor: (s) => s.name },
          { key: 'type', header: 'Type', accessor: (s) => s.type },
          { key: 'city', header: 'City', accessor: (s) => s.city },
          { key: 'paymentTermsDays', header: 'Terms', align: 'center', accessor: (s) => `${s.paymentTermsDays}d` },
          { key: 'leadTimeDays', header: 'Lead Time', align: 'center', accessor: (s) => `${s.leadTimeDays}d` },
        ]}
      />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const rows = branchId === 'all' ? pos : pos.filter((p) => p.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Purchase Orders" subtitle="Procurement orders do not create sellable stock until physical receiving completes" />
      <DataTable
        data={rows}
        exportFilename="purchase-orders"
        columns={[
          { key: 'poNumber', header: 'PO #', render: (p) => <span className="font-code text-[12px]">{p.poNumber}</span>, accessor: (p) => p.poNumber },
          { key: 'supplier', header: 'Supplier', accessor: (p) => suppliers.find((s) => s.id === p.supplierId)?.name ?? '—' },
          { key: 'model', header: 'Model', accessor: (p) => models.find((m) => m.id === p.modelId)?.name ?? '—' },
          { key: 'qty', header: 'Recv / Ord', align: 'center', accessor: (p) => `${p.receivedQty}/${p.quantity}` },
          { key: 'totalPaise', header: 'PO Total', align: 'right', render: (p) => formatINR(p.totalPaise), accessor: (p) => p.totalPaise },
          { key: 'expectedDate', header: 'Expected', render: (p) => formatDate(p.expectedDate), accessor: (p) => p.expectedDate },
          { key: 'status', header: 'Status', render: (p) => <StatusBadge status={p.status} />, accessor: (p) => p.status },
        ]}
      />
    </div>
  );
}

export function VehicleReceivingPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const list = useLiveQuery(() => db.vehicleReceipts.toArray(), []) ?? [];
  const rows = branchId === 'all' ? list : list.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Receiving & Inspection" subtitle="Physical receipt logs registering unique demonstration VINs once into stock" />
      <DataTable
        data={rows}
        exportFilename="vehicle-receipts"
        columns={[
          { key: 'receiptNumber', header: 'Receipt #', render: (r) => <span className="font-code text-[12px]">{r.receiptNumber}</span>, accessor: (r) => r.receiptNumber },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span>, accessor: (r) => r.demoVin },
          { key: 'colour', header: 'Colour', accessor: (r) => r.colour },
          { key: 'receiptDate', header: 'Date', render: (r) => formatDate(r.receiptDate), accessor: (r) => r.receiptDate },
          { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r) => formatINR(r.acquisitionCostPaise), accessor: (r) => r.acquisitionCostPaise },
          { key: 'condition', header: 'Condition', render: (r) => <StatusBadge status={r.condition === 'Accepted' ? 'Passed' : r.condition} />, accessor: (r) => r.condition },
        ]}
      />
    </div>
  );
}

export function PurchaseInvoicesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const list = useLiveQuery(() => db.purchaseInvoices.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const rows = branchId === 'all' ? list : list.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Invoices" subtitle="Supplier financial payables maintained separately from physical inventory receipts" />
      <DataTable
        data={rows}
        exportFilename="purchase-invoices"
        columns={[
          { key: 'invoiceNumber', header: 'Invoice #', render: (i) => <span className="font-code text-[12px]">{i.invoiceNumber}</span>, accessor: (i) => i.invoiceNumber },
          { key: 'supplier', header: 'Supplier', accessor: (i) => suppliers.find((s) => s.id === i.supplierId)?.name ?? '—' },
          { key: 'dueDate', header: 'Due Date', render: (i) => formatDate(i.dueDate), accessor: (i) => i.dueDate },
          { key: 'totalPaise', header: 'Total', align: 'right', render: (i) => formatINR(i.totalPaise), accessor: (i) => i.totalPaise },
          { key: 'paidPaise', header: 'Paid', align: 'right', render: (i) => formatINR(i.paidPaise), accessor: (i) => i.paidPaise },
          { key: 'outstandingPaise', header: 'Outstanding', align: 'right', render: (i) => formatINR(i.outstandingPaise), accessor: (i) => i.outstandingPaise },
          { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} />, accessor: (i) => i.status },
        ]}
      />
    </div>
  );
}

export function SupplierPaymentsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const list = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const rows = branchId === 'all' ? list : list.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Payments" subtitle="Recorded demonstration bank settlements against supplier invoices" />
      <DataTable
        data={rows}
        exportFilename="supplier-payments"
        columns={[
          { key: 'paymentRef', header: 'Voucher #', render: (p) => <span className="font-code text-[12px]">{p.paymentRef}</span>, accessor: (p) => p.paymentRef },
          { key: 'supplier', header: 'Supplier', accessor: (p) => suppliers.find((s) => s.id === p.supplierId)?.name ?? '—' },
          { key: 'date', header: 'Date', render: (p) => formatDate(p.date), accessor: (p) => p.date },
          { key: 'method', header: 'Method', accessor: (p) => p.method },
          { key: 'amountPaise', header: 'Amount', align: 'right', render: (p) => formatINR(p.amountPaise), accessor: (p) => p.amountPaise },
          { key: 'reference', header: 'Ref', render: (p) => <span className="font-code text-[11px]">{p.reference}</span>, accessor: (p) => p.reference },
        ]}
      />
    </div>
  );
}

export function PurchaseReturnsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const list = useLiveQuery(() => db.purchaseReturns.toArray(), []) ?? [];
  const rows = branchId === 'all' ? list : list.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Purchase Returns" subtitle="Controlled supplier return workflow preserving vehicle traceability" />
      <DataTable
        data={rows}
        exportFilename="purchase-returns"
        columns={[
          { key: 'returnRef', header: 'Return #', render: (r) => <span className="font-code text-[12px]">{r.returnRef}</span>, accessor: (r) => r.returnRef },
          { key: 'demoVin', header: 'Demo VIN', render: (r) => <span className="font-code text-[11px]">{r.demoVin}</span>, accessor: (r) => r.demoVin },
          { key: 'returnDate', header: 'Date', render: (r) => formatDate(r.returnDate), accessor: (r) => r.returnDate },
          { key: 'reason', header: 'Reason', accessor: (r) => r.reason },
          { key: 'adjustmentPaise', header: 'Credit Amt.', align: 'right', render: (r) => formatINR(r.adjustmentPaise), accessor: (r) => r.adjustmentPaise },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function CustomerReceivablesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const rows = invoices.filter((i) => (branchId === 'all' || i.branchId === branchId) && i.outstandingPaise > 0);
  const totalDue = rows.reduce((s, i) => s + i.outstandingPaise, 0);
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Receivables" subtitle={`Total outstanding balance: ${formatINR(totalDue)} across ${rows.length} invoices`} />
      <DataTable
        data={rows}
        exportFilename="customer-receivables"
        columns={[
          { key: 'invoiceNumber', header: 'Invoice #', render: (i) => <span className="font-code text-[12px]">{i.invoiceNumber}</span>, accessor: (i) => i.invoiceNumber },
          { key: 'customerName', header: 'Customer', accessor: (i) => i.customerName },
          { key: 'dueDate', header: 'Due Date', render: (i) => formatDate(i.dueDate), accessor: (i) => i.dueDate },
          { key: 'totalPaise', header: 'Invoice Total', align: 'right', render: (i) => formatINR(i.totalPaise), accessor: (i) => i.totalPaise },
          { key: 'amountPaidPaise', header: 'Paid + Adv.', align: 'right', render: (i) => formatINR(i.amountPaidPaise + i.advanceAllocatedPaise), accessor: (i) => i.amountPaidPaise + i.advanceAllocatedPaise },
          { key: 'outstandingPaise', header: 'Balance Due', align: 'right', render: (i) => <strong className="text-rose-600 dark:text-rose-400">{formatINR(i.outstandingPaise)}</strong>, accessor: (i) => i.outstandingPaise },
          { key: 'status', header: 'Status', render: (i) => <StatusBadge status={i.status} />, accessor: (i) => i.status },
        ]}
      />
    </div>
  );
}

export function ExpensesPage() {
  const { selectedBranchId: branchId, simulatedRole, simulatedStaffName } = useAppStore();
  const [open, setOpen] = useState(false);
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const rows = branchId === 'all' ? expenses : expenses.filter((e) => e.branchId === branchId);
  const [form, setForm] = useState<{ category: Expense['category']; description: string; amount: string; payee: string }>({
    category: 'Office Expenses', description: '', amount: '12500', payee: '',
  });

  const addExpense = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextDocNumber('EXP');
    const ts = nowISO();
    const br = branchId === 'all' ? 'br_erode' : branchId;
    await db.expenses.add({
      id: uid('exp'), expenseRef: ref, branchId: br, date: todayISO(),
      category: form.category, description: form.description || `${form.category} entry`,
      amountPaise: toPaise(Number(form.amount) || 0), method: 'Bank Transfer',
      payee: form.payee || 'Demo Vendor', approved: true, notes: '', createdAt: ts, updatedAt: ts,
    });
    await logActivity({ userName: simulatedStaffName, role: simulatedRole, action: 'Recorded Expense', module: 'Expenses', reference: ref, branchId: br });
    toast.success(`Expense ${ref} recorded`);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operating Expenses"
        subtitle="Separated cleanly from vehicle acquisition costs for accurate gross profit calculation"
        actions={
          <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary text-primary-foreground text-[12.5px] font-medium">
            <Plus className="h-4 w-4" /> Record Expense
          </button>
        }
      />
      <DataTable
        data={rows}
        exportFilename="dealership-expenses"
        columns={[
          { key: 'expenseRef', header: 'Ref', render: (e) => <span className="font-code text-[12px]">{e.expenseRef}</span>, accessor: (e) => e.expenseRef },
          { key: 'date', header: 'Date', render: (e) => formatDate(e.date), accessor: (e) => e.date },
          { key: 'category', header: 'Category', accessor: (e) => e.category },
          { key: 'payee', header: 'Payee', accessor: (e) => e.payee },
          { key: 'method', header: 'Method', accessor: (e) => e.method },
          { key: 'amountPaise', header: 'Amount', align: 'right', render: (e) => formatINR(e.amountPaise), accessor: (e) => e.amountPaise },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Dealership Expense">
        <form onSubmit={addExpense} className="space-y-3">
          <div>
            <label className="text-[12px] font-medium block mb-1">Category</label>
            <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Expense['category'] })} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]">
              {['Showroom Rent', 'Staff Salaries', 'Electricity', 'Marketing', 'Vehicle Transportation', 'Vehicle Preparation', 'Showroom Maintenance', 'Office Expenses', 'Demo Vehicle Expenses', 'Customer Hospitality'].map((c) => <option key={c}>{c}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[12px] font-medium block mb-1">Description</label>
            <input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[12px] font-medium block mb-1">Amount (₹)</label>
              <input type="number" required value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
            </div>
            <div>
              <label className="text-[12px] font-medium block mb-1">Payee</label>
              <input required value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="h-9 px-4 rounded-md border border-border text-[13px]">Cancel</button>
            <button type="submit" className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] font-medium">Save Expense</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CashCounterPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const sessions = useLiveQuery(() => db.cashSessions.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const rows = branchId === 'all' ? sessions : sessions.filter((s) => s.branchId === branchId);

  const closeSession = async (id: string, expected: number) => {
    await db.cashSessions.update(id, { status: 'Closed', countedClosingPaise: expected, variancePaise: 0, updatedAt: nowISO() });
    toast.success('Cash counter session closed');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Cash Counter" subtitle="Tracks physical showroom cash only (excludes bank transfers, cards, exchange credits & finance settlements)" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rows.map((s) => (
          <div key={s.id} className="panel-card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-code text-[12px] font-medium">{s.sessionRef}</span>
              <StatusBadge status={s.status} />
            </div>
            <div className="font-semibold text-[14px]">{branches.find((b) => b.id === s.branchId)?.shortName}</div>
            <div className="space-y-1.5 text-[12.5px]">
              <div className="flex justify-between"><span className="text-muted-foreground">Opening Cash</span><span className="tabular-nums">{formatINR(s.openingBalancePaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cash Receipts</span><span className="tabular-nums text-emerald-600">+{formatINR(s.cashReceiptsPaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cash Expenses</span><span className="tabular-nums text-rose-600">-{formatINR(s.cashExpensesPaise)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border font-semibold">
                <span>Expected Closing</span>
                <span className="tabular-nums">{formatINR(s.expectedClosingPaise)}</span>
              </div>
            </div>
            {s.status === 'Open' && (
              <button onClick={() => closeSession(s.id, s.expectedClosingPaise)} className="w-full h-9 rounded-md bg-primary text-primary-foreground text-[12.5px] font-medium">
                Close Counter (Exact Match)
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export function DaybookPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];

  const entries = useMemo(() => {
    const ok = (b: string) => branchId === 'all' || b === branchId;
    const list: Array<{ id: string; date: string; ref: string; type: string; party: string; amountPaise: number; note: string }> = [];
    invoices.filter((i) => ok(i.branchId)).forEach((i) => list.push({ id: i.id, date: i.invoiceDate, ref: i.invoiceNumber, type: 'Sales Invoice', party: i.customerName, amountPaise: i.totalPaise, note: 'Non-cash revenue posting' }));
    payments.filter((p) => ok(p.branchId)).forEach((p) => list.push({ id: p.id, date: p.date, ref: p.paymentRef, type: p.kind, party: p.customerName, amountPaise: p.amountPaise, note: p.method }));
    expenses.filter((e) => ok(e.branchId)).forEach((e) => list.push({ id: e.id, date: e.date, ref: e.expenseRef, type: 'Operating Expense', party: e.payee, amountPaise: -e.amountPaise, note: e.category }));
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [invoices, payments, expenses, branchId]);

  return (
    <div className="space-y-5">
      <PageHeader title="Daily Daybook" subtitle="Chronological register separating invoices, receipts, advances, and expenses (no double counting)" />
      <DataTable
        data={entries}
        exportFilename="daily-daybook"
        columns={[
          { key: 'date', header: 'Date', render: (r) => formatDate(r.date), accessor: (r) => r.date },
          { key: 'ref', header: 'Reference', render: (r) => <span className="font-code text-[12px]">{r.ref}</span>, accessor: (r) => r.ref },
          { key: 'type', header: 'Type', accessor: (r) => r.type },
          { key: 'party', header: 'Party', accessor: (r) => r.party },
          { key: 'note', header: 'Mode / Category', accessor: (r) => r.note },
          { key: 'amountPaise', header: 'Amount', align: 'right', render: (r) => formatINR(r.amountPaise), accessor: (r) => r.amountPaise },
        ]}
      />
    </div>
  );
}

export function FinancialSummaryPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const fInv = branchId === 'all' ? invoices : invoices.filter((i) => i.branchId === branchId);
  const fExp = branchId === 'all' ? expenses : expenses.filter((e) => e.branchId === branchId);
  const p = useMemo(() => calculateProfitability(fInv, fExp), [fInv, fExp]);

  return (
    <div className="space-y-5">
      <PageHeader title="Financial Summary & Profitability Engine" subtitle="Calculated from vehicle-specific acquisition snapshots and operating expenses" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Net Sales (Excl. Tax)" value={formatINR(p.netRevenueExclTaxPaise, { compact: true })} icon={BadgeIndianRupee} accent="primary" />
        <KpiCard label="Vehicle Acq. Cost" value={formatINR(p.acquisitionCostPaise, { compact: true })} icon={Receipt} accent="warning" />
        <KpiCard label="Gross Profit Est." value={formatINR(p.grossProfitPaise, { compact: true })} sub={`${formatPercent(p.grossMarginPct)} gross margin`} icon={TrendingUp} accent="success" />
        <KpiCard label="Demo Operating Result" value={formatINR(p.operatingResultPaise, { compact: true })} sub={`Less ${formatINR(p.operatingExpensesPaise, { compact: true })} OpEx`} icon={Wallet} accent={p.operatingResultPaise >= 0 ? 'success' : 'danger'} />
      </div>
      <div className="panel-card p-5 space-y-2 text-[13.5px] max-w-2xl">
        <h2 className="section-title mb-3">Profit & Loss Snapshot (Demonstration)</h2>
        <div className="flex justify-between py-1.5 border-b border-border"><span>Gross Vehicle + Accessory Sales</span><span className="tabular-nums font-medium">{formatINR(p.grossSalesPaise)}</span></div>
        <div className="flex justify-between py-1.5 border-b border-border text-rose-600"><span>Less: Dealer Discounts</span><span className="tabular-nums">-{formatINR(p.discountsPaise)}</span></div>
        <div className="flex justify-between py-1.5 border-b border-border font-semibold"><span>Net Revenue (Excluding Configured Tax)</span><span className="tabular-nums">{formatINR(p.netRevenueExclTaxPaise)}</span></div>
        <div className="flex justify-between py-1.5 border-b border-border"><span>Less: Acquisition Cost Snapshot</span><span className="tabular-nums">-{formatINR(p.acquisitionCostPaise)}</span></div>
        <div className="flex justify-between py-1.5 border-b border-border font-semibold text-emerald-700 dark:text-emerald-400"><span>Gross Profit Estimate ({formatPercent(p.grossMarginPct)})</span><span className="tabular-nums">{formatINR(p.grossProfitPaise)}</span></div>
        <div className="flex justify-between py-1.5 border-b border-border"><span>Less: Operating Expenses</span><span className="tabular-nums">-{formatINR(p.operatingExpensesPaise)}</span></div>
        <div className="flex justify-between py-2 font-display font-semibold text-[16px]"><span>Demonstration Operating Result</span><span className="tabular-nums">{formatINR(p.operatingResultPaise)}</span></div>
      </div>
    </div>
  );
}
