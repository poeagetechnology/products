import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import {
  ChefHat,
  CreditCard,
  Minus,
  Pause,
  Percent,
  Plus,
  Printer,
  Search,
  Send,
  ShoppingCart,
  Trash2,
  User,
  Utensils,
} from "lucide-react";
import { db, broadcastDataChange } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { calculateCashChange, calculateOrderTotals } from "@/services/pricing.service";
import { generateKOTsForOrder } from "@/services/kitchen.service";
import { generateBillPDF } from "@/services/backup.service";
import { logActivity } from "@/services/audit.service";
import { formatINR, todayISO, uid } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input, Label, Select } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import type {
  Bill,
  MenuItem,
  Order,
  OrderLine,
  OrderType,
  PaymentMethod,
  SelectedModifierSnapshot,
} from "@/types";

export function POSPage() {
  const [searchParams] = useSearchParams();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeUserName = useAppStore((s) => s.activeUserName);
  const activeRoleId = useAppStore((s) => s.activeRoleId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;

  const [orderType, setOrderType] = React.useState<OrderType>((searchParams.get("type") as OrderType) || "dine_in");
  const [selectedTableId, setSelectedTableId] = React.useState<string>(searchParams.get("tableId") || "");
  const [selectedCustomerId, setSelectedCustomerId] = React.useState<string>("");
  const [selectedCategoryId, setSelectedCategoryId] = React.useState<string>("all");
  const [dietFilter, setDietFilter] = React.useState<string>("all");
  const [search, setSearch] = React.useState("");
  const [activeOrderId, setActiveOrderId] = React.useState<string | null>(searchParams.get("orderId") || null);
  const [cartLines, setCartLines] = React.useState<OrderLine[]>([]);
  const [guestCount, setGuestCount] = React.useState(2);
  const [discountType, setDiscountType] = React.useState<"percent" | "fixed">("percent");
  const [discountValue, setDiscountValue] = React.useState<number>(0);
  const [couponCode, setCouponCode] = React.useState("");
  const [orderNotes, setOrderNotes] = React.useState("");
  const [deliveryAddress, setDeliveryAddress] = React.useState("");

  // Dialogs
  const [modItem, setModItem] = React.useState<MenuItem | null>(null);
  const [selVarId, setSelVarId] = React.useState<string>("");
  const [selModOpts, setSelModOpts] = React.useState<SelectedModifierSnapshot[]>([]);
  const [lineNote, setLineNote] = React.useState("");

  const [payOpen, setPayOpen] = React.useState(false);
  const [payMethod, setPayMethod] = React.useState<PaymentMethod>("cash");
  const [cashTendered, setCashTendered] = React.useState<string>("");
  const [payRef, setPayRef] = React.useState("");
  const [lastBill, setLastBill] = React.useState<Bill | null>(null);

  const [discountOpen, setDiscountOpen] = React.useState(false);

  const dbData = useLiveQuery(async () => {
    const [categories, items, modGroups, tables, stations, customers, taxGroups, offers, settings] =
      await Promise.all([
        db.menuCategories.orderBy("displayOrder").toArray(),
        db.menuItems.toArray(),
        db.modifierGroups.toArray(),
        db.restaurantTables.where("branchId").equals(branchId).toArray(),
        db.kitchenStations.where("branchId").equals(branchId).toArray(),
        db.customers.toArray(),
        db.taxGroups.toArray(),
        db.offers.toArray(),
        db.settings.get("global"),
      ]);
    return { categories, items, modGroups, tables, stations, customers, taxGroups, offers, settings };
  }, [branchId]);

  // Load existing order if passed via query param
  React.useEffect(() => {
    const oid = searchParams.get("orderId");
    if (!oid) return;
    db.orders.get(oid).then((o) => {
      if (o) {
        setActiveOrderId(o.id);
        setOrderType(o.orderType);
        setSelectedTableId(o.tableId ?? "");
        setSelectedCustomerId(o.customerId ?? "");
        setCartLines(o.lines);
        setGuestCount(o.guestCount);
        setOrderNotes(o.notes ?? "");
        setDiscountType(o.orderDiscountType ?? "percent");
        setDiscountValue(o.orderDiscountValue ?? 0);
      }
    });
  }, [searchParams]);

  const totals = React.useMemo(() => {
    return calculateOrderTotals({
      lines: cartLines,
      orderDiscountType: discountValue > 0 ? discountType : undefined,
      orderDiscountValue: discountValue,
      packagingCharge: orderType === "takeaway" ? dbData?.settings?.packagingChargeDefault ?? 20 : 0,
      deliveryCharge: orderType === "delivery" ? 40 : 0,
      serviceChargePercent: dbData?.settings?.serviceChargePercent ?? 0,
      roundingMode: dbData?.settings?.roundingMode ?? "nearest_rupee",
      taxGroups: dbData?.taxGroups,
    });
  }, [cartLines, discountType, discountValue, orderType, dbData?.settings, dbData?.taxGroups]);

  const filteredItems = React.useMemo(() => {
    if (!dbData) return [];
    const q = search.trim().toLowerCase();
    return dbData.items.filter((m) => {
      if (m.status !== "active") return false;
      if (selectedCategoryId !== "all" && m.categoryId !== selectedCategoryId) return false;
      if (dietFilter !== "all" && m.dietary !== dietFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.code.toLowerCase().includes(q) && !(m.localName ?? "").toLowerCase().includes(q)) return false;
      return true;
    });
  }, [dbData, selectedCategoryId, dietFilter, search]);

  const openAddItem = (item: MenuItem) => {
    if (item.availability !== "available") {
      toast.error(`${item.name} is currently ${item.availability.replace("_", " ")}.`);
      return;
    }
    if (item.variations.length > 0 || item.modifierGroupIds.length > 0) {
      setModItem(item);
      setSelVarId(item.variations[0]?.id ?? "");
      setSelModOpts([]);
      setLineNote("");
    } else {
      addLineToCart(item, undefined, [], "");
    }
  };

  const addLineToCart = (
    item: MenuItem,
    variationId: string | undefined,
    modifiers: SelectedModifierSnapshot[],
    notes: string
  ) => {
    const variation = item.variations.find((v) => v.id === variationId);
    const unitPrice = variation ? variation.price : (item.branchPrices?.[branchId] ?? item.basePrice);
    const modPrice = modifiers.reduce((s, m) => s + m.price, 0);
    const tg = dbData?.taxGroups.find((t) => t.id === item.taxGroupId);
    const station = dbData?.stations.find((st) => st.id === item.stationId) ?? dbData?.stations[0];

    // If identical unsent line exists, bump quantity
    const modSig = modifiers.map((m) => m.optionId).sort().join(",");
    const existingIdx = cartLines.findIndex(
      (l) =>
        l.sentQuantity === 0 &&
        l.menuItemId === item.id &&
        (l.variationId ?? "") === (variationId ?? "") &&
        l.modifiers.map((m) => m.optionId).sort().join(",") === modSig &&
        (l.notes ?? "") === notes
    );
    if (existingIdx >= 0) {
      setCartLines((prev) =>
        prev.map((l, i) => (i === existingIdx ? { ...l, quantity: l.quantity + 1 } : l))
      );
    } else {
      const line: OrderLine = {
        id: uid("ol"),
        menuItemId: item.id,
        itemNameSnapshot: item.name,
        localNameSnapshot: item.localName,
        variationId: variation?.id,
        variationNameSnapshot: variation?.name,
        quantity: 1,
        sentQuantity: 0,
        servedQuantity: 0,
        cancelledQuantity: 0,
        unitPrice,
        modifierPrice: modPrice,
        modifiers,
        lineDiscount: 0,
        taxRatePercent: tg?.totalRatePercent ?? 5,
        taxInclusive: tg?.inclusive ?? false,
        taxGroupId: tg?.id ?? "tax_gst5",
        notes: notes || undefined,
        stationId: station?.id ?? "st_default",
        stationNameSnapshot: station?.name ?? "General Kitchen",
        requiresKitchen: item.requiresKitchen,
        itemStatus: "unsent",
        stockConsumedQty: 0,
        recipeId: item.recipeId,
      };
      setCartLines((prev) => [...prev, line]);
    }
    setModItem(null);
  };

  const updateLineQty = (lineId: string, delta: number) => {
    setCartLines((prev) =>
      prev
        .map((l) => {
          if (l.id !== lineId) return l;
          const nextQty = l.quantity + delta;
          if (nextQty < l.sentQuantity) {
            toast.warning("Already sent to kitchen. Use cancellation workflow for sent quantities.");
            return l;
          }
          return { ...l, quantity: nextQty };
        })
        .filter((l) => l.quantity > 0)
    );
  };

  const persistOrder = async (targetStatus: Order["status"]): Promise<Order | null> => {
    if (cartLines.length === 0) {
      toast.error("Add at least one menu item to the cart.");
      return null;
    }
    if (orderType === "dine_in" && !selectedTableId) {
      toast.error("Select a dining table for Dine-In orders.");
      return null;
    }
    const table = dbData?.tables.find((t) => t.id === selectedTableId);
    const customer = dbData?.customers.find((c) => c.id === selectedCustomerId);
    const now = new Date().toISOString();
    const orderId = activeOrderId ?? uid("ord");
    const existing = activeOrderId ? await db.orders.get(activeOrderId) : undefined;
    const orderCount = await db.orders.count();

    const order: Order = {
      id: orderId,
      orderNumber: existing?.orderNumber ?? `ORD-${1001 + orderCount}`,
      branchId,
      businessDate: todayISO(),
      orderType,
      source: orderType === "dine_in" ? "dine_in" : orderType === "takeaway" ? "walk_in_takeaway" : "direct_delivery",
      tableId: orderType === "dine_in" ? selectedTableId : undefined,
      tableNumberSnapshot: orderType === "dine_in" ? table?.tableNumber : undefined,
      guestCount,
      customerId: customer?.id,
      customerNameSnapshot: customer?.name ?? "Walk-in Guest",
      cashierNameSnapshot: activeUserName,
      notes: orderNotes || undefined,
      deliveryAddress: orderType === "delivery" ? deliveryAddress : undefined,
      lines: cartLines,
      orderDiscountType: discountValue > 0 ? discountType : undefined,
      orderDiscountValue: discountValue || undefined,
      couponCode: couponCode || undefined,
      packagingCharge: orderType === "takeaway" ? dbData?.settings?.packagingChargeDefault ?? 20 : 0,
      deliveryCharge: orderType === "delivery" ? 40 : 0,
      serviceChargePercent: dbData?.settings?.serviceChargePercent ?? 0,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      chargeTotal: totals.chargeTotal,
      taxTotal: totals.taxTotal,
      roundingAdjustment: totals.roundingAdjustment,
      grandTotal: totals.grandTotal,
      status: targetStatus,
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    await db.orders.put(order);
    if (orderType === "dine_in" && selectedTableId && targetStatus !== "held") {
      await db.restaurantTables.update(selectedTableId, {
        status: targetStatus === "paid" ? (dbData?.settings?.requireTableClearance ? "awaiting_clearance" : "available") : "order_taken",
        updatedAt: now,
      });
    }
    setActiveOrderId(order.id);
    broadcastDataChange("orders");
    broadcastDataChange("tables");
    return order;
  };

  const handleSendToKitchen = async () => {
    const order = await persistOrder("sent_to_kitchen");
    if (!order) return;
    const hasAlreadySent = order.lines.some((l) => l.sentQuantity > 0);
    const kots = await generateKOTsForOrder(order, "normal", hasAlreadySent);
    if (kots.length === 0) {
      toast.info("All kitchen items on this order have already been sent.");
      return;
    }
    // Reload updated lines with sentQuantity
    const updated = await db.orders.get(order.id);
    if (updated) setCartLines(updated.lines);
    await logActivity({
      user: activeUserName,
      role: activeRoleId,
      branchId,
      action: hasAlreadySent ? "KOT_SUPPLEMENTARY" : "KOT_SENT",
      module: "POS",
      sourceRef: order.orderNumber,
      description: `Generated ${kots.length} KOT(s): ${kots.map((k) => k.kotNumber).join(", ")}`,
    });
    toast.success(`${kots.length} KOT ticket(s) sent to kitchen!`);
  };

  const handleHoldOrder = async () => {
    const order = await persistOrder("held");
    if (!order) return;
    toast.success(`Order ${order.orderNumber} placed on hold.`);
    resetCart();
  };

  const handleApplyCoupon = () => {
    const code = couponCode.trim().toUpperCase();
    const offer = dbData?.offers.find((o) => o.code.toUpperCase() === code && o.status === "active");
    if (!offer) {
      toast.error("Invalid or inactive coupon code.");
      return;
    }
    if (totals.subtotal < offer.minOrderValue) {
      toast.error(`Minimum order value is ${formatINR(offer.minOrderValue)}.`);
      return;
    }
    setDiscountType(offer.type === "percentage" ? "percent" : "fixed");
    setDiscountValue(offer.value);
    toast.success(`Coupon ${offer.code} applied!`);
    setDiscountOpen(false);
  };

  const handleCompletePayment = async () => {
    const order = await persistOrder("paid");
    if (!order) return;
    const now = new Date().toISOString();
    const billCount = await db.bills.count();
    const billNumber = `INV-${branchId.slice(3, 6).toUpperCase()}-${2001 + billCount}`;
    const amount = totals.grandTotal;
    const tendered = payMethod === "cash" ? Number(cashTendered || amount) : amount;
    if (payMethod === "cash" && tendered < amount) {
      toast.error("Cash tendered cannot be less than the bill amount.");
      return;
    }
    const changeDue = payMethod === "cash" ? calculateCashChange(tendered, amount) : 0;

    const bill: Bill = {
      id: uid("bill"),
      billNumber,
      orderId: order.id,
      orderNumber: order.orderNumber,
      branchId,
      businessDate: todayISO(),
      tableNumber: order.tableNumberSnapshot,
      orderType: order.orderType,
      cashierName: activeUserName,
      customerId: order.customerId,
      customerName: order.customerNameSnapshot,
      subtotal: totals.subtotal,
      discountTotal: totals.discountTotal,
      chargeTotal: totals.chargeTotal,
      taxBreakdown: totals.taxBreakdown,
      taxTotal: totals.taxTotal,
      roundingAdjustment: totals.roundingAdjustment,
      grandTotal: totals.grandTotal,
      paidAmount: amount,
      refundedAmount: 0,
      outstandingAmount: 0,
      status: "paid",
      lines: order.lines.map((l) => ({
        orderLineId: l.id,
        itemName: l.itemNameSnapshot,
        variationName: l.variationNameSnapshot,
        quantity: l.quantity - l.cancelledQuantity,
        unitPrice: l.unitPrice,
        modifierPrice: l.modifierPrice,
        lineDiscount: l.lineDiscount,
        taxRatePercent: l.taxRatePercent,
        lineTotal: Number(((l.unitPrice + l.modifierPrice) * (l.quantity - l.cancelledQuantity) - l.lineDiscount).toFixed(2)),
      })),
      createdAt: now,
      updatedAt: now,
    };

    const openShift = await db.cashierShifts
      .where("branchId")
      .equals(branchId)
      .and((s) => s.status === "open")
      .first();

    await db.transaction("rw", [db.bills, db.payments, db.orders, db.cashierShifts, db.loyaltyTransactions, db.customers], async () => {
      await db.bills.put(bill);
      await db.payments.put({
        id: uid("pay"),
        paymentNumber: `PAY-${Date.now().toString().slice(-6)}`,
        billId: bill.id,
        billNumber,
        orderId: order.id,
        branchId,
        shiftId: openShift?.id,
        method: payMethod,
        amount,
        cashTendered: payMethod === "cash" ? tendered : undefined,
        changeDue: payMethod === "cash" ? changeDue : undefined,
        referenceNo: payRef || undefined,
        cashierName: activeUserName,
        paymentDate: now,
        status: "completed",
        createdAt: now,
        updatedAt: now,
      });
      await db.orders.update(order.id, { billedId: bill.id, status: "paid", updatedAt: now });

      if (openShift) {
        if (payMethod === "cash") {
          await db.cashierShifts.update(openShift.id, {
            cashReceipts: Number((openShift.cashReceipts + amount).toFixed(2)),
            expectedCash: Number((openShift.expectedCash + amount).toFixed(2)),
            updatedAt: now,
          });
        } else {
          await db.cashierShifts.update(openShift.id, {
            nonCashTotal: Number((openShift.nonCashTotal + amount).toFixed(2)),
            updatedAt: now,
          });
        }
      }

      if (order.customerId) {
        const cust = await db.customers.get(order.customerId);
        if (cust) {
          const pts = Math.max(1, Math.floor((amount / 100) * (dbData?.settings?.loyaltyEarnPer100 ?? 5)));
          await db.customers.update(cust.id, {
            loyaltyPoints: cust.loyaltyPoints + pts,
            totalSpent: Number((cust.totalSpent + amount).toFixed(2)),
            totalVisits: cust.totalVisits + 1,
            updatedAt: now,
          });
          await db.loyaltyTransactions.put({
            id: uid("loy"),
            customerId: cust.id,
            customerName: cust.name,
            orderId: order.id,
            billId: bill.id,
            type: "earned",
            points: pts,
            description: `Earned on ${billNumber}`,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    });

    await logActivity({
      user: activeUserName,
      role: activeRoleId,
      branchId,
      action: "PAYMENT_RECORDED",
      module: "Billing",
      sourceRef: billNumber,
      description: `Recorded ${payMethod} payment of ${formatINR(amount)} (DEMO)`,
    });

    broadcastDataChange("billing");
    setLastBill(bill);
    toast.success(`Payment recorded! Bill ${billNumber} finalized.`);
  };

  const resetCart = () => {
    setActiveOrderId(null);
    setCartLines([]);
    setSelectedTableId("");
    setSelectedCustomerId("");
    setDiscountValue(0);
    setCouponCode("");
    setOrderNotes("");
    setDeliveryAddress("");
    setCashTendered("");
    setPayRef("");
    setLastBill(null);
    setPayOpen(false);
  };

  const unsentCount = cartLines.reduce((s, l) => s + Math.max(0, l.quantity - l.sentQuantity - l.cancelledQuantity), 0);

  return (
    <div className="flex h-full flex-col lg:flex-row overflow-hidden">
      {/* LEFT PANEL: Categories & Order Context */}
      <aside className="hidden lg:flex w-[200px] shrink-0 flex-col border-r border-border bg-card overflow-y-auto">
        <div className="p-3 border-b border-border space-y-2">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Order Type</div>
          <div className="grid grid-cols-1 gap-1">
            {(["dine_in", "takeaway", "delivery", "counter"] as OrderType[]).map((ot) => (
              <button
                key={ot}
                onClick={() => setOrderType(ot)}
                className={`rounded-lg px-2.5 py-1.5 text-left text-xs font-medium capitalize transition-colors cursor-pointer ${
                  orderType === ot ? "bg-primary text-white" : "bg-muted/50 hover:bg-muted text-foreground"
                }`}
              >
                {ot.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>

        <div className="p-2 flex-1 space-y-0.5 overflow-y-auto">
          <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Categories
          </div>
          <button
            onClick={() => setSelectedCategoryId("all")}
            className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium cursor-pointer ${
              selectedCategoryId === "all" ? "bg-primary/12 text-primary font-semibold" : "hover:bg-muted"
            }`}
          >
            All Menu Items ({dbData?.items.length ?? 0})
          </button>
          {dbData?.categories.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategoryId(c.id)}
              className={`w-full rounded-lg px-2.5 py-2 text-left text-xs font-medium cursor-pointer truncate ${
                selectedCategoryId === c.id ? "bg-primary/12 text-primary font-semibold" : "hover:bg-muted"
              }`}
            >
              {c.name}
            </button>
          ))}
        </div>
      </aside>

      {/* CENTRE PANEL: Search + Menu Grid */}
      <section className="flex flex-1 flex-col min-w-0 overflow-hidden bg-background">
        {/* Search & Quick Filters */}
        <div className="flex flex-wrap items-center gap-2 border-b border-border bg-card px-3 py-2.5 shrink-0">
          <div className="relative flex-1 min-w-[180px]">
            <Search className="pointer-events-none absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search dish name, code, or Tamil name..."
              className="pl-8 h-9"
            />
          </div>
          <div className="flex items-center gap-1">
            {[
              { id: "all", label: "All" },
              { id: "veg", label: "Veg" },
              { id: "non_veg", label: "Non-Veg" },
              { id: "egg", label: "Egg" },
            ].map((d) => (
              <button
                key={d.id}
                onClick={() => setDietFilter(d.id)}
                className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                  dietFilter === d.id
                    ? "border-primary bg-primary/10 text-primary"
                    : "border-border bg-card hover:bg-muted"
                }`}
              >
                {d.label}
              </button>
            ))}
          </div>
          {/* Mobile Category Select */}
          <div className="lg:hidden w-full flex gap-2">
            <Select value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)} className="h-8 text-xs">
              <option value="dine_in">Dine-In</option>
              <option value="takeaway">Takeaway</option>
              <option value="delivery">Delivery</option>
              <option value="counter">Counter</option>
            </Select>
            <Select value={selectedCategoryId} onChange={(e) => setSelectedCategoryId(e.target.value)} className="h-8 text-xs">
              <option value="all">All Categories</option>
              {dbData?.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
        </div>

        {/* Menu Cards Grid */}
        <div className="flex-1 overflow-y-auto p-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-2.5">
            {filteredItems.map((item) => {
              const isSoldOut = item.availability !== "available";
              const dietDot =
                item.dietary === "veg" || item.dietary === "vegan"
                  ? "bg-[#15803D]"
                  : item.dietary === "egg"
                    ? "bg-[#D97706]"
                    : "bg-[#DC2626]";
              return (
                <button
                  key={item.id}
                  onClick={() => openAddItem(item)}
                  disabled={isSoldOut}
                  className={`group flex flex-col justify-between rounded-xl border border-border bg-card p-3 text-left transition-all cursor-pointer ${
                    isSoldOut
                      ? "opacity-50 cursor-not-allowed"
                      : "hover:border-primary/50 hover:shadow-sm active:scale-[0.98]"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-1.5 mb-2">
                      <span
                        className="inline-flex h-4 w-4 items-center justify-center rounded-sm border border-current shrink-0"
                        style={{ color: item.dietary === "veg" || item.dietary === "vegan" ? "#15803D" : item.dietary === "egg" ? "#D97706" : "#DC2626" }}
                      >
                        <span className={`h-2 w-2 rounded-full ${dietDot}`} />
                      </span>
                      {item.isBestseller && <Badge variant="warning" className="text-[9px] px-1.5 py-0">Popular</Badge>}
                      {isSoldOut && <Badge variant="danger" className="text-[9px] px-1.5 py-0">Sold Out</Badge>}
                    </div>
                    <div className="text-sm font-semibold leading-snug text-foreground line-clamp-2">
                      {item.name}
                    </div>
                    {item.localName && (
                      <div className="font-tamil text-[11px] text-muted-foreground mt-0.5 truncate">
                        {item.localName}
                      </div>
                    )}
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono-num text-sm font-bold text-primary">
                      {formatINR(item.basePrice)}
                    </span>
                    {item.variations.length > 0 && (
                      <span className="text-[10px] text-muted-foreground">+{item.variations.length} var</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* RIGHT PANEL: Active Order Cart */}
      <aside className="flex w-full lg:w-[370px] xl:w-[400px] shrink-0 flex-col border-t lg:border-t-0 lg:border-l border-border bg-card max-h-[46vh] lg:max-h-none">
        {/* Table & Customer Bar */}
        <div className="border-b border-border p-3 space-y-2 shrink-0">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-foreground">
              <ShoppingCart className="h-4 w-4 text-primary" />
              Active Cart ({cartLines.reduce((s, l) => s + l.quantity, 0)})
            </span>
            {cartLines.length > 0 && (
              <button onClick={resetCart} className="text-[11px] text-destructive hover:underline cursor-pointer">
                Clear
              </button>
            )}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {orderType === "dine_in" ? (
              <div className="flex items-center gap-1">
                <Utensils className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                <Select value={selectedTableId} onChange={(e) => setSelectedTableId(e.target.value)} className="h-8 text-xs">
                  <option value="">Select Table</option>
                  {dbData?.tables.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.tableNumber} ({t.capacity}p) — {t.status.replace("_", " ")}
                    </option>
                  ))}
                </Select>
              </div>
            ) : (
              <Input
                value={orderType === "delivery" ? deliveryAddress : orderNotes}
                onChange={(e) => (orderType === "delivery" ? setDeliveryAddress(e.target.value) : setOrderNotes(e.target.value))}
                placeholder={orderType === "delivery" ? "Delivery address..." : "Pickup note..."}
                className="h-8 text-xs"
              />
            )}
            <div className="flex items-center gap-1">
              <User className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
              <Select value={selectedCustomerId} onChange={(e) => setSelectedCustomerId(e.target.value)} className="h-8 text-xs">
                <option value="">Walk-in Guest</option>
                {dbData?.customers.slice(0, 40).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.loyaltyPoints} pts)
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {/* Cart Lines */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {cartLines.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-xs text-muted-foreground">
              <Utensils className="h-8 w-8 mb-2 opacity-30" />
              Tap a menu item to start an order.
            </div>
          ) : (
            cartLines.map((line) => (
              <div
                key={line.id}
                className={`rounded-lg border p-2.5 text-xs ${
                  line.sentQuantity >= line.quantity
                    ? "border-secondary/40 bg-secondary/5"
                    : "border-border bg-background/60"
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground leading-tight">
                      {line.itemNameSnapshot}
                      {line.variationNameSnapshot && (
                        <span className="ml-1 text-muted-foreground font-normal">({line.variationNameSnapshot})</span>
                      )}
                    </div>
                    {line.modifiers.length > 0 && (
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        + {line.modifiers.map((m) => m.optionName).join(", ")}
                      </div>
                    )}
                    {line.notes && <div className="text-[10px] text-amber-700 dark:text-amber-400 italic mt-0.5">Note: {line.notes}</div>}
                    <div className="mt-1 flex items-center gap-1.5">
                      {line.sentQuantity > 0 && (
                        <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                          <ChefHat className="h-2.5 w-2.5" /> {line.sentQuantity} Sent
                        </Badge>
                      )}
                      {line.quantity > line.sentQuantity && (
                        <Badge variant="warning" className="text-[9px] px-1.5 py-0">
                          {line.quantity - line.sentQuantity} New
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="font-mono-num font-bold text-foreground shrink-0">
                    {formatINR((line.unitPrice + line.modifierPrice) * line.quantity)}
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono-num text-[10px] text-muted-foreground">
                    {formatINR(line.unitPrice + line.modifierPrice)} each
                  </span>
                  <div className="flex items-center gap-1">
                    <Button variant="outline" size="icon-sm" className="h-6 w-6" onClick={() => updateLineQty(line.id, -1)}>
                      <Minus className="h-3 w-3" />
                    </Button>
                    <span className="font-mono-num w-6 text-center font-bold">{line.quantity}</span>
                    <Button variant="outline" size="icon-sm" className="h-6 w-6" onClick={() => updateLineQty(line.id, 1)}>
                      <Plus className="h-3 w-3" />
                    </Button>
                    {line.sentQuantity === 0 && (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="h-6 w-6 text-destructive"
                        onClick={() => setCartLines((prev) => prev.filter((l) => l.id !== line.id))}
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Summary & Actions */}
        <div className="border-t border-border bg-muted/20 p-3 space-y-2.5 shrink-0">
          <div className="space-y-1 text-xs">
            <div className="flex justify-between text-muted-foreground">
              <span>Subtotal</span>
              <span className="font-mono-num">{formatINR(totals.subtotal)}</span>
            </div>
            {totals.discountTotal > 0 && (
              <div className="flex justify-between text-[#15803D]">
                <span>Discount {couponCode ? `(${couponCode})` : ""}</span>
                <span className="font-mono-num">-{formatINR(totals.discountTotal)}</span>
              </div>
            )}
            {totals.chargeTotal > 0 && (
              <div className="flex justify-between text-muted-foreground">
                <span>Charges (Pkg/Del)</span>
                <span className="font-mono-num">{formatINR(totals.chargeTotal)}</span>
              </div>
            )}
            <div className="flex justify-between text-muted-foreground">
              <span>Tax (Demo GST)</span>
              <span className="font-mono-num">{formatINR(totals.taxTotal)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1.5 text-base font-bold text-foreground">
              <span>Grand Total</span>
              <span className="font-mono-num text-primary">{formatINR(totals.grandTotal)}</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button variant="outline" size="sm" onClick={handleHoldOrder} disabled={cartLines.length === 0}>
              <Pause className="h-3.5 w-3.5" />
              Hold
            </Button>
            <Button variant="outline" size="sm" onClick={() => setDiscountOpen(true)} disabled={cartLines.length === 0}>
              <Percent className="h-3.5 w-3.5" />
              Discount
            </Button>
            <Button variant="amber" size="sm" onClick={handleSendToKitchen} disabled={unsentCount === 0}>
              <Send className="h-3.5 w-3.5" />
              Send KOT {unsentCount > 0 ? `(${unsentCount})` : ""}
            </Button>
            <Button size="sm" onClick={() => setPayOpen(true)} disabled={cartLines.length === 0}>
              <CreditCard className="h-3.5 w-3.5" />
              Pay Bill
            </Button>
          </div>
        </div>
      </aside>

      {/* Variation / Modifier Dialog */}
      <Dialog open={!!modItem} onOpenChange={(o) => !o && setModItem(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{modItem?.name}</DialogTitle>
            <DialogDescription>Select variation, modifiers, and kitchen notes.</DialogDescription>
          </DialogHeader>
          {modItem && (
            <div className="space-y-4">
              {modItem.variations.length > 0 && (
                <div className="space-y-1.5">
                  <Label>Variation (Required)</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {modItem.variations.map((v) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => setSelVarId(v.id)}
                        className={`rounded-lg border p-2 text-left text-xs cursor-pointer ${
                          selVarId === v.id ? "border-primary bg-primary/10 font-semibold" : "border-border hover:bg-muted"
                        }`}
                      >
                        <div>{v.name}</div>
                        <div className="font-mono-num text-primary">{formatINR(v.price)}</div>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {modItem.modifierGroupIds.map((gid) => {
                const grp = dbData?.modGroups.find((g) => g.id === gid);
                if (!grp) return null;
                return (
                  <div key={grp.id} className="space-y-1.5">
                    <Label>{grp.name} ({grp.selectionType})</Label>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.options.map((opt) => {
                        const checked = selModOpts.some((m) => m.optionId === opt.id);
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSelModOpts((prev) => {
                                if (checked) return prev.filter((m) => m.optionId !== opt.id);
                                const next: SelectedModifierSnapshot = {
                                  groupId: grp.id,
                                  groupName: grp.name,
                                  optionId: opt.id,
                                  optionName: opt.name,
                                  price: opt.price,
                                  kitchenInstruction: opt.kitchenInstruction,
                                };
                                if (grp.selectionType === "single") {
                                  return [...prev.filter((m) => m.groupId !== grp.id), next];
                                }
                                return [...prev, next];
                              });
                            }}
                            className={`rounded-full border px-2.5 py-1 text-xs cursor-pointer ${
                              checked ? "border-primary bg-primary text-white" : "border-border hover:bg-muted"
                            }`}
                          >
                            {opt.name} {opt.price > 0 ? `+₹${opt.price}` : ""}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}

              <div className="space-y-1">
                <Label>Preparation Note (optional)</Label>
                <Input value={lineNote} onChange={(e) => setLineNote(e.target.value)} placeholder="e.g., Less oil, extra crispy..." />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setModItem(null)}>Cancel</Button>
            <Button onClick={() => modItem && addLineToCart(modItem, selVarId || undefined, selModOpts, lineNote)}>
              Add to Order
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Discount Dialog */}
      <Dialog open={discountOpen} onOpenChange={setDiscountOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Apply Discount or Coupon</DialogTitle>
            <DialogDescription>Discounts are validated against eligible subtotal.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <div className="flex gap-2">
              <Input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="Coupon (e.g., POEAGE10)" />
              <Button variant="outline" onClick={handleApplyCoupon}>Apply</Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Select value={discountType} onChange={(e) => setDiscountType(e.target.value as "percent" | "fixed")}>
                <option value="percent">Percent (%)</option>
                <option value="fixed">Fixed (₹)</option>
              </Select>
              <Input
                type="number"
                min={0}
                value={discountValue}
                onChange={(e) => setDiscountValue(Math.max(0, Number(e.target.value)))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDiscountValue(0); setCouponCode(""); setDiscountOpen(false); }}>Clear</Button>
            <Button onClick={() => setDiscountOpen(false)}>Done</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Payment Dialog (DEMO Local Payment Recording) */}
      <Dialog open={payOpen} onOpenChange={(o) => { if (!o && !lastBill) setPayOpen(false); }}>
        <DialogContent className="max-w-md">
          {lastBill ? (
            <>
              <DialogHeader>
                <DialogTitle className="text-[#15803D]">Payment Recorded (DEMO)</DialogTitle>
                <DialogDescription>Bill {lastBill.billNumber} finalized in local IndexedDB.</DialogDescription>
              </DialogHeader>
              <div className="rounded-lg border border-border bg-muted/40 p-4 text-sm space-y-1.5">
                <div className="flex justify-between"><span>Order</span><span className="font-mono-num">{lastBill.orderNumber}</span></div>
                <div className="flex justify-between"><span>Total Paid</span><span className="font-mono-num font-bold">{formatINR(lastBill.grandTotal)}</span></div>
                <div className="flex justify-between"><span>Method</span><span className="capitalize">{payMethod.replace(/_/g, " ")}</span></div>
                {payMethod === "cash" && Number(cashTendered) > lastBill.grandTotal && (
                  <div className="flex justify-between text-primary font-semibold">
                    <span>Change Returned</span>
                    <span className="font-mono-num">{formatINR(calculateCashChange(Number(cashTendered), lastBill.grandTotal))}</span>
                  </div>
                )}
              </div>
              <DialogFooter className="flex-wrap">
                <Button variant="outline" onClick={() => generateBillPDF(lastBill, dbData?.settings?.restaurantName ?? "Poeage Spice & Stone", dbData?.settings?.restaurantAddress ?? "Salem, TN", "80mm")}>
                  <Printer className="h-4 w-4" />
                  80mm PDF
                </Button>
                <Button variant="outline" onClick={() => generateBillPDF(lastBill, dbData?.settings?.restaurantName ?? "Poeage Spice & Stone", dbData?.settings?.restaurantAddress ?? "Salem, TN", "a4")}>
                  <Printer className="h-4 w-4" />
                  A4 PDF
                </Button>
                <Button onClick={resetCart}>New Order</Button>
              </DialogFooter>
            </>
          ) : (
            <>
              <DialogHeader>
                <DialogTitle>Record Payment (Local Demo)</DialogTitle>
                <DialogDescription>No real bank, card, or UPI transaction is processed.</DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="rounded-lg bg-primary/10 p-3 flex items-center justify-between">
                  <span className="text-sm font-medium">Amount Due</span>
                  <span className="font-mono-num text-2xl font-bold text-primary">{formatINR(totals.grandTotal)}</span>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {([
                    ["cash", "Cash"],
                    ["upi_ref", "UPI Reference"],
                    ["credit_card_ref", "Credit Card Ref"],
                    ["debit_card_ref", "Debit Card Ref"],
                  ] as [PaymentMethod, string][]).map(([m, label]) => (
                    <button
                      key={m}
                      type="button"
                      onClick={() => setPayMethod(m)}
                      className={`rounded-lg border p-2.5 text-xs font-medium cursor-pointer ${
                        payMethod === m ? "border-primary bg-primary text-white" : "border-border hover:bg-muted"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {payMethod === "cash" ? (
                  <div className="space-y-1">
                    <Label>Cash Tendered (₹)</Label>
                    <Input
                      type="number"
                      value={cashTendered}
                      onChange={(e) => setCashTendered(e.target.value)}
                      placeholder={String(totals.grandTotal)}
                    />
                    {Number(cashTendered) >= totals.grandTotal && (
                      <p className="text-xs text-[#15803D] font-mono-num">
                        Change due: {formatINR(calculateCashChange(Number(cashTendered), totals.grandTotal))}
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-1">
                    <Label>Recorded Transaction Reference</Label>
                    <Input value={payRef} onChange={(e) => setPayRef(e.target.value)} placeholder="e.g., DEMO-REF-8492" />
                  </div>
                )}
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setPayOpen(false)}>Cancel</Button>
                <Button onClick={handleCompletePayment}>Confirm Local Payment</Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
