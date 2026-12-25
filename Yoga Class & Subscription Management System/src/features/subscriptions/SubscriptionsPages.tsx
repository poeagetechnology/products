import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { PlusCircle, RefreshCw, Snowflake } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { calculateExpiryDate, extendExpiryDate, validateFreezeRequest } from '@/domain/calculations'
import { formatDate, formatINR, todayISO, uid } from '@/utils/format'
import { PageHeader, Button, StatusBadge, Modal, Label, Input, Select } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Subscription, SubscriptionRenewal, SubscriptionFreeze, SubscriptionChange, ClassCreditTransaction } from '@/types/models'

export function ActiveSubscriptionsPage({ mode = 'all' }: { mode?: 'all' | 'expired' | 'family' }) {
  const navigate = useNavigate()
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const raw = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const data = raw
    .filter((s) => (activeBranchId === 'all' ? true : s.branchId === activeBranchId))
    .filter((s) => (mode === 'expired' ? s.status === 'Expired' : mode === 'family' ? s.planSnapshot.model === 'family' : true))

  const title = mode === 'expired' ? 'Expired Subscriptions' : mode === 'family' ? 'Family Subscriptions' : 'Active Subscriptions'

  const columns: Column<Subscription>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName, render: (r) => <span className="font-medium text-[var(--primary)]">{r.studentName}</span> },
    { key: 'plan', header: 'Plan Snapshot', accessor: (r) => r.planSnapshot.name },
    { key: 'activation', header: 'Activation', accessor: (r) => r.activationDate, render: (r) => formatDate(r.activationDate) },
    { key: 'expiry', header: 'Expiry', accessor: (r) => r.expiryDate, render: (r) => formatDate(r.expiryDate) },
    { key: 'credits', header: 'Credits', accessor: (r) => r.totalCredits > 0 ? `${Math.max(0, r.totalCredits - r.usedCredits - r.reservedCredits)}/${r.totalCredits}` : 'Unlimited / Fixed' },
    { key: 'pay', header: 'Payment', accessor: (r) => r.paymentStatus, render: (r) => <StatusBadge status={r.paymentStatus} /> },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Manage student subscriptions with start-inclusive, end-exclusive validity rules and preserved plan snapshots."
        actions={
          <Button onClick={() => navigate('/subscriptions/enroll')}>
            <PlusCircle className="h-4 w-4" /> New Enrollment
          </Button>
        }
      />
      <DataTable
        title={title}
        data={data}
        columns={columns}
        exportFilename={`poeage-yoga-${mode}-subscriptions`}
        onRowClick={(r) => navigate(`/students/${r.studentId}`)}
        filterOptions={[
          { label: 'Status', key: 'status', options: ['Active', 'Frozen', 'Scheduled Activation', 'Pending Payment', 'Expired', 'Cancelled'], getValue: (r) => r.status },
        ]}
      />
    </div>
  )
}

export function RenewalsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId)
  const raw = useLiveQuery(() => db.subscriptionRenewals.toArray(), []) ?? []
  const data = activeBranchId === 'all' ? raw : raw.filter((r) => r.branchId === activeBranchId)

  const handleRenew = async (ren: SubscriptionRenewal) => {
    if (ren.status === 'Renewed') return
    const existingSub = await db.subscriptions.get(ren.subscriptionId)
    const plan = await db.subscriptionPlans.get(ren.proposedPlanId)
    if (!existingSub || !plan) return toast.error('Subscription or plan record missing.')

    const newAct = ren.expiryDate >= todayISO() ? ren.expiryDate : todayISO()
    const newExp = calculateExpiryDate(newAct, plan.durationValue, plan.durationUnit)
    const subRef = await nextRef('subscription', 'SUB')
    const now = new Date().toISOString()

    await db.transaction('rw', db.subscriptions, db.subscriptionRenewals, async () => {
      await db.subscriptions.put({
        ...existingSub,
        id: uid(),
        ref: subRef,
        planId: plan.id,
        planSnapshot: { ...plan },
        activationDate: newAct,
        expiryDate: newExp,
        totalCredits: plan.classCredits,
        usedCredits: 0,
        reservedCredits: 0,
        previousSubscriptionId: existingSub.id,
        paymentStatus: 'Paid',
        status: newAct > todayISO() ? 'Scheduled Activation' : 'Active',
        createdAt: now,
        updatedAt: now,
      })
      await db.subscriptionRenewals.update(ren.id, { status: 'Renewed', updatedAt: now })
    })
    toast.success(`Renewed ${ren.studentName} → ${subRef}`)
  }

  const columns: Column<SubscriptionRenewal>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'current', header: 'Current Plan', accessor: (r) => r.currentPlanName },
    { key: 'proposed', header: 'Proposed Plan', accessor: (r) => r.proposedPlanName },
    { key: 'expiry', header: 'Expiry', accessor: (r) => r.expiryDate, render: (r) => formatDate(r.expiryDate) },
    { key: 'amount', header: 'Amount', accessor: (r) => r.renewalAmountPaise, render: (r) => formatINR(r.renewalAmountPaise) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) =>
        r.status !== 'Renewed' ? (
          <Button size="sm" variant="outline" onClick={() => handleRenew(r)}>
            <RefreshCw className="h-3.5 w-3.5" /> Renew
          </Button>
        ) : null,
    },
  ]

  return (
    <div className="space-y-5">
      <PageHeader title="Subscription Renewals" description="Track expiring memberships, follow up, and activate renewed terms while preserving history." />
      <DataTable title="Subscription Renewals" data={data} columns={columns} exportFilename="poeage-yoga-renewals" />
    </div>
  )
}

