import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { Wallet, AlertTriangle, Printer, RotateCcw, Award, TrendingUp } from 'lucide-react'
import { toast } from 'sonner'
import { db, logActivity } from '@/database/db'
import { calculateFeeBalance, rupeesToPaise } from '@/services/finance.service'
import { generateFeeReceiptPDF } from '@/services/document.service'
import { useAppStore } from '@/store/useAppStore'
import { ROLE_MAP } from '@/config/roles'
import { PageHeader } from '@/components/common/PageHeader'
import { KpiCard } from '@/components/common/KpiCard'
import { DataTable } from '@/components/tables/DataTable'
import { StatusBadge } from '@/components/common/StatusBadge'
import { formatCompactINR, formatDate, formatINRFromPaise, generateId } from '@/utils/format'
import type { FeeDemand, FeePayment, FeeStructure, ScholarshipAward, FinancialTransaction } from '@/types/erp'

export function FinancePage({
  mode = 'dashboard',
}: {
  mode?: 'dashboard' | 'fee-structures' | 'collections' | 'scholarships' | 'accounting'
}) {
  const activeRole = useAppStore((s) => s.activeRole)
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) || []
  const payments = useLiveQuery(() => db.feePayments.toArray(), []) || []
  const structures = useLiveQuery(() => db.feeStructures.toArray(), []) || []
  const scholarships = useLiveQuery(() => db.scholarships.toArray(), []) || []
  const transactions = useLiveQuery(() => db.financialTransactions.toArray(), []) || []
  const students = useLiveQuery(() => db.students.toArray(), []) || []
  const departments = useLiveQuery(() => db.departments.toArray(), []) || []

  const stuMap = useMemo(() => Object.fromEntries(students.map((s) => [s.id, s])), [students])
  const deptMap = useMemo(() => Object.fromEntries(departments.map((d) => [d.id, d])), [departments])

  const [payStudentId, setPayStudentId] = useState('')
  const [payAmountRupees, setPayAmountRupees] = useState(10000)
  const [payMethod, setPayMethod] = useState<FeePayment['paymentMethod']>('UPI')

  const totalGross = demands.reduce((s, d) => s + d.grossAmountPaise, 0) / 100
  const totalSch = demands.reduce((s, d) => s + d.waiverPaise + d.scholarshipPaise, 0) / 100
  const totalCollected = payments.filter((p) => !p.isReversed).reduce((s, p) => s + p.amountPaise, 0) / 100
  const totalOutstanding = Math.max(0, totalGross - totalSch - totalCollected)

  const handleCollectFee = async (e: React.FormEvent) => {
    e.preventDefault()
    const targetStu = payStudentId || students[0]?.id
    if (!targetStu || payAmountRupees <= 0) return toast.error('Valid student and amount required.')
    const demand = demands.find((d) => d.studentId === targetStu && d.status !== 'Paid')
    if (!demand) return toast.info('No unpaid fee demand found for this student.')

    const amountPaise = rupeesToPaise(payAmountRupees)
    const now = new Date().toISOString()
    const receiptNo = `RCP-2026-${String(payments.length + 1).padStart(4, '0')}`
    const balance = calculateFeeBalance({
      grossDemandPaise: demand.grossAmountPaise,
      waiverPaise: demand.waiverPaise,
      scholarshipPaise: demand.scholarshipPaise,
      postedPaymentsPaise: demand.paidPaise + amountPaise,
    })

    const payment: FeePayment = {
      id: generateId('fp'),
      createdAt: now, updatedAt: now,
      createdBy: ROLE_MAP[activeRole].demoUserName,
      updatedBy: ROLE_MAP[activeRole].demoUserName,
      receiptNumber: receiptNo,
      demandId: demand.id,
      studentId: targetStu,
      departmentId: demand.departmentId,
      category: demand.category,
      amountPaise,
      paymentDate: now.slice(0, 10),
      paymentMethod: payMethod,
      transactionRef: `TXN${Date.now().toString().slice(-8)}`,
      collectedBy: ROLE_MAP[activeRole].demoUserName,
      isReversed: false,
      status: 'Posted',
    }

    await db.transaction('rw', [db.feePayments, db.feeDemands, db.activityLogs], async () => {
      await db.feePayments.add(payment)
      await db.feeDemands.update(demand.id, {
        paidPaise: balance.netPaymentsPaise,
        status: balance.status,
        updatedAt: now,
      })
      await logActivity({
        user: ROLE_MAP[activeRole].demoUserName,
        role: ROLE_MAP[activeRole].name,
        module: 'Finance',
        action: 'Fee Collection',
        relatedRecord: receiptNo,
        description: `Collected ${formatINRFromPaise(amountPaise)} via ${payMethod} for ${demand.category}.`,
      })
    })
    toast.success(`Payment recorded! Receipt ${receiptNo} generated.`)
    generateFeeReceiptPDF(payment, stuMap[targetStu])
  }

  const handleReversePayment = async (p: FeePayment) => {
    await db.feePayments.update(p.id, { isReversed: true, status: 'Reversed', reversalReason: 'Manual reversal (Demo)' })
    const demand = await db.feeDemands.get(p.demandId)
    if (demand) {
      const nextPaid = Math.max(0, demand.paidPaise - p.amountPaise)
      await db.feeDemands.update(demand.id, { paidPaise: nextPaid, status: nextPaid === 0 ? 'Unpaid' : 'Partial' })
    }
    toast.info(`Receipt ${p.receiptNumber} reversed.`)
  }

  if (mode === 'fee-structures') {
    const cols: ColumnDef<FeeStructure, any>[] = [
      { id: 'dept', header: 'Dept', cell: ({ row }) => deptMap[row.original.departmentId]?.shortName || '-' },
      { accessorKey: 'category', header: 'Fee Category', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { accessorKey: 'batch', header: 'Batch', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'semester', header: 'Sem', cell: (i) => `Sem ${i.getValue()}` },
      { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-numeric font-bold">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Fee Structure Configuration" subtitle="Department and semester-wise collectible fee templates" />
        <DataTable data={structures} columns={cols} searchPlaceholder="Search fee structures..." exportFilename="poeage-fee-structures" />
      </div>
    )
  }

  if (mode === 'collections') {
    const payCols: ColumnDef<FeePayment, any>[] = [
      { accessorKey: 'receiptNumber', header: 'Receipt No', cell: (i) => <span className="font-numeric font-medium">{i.getValue()}</span> },
      { id: 'stu', header: 'Student', cell: ({ row }) => stuMap[row.original.studentId]?.fullName || row.original.studentId },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-numeric font-bold text-emerald-600">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'paymentMethod', header: 'Mode' },
      { accessorKey: 'paymentDate', header: 'Date', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => generateFeeReceiptPDF(row.original, stuMap[row.original.studentId])}
              className="rounded p-1 text-indigo-600 hover:bg-indigo-50 cursor-pointer"
              title="Download Receipt PDF"
            >
              <Printer className="h-3.5 w-3.5" />
            </button>
            {!row.original.isReversed && (
              <button
                type="button"
                onClick={() => handleReversePayment(row.original)}
                className="rounded p-1 text-rose-600 hover:bg-rose-50 cursor-pointer"
                title="Reverse Payment"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        ),
      },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Fee Collection & Receipts" subtitle="Local receipt recording with PDF generation and reversal audit" />
        <form onSubmit={handleCollectFee} className="erp-card p-4 grid grid-cols-1 gap-3 sm:grid-cols-4 items-end">
          <div>
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">Student</label>
            <select value={payStudentId} onChange={(e) => setPayStudentId(e.target.value)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
              <option value="">Select student...</option>
              {students.slice(0, 80).map((s) => <option key={s.id} value={s.id}>{s.registerNumber} — {s.fullName}</option>)}
            </select>
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">Amount (INR)</label>
            <input type="number" min={1} value={payAmountRupees} onChange={(e) => setPayAmountRupees(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs font-numeric" />
          </div>
          <div>
            <label className="text-[11px] font-medium text-[var(--text-secondary)]">Payment Method</label>
            <select value={payMethod} onChange={(e) => setPayMethod(e.target.value as any)} className="mt-1 w-full rounded-lg border border-[var(--border)] bg-[var(--elevated)] px-2.5 py-1.5 text-xs">
              <option>UPI</option><option>Bank Transfer</option><option>Cash</option><option>Card</option><option>Cheque</option><option>Demand Draft</option>
            </select>
          </div>
          <button type="submit" className="rounded-lg bg-[#193B60] px-4 py-2 text-xs font-medium text-white cursor-pointer">Record Payment & PDF</button>
        </form>
        <DataTable data={payments} columns={payCols} searchPlaceholder="Search receipt, student, mode..." exportFilename="poeage-fee-payments" />
      </div>
    )
  }

  if (mode === 'scholarships') {
    const cols: ColumnDef<ScholarshipAward, any>[] = [
      { accessorKey: 'schemeName', header: 'Scheme', cell: (i) => <span className="font-semibold">{i.getValue()}</span> },
      { id: 'stu', header: 'Student', cell: ({ row }) => stuMap[row.original.studentId]?.fullName || '-' },
      { accessorKey: 'scholarshipType', header: 'Type' },
      { accessorKey: 'approvedAmountPaise', header: 'Amount', cell: (i) => <span className="font-numeric font-bold">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'applicationDate', header: 'Applied', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Scholarships & Concessions" subtitle="Merit, need-based, sports, and institutional fee waivers" />
        <DataTable data={scholarships} columns={cols} searchPlaceholder="Search schemes..." exportFilename="poeage-scholarships" />
      </div>
    )
  }

  if (mode === 'accounting') {
    const cols: ColumnDef<FinancialTransaction, any>[] = [
      { accessorKey: 'voucherNumber', header: 'Voucher', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
      { accessorKey: 'type', header: 'Type', cell: (i) => <span className={i.getValue() === 'Income' ? 'text-emerald-600 font-semibold' : 'text-rose-600 font-semibold'}>{i.getValue()}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'vendorOrSource', header: 'Vendor / Source' },
      { accessorKey: 'amountPaise', header: 'Amount', cell: (i) => <span className="font-numeric font-bold">{formatINRFromPaise(i.getValue())}</span> },
      { accessorKey: 'date', header: 'Date', cell: (i) => formatDate(i.getValue()) },
      { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
    ]
    return (
      <div className="space-y-4">
        <PageHeader title="Income, Expenses & Ledger Vouchers" subtitle="Institutional cashbook and operational expenditure register" />
        <DataTable data={transactions} columns={cols} searchPlaceholder="Search vouchers..." exportFilename="poeage-accounting" />
      </div>
    )
  }

  const demandCols: ColumnDef<FeeDemand, any>[] = [
    { accessorKey: 'demandNumber', header: 'Demand No', cell: (i) => <span className="font-numeric">{i.getValue()}</span> },
    { id: 'stu', header: 'Student', cell: ({ row }) => stuMap[row.original.studentId]?.fullName || '-' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'grossAmountPaise', header: 'Gross', cell: (i) => <span className="font-numeric">{formatINRFromPaise(i.getValue())}</span> },
    { accessorKey: 'paidPaise', header: 'Paid', cell: (i) => <span className="font-numeric text-emerald-600">{formatINRFromPaise(i.getValue())}</span> },
    { accessorKey: 'dueDate', header: 'Due Date', cell: (i) => formatDate(i.getValue()) },
    { accessorKey: 'status', header: 'Status', cell: (i) => <StatusBadge status={i.getValue()} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Finance Dashboard" subtitle="Real-time fee demand, collection, scholarship, and balance summary" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard title="Gross Fee Demand" value={formatCompactINR(totalGross)} icon={Wallet} tone="navy" />
        <KpiCard title="Total Collected" value={formatCompactINR(totalCollected)} icon={TrendingUp} tone="emerald" />
        <KpiCard title="Outstanding Balance" value={formatCompactINR(totalOutstanding)} icon={AlertTriangle} tone="amber" />
        <KpiCard title="Scholarships / Waivers" value={formatCompactINR(totalSch)} icon={Award} tone="indigo" />
      </div>
      <DataTable data={demands} columns={demandCols} searchPlaceholder="Search demands..." exportFilename="poeage-fee-demands" />
    </div>
  )
}
