import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Printer, Wallet } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { recordCustomerPaymentTransaction } from '@/database/transactions/operations'
import { PageHeader } from '@/components/ui/PageHeader'
import { DataTable, type TableColumn } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { BrandLogo } from '@/components/branding/BrandLogo'
import { DeveloperCredit } from '@/components/branding/DeveloperCredit'
import { exportToCsv, exportToExcel, exportToPdf } from '@/utils/export'
import { formatCurrency, formatDate } from '@/utils/format'
import { BRAND } from '@/config/brand'
import type { FreightInvoice, PaymentMethod } from '@/types'

export function InvoicesPage({ mode = 'invoices' }: { mode?: 'invoices' | 'receivables' }) {
  const branchId = useAppStore((s) => s.selectedBranchId)
  const activeUserName = useAppStore((s) => s.activeUserName)
  const activeRoleId = useAppStore((s) => s.activeRoleId)

  const invoicesAll = useLiveQuery(() => db.invoices.toArray(), [], [])
  const customers = useLiveQuery(() => db.customers.toArray(), [], [])
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers])

  const [payInv, setPayInv] = useState<FreightInvoice | null>(null)
  const [payAmount, setPayAmount] = useState(0)
  const [payMethod, setPayMethod] = useState<PaymentMethod>('Bank Transfer')
  const [printInv, setPrintInv] = useState<FreightInvoice | null>(null)

  const filtered = useMemo(() => {
    return invoicesAll.filter((inv) => {
      if (branchId !== 'all' && inv.branchId !== branchId) return false
      if (mode === 'receivables') return inv.totalAmount - inv.amountPaid > 0.01
      return true
    })
  }, [invoicesAll, branchId, mode])

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!payInv) return
    const res = await recordCustomerPaymentTransaction({
      invoiceId: payInv.id,
      amount: payAmount,
      paymentMethod: payMethod,
      referenceDemo: `TXN-DM-${Date.now().toString().slice(-6)}`,
      userName: activeUserName,
      userRole: activeRoleId,
    })
    if (res.ok) {
      toast.success(`Payment of ${formatCurrency(payAmount)} recorded on ${payInv.invoiceNo}`)
      setPayInv(null)
    } else {
      toast.error(res.error ?? 'Failed to record payment.')
    }
  }

  const columns: TableColumn<FreightInvoice>[] = useMemo(
    () => [
      {
        accessorKey: 'invoiceNo',
        header: 'Invoice No',
        cell: ({ row }) => <span className="font-mono-id font-semibold text-[var(--color-primary)]">{row.original.invoiceNo}</span>,
      },
      {
        id: 'customer',
        header: 'Billing Customer',
        cell: ({ row }) => <span className="max-w-[200px] truncate block">{custMap.get(row.original.customerId)?.companyName ?? '—'}</span>,
      },
      {
        accessorKey: 'invoiceDate',
        header: 'Date',
        cell: ({ row }) => formatDate(row.original.invoiceDate),
      },
      {
        accessorKey: 'totalAmount',
        header: 'Total',
        cell: ({ row }) => <span className="font-semibold tabular-nums">{formatCurrency(row.original.totalAmount)}</span>,
      },
      {
        accessorKey: 'amountPaid',
        header: 'Paid',
        cell: ({ row }) => <span className="tabular-nums text-[#19824E]">{formatCurrency(row.original.amountPaid)}</span>,
      },
      {
        id: 'balance',
        header: 'Balance',
        cell: ({ row }) => {
          const bal = Math.max(0, row.original.totalAmount - row.original.amountPaid)
          return <span className="font-semibold tabular-nums">{formatCurrency(bal)}</span>
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.status} />,
      },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => {
          const bal = Math.max(0, row.original.totalAmount - row.original.amountPaid)
          return (
            <div className="flex items-center gap-1.5">
              {bal > 0.01 && (
                <button
                  type="button"
                  onClick={() => {
                    setPayInv(row.original)
                    setPayAmount(Math.round(bal))
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#19824E] text-white text-[11px] font-medium cursor-pointer"
                >
                  <Wallet className="w-3 h-3" /> Collect
                </button>
              )}
              <button
                type="button"
                onClick={() => setPrintInv(row.original)}
                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[var(--color-border)] hover:bg-[var(--color-surface)] text-[11px] cursor-pointer"
              >
                <Printer className="w-3 h-3" /> PDF
              </button>
            </div>
          )
        },
      },
    ],
    [custMap]
  )

  const headers = ['Invoice No', 'Customer', 'Date', 'Due Date', 'Total', 'Paid', 'Balance', 'Status']
  const rows = filtered.map((i) => [
    i.invoiceNo, custMap.get(i.customerId)?.companyName ?? '', formatDate(i.invoiceDate),
    formatDate(i.dueDate), i.totalAmount, i.amountPaid, Math.max(0, i.totalAmount - i.amountPaid), i.status,
  ])

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'receivables' ? 'Customer Receivables & Ageing' : 'Freight Invoices'}
        badge="Demo Billing"
        subtitle="DEMONSTRATION — NOT A VALID TAX INVOICE. Supports partial payment allocations and local ledger reconciliation."
      />

      <DataTable
        data={filtered}
        columns={columns}
        searchPlaceholder="Search invoice no, customer…"
        onExportCsv={() => exportToCsv('POEAGE-Freight-Invoices', headers, rows)}
        onExportExcel={() => exportToExcel('POEAGE-Freight-Invoices', 'Invoices', headers, rows)}
        onExportPdf={() => exportToPdf('POEAGE-Freight-Invoices', 'Freight Invoice Register', headers, rows)}
      />

      {payInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55" onClick={() => setPayInv(null)}>
          <form onSubmit={handleRecordPayment} onClick={(e) => e.stopPropagation()} className="w-full max-w-md poeage-card p-5 space-y-3">
            <h3 className="font-display text-[18px] font-bold">Record Customer Payment (Demo)</h3>
            <div className="text-[12.5px] text-[var(--color-text-secondary)]">
              Invoice <strong className="font-mono-id">{payInv.invoiceNo}</strong> · Balance:{' '}
              <strong>{formatCurrency(Math.max(0, payInv.totalAmount - payInv.amountPaid))}</strong>
            </div>
            <label className="block text-[12.5px]">
              <span className="text-[var(--color-text-muted)]">Amount (₹)</span>
              <input type="number" min={1} max={Math.ceil(payInv.totalAmount - payInv.amountPaid)} value={payAmount} onChange={(e) => setPayAmount(Number(e.target.value))} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)] tabular-nums" />
            </label>
            <label className="block text-[12.5px]">
              <span className="text-[var(--color-text-muted)]">Payment Classification</span>
              <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethod)} className="mt-1 w-full h-9 px-2.5 rounded border border-[var(--color-border)] bg-[var(--color-bg)]">
                {(['Cash', 'UPI', 'Bank Transfer', 'Debit Card', 'Credit Card', 'Cheque'] as const).map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
            </label>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setPayInv(null)} className="px-3.5 h-9 rounded border border-[var(--color-border)] text-[13px] cursor-pointer">Cancel</button>
              <button type="submit" className="px-4 h-9 rounded bg-[#19824E] text-white text-[13px] font-medium cursor-pointer">Save Payment</button>
            </div>
          </form>
        </div>
      )}

      {printInv && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60" onClick={() => setPrintInv(null)}>
          <div className="w-full max-w-xl bg-white text-[#162638] rounded-xl shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-[#DDE5ED] pb-3">
              <BrandLogo variant="print" />
              <div className="text-right">
                <div className="font-display text-lg font-bold">FREIGHT INVOICE</div>
                <div className="font-mono-id text-sm font-semibold text-[#C95618]">{printInv.invoiceNo}</div>
              </div>
            </div>
            <div className="my-2 px-2 py-1 text-center text-[10px] font-semibold uppercase bg-[#FEF3C7] text-[#92400E] rounded">
              DEMONSTRATION — NOT A VALID TAX INVOICE · {BRAND.developer}
            </div>
            <div className="my-4 text-[12.5px]">
              <div className="text-[#6B8091] text-[10px] uppercase">Bill To</div>
              <div className="font-semibold">{custMap.get(printInv.customerId)?.companyName}</div>
              <div className="text-[#53697B]">{custMap.get(printInv.customerId)?.billingAddress}</div>
            </div>
            <div className="border-t border-b border-[#DDE5ED] py-3 space-y-1.5 text-[12.5px] tabular-nums">
              <div className="flex justify-between"><span>Base Freight</span><span>{formatCurrency(printInv.freightAmount)}</span></div>
              <div className="flex justify-between"><span>Handling Charges</span><span>{formatCurrency(printInv.handlingCharge)}</span></div>
              <div className="flex justify-between"><span>Delivery Charges</span><span>{formatCurrency(printInv.deliveryCharge)}</span></div>
              <div className="flex justify-between"><span>Demo Tax ({printInv.taxRatePercent}%)</span><span>{formatCurrency(printInv.taxAmount)}</span></div>
              <div className="flex justify-between font-bold text-base pt-2 border-t border-[#DDE5ED]"><span>Invoice Total</span><span>{formatCurrency(printInv.totalAmount)}</span></div>
              <div className="flex justify-between text-[#19824E]"><span>Amount Paid</span><span>{formatCurrency(printInv.amountPaid)}</span></div>
              <div className="flex justify-between font-semibold"><span>Balance Due</span><span>{formatCurrency(Math.max(0, printInv.totalAmount - printInv.amountPaid))}</span></div>
            </div>
            <div className="mt-4 flex items-center justify-between">
              <DeveloperCredit />
              <div className="flex gap-2 no-print">
                <button type="button" onClick={() => window.print()} className="px-3 py-1.5 rounded bg-[#162638] text-white text-[12px] cursor-pointer">Print</button>
                <button type="button" onClick={() => setPrintInv(null)} className="px-3 py-1.5 rounded border border-[#DDE5ED] text-[12px] cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
