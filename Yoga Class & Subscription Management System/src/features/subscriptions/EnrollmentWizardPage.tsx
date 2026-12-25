import { useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { CheckCircle2, ArrowRight, ArrowLeft } from 'lucide-react'
import { db, nextRef, logActivity } from '@/database/db'
import { calculateExpiryDate } from '@/domain/calculations'
import { formatDate, formatINR, todayISO, toPaise, uid } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, Label, Input, Select } from '@/components/ui/primitives'

const STEPS = ['Student', 'Plan', 'Batch & Dates', 'Billing', 'Confirm']

export default function EnrollmentWizardPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [step, setStep] = useState(0)

  const students = useLiveQuery(() => db.students.toArray(), []) ?? []
  const plans = useLiveQuery(() => db.subscriptionPlans.toArray(), []) ?? []
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? []

  const [studentId, setStudentId] = useState('')
  const [planId, setPlanId] = useState(params.get('planId') ?? '')
  const [batchId, setBatchId] = useState('')
  const [activationDate, setActivationDate] = useState(todayISO())
  const [discountRupees, setDiscountRupees] = useState('0')
  const [paymentMethod, setPaymentMethod] = useState<'UPI Recorded' | 'Cash Recorded' | 'Card Payment Recorded' | 'Bank Transfer Recorded'>('UPI Recorded')
  const [paidPercent, setPaidPercent] = useState<'100' | '50' | '0'>('100')
  const [submitting, setSubmitting] = useState(false)

  const selectedStudent = students.find((s) => s.id === studentId)
  const selectedPlan = plans.find((p) => p.id === planId)
  const eligibleBatches = useMemo(
    () => batches.filter((b) => b.status !== 'Archived' && b.enrolledStudentIds.length < b.maxCapacity),
    [batches],
  )
  const selectedBatch = batches.find((b) => b.id === batchId)

  const expiryDate = selectedPlan
    ? calculateExpiryDate(activationDate, selectedPlan.durationValue, selectedPlan.durationUnit)
    : ''

  const pricing = useMemo(() => {
    if (!selectedPlan) return { subtotal: 0, discount: 0, tax: 0, total: 0, paid: 0, balance: 0 }
    const subtotal = selectedPlan.pricePaise
    const discount = Math.min(subtotal, Math.max(0, toPaise(Number(discountRupees || 0))))
    const taxable = subtotal - discount
    const tax = Math.round((taxable * selectedPlan.taxRatePercent) / 100)
    const total = taxable + tax
    const paid = paidPercent === '100' ? total : paidPercent === '50' ? Math.round(total * 0.5) : 0
    return { subtotal, discount, tax, total, paid, balance: total - paid }
  }, [selectedPlan, discountRupees, paidPercent])

  const handleConfirm = async () => {
    if (!selectedStudent || !selectedPlan) {
      toast.error('Please select both student and subscription plan.')
      return
    }
    if (selectedPlan.model === 'fixed_batch' && selectedBatch && selectedBatch.enrolledStudentIds.length >= selectedBatch.maxCapacity) {
      toast.error('Selected fixed batch is already at full capacity.')
      return
    }
    setSubmitting(true)
    try {
      const now = new Date().toISOString()
      const subRef = await nextRef('subscription', 'SUB')
      const invRef = await nextRef('invoice', 'INV')
      const subId = uid()
      const invId = uid()
      const payId = uid()
      const isFuture = activationDate > todayISO()
      const subStatus = pricing.paid === 0 && pricing.total > 0 ? 'Pending Payment' : isFuture ? 'Scheduled Activation' : 'Active'

      await db.transaction(
        'rw',
        [db.subscriptions, db.invoices, db.studentPayments, db.classCreditTransactions, db.batches],
        async () => {
          await db.subscriptions.put({
            id: subId,
            ref: subRef,
            branchId: selectedStudent.branchId,
            studentId: selectedStudent.id,
            studentName: selectedStudent.name,
            planId: selectedPlan.id,
            planSnapshot: { ...selectedPlan },
            batchId: selectedPlan.model === 'fixed_batch' ? selectedBatch?.id : undefined,
            activationDate,
            expiryDate,
            totalCredits: selectedPlan.classCredits,
            usedCredits: 0,
            reservedCredits: 0,
            makeupRemaining: selectedPlan.makeupAllowance,
            freezeDaysUsed: 0,
            beneficiaryStudentIds: [selectedStudent.id],
            invoiceId: invId,
            paymentStatus: pricing.paid >= pricing.total ? 'Paid' : pricing.paid > 0 ? 'Partially Paid' : 'Pending',
            autoRenewalReminder: true,
            status: subStatus,
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          })

          await db.invoices.put({
            id: invId,
            ref: invRef,
            branchId: selectedStudent.branchId,
            studentId: selectedStudent.id,
            partyName: selectedStudent.name,
            invoiceType: 'New Subscription',
            relatedRef: subRef,
            issueDate: todayISO(),
            dueDate: activationDate,
            items: [
              {
                id: uid(),
                description: `${selectedPlan.name} (${formatDate(activationDate)} – ${formatDate(expiryDate)})`,
                quantity: 1,
                unitRatePaise: pricing.subtotal,
                discountPaise: pricing.discount,
                taxRatePercent: selectedPlan.taxRatePercent,
                totalPaise: pricing.total,
              },
            ],
            subtotalPaise: pricing.subtotal,
            discountPaise: pricing.discount,
            taxPaise: pricing.tax,
            grandTotalPaise: pricing.total,
            paidPaise: pricing.paid,
            notes: 'Illustrative local demonstration invoice.',
            status: pricing.paid >= pricing.total ? 'Paid' : pricing.paid > 0 ? 'Partially Paid' : 'Issued',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          })

          if (pricing.paid > 0) {
            const payRef = await nextRef('payment', 'PAY')
            await db.studentPayments.put({
              id: payId,
              ref: payRef,
              branchId: selectedStudent.branchId,
              studentId: selectedStudent.id,
              partyName: selectedStudent.name,
              invoiceId: invId,
              invoiceRef: invRef,
              paymentDate: todayISO(),
              amountPaise: pricing.paid,
              allocatedPaise: pricing.paid,
              method: paymentMethod,
              transactionRef: `DEMO-${Date.now().toString().slice(-6)}`,
              receivedBy: 'Demo User',
              isAdvance: false,
              notes: 'Recorded during subscription enrollment.',
              status: 'Recorded',
              createdAt: now,
              updatedAt: now,
              createdBy: 'Demo User',
              updatedBy: 'Demo User',
            })
          }

          if (selectedPlan.classCredits > 0) {
            const crdRef = await nextRef('credit', 'CRD')
            await db.classCreditTransactions.put({
              id: uid(),
              ref: crdRef,
              branchId: selectedStudent.branchId,
              studentId: selectedStudent.id,
              studentName: selectedStudent.name,
              subscriptionId: subId,
              type: 'Issued',
              eligibleCategory: 'All Eligible Classes',
              quantity: selectedPlan.classCredits,
              issueDate: activationDate,
              expiryDate,
              notes: `Initial credit issuance for ${subRef}`,
              status: 'Completed',
              createdAt: now,
              updatedAt: now,
              createdBy: 'Demo User',
              updatedBy: 'Demo User',
            })
          }

          if (selectedPlan.model === 'fixed_batch' && selectedBatch) {
            const nextEnrolled = Array.from(new Set([...selectedBatch.enrolledStudentIds, selectedStudent.id]))
            await db.batches.update(selectedBatch.id, {
              enrolledStudentIds: nextEnrolled,
              status: nextEnrolled.length >= selectedBatch.maxCapacity ? 'Full' : 'Active',
              updatedAt: now,
            })
          }
        },
      )

      await logActivity({
        userName: 'Demo User',
        module: 'Subscriptions',
        recordRef: subRef,
        action: 'Enrolled',
        summary: `Enrolled ${selectedStudent.name} in ${selectedPlan.name} (Invoice ${invRef})`,
        branchId: selectedStudent.branchId,
      })

      toast.success(`Enrollment complete! Subscription ${subRef} issued.`)
      navigate('/subscriptions')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <PageHeader
        title="New Subscription Enrollment"
        description="Complete the 5-step guided enrollment to issue a subscription snapshot, invoice, payment record, and class credits."
      />

      {/* Stepper */}
      <div className="grid grid-cols-5 gap-2">
        {STEPS.map((label, idx) => (
          <div
            key={label}
            className={`rounded-[8px] border px-2 py-2 text-center text-xs font-medium transition-colors ${
              idx === step
                ? 'border-[var(--primary)] bg-[var(--primary)] text-white'
                : idx < step
                  ? 'border-[var(--primary)]/40 bg-[var(--primary)]/10 text-[var(--primary)]'
                  : 'border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-muted)]'
            }`}
          >
            {idx + 1}. {label}
          </div>
        ))}
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Step {step + 1}: {STEPS[step]}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {step === 0 && (
            <div>
              <Label>Select Student *</Label>
              <Select value={studentId} onChange={(e) => setStudentId(e.target.value)}>
                <option value="">— Choose a fictional student —</option>
                {students.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.ref} • {s.city})</option>
                ))}
              </Select>
              {selectedStudent && (
                <div className="mt-3 p-3 rounded-[8px] bg-[var(--bg)] border border-[var(--border-color)] text-sm space-y-1">
                  <p className="font-medium">{selectedStudent.name}</p>
                  <p className="text-xs text-[var(--text-secondary)]">{selectedStudent.phone} • {selectedStudent.email} • Preferred: {selectedStudent.preferredTime}</p>
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {plans.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setPlanId(p.id)}
                  className={`text-left p-4 rounded-[10px] border transition-colors ${planId === p.id ? 'border-[var(--primary)] bg-[var(--primary)]/8' : 'border-[var(--border-color)] hover:bg-[var(--surface-alt)]/50'}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-sm">{p.name}</span>
                    <span className="font-bold tabular-nums text-[var(--primary)]">{formatINR(p.pricePaise)}</span>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)] mt-1">{p.durationValue} {p.durationUnit} • {p.classCredits > 0 ? `${p.classCredits} credits` : p.model.replace('_', ' ')}</p>
                </button>
              ))}
            </div>
          )}

          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Activation Date (Inclusive)</Label>
                <Input type="date" value={activationDate} onChange={(e) => setActivationDate(e.target.value)} />
              </div>
              <div>
                <Label>Projected Expiry Date (Exclusive)</Label>
                <Input value={formatDate(expiryDate)} disabled />
              </div>
              {selectedPlan?.model === 'fixed_batch' && (
                <div className="sm:col-span-2">
                  <Label>Select Eligible Fixed Batch</Label>
                  <Select value={batchId} onChange={(e) => setBatchId(e.target.value)}>
                    <option value="">— Select batch with open seats —</option>
                    {eligibleBatches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} — {b.maxCapacity - b.enrolledStudentIds.length} seats open
                      </option>
                    ))}
                  </Select>
                </div>
              )}
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <Label>Approved Discount (₹)</Label>
                  <Input type="number" min="0" value={discountRupees} onChange={(e) => setDiscountRupees(e.target.value)} />
                </div>
                <div>
                  <Label>Payment Coverage</Label>
                  <Select value={paidPercent} onChange={(e) => setPaidPercent(e.target.value as '100' | '50' | '0')}>
                    <option value="100">Full Payment Recorded (100%)</option>
                    <option value="50">Partial Payment Recorded (50%)</option>
                    <option value="0">Pending Payment (Invoice Only)</option>
                  </Select>
                </div>
                <div>
                  <Label>Payment Method</Label>
                  <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as typeof paymentMethod)}>
                    <option value="UPI Recorded">UPI Recorded</option>
                    <option value="Cash Recorded">Cash Recorded</option>
                    <option value="Card Payment Recorded">Card Payment Recorded</option>
                    <option value="Bank Transfer Recorded">Bank Transfer Recorded</option>
                  </Select>
                </div>
              </div>
              <div className="rounded-[10px] border border-[var(--border-color)] bg-[var(--bg)] p-4 space-y-2 text-sm">
                <div className="flex justify-between"><span>Plan Subtotal</span><span className="tabular-nums">{formatINR(pricing.subtotal)}</span></div>
                <div className="flex justify-between text-[var(--success)]"><span>Discount</span><span className="tabular-nums">-{formatINR(pricing.discount)}</span></div>
                <div className="flex justify-between"><span>Illustrative Tax ({selectedPlan?.taxRatePercent ?? 5}%)</span><span className="tabular-nums">{formatINR(pricing.tax)}</span></div>
                <div className="flex justify-between font-bold text-base pt-2 border-t border-[var(--border-color)]"><span>Grand Total</span><span className="tabular-nums">{formatINR(pricing.total)}</span></div>
                <div className="flex justify-between text-[var(--primary)]"><span>Recorded Payment Now</span><span className="tabular-nums font-semibold">{formatINR(pricing.paid)}</span></div>
                <div className="flex justify-between text-[var(--error)]"><span>Outstanding Balance</span><span className="tabular-nums font-semibold">{formatINR(pricing.balance)}</span></div>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-3 text-sm">
              <div className="p-4 rounded-[10px] bg-[var(--secondary)] space-y-2">
                <p><strong>Student:</strong> {selectedStudent?.name} ({selectedStudent?.ref})</p>
                <p><strong>Plan Snapshot:</strong> {selectedPlan?.name} — {formatINR(selectedPlan?.pricePaise ?? 0)}</p>
                <p><strong>Term:</strong> {formatDate(activationDate)} to {formatDate(expiryDate)} (start-inclusive, end-exclusive)</p>
                {selectedBatch && <p><strong>Fixed Batch:</strong> {selectedBatch.name}</p>}
                <p><strong>Total Payable:</strong> {formatINR(pricing.total)} • <strong>Recorded Now:</strong> {formatINR(pricing.paid)}</p>
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Demonstration note: No real money is transferred. Confirming creates local IndexedDB subscription, invoice, payment, and credit ledger records.
              </p>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-[var(--border-color)]">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
              <ArrowLeft className="h-4 w-4" /> Previous
            </Button>
            {step < STEPS.length - 1 ? (
              <Button
                onClick={() => {
                  if (step === 0 && !selectedStudent) return toast.error('Select a student to continue.')
                  if (step === 1 && !selectedPlan) return toast.error('Select a subscription plan to continue.')
                  setStep((s) => s + 1)
                }}
              >
                Next <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button disabled={submitting} onClick={handleConfirm}>
                <CheckCircle2 className="h-4 w-4" /> {submitting ? 'Processing…' : 'Confirm Enrollment'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
