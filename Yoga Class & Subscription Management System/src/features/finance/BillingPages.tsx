import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { FileText, IndianRupee, AlertCircle, TrendingDown, PiggyBank, Receipt } from 'lucide-react'
import { db } from '@/database/db'
import { invoiceOutstandingPaise } from '@/domain/calculations'
import { formatDate, formatINR } from '@/utils/format'
import { exportTableToPDF } from '@/utils/exports'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatCard, StatusBadge, Button } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Invoice, StudentPayment, RefundRecord, Offer, CashClosing, Expense, SupplierBill, SupplierPayment } from '@/types/models'

export function InvoicesPage({ filterType }: { filterType?: string }) {
  const raw = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const data = filterType ? raw.filter((i) => i.invoiceType.toLowerCase().includes(filterType.toLowerCase())) : raw

  const printInv = (inv: Invoice) => {
    exportTableToPDF({
      title: `Invoice ${inv.ref} — ${inv.partyName}`,
      subtitle: `${inv.invoiceType} | Issue: ${formatDate(inv.issueDate)} | Status: ${inv.status}`,
      filename: `invoice-${inv.ref}`,
      headers: ['Description', 'Qty', 'Rate', 'Discount', 'Tax %', 'Line Total'],
      rows: inv.items.map((it) => [it.description, it.quantity, formatINR(it.unitRatePaise), formatINR(it.discountPaise), `${it.taxRatePercent}%`, formatINR(it.totalPaise)]),
      summaryLines: [
        { label: 'Grand Total', value: formatINR(inv.grandTotalPaise) },
        { label: 'Paid Recorded', value: formatINR(inv.paidPaise) },
        { label: 'Outstanding', value: formatINR(invoiceOutstandingPaise(inv)) },
      ],
    })
    toast.success(`Downloaded PDF for ${inv.ref}`)
  }

  const columns: Column<Invoice>[] = [
    { key: 'ref', header: 'Invoice #', accessor: (r) => r.ref, mono: true },
    { key: 'party', header: 'Student / Client', accessor: (r) => r.partyName },
    { key: 'type', header: 'Type', accessor: (r) => r.invoiceType },
    { key: 'date', header: 'Issue Date', accessor: (r) => r.issueDate, render: (r) => formatDate(r.issueDate) },
    { key: 'total', header: 'Grand Total', accessor: (r) => r.grandTotalPaise, render: (r) => <span className="font-semibold tabular-nums">{formatINR(r.grandTotalPaise)}</span> },
    { key: 'paid', header: 'Paid', accessor: (r) => r.paidPaise, render: (r) => <span className="tabular-nums text-[var(--success)]">{formatINR(r.paidPaise)}</span> },
    { key: 'bal', header: 'Outstanding', accessor: (r) => invoiceOutstandingPaise(r), render: (r) => <span className="tabular-nums text-[var(--error)]">{formatINR(invoiceOutstandingPaise(r))}</span> },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'pdf',
      header: 'PDF',
      sortable: false,
      accessor: () => '',
      render: (r) => <Button size="sm" variant="outline" onClick={() => printInv(r)}><FileText className="h-3.5 w-3.5" /> PDF</Button>,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={filterType ? `${filterType} Billing` : 'Subscription Invoices'}
        description="Illustrative local demonstration invoices with preserved rate and discount snapshots."
      />
      <DataTable title="Invoices" data={data} columns={columns} exportFilename="poeage-yoga-invoices" />
    </div>
  )
}

export function PaymentsPage({ advancesOnly = false }: { advancesOnly?: boolean }) {
  const raw = useLiveQuery(() => db.studentPayments.toArray(), []) ?? []
  const data = advancesOnly ? raw.filter((p) => p.isAdvance || p.allocatedPaise < p.amountPaise) : raw
  const columns: Column<StudentPayment>[] = [
    { key: 'ref', header: 'Payment #', accessor: (r) => r.ref, mono: true },
    { key: 'party', header: 'Student / Client', accessor: (r) => r.partyName },
    { key: 'inv', header: 'Invoice', accessor: (r) => r.invoiceRef ?? 'Advance', mono: true },
    { key: 'date', header: 'Date', accessor: (r) => r.paymentDate, render: (r) => formatDate(r.paymentDate) },
    { key: 'method', header: 'Method', accessor: (r) => r.method },
    { key: 'amt', header: 'Amount', accessor: (r) => r.amountPaise, render: (r) => <span className="font-semibold tabular-nums">{formatINR(r.amountPaise)}</span> },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title={advancesOnly ? 'Student Advances' : 'Student Payments'} description="Local recorded payment ledger. No actual recurring bank charges or payment gateways." />
      <DataTable title="Student Payments" data={data} columns={columns} exportFilename="poeage-yoga-payments" />
    </div>
  )
}

