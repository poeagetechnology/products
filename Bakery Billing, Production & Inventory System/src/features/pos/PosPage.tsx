import React, { useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Barcode,
  CreditCard,
  Minus,
  PauseCircle,
  PlayCircle,
  Plus,
  Printer,
  RotateCcw,
  Search,
  ShoppingCart,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import { calculateCartTotals } from '@/domain/calculations/bakeryMath';
import { completePosSale } from '@/domain/workflows/bakeryWorkflows';
import type { PaymentMethod, Product, Sale, UnitCode } from '@/types/models';
import { formatCurrency, formatDateTime, generateId, roundMoney } from '@/utils/format';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandingPieces';

interface CartLine {
  productId: string;
  productName: string;
  sku: string;
  unit: UnitCode;
  quantity: number;
  unitPrice: number;
  unitCost: number;
  taxRate: number;
  discountAmount: number;
  imageUrl: string;
  availableStock: number;
}

export const PosPage: React.FC = () => {
  const selectedBranchId = useAppStore((s) => s.selectedBranchId);
  const activeRole = useAppStore((s) => s.activeRole);
  const roleDef = getRole(activeRole);

  const [categoryId, setCategoryId] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [cart, setCart] = useState<CartLine[]>([]);
  const [billDiscount, setBillDiscount] = useState(0);
  const [customerId, setCustomerId] = useState<string>('');
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash — Demo');
  const [splitEnabled, setSplitEnabled] = useState(false);
  const [cashSplitAmount, setCashSplitAmount] = useState(0);
  const [processing, setProcessing] = useState(false);
  const [completedSale, setCompletedSale] = useState<Sale | null>(null);
  const [receiptWidth, setReceiptWidth] = useState<'58mm' | '80mm'>('80mm');
  const barcodeRef = useRef<HTMLInputElement>(null);

  const posBranchId = selectedBranchId === 'all' ? 'br-erode' : selectedBranchId;

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const categories = useLiveQuery(() => db.categories.orderBy('sortOrder').toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.filter((p) => !p.archived && p.active).toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.filter((c) => !c.archived).toArray(), []) ?? [];
  const heldCarts = useLiveQuery(() => db.heldCarts.toArray(), []) ?? [];
  const batches = useLiveQuery(
    () => db.inventoryBatches.where({ itemType: 'finished', branchId: posBranchId }).toArray(),
    [posBranchId]
  ) ?? [];

  const stockMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const b of batches) {
      if (b.status === 'Recorded Expired' || b.status === 'Quarantined' || b.status === 'Written Off') {
        continue;
      }
      map.set(b.itemId, roundMoney((map.get(b.itemId) ?? 0) + Math.max(0, b.availableQty)));
    }
    return map;
  }, [batches]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryId !== 'all' && p.categoryId !== categoryId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.toLowerCase().includes(q)
      );
    });
  }, [products, categoryId, search]);

  const totals = useMemo(() => calculateCartTotals(cart, billDiscount), [cart, billDiscount]);

  const addToCart = (product: Product) => {
    const avail = stockMap.get(product.id) ?? 0;
    if (avail <= 0) {
      toast.error(`No sellable stock available for ${product.name} in this branch.`);
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((x) => x.productId === product.id);
      if (idx >= 0) {
        if (prev[idx].quantity + 1 > avail) {
          toast.warning(`Maximum available stock (${avail} ${product.unit}) reached.`);
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [
        ...prev,
        {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity: 1,
          unitPrice: product.sellingPrice,
          unitCost: product.standardCost,
          taxRate: product.taxRate,
          discountAmount: 0,
          imageUrl: product.imageUrl,
          availableStock: avail,
        },
      ];
    });
  };

  const handleBarcodeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const found = products.find(
      (p) => p.barcode.toLowerCase() === code || p.sku.toLowerCase() === code
    );
    if (found) {
      addToCart(found);
      toast.success(`Added ${found.name}`);
      setBarcodeInput('');
    } else {
      toast.error(`No product found for barcode/SKU "${barcodeInput}".`);
    }
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((it) => {
          if (it.productId !== productId) return it;
          const next = it.quantity + delta;
          if (next > it.availableStock) {
            toast.warning(`Only ${it.availableStock} ${it.unit} sellable.`);
            return it;
          }
          return { ...it, quantity: next };
        })
        .filter((it) => it.quantity > 0)
    );
  };

  const handleHoldCart = async () => {
    if (cart.length === 0) return;
    const cust = customers.find((c) => c.id === customerId);
    await db.heldCarts.add({
      id: generateId(),
      label: `${cust?.name ?? 'Walk-in'} • ${cart.length} items`,
      branchId: posBranchId,
      customerId: customerId || undefined,
      customerName: cust?.name ?? 'Walk-in Customer',
      items: cart.map(({ availableStock: _a, ...rest }) => rest),
      billDiscount,
      createdAt: new Date().toISOString(),
    });
    setCart([]);
    setBillDiscount(0);
    toast.success('Bill placed on hold.');
  };

  const handleResumeHeld = async (id: string) => {
    const held = await db.heldCarts.get(id);
    if (!held) return;
    setCart(
      held.items.map((it) => ({
        ...it,
        availableStock: stockMap.get(it.productId) ?? it.quantity,
      }))
    );
    setCustomerId(held.customerId ?? '');
    setBillDiscount(held.billDiscount);
    await db.heldCarts.delete(id);
    toast.success('Held bill restored to cart.');
  };

  const handleConfirmSale = async () => {
    if (processing || cart.length === 0) return;
    setProcessing(true);
    try {
      const cust = customers.find((c) => c.id === customerId);
      const splits = splitEnabled
        ? [
            { method: 'Cash — Demo' as PaymentMethod, amount: Math.min(totals.finalTotal, Math.max(0, cashSplitAmount)) },
            {
              method: 'UPI — Simulated' as PaymentMethod,
              amount: Math.max(0, roundMoney(totals.finalTotal - cashSplitAmount)),
            },
          ].filter((s) => s.amount > 0)
        : [{ method: paymentMethod, amount: totals.finalTotal }];

      const sale = await completePosSale({
        branchId: posBranchId,
        customerId: cust?.id,
        customerName: cust?.name ?? 'Walk-in Customer',
        cashierName: roleDef.defaultUser,
        items: cart,
        billDiscount,
        paymentSplits: splits,
      });

      setCompletedSale(sale);
      setPaymentModalOpen(false);
      setCart([]);
      setBillDiscount(0);
      setSplitEnabled(false);
      toast.success(`Sale ${sale.saleNumber} completed!`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Checkout failed.');
    } finally {
      setProcessing(false);
    }
  };

  const activeBranchName = branches.find((b) => b.id === posBranchId)?.name ?? 'Erode Retail Outlet';

  return (
    <div className="space-y-3">
      {/* Compact POS Top Bar */}
      <div className="bakery-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <h1 className="font-heading text-xl font-bold text-app flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary-bakery" /> Point of Sale
          </h1>
          <span className="rounded-full bg-surface-secondary px-2.5 py-0.5 text-xs font-medium text-app-secondary">
            {activeBranchName}
          </span>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <form onSubmit={handleBarcodeSubmit} className="flex items-center gap-1.5">
            <div className="relative">
              <Barcode className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
              <input
                ref={barcodeRef}
                type="text"
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                placeholder="Scan barcode / SKU..."
                className="w-44 rounded-lg border border-app bg-app py-1.5 pl-8 pr-2 text-xs text-app"
              />
            </div>
            <button
              type="submit"
              className="rounded-lg border border-app bg-surface-secondary px-2.5 py-1.5 text-xs font-medium text-app hover:bg-surface cursor-pointer"
            >
              Add
            </button>
          </form>

          {heldCarts.length > 0 && (
            <details className="relative">
              <summary className="list-none inline-flex items-center gap-1.5 rounded-lg border border-[#b7791f]/40 bg-[#b7791f]/12 px-2.5 py-1.5 text-xs font-semibold text-[#8f5d14] dark:text-[#e8bb65] cursor-pointer">
                <PlayCircle className="h-3.5 w-3.5" /> Held ({heldCarts.length})
              </summary>
              <div className="absolute right-0 mt-1 w-64 rounded-xl border border-app bg-surface p-2 shadow-xl z-30 space-y-1">
                {heldCarts.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => handleResumeHeld(h.id)}
                    className="w-full rounded-lg px-2.5 py-2 text-left text-xs hover:bg-surface-secondary cursor-pointer"
                  >
                    <div className="font-semibold text-app">{h.label}</div>
                    <div className="text-app-muted">{formatDateTime(h.createdAt)}</div>
                  </button>
                ))}
              </div>
            </details>
          )}
        </div>
      </div>

      {/* 3-Panel POS Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3.5 items-start">
        {/* Left: Categories */}
        <div className="bakery-card p-2.5 lg:col-span-2 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-visible">
          <button
            type="button"
            onClick={() => setCategoryId('all')}
            className={`shrink-0 rounded-lg px-3 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${
              categoryId === 'all'
                ? 'bg-primary-bakery text-white'
                : 'text-app-secondary hover:bg-surface-secondary hover:text-app'
            }`}
          >
            All Products ({products.length})
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategoryId(cat.id)}
              className={`shrink-0 rounded-lg px-3 py-2 text-left text-xs font-medium cursor-pointer transition-colors ${
                categoryId === cat.id
                  ? 'bg-primary-bakery text-white'
                  : 'text-app-secondary hover:bg-surface-secondary hover:text-app'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        {/* Center: Product Grid */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-app-muted" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search bakery products by name, SKU, or barcode..."
              className="w-full rounded-xl border border-app bg-surface py-2.5 pl-9 pr-3 text-sm text-app"
            />
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[68vh] overflow-y-auto pr-1">
            {filteredProducts.map((p) => {
              const avail = stockMap.get(p.id) ?? 0;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => addToCart(p)}
                  className="bakery-card group overflow-hidden text-left transition-all hover:border-[var(--color-primary)] hover:shadow-md cursor-pointer"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-surface-secondary">
                    <img
                      src={p.imageUrl}
                      alt={p.name}
                      className="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                    <span
                      className={`absolute right-1.5 top-1.5 rounded-full px-2 py-0.5 text-[10px] font-bold tabular-nums shadow-xs ${
                        avail <= 0
                          ? 'bg-[#c24148] text-white'
                          : avail <= p.reorderLevel
                            ? 'bg-[#b7791f] text-white'
                            : 'bg-[#35271f]/85 text-[#f8f5ef]'
                      }`}
                    >
                      {avail} {p.unit}
                    </span>
                  </div>
                  <div className="p-2.5">
                    <div className="line-clamp-1 text-xs font-semibold text-app">{p.name}</div>
                    <div className="mt-1 flex items-center justify-between">
                      <span className="font-heading text-sm font-bold tabular-nums text-primary-bakery">
                        {formatCurrency(p.sellingPrice)}
                      </span>
                      <span className="text-[10px] text-app-muted">{p.unit}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Billing Cart */}
        <div className="bakery-card lg:col-span-4 flex flex-col max-h-[76vh]">
          <div className="border-b border-app p-3.5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-heading text-base font-bold text-app">
                Current Bill ({cart.reduce((a, b) => a + b.quantity, 0)})
              </span>
              {cart.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCart([])}
                  className="text-xs text-[#c24148] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" /> Clear
                </button>
              )}
            </div>
            <select
              value={customerId}
              onChange={(e) => setCustomerId(e.target.value)}
              aria-label="Select customer"
              className="w-full rounded-lg border border-app bg-app px-2.5 py-2 text-xs text-app"
            >
              <option value="">Walk-in Customer</option>
              {customers.slice(0, 60).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </select>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-2">
            {cart.length === 0 ? (
              <div className="py-12 text-center text-xs text-app-muted">
                Tap products or scan a barcode to start billing.
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center gap-2 rounded-lg border border-app bg-app p-2"
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-xs font-semibold text-app">{item.productName}</div>
                    <div className="text-[11px] text-app-secondary tabular-nums">
                      {formatCurrency(item.unitPrice)} × {item.quantity} ({item.taxRate}% tax)
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, -1)}
                      className="rounded border border-app bg-surface p-1 text-app hover:bg-surface-secondary cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold tabular-nums">
                      {item.quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => updateQty(item.productId, 1)}
                      className="rounded border border-app bg-surface p-1 text-app hover:bg-surface-secondary cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                  <div className="w-16 text-right text-xs font-bold tabular-nums text-app">
                    {formatCurrency(item.unitPrice * item.quantity)}
                  </div>
                  <button
                    type="button"
                    onClick={() => setCart((p) => p.filter((x) => x.productId !== item.productId))}
                    className="p-1 text-app-muted hover:text-[#c24148] cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Totals */}
          <div className="border-t border-app bg-surface-secondary/50 p-3.5 space-y-2">
            <div className="flex justify-between text-xs text-app-secondary">
              <span>Subtotal</span>
              <span className="tabular-nums font-medium">{formatCurrency(totals.subtotal)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-app-secondary">
              <span>Bill Discount (₹)</span>
              <input
                type="number"
                min={0}
                max={totals.subtotal}
                value={billDiscount}
                onChange={(e) => setBillDiscount(Math.max(0, Number(e.target.value) || 0))}
                className="w-20 rounded border border-app bg-surface px-2 py-0.5 text-right text-xs tabular-nums text-app"
              />
            </div>
            <div className="flex justify-between text-xs text-app-secondary">
              <span>Configured Tax</span>
              <span className="tabular-nums font-medium">{formatCurrency(totals.taxAmount)}</span>
            </div>
            <div className="flex justify-between text-xs text-app-secondary">
              <span>Rounding</span>
              <span className="tabular-nums">{formatCurrency(totals.roundingAdjustment)}</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-app pt-2">
              <span className="font-heading text-sm font-bold text-app">Payable Total</span>
              <span className="font-heading text-[30px] font-bold leading-none tabular-nums text-primary-bakery">
                {formatCurrency(totals.finalTotal)}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={handleHoldCart}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-app bg-surface py-2.5 text-xs font-semibold text-app hover:bg-surface-secondary disabled:opacity-40 cursor-pointer"
              >
                <PauseCircle className="h-4 w-4" /> Hold Bill
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() => {
                  setCashSplitAmount(Math.round(totals.finalTotal / 2));
                  setPaymentModalOpen(true);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-primary-bakery py-2.5 text-sm font-bold text-white disabled:opacity-40 cursor-pointer"
              >
                <CreditCard className="h-4 w-4" /> Pay &amp; Bill
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Dialog */}
      {paymentModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="bakery-card w-full max-w-md p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-app">Confirm Demo Payment</h2>
              <button type="button" onClick={() => setPaymentModalOpen(false)} className="cursor-pointer">
                <X className="h-5 w-5 text-app-muted" />
              </button>
            </div>
            <div className="rounded-xl bg-surface-secondary p-4 text-center">
              <div className="text-xs text-app-secondary">Total Payable Amount</div>
              <div className="font-heading text-3xl font-bold tabular-nums text-primary-bakery mt-1">
                {formatCurrency(totals.finalTotal)}
              </div>
              <div className="text-[11px] text-app-muted mt-1">
                Simulated checkout — no real payment is processed.
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  'Cash — Demo',
                  'UPI — Simulated',
                  'Card — Simulated',
                  'Bank Transfer — Simulated',
                  'Customer Credit',
                ] as PaymentMethod[]
              ).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => {
                    setPaymentMethod(m);
                    setSplitEnabled(false);
                  }}
                  className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                    !splitEnabled && paymentMethod === m
                      ? 'border-[var(--color-primary)] bg-primary-bakery text-white'
                      : 'border-app bg-app text-app hover:bg-surface-secondary'
                  }`}
                >
                  {m}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setSplitEnabled(!splitEnabled)}
                className={`rounded-lg border px-2.5 py-2 text-xs font-medium cursor-pointer ${
                  splitEnabled
                    ? 'border-[var(--color-primary)] bg-primary-bakery text-white'
                    : 'border-app bg-app text-app hover:bg-surface-secondary'
                }`}
              >
                Split (Cash + UPI)
              </button>
            </div>

            {splitEnabled && (
              <div className="grid grid-cols-2 gap-3 rounded-lg border border-app p-3 bg-app">
                <div>
                  <label className="text-[11px] font-medium text-app-secondary">Cash — Demo (₹)</label>
                  <input
                    type="number"
                    min={0}
                    max={totals.finalTotal}
                    value={cashSplitAmount}
                    onChange={(e) => setCashSplitAmount(Number(e.target.value) || 0)}
                    className="mt-1 w-full rounded border border-app bg-surface px-2 py-1.5 text-sm tabular-nums text-app"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-medium text-app-secondary">UPI — Simulated (₹)</label>
                  <input
                    type="number"
                    readOnly
                    value={Math.max(0, roundMoney(totals.finalTotal - cashSplitAmount))}
                    className="mt-1 w-full rounded border border-app bg-surface-secondary px-2 py-1.5 text-sm tabular-nums text-app"
                  />
                </div>
              </div>
            )}

            <button
              type="button"
              disabled={processing}
              onClick={handleConfirmSale}
              className="w-full rounded-lg bg-primary-bakery py-3 text-sm font-bold text-white cursor-pointer disabled:opacity-60"
            >
              {processing ? 'Processing...' : 'Complete Sale & Generate Receipt'}
            </button>
          </div>
        </div>
      )}

      {/* Printable Receipt Preview Modal */}
      {completedSale && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="bakery-card w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 space-y-4">
            <div className="no-print flex items-center justify-between border-b border-app pb-3">
              <div className="flex items-center gap-2">
                <h2 className="font-heading text-lg font-bold text-app">Receipt Preview</h2>
                <select
                  value={receiptWidth}
                  onChange={(e) => setReceiptWidth(e.target.value as '58mm' | '80mm')}
                  className="rounded border border-app bg-app px-2 py-0.5 text-xs text-app"
                >
                  <option value="80mm">80 mm Thermal</option>
                  <option value="58mm">58 mm Thermal</option>
                </select>
              </div>
              <button type="button" onClick={() => setCompletedSale(null)} className="cursor-pointer">
                <X className="h-5 w-5 text-app-muted" />
              </button>
            </div>

            <div
              className={`mx-auto rounded-lg border border-dashed border-[#897D71] bg-white p-4 text-[#302720] ${
                receiptWidth === '58mm' ? 'max-w-[260px]' : 'max-w-[340px]'
              }`}
            >
              <PrintableDocumentHeader
                title="DEMO RECEIPT"
                reference={completedSale.saleNumber}
                date={formatDateTime(completedSale.date)}
                branchName={activeBranchName}
              />
              <div className="text-xs space-y-0.5 mb-3">
                <div>Invoice: <strong>{completedSale.invoiceNumber}</strong></div>
                <div>Customer: {completedSale.customerName}</div>
                <div>Payment: {completedSale.paymentMethod}</div>
              </div>
              <table className="w-full text-xs border-y border-dashed border-[#bbb] py-2">
                <thead>
                  <tr className="text-left">
                    <th className="py-1">Item</th>
                    <th className="py-1 text-right">Qty</th>
                    <th className="py-1 text-right">Amt</th>
                  </tr>
                </thead>
                <tbody>
                  {completedSale.items.map((it) => (
                    <tr key={it.productId}>
                      <td className="py-1">{it.productName}</td>
                      <td className="py-1 text-right tabular-nums">{it.quantity}</td>
                      <td className="py-1 text-right tabular-nums">{formatCurrency(it.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="mt-2 space-y-1 text-xs">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatCurrency(completedSale.subtotal)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Discount</span>
                  <span className="tabular-nums">-{formatCurrency(completedSale.discountAmount)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Tax</span>
                  <span className="tabular-nums">{formatCurrency(completedSale.taxAmount)}</span>
                </div>
                <div className="flex justify-between text-sm font-bold border-t border-dashed border-[#bbb] pt-1.5">
                  <span>TOTAL</span>
                  <span className="tabular-nums">{formatCurrency(completedSale.totalAmount)}</span>
                </div>
              </div>
              <div className="mt-3 text-center text-[10px] text-[#74675C]">
                DEMONSTRATION RECEIPT — NOT A LEGAL TAX INVOICE
              </div>
              <div className="mt-1 flex justify-center">
                <PoweredByPoeage />
              </div>
            </div>

            <div className="no-print flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 rounded-lg border border-app px-3.5 py-2 text-xs font-semibold text-app hover:bg-surface-secondary cursor-pointer"
              >
                <Printer className="h-4 w-4" /> Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setCompletedSale(null)}
                className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Start New Sale
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
