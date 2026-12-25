import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Download, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef, logActivity } from '@/database/db';
import type { CustomerPayment, Expense, Invoice } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, PageHeader, StatusBadge, CurrencyDisplay, DateDisplay } from '@/components/ui/primitives';
import { formatINR, nowISO, toPaise, todayISO, uid } from '@/utils/format';
import { calculateAgingBucket, calculateInvoiceOutstanding, deriveInvoiceStatus } from '@/domain/calculations';
import { generateInvoicePDF } from '@/utils/exports';

export function InvoicesPage() {
  const invoices = useLiveQuery(() => db.invoices.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const cusMap = new Map(customers.map((c) => [c.id, c]));

  const downloadPDF = (inv: Invoice) => {
    const cus = cusMap.get(inv.customerId);
    generateInvoicePDF({
      invoiceNumber: inv.invoiceNumber,
      invoiceDate: inv.invoiceDate,
      dueDate: inv.dueDate,
      customerName: cus?.name || 'Customer',
      customerAddress: cus?.billingAddress || '',
      businessName: settings?.businessName || 'Poeage AquaCare Demo Enterprises',
      businessAddress: settings?.businessAddress || '',
      businessPhone: settings?.businessPhone || '',
      taxRef: settings?.taxRef || 'DEMO-TAX',
      items: inv.items.map((it) => ({
        description: it.description,
        qty: it.quantity,
        rate: formatINR(it.unitPricePaise),
        discount: formatINR(it.discountPaise),
        tax: `${it.taxPercent}%`,
        total: formatINR(it.quantity * it.unitPricePaise - it.discountPaise),
      })),
      subtotal: formatINR(inv.subtotalPaise),
      discount: formatINR(inv.discountPaise),
      covered: formatINR(inv.coveredDiscountPaise),
      tax: formatINR(inv.taxPaise),
      total: formatINR(inv.totalPaise),
      paid: formatINR(inv.paidPaise),
      outstanding: formatINR(calculateInvoiceOutstanding(inv)),
      notes: inv.notes,
    });
    toast.success(`Downloaded ${inv.invoiceNumber}.pdf`);
  };

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.invoiceNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId)?.name || '—' },
    { accessorKey: 'sourceCategory', header: 'Category' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.invoiceDate} /> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <DateDisplay date={row.original.dueDate} /> },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { id: 'out', header: 'Outstanding', cell: ({ row }) => <CurrencyDisplay paise={calculateInvoiceOutstanding(row.original)} className="text-[#DC2626]" /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={deriveInvoiceStatus(row.original.totalPaise, row.original.paidPaise, row.original.creditPaise, row.original.dueDate, row.original.status)} /> },
    { id: 'pdf', header: 'PDF', enableSorting: false, cell: ({ row }) => <Button variant="outline" size="sm" onClick={() => downloadPDF(row.original)}><Download className="h-3.5 w-3.5" /> PDF</Button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Invoices" description="Demonstration customer invoices with illustrative demo taxes and A4 PDF downloads." />
      <DataTable data={invoices} columns={columns} searchPlaceholder="Search invoice #, customer..." exportTitle="Invoices" />
    </div>
  );
}

