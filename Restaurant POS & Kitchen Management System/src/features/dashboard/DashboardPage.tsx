import * as React from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ArrowUpRight,
  CalendarClock,
  ChefHat,
  Clock,
  CreditCard,
  Flame,
  Plus,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Truck,
  Utensils,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { formatCompactINR, formatINR, todayISO } from "@/lib/utils";
import { isLowStock } from "@/services/inventory.service";

const PIE_COLORS = ["#C2412D", "#687B43", "#E9A23B", "#2563EB", "#7C3AED"];

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [orders, bills, payments, tables, kots, ingredients, reservations, branches, shifts] =
      await Promise.all([
        db.orders.toArray(),
        db.bills.toArray(),
        db.payments.toArray(),
        db.restaurantTables.toArray(),
        db.kots.toArray(),
        db.ingredients.toArray(),
        db.reservations.toArray(),
        db.branches.toArray(),
        db.cashierShifts.toArray(),
      ]);
    const matchBranch = (bid: string) => activeBranchId === "all" || bid === activeBranchId;
    return {
      orders: orders.filter((o) => matchBranch(o.branchId)),
      bills: bills.filter((b) => matchBranch(b.branchId)),
      payments: payments.filter((p) => matchBranch(p.branchId)),
      tables: tables.filter((t) => matchBranch(t.branchId)),
      kots: kots.filter((k) => matchBranch(k.branchId)),
      ingredients: ingredients.filter((i) => matchBranch(i.branchId)),
      reservations: reservations.filter((r) => matchBranch(r.branchId)),
      branches,
      shifts: shifts.filter((s) => matchBranch(s.branchId)),
    };
  }, [activeBranchId]);

  const metrics = React.useMemo(() => {
    if (!data) return null;
    const todayOrders = data.orders.filter((o) => o.businessDate === today);
    const activeOrders = todayOrders.filter((o) => o.status !== "cancelled");
    const cancelledOrders = todayOrders.filter((o) => o.status === "cancelled");
    const grossSales = activeOrders.reduce((s, o) => s + o.subtotal, 0);
    const discounts = activeOrders.reduce((s, o) => s + o.discountTotal, 0);
    const netSales = activeOrders.reduce((s, o) => s + o.grandTotal, 0);
    const todayPayments = data.payments.filter(
      (p) => p.status === "completed" && p.paymentDate.slice(0, 10) === today
    );
    const collections = todayPayments.reduce((s, p) => s + p.amount, 0);
    const aov = activeOrders.length > 0 ? netSales / activeOrders.length : 0;

    const occupiedTables = data.tables.filter((t) =>
      ["occupied", "order_taken", "preparing", "ready_to_serve", "dining", "bill_requested", "partially_paid"].includes(t.status)
    ).length;
    const availableTables = data.tables.filter((t) => t.status === "available").length;
    const pendingKOTs = data.kots.filter((k) => k.status === "new" || k.status === "accepted").length;
    const preparingKOTs = data.kots.filter((k) => k.status === "preparing").length;
    const readyKOTs = data.kots.filter((k) => k.status === "ready" || k.status === "partially_ready").length;
    const takeawayToday = activeOrders.filter((o) => o.orderType === "takeaway" || o.orderType === "pickup").length;
    const deliveryToday = activeOrders.filter((o) => o.orderType === "delivery").length;
    const lowStock = data.ingredients.filter((i) => isLowStock(i));
    const cancelledVal = cancelledOrders.reduce((s, o) => s + o.grandTotal, 0);

    // Daily trend (last 10 days)
    const dayMap = new Map<string, { date: string; sales: number; orders: number }>();
    for (let d = 9; d >= 0; d--) {
      const dt = new Date();
      dt.setDate(dt.getDate() - d);
      const iso = dt.toISOString().slice(0, 10);
      dayMap.set(iso, { date: iso.slice(5), sales: 0, orders: 0 });
    }
    for (const o of data.orders) {
      if (o.status === "cancelled") continue;
      const entry = dayMap.get(o.businessDate);
      if (entry) {
        entry.sales = Number((entry.sales + o.grandTotal).toFixed(0));
        entry.orders += 1;
      }
    }

    // Order type breakdown
    const typeMap = new Map<string, number>();
    for (const o of data.orders) {
      if (o.status === "cancelled") continue;
      typeMap.set(o.orderType, (typeMap.get(o.orderType) ?? 0) + o.grandTotal);
    }
    const orderTypeData = Array.from(typeMap.entries()).map(([name, value]) => ({
      name: name.replace("_", " ").toUpperCase(),
      value: Math.round(value),
    }));

    // Payment method distribution
    const payMap = new Map<string, number>();
    for (const p of data.payments) {
      if (p.status !== "completed") continue;
      const label = p.method.replace("_ref", "").replace("_", " ").toUpperCase();
      payMap.set(label, (payMap.get(label) ?? 0) + p.amount);
    }
    const payData = Array.from(payMap.entries()).map(([name, value]) => ({
      name,
      value: Math.round(value),
    }));

    // Top menu items
    const itemMap = new Map<string, { name: string; qty: number; revenue: number }>();
    for (const o of data.orders) {
      if (o.status === "cancelled") continue;
      for (const l of o.lines) {
        const cur = itemMap.get(l.itemNameSnapshot) ?? { name: l.itemNameSnapshot, qty: 0, revenue: 0 };
        cur.qty += l.quantity;
        cur.revenue += l.quantity * l.unitPrice;
        itemMap.set(l.itemNameSnapshot, cur);
      }
    }
    const topItems = Array.from(itemMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    // Branch sales comparison
    const branchSales = data.branches.map((br) => {
      const brOrders = data.orders.filter((o) => o.branchId === br.id && o.status !== "cancelled");
      return {
        name: br.name.replace(" Branch", ""),
        sales: Math.round(brOrders.reduce((s, o) => s + o.grandTotal, 0)),
        orders: brOrders.length,
      };
    });

    const todayReservations = data.reservations.filter((r) => r.reservationDate === today).slice(0, 5);
    const activeOpenOrders = data.orders
      .filter((o) => ["sent_to_kitchen", "in_preparation", "ready", "partially_ready", "partially_served", "served"].includes(o.status))
      .slice(0, 6);

    return {
      grossSales,
      discounts,
      netSales,
      collections,
      totalOrdersToday: activeOrders.length,
      aov,
      occupiedTables,
      availableTables,
      pendingKOTs,
      preparingKOTs,
      readyKOTs,
      takeawayToday,
      deliveryToday,
      lowStockCount: lowStock.length,
      lowStockList: lowStock.slice(0, 5),
      cancelledVal,
      dailyTrend: Array.from(dayMap.values()),
      orderTypeData,
      payData,
      topItems,
      branchSales,
      todayReservations,
      activeOpenOrders,
      openShifts: data.shifts.filter((s) => s.status === "open"),
    };
  }, [data, today]);

  if (!metrics) {
    return (
      <div className="flex items-center justify-center h-64 text-sm text-muted-foreground">
        Loading restaurant analytics...
      </div>
    );
  }

  const kpis = [
    { label: "Today's Net Sales", value: formatCompactINR(metrics.netSales), sub: `Gross ${formatCompactINR(metrics.grossSales)}`, icon: TrendingUp, color: "text-primary bg-primary/10", to: "/finance/bills" },
    { label: "Recorded Collections", value: formatCompactINR(metrics.collections), sub: "Cash, UPI & card refs", icon: CreditCard, color: "text-[#15803D] bg-[#15803D]/10", to: "/finance/payments" },
    { label: "Orders Today", value: String(metrics.totalOrdersToday), sub: `AOV ${formatINR(metrics.aov)}`, icon: ShoppingCart, color: "text-[#2563EB] bg-[#2563EB]/10", to: "/orders" },
    { label: "Active Tables", value: `${metrics.occupiedTables}`, sub: `${metrics.availableTables} available now`, icon: Utensils, color: "text-[#D97706] bg-[#D97706]/10", to: "/dining/floor-plan" },
    { label: "Pending KOTs", value: String(metrics.pendingKOTs), sub: `${metrics.preparingKOTs} preparing`, icon: Flame, color: "text-[#7C3AED] bg-[#7C3AED]/10", to: "/kitchen" },
    { label: "Ready to Serve", value: String(metrics.readyKOTs), sub: "Kitchen pass queue", icon: ChefHat, color: "text-[#15803D] bg-[#15803D]/10", to: "/kitchen/ready" },
    { label: "Takeaway / Delivery", value: `${metrics.takeawayToday} / ${metrics.deliveryToday}`, sub: "Today's off-premise", icon: Truck, color: "text-secondary bg-secondary/15", to: "/takeaway" },
    { label: "Low-Stock Alerts", value: String(metrics.lowStockCount), sub: `Disc ${formatCompactINR(metrics.discounts)}`, icon: AlertTriangle, color: "text-destructive bg-destructive/10", to: "/inventory/ingredients" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Restaurant Operations Dashboard"
        description="Live KPIs, kitchen queues, table occupancy, and sales trends derived directly from IndexedDB."
        actions={
          <>
            <Button onClick={() => navigate("/pos")}>
              <Plus className="h-4 w-4" />
              New POS Order
            </Button>
            <Button variant="outline" onClick={() => navigate("/dining/floor-plan")}>
              <Utensils className="h-4 w-4" />
              Floor Plan
            </Button>
            <Button variant="outline" onClick={() => navigate("/kitchen")}>
              <ChefHat className="h-4 w-4" />
              Kitchen KDS
            </Button>
          </>
        }
      />

      {/* Quick Action Bar */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Dine-In Order", to: "/pos?type=dine_in", icon: Utensils },
          { label: "Takeaway", to: "/pos?type=takeaway", icon: ShoppingBag },
          { label: "Delivery", to: "/pos?type=delivery", icon: Truck },
          { label: "Reserve Table", to: "/dining/reservations", icon: CalendarClock },
          { label: "Add Menu Item", to: "/menu/items", icon: Plus },
          { label: "Record Expense", to: "/finance/expenses", icon: Receipt },
        ].map((q) => (
          <Link
            key={q.label}
            to={q.to}
            className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground hover:border-primary/40 hover:bg-primary/5 transition-colors"
          >
            <q.icon className="h-3.5 w-3.5 text-primary" />
            {q.label}
          </Link>
        ))}
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <Link key={k.label} to={k.to} className="group">
              <Card className="h-full transition-all hover:border-primary/40 hover:shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">{k.label}</span>
                    <span className={`flex h-8 w-8 items-center justify-center rounded-lg shrink-0 ${k.color}`}>
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>
                  <div className="mt-2 font-mono-num text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                    {k.value}
                  </div>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>{k.sub}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 text-primary transition-opacity" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          );
        })}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Daily Sales Trend (Last 10 Days)</CardTitle>
            <CardDescription>Net order value aggregated from stored non-cancelled orders</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.dailyTrend} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C2412D" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#C2412D" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip
                  formatter={(v: number) => [formatINR(v), "Sales"]}
                  contentStyle={{ background: "var(--card)", borderColor: "var(--border)", borderRadius: 8, fontSize: 12 }}
                />
                <Area type="monotone" dataKey="sales" stroke="#C2412D" strokeWidth={2.2} fill="url(#salesFill)" />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Sales by Order Type</CardTitle>
            <CardDescription>Dine-in vs Takeaway vs Delivery</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.orderTypeData} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={54} outerRadius={84} paddingAngle={3}>
                  {metrics.orderTypeData.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatINR(v)} />
              </PieChart>
            </ResponsiveContainer>
            <div className="flex flex-wrap justify-center gap-3 -mt-6 text-[11px]">
              {metrics.orderTypeData.map((d, i) => (
                <span key={d.name} className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                  {d.name}
                </span>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Branch Comparison</CardTitle>
            <CardDescription>Total recorded sales across branches</CardDescription>
          </CardHeader>
          <CardContent className="h-[230px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.branchSales}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" />
                <YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(v: number) => formatINR(v)} />
                <Bar dataKey="sales" fill="#687B43" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Popular Menu Items</CardTitle>
            <CardDescription>Top revenue generating dishes</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.topItems.map((item, idx) => (
              <div key={item.name} className="flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-muted font-mono-num text-[10px] font-semibold shrink-0">
                    {idx + 1}
                  </span>
                  <span className="truncate font-medium">{item.name}</span>
                </div>
                <div className="text-right shrink-0">
                  <span className="font-mono-num font-semibold">{formatINR(item.revenue)}</span>
                  <span className="ml-1.5 text-muted-foreground">({item.qty})</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle>Payment Method Split</CardTitle>
            <CardDescription>Local recorded receipts (demo)</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {metrics.payData.map((p, i) => {
              const total = metrics.payData.reduce((s, x) => s + x.value, 0) || 1;
              const pct = Math.round((p.value / total) * 100);
              return (
                <div key={p.name} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-medium">{p.name}</span>
                    <span className="font-mono-num">{formatCompactINR(p.value)} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: PIE_COLORS[i % PIE_COLORS.length] }}
                    />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* Operational Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between">
            <div>
              <CardTitle>Active Open Orders</CardTitle>
              <CardDescription>Live dine-in, takeaway &amp; delivery</CardDescription>
            </div>
            <Link to="/orders" className="text-xs text-primary hover:underline">View all</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.activeOpenOrders.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">No active open orders right now.</p>
            ) : (
              metrics.activeOpenOrders.map((o) => (
                <div key={o.id} className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-xs">
                  <div>
                    <div className="font-mono-num font-semibold">{o.orderNumber}</div>
                    <div className="text-muted-foreground">{o.tableNumberSnapshot ? `Table ${o.tableNumberSnapshot}` : o.orderType.toUpperCase()} • {o.lines.length} items</div>
                  </div>
                  <div className="text-right space-y-1">
                    <div className="font-mono-num font-semibold">{formatINR(o.grandTotal)}</div>
                    <StatusBadge status={o.status} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between">
            <div>
              <CardTitle>Low-Stock Ingredients</CardTitle>
              <CardDescription>Below configured reorder level</CardDescription>
            </div>
            <Link to="/inventory/ingredients" className="text-xs text-primary hover:underline">Restock</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.lowStockList.length === 0 ? (
              <p className="text-xs text-muted-foreground py-4 text-center">All ingredients are above reorder levels.</p>
            ) : (
              metrics.lowStockList.map((ing) => (
                <div key={ing.id} className="flex items-center justify-between rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-xs">
                  <div>
                    <div className="font-semibold text-foreground">{ing.name}</div>
                    <div className="text-muted-foreground">{ing.storageLocation} • Min {ing.reorderLevel} {ing.baseUnit}</div>
                  </div>
                  <span className="font-mono-num font-bold text-destructive">
                    {ing.currentStock} {ing.baseUnit}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2 flex-row items-center justify-between">
            <div>
              <CardTitle>Active Shifts &amp; Reservations</CardTitle>
              <CardDescription>Current cashier registers &amp; bookings</CardDescription>
            </div>
            <Link to="/shifts" className="text-xs text-primary hover:underline">Manage</Link>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.openShifts.map((s) => (
              <div key={s.id} className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-xs">
                <div className="flex items-center gap-2">
                  <Clock className="h-3.5 w-3.5 text-[#15803D]" />
                  <div>
                    <div className="font-semibold">{s.shiftNumber}</div>
                    <div className="text-muted-foreground">{s.cashierName}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-mono-num font-semibold">{formatINR(s.expectedCash)}</div>
                  <div className="text-[10px] text-muted-foreground">Expected cash</div>
                </div>
              </div>
            ))}
            {metrics.todayReservations.slice(0, 2).map((r) => (
              <div key={r.id} className="flex items-center justify-between rounded-lg border border-border/70 px-3 py-2 text-xs">
                <div>
                  <div className="font-medium">{r.customerName} ({r.guestCount} pax)</div>
                  <div className="text-muted-foreground">{r.startTime} • {r.specialRequest ?? "Standard seating"}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
