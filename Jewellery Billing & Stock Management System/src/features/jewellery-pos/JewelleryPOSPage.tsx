import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Search,
  Barcode,
  Trash2,
  UserCheck,
  CheckCircle2,
  Plus,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import { db } from '@/database/db';
import { completeSaleTransaction } from '@/database/transactions';
import { useUIStore } from '@/stores/uiStore';
import { calculateLineSnapshot, calculateInvoiceTotals, rupeesToPaise } from '@/domain/pricing';
import { formatINR, formatGrams } from '@/utils/format';
import { createId } from '@/utils/id';
import type {
  JewelleryItem,
  PaymentMethodType,
  SalesInvoice,
} from '@/types';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  Button,
  Input,
  Select,
  Badge,
} from '@/components/ui/primitives';
import { PrintableInvoiceModal } from '@/components/printing/PrintableInvoiceModal';
import { toast } from 'sonner';

interface CartItem {
  item: JewelleryItem;
  appliedRatePaise: number;
  discountPercent: number;
}

export const JewelleryPOSPage: React.FC = () => {
  const { selectedBranchId, activeUserName, activeRoleId } = useUIStore();
  const [search, setSearch] = useState('');
  const [barcodeInput, setBarcodeInput] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [customerId, setCustomerId] = useState('cust-001');
  const [invoiceDiscountPct, setInvoiceDiscountPct] = useState(0);
  const [payMethod, setPayMethod] = useState<PaymentMethodType>('UPI');
  const [payAmountRupees, setPayAmountRupees] = useState('');
  const [secondPayMethod, setSecondPayMethod] = useState<PaymentMethodType>('CASH');
  const [secondPayRupees, setSecondPayRupees] = useState('');
  const [selectedExchangeId, setSelectedExchangeId] = useState('');
  const [selectedAdvanceId, setSelectedAdvanceId] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedInvoice, setCompletedInvoice] = useState<SalesInvoice | null>(null);

  const items = useLiveQuery(() => db.jewelleryItems.toArray(), [], []);
  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);
  const activeRates = useLiveQuery(() => db.metalRates.filter((r) => r.isActive).toArray(), [], []);
  const exchanges = useLiveQuery(() => db.goldExchanges.toArray(), [], []);
  const advances = useLiveQuery(() => db.customerAdvances.toArray(), [], []);
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);

  const rateByPurity = useMemo(() => {
    const m = new Map<string, number>();
    activeRates.forEach((r) => m.set(r.purityId, r.ratePerGramPaise));
    return m;
  }, [activeRates]);

  const catNameById = useMemo(() => {
    const m = new Map<string, string>();
    categories.forEach((c) => m.set(c.id, c.name));
    return m;
  }, [categories]);

  const availableItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((it) => {
      const branchOk = selectedBranchId === 'ALL' || it.branchId === selectedBranchId;
      const statusOk =
        it.status === 'AVAILABLE' ||
        (it.status === 'RESERVED' && it.reservedByCustomerId === customerId);
      const catOk = categoryFilter === 'ALL' || it.categoryId === categoryFilter;
      const inCart = cart.some((c) => c.item.id === it.id);
      const qOk =
        !q ||
        it.name.toLowerCase().includes(q) ||
        it.sku.toLowerCase().includes(q) ||
        it.barcode.toLowerCase().includes(q);
      return branchOk && statusOk && catOk && !inCart && qOk;
    });
  }, [items, selectedBranchId, customerId, categoryFilter, cart, search]);

  const selectedCustomer = customers.find((c) => c.id === customerId);
  const custExchanges = exchanges.filter(
    (e) => e.customerId === customerId && e.availableCreditPaise > 0
  );
  const custAdvances = advances.filter(
    (a) => a.customerId === customerId && a.availableBalancePaise > 0
  );

  const activeExchange = custExchanges.find((e) => e.id === selectedExchangeId);
  const activeAdvance = custAdvances.find((a) => a.id === selectedAdvanceId);

  const addItemToCart = (item: JewelleryItem) => {
    if (cart.some((c) => c.item.id === item.id)) {
      toast.warning(`${item.sku} is already in the cart.`);
      return;
    }
    const rate = item.metalRateOverridePaise ?? rateByPurity.get(item.purityId) ?? 756000;
    setCart((prev) => [...prev, { item, appliedRatePaise: rate, discountPercent: 0 }]);
    toast.success(`Added ${item.sku} to bill.`);
  };

  const handleBarcodeEnter = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    const code = barcodeInput.trim().toLowerCase();
    if (!code) return;
    const found = items.find(
      (i) => i.barcode.toLowerCase() === code || i.sku.toLowerCase() === code
    );
    if (!found) {
      toast.error(`No item found for barcode/SKU "${barcodeInput}".`);
      return;
    }
    if (found.status !== 'AVAILABLE' && found.reservedByCustomerId !== customerId) {
      toast.error(`Item ${found.sku} is currently ${found.status}.`);
      return;
    }
    addItemToCart(found);
    setBarcodeInput('');
  };

  // Live deterministic pricing calculation
  const pricingResult = useMemo(() => {
    const snapshots = cart.map((c) =>
      calculateLineSnapshot({
        id: c.item.id,
        itemId: c.item.id,
        sku: c.item.sku,
        barcode: c.item.barcode,
        name: c.item.name,
        categoryName: catNameById.get(c.item.categoryId) ?? 'Jewellery',
        metal: c.item.metal,
        purityLabel: c.item.purityLabel,
        fineness: c.item.fineness,
        pricingMethod: c.item.pricingMethod,
        grossWeightMg: c.item.grossWeightMg,
        stoneWeightMg: c.item.stoneWeightMg,
        otherWeightMg: c.item.otherWeightMg,
        netWeightMg: c.item.netWeightMg,
        appliedMetalRatePaise: c.appliedRatePaise,
        wastageMethod: c.item.wastageMethod,
        wastageValue: c.item.wastageValue,
        makingChargeMethod: c.item.makingChargeMethod,
        makingChargeValue: c.item.makingChargeValue,
        stoneAmountPaise: c.item.stones.reduce((s, st) => s + st.sellingValuePaise, 0),
        fixedSellingPricePaise: c.item.fixedSellingPricePaise,
        lineDiscountType: 'PERCENT',
        lineDiscountValue: Math.round(c.discountPercent * 100),
        taxRatePercent: settings?.taxRatePercent ?? 3,
        acquisitionCostSnapshotPaise: c.item.acquisitionCostPaise,
      })
    );
    return calculateInvoiceTotals(
      snapshots,
      'PERCENT',
      Math.round(invoiceDiscountPct * 100),
      settings?.roundingPolicy ?? 'NEAREST_RUPEE'
    );
  }, [cart, catNameById, invoiceDiscountPct, settings]);

  const exchangeCreditApplied = Math.min(
    activeExchange?.availableCreditPaise ?? 0,
    pricingResult.totals.invoiceTotalPaise
  );
  const advanceCreditApplied = Math.min(
    activeAdvance?.availableBalancePaise ?? 0,
    Math.max(0, pricingResult.totals.invoiceTotalPaise - exchangeCreditApplied)
  );
  const netPayableAfterCredits = Math.max(
    0,
    pricingResult.totals.invoiceTotalPaise - exchangeCreditApplied - advanceCreditApplied
  );

  const pay1Paise =
    payAmountRupees === '' ? netPayableAfterCredits : rupeesToPaise(Number(payAmountRupees) || 0);
  const pay2Paise = rupeesToPaise(Number(secondPayRupees) || 0);
  const totalPayingNow = pay1Paise + pay2Paise;
  const balanceDue = Math.max(0, netPayableAfterCredits - totalPayingNow);

  const handleCompleteSale = async () => {
    if (cart.length === 0) {
      toast.error('Add at least one jewellery item to the bill.');
      return;
    }
    const effectiveBranch =
      selectedBranchId === 'ALL' ? cart[0].item.branchId : selectedBranchId;
    const approvalThreshold = settings?.discountApprovalThresholdPercent ?? 5;
    if (invoiceDiscountPct > approvalThreshold) {
      toast.warning(
        `Invoice discount (${invoiceDiscountPct}%) exceeds the ${approvalThreshold}% threshold. Demonstrating manager approval override check.`
      );
    }

    setSubmitting(true);
    try {
      const paymentsList = [];
      if (pay1Paise > 0) paymentsList.push({ method: payMethod, amountPaise: pay1Paise });
      if (pay2Paise > 0) paymentsList.push({ method: secondPayMethod, amountPaise: pay2Paise });

      const invoice = await completeSaleTransaction({
        invoice: {
          billingDate: new Date().toISOString(),
          dueDate: new Date(Date.now() + (settings?.defaultPaymentTermsDays ?? 15) * 86400000).toISOString(),
          customerId: selectedCustomer?.id ?? 'walk-in',
          customerName: selectedCustomer?.name ?? 'Walk-in Customer',
          customerPhone: selectedCustomer?.phone,
          branchId: effectiveBranch,
          salespersonName: activeUserName,
          lines: pricingResult.lines,
          ...pricingResult.totals,
          invoiceDiscountType: 'PERCENT',
          invoiceDiscountValue: Math.round(invoiceDiscountPct * 100),
          taxLabel: settings?.taxLabel ?? 'Demo Tax (GST-style)',
          taxRatePercent: settings?.taxRatePercent ?? 3,
          paymentReceivedPaise: 0,
          exchangeCreditAppliedPaise: 0,
          advanceCreditAppliedPaise: 0,
          returnCreditPaise: 0,
          outstandingPaise: 0,
          paymentStatus: 'UNPAID',
          invoiceStatus: 'FINALISED',
        },
        payments: paymentsList,
        exchangeAllocations:
          activeExchange && exchangeCreditApplied > 0
            ? [{ exchangeId: activeExchange.id, amountPaise: exchangeCreditApplied }]
            : [],
        advanceAllocations:
          activeAdvance && advanceCreditApplied > 0
            ? [{ advanceId: activeAdvance.id, amountPaise: advanceCreditApplied }]
            : [],
        performedBy: activeUserName,
        roleId: activeRoleId,
      });

      setCompletedInvoice(invoice);
      setCart([]);
      setInvoiceDiscountPct(0);
      setPayAmountRupees('');
      setSecondPayRupees('');
      setSelectedExchangeId('');
      setSelectedAdvanceId('');
      toast.success(`Sale finalised: ${invoice.invoiceNumber}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to complete sale.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Jewellery POS & Billing"
        subtitle="Barcode-driven weight-based billing with integer paise & milligram precision."
        badge={<Badge tone="gold">Demo Billing Workspace</Badge>}
      />

      {/* 3-Panel Desktop Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* LEFT PANEL: Barcode + Catalogue Picker */}
        <Card className="xl:col-span-4 flex flex-col max-h-[calc(100vh-200px)]">
          <div className="p-3.5 border-b border-border space-y-2.5">
            <div className="relative">
              <Barcode className="h-4 w-4 absolute left-2.5 top-1/2 -translate-y-1/2 text-primary" />
              <Input
                value={barcodeInput}
                onChange={(e) => setBarcodeInput(e.target.value)}
                onKeyDown={handleBarcodeEnter}
                placeholder="Scan barcode or type SKU + Enter…"
                className="pl-9 h-9 text-xs font-mono"
              />
            </div>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="h-3.5 w-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search jewellery…"
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="h-8 w-36 text-xs"
              >
                <option value="ALL">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </Select>
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-border/70 flex-1">
            {availableItems.slice(0, 40).map((it) => (
              <button
                key={it.id}
                onClick={() => addItemToCart(it)}
                className="w-full text-left px-3.5 py-2.5 hover:bg-champagne/70 transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[13px] font-medium text-foreground truncate">{it.name}</div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5 tabular-nums">
                    <span className="font-mono">{it.sku}</span>
                    <span>•</span>
                    <span>{it.purityLabel}</span>
                    <span>•</span>
                    <span className="font-semibold text-foreground/80">{formatGrams(it.netWeightMg)}</span>
                  </div>
                </div>
                <Plus className="h-4 w-4 text-primary shrink-0" />
              </button>
            ))}
            {availableItems.length === 0 && (
              <div className="p-6 text-center text-xs text-muted-foreground">
                No available jewellery items match your filter.
              </div>
            )}
          </div>
        </Card>

        {/* CENTRE PANEL: Selected Jewellery Line Items */}
        <Card className="xl:col-span-5">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-primary" />
              Selected Line Items ({cart.length})
            </CardTitle>
            {cart.length > 0 && (
              <Button variant="ghost" size="sm" onClick={() => setCart([])}>
                Clear Cart
              </Button>
            )}
          </CardHeader>
          <CardContent className="p-0">
            {cart.length === 0 ? (
              <div className="py-16 px-6 text-center text-xs text-muted-foreground">
                Scan a barcode or select an available jewellery item from the left panel to begin billing.
              </div>
            ) : (
              <div className="divide-y divide-border/80">
                {pricingResult.lines.map((line, idx) => (
                  <div key={line.id} className="p-4 space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-semibold text-[13px] text-foreground">{line.name}</div>
                        <div className="text-[11px] text-muted-foreground tabular-nums">
                          {line.sku} • {line.purityLabel} • Gross {formatGrams(line.grossWeightMg)} • Net{' '}
                          <strong className="text-foreground">{formatGrams(line.netWeightMg)}</strong>
                        </div>
                      </div>
                      <button
                        onClick={() => setCart((p) => p.filter((_, i) => i !== idx))}
                        className="text-muted-foreground hover:text-[var(--poeage-danger)] p-1"
                        title="Remove line"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] bg-champagne/60 rounded-lg p-2.5 tabular-nums">
                      <div>
                        <span className="text-muted-foreground block">Metal ({formatINR(line.appliedMetalRatePaise, false)}/g)</span>
                        <span className="font-semibold">{formatINR(line.metalAmountPaise)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Wastage</span>
                        <span className="font-semibold">{formatINR(line.wastageAmountPaise)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Making</span>
                        <span className="font-semibold">{formatINR(line.makingChargeAmountPaise)}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block">Stone / Line Total</span>
                        <span className="font-bold text-primary">{formatINR(line.lineTotalPaise)}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* RIGHT PANEL: Customer, Summary & Settlement */}
        <Card className="xl:col-span-3">
          <CardHeader className="py-3">
            <CardTitle className="text-sm flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-gold" />
              Billing Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3.5 text-xs">
            {/* Customer selector */}
            <div>
              <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                Customer
              </label>
              <Select
                value={customerId}
                onChange={(e) => {
                  setCustomerId(e.target.value);
                  setSelectedExchangeId('');
                  setSelectedAdvanceId('');
                }}
              >
                <option value="walk-in">Walk-in Customer</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.city})
                  </option>
                ))}
              </Select>
            </div>

            {/* Exchange & Advance Credits */}
            {custExchanges.length > 0 && (
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1 mb-1">
                  <RefreshCw className="h-3 w-3 text-gold" /> Apply Old Gold Credit
                </label>
                <Select
                  value={selectedExchangeId}
                  onChange={(e) => setSelectedExchangeId(e.target.value)}
                >
                  <option value="">None</option>
                  {custExchanges.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.exchangeNumber} — {formatINR(ex.availableCreditPaise)}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {custAdvances.length > 0 && (
              <div>
                <label className="text-[11px] font-semibold text-muted-foreground block mb-1">
                  Apply Customer Advance
                </label>
                <Select
                  value={selectedAdvanceId}
                  onChange={(e) => setSelectedAdvanceId(e.target.value)}
                >
                  <option value="">None</option>
                  {custAdvances.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.advanceNumber} — {formatINR(a.availableBalancePaise)}
                    </option>
                  ))}
                </Select>
              </div>
            )}

            {/* Totals breakdown */}
            <div className="space-y-1.5 border-t border-border pt-3 tabular-nums">
              <div className="flex justify-between"><span className="text-muted-foreground">Metal Value</span><span>{formatINR(pricingResult.totals.metalValuePaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Wastage</span><span>{formatINR(pricingResult.totals.wastageValuePaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Making Charges</span><span>{formatINR(pricingResult.totals.makingChargeValuePaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Stone Charges</span><span>{formatINR(pricingResult.totals.stoneValuePaise)}</span></div>

              <div className="flex items-center justify-between gap-2 pt-1">
                <span className="text-muted-foreground">Discount (%)</span>
                <Input
                  type="number"
                  min={0}
                  max={25}
                  step={0.5}
                  value={invoiceDiscountPct}
                  onChange={(e) => setInvoiceDiscountPct(Number(e.target.value) || 0)}
                  className="h-7 w-20 text-right text-xs"
                />
              </div>

              <div className="flex justify-between border-t border-border/70 pt-1.5">
                <span className="text-muted-foreground">Taxable Amount</span>
                <span>{formatINR(pricingResult.totals.taxableAmountPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  {settings?.taxLabel ?? 'Demo Tax'} ({settings?.taxRatePercent ?? 3}%)
                </span>
                <span>{formatINR(pricingResult.totals.taxAmountPaise)}</span>
              </div>
              <div className="flex justify-between text-[15px] font-bold font-heading text-primary border-t border-border pt-2">
                <span>Invoice Total</span>
                <span>{formatINR(pricingResult.totals.invoiceTotalPaise)}</span>
              </div>

              {exchangeCreditApplied > 0 && (
                <div className="flex justify-between text-[var(--poeage-success)]">
                  <span>Old Gold Credit</span>
                  <span>-{formatINR(exchangeCreditApplied)}</span>
                </div>
              )}
              {advanceCreditApplied > 0 && (
                <div className="flex justify-between text-[var(--poeage-success)]">
                  <span>Advance Applied</span>
                  <span>-{formatINR(advanceCreditApplied)}</span>
                </div>
              )}
              <div className="flex justify-between font-bold text-foreground pt-1 border-t border-dashed border-border">
                <span>Net Payable</span>
                <span>{formatINR(netPayableAfterCredits)}</span>
              </div>
            </div>

            {/* Split Payments */}
            <div className="space-y-2 border-t border-border pt-3">
              <div className="text-[11px] font-semibold text-muted-foreground">Payment Breakdown (Demo)</div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={payMethod} onChange={(e) => setPayMethod(e.target.value as PaymentMethodType)} className="h-8 text-xs">
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                  <option value="BANK_TRANSFER">Bank Transfer</option>
                </Select>
                <Input
                  type="number"
                  placeholder={(netPayableAfterCredits / 100).toFixed(0)}
                  value={payAmountRupees}
                  onChange={(e) => setPayAmountRupees(e.target.value)}
                  className="h-8 text-xs text-right tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <Select value={secondPayMethod} onChange={(e) => setSecondPayMethod(e.target.value as PaymentMethodType)} className="h-8 text-xs">
                  <option value="CASH">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="CREDIT_CARD">Credit Card</option>
                  <option value="DEBIT_CARD">Debit Card</option>
                </Select>
                <Input
                  type="number"
                  placeholder="Split ₹ (opt.)"
                  value={secondPayRupees}
                  onChange={(e) => setSecondPayRupees(e.target.value)}
                  className="h-8 text-xs text-right tabular-nums"
                />
              </div>
              {balanceDue > 0 && (
                <div className="text-[11px] text-[var(--poeage-warning)] font-medium text-right tabular-nums">
                  Remaining Receivable: {formatINR(balanceDue)}
                </div>
              )}
            </div>

            <Button
              className="w-full h-10 font-semibold"
              onClick={handleCompleteSale}
              loading={submitting}
              disabled={cart.length === 0}
            >
              <CheckCircle2 className="h-4 w-4" /> Complete Sale
            </Button>
            <p className="text-[10px] text-muted-foreground text-center leading-tight">
              Atomic local IndexedDB transaction. Preserves exact metal rate snapshot on finalised invoice.
            </p>
          </CardContent>
        </Card>
      </div>

      <PrintableInvoiceModal
        invoice={completedInvoice}
        settings={settings}
        branch={branches.find((b) => b.id === completedInvoice?.branchId)}
        onClose={() => setCompletedInvoice(null)}
      />
    </div>
  );
};
