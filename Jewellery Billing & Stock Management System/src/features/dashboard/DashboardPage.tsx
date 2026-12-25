import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  ShoppingBag,
  Gem,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  IndianRupee,
  AlertTriangle,
  PenTool,
  Wrench,
  Barcode,
  Landmark,
  RefreshCw,
  ArrowRight,
  Download,
  Scale,
} from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatINRCompact, formatGrams, formatCarats, formatDate } from '@/utils/format';
import { exportToCSV } from '@/utils/export';
import {
  PageHeader,
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  StatCard,
  Badge,
  Button,
  statusToBadgeTone,
} from '@/components/ui/primitives';
import { toast } from 'sonner';

const CHART_COLORS = ['#651D32', '#B58A43', '#275F9D', '#16734A', '#7754A1', '#226D87'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useUIStore((s) => s.selectedBranchId);
  const [rangeDays, setRangeDays] = useState(30);

  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const activeRates = useLiveQuery(() => db.metalRates.filter((r) => r.isActive).toArray(), [], []);
  const allItems = useLiveQuery(() => db.jewelleryItems.toArray(), [], []);
  const gemstones = useLiveQuery(() => db.gemstoneLots.toArray(), [], []);
  const allInvoices = useLiveQuery(() => db.salesInvoices.toArray(), [], []);
  const allPayments = useLiveQuery(() => db.payments.toArray(), [], []);
  const allExpenses = useLiveQuery(() => db.expenses.toArray(), [], []);
  const customOrders = useLiveQuery(() => db.customOrders.toArray(), [], []);
  const repairs = useLiveQuery(() => db.repairOrders.toArray(), [], []);
  const approvals = useLiveQuery(() => db.discountApprovals.toArray(), [], []);
  const exchanges = useLiveQuery(() => db.goldExchanges.toArray(), [], []);
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), [], []);
  const categories = useLiveQuery(() => db.categories.toArray(), [], []);

  const scopedInvoices = useMemo(
    () => (branchId === 'ALL' ? allInvoices : allInvoices.filter((i) => i.branchId === branchId)),
    [allInvoices, branchId]
  );
  const scopedItems = useMemo(
    () => (branchId === 'ALL' ? allItems : allItems.filter((i) => i.branchId === branchId)),
    [allItems, branchId]
  );
  const scopedPayments = useMemo(
    () => (branchId === 'ALL' ? allPayments : allPayments.filter((p) => p.branchId === branchId)),
    [allPayments, branchId]
  );
  const scopedExpenses = useMemo(
    () => (branchId === 'ALL' ? allExpenses : allExpenses.filter((e) => e.branchId === branchId)),
    [allExpenses, branchId]
  );

  const todayStr = new Date().toISOString().slice(0, 10);

  // KPI calculations strictly derived from database records
  const kpis = useMemo(() => {
    const todayInvs = scopedInvoices.filter(
      (i) => i.billingDate.slice(0, 10) === todayStr && i.invoiceStatus !== 'VOIDED'
    );
    const todayNetSales = todayInvs.reduce((s, i) => s + i.taxableAmountPaise, 0);
    const todayCost = todayInvs.reduce((s, i) => s + i.totalAcquisitionCostPaise, 0);
    const todayCollections = scopedPayments
      .filter((p) => p.direction === 'IN' && p.paymentDate.slice(0, 10) === todayStr)
      .reduce((s, p) => s + p.amountPaise, 0);
    const outstandingReceivables = scopedInvoices
      .filter((i) => i.invoiceStatus !== 'VOIDED')
      .reduce((s, i) => s + i.outstandingPaise, 0);
    const todayExpenses = scopedExpenses
      .filter((e) => e.expenseDate.slice(0, 10) === todayStr && e.status !== 'REVERSED')
      .reduce((s, e) => s + e.amountPaise, 0);

    return {
      todayNetSales,
      todayInvoiceCount: todayInvs.length,
      todayCollections,
      grossProfitEstimate: todayNetSales - todayCost,
      outstandingReceivables,
      todayExpenses,
    };
  }, [scopedInvoices, scopedPayments, scopedExpenses, todayStr]);

  // Weight-based precious metal inventory summary
  const stockSummary = useMemo(() => {
    const avail = scopedItems.filter((i) => i.status === 'AVAILABLE');
    const goldNetMg = avail.filter((i) => i.metal === 'GOLD').reduce((s, i) => s + i.netWeightMg, 0);
    const silverNetMg = avail.filter((i) => i.metal === 'SILVER').reduce((s, i) => s + i.netWeightMg, 0);
    const platinumNetMg = avail.filter((i) => i.metal === 'PLATINUM').reduce((s, i) => s + i.netWeightMg, 0);
    const reservedCount = scopedItems.filter((i) => i.status === 'RESERVED').length;
    const acqValue = scopedItems
      .filter((i) => ['AVAILABLE', 'RESERVED', 'IN_TRANSIT', 'DAMAGED'].includes(i.status))
      .reduce((s, i) => s + i.acquisitionCostPaise, 0);
    const diamondMct = gemstones
      .filter((g) => (branchId === 'ALL' || g.branchId === branchId) && g.classification === 'DIAMOND')
      .reduce((s, g) => s + g.caratMct, 0);
    return { goldNetMg, silverNetMg, platinumNetMg, reservedCount, acqValue, diamondMct };
  }, [scopedItems, gemstones, branchId]);

  // Sales & Gross Margin trend chart
  const salesTrendData = useMemo(() => {
    const cutoff = Date.now() - rangeDays * 86400000;
    const bucket = new Map<string, { date: string; sales: number; margin: number }>();
    scopedInvoices
      .filter((i) => i.invoiceStatus !== 'VOIDED' && new Date(i.billingDate).getTime() >= cutoff)
      .forEach((inv) => {
        const key = inv.billingDate.slice(5, 10);
        const existing = bucket.get(key) ?? { date: key, sales: 0, margin: 0 };
        existing.sales += Math.round(inv.taxableAmountPaise / 100);
        existing.margin += Math.round((inv.taxableAmountPaise - inv.totalAcquisitionCostPaise) / 100);
        bucket.set(key, existing);
      });
    return Array.from(bucket.values()).sort((a, b) => a.date.localeCompare(b.date)).slice(-14);
  }, [scopedInvoices, rangeDays]);

  // Category-wise sales chart
  const categorySalesData = useMemo(() => {
    const map = new Map<string, number>();
    scopedInvoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        map.set(l.categoryName, (map.get(l.categoryName) ?? 0) + Math.round(l.taxableAmountPaise / 100));
      });
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [scopedInvoices]);

  // Payment mode distribution
  const paymentModeData = useMemo(() => {
    const map = new Map<string, number>();
    scopedPayments
      .filter((p) => p.direction === 'IN')
      .forEach((p) => map.set(p.method, (map.get(p.method) ?? 0) + Math.round(p.amountPaise / 100)));
    return Array.from(map.entries()).map(([name, value]) => ({ name: name.replace('_', ' '), value }));
  }, [scopedPayments]);

  // Branch comparison
  const branchCompData = useMemo(() => {
    return branches.map((b) => ({
      name: b.shortName,
      revenue: Math.round(
        allInvoices
          .filter((i) => i.branchId === b.id && i.invoiceStatus !== 'VOIDED')
          .reduce((s, i) => s + i.taxableAmountPaise, 0) / 100
      ),
    }));
  }, [branches, allInvoices]);

  const orderedRates = useMemo(() => {
    const order = ['pur-g24', 'pur-g22', 'pur-g18', 'pur-g14', 'pur-s999', 'pur-s925'];
    return order
      .map((id) => activeRates.find((r) => r.purityId === id))
      .filter((r): r is NonNullable<typeof r> => Boolean(r));
  }, [activeRates]);

  const recentInvoices = useMemo(
    () =>
      [...scopedInvoices]
        .sort((a, b) => b.billingDate.localeCompare(a.billingDate))
        .slice(0, 6),
    [scopedInvoices]
  );

  const pendingApprovals = approvals.filter((a) => a.status === 'PENDING');
  const readyRepairs = repairs.filter((r) => r.status === 'READY_FOR_COLLECTION');
  const pendingGRNs = grns.filter((g) => g.status !== 'STOCK_REGISTERED');
  const activeOrders = customOrders.filter((o) => !['DELIVERED', 'CLOSED', 'CANCELLED'].includes(o.stage));
  const selectedBranchName =
    branchId === 'ALL' ? 'All Branches (Consolidated)' : branches.find((b) => b.id === branchId)?.name ?? 'Showroom';

  const handleDownloadSummary = () => {
    exportToCSV(
      'poeage-showroom-summary',
      ['Metric', 'Value'],
      [
        ['Branch Scope', selectedBranchName],
        ["Today's Net Sales", formatINR(kpis.todayNetSales)],
        ["Today's Invoice Count", kpis.todayInvoiceCount],
        ['Customer Collections', formatINR(kpis.todayCollections)],
        ['Gross Profit Estimate', formatINR(kpis.grossProfitEstimate)],
        ['Outstanding Receivables', formatINR(kpis.outstandingReceivables)],
        ['Gold Available (Net)', formatGrams(stockSummary.goldNetMg)],
        ['Silver Available (Net)', formatGrams(stockSummary.silverNetMg)],
        ['Diamond Stock', formatCarats(stockSummary.diamondMct)],
      ]
    );
    toast.success('Showroom summary downloaded.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Showroom Overview"
        subtitle={`${selectedBranchName} • ${formatDate(new Date().toISOString())}`}
        badge={<Badge tone="gold">Live Local Calculations</Badge>}
        actions={
          <>
            <select
              aria-label="Date range filter"
              value={rangeDays}
              onChange={(e) => setRangeDays(Number(e.target.value))}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
            >
              <option value={7}>Last 7 Days</option>
              <option value={30}>Last 30 Days</option>
              <option value={90}>Last 90 Days</option>
            </select>
            <Button variant="outline" size="sm" onClick={handleDownloadSummary}>
              <Download className="h-3.5 w-3.5" /> Summary
            </Button>
            <Button size="sm" onClick={() => navigate('/pos')}>
              <ShoppingBag className="h-3.5 w-3.5" /> New Sale
            </Button>
          </>
        }
      />

      {/* Demo Metal-Rate Board */}
      <Card className="border-gold/30 bg-gradient-to-r from-card via-champagne/40 to-card overflow-hidden">
        <div className="px-4 py-2.5 border-b border-border/70 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-gold" />
            <span className="font-heading text-xs font-bold uppercase tracking-wider text-foreground">
              Demo Metal Rates
            </span>
            <span className="text-[11px] text-muted-foreground">
              (Illustrative locally configured rates — not live market prices)
            </span>
          </div>
          <Button variant="ghost" size="sm" onClick={() => navigate('/metal-rates')}>
            Manage Rates <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 divide-y sm:divide-y-0 sm:divide-x divide-border/70">
          {orderedRates.map((rate) => {
            const diff = rate.ratePerGramPaise - rate.previousRatePerGramPaise;
            const isUp = diff >= 0;
            return (
              <div key={rate.id} className="px-4 py-3">
                <div className="text-[11px] font-semibold text-muted-foreground">
                  {rate.metal === 'GOLD' ? `Gold ${rate.purityLabel.split(' ')[0]}` : `Silver ${rate.fineness}`}
                </div>
                <div className="mt-1 font-heading text-lg font-bold text-foreground tabular-nums">
                  {formatINR(rate.ratePerGramPaise, false)}
                  <span className="text-[11px] font-normal text-muted-foreground">/g</span>
                </div>
                <div
                  className={`mt-0.5 inline-flex items-center gap-1 text-[11px] font-medium tabular-nums ${
                    isUp ? 'text-[var(--poeage-success)]' : 'text-[var(--poeage-danger)]'
                  }`}
                >
                  {isUp ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                  {isUp ? '+' : ''}
                  {formatINR(diff, false)}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Financial KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <StatCard
          label="Today's Net Sales"
          value={formatINRCompact(kpis.todayNetSales)}
          sublabel={`${kpis.todayInvoiceCount} invoice(s) today`}
          tone="primary"
          icon={<Receipt className="h-4 w-4 text-primary" />}
          onClick={() => navigate('/sales')}
        />
        <StatCard
          label="Today's Invoices"
          value={String(kpis.todayInvoiceCount)}
          sublabel="Click to view register"
          tone="default"
          icon={<ShoppingBag className="h-4 w-4" />}
          onClick={() => navigate('/sales')}
        />
        <StatCard
          label="Customer Collections"
          value={formatINRCompact(kpis.todayCollections)}
          sublabel="Cash & digital receipts"
          tone="success"
          icon={<Wallet className="h-4 w-4 text-[var(--poeage-success)]" />}
          onClick={() => navigate('/payments')}
        />
        <StatCard
          label="Gross Profit Estimate"
          value={formatINRCompact(kpis.grossProfitEstimate)}
          sublabel="Before op. expenses"
          tone="gold"
          icon={<TrendingUp className="h-4 w-4 text-gold" />}
          onClick={() => navigate('/reports/profitability')}
        />
        <StatCard
          label="Outstanding Receivables"
          value={formatINRCompact(kpis.outstandingReceivables)}
          sublabel="Customer dues"
          tone="warning"
          icon={<IndianRupee className="h-4 w-4 text-[var(--poeage-warning)]" />}
          onClick={() => navigate('/receivables')}
        />
        <StatCard
          label="Today's Expenses"
          value={formatINRCompact(kpis.todayExpenses)}
          sublabel="Operating expenses"
          tone="danger"
          icon={<Landmark className="h-4 w-4 text-[var(--poeage-danger)]" />}
          onClick={() => navigate('/expenses')}
        />
      </div>

      {/* Precious Metal Stock Summary */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Scale className="h-4 w-4 text-gold" />
            Precious Metal &amp; Gemstone Stock Summary
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('/inventory')}>
            Open Inventory <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 py-4">
          <div>
            <div className="text-[11px] text-muted-foreground">Gold Available (Net)</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-foreground">
              {formatGrams(stockSummary.goldNetMg)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Silver Available (Net)</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-foreground">
              {formatGrams(stockSummary.silverNetMg)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Platinum Available</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-foreground">
              {formatGrams(stockSummary.platinumNetMg)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Loose Diamonds</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-foreground">
              {formatCarats(stockSummary.diamondMct)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Reserved Pieces</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-[var(--poeage-reserved)]">
              {stockSummary.reservedCount} pcs
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Acquisition Value</div>
            <div className="text-lg font-bold font-heading tabular-nums mt-0.5 text-primary">
              {formatINRCompact(stockSummary.acqValue)}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'New Bill', icon: ShoppingBag, to: '/pos' },
          { label: 'Add Item', icon: Gem, to: '/inventory' },
          { label: 'Update Rate', icon: TrendingUp, to: '/metal-rates' },
          { label: 'Gold Exchange', icon: RefreshCw, to: '/gold-exchange' },
          { label: 'Custom Order', icon: PenTool, to: '/custom-orders' },
          { label: 'New Repair', icon: Wrench, to: '/repairs' },
          { label: 'Print Barcode', icon: Barcode, to: '/barcodes' },
          { label: 'Cash Counter', icon: Landmark, to: '/cash-counter' },
        ].map((act) => {
          const Icon = act.icon;
          return (
            <button
              key={act.to}
              onClick={() => navigate(act.to)}
              className="flex flex-col items-center justify-center gap-1.5 rounded-xl border border-border bg-card p-3 text-center hover:border-primary/40 hover:bg-champagne/60 transition-all shadow-card"
            >
              <Icon className="h-4 w-4 text-primary" />
              <span className="text-[11px] font-semibold text-foreground">{act.label}</span>
            </button>
          );
        })}
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Sales &amp; Gross Margin Trend (₹)</CardTitle>
            <span className="text-[11px] text-muted-foreground">Last {rangeDays} days</span>
          </CardHeader>
          <CardContent className="h-[260px] pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}k`} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Area type="monotone" dataKey="sales" name="Net Sales" stroke="#651D32" fill="#651D32" fillOpacity={0.14} strokeWidth={2} />
                <Area type="monotone" dataKey="margin" name="Gross Margin" stroke="#B58A43" fill="#B58A43" fillOpacity={0.16} strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Payment Modes</CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentModeData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {paymentModeData.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Top Categories by Sales (₹)</CardTitle>
          </CardHeader>
          <CardContent className="h-[230px] pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySalesData} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis type="number" tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(1)}L`} />
                <YAxis type="category" dataKey="name" width={115} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Bar dataKey="value" fill="#651D32" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Branch Revenue Comparison (₹)</CardTitle>
          </CardHeader>
          <CardContent className="h-[230px] pt-3">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchCompData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 10 }} tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Bar dataKey="revenue" fill="#B58A43" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Operational Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Recent Sales Invoices</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/sales')}>
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-secondary/50 border-b border-border text-muted-foreground">
                <tr>
                  <th className="py-2 px-4 text-left">Invoice #</th>
                  <th className="py-2 px-3 text-left">Customer</th>
                  <th className="py-2 px-3 text-left">Date</th>
                  <th className="py-2 px-3 text-right">Total</th>
                  <th className="py-2 px-4 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/70">
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-champagne/60 cursor-pointer" onClick={() => navigate('/sales')}>
                    <td className="py-2.5 px-4 font-semibold text-primary">{inv.invoiceNumber}</td>
                    <td className="py-2.5 px-3">{inv.customerName}</td>
                    <td className="py-2.5 px-3 text-muted-foreground">{formatDate(inv.billingDate)}</td>
                    <td className="py-2.5 px-3 text-right font-semibold tabular-nums">{formatINR(inv.invoiceTotalPaise)}</td>
                    <td className="py-2.5 px-4 text-right">
                      <Badge tone={statusToBadgeTone(inv.paymentStatus)}>{inv.paymentStatus.replace('_', ' ')}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <CardHeader className="py-3">
            <CardTitle className="text-sm">Operational Alerts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 py-3">
            {[
              { label: 'Pending Discount Approvals', count: pendingApprovals.length, to: '/sales', tone: 'danger' as const },
              { label: 'Repairs Ready for Collection', count: readyRepairs.length, to: '/repairs', tone: 'warning' as const },
              { label: 'Pending Goods Receipts', count: pendingGRNs.length, to: '/goods-receipts', tone: 'info' as const },
              { label: 'Active Custom Orders', count: activeOrders.length, to: '/custom-orders', tone: 'primary' as const },
              { label: 'Available Old Gold Credits', count: exchanges.filter((e) => e.availableCreditPaise > 0).length, to: '/gold-exchange', tone: 'gold' as const },
            ].map((item) => (
              <button
                key={item.label}
                onClick={() => navigate(item.to)}
                className="w-full flex items-center justify-between rounded-lg border border-border px-3 py-2.5 text-left hover:bg-champagne/60 transition-colors"
              >
                <span className="text-xs font-medium text-foreground flex items-center gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 text-muted-foreground" />
                  {item.label}
                </span>
                <Badge tone={item.tone} className="tabular-nums">{item.count}</Badge>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
