import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Legend,
} from 'recharts';
import {
  AlertTriangle,
  ArrowRight,
  Cake,
  CalendarClock,
  ChefHat,
  Coins,
  Factory,
  PackageCheck,
  Receipt,
  ShoppingBag,
  ShoppingCart,
  TrendingUp,
  Wheat,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatCurrency, formatCurrencyCompact, formatDate, toDateKey, todayDateKey } from '@/utils/format';

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [rangeDays, setRangeDays] = useState<number>(30);

  const data = useLiveQuery(async () => {
    const [
      sales,
      products,
      ingredients,
      packaging,
      productionOrders,
      productionBatches,
      customCakes,
      invBatches,
      wastage,
      purchaseOrders,
      transfers,
      activity,
      payments,
    ] = await Promise.all([
      db.sales.toArray(),
      db.products.toArray(),
      db.ingredients.toArray(),
      db.packaging.toArray(),
      db.productionOrders.toArray(),
      db.productionBatches.toArray(),
      db.customCakeOrders.toArray(),
      db.inventoryBatches.toArray(),
      db.wastageRecords.toArray(),
      db.purchaseOrders.toArray(),
      db.stockTransfers.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(10).toArray(),
      db.payments.toArray(),
    ]);

    const byBranch = <T extends { branchId: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);

    return {
      sales: byBranch(sales),
      products,
      ingredients,
      packaging,
      productionOrders: byBranch(productionOrders),
      productionBatches: byBranch(productionBatches),
      customCakes: byBranch(customCakes),
      invBatches: byBranch(invBatches),
      wastage: byBranch(wastage),
      purchaseOrders,
      transfers,
      activity,
      payments: byBranch(payments),
    };
  }, [branchId]);

  const metrics = useMemo(() => {
    if (!data) return null;
    const today = todayDateKey();

    const todaySales = data.sales.filter((s) => toDateKey(s.date) === today);
    const todaySalesTotal = todaySales.reduce((a, b) => a + b.totalAmount, 0);
    const avgBill = todaySales.length > 0 ? todaySalesTotal / todaySales.length : 0;
    const unitsSoldToday = todaySales.reduce(
      (sum, s) => sum + s.items.reduce((is, it) => is + it.quantity, 0),
      0
    );
    const todayCollections = data.payments
      .filter((p) => toDateKey(p.date) === today)
      .reduce((a, b) => a + b.amount, 0);

    const todayCogs = todaySales.reduce(
      (sum, s) => sum + s.items.reduce((is, it) => is + it.unitCost * it.quantity, 0),
      0
    );
    const estGrossProfit = todaySalesTotal - todayCogs;

    const todayOutput = data.productionBatches
      .filter((b) => toDateKey(b.productionDate) === today)
      .reduce((a, b) => a + (b.acceptableOutput || b.plannedQty), 0);

    const pendingProd = data.productionOrders.filter((p) =>
      ['Planned', 'Materials Reserved', 'In Production', 'Documentation Review Pending'].includes(
        p.status
      )
    ).length;

    const upcomingCakes = data.customCakes.filter(
      (c) => !['Completed', 'Cancelled'].includes(c.status)
    );

    const lowIngredients = data.ingredients.filter((i) => i.availableQty <= i.reorderLevel);
    const lowPackaging = data.packaging.filter((p) => p.availableQty <= p.reorderLevel);
    const expiringSoon = data.invBatches.filter((b) => b.status === 'Approaching Recorded Expiry');
    const expiredBatches = data.invBatches.filter((b) => b.status === 'Recorded Expired');
    const wasteValue = data.wastage.reduce((a, b) => a + b.totalCost, 0);
    const pendingPOs = data.purchaseOrders.filter((po) =>
      ['Submitted', 'Approved', 'Ordered'].includes(po.status)
    ).length;
    const pendingTransfers = data.transfers.filter((t) =>
      ['Requested', 'Approved', 'Dispatched — Demo', 'In Transit — Demo'].includes(t.status)
    ).length;

    // Chart data grouped by day
    const dayMap = new Map<string, { label: string; retail: number; custom: number; wholesale: number; collections: number }>();
    const days = rangeDays === 1 ? 1 : rangeDays;
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      dayMap.set(key, {
        label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
        retail: 0,
        custom: 0,
        wholesale: 0,
        collections: 0,
      });
    }
    for (const s of data.sales) {
      const row = dayMap.get(toDateKey(s.date));
      if (!row) continue;
      if (s.saleType === 'Custom Cake') row.custom += s.totalAmount;
      else if (s.saleType === 'Wholesale') row.wholesale += s.totalAmount;
      else row.retail += s.totalAmount;
    }
    for (const p of data.payments) {
      const row = dayMap.get(toDateKey(p.date));
      if (row) row.collections += p.amount;
    }
    const salesSeries = Array.from(dayMap.values());

    // Best-selling products
    const prodAgg = new Map<string, { id: string; name: string; image: string; units: number; revenue: number; cost: number }>();
    for (const s of data.sales) {
      for (const it of s.items) {
        const cur = prodAgg.get(it.productId) ?? {
          id: it.productId,
          name: it.productName,
          image: data.products.find((p) => p.id === it.productId)?.imageUrl ?? '',
          units: 0,
          revenue: 0,
          cost: 0,
        };
        cur.units += it.quantity;
        cur.revenue += it.lineTotal;
        cur.cost += it.unitCost * it.quantity;
        prodAgg.set(it.productId, cur);
      }
    }
    const bestSellers = Array.from(prodAgg.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 6);

    // Production board counts
    const prodBoard = [
      { label: 'Planned Batches', status: 'Planned', count: data.productionOrders.filter((p) => p.status === 'Planned').length },
      { label: 'Ingredients Reserved', status: 'Materials Reserved', count: data.productionOrders.filter((p) => p.status === 'Materials Reserved').length },
      { label: 'In Production', status: 'In Production', count: data.productionOrders.filter((p) => p.status === 'In Production').length },
      { label: 'Output Recorded', status: 'Output Recorded', count: data.productionOrders.filter((p) => p.status === 'Output Recorded').length },
      { label: 'Review Pending', status: 'Documentation Review Pending', count: data.productionOrders.filter((p) => p.status === 'Documentation Review Pending').length },
      { label: 'Stock Received', status: 'Finished Stock Received', count: data.productionOrders.filter((p) => p.status === 'Finished Stock Received' || p.status === 'Completed').length },
    ];

    // Wastage by category chart
    const wasteMap = new Map<string, number>();
    for (const w of data.wastage) {
      wasteMap.set(w.category, (wasteMap.get(w.category) ?? 0) + w.totalCost);
    }
    const wasteSeries = Array.from(wasteMap.entries())
      .map(([category, cost]) => ({ category: category.replace('Recorded ', ''), cost }))
      .sort((a, b) => b.cost - a.cost)
      .slice(0, 6);

    return {
      todaySalesCount: todaySales.length,
      todaySalesTotal,
      avgBill,
      unitsSoldToday,
      todayOutput,
      pendingProd,
      upcomingCakes,
      lowIngredients,
      lowPackaging,
      expiringSoon,
      expiredBatches,
      wasteValue,
      todayCollections,
      estGrossProfit,
      pendingPOs,
      pendingTransfers,
      salesSeries,
      bestSellers,
      prodBoard,
      wasteSeries,
      activity: data.activity,
    };
  }, [data, rangeDays]);

  if (!metrics) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-surface-secondary" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-xl bg-surface-secondary" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Bakery Management Dashboard"
        description="Live operational snapshot across retail POS, central kitchen production, custom cakes, inventory health, and finances."
        actions={
          <>
            <button
              type="button"
              onClick={() => navigate('/pos')}
              className="inline-flex items-center gap-2 rounded-lg bg-primary-bakery px-4 py-2 text-sm font-semibold text-white cursor-pointer"
            >
              <ShoppingCart className="h-4 w-4" /> Open POS Billing
            </button>
            <button
              type="button"
              onClick={() => navigate('/custom-cakes')}
              className="inline-flex items-center gap-2 rounded-lg border border-app bg-surface px-3.5 py-2 text-sm font-medium text-app hover:bg-surface-secondary cursor-pointer"
            >
              <Cake className="h-4 w-4 text-primary-bakery" /> Custom Cakes
            </button>
          </>
        }
      />

      {/* A. 12 Core Business KPIs */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-3.5">
        <KpiCard
          label="Today's Sales"
          value={formatCurrency(metrics.todaySalesTotal)}
          sublabel={`${metrics.todaySalesCount} retail/order bills`}
          icon={<Receipt className="h-4 w-4" />}
          tone="success"
          onClick={() => navigate('/sales')}
        />
        <KpiCard
          label="Today's Orders"
          value={metrics.todaySalesCount}
          sublabel={`Avg bill ${formatCurrency(metrics.avgBill)}`}
          icon={<ShoppingBag className="h-4 w-4" />}
          onClick={() => navigate('/sales')}
        />
        <KpiCard
          label="Products Sold Today"
          value={metrics.unitsSoldToday}
          sublabel="Total units across bills"
          icon={<TrendingUp className="h-4 w-4" />}
          tone="info"
          onClick={() => navigate('/reports?tab=sales')}
        />
        <KpiCard
          label="Estimated Gross Profit"
          value={formatCurrency(metrics.estGrossProfit)}
          sublabel="Based on recorded unit costs"
          icon={<Coins className="h-4 w-4" />}
          tone="caramel"
          onClick={() => navigate('/profitability')}
        />
        <KpiCard
          label="Today's Collections"
          value={formatCurrency(metrics.todayCollections)}
          sublabel="Demo payments received"
          icon={<Coins className="h-4 w-4" />}
          tone="success"
          onClick={() => navigate('/payments')}
        />
        <KpiCard
          label="Today's Production Output"
          value={`${metrics.todayOutput} units`}
          sublabel="Acceptable recorded batch output"
          icon={<Factory className="h-4 w-4" />}
          tone="info"
          onClick={() => navigate('/production-batches')}
        />
        <KpiCard
          label="Pending Production Orders"
          value={metrics.pendingProd}
          sublabel="Active kitchen queue"
          icon={<ChefHat className="h-4 w-4" />}
          tone="caramel"
          onClick={() => navigate('/production-orders')}
        />
        <KpiCard
          label="Upcoming Custom Cakes"
          value={metrics.upcomingCakes.length}
          sublabel="Scheduled & decorating"
          icon={<Cake className="h-4 w-4" />}
          onClick={() => navigate('/custom-cakes')}
        />
        <KpiCard
          label="Raw Material Low Stock"
          value={metrics.lowIngredients.length}
          sublabel={`${metrics.lowPackaging.length} packaging low`}
          icon={<Wheat className="h-4 w-4" />}
          tone="warning"
          onClick={() => navigate('/low-stock')}
        />
        <KpiCard
          label="Approaching Expiry"
          value={metrics.expiringSoon.length}
          sublabel={`${metrics.expiredBatches.length} recorded expired`}
          icon={<CalendarClock className="h-4 w-4" />}
          tone="danger"
          onClick={() => navigate('/expiry-monitoring')}
        />
        <KpiCard
          label="Recorded Wastage Value"
          value={formatCurrencyCompact(metrics.wasteValue)}
          sublabel="Cumulative demo log"
          icon={<AlertTriangle className="h-4 w-4" />}
          tone="danger"
          onClick={() => navigate('/wastage')}
        />
        <KpiCard
          label="Pending POs / Transfers"
          value={`${metrics.pendingPOs} / ${metrics.pendingTransfers}`}
          sublabel="Procurement & branch moves"
          icon={<PackageCheck className="h-4 w-4" />}
          onClick={() => navigate('/purchase-orders')}
        />
      </div>

      {/* B. Sales Performance Chart & C. Production Board */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="bakery-card p-5 xl:col-span-2">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="font-heading text-lg font-semibold text-app">Sales Performance</h2>
              <p className="text-xs text-app-secondary">
                Retail vs Custom Cake vs Wholesale sales and recorded collections
              </p>
            </div>
            <div className="inline-flex rounded-lg border border-app bg-surface-secondary p-0.5 text-xs">
              {[
                { label: 'Today', val: 1 },
                { label: '7D', val: 7 },
                { label: '30D', val: 30 },
                { label: '90D', val: 90 },
              ].map((opt) => (
                <button
                  key={opt.val}
                  type="button"
                  onClick={() => setRangeDays(opt.val)}
                  className={`rounded-md px-2.5 py-1 font-medium cursor-pointer ${
                    rangeDays === opt.val
                      ? 'bg-primary-bakery text-white'
                      : 'text-app-secondary hover:text-app'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="h-[290px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.salesSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: 10,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="retail" name="Retail" stroke="#a64b29" fill="#a64b29" fillOpacity={0.18} />
                <Area type="monotone" dataKey="custom" name="Custom Cake" stroke="#d8a35d" fill="#d8a35d" fillOpacity={0.22} />
                <Area type="monotone" dataKey="wholesale" name="Wholesale" stroke="#3b72a5" fill="#3b72a5" fillOpacity={0.15} />
                <Area type="monotone" dataKey="collections" name="Collections" stroke="#27805b" fill="none" strokeDasharray="4 4" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* C. Production Board */}
        <div className="bakery-card p-5 flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-heading text-lg font-semibold text-app">Production Board</h2>
              <p className="text-xs text-app-secondary">Batch lifecycle status counts</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/production-orders')}
              className="text-xs font-medium text-primary-bakery hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              View All <ArrowRight className="h-3 w-3" />
            </button>
          </div>
          <div className="space-y-2.5 flex-1">
            {metrics.prodBoard.map((row) => (
              <button
                key={row.status}
                type="button"
                onClick={() => navigate('/production-orders')}
                className="flex w-full items-center justify-between rounded-lg border border-app bg-app px-3.5 py-2.5 hover:border-[var(--color-primary)] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2.5">
                  <StatusBadge status={row.status} />
                </div>
                <span className="font-heading text-lg font-bold tabular-nums text-app">
                  {row.count}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* D. Best-selling Products & E. Custom Cake Schedule */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="bakery-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-semibold text-app">Best-Selling Products</h2>
            <button
              type="button"
              onClick={() => navigate('/products')}
              className="text-xs font-medium text-primary-bakery hover:underline cursor-pointer"
            >
              Catalogue →
            </button>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {metrics.bestSellers.map((p) => {
              const margin = p.revenue > 0 ? ((p.revenue - p.cost) / p.revenue) * 100 : 0;
              return (
                <div key={p.id} className="flex items-center gap-3 py-2.5">
                  {p.image && (
                    <img
                      src={p.image}
                      alt={p.name}
                      className="h-11 w-14 rounded-lg object-cover border border-app shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold text-app">{p.name}</div>
                    <div className="text-xs text-app-secondary tabular-nums">
                      {p.units} units sold • Margin {margin.toFixed(1)}%
                    </div>
                  </div>
                  <div className="text-right tabular-nums">
                    <div className="text-sm font-bold text-app">{formatCurrency(p.revenue)}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-heading text-lg font-semibold text-app">Upcoming Custom Cakes</h2>
            <button
              type="button"
              onClick={() => navigate('/cake-calendar')}
              className="text-xs font-medium text-primary-bakery hover:underline cursor-pointer"
            >
              Calendar →
            </button>
          </div>
          <div className="space-y-2.5">
            {metrics.upcomingCakes.slice(0, 5).map((c) => (
              <div
                key={c.id}
                onClick={() => navigate('/custom-cakes')}
                className="flex items-center justify-between gap-3 rounded-lg border border-app p-3 hover:bg-surface-secondary/50 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div
                    className="h-9 w-9 rounded-lg flex items-center justify-center text-white shrink-0"
                    style={{ backgroundColor: c.designColor }}
                  >
                    <Cake className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-app">
                      {c.orderNumber} • {c.occasion} ({c.weightKg} kg)
                    </div>
                    <div className="truncate text-xs text-app-secondary">
                      {c.customerName} • Due {formatDate(c.deliveryDate)} {c.requiredTime}
                    </div>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <StatusBadge status={c.status} />
                  <div className="mt-1 text-[11px] font-medium tabular-nums text-app-secondary">
                    Bal: {formatCurrency(c.balanceAmount)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* F. Inventory Attention, G. Wastage Analytics, H. Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="bakery-card p-5">
          <h2 className="font-heading text-lg font-semibold text-app mb-3">Inventory Attention</h2>
          <div className="space-y-2.5 text-sm">
            <button
              type="button"
              onClick={() => navigate('/ingredients')}
              className="flex w-full items-center justify-between rounded-lg bg-surface-secondary/60 px-3 py-2.5 hover:bg-surface-secondary cursor-pointer"
            >
              <span>Low Raw Materials</span>
              <span className="font-bold tabular-nums text-[#b7791f]">{metrics.lowIngredients.length}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/packaging')}
              className="flex w-full items-center justify-between rounded-lg bg-surface-secondary/60 px-3 py-2.5 hover:bg-surface-secondary cursor-pointer"
            >
              <span>Low Packaging Stock</span>
              <span className="font-bold tabular-nums text-[#b7791f]">{metrics.lowPackaging.length}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/expiry-monitoring')}
              className="flex w-full items-center justify-between rounded-lg bg-surface-secondary/60 px-3 py-2.5 hover:bg-surface-secondary cursor-pointer"
            >
              <span>Approaching Expiry</span>
              <span className="font-bold tabular-nums text-[#b7791f]">{metrics.expiringSoon.length}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/expiry-monitoring')}
              className="flex w-full items-center justify-between rounded-lg bg-surface-secondary/60 px-3 py-2.5 hover:bg-surface-secondary cursor-pointer"
            >
              <span>Recorded Expired Batches</span>
              <span className="font-bold tabular-nums text-[#c24148]">{metrics.expiredBatches.length}</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/stock-transfers')}
              className="flex w-full items-center justify-between rounded-lg bg-surface-secondary/60 px-3 py-2.5 hover:bg-surface-secondary cursor-pointer"
            >
              <span>Active Stock Transfers</span>
              <span className="font-bold tabular-nums text-[#3b72a5]">{metrics.pendingTransfers}</span>
            </button>
          </div>
        </div>

        <div className="bakery-card p-5">
          <h2 className="font-heading text-lg font-semibold text-app mb-3">Wastage by Category</h2>
          <div className="h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.wasteSeries} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis type="number" tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }} />
                <YAxis
                  type="category"
                  dataKey="category"
                  width={105}
                  tick={{ fontSize: 10, fill: 'var(--color-text-secondary)' }}
                />
                <Tooltip formatter={(v: number) => formatCurrency(v)} />
                <Bar dataKey="cost" name="Wastage Cost" fill="#c24148" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bakery-card p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-lg font-semibold text-app">Recent Activity</h2>
            <button
              type="button"
              onClick={() => navigate('/activity')}
              className="text-xs font-medium text-primary-bakery hover:underline cursor-pointer"
            >
              All →
            </button>
          </div>
          <div className="space-y-3">
            {metrics.activity.slice(0, 5).map((log) => (
              <div key={log.id} className="flex items-start gap-2.5 text-xs">
                <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary-bakery" />
                <div className="min-w-0 flex-1">
                  <div className="font-medium text-app">
                    {log.action} <span className="text-app-muted">• {log.recordRef}</span>
                  </div>
                  <div className="truncate text-app-secondary">{log.description}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
