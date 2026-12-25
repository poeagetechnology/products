import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { ShoppingCart, Trash2, CheckCircle2 } from 'lucide-react'
import { db, nextRef } from '@/database/db'
import { formatINR, todayISO, uid } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, Button, Select, Input } from '@/components/ui/primitives'

interface CartItem {
  id: string
  name: string
  kind: 'Plan' | 'Product' | 'Workshop'
  unitPricePaise: number
  qty: number
}

export default function PosPage() {
  const plans = useLiveQuery(() => db.subscriptionPlans.toArray(), []) ?? []
  const products = useLiveQuery(() => db.products.toArray(), []) ?? []
  const students = useLiveQuery(() => db.students.toArray(), []) ?? []

  const [studentId, setStudentId] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [discountRupees, setDiscountRupees] = useState('0')
  const [method, setMethod] = useState<'UPI Recorded' | 'Cash Recorded' | 'Card Payment Recorded'>('UPI Recorded')

  const addToCart = (item: Omit<CartItem, 'qty'>) => {
    setCart((prev) => {
      const existing = prev.find((c) => c.id === item.id)
      if (existing) return prev.map((c) => (c.id === item.id ? { ...c, qty: c.qty + 1 } : c))
      return [...prev, { ...item, qty: 1 }]
    })
  }

  const removeFromCart = (id: string) => setCart((prev) => prev.filter((c) => c.id !== id))

  const subtotal = cart.reduce((s, c) => s + c.unitPricePaise * c.qty, 0)
  const discount = Math.min(subtotal, Math.max(0, Math.round(Number(discountRupees || 0) * 100)))
  const tax = Math.round(((subtotal - discount) * 5) / 100)
  const grandTotal = subtotal - discount + tax

  const finalizeSale = async () => {
    if (cart.length === 0) return toast.error('Add at least one item to the cart.')
    const stu = students.find((s) => s.id === studentId) ?? students[0]
    const invRef = await nextRef('invoice', 'INV')
    const payRef = await nextRef('payment', 'PAY')
    const invId = uid()
    const now = new Date().toISOString()

    await db.transaction('rw', db.invoices, db.studentPayments, async () => {
      await db.invoices.put({
        id: invId,
        ref: invRef,
        branchId: stu.branchId,
        studentId: stu.id,
        partyName: stu.name,
        invoiceType: 'Retail Product Sale',
        issueDate: todayISO(),
        dueDate: todayISO(),
        items: cart.map((c) => ({
          id: uid(),
          description: c.name,
          quantity: c.qty,
          unitRatePaise: c.unitPricePaise,
          discountPaise: 0,
          taxRatePercent: 5,
          totalPaise: Math.round(c.unitPricePaise * c.qty * 1.05),
        })),
        subtotalPaise: subtotal,
        discountPaise: discount,
        taxPaise: tax,
        grandTotalPaise: grandTotal,
        paidPaise: grandTotal,
        notes: 'POS local demonstration receipt.',
        status: 'Paid',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
      await db.studentPayments.put({
        id: uid(),
        ref: payRef,
        branchId: stu.branchId,
        studentId: stu.id,
        partyName: stu.name,
        invoiceId: invId,
        invoiceRef: invRef,
        paymentDate: todayISO(),
        amountPaise: grandTotal,
        allocatedPaise: grandTotal,
        method,
        transactionRef: `POS-${Date.now().toString().slice(-6)}`,
        receivedBy: 'Demo User',
        isAdvance: false,
        notes: 'POS recorded payment.',
        status: 'Recorded',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      })
    })
    toast.success(`Sale finalized! Invoice ${invRef} & Payment ${payRef} recorded.`)
    setCart([])
    setDiscountRupees('0')
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Studio Point of Sale (POS)" description="Sell subscription plans, class passes, and retail yoga accessories locally." />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 space-y-5">
          <Card>
            <CardHeader><CardTitle>Subscription Plans &amp; Passes</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {plans.slice(0, 6).map((p) => (
                <button
                  key={p.id}
                  onClick={() => addToCart({ id: p.id, name: p.name, kind: 'Plan', unitPricePaise: p.pricePaise })}
                  className="text-left p-3 rounded-[10px] border border-[var(--border-color)] hover:border-[var(--primary)] bg-[var(--bg)]/40 transition-colors"
                >
                  <p className="font-semibold text-sm truncate">{p.name}</p>
                  <p className="text-xs font-bold tabular-nums text-[var(--primary)] mt-1">{formatINR(p.pricePaise)}</p>
                </button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Retail Products &amp; Accessories</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {products.slice(0, 9).map((pr) => (
                <button
                  key={pr.id}
                  onClick={() => addToCart({ id: pr.id, name: pr.name, kind: 'Product', unitPricePaise: pr.retailPricePaise })}
                  className="text-left p-3 rounded-[10px] border border-[var(--border-color)] hover:border-[var(--primary)] bg-[var(--bg)]/40 transition-colors"
                >
                  <p className="font-semibold text-xs truncate">{pr.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)]">Stock: {pr.stockQty}</p>
                  <p className="text-xs font-bold tabular-nums text-[var(--primary)] mt-1">{formatINR(pr.retailPricePaise)}</p>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        <Card className="h-fit sticky top-20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><ShoppingCart className="h-4 w-4 text-[var(--primary)]" /> Billing Cart</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Select value={studentId} onChange={(e) => setStudentId(e.target.value)} aria-label="Select student">
              {students.slice(0, 30).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.ref})</option>)}
            </Select>

            <div className="divide-y divide-[var(--border-color)] max-h-[240px] overflow-y-auto">
              {cart.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)] py-6 text-center">Click an item to add to cart.</p>
              ) : (
                cart.map((c) => (
                  <div key={c.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <p className="font-medium truncate">{c.name}</p>
                      <p className="text-[var(--text-muted)]">{c.qty} × {formatINR(c.unitPricePaise)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold tabular-nums">{formatINR(c.unitPricePaise * c.qty)}</span>
                      <button onClick={() => removeFromCart(c.id)} className="text-[var(--error)]" aria-label="Remove item">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <Input type="number" min="0" value={discountRupees} onChange={(e) => setDiscountRupees(e.target.value)} placeholder="Discount ₹" />
              <Select value={method} onChange={(e) => setMethod(e.target.value as typeof method)}>
                <option value="UPI Recorded">UPI</option>
                <option value="Cash Recorded">Cash</option>
                <option value="Card Payment Recorded">Card</option>
              </Select>
            </div>

            <div className="space-y-1 text-xs pt-2 border-t border-[var(--border-color)]">
              <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatINR(subtotal)}</span></div>
              <div className="flex justify-between text-[var(--success)]"><span>Discount</span><span className="tabular-nums">-{formatINR(discount)}</span></div>
              <div className="flex justify-between"><span>Illustrative Tax (5%)</span><span className="tabular-nums">{formatINR(tax)}</span></div>
              <div className="flex justify-between font-bold text-sm pt-2 border-t border-[var(--border-color)]"><span>Grand Total</span><span className="tabular-nums">{formatINR(grandTotal)}</span></div>
            </div>

            <Button className="w-full" onClick={finalizeSale}>
              <CheckCircle2 className="h-4 w-4" /> Issue Invoice &amp; Record Payment
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