export function CustomerPaymentsPage() {
  const [searchParams] = useSearchParams();
  const payments = useLiveQuery(() => db.customerPayments.reverse().toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [open, setOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState({ invoiceId: '', amountRupees: '', method: 'UPI' as CustomerPayment['method'], ref: '' });

  const unpaidInvoices = invoices.filter((i) => calculateInvoiceOutstanding(i) > 0 && i.status !== 'Voided');

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const inv = invoices.find((i) => i.id === form.invoiceId);
    if (!inv) {
      toast.error('Select an invoice.');
      return;
    }
    const amt = toPaise(form.amountRupees);
    const out = calculateInvoiceOutstanding(inv);
    if (amt <= 0 || amt > out) {
      toast.error(`Enter a valid amount up to ${formatINR(out)}.`);
      return;
    }
    const ts = nowISO();
    const payRef = await nextRef('POEAGE-PAY');
    const newPaid = inv.paidPaise + amt;
    const newStatus = deriveInvoiceStatus(inv.totalPaise, newPaid, inv.creditPaise, inv.dueDate, inv.status);
    await db.transaction('rw', db.customerPayments, db.invoices, async () => {
      await db.customerPayments.add({
        id: uid(), paymentRef: payRef, customerId: inv.customerId, date: todayISO(),
        amountPaise: amt, method: form.method, transactionRef: form.ref || `DEMO-${payRef.slice(-4)}`,
        allocations: [{ invoiceId: inv.id, amountPaise: amt }], recordedBy: 'Demo Administrator',
        notes: 'Simulated local payment receipt.', createdAt: ts, updatedAt: ts,
      });
      await db.invoices.update(inv.id, { paidPaise: newPaid, status: newStatus, updatedAt: ts });
    });
    await logActivity({ module: 'Payments', action: 'Recorded', recordRef: payRef, description: `Allocated ${formatINR(amt)} to ${inv.invoiceNumber}` });
    toast.success(`Payment ${payRef} recorded — Invoice is now ${newStatus}`);
    setOpen(false);
    setForm({ invoiceId: '', amountRupees: '', method: 'UPI', ref: '' });
  };

  const columns: ColumnDef<CustomerPayment>[] = [
    { accessorKey: 'paymentRef', header: 'Receipt #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.paymentRef}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.amountPaise} className="text-[#15803D]" /> },
    { accessorKey: 'transactionRef', header: 'Reference', cell: ({ row }) => <span className="font-mono text-xs">{row.original.transactionRef || '—'}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Payments" description="Record simulated customer receipts allocated directly against outstanding invoices (no real payments processed)."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Record Payment</Button>}
      />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search payments..." exportTitle="Customer Payments" />
      <Modal open={open} onClose={() => setOpen(false)} title="Record Customer Payment (Simulated)"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleRecord}><Wallet className="h-4 w-4" /> Record Receipt</Button></>}
      >
        <form onSubmit={handleRecord} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Open Invoice *</Label><Select value={form.invoiceId} onChange={(e) => {
            const inv = unpaidInvoices.find((i) => i.id === e.target.value);
            setForm({ ...form, invoiceId: e.target.value, amountRupees: inv ? String(calculateInvoiceOutstanding(inv) / 100) : '' });
          }} required><option value="">Select invoice...</option>{unpaidInvoices.map((i) => <option key={i.id} value={i.id}>{i.invoiceNumber} — {cusMap.get(i.customerId)} (Due: {formatINR(calculateInvoiceOutstanding(i))})</option>)}</Select></div>
          <div><Label>Amount (₹) *</Label><Input type="number" step="0.01" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} required /></div>
          <div><Label>Payment Method</Label><Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value as CustomerPayment['method'] })}><option>UPI</option><option>Cash</option><option>Bank Transfer</option><option>Cheque</option><option>Card</option></Select></div>
          <div className="sm:col-span-2"><Label>Transaction Reference Placeholder</Label><Input value={form.ref} onChange={(e) => setForm({ ...form, ref: e.target.value })} placeholder="DEMO-TXN-..." /></div>
        </form>
      </Modal>
    </div>
  );
}

