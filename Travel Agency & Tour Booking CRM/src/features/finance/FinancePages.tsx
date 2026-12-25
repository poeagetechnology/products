import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Plus, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { generateCommissionForBooking, recordCustomerPayment } from '@/domain/workflows/travelWorkflows';
import { calculateProfitability } from '@/domain/calculations/tourMath';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, Modal, PageHeader, Select, StatCard, StatusBadge } from '@/components/ui/primitives';
import { formatCompactINR, formatDate, formatINR, formatPercent, toISODate } from '@/utils/format';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/utils/export';
import { uid } from '@/utils/cn';
import type { CommissionRecord, Expense, Installment, Invoice, Payment } from '@/types/models';
import { toast } from 'sonner';

export const InvoicesPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [preview, setPreview] = useState<Invoice | null>(null);
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const scoped = branchId === 'all' ? invoices : invoices.filter((i) => i.branchId === branchId);

  const cols: ColumnDef<Invoice>[] = [
    { accessorKey: 'referenceNumber', header: 'Invoice #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'subtotal', header: 'Subtotal', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'taxTotal', header: 'Demo Tax', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums text-warning font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { id: 'act', header: 'Print', enableSorting: false, cell: ({ row }) => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); setPreview(row.original); }}><Printer className="h-3.5 w-3.5" /></Button> },
  ];

  const exportCols = [
    { key: 'referenceNumber', label: 'Invoice #' },
    { key: 'customerName', label: 'Customer' },
    { key: 'bookingRef', label: 'Booking Ref' },
    { key: 'invoiceDate', label: 'Date' },
    { key: 'totalAmount', label: 'Total (INR)' },
    { key: 'amountPaid', label: 'Paid (INR)' },
    { key: 'outstandingAmount', label: 'Balance (INR)' },
    { key: 'status', label: 'Status' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Invoices & Billing" subtitle="Demonstration invoices using fictional tax settings. Not GST or statutory tax invoices." />
      <DataTable
        data={scoped}
        columns={cols}
        onRowClick={(i) => setPreview(i)}
        searchPlaceholder="Search invoice #, customer, booking..."
        onExportCsv={(rows) => exportToCsv('poeage-invoices', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportExcel={(rows) => exportToExcel('poeage-invoices', 'Invoices', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportPdf={(rows) => exportTablePdf('poeage-invoices', 'Invoice Register', exportCols.map((c) => c.label), rows.map((r) => [r.referenceNumber, r.customerName, r.bookingRef, r.invoiceDate, r.totalAmount, r.amountPaid, r.outstandingAmount, r.status]))}
      />
      <Modal
        open={Boolean(preview)}
        onClose={() => setPreview(null)}
        title={preview ? `Invoice — ${preview.referenceNumber}` : ''}
        size="lg"
        footer={<><Button variant="outline" onClick={() => setPreview(null)}>Close</Button><Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / PDF</Button></>}
      >
        {preview && (
          <div className="print-document rounded-lg bg-white p-6 text-slate-900 space-y-4">
            <PrintableDocumentHeader title="Booking Invoice — Demo" reference={preview.referenceNumber} dateLabel={`Date: ${formatDate(preview.invoiceDate)} | Due: ${formatDate(preview.dueDate)}`} />
            <div className="text-xs"><strong>Bill To:</strong> {preview.customerName} | <strong>Booking:</strong> {preview.bookingRef} ({preview.destinationName})</div>
            <table className="w-full text-xs border border-slate-200">
              <thead className="bg-slate-100"><tr><th className="p-2 text-left">Description</th><th className="p-2 text-right">Qty</th><th className="p-2 text-right">Price</th><th className="p-2 text-right">Discount</th><th className="p-2 text-right">Tax</th><th className="p-2 text-right">Net</th></tr></thead>
              <tbody className="divide-y divide-slate-200">
                {preview.lines.map((l) => (
                  <tr key={l.id}><td className="p-2">{l.description}</td><td className="p-2 text-right tabular-nums">{l.quantity}</td><td className="p-2 text-right tabular-nums">{formatINR(l.unitPrice)}</td><td className="p-2 text-right tabular-nums">{formatINR(l.discount)}</td><td className="p-2 text-right tabular-nums">{formatINR(l.taxAmount)}</td><td className="p-2 text-right tabular-nums font-semibold">{formatINR(l.lineTotal + l.taxAmount)}</td></tr>
                ))}
              </tbody>
            </table>
            <div className="flex justify-end text-xs"><div className="w-60 space-y-1">
              <div className="flex justify-between"><span>Total:</span><strong className="tabular-nums">{formatINR(preview.totalAmount)}</strong></div>
              <div className="flex justify-between text-emerald-700"><span>Paid:</span><span className="tabular-nums">{formatINR(preview.amountPaid)}</span></div>
              <div className="flex justify-between border-t pt-1 font-bold text-sm"><span>Balance:</span><span className="tabular-nums text-[#185A9D]">{formatINR(preview.outstandingAmount)}</span></div>
            </div></div>
            <div className="flex justify-end pt-2"><PoweredByPoeage /></div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const PaymentsPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [receipt, setReceipt] = useState<Payment | null>(null);
  const payments = useLiveQuery(() => db.payments.toArray(), []) || [];
  const openBookings = useLiveQuery(() => db.bookings.filter((b) => b.outstandingAmount > 0 && b.status !== 'Cancelled').toArray(), []) || [];

  const [form, setForm] = useState({ bookingId: '', amount: 5000, method: PAYMENT_METHODS[0] as string, isDeposit: false, paymentDate: toISODate(), transactionRef: '' });

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetId = form.bookingId || openBookings[0]?.id;
    if (!targetId) return toast.error('Select a booking with outstanding balance.');
    try {
      const p = await recordCustomerPayment({ ...form, bookingId: targetId });
      toast.success(`Payment receipt ${p.referenceNumber} recorded (Simulated).`);
      setOpen(false);
      setReceipt(p);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Payment failed.');
    }
  };

  const cols: ColumnDef<Payment>[] = [
    { accessorKey: 'referenceNumber', header: 'Receipt #', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'isDeposit', header: 'Type', cell: ({ getValue }) => (getValue() ? 'Deposit' : 'Installment') },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-bold text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Payments & Receipts" subtitle="Record simulated customer deposits and invoice payments. No real payment gateways are connected." actions={<Button onClick={() => { setOpen(true); if (openBookings[0]) setForm((f) => ({ ...f, bookingId: openBookings[0].id, amount: Math.min(openBookings[0].outstandingAmount, openBookings[0].depositRequired || openBookings[0].outstandingAmount) })); }}><Plus className="h-4 w-4" /> Record Demo Payment</Button>} />
      <DataTable data={payments} columns={cols} onRowClick={(p) => setReceipt(p)} searchPlaceholder="Search receipt #, customer, booking..." />

      <Modal open={open} onClose={() => setOpen(false)} title="Record Simulated Customer Payment">
        <form onSubmit={handleRecord} className="space-y-3">
          <div>
            <Label>Booking with Outstanding Balance *</Label>
            <Select value={form.bookingId} onChange={(e) => setForm({ ...form, bookingId: e.target.value })}>
              {openBookings.map((b) => <option key={b.id} value={b.id}>{b.referenceNumber} — {b.customerName} (Due: {formatINR(b.outstandingAmount)})</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Amount (INR) *</Label><Input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
            <div><Label>Payment Date</Label><Input type="date" value={form.paymentDate} onChange={(e) => setForm({ ...form, paymentDate: e.target.value })} /></div>
            <div><Label>Method (Simulated)</Label><Select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>{PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}</Select></div>
            <div><Label>Reference Placeholder</Label><Input value={form.transactionRef} onChange={(e) => setForm({ ...form, transactionRef: e.target.value })} placeholder="DEMO-TXN-..." /></div>
          </div>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={form.isDeposit} onChange={(e) => setForm({ ...form, isDeposit: e.target.checked })} className="accent-primary" /> Mark as initial booking deposit</label>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Record Simulated Payment</Button></div>
        </form>
      </Modal>

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title={`Receipt — ${receipt?.referenceNumber || ''}`} size="md" footer={<><Button variant="outline" onClick={() => setReceipt(null)}>Close</Button><Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Receipt</Button></>}>
        {receipt && (
          <div className="print-document rounded-lg bg-white p-5 text-slate-900 space-y-3 text-xs">
            <PrintableDocumentHeader title="Payment Receipt — Demo" reference={receipt.referenceNumber} dateLabel={formatDate(receipt.paymentDate)} />
            <div className="grid grid-cols-2 gap-2">
              <div><strong>Received From:</strong> {receipt.customerName}</div>
              <div><strong>Booking:</strong> {receipt.bookingRef}</div>
              <div><strong>Method:</strong> {receipt.method}</div>
              <div><strong>Ref:</strong> {receipt.transactionRef}</div>
            </div>
            <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-center">
              <div className="text-[11px] uppercase text-emerald-700 font-semibold">Amount Recorded (Simulated)</div>
              <div className="font-heading text-2xl font-bold text-emerald-800 tabular-nums mt-0.5">{formatINR(receipt.amount)}</div>
            </div>
            <div className="flex justify-end pt-2"><PoweredByPoeage /></div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export const InstallmentsPage: React.FC = () => {
  const rows = useLiveQuery(() => db.installments.toArray(), []) || [];
  const cols: ColumnDef<Installment>[] = [
    { accessorKey: 'bookingRef', header: 'Booking', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'label', header: 'Milestone' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'scheduledAmount', header: 'Scheduled', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'paidAmount', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Installment Plans" subtitle="Track deposit milestones and pre-departure balance schedules." />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search installments..." />
    </div>
  );
};

export const ExpensesPage: React.FC = () => {
  const [open, setOpen] = useState(false);
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) || [];
  const [form, setForm] = useState({ category: EXPENSE_CATEGORIES[0] as string, description: '', amount: 2500, payee: '', date: toISODate() });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('expense');
    const now = new Date().toISOString();
    await db.expenses.add({
      id: uid('exp'),
      referenceNumber: ref,
      branchId: 'br-erode',
      category: form.category,
      isDirectBookingExpense: false,
      date: form.date,
      description: form.description,
      amount: form.amount,
      payee: form.payee,
      paymentMethod: 'Bank Transfer — Simulated',
      receiptRef: `RCPT-${Date.now().toString().slice(-4)}`,
      notes: '',
      status: 'Pending Approval',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Expense ${ref} recorded.`);
    setOpen(false);
  };

  const cols: ColumnDef<Expense>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <div className="max-w-[240px] truncate">{String(getValue())}</div> },
    { accessorKey: 'payee', header: 'Payee' },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'amount', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'act',
      header: 'Approve',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'Pending Approval' ? (
          <Button size="sm" variant="outline" onClick={async (e) => { e.stopPropagation(); await db.expenses.update(row.original.id, { status: 'Paid', updatedAt: new Date().toISOString() }); toast.success('Expense approved & marked paid.'); }}>
            <CheckCircle2 className="h-3.5 w-3.5" />
          </Button>
        ) : <span className="text-xs text-subtle-foreground">—</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Expense Management" subtitle="Separate general branch operating expenses from direct booking costs." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Expense</Button>} />
      <DataTable data={expenses} columns={cols} searchPlaceholder="Search expenses..." />
      <Modal open={open} onClose={() => setOpen(false)} title="Add Operating Expense">
        <form onSubmit={handleSave} className="space-y-3">
          <div><Label>Category</Label><Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{EXPENSE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}</Select></div>
          <div><Label>Description *</Label><Input required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Amount (INR) *</Label><Input type="number" min={1} required value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
            <div><Label>Date</Label><Input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
          </div>
          <div><Label>Fictional Payee</Label><Input value={form.payee} onChange={(e) => setForm({ ...form, payee: e.target.value })} /></div>
          <div className="flex justify-end gap-2 pt-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit">Save Expense</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const ProfitabilityPage: React.FC = () => {
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];
  const active = useMemo(() => bookings.filter((b) => b.status !== 'Cancelled'), [bookings]);

  const rows = useMemo(() => active.map((b) => {
    const directCost = (b.confirmedSupplierCost > 0 ? b.confirmedSupplierCost : b.estimatedSupplierCost) + b.directExpenses;
    const p = calculateProfitability(b.netSellingAmount, directCost);
    return { ...b, directCost, grossProfit: p.grossProfit, margin: p.grossMarginPercent };
  }), [active]);

  const totals = useMemo(() => {
    const sales = rows.reduce((s, r) => s + r.netSellingAmount, 0);
    const cost = rows.reduce((s, r) => s + r.directCost, 0);
    const collected = rows.reduce((s, r) => s + r.amountPaid, 0);
    return { sales, cost, profit: sales - cost, margin: sales > 0 ? ((sales - cost) / sales) * 100 : 0, collected };
  }, [rows]);

  const byDest = useMemo(() => {
    const map = new Map<string, { name: string; sales: number; profit: number }>();
    rows.forEach((r) => {
      const c = map.get(r.destinationName) || { name: r.destinationName, sales: 0, profit: 0 };
      c.sales += r.netSellingAmount;
      c.profit += r.grossProfit;
      map.set(r.destinationName, c);
    });
    return Array.from(map.values()).sort((a, b) => b.profit - a.profit).slice(0, 8);
  }, [rows]);

  type Row = (typeof rows)[number];
  const cols: ColumnDef<Row>[] = [
    { accessorKey: 'referenceNumber', header: 'Booking', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'netSellingAmount', header: 'Net Sales', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'directCost', header: 'Direct Cost', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'grossProfit', header: 'Gross Profit', cell: ({ getValue }) => <span className={`tabular-nums font-bold ${Number(getValue()) >= 0 ? 'text-success' : 'text-danger'}`}>{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'margin', header: 'Margin %', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatPercent(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Booking Profitability & Analytics" subtitle="Separates net sales, collected cash, direct supplier costs, and gross profit without double-counting." />
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Net Booking Sales" value={formatCompactINR(totals.sales)} tone="primary" />
        <StatCard label="Collected Cash" value={formatCompactINR(totals.collected)} hint="Cash ≠ profit" tone="info" />
        <StatCard label="Est./Recorded Gross Profit" value={formatCompactINR(totals.profit)} tone="success" />
        <StatCard label="Average Gross Margin" value={formatPercent(totals.margin)} tone="accent" />
      </div>
      <Card>
        <CardHeader><CardTitle>Top Destinations by Gross Profit</CardTitle></CardHeader>
        <CardContent>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byDest}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="sales" name="Net Sales" fill="#185A9D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="profit" name="Gross Profit" fill="#19865D" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>
      <DataTable data={rows} columns={cols} searchPlaceholder="Search booking profitability..." />
    </div>
  );
};

export const CommissionsPage: React.FC = () => {
  const commissions = useLiveQuery(() => db.commissions.toArray(), []) || [];
  const bookings = useLiveQuery(() => db.bookings.filter((b) => b.status === 'Completed').toArray(), []) || [];
  const [genOpen, setGenOpen] = useState(false);
  const [selBk, setSelBk] = useState('');

  const handleGen = async () => {
    const target = selBk || bookings[0]?.id;
    if (!target) return;
    try {
      const c = await generateCommissionForBooking(target);
      toast.success(`Commission ${c.referenceNumber} generated (${formatINR(c.commissionAmount)}).`);
      setGenOpen(false);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Generation failed.');
    }
  };

  const cols: ColumnDef<CommissionRecord>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'employeeName', header: 'Consultant' },
    { accessorKey: 'bookingRef', header: 'Booking' },
    { accessorKey: 'ruleName', header: 'Rule' },
    { accessorKey: 'basisAmount', header: 'Basis', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'commissionAmount', header: 'Commission', cell: ({ getValue }) => <span className="tabular-nums font-bold text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'act',
      header: 'Approve',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status === 'Pending Approval' ? (
          <Button size="sm" variant="outline" onClick={async (e) => { e.stopPropagation(); await db.commissions.update(row.original.id, { status: 'Approved', updatedAt: new Date().toISOString() }); toast.success('Commission approved.'); }}>Approve</Button>
        ) : <span className="text-xs text-subtle-foreground">—</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Sales Targets & Employee Commissions" subtitle="Prevent duplicate commissions and calculate from eligible completed bookings." actions={<Button onClick={() => setGenOpen(true)}><Plus className="h-4 w-4" /> Generate Commission</Button>} />
      <DataTable data={commissions} columns={cols} searchPlaceholder="Search commissions..." />
      <Modal open={genOpen} onClose={() => setGenOpen(false)} title="Generate Commission for Completed Booking" size="sm" footer={<><Button variant="outline" onClick={() => setGenOpen(false)}>Cancel</Button><Button onClick={() => void handleGen()}>Calculate &amp; Generate</Button></>}>
        <Label>Completed Booking</Label>
        <Select value={selBk || bookings[0]?.id || ''} onChange={(e) => setSelBk(e.target.value)}>
          {bookings.map((b) => <option key={b.id} value={b.id}>{b.referenceNumber} — {b.customerName} ({formatINR(b.netSellingAmount)})</option>)}
        </Select>
      </Modal>
    </div>
  );
};
