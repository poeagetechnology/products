import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateClientProfitability } from '@/domain/finance';
import type { ClientPayment, Invoice } from '@/types/entities';
import { formatDate, formatINRFromPaise, formatPercent } from '@/utils/format';
import { exportTableToPDF } from '@/utils/export';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';

export function InvoicesPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const handlePDF = (inv: Invoice) => {
    const cli = clients.find((c) => c.id === inv.clientId);
    exportTableToPDF({
      title: `Invoice ${inv.ref}`,
      subtitle: `${cli?.businessName ?? 'Client'} • Billing Period ${inv.billingPeriod} • Demo Financial Document`,
      headers: ['Description', 'Qty', 'Unit Price', 'Amount'],
      rows: [
        ...inv.items.map((it) => [it.description, it.qty, formatINRFromPaise(it.unitPricePaise), formatINRFromPaise(it.qty * it.unitPricePaise)]),
        ['Demo GST / Tax', `${inv.taxPercent}%`, '—', formatINRFromPaise(inv.taxPaise)],
        ['Total Payable', '', '', formatINRFromPaise(inv.totalPaise)],
        ['Paid Allocated', '', '', formatINRFromPaise(inv.allocatedPaidPaise)],
        ['Balance Due', '', '', formatINRFromPaise(Math.max(0, inv.totalPaise - inv.allocatedPaidPaise))],
      ],
      filename: `invoice-${inv.ref}`,
    });
    toast.success(`Exported ${inv.ref} PDF`);
  };

  const columns: ColumnDef<Invoice, unknown>[] = [
    { accessorKey: 'ref', header: 'Invoice #', cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—' },
    { accessorKey: 'billingPeriod', header: 'Period' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
    { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => <span className="font-metric font-semibold">{formatINRFromPaise(row.original.totalPaise)}</span> },
    { accessorKey: 'allocatedPaidPaise', header: 'Paid', cell: ({ row }) => <span className="font-metric text-emerald-600">{formatINRFromPaise(row.original.allocatedPaidPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'pdf',
      header: 'PDF',
      enableSorting: false,
      cell: ({ row }) => (
        <button type="button" onClick={() => handlePDF(row.original)} className="inline-flex h-7 items-center gap-1 rounded border border-border px-2 text-[11px] hover:bg-secondary">
          <FileDown className="h-3.5 w-3.5 text-primary" /> PDF
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Invoices"
        description="Agency service fee invoices with duplicate monthly billing protection. Kept strictly separate from client-paid advertising spend."
        badge={`${invoices.length} Invoices`}
      />
      <DataTable data={invoices} columns={columns} searchPlaceholder="Search invoices..." exportFilename="poeage-invoices" />
    </div>
  );
}

export function PaymentsPage() {
  const payments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const columns: ColumnDef<ClientPayment, unknown>[] = [
    { accessorKey: 'ref', header: 'Receipt #', cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(row.original.paymentDate) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => <span className="font-metric font-semibold">{formatINRFromPaise(row.original.amountPaise)}</span> },
    { accessorKey: 'method', header: 'Method' },
    {
      accessorKey: 'isAdFundDeposit',
      header: 'Classification',
      cell: ({ row }) => (
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${row.original.isAdFundDeposit ? 'bg-teal-50 text-teal-700 border border-teal-200 dark:bg-teal-950/40 dark:text-teal-300' : 'bg-purple-50 text-purple-700 border border-purple-200 dark:bg-purple-950/40 dark:text-purple-300'}`}>
          {row.original.isAdFundDeposit ? 'Client Ad Fund Deposit' : 'Agency Service Fee'}
        </span>
      ),
    },
    { accessorKey: 'transactionRef', header: 'Reference', cell: ({ row }) => <span className="font-mono text-[11px]">{row.original.transactionRef}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Payments"
        description="Agency fee collections are explicitly separated from client advertising fund deposits (never counted as agency revenue)."
        badge="Demo Ledger"
      />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search payments..." exportFilename="poeage-client-payments" />
    </div>
  );
}

export function CollectionsPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const outstanding = useMemo(
    () => invoices.filter((i) => i.status !== 'Paid' && i.status !== 'Voided' && i.totalPaise > i.allocatedPaidPaise),
    [invoices],
  );
  const totalDue = outstanding.reduce((s, i) => s + (i.totalPaise - i.allocatedPaidPaise), 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Outstanding Collections"
        description="Track unpaid, partially paid, and overdue agency invoices."
        badge={`Due: ${formatINRFromPaise(totalDue)}`}
      />
      <div className="space-y-2.5">
        {outstanding.map((inv) => {
          const bal = inv.totalPaise - inv.allocatedPaidPaise;
          return (
            <div key={inv.id} className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[12px] font-semibold text-primary">{inv.ref}</span>
                  <StatusBadge status={inv.status} />
                </div>
                <div className="font-semibold mt-0.5">{clients.find((c) => c.id === inv.clientId)?.businessName ?? '—'}</div>
                <div className="text-[12px] text-muted-foreground">Period {inv.billingPeriod} • Due {formatDate(inv.dueDate)}</div>
              </div>
              <div className="text-right">
                <div className="text-[11px] text-muted-foreground">Outstanding Balance</div>
                <div className="font-metric text-lg font-bold text-rose-600">{formatINRFromPaise(bal)}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ProfitabilityPage() {
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const timesheets = useLiveQuery(() => db.timesheets.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.agencyExpenses.toArray(), []) ?? [];

  const rows = useMemo(
    () =>
      clients.map((c) => ({
        name: c.businessName,
        ref: c.ref,
        ...calculateClientProfitability(c.id, invoices, payments, timesheets, expenses),
      })),
    [clients, invoices, payments, timesheets, expenses],
  );

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'name', header: 'Client', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
    { accessorKey: 'agencyServiceRevenuePaise', header: 'Service Revenue', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.agencyServiceRevenuePaise)}</span> },
    { accessorKey: 'clientAdFundDepositsPaise', header: 'Ad Funds (Excl.)', cell: ({ row }) => <span className="font-metric text-[#0E998B]">{formatINRFromPaise(row.original.clientAdFundDepositsPaise)}</span> },
    { accessorKey: 'approvedLabourCostPaise', header: 'Labour Cost', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.approvedLabourCostPaise)}</span> },
    { accessorKey: 'directExpensesPaise', header: 'Direct Exp.', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.directExpensesPaise)}</span> },
    {
      accessorKey: 'serviceGrossContributionPaise',
      header: 'Contribution',
      cell: ({ row }) => (
        <span className={`font-metric font-bold ${row.original.serviceGrossContributionPaise >= 0 ? 'text-emerald-600' : 'text-rose-600'}`}>
          {formatINRFromPaise(row.original.serviceGrossContributionPaise)}
        </span>
      ),
    },
    { accessorKey: 'marginPercent', header: 'Margin', cell: ({ row }) => <span className="font-metric">{formatPercent(row.original.marginPercent, 1)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Profitability"
        description="Agency service revenue minus approved internal labour costs and posted direct expenses. Client advertising funds are explicitly excluded."
        badge="Management Report — Demo"
      />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search clients..." exportFilename="poeage-client-profitability" />
    </div>
  );
}