export function RefundsPage() {
  const data = useLiveQuery(() => db.refunds.toArray(), []) ?? []
  const columns: Column<RefundRecord>[] = [
    { key: 'ref', header: 'Refund #', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'req', header: 'Requested', accessor: (r) => r.requestedPaise, render: (r) => formatINR(r.requestedPaise) },
    { key: 'app', header: 'Approved', accessor: (r) => r.approvedPaise, render: (r) => formatINR(r.approvedPaise) },
    { key: 'date', header: 'Date', accessor: (r) => r.refundDate, render: (r) => formatDate(r.refundDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Refunds & Credit Adjustments" description="Controlled local refund records. No real external refunds are initiated." />
      <DataTable title="Refunds" data={data} columns={columns} exportFilename="poeage-yoga-refunds" />
    </div>
  )
}

export function OffersPage() {
  const data = useLiveQuery(() => db.offers.toArray(), []) ?? []
  const columns: Column<Offer>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Offer Name', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'code', header: 'Code', accessor: (r) => r.couponCode, mono: true },
    { key: 'type', header: 'Type', accessor: (r) => r.offerType },
    { key: 'val', header: 'Discount', accessor: (r) => r.discountType === 'percentage' ? `${r.discountValue}%` : formatINR(r.discountValue) },
    { key: 'usage', header: 'Usage', accessor: (r) => `${r.usedCount} / ${r.usageLimit}` },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Discounts & Promotional Offers" description="Configure studio coupons and referral benefits with usage limits." />
      <DataTable title="Offers" data={data} columns={columns} exportFilename="poeage-yoga-offers" />
    </div>
  )
}

export function CashClosingPage() {
  const data = useLiveQuery(() => db.cashClosings.toArray(), []) ?? []
  const columns: Column<CashClosing>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'date', header: 'Date', accessor: (r) => r.closingDate, render: (r) => formatDate(r.closingDate) },
    { key: 'open', header: 'Opening', accessor: (r) => r.openingCashPaise, render: (r) => formatINR(r.openingCashPaise) },
    { key: 'sub', header: 'Subscriptions', accessor: (r) => r.subscriptionCashPaise, render: (r) => formatINR(r.subscriptionCashPaise) },
    { key: 'exp', header: 'Expected', accessor: (r) => r.expectedCashPaise, render: (r) => <span className="font-semibold">{formatINR(r.expectedCashPaise)}</span> },
    { key: 'cnt', header: 'Counted', accessor: (r) => r.countedCashPaise, render: (r) => formatINR(r.countedCashPaise) },
    { key: 'diff', header: 'Diff', accessor: (r) => r.differencePaise, render: (r) => formatINR(r.differencePaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Daily Cash Closing" description="Branch cashier settlement calculated from stored local financial entries." />
      <DataTable title="Daily Cash Closings" data={data} columns={columns} exportFilename="poeage-yoga-cash-closing" />
    </div>
  )
}

export function ExpensesPage() {
  const data = useLiveQuery(() => db.expenses.toArray(), []) ?? []
  const columns: Column<Expense>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'date', header: 'Date', accessor: (r) => r.date, render: (r) => formatDate(r.date) },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'desc', header: 'Description', accessor: (r) => r.description },
    { key: 'vendor', header: 'Payee', accessor: (r) => r.vendorOrPayee },
    { key: 'amt', header: 'Amount', accessor: (r) => r.amountPaise, render: (r) => <span className="font-semibold tabular-nums">{formatINR(r.amountPaise)}</span> },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Operating Expenses" description="Branch-wise studio expenses separated from supplier bills and instructor compensation." />
      <DataTable title="Operating Expenses" data={data} columns={columns} exportFilename="poeage-yoga-expenses" />
    </div>
  )
}

