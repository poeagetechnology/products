import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Minus, Plus, Search, ShoppingBag, Sparkles, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, PageHeader, Select } from '@/components/ui/primitives';
import { calculateLineTotals, calculatePromoDiscount } from '@/domain/calculations';
import { formatINR, generateId, rupeesToPaise, todayISO } from '@/utils/format';
import { exportInvoicePDF } from '@/utils/pdfExport';
import type { Invoice, InvoiceItem, PaymentMethod } from '@/types/models';

interface CartLine {
  uid: string;
  itemType: 'Service' | 'Product';
  itemId: string;
  description: string;
  ratePaise: number;
  taxRatePct: number;
  qty: number;
  employeeId: string;
}

export const POSPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const aptIdParam = params.get('appointmentId');
  const { selectedBranchId, activeUserName } = useAppStore();
  const branchId = selectedBranchId === 'all' ? 'br-erode' : selectedBranchId;

  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const services = useLiveQuery(() => db.services.where('status').equals('Active').toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.where('status').equals('Active').toArray(), []) ?? [];
  const promotions = useLiveQuery(() => db.promotions.where('status').equals('Active').toArray(), []) ?? [];
  const memberships = useLiveQuery(() => db.customerMemberships.where('status').equals('Active').toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const [tab, setTab] = useState<'services' | 'products'>('services');
  const [search, setSearch] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [promoCode, setPromoCode] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [tipRupees, setTipRupees] = useState('0');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI Recorded');
  const [issuing, setIssuing] = useState(false);

  // Preload appointment if ?appointmentId=...
  useEffect(() => {
    if (!aptIdParam) return;
    (async () => {
      const apt = await db.appointments.get(aptIdParam);
      if (!apt) return;
      setCustomerId(apt.customerId);
      const lines = await db.appointmentServiceLines.where('appointmentId').equals(apt.id).toArray();
      setCart(
        lines.map((l) => ({
          uid: generateId(),
          itemType: 'Service',
          itemId: l.serviceId,
          description: l.serviceName,
          ratePaise: l.quotedRatePaise,
          taxRatePct: l.taxRatePct,
          qty: 1,
          employeeId: l.employeeId,
        })),
      );
    })();
  }, [aptIdParam]);

  const activeCustomer = customers.find((c) => c.id === customerId);
  const activeMembership = memberships.find((m) => m.customerId === customerId);

  const retailProducts = useMemo(
    () => products.filter((p) => p.retailPricePaise > 0 && p.status !== 'Archived'),
    [products],
  );

  const filteredCatalog = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (tab === 'services') {
      return services.filter((s) => !q || s.name.toLowerCase().includes(q) || s.ref.toLowerCase().includes(q));
    }
    return retailProducts.filter((p) => !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q));
  }, [tab, search, services, retailProducts]);

  const addService = (s: typeof services[number]) => {
    setCart((prev) => [
      ...prev,
      {
        uid: generateId(),
        itemType: 'Service',
        itemId: s.id,
        description: s.name,
        ratePaise: s.basePricePaise,
        taxRatePct: s.taxRatePct,
        qty: 1,
        employeeId: employees[0]?.id ?? 'emp-1',
      },
    ]);
  };

  const addProduct = (p: typeof products[number]) => {
    if (p.currentStock <= 0) return toast.error(`${p.name} is out of stock.`);
    setCart((prev) => {
      const existing = prev.find((c) => c.itemType === 'Product' && c.itemId === p.id);
      if (existing) {
        return prev.map((c) => (c.uid === existing.uid ? { ...c, qty: c.qty + 1 } : c));
      }
      return [
        ...prev,
        {
          uid: generateId(),
          itemType: 'Product',
          itemId: p.id,
          description: p.name,
          ratePaise: p.retailPricePaise,
          taxRatePct: p.taxRatePct,
          qty: 1,
          employeeId: employees[0]?.id ?? 'emp-1',
        },
      ];
    });
  };

  const serviceSub = cart.filter((c) => c.itemType === 'Service').reduce((s, c) => s + c.ratePaise * c.qty, 0);
  const productSub = cart.filter((c) => c.itemType === 'Product').reduce((s, c) => s + c.ratePaise * c.qty, 0);
  const rawSub = serviceSub + productSub;

  const membershipDisc = activeMembership ? Math.round((serviceSub * activeMembership.discountPctSnapshot) / 100) : 0;
  const matchedPromo = appliedPromo ? promotions.find((p) => p.couponCode.toUpperCase() === appliedPromo.toUpperCase()) : undefined;
  const promoDisc = matchedPromo ? calculatePromoDiscount(matchedPromo, rawSub - membershipDisc, todayISO()) : 0;
  const totalDiscount = membershipDisc + promoDisc;
  const taxable = Math.max(0, rawSub - totalDiscount);
  const taxPaise = Math.round((taxable * 18) / 100);
  const tipPaise = Math.max(0, rupeesToPaise(Number(tipRupees || 0)));
  const grandTotal = taxable + taxPaise + tipPaise;

  const applyPromo = () => {
    const code = promoCode.trim().toUpperCase();
    const found = promotions.find((p) => p.couponCode.toUpperCase() === code);
    if (!found) return toast.error('Invalid or expired coupon code.');
    const disc = calculatePromoDiscount(found, rawSub - membershipDisc, todayISO());
    if (disc <= 0) return toast.error(`Minimum invoice ${formatINR(found.minInvoicePaise)} required.`);
    setAppliedPromo(code);
    toast.success(`Promo ${code} applied (-${formatINR(disc)})!`);
  };

  const issueInvoice = async () => {
    if (!customerId) return toast.error('Please select a customer.');
    if (cart.length === 0) return toast.error('Cart is empty.');
    setIssuing(true);
    try {
      const invRef = await nextRef('INV', true);
      const pmtRef = await nextRef('PMT', true);
      const invId = generateId();
      const now = new Date().toISOString();
      const today = todayISO();

      const items: InvoiceItem[] = cart.map((c) => {
        const calc = calculateLineTotals(c.qty, c.ratePaise, 0, c.taxRatePct);
        return {
          id: generateId(),
          itemType: c.itemType,
          itemId: c.itemId,
          description: c.description,
          employeeId: c.employeeId,
          qty: c.qty,
          ratePaise: c.ratePaise,
          discountPaise: 0,
          taxRatePct: c.taxRatePct,
          taxPaise: calc.taxPaise,
          lineTotalPaise: calc.lineTotalPaise,
        };
      });

      const invoice: Invoice = {
        id: invId,
        ref: invRef,
        branchId,
        customerId,
        appointmentId: aptIdParam || undefined,
        invoiceType: serviceSub > 0 && productSub > 0 ? 'Combined' : productSub > 0 ? 'Retail Product' : 'Beauty Service',
        invoiceDate: today,
        dueDate: today,
        items,
        serviceSubtotalPaise: serviceSub,
        productSubtotalPaise: productSub,
        discountPaise: promoDisc,
        appliedPromoCode: appliedPromo ?? undefined,
        membershipDiscountPaise: membershipDisc,
        loyaltyRedeemedPoints: 0,
        loyaltyDiscountPaise: 0,
        taxPaise,
        tipPaise,
        grandTotalPaise: grandTotal,
        advanceAllocatedPaise: 0,
        voucherAllocatedPaise: 0,
        paidPaise: grandTotal,
        balancePaise: 0,
        status: 'Paid',
        createdAt: now,
        updatedAt: now,
        createdBy: activeUserName,
        updatedBy: activeUserName,
      };

      await db.transaction(
        'rw',
        [db.invoices, db.customerPayments, db.products, db.stockMovements, db.appointments, db.customers, db.loyaltyLedger],
        async () => {
          await db.invoices.add(invoice);
          await db.customerPayments.add({
            id: generateId(),
            ref: pmtRef,
            branchId,
            customerId,
            invoiceId: invId,
            paymentKind: 'Invoice Payment',
            amountPaise: grandTotal,
            date: today,
            method: paymentMethod,
            txnRef: `POS-DEMO-${Date.now().toString().slice(-6)}`,
            status: 'Allocated',
            createdAt: now,
            updatedAt: now,
            createdBy: activeUserName,
            updatedBy: activeUserName,
          });

          // Deduct retail product stock exactly once
          for (const line of cart.filter((c) => c.itemType === 'Product')) {
            const p = await db.products.get(line.itemId);
            if (!p) continue;
            const newQty = Math.max(0, p.currentStock - line.qty);
            await db.products.update(p.id, {
              currentStock: newQty,
              status: newQty === 0 ? 'Out of Stock' : newQty <= p.reorderLevel ? 'Low Stock' : 'Active',
            });
            await db.stockMovements.add({
              id: generateId(),
              branchId,
              productId: p.id,
              movementType: 'Retail Sale',
              quantity: -line.qty,
              unit: p.baseUnit,
              unitCostPaise: p.purchaseCostPaise,
              sourceRef: invRef,
              date: today,
              status: 'Completed',
              createdAt: now,
              updatedAt: now,
              createdBy: activeUserName,
              updatedBy: activeUserName,
            });
          }

          if (aptIdParam) {
            await db.appointments.update(aptIdParam, { invoiceId: invId, paymentStatus: 'Paid', status: 'Completed' });
          }

          // Award loyalty points
          const earnedPts = Math.floor(taxable / 10000) * 5;
          if (earnedPts > 0 && activeCustomer) {
            await db.customers.update(activeCustomer.id, { loyaltyPoints: activeCustomer.loyaltyPoints + earnedPts });
            await db.loyaltyLedger.add({
              id: generateId(),
              customerId: activeCustomer.id,
              transactionType: 'Earned',
              sourceRef: invRef,
              points: earnedPts,
              date: today,
              notes: 'POS invoice loyalty award (demo).',
            });
          }
        },
      );

      await logActivity({
        branchId,
        module: 'POS Billing',
        recordRef: invRef,
        action: 'Issue Invoice',
        summary: `Issued POS invoice ${invRef} for ${formatINR(grandTotal)} (${paymentMethod}).`,
      });

      const brName = branches.find((b) => b.id === branchId)?.name ?? 'Poeage Beauty Studio';
      exportInvoicePDF(invoice, activeCustomer?.name ?? 'Customer', brName);
      toast.success(`Invoice ${invRef} issued & PDF downloaded!`);
      setCart([]);
      setAppliedPromo(null);
      setPromoCode('');
      setTipRupees('0');
    } finally {
      setIssuing(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Point of Sale (POS) Billing"
        description="Fast reception billing for beauty services, retail products, memberships, promos, and local payment recording."
        actions={<Button variant="outline" onClick={() => navigate('/billing/invoices')}>View Invoices</Button>}
      />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left/Centre Catalogue */}
        <div className="xl:col-span-7 space-y-3">
          <Card className="p-4 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <Label>Customer *</Label>
                <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                  <option value="">-- Select customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>{c.name} ({c.ref})</option>
                  ))}
                </Select>
              </div>
              <div className="flex items-end gap-2">
                {activeCustomer && (
                  <div className="rounded-lg bg-soft-accent px-3 py-1.5 text-xs w-full">
                    <span className="font-semibold text-primary">{activeCustomer.loyaltyPoints} pts</span>
                    {activeMembership && <span className="ml-2 text-text-secondary">• {activeMembership.planName} ({activeMembership.discountPctSnapshot}% off)</span>}
                  </div>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button size="sm" variant={tab === 'services' ? 'primary' : 'outline'} onClick={() => setTab('services')}>
                <Sparkles className="h-3.5 w-3.5" /> Beauty Services
              </Button>
              <Button size="sm" variant={tab === 'products' ? 'primary' : 'outline'} onClick={() => setTab('products')}>
                <ShoppingBag className="h-3.5 w-3.5" /> Retail Products
              </Button>
              <div className="relative flex-1 min-w-[180px]">
                <Search className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-text-muted" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={`Search ${tab}...`} className="pl-8 h-8 text-xs" />
              </div>
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 md:grid-cols-3 max-h-[540px] overflow-y-auto pr-1">
            {tab === 'services'
              ? (filteredCatalog as typeof services).slice(0, 36).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => addService(s)}
                    className="rounded-xl border border-border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-xs cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-text line-clamp-2">{s.name}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="text-[11px] text-text-muted">{s.durationMin}m</span>
                      <span className="text-xs font-bold text-primary tabular-nums">{formatINR(s.basePricePaise)}</span>
                    </div>
                  </button>
                ))
              : (filteredCatalog as typeof products).slice(0, 36).map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProduct(p)}
                    className="rounded-xl border border-border bg-card p-3 text-left transition-all hover:border-primary/50 hover:shadow-xs cursor-pointer"
                  >
                    <p className="text-xs font-semibold text-text line-clamp-2">{p.name}</p>
                    <div className="mt-2 flex items-center justify-between">
                      <span className={`text-[10px] font-medium ${p.currentStock <= 0 ? 'text-error' : 'text-text-muted'}`}>
                        Stock: {p.currentStock} {p.baseUnit}
                      </span>
                      <span className="text-xs font-bold text-primary tabular-nums">{formatINR(p.retailPricePaise)}</span>
                    </div>
                  </button>
                ))}
          </div>
        </div>

        {/* Right Billing Cart */}
        <Card className="xl:col-span-5 p-4 flex flex-col justify-between gap-4 h-fit">
          <div>
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-base font-bold">Billing Cart ({cart.length})</h2>
              {cart.length > 0 && (
                <button type="button" onClick={() => setCart([])} className="text-xs text-error hover:underline cursor-pointer">
                  Clear Cart
                </button>
              )}
            </div>

            <div className="divide-y divide-border max-h-[260px] overflow-y-auto my-2">
              {cart.length === 0 ? (
                <p className="py-10 text-center text-xs text-text-muted">Tap a service or retail product to add it to the bill.</p>
              ) : (
                cart.map((c) => (
                  <div key={c.uid} className="py-2.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-text truncate">{c.description}</p>
                      <p className="text-[11px] text-text-muted">{c.itemType} • {formatINR(c.ratePaise)}</p>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setCart((p) => p.map((x) => (x.uid === c.uid ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))}
                        className="rounded border border-border p-1 hover:bg-surface cursor-pointer"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-5 text-center text-xs font-semibold tabular-nums">{c.qty}</span>
                      <button
                        type="button"
                        onClick={() => setCart((p) => p.map((x) => (x.uid === c.uid ? { ...x, qty: x.qty + 1 } : x)))}
                        className="rounded border border-border p-1 hover:bg-surface cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setCart((p) => p.filter((x) => x.uid !== c.uid))}
                        className="p-1 text-text-muted hover:text-error cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border">
              <div className="col-span-2">
                <Input value={promoCode} onChange={(e) => setPromoCode(e.target.value)} placeholder="Coupon (e.g. WELCOME10)" className="h-8 text-xs uppercase" />
              </div>
              <Button size="sm" variant="outline" onClick={applyPromo}>Apply</Button>
            </div>

            <div className="grid grid-cols-2 gap-2 mt-3">
              <div>
                <Label>Tip (₹, pass-through)</Label>
                <Input type="number" min="0" value={tipRupees} onChange={(e) => setTipRupees(e.target.value)} className="h-8 text-xs" />
              </div>
              <div>
                <Label>Payment Method</Label>
                <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className="h-8 text-xs">
                  {['UPI Recorded', 'Cash Recorded', 'Card Recorded', 'Bank Transfer Recorded', 'Gift Voucher Redemption'].map((m) => (
                    <option key={m} value={m}>{m}</option>
                  ))}
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3 text-xs">
            <div className="flex justify-between"><span className="text-text-secondary">Subtotal</span><span className="tabular-nums">{formatINR(rawSub)}</span></div>
            {membershipDisc > 0 && <div className="flex justify-between text-success"><span>Membership Discount</span><span className="tabular-nums">-{formatINR(membershipDisc)}</span></div>}
            {promoDisc > 0 && <div className="flex justify-between text-success"><span>Promo ({appliedPromo})</span><span className="tabular-nums">-{formatINR(promoDisc)}</span></div>}
            <div className="flex justify-between"><span className="text-text-secondary">Illustrative Tax (18%)</span><span className="tabular-nums">{formatINR(taxPaise)}</span></div>
            {tipPaise > 0 && <div className="flex justify-between"><span className="text-text-secondary">Staff Tip</span><span className="tabular-nums">{formatINR(tipPaise)}</span></div>}
            <div className="flex justify-between text-base font-bold border-t border-border pt-2">
              <span>Payable Total</span>
              <span className="text-primary tabular-nums">{formatINR(grandTotal)}</span>
            </div>
            <Button className="w-full h-11 mt-2" disabled={issuing} onClick={issueInvoice}>
              <CheckCircle2 className="h-4 w-4" /> Issue Invoice &amp; Download PDF
            </Button>
            <p className="text-[10px] text-center text-text-muted">Local demonstration transaction — no actual money transferred.</p>
          </div>
        </Card>
      </div>
    </div>
  );
};
