import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { FileDown, IndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextRef, logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import { calculateProjectProfitability, deriveInvoiceBalance, deriveInvoiceStatus, getAgingBucket } from '@/domain/finance/calculations';
import type { Invoice } from '@/types/entities';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/common/Modal';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { exportBrandedPdf } from '@/utils/exportPdf';
import { formatDate, formatINR, formatRupeesToPaise, generateId, todayISO } from '@/utils/format';

export function InvoicesPage() {
  const { currentRole } = useAppStore();
  const invoices = useLiveQuery(() => db.invoices.orderBy('invoiceDate').reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c]));

  const [payingInvoice, setPayingInvoice] = useState<Invoice | null>(null);
  const [payAmountRupees, setPayAmountRupees] = useState(0);
  const [payMethod, setPayMethod] = useState<'UPI' | 'Bank Transfer' | 'Cheque' | 'Cash'>('Bank Transfer');

  const openPayModal = (inv: Invoice) => {
    setPayingInvoice(inv);
    setPayAmountRupees(Math.round(deriveInvoiceBalance(inv) / 100));
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingInvoice) return;
    const balance = deriveInvoiceBalance(payingInvoice);
    const amountPaise = formatRupeesToPaise(payAmountRupees);
    if (amountPaise <= 0 || amountPaise > balance) {
      toast.error(`Enter an amount between ₹1 and ${formatINR(balance)}.`);
      return;
    }
    const now = new Date().toISOString();
    const payRef = await generateNextRef('payment');
    const newPaid = payingInvoice.paidPaise + amountPaise;
    const nextStatus = deriveInvoiceStatus({ ...payingInvoice, paidPaise: newPaid });

    await db.transaction('rw', [db.customerPayments, db.invoices], async () => {
      await db.customerPayments.add({
        id: generateId(),
        refNumber: payRef,
        customerId: payingInvoice.customerId,
        paymentDate: todayISO(),
        amountPaise,
        method: payMethod,
        allocations: [{ invoiceId: payingInvoice.id, amountPaise }],
        transactionRef: `DEMO-${Date.now().toString().slice(-6)}`,
        notes: `Recorded against ${payingInvoice.refNumber}.`,
        createdAt: now,
        updatedAt: now,
      });
      await db.invoices.update(payingInvoice.id, {
        paidPaise: newPaid,
        status: nextStatus,
        updatedAt: now,
      });
    });

    await logActivity({ role: currentRole, module: 'Finance', action: 'Payment Recorded', recordRef: payRef, description: `Allocated ${formatINR(amountPaise)} to ${payingInvoice.refNumber}. Status: ${nextStatus}.`, linkPath: '/invoices' });
    toast.success(`Payment ${payRef} recorded. Invoice status: ${nextStatus}.`);
    setPayingInvoice(null);
  };

  const handlePdf = (inv: Invoice) => {
    const cus = cMap.get(inv.customerId);
    exportBrandedPdf({
      title: 'Tax Invoice (Demonstration Record)',
      subtitle: cus?.name || 'Customer',
      refNumber: inv.refNumber,
      meta: [
        { label: 'Invoice Date', value: formatDate(inv.invoiceDate) },
        { label: 'Due Date', value: formatDate(inv.dueDate) },
        { label: 'Status', value: inv.status },
        { label: 'Balance Due', value: formatINR(deriveInvoiceBalance(inv)) },
      ],
      columns: ['Description', 'Qty', 'Unit Price', 'Tax %', 'Line Total'],
      rows: inv.items.map((it) => [it.description, it.quantity, formatINR(it.unitPricePaise), `${it.taxPct}%`, formatINR(it.lineTotalPaise)]),
      summaryLines: [
        { label: 'Subtotal', value: formatINR(inv.subtotalPaise) },
        { label: 'Demo Tax', value: formatINR(inv.taxPaise) },
        { label: 'Total Invoice', value: formatINR(inv.totalPaise) },
        { label: 'Paid to Date', value: formatINR(inv.paidPaise) },
      ],
      filename: `${inv.refNumber}.pdf`,
    });
  };

  const rows = invoices.map((i) => ({ ...i, customerName: cMap.get(i.customerId)?.name || '—', balancePaise: deriveInvoiceBalance(i) }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Invoice #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'invoiceDate', header: 'Issued', cell: ({ row }) => formatDate(row.original.invoiceDate) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalPaise)}</span> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => <span className="tabular-nums text-[#15803D]">{formatINR(row.original.paidPaise)}</span> },
    { accessorKey: 'balancePaise', header: 'Balance', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatINR(row.original.balancePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => (
        <div className="flex items-center gap-1.5">
          <Button variant="outline" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); handlePdf(row.original); }}>
            <FileDown className="h-3 w-3" /> PDF
          </Button>
          {row.original.balancePaise > 0 && row.original.status !== 'Voided' && (
            <Button variant="default" size="sm" className="h-7 text-xs" onClick={(e) => { e.stopPropagation(); openPayModal(row.original); }}>
              <IndianRupee className="h-3 w-3" /> Pay
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <DemoBanner message="All invoices and payment allocations are simulated local records — no real financial transactions occur." />
      <PageHeader title="Invoices" description="Issue project milestone invoices, record partial/full payments, and export branded PDF invoices." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Invoices' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search invoice #, customer..." exportFilename="poeage-invoices" exportHeaders={['Invoice #', 'Customer', 'Issued', 'Due', 'Total (INR)', 'Paid (INR)', 'Balance (INR)', 'Status']} exportRowMapper={(r) => [r.refNumber, r.customerName, r.invoiceDate, r.dueDate, r.totalPaise / 100, r.paidPaise / 100, r.balancePaise / 100, r.status]} />

      <Modal open={Boolean(payingInvoice)} onClose={() => setPayingInvoice(null)} title="Record Customer Payment (Demo)" size="sm">
        {payingInvoice && (
          <form onSubmit={handleRecordPayment} className="space-y-3">
            <div className="text-xs text-muted-foreground">
              Invoice <strong className="text-foreground font-mono-tech">{payingInvoice.refNumber}</strong> • Balance due:{' '}
              <strong className="text-foreground">{formatINR(deriveInvoiceBalance(payingInvoice))}</strong>
            </div>
            <div><Label>Payment Amount (₹)</Label><Input type="number" min={1} max={deriveInvoiceBalance(payingInvoice) / 100} value={payAmountRupees} onChange={(e) => setPayAmountRupees(Number(e.target.value))} required /></div>
            <div><Label>Method</Label><SelectNative value={payMethod} onChange={(e) => setPayMethod(e.target.value as typeof payMethod)}><option value="Bank Transfer">Bank Transfer</option><option value="UPI">UPI</option><option value="Cheque">Cheque</option><option value="Cash">Cash</option></SelectNative></div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setPayingInvoice(null)}>Cancel</Button>
              <Button type="submit">Post Payment</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}

export function PaymentsPage() {
  const payments = useLiveQuery(() => db.customerPayments.orderBy('paymentDate').reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = payments.map((p) => ({ ...p, customerName: cMap.get(p.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Payment #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-semibold text-[#15803D]">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'transactionRef', header: 'Reference (Demo)', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.transactionRef || '—'}</span> },
  ];
  return (
    <div>
      <PageHeader title="Customer Payments" description="Simulated payment receipts allocated against customer invoices." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customer Payments' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search payment #, customer..." />
    </div>
  );
}

export function OutstandingCollectionsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = invoices
    .map((inv) => {
      const balancePaise = deriveInvoiceBalance(inv);
      const aging = getAgingBucket(inv.dueDate);
      return { ...inv, customerName: cMap.get(inv.customerId) || '—', balancePaise, bucket: aging.bucket, overdueDays: aging.overdueDays };
    })
    .filter((r) => r.balancePaise > 0 && r.status !== 'Voided');

  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Invoice #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'balancePaise', header: 'Outstanding', cell: ({ row }) => <span className="tabular-nums font-semibold text-[#DC2626]">{formatINR(row.original.balancePaise)}</span> },
    { accessorKey: 'overdueDays', header: 'Overdue Days', cell: ({ row }) => <span className="tabular-nums">{row.original.overdueDays}</span> },
    { accessorKey: 'bucket', header: 'Aging Bucket', cell: ({ row }) => <StatusBadge status={row.original.bucket === 'Not Due' ? 'Active' : row.original.bucket} tone={row.original.bucket === 'Not Due' ? 'completed' : row.original.overdueDays > 30 ? 'critical' : 'pending'} /> },
  ];
  return (
    <div>
      <PageHeader title="Outstanding Collections" description="Receivables aging analysis derived from persisted invoice balances." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Outstanding Collections' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search invoice #, customer..." />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.orderBy('date').reverse().toArray(), []) ?? [];
  const cols: ColumnDef<(typeof expenses)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Expense #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.amountPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Expenses" description="Only posted expenses affect project profitability reporting." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Expenses' }]} />
      <DataTable data={expenses} columns={cols} searchPlaceholder="Search expense #, category..." />
    </div>
  );
}

export function ProjectProfitabilityPage() {
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const bom = useLiveQuery(() => db.bomItems.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];

  const rows = projects.map((p) => {
    const consumedMat = bom.filter((b) => b.projectId === p.id).reduce((s, b) => s + b.consumedQty * b.unitCostPaise, 0);
    const postedExp = expenses.filter((e) => e.projectId === p.id && e.status === 'Posted').reduce((s, e) => s + e.amountPaise, 0);
    const invRev = invoices.filter((i) => i.projectId === p.id && i.status !== 'Draft' && i.status !== 'Voided').reduce((s, i) => s + i.totalPaise, 0);
    const collected = invoices.filter((i) => i.projectId === p.id && i.status !== 'Draft' && i.status !== 'Voided').reduce((s, i) => s + i.paidPaise, 0);
    const prof = calculateProjectProfitability({
      contractValuePaise: p.contractValuePaise,
      estimatedMaterialCostPaise: p.estimatedMaterialCostPaise,
      estimatedLabourCostPaise: p.estimatedLabourCostPaise,
      estimatedOtherCostPaise: p.estimatedOtherCostPaise,
      actualConsumedMaterialPaise: consumedMat,
      postedExpensePaise: postedExp,
      invoicedRevenuePaise: invRev,
      collectedPaise: collected,
    });
    return { ...p, ...prof, invoicedRevenuePaise: invRev };
  });

  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Project #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'name', header: 'Project', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'contractValuePaise', header: 'Contract', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.contractValuePaise)}</span> },
    { accessorKey: 'invoicedRevenuePaise', header: 'Invoiced', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.invoicedRevenuePaise)}</span> },
    { accessorKey: 'actualTotalCostPaise', header: 'Actual Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.actualTotalCostPaise)}</span> },
    { accessorKey: 'recordedGrossContributionPaise', header: 'Gross Contrib.', cell: ({ row }) => <span className={`tabular-nums font-semibold ${row.original.recordedGrossContributionPaise >= 0 ? 'text-[#15803D]' : 'text-[#DC2626]'}`}>{formatINR(row.original.recordedGrossContributionPaise)}</span> },
    { accessorKey: 'estimatedMarginPct', header: 'Est. Margin', cell: ({ row }) => <span className="tabular-nums">{row.original.estimatedMarginPct.toFixed(1)}%</span> },
  ];

  return (
    <div>
      <PageHeader title="Project Profitability" description="Separates expected contract margins from recorded invoiced revenue and consumed/posted costs (no double counting)." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Project Profitability' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search projects..." />
    </div>
  );
}
