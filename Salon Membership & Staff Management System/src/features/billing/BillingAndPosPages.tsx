import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Minus, Plus, Receipt, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';
import { calculateInvoiceTotals } from '@/domain/calculations';
import type { InvoiceLine } from '@/types/models';

export function PosPage() {
  const { activeBranchId } = useAppStore();
  const [catalogTab, setCatalogTab] = useState<'services' | 'products' | 'plans'>('services');
  const [search, setSearch] = useState('');
  const [customerId, setCustomerId] = useState('');
  const [cart, setCart] = useState<InvoiceLine[]>([]);
  const [paymentMethod, setPaymentMethod] = useState<'UPI Recorded' | 'Cash Recorded' | 'Card Payment Recorded' | 'Bank Transfer Recorded'>('UPI Recorded');

  const data = useLiveQuery(async () => {
    const [services, products, plans, customers, memberships] = await Promise.all([
      db.services.toArray(),
      db.products.limit(60).toArray(),
      db.membershipPlans.where('status').equals('Active').toArray(),
      db.customers.limit(80).toArray(),
      db.memberships.toArray(),
    ]);
    return { services, products, plans, customers, memberships };
  }, []);

  const selectedCustomer = data?.customers.find((c) => c.id === (customerId || data.customers[0]?.id));
  const activeMembership = data?.memberships.find((m) => m.customerId === selectedCustomer?.id && m.status === 'Active');

  const totals = useMemo(() => calculateInvoiceTotals(cart), [cart]);

  const addLine = (itemType: InvoiceLine['itemType'], id: string, name: string, unitPricePaise: number, taxPct = 18) => {
    const discPct = activeMembership
      ? itemType === 'service'
        ? activeMembership.planSnapshotServiceDiscountPct
        : itemType === 'product'
          ? activeMembership.planSnapshotRetailDiscountPct
          : 0
      : 0;
    const discPaise = Math.round((unitPricePaise * discPct) / 100);
    setCart((prev) => {
      const existing = prev.find((l) => l.itemId === id && l.itemType === itemType && !l.creditRedeemed);
      if (existing) {
        return prev.map((l) =>
          l.id === existing.id
            ? { ...l, qty: l.qty + 1, discountPaise: Math.round((l.unitPricePaise * (l.qty + 1) * discPct) / 100) }
            : l,
        );
      }
      return [
        ...prev,
        {
          id: newId(),
          itemType,
          itemId: id,
          name,
          qty: 1,
          unitPricePaise,
          discountPaise: discPaise,
          taxPct,
          netTotalPaise: unitPricePaise - discPaise,
        },
      ];
    });
  };

  const toggleCredit = (lineId: string) => {
    if (!activeMembership || activeMembership.availableCredits <= 0) {
      toast.error('No available service credits on active membership.');
      return;
    }
    setCart((prev) =>
      prev.map((l) => (l.id === lineId ? { ...l, creditRedeemed: !l.creditRedeemed } : l)),
    );
  };

  const handleCheckout = async () => {
    if (!selectedCustomer || cart.length === 0) {
      toast.error('Add at least one item to the cart.');
      return;
    }
    const now = new Date().toISOString();
    const branchId = activeBranchId === 'all' ? selectedCustomer.branchId : activeBranchId;
    const creditsUsed = cart.filter((l) => l.creditRedeemed).reduce((s, l) => s + l.qty, 0);
    if (activeMembership && creditsUsed > activeMembership.availableCredits) {
      toast.error('Credits selected exceed member available balance.');
      return;
    }

    const invId = newId();
    const invRef = await nextRef('INV-2026');
    const payRef = await nextRef('PAY-2026');

    await db.transaction(
      'rw',
      [db.invoices, db.customerPayments, db.memberships, db.creditTransactions, db.sequenceCounters],
      async () => {
        await db.invoices.add({
          id: invId,
          refNumber: invRef,
          branchId,
          customerId: selectedCustomer.id,
          membershipId: activeMembership?.id,
          invoiceType: cart.some((l) => l.itemType === 'membership')
            ? 'New Membership'
            : cart.every((l) => l.itemType === 'product')
              ? 'Retail Invoice'
              : 'Service Invoice',
          invoiceDate: todayISO(),
          lines: cart,
          subtotalPaise: totals.subtotalPaise,
          discountPaise: totals.discountPaise,
          taxPaise: totals.taxPaise,
          grandTotalPaise: totals.grandTotalPaise,
          paidAmountPaise: totals.grandTotalPaise,
          outstandingPaise: 0,
          status: 'Paid',
          createdAt: now,
          updatedAt: now,
          createdBy: 'Cashier Demo',
          updatedBy: 'Cashier Demo',
        });

        if (totals.grandTotalPaise > 0) {
          await db.customerPayments.add({
            id: newId(),
            refNumber: payRef,
            branchId,
            customerId: selectedCustomer.id,
            invoiceId: invId,
            membershipId: activeMembership?.id,
            amountPaise: totals.grandTotalPaise,
            paymentDate: todayISO(),
            method: paymentMethod,
            isAdvance: false,
            allocatedAmountPaise: totals.grandTotalPaise,
            txRef: `POS-${Date.now().toString().slice(-6)}`,
            receivedBy: 'Cashier Demo',
            status: 'Recorded',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Cashier Demo',
            updatedBy: 'Cashier Demo',
          });
        }

        if (activeMembership && creditsUsed > 0) {
          const newAvail = activeMembership.availableCredits - creditsUsed;
          await db.memberships.update(activeMembership.id, {
            availableCredits: newAvail,
            redeemedCredits: activeMembership.redeemedCredits + creditsUsed,
            lastVisitDate: todayISO(),
            updatedAt: now,
          });
          const crdRef = await nextRef('CRD-2026');
          await db.creditTransactions.add({
            id: newId(),
            refNumber: crdRef,
            branchId,
            membershipId: activeMembership.id,
            customerId: selectedCustomer.id,
            serviceName: `POS Redemption (${invRef})`,
            txType: 'Redeemed',
            quantity: creditsUsed,
            balanceAfter: newAvail,
            issuedDate: todayISO(),
            status: 'Posted',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Cashier Demo',
            updatedBy: 'Cashier Demo',
          });
        }
      },
    );

    toast.success(`Invoice ${invRef} issued (${formatCurrency(totals.grandTotalPaise)})`);
    setCart([]);
  };

  if (!data) return null;
  const term = search.trim().toLowerCase();

  return (
    <div className="space-y-4">
      <PageHeader title="Point of Sale & Member Billing" description="Member-aware checkout with automatic club discounts and credit redemption (local demo)." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Catalogue */}
        <Card className="lg:col-span-4 p-4 flex flex-col max-h-[680px]">
          <div className="flex gap-1.5 mb-3">
            {(['services', 'products', 'plans'] as const).map((t) => (
              <Button key={t} size="sm" variant={catalogTab === t ? 'primary' : 'outline'} onClick={() => setCatalogTab(t)} className="capitalize flex-1">
                {t}
              </Button>
            ))}
          </div>
          <div className="relative mb-3">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${catalogTab}...`}
              className="w-full h-9 pl-9 pr-3 rounded-input border border-border bg-card text-xs outline-none focus:ring-2 focus:ring-ring"
            />
          </div>
          <div className="flex-1 overflow-y-auto space-y-1.5 pr-1">
            {catalogTab === 'services' &&
              data.services
                .filter((s) => !term || s.name.toLowerCase().includes(term))
                .slice(0, 30)
                .map((s) => (
                  <button
                    key={s.id}
                    onClick={() => addLine('service', s.id, s.name, s.basePricePaise, s.taxPct)}
                    className="w-full p-2.5 rounded-lg border border-border hover:border-primary/50 hover:bg-secondary/50 text-left flex justify-between items-center text-xs"
                  >
                    <div>
                      <div className="font-medium">{s.name}</div>
                      <div className="text-muted-foreground">{s.durationMinutes} min · {s.category}</div>
                    </div>
                    <span className="font-semibold text-primary tabular-nums">{formatCurrency(s.basePricePaise)}</span>
                  </button>
                ))}
            {catalogTab === 'products' &&
              data.products
                .filter((p) => !term || p.name.toLowerCase().includes(term))
                .map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addLine('product', p.id, p.name, p.retailPricePaise, 18)}
                    className="w-full p-2.5 rounded-lg border border-border hover:border-primary/50 hover:bg-secondary/50 text-left flex justify-between items-center text-xs"
                  >
                    <div>
                      <div className="font-medium truncate max-w-[180px]">{p.name}</div>
                      <div className="text-muted-foreground">Stock: {p.availableStock}</div>
                    </div>
                    <span className="font-semibold text-primary tabular-nums">{formatCurrency(p.retailPricePaise)}</span>
                  </button>
                ))}
            {catalogTab === 'plans' &&
              data.plans.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addLine('membership', p.id, p.name, p.pricePaise, 18)}
                  className="w-full p-2.5 rounded-lg border border-border hover:border-bronze hover:bg-bronze-bg/40 text-left flex justify-between items-center text-xs"
                >
                  <div>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-muted-foreground">{p.durationMonths} mo · {p.creditsIncluded} credits</div>
                  </div>
                  <span className="font-semibold text-bronze tabular-nums">{formatCurrency(p.pricePaise)}</span>
                </button>
              ))}
          </div>
        </Card>

        {/* Centre: Cart */}
        <Card className="lg:col-span-5 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-sm font-semibold flex items-center gap-2"><ShoppingCart className="w-4 h-4 text-primary" /> Current Bill ({cart.length})</h3>
            {cart.length > 0 && <button onClick={() => setCart([])} className="text-xs text-error hover:underline">Clear</button>}
          </div>
          <div className="flex-1 space-y-2 min-h-[260px]">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-xs text-muted-foreground py-12">
                Select services, products, or membership plans from the left panel.
              </div>
            ) : (
              cart.map((l) => (
                <div key={l.id} className="p-3 rounded-lg border border-border bg-secondary/20 space-y-2 text-xs">
                  <div className="flex justify-between items-start gap-2">
                    <div className="font-medium">{l.name}</div>
                    <button onClick={() => setCart((p) => p.filter((x) => x.id !== l.id))} className="text-muted-foreground hover:text-error">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => setCart((p) => p.map((x) => (x.id === l.id ? { ...x, qty: Math.max(1, x.qty - 1) } : x)))}
                        className="w-6 h-6 rounded border border-border flex items-center justify-center"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="w-6 text-center tabular-nums font-medium">{l.qty}</span>
                      <button
                        onClick={() => setCart((p) => p.map((x) => (x.id === l.id ? { ...x, qty: x.qty + 1 } : x)))}
                        className="w-6 h-6 rounded border border-border flex items-center justify-center"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                      {l.itemType === 'service' && activeMembership && (
                        <button
                          onClick={() => toggleCredit(l.id)}
                          className={`ml-2 px-2 py-0.5 rounded text-[10.5px] font-medium border ${
                            l.creditRedeemed ? 'bg-primary text-white border-primary' : 'border-border text-muted-foreground hover:bg-secondary'
                          }`}
                        >
                          {l.creditRedeemed ? 'Credit Applied' : 'Use Credit'}
                        </button>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      {l.creditRedeemed ? (
                        <span className="text-success font-semibold">Covered by Credit</span>
                      ) : (
                        <>
                          {l.discountPaise > 0 && <span className="text-success mr-1.5">-{formatCurrency(l.discountPaise)}</span>}
                          <span className="font-semibold">{formatCurrency(l.unitPricePaise * l.qty - l.discountPaise)}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        {/* Right: Member & Checkout */}
        <Card className="lg:col-span-3 p-4 space-y-4">
          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">Customer</label>
            <Select value={customerId || data.customers[0]?.id || ''} onChange={(e) => setCustomerId(e.target.value)}>
              {data.customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.refNumber})</option>)}
            </Select>
          </div>

          {activeMembership ? (
            <div className="p-3 rounded-lg bg-primary/10 border border-primary/20 text-xs space-y-1">
              <div className="font-semibold text-primary flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {activeMembership.planSnapshotName}</div>
              <div>Available Credits: <strong>{activeMembership.availableCredits}</strong></div>
              <div>Member Discount: <strong>{activeMembership.planSnapshotServiceDiscountPct}% svc</strong></div>
            </div>
          ) : (
            <div className="p-3 rounded-lg bg-secondary/60 text-xs text-muted-foreground">No active membership linked.</div>
          )}

          <div className="space-y-1.5 text-xs border-t border-border pt-3">
            <div className="flex justify-between"><span>Subtotal</span><span className="tabular-nums">{formatCurrency(totals.subtotalPaise)}</span></div>
            <div className="flex justify-between text-success"><span>Member Discounts</span><span className="tabular-nums">- {formatCurrency(totals.discountPaise)}</span></div>
            <div className="flex justify-between"><span>Illustrative Tax (18%)</span><span className="tabular-nums">{formatCurrency(totals.taxPaise)}</span></div>
            <div className="flex justify-between font-heading text-base font-semibold pt-2 border-t border-border">
              <span>Payable</span><span className="tabular-nums text-primary">{formatCurrency(totals.grandTotalPaise)}</span>
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-muted-foreground block mb-1.5">Payment Method (Demo)</label>
            <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)}>
              <option>UPI Recorded</option>
              <option>Cash Recorded</option>
              <option>Card Payment Recorded</option>
              <option>Bank Transfer Recorded</option>
            </Select>
          </div>

          <Button className="w-full justify-center" size="lg" onClick={handleCheckout}>
            <Receipt className="w-4 h-4" /> Complete Demo Bill
          </Button>
        </Card>
      </div>
    </div>
  );
}

export function InvoicesPage({ filterType }: { filterType?: 'Membership' | 'Service' }) {
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = invoices
    .filter((i) => !filterType || (filterType === 'Membership' ? i.invoiceType.includes('Membership') : !i.invoiceType.includes('Membership')))
    .map((i) => ({ ...i, customerName: cMap.get(i.customerId) || 'Customer' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Invoice #', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'invoiceType', header: 'Type' },
    { accessorKey: 'invoiceDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'grandTotalPaise', header: 'Total', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'paidAmountPaise', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'outstandingPaise', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums text-warning">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title={filterType === 'Membership' ? 'Membership Invoices' : 'Service & Retail Invoices'} description="Local invoice snapshots — illustrative demonstration taxes only." />
      <DataTable data={rows} columns={columns} title="Invoices" exportFilename="poeage-invoices" />
    </div>
  );
}

export function PaymentsPage({ onlyAdvances }: { onlyAdvances?: boolean }) {
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = payments.filter((p) => !onlyAdvances || p.isAdvance).map((p) => ({ ...p, customerName: cMap.get(p.customerId) || 'Customer' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Receipt #', cell: ({ getValue }) => <span className="ref-code text-xs text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'method', header: 'Method' },
    { accessorKey: 'paymentDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'txRef', header: 'Reference', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title={onlyAdvances ? 'Customer Advances' : 'Customer Payments'} description="Recorded local demonstration receipts (no real bank processing)." />
      <DataTable data={rows} columns={columns} title="Customer Payments" exportFilename="poeage-payments" />
    </div>
  );
}

export function RefundsPage() {
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const cMap = useMemo(() => new Map(customers.map((c) => [c.id, c.name])), [customers]);
  const rows = refunds.map((r) => ({ ...r, customerName: cMap.get(r.customerId) || 'Member' }));
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'originalAmountPaise', header: 'Original', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'usedValuePaise', header: 'Used Value', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'eligibleRefundPaise', header: 'Eligible Refund', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Membership Cancellations & Refunds" description="Eligible unused-balance refund calculations under configurable demo policies." />
      <DataTable data={rows} columns={columns} title="Refund Records" exportFilename="poeage-refunds" />
    </div>
  );
}

export function GiftVouchersPage() {
  const vouchers = useLiveQuery(() => db.giftVouchers.toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'code', header: 'Voucher Code', cell: ({ getValue }) => <span className="ref-code text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'recipientName', header: 'Recipient' },
    { accessorKey: 'originalValuePaise', header: 'Value', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'remainingBalancePaise', header: 'Balance', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Gift Vouchers" description="Track issued, partially redeemed, and remaining prepaid voucher balances." />
      <DataTable data={vouchers} columns={columns} title="Gift Vouchers" exportFilename="poeage-vouchers" />
    </div>
  );
}

export function OffersPage() {
  const offers = useLiveQuery(() => db.offers.toArray(), []) || [];
  return (
    <div className="space-y-4">
      <PageHeader title="Offers & Promotional Discounts" description="Configurable promo codes with explicit discount stacking rules." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {offers.map((o) => (
          <Card key={o.id} className="p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-heading text-sm font-semibold">{o.name}</h3>
                <span className="ref-code text-xs text-bronze font-semibold">{o.couponCode}</span>
              </div>
              <StatusBadge status={o.status} />
            </div>
            <div className="text-xs text-muted-foreground">
              {o.discountType === 'Percentage' ? `${o.discountValue}% off` : `${formatCurrency(o.discountValue)} off`} · Target: {o.targetSegment}
            </div>
            <div className="text-xs text-muted-foreground">Used: {o.usedCount} / {o.usageLimit} · Valid till {formatDate(o.validTo)}</div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function CashClosingPage() {
  const closings = useLiveQuery(() => db.cashClosings.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);
  const rows = closings.map((c) => ({ ...c, branchCity: bMap.get(c.branchId) || '—' }));
  const closeRegister = async (id: string) => {
    await db.cashClosings.update(id, { status: 'Closed', approvedBy: 'Super Administrator' });
    toast.success('Cash closing approved and closed');
  };
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'businessDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'cashCollectionsPaise', header: 'Cash', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'upiCollectionsPaise', header: 'UPI', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'expectedCashPaise', header: 'Expected', cell: ({ getValue }) => <span className="font-medium tabular-nums">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'differencePaise', header: 'Diff', cell: ({ getValue }) => <span className={Number(getValue()) !== 0 ? 'text-error font-semibold' : 'text-success'}>{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Open' ? (
          <Button size="sm" variant="outline" onClick={() => closeRegister(row.original.id)}>Close</Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Daily Cash Closing" description="Branch cash register reconciliation across payment modes." />
      <DataTable data={rows} columns={columns} title="Daily Cash Closing" exportFilename="poeage-cash-closing" />
    </div>
  );
}