export function SupplierBillsPage() {
  const data = useLiveQuery(() => db.supplierBills.toArray(), []) ?? []
  const columns: Column<SupplierBill>[] = [
    { key: 'ref', header: 'Bill #', accessor: (r) => r.ref, mono: true },
    { key: 'sup', header: 'Supplier', accessor: (r) => r.supplierName },
    { key: 'po', header: 'PO Ref', accessor: (r) => r.purchaseOrderRef ?? '—', mono: true },
    { key: 'due', header: 'Due Date', accessor: (r) => r.dueDate, render: (r) => formatDate(r.dueDate) },
    { key: 'total', header: 'Total', accessor: (r) => r.totalPaise, render: (r) => formatINR(r.totalPaise) },
    { key: 'paid', header: 'Paid', accessor: (r) => r.paidPaise, render: (r) => formatINR(r.paidPaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Bills" description="Accounts payable register for yoga equipment and retail procurement." />
      <DataTable title="Supplier Bills" data={data} columns={columns} exportFilename="poeage-yoga-supplier-bills" />
    </div>
  )
}

export function SupplierPaymentsPage() {
  const data = useLiveQuery(() => db.supplierPayments.toArray(), []) ?? []
  const columns: Column<SupplierPayment>[] = [
    { key: 'ref', header: 'Payment #', accessor: (r) => r.ref, mono: true },
    { key: 'sup', header: 'Supplier', accessor: (r) => r.supplierName },
    { key: 'bill', header: 'Bill Ref', accessor: (r) => r.billRef, mono: true },
    { key: 'date', header: 'Date', accessor: (r) => r.paymentDate, render: (r) => formatDate(r.paymentDate) },
    { key: 'amt', header: 'Amount', accessor: (r) => r.amountPaise, render: (r) => formatINR(r.amountPaise) },
    { key: 'method', header: 'Method', accessor: (r) => r.method },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Supplier Payments" description="Local vendor payment recordings separated from expense recognition." />
      <DataTable title="Supplier Payments" data={data} columns={columns} exportFilename="poeage-yoga-supplier-payments" />
    </div>
  )
}

export function FinancialOverviewPage() {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const payments = useLiveQuery(() => db.studentPayments.toArray(), []) ?? []
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? []
  const comp = useLiveQuery(() => db.instructorCompensation.toArray(), []) ?? []
  const bills = useLiveQuery(() => db.supplierBills.toArray(), []) ?? []

  const totalInvoiced = invoices.reduce((s, i) => s + i.grandTotalPaise, 0)
  const totalCollected = payments.reduce((s, p) => s + p.amountPaise, 0)
  const totalReceivable = invoices.reduce((s, i) => s + invoiceOutstandingPaise(i), 0)
  const totalExpenses = expenses.reduce((s, e) => s + e.amountPaise, 0)
  const totalInstructorCost = comp.reduce((s, c) => s + c.amountPaise, 0)
  const totalPayables = bills.reduce((s, b) => s + Math.max(0, b.totalPaise - b.paidPaise), 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial Overview & Subscription Economics"
        description="Illustrative business intelligence. Separates invoiced value, recorded collections, instructor costs, and operating expenses (not certified accounting software)."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard label="Total Invoiced Value" value={formatINR(totalInvoiced)} icon={Receipt} accent="sage" />
        <StatCard label="Recorded Student Collections" value={formatINR(totalCollected)} icon={IndianRupee} accent="eucalyptus" />
        <StatCard label="Outstanding Receivables" value={formatINR(totalReceivable)} icon={AlertCircle} accent="warning" />
        <StatCard label="Instructor Costs (Demo)" value={formatINR(totalInstructorCost)} icon={PiggyBank} accent="info" />
        <StatCard label="Operating Expenses" value={formatINR(totalExpenses)} icon={TrendingDown} accent="terracotta" />
        <StatCard label="Supplier Payables" value={formatINR(totalPayables)} icon={FileText} accent="sandstone" />
      </div>
      <Card>
        <CardHeader><CardTitle>Illustrative Cash Movement Summary</CardTitle></CardHeader>
        <CardContent className="space-y-2.5 text-sm">
          <div className="flex justify-between"><span>Recorded Collections (Inflow)</span><span className="font-semibold tabular-nums text-[var(--success)]">+{formatINR(totalCollected)}</span></div>
          <div className="flex justify-between"><span>Operating Expenses (Outflow)</span><span className="font-semibold tabular-nums text-[var(--error)]">-{formatINR(totalExpenses)}</span></div>
          <div className="flex justify-between"><span>Instructor Compensation Recognized</span><span className="font-semibold tabular-nums text-[var(--error)]">-{formatINR(totalInstructorCost)}</span></div>
          <div className="flex justify-between pt-2 border-t border-[var(--border-color)] font-bold text-base">
            <span>Net Illustrative Result</span>
            <span className="tabular-nums">{formatINR(totalCollected - totalExpenses - totalInstructorCost)}</span>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
