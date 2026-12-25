import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { FileDown, IndianRupee, TrendingUp, Receipt, Wallet, CreditCard } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, KpiCard, SectionCard } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  getInvoiceOutstandingPaise, getVendorBillOutstandingPaise,
  calculateBudgetSummary, calculateEventProfitability,
} from '@/domain/calculations/finance';
import { generateBrandedPdf } from '@/utils/export';
import { formatDate, formatINR, formatINRCompact, formatPdfINR } from '@/utils/format';
import type { EventBudget, Invoice, ClientPayment, Expense, VendorBill, VendorPayment } from '@/types/erp';

export function FinancePage({
  mode,
}: {
  mode: 'budgets' | 'invoices' | 'client_payments' | 'expenses' | 'vendor_bills' | 'vendor_payments' | 'overview';
}) {
  const budgets = useLiveQuery(() => db.eventBudgets.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clientPayments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const vendorBills = useLiveQuery(() => db.vendorBills.toArray(), []) ?? [];
  const vendorPayments = useLiveQuery(() => db.vendorPayments.toArray(), []) ?? [];
  const purchaseOrders = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const vendorBookings = useLiveQuery(() => db.vendorBookings.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];

  const downloadInvoicePdf = async (inv: Invoice) => {
    const cli = clients.find((c) => c.id === inv.clientId);
    const evt = events.find((e) => e.id === inv.eventId);
    const out = getInvoiceOutstandingPaise(inv, clientPayments);
    await generateBrandedPdf({
      title: 'Sales Invoice (Demonstration)',
      subtitle: inv.invoiceType,
      refNumber: inv.refNumber,
      metaPairs: [
        { label: 'Client', value: cli?.companyName || '—' },
        { label: 'Event', value: evt?.name || '—' },
        { label: 'Issue Date', value: formatDate(inv.issueDate) },
        { label: 'Due Date', value: formatDate(inv.dueDate) },
        { label: 'Milestone', value: inv.paymentMilestone || '—' },
        { label: 'Status', value: inv.status },
      ],
      headers: ['Category', 'Description', 'Qty', 'Unit', 'Rate', 'Tax %', 'Line Total'],
      rows: inv.items.map((it) => [it.category, it.description, it.quantity, it.unit, formatPdfINR(it.unitRatePaise), `${it.taxRatePercent}%`, formatPdfINR(it.lineTotalPaise)]),
      totals: [
        { label: 'Subtotal:', value: formatPdfINR(inv.subtotalPaise) },
        { label: 'Illustrative Tax:', value: formatPdfINR(inv.taxTotalPaise) },
        { label: 'Grand Total:', value: formatPdfINR(inv.grandTotalPaise) },
        { label: 'Outstanding:', value: formatPdfINR(out) },
      ],
      filename: `${inv.refNumber.toLowerCase()}.pdf`,
    });
    toast.success('Invoice PDF downloaded');
  };

  const budCols = useMemo<ColumnDef<EventBudget, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Budget #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber} v{row.original.version}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => events.find((e) => e.id === row.original.eventId)?.name || '—' },
      { id: 'orig', header: 'Original', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.totalOriginalPaise)}</span> },
      { id: 'rev', header: 'Revised', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalRevisedPaise)}</span> },
      { id: 'act', header: 'Actual Rec.', cell: ({ row }) => <span className="tabular-nums">{formatINR(calculateBudgetSummary(row.original).actualRecognizedPaise)}</span> },
      {
        id: 'var',
        header: 'Variance',
        cell: ({ row }) => {
          const v = calculateBudgetSummary(row.original).variancePaise;
          return <span className={`tabular-nums font-semibold ${v >= 0 ? 'text-status-success' : 'text-status-error'}`}>{formatINR(v)}</span>;
        },
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [events],
  );

  const invCols = useMemo<ColumnDef<Invoice, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-xs font-semibold text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.companyName || '—' },
      { accessorKey: 'invoiceType', header: 'Type' },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
      { accessorKey: 'grandTotalPaise', header: 'Grand Total', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.grandTotalPaise)}</span> },
      { id: 'outstanding', header: 'Outstanding', cell: ({ row }) => {
        const out = getInvoiceOutstandingPaise(row.original, clientPayments);
        return <span className={`tabular-nums font-semibold ${out > 0 ? 'text-status-warning' : 'text-status-success'}`}>{formatINR(out)}</span>;
      }},
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'pdf',
        header: 'PDF',
        enableSorting: false,
        cell: ({ row }) => (
          <button type="button" onClick={() => downloadInvoicePdf(row.original)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-[11px] hover:bg-secondary">
            <FileDown className="h-3 w-3" /> PDF
          </button>
        ),
      },
    ],
    [clients, events, clientPayments],
  );

  const cpCols = useMemo<ColumnDef<ClientPayment, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Payment #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.companyName || '—' },
      { accessorKey: 'recordedDate', header: 'Date', cell: ({ row }) => formatDate(row.original.recordedDate) },
      { accessorKey: 'paymentMethod', header: 'Method' },
      { accessorKey: 'transactionRef', header: 'Demo Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.transactionRef}</span> },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold text-status-success">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [clients],
  );

  const expCols = useMemo<ColumnDef<Expense, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Expense #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'description', header: 'Description', cell: ({ row }) => <span className="max-w-[220px] truncate block">{row.original.description}</span> },
      { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => formatDate(row.original.expenseDate) },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'approvalStatus', header: 'Approval', cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} /> },
      { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ row }) => <StatusBadge status={row.original.paymentStatus} showIcon={false} /> },
    ],
    [],
  );

  const vbCols = useMemo<ColumnDef<VendorBill, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Bill #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'billDate', header: 'Bill Date', cell: ({ row }) => formatDate(row.original.billDate) },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
      { accessorKey: 'totalAmountPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.totalAmountPaise)}</span> },
      { id: 'out', header: 'Payable', cell: ({ row }) => <span className="tabular-nums text-status-warning font-semibold">{formatINR(getVendorBillOutstandingPaise(row.original, vendorPayments))}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [vendors, vendorPayments],
  );

  const vpCols = useMemo<ColumnDef<VendorPayment, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Payment #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'vendorId', header: 'Vendor', cell: ({ row }) => vendors.find((v) => v.id === row.original.vendorId)?.name || '—' },
      { accessorKey: 'recordedDate', header: 'Date', cell: ({ row }) => formatDate(row.original.recordedDate) },
      { accessorKey: 'paymentMethod', header: 'Method' },
      { accessorKey: 'transactionRef', header: 'Demo Ref', cell: ({ row }) => <span className="font-mono text-xs">{row.original.transactionRef}</span> },
      { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [vendors],
  );

  if (mode === 'overview') {
    const issuedTotal = invoices.filter((i) => !['Void', 'Draft'].includes(i.status)).reduce((s, i) => s + i.grandTotalPaise, 0);
    const collected = clientPayments.filter((p) => p.status === 'Recorded').reduce((s, p) => s + p.amountPaise, 0);
    const receivables = invoices.reduce((s, i) => s + getInvoiceOutstandingPaise(i, clientPayments), 0);
    const billsTotal = vendorBills.filter((b) => !['Void', 'Draft'].includes(b.status)).reduce((s, b) => s + b.totalAmountPaise, 0);
    const paidOut = vendorPayments.filter((p) => p.status === 'Recorded').reduce((s, p) => s + p.amountPaise, 0);
    const payables = vendorBills.reduce((s, b) => s + getVendorBillOutstandingPaise(b, vendorPayments), 0);
    const netCash = collected - paidOut;

    const eventProfitRows = events.slice(0, 15).map((e) => {
      const p = calculateEventProfitability({
        contractValuePaise: e.contractValuePaise,
        invoices: invoices.filter((i) => i.eventId === e.id),
        vendorBills: vendorBills.filter((b) => b.eventId === e.id),
        expenses: expenses.filter((x) => x.eventId === e.id),
        purchaseOrders: purchaseOrders.filter((po) => po.eventId === e.id),
        vendorBookings: vendorBookings.filter((vb) => vb.eventId === e.id),
      });
      return { event: e, ...p };
    });

    return (
      <div className="space-y-5">
        <PageHeader
          title="Financial Overview & Event Profitability"
          description="Illustrative demonstration financial analytics calculated in integer paise. Not a statutory double-entry accounting ledger."
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Issued Client Invoices" value={formatINRCompact(issuedTotal)} icon={Receipt} tone="indigo" />
          <KpiCard label="Recorded Collections" value={formatINRCompact(collected)} icon={IndianRupee} tone="success" />
          <KpiCard label="Outstanding Receivables" value={formatINRCompact(receivables)} icon={Wallet} tone="warning" />
          <KpiCard label="Net Recorded Cash Movement" value={formatINRCompact(netCash)} icon={TrendingUp} tone={netCash >= 0 ? 'success' : 'error'} />
          <KpiCard label="Approved Vendor Bills" value={formatINRCompact(billsTotal)} icon={CreditCard} tone="violet" />
          <KpiCard label="Vendor Payments Recorded" value={formatINRCompact(paidOut)} icon={IndianRupee} tone="default" />
          <KpiCard label="Outstanding Payables" value={formatINRCompact(payables)} icon={Wallet} tone="warning" />
          <KpiCard label="Approved Direct Expenses" value={formatINRCompact(expenses.filter((x) => x.approvalStatus === 'Approved').reduce((s, x) => s + x.amountPaise, 0))} icon={CreditCard} tone="default" />
        </div>

        <SectionCard title="Event Profitability Breakdown" subtitle="Avoids double-counting bills already represented by purchase orders.">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
                <tr>
                  <th className="p-2.5">Event</th>
                  <th className="p-2.5">Contract Value</th>
                  <th className="p-2.5">Invoiced Ex-Tax</th>
                  <th className="p-2.5">Direct Cost</th>
                  <th className="p-2.5">Commitments</th>
                  <th className="p-2.5">Forecast Profit</th>
                  <th className="p-2.5">Margin %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {eventProfitRows.map((r) => (
                  <tr key={r.event.id}>
                    <td className="p-2.5 font-medium text-foreground max-w-[210px] truncate">{r.event.name}</td>
                    <td className="p-2.5 tabular-nums">{formatINR(r.event.contractValuePaise)}</td>
                    <td className="p-2.5 tabular-nums">{formatINR(r.invoicedExTaxPaise)}</td>
                    <td className="p-2.5 tabular-nums">{formatINR(r.recognizedDirectCostPaise)}</td>
                    <td className="p-2.5 tabular-nums">{formatINR(r.remainingCommitmentsPaise)}</td>
                    <td className={`p-2.5 tabular-nums font-semibold ${r.forecastGrossProfitPaise >= 0 ? 'text-status-success' : 'text-status-error'}`}>
                      {formatINR(r.forecastGrossProfitPaise)}
                    </td>
                    <td className="p-2.5 tabular-nums font-semibold">{r.grossMarginPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SectionCard>
      </div>
    );
  }

  const titles = {
    budgets: 'Event Budgets',
    invoices: 'Sales Invoices',
    client_payments: 'Client Payments (Demo Recorded)',
    expenses: 'Event Expenses',
    vendor_bills: 'Vendor Bills',
    vendor_payments: 'Vendor Payments (Demo Recorded)',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={titles[mode]}
        description="Recorded demonstration entries only — no real payment gateway transactions or statutory tax filings are performed."
      />
      {mode === 'budgets' && <DataTable data={budgets} columns={budCols} searchPlaceholder="Search budget #…" />}
      {mode === 'invoices' && <DataTable data={invoices} columns={invCols} searchPlaceholder="Search invoice #…" exportTitle="Sales Invoices" exportHeaders={['Invoice #', 'Type', 'Issue', 'Due', 'Total', 'Status']} exportRow={(i) => [i.refNumber, i.invoiceType, i.issueDate, i.dueDate, i.grandTotalPaise / 100, i.status]} />}
      {mode === 'client_payments' && <DataTable data={clientPayments} columns={cpCols} searchPlaceholder="Search payment #, ref…" />}
      {mode === 'expenses' && <DataTable data={expenses} columns={expCols} searchPlaceholder="Search expense #, category…" exportTitle="Event Expenses" exportHeaders={['ID', 'Category', 'Description', 'Date', 'Amount', 'Status']} exportRow={(e) => [e.refNumber, e.category, e.description, e.expenseDate, e.amountPaise / 100, e.approvalStatus]} />}
      {mode === 'vendor_bills' && <DataTable data={vendorBills} columns={vbCols} searchPlaceholder="Search vendor bill #…" />}
      {mode === 'vendor_payments' && <DataTable data={vendorPayments} columns={vpCols} searchPlaceholder="Search vendor payment #…" />}
    </div>
  );
}