export function FreezesPage() {
  const subs = useLiveQuery(() => db.subscriptions.toArray(), []) ?? []
  const raw = useLiveQuery(() => db.subscriptionFreezes.toArray(), []) ?? []
  const [open, setOpen] = useState(false)
  const [subId, setSubId] = useState('')
  const [startDate, setStartDate] = useState(todayISO())
  const [endDate, setEndDate] = useState(todayISO())
  const [reason, setReason] = useState('Travel schedule')

  const handleFreeze = async () => {
    const sub = subs.find((s) => s.id === subId)
    if (!sub) return toast.error('Select a subscription.')
    const check = validateFreezeRequest(sub, startDate, endDate)
    if (!check.valid) return toast.error(check.reason || 'Invalid freeze request.')
    const ref = await nextRef('freeze', 'FRZ')
    const now = new Date().toISOString()
    await db.transaction('rw', db.subscriptionFreezes, db.subscriptions, async () => {
      await db.subscriptionFreezes.put({
        id: uid(),
        ref,
        branchId: sub.branchId,
        subscriptionId: sub.id,
        studentId: sub.studentId,
        studentName: sub.studentName,
        startDate,
        endDate,
        durationDays: check.durationDays,
        holdBatchSeat: true,
        reason,
        extensionApplied: true,
        approvedBy: 'Demo Manager',
        notes: 'Approved local freeze with single expiry extension.',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
      await db.subscriptions.update(sub.id, {
        status: 'Frozen',
        freezeDaysUsed: sub.freezeDaysUsed + check.durationDays,
        expiryDate: extendExpiryDate(sub.expiryDate, check.durationDays),
        updatedAt: now,
      })
    })
    toast.success(`Freeze ${ref} applied (+${check.durationDays} days expiry extension)`)
    setOpen(false)
  }

  const columns: Column<SubscriptionFreeze>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'start', header: 'Start', accessor: (r) => r.startDate, render: (r) => formatDate(r.startDate) },
    { key: 'end', header: 'End', accessor: (r) => r.endDate, render: (r) => formatDate(r.endDate) },
    { key: 'days', header: 'Days', accessor: (r) => r.durationDays },
    { key: 'reason', header: 'Reason', accessor: (r) => r.reason },
    { key: 'ext', header: 'Extended', accessor: (r) => r.extensionApplied ? 'Yes (Once)' : 'No' },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Frozen Subscriptions & Extensions"
        description="Pause eligible subscriptions within plan freeze allowances and apply approved extensions exactly once."
        actions={<Button onClick={() => setOpen(true)}><Snowflake className="h-4 w-4" /> New Freeze</Button>}
      />
      <DataTable title="Subscription Freezes" data={raw} columns={columns} exportFilename="poeage-yoga-freezes" />
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Request Subscription Freeze"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleFreeze}>Approve &amp; Freeze</Button></>}
      >
        <div className="space-y-3">
          <div>
            <Label>Eligible Active Subscription</Label>
            <Select value={subId} onChange={(e) => setSubId(e.target.value)}>
              <option value="">— Select —</option>
              {subs.filter((s) => s.status === 'Active' && s.planSnapshot.freezeEligible).map((s) => (
                <option key={s.id} value={s.id}>{s.studentName} — {s.planSnapshot.name} ({s.planSnapshot.maxFreezeDays - s.freezeDaysUsed}d left)</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Start Date</Label><Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} /></div>
            <div><Label>End Date</Label><Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} /></div>
          </div>
          <div><Label>General Reason (Non-Medical)</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
        </div>
      </Modal>
    </div>
  )
}

export function SubscriptionChangesPage() {
  const data = useLiveQuery(() => db.subscriptionChanges.toArray(), []) ?? []
  const columns: Column<SubscriptionChange>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'type', header: 'Change Type', accessor: (r) => r.changeType },
    { key: 'from', header: 'From Plan', accessor: (r) => r.currentPlanName },
    { key: 'to', header: 'To Plan', accessor: (r) => r.proposedPlanName },
    { key: 'adj', header: 'Adjustment', accessor: (r) => r.adjustmentPaise, render: (r) => formatINR(r.adjustmentPaise) },
    { key: 'date', header: 'Effective', accessor: (r) => r.effectiveDate, render: (r) => formatDate(r.effectiveDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Subscription Changes & Cancellations" description="Controlled local upgrades, downgrades, and cancellation records." />
      <DataTable title="Subscription Changes" data={data} columns={columns} exportFilename="poeage-yoga-sub-changes" />
    </div>
  )
}

export function CreditWalletsPage() {
  const data = useLiveQuery(() => db.classCreditTransactions.toArray(), []) ?? []
  const columns: Column<ClassCreditTransaction>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'student', header: 'Student', accessor: (r) => r.studentName },
    { key: 'type', header: 'Transaction Type', accessor: (r) => r.type },
    {
      key: 'qty',
      header: 'Qty',
      accessor: (r) => r.quantity,
      render: (r) => <span className={`font-bold tabular-nums ${r.quantity >= 0 ? 'text-[var(--success)]' : 'text-[var(--error)]'}`}>{r.quantity >= 0 ? `+${r.quantity}` : r.quantity}</span>,
    },
    { key: 'cat', header: 'Eligible Category', accessor: (r) => r.eligibleCategory },
    { key: 'date', header: 'Issue Date', accessor: (r) => r.issueDate, render: (r) => formatDate(r.issueDate) },
    { key: 'exp', header: 'Expiry', accessor: (r) => r.expiryDate ?? '', render: (r) => formatDate(r.expiryDate) },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Class Pass & Credit Wallets" description="Central ledger tracking issued, reserved, redeemed, restored, and expired class credits." />
      <DataTable title="Class Credit Transactions" data={data} columns={columns} exportFilename="poeage-yoga-credits" />
    </div>
  )
}