export function CollectionsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const open = invoices.filter((i) => calculateInvoiceOutstanding(i) > 0 && i.status !== 'Voided');
  const buckets = ['Not Due', '1-30 Days Overdue', '31-60 Days Overdue', '61-90 Days Overdue', '90+ Days Overdue'];
  const bucketTotals = buckets.map((b) => ({
    label: b,
    total: open.filter((i) => calculateAgingBucket(i) === b).reduce((s, i) => s + calculateInvoiceOutstanding(i), 0),
  }));

  const columns: ColumnDef<Invoice>[] = [
    { accessorKey: 'invoiceNumber', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.invoiceNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => <DateDisplay date={row.original.dueDate} /> },
    { id: 'aging', header: 'Aging Group', cell: ({ row }) => <StatusBadge status={calculateAgingBucket(row.original)} /> },
    { accessorKey: 'totalPaise', header: 'Invoice Total', cell: ({ row }) => <CurrencyDisplay paise={row.original.totalPaise} /> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => <CurrencyDisplay paise={row.original.paidPaise} /> },
    { id: 'out', header: 'Outstanding', cell: ({ row }) => <CurrencyDisplay paise={calculateInvoiceOutstanding(row.original)} className="text-[#DC2626]" /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Outstanding Collections" description="Receivables aging workspace for follow-up tracking (no external collection messages sent)." />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-2.5">
        {bucketTotals.map((b) => (
          <Card key={b.label} className="p-3.5">
            <div className="text-[11px] text-muted-foreground">{b.label}</div>
            <div className="text-lg font-heading font-semibold mt-0.5"><CurrencyDisplay paise={b.total} /></div>
          </Card>
        ))}
      </div>
      <DataTable data={open} columns={columns} searchPlaceholder="Search receivables..." exportTitle="Outstanding Collections" />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.reverse().toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const brMap = new Map(branches.map((b) => [b.id, b.name]));

  const columns: ColumnDef<Expense>[] = [
    { accessorKey: 'expenseRef', header: 'Expense Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.expenseRef}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.date} /> },
    { accessorKey: 'category', header: 'Category' },
    { id: 'branch', header: 'Branch', cell: ({ row }) => brMap.get(row.original.branchId) || '—' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.amountPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Expenses" description="Track operational expenses separately from consumed spare parts cost." />
      <DataTable data={expenses} columns={columns} searchPlaceholder="Search expenses..." exportTitle="Expenses" />
    </div>
  );
}

export function ProfitabilityPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const workOrders = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];

  const validInv = invoices.filter((i) => i.status !== 'Voided');
  const totalInvoiced = validInv.reduce((s, i) => s + i.totalPaise, 0);
  const totalCollected = validInv.reduce((s, i) => s + i.paidPaise, 0);
  const totalOut = validInv.reduce((s, i) => s + calculateInvoiceOutstanding(i), 0);
  const postedExp = expenses.filter((e) => e.status === 'Posted').reduce((s, e) => s + e.amountPaise, 0);
  const partsCost = workOrders.reduce(
    (s, w) => s + w.materials.filter((m) => m.consumed).reduce((ms, m) => ms + m.unitCostPaise * m.quantity, 0),
    0
  );
  const grossContribution = totalInvoiced - postedExp - partsCost;

  const byCat = Array.from(
    validInv.reduce((m, i) => {
      m.set(i.sourceCategory, (m.get(i.sourceCategory) || 0) + i.totalPaise);
      return m;
    }, new Map<string, number>()).entries()
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Service Profitability" description="Invoiced revenue, collections, consumed parts cost and posted direct expenses shown separately without double-counting." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        <Card className="p-4"><div className="text-xs text-muted-foreground">Total Invoiced Revenue</div><div className="text-2xl font-heading font-semibold mt-1"><CurrencyDisplay paise={totalInvoiced} /></div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Customer Collections</div><div className="text-2xl font-heading font-semibold text-[#15803D] mt-1"><CurrencyDisplay paise={totalCollected} /></div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Outstanding Receivables</div><div className="text-2xl font-heading font-semibold text-[#B45309] mt-1"><CurrencyDisplay paise={totalOut} /></div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Consumed Spare Parts Cost</div><div className="text-2xl font-heading font-semibold mt-1"><CurrencyDisplay paise={partsCost} /></div></Card>
        <Card className="p-4"><div className="text-xs text-muted-foreground">Posted Operational Expenses</div><div className="text-2xl font-heading font-semibold mt-1"><CurrencyDisplay paise={postedExp} /></div></Card>
        <Card className="p-4 bg-[#EAF4F8] dark:bg-[#153A44]"><div className="text-xs text-primary font-medium">Recorded Gross Contribution</div><div className="text-2xl font-heading font-semibold text-primary mt-1"><CurrencyDisplay paise={grossContribution} /></div></Card>
      </div>
      <Card className="p-4">
        <h3 className="font-heading font-semibold text-base mb-3">Invoiced Revenue by Service Category</h3>
        <div className="divide-y divide-border">
          {byCat.map(([cat, amt]) => (
            <div key={cat} className="py-2.5 flex items-center justify-between text-sm">
              <span>{cat}</span>
              <CurrencyDisplay paise={amt} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
