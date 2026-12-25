import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  AlertTriangle,
  Boxes,
  Calculator,
  CalendarClock,
  Cpu,
  Factory,
  Gauge,
  IndianRupee,
  PackageCheck,
  ShieldAlert,
  ShoppingCart,
  Siren,
  Wrench,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { computeWorkCentreCapacity } from '@/domain/production/productionEngine';
import { KpiCard, PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINRCompact, formatPercent, formatQty } from '@/utils/format';

const PIPELINE_COLORS: Record<string, string> = {
  Planned: '#64748B',
  Released: '#2563EB',
  'Material Pending': '#B45309',
  'In Progress': '#E47B28',
  'Quality Hold': '#7C3AED',
  Completed: '#15803D',
};

export function DashboardPage() {
  const navigate = useNavigate();
  const activePlantId = useAppStore((s) => s.activePlantId);

  const data = useLiveQuery(async () => {
    const [
      salesOrders,
      productionOrders,
      jobCards,
      workCentres,
      machines,
      inventoryBalances,
      ncrs,
      breakdowns,
      invoices,
      expenses,
      inspections,
      payments,
    ] = await Promise.all([
      db.salesOrders.toArray(),
      db.productionOrders.toArray(),
      db.jobCards.toArray(),
      db.workCentres.toArray(),
      db.machines.toArray(),
      db.inventoryBalances.toArray(),
      db.ncrs.toArray(),
      db.breakdowns.toArray(),
      db.invoices.toArray(),
      db.expenses.toArray(),
      db.qualityInspections.toArray(),
      db.customerPayments.toArray(),
    ]);
    return {
      salesOrders,
      productionOrders,
      jobCards,
      workCentres,
      machines,
      inventoryBalances,
      ncrs,
      breakdowns,
      invoices,
      expenses,
      inspections,
      payments,
    };
  }, []);

  const metrics = useMemo(() => {
    if (!data) return null;
    const plantFilter = <T extends { plantId?: string }>(arr: T[]) =>
      activePlantId === 'all' ? arr : arr.filter((x) => !x.plantId || x.plantId === activePlantId);

    const sos = plantFilter(data.salesOrders);
    const pos = plantFilter(data.productionOrders);
    const wcs = plantFilter(data.workCentres);
    const mchs = plantFilter(data.machines);

    const openSalesOrders = sos.filter((s) => !['Completed', 'Cancelled', 'Dispatched'].includes(s.status)).length;
    const plannedPOs = pos.filter((p) => ['Draft', 'Planned'].includes(p.status)).length;
    const activePOs = pos.filter((p) => ['Released', 'Scheduled', 'In Progress', 'Partially Completed'].includes(p.status)).length;
    const plannedOutput = pos.reduce((s, p) => s + p.plannedQty, 0);
    const acceptedOutput = pos.reduce((s, p) => s + p.acceptedQty, 0);
    const wipValuePaise = pos
      .filter((p) => !['Completed', 'Closed', 'Cancelled'].includes(p.status))
      .reduce((s, p) => s + p.actualMaterialCostPaise + p.actualLabourCostPaise + p.actualMachineCostPaise, 0);

    const capacity = computeWorkCentreCapacity(wcs, data.jobCards, data.breakdowns, 7);
    const avgUtil = capacity.length
      ? Math.round((capacity.reduce((s, c) => s + Math.min(140, c.utilizationPercent), 0) / capacity.length) * 10) / 10
      : 0;

    const openHolds = data.ncrs.filter((n) => ['Open', 'Under Review', 'Disposition Pending'].includes(n.status)).length;
    const materialShortageOrders = pos.filter((p) => p.status === 'Material Pending').length;
    const machinesMaint = mchs.filter((m) => ['Planned Maintenance', 'Breakdown Reported'].includes(m.status)).length;

    const fgReady = data.inventoryBalances
      .filter((b) => b.itemType === 'product')
      .reduce((s, b) => s + Math.max(0, b.onHandQty - b.reservedQty - b.qualityHoldQty), 0);

    const invoicedRevenue = data.invoices.reduce((s, i) => s + i.totalPaise, 0);
    const collections = data.payments.filter((p) => p.status === 'Posted').reduce((s, p) => s + p.amountPaise, 0);
    const postedExpenses = data.expenses.filter((e) => e.approvalStatus === 'Posted').reduce((s, e) => s + e.amountPaise, 0);

    // Charts data
    const planVsActual = pos.slice(0, 8).map((p) => ({
      name: p.orderNumber.replace('Poeage-', ''),
      Planned: p.plannedQty,
      Accepted: p.acceptedQty,
    }));

    const pipelineCounts = ['Planned', 'Released', 'Material Pending', 'In Progress', 'Quality Hold', 'Completed'].map((st) => ({
      name: st,
      value: pos.filter((p) => p.status === st).length,
    }));

    const lowStockMaterials = data.inventoryBalances
      .filter((b) => b.itemType === 'material')
      .map((b) => ({
        ...b,
        available: Math.max(0, b.onHandQty - b.reservedQty - b.qualityHoldQty),
      }))
      .filter((b) => b.available <= b.reorderLevel)
      .slice(0, 6);

    const activeJobs = data.jobCards
      .filter((jc) => ['In Progress', 'Quality Hold', 'Awaiting Material', 'Scheduled'].includes(jc.status))
      .slice(0, 6);

    const qaSummary = {
      accepted: data.inspections.reduce((s, i) => s + i.acceptedQty, 0),
      rework: data.inspections.reduce((s, i) => s + i.reworkQty, 0),
      rejected: data.inspections.reduce((s, i) => s + i.rejectedQty, 0),
      holds: data.inspections.reduce((s, i) => s + i.heldQty, 0),
    };

    const financeChart = [
      { label: 'Invoiced Revenue', amount: Math.round(invoicedRevenue / 100) },
      { label: 'Collections', amount: Math.round(collections / 100) },
      { label: 'Recorded Costs', amount: Math.round((postedExpenses + wipValuePaise) / 100) },
    ];

    return {
      openSalesOrders,
      plannedPOs,
      activePOs,
      plannedOutput,
      acceptedOutput,
      wipValuePaise,
      avgUtil,
      openHolds,
      materialShortageOrders,
      machinesMaint,
      fgReady,
      invoicedRevenue,
      collections,
      capacity,
      planVsActual,
      pipelineCounts,
      lowStockMaterials,
      activeJobs,
      qaSummary,
      financeChart,
      openBreakdowns: data.breakdowns.filter((b) => !['Closed', 'Recorded Restored'].includes(b.status)),
    };
  }, [data, activePlantId]);

  if (!metrics) {
    return (
      <div className="flex h-64 items-center justify-center text-xs text-muted-foreground">
        Loading Manufacturing Control Tower...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Manufacturing Control Tower"
        subtitle="Real-time local overview of sales demand, production execution, capacity, materials, quality, maintenance, and manufacturing costs."
        badge="LIVE LOCAL DB"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/mrp')}>
              <Cpu className="h-3.5 w-3.5" /> Run MRP
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/production-schedule')}>
              <CalendarClock className="h-3.5 w-3.5" /> Schedule
            </Button>
            <Button variant="accent" size="sm" onClick={() => navigate('/production-orders')}>
              <Factory className="h-3.5 w-3.5" /> New Production Order
            </Button>
          </>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex flex-wrap gap-1.5 rounded-lg border border-border bg-card px-3 py-2">
        {[
          ['Sales Order', '/sales-orders'],
          ['Create BOM', '/bom'],
          ['Issue Material', '/material-issues'],
          ['Quality Inspection', '/quality/in-process'],
          ['Log Breakdown', '/breakdowns'],
          ['Purchase Order', '/purchase-orders'],
          ['Production Costing', '/production-costing'],
          ['Reports Center', '/reports'],
        ].map(([label, path]) => (
          <button
            key={path}
            type="button"
            onClick={() => navigate(path)}
            className="rounded-md border border-border bg-secondary/50 px-2.5 py-1 text-[11px] font-medium text-foreground hover:border-primary/50 hover:bg-secondary transition-colors"
          >
            {label}
          </button>
        ))}
      </div>

      {/* 12 Live KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <KpiCard label="Open Sales Orders" value={metrics.openSalesOrders} subtext="Active demand" icon={<ShoppingCart className="h-4 w-4" />} tone="blue" onClick={() => navigate('/sales-orders')} />
        <KpiCard label="Planned Orders" value={metrics.plannedPOs} subtext="Awaiting release" icon={<CalendarClock className="h-4 w-4" />} tone="slate" onClick={() => navigate('/production-orders')} />
        <KpiCard label="Active Production" value={metrics.activePOs} subtext="In shop execution" icon={<Factory className="h-4 w-4" />} tone="orange" onClick={() => navigate('/production-orders')} />
        <KpiCard label="Planned Output" value={formatQty(metrics.plannedOutput)} subtext="Total units planned" icon={<Activity className="h-4 w-4" />} tone="blue" onClick={() => navigate('/production-progress')} />
        <KpiCard label="Accepted Output" value={formatQty(metrics.acceptedOutput)} subtext="Recorded accepted qty" icon={<PackageCheck className="h-4 w-4" />} tone="green" onClick={() => navigate('/production-progress')} />
        <KpiCard label="WIP Valuation" value={formatINRCompact(metrics.wipValuePaise)} subtext="Active order cost" icon={<Calculator className="h-4 w-4" />} tone="blue" onClick={() => navigate('/wip')} />
        <KpiCard label="Avg WC Utilization" value={formatPercent(metrics.avgUtil)} subtext="7-day planned load" icon={<Gauge className="h-4 w-4" />} tone={metrics.avgUtil > 95 ? 'red' : 'orange'} onClick={() => navigate('/capacity-planning')} />
        <KpiCard label="Open Quality Holds" value={metrics.openHolds} subtext="NCR awaiting review" icon={<ShieldAlert className="h-4 w-4" />} tone="violet" onClick={() => navigate('/quality/ncr')} />
        <KpiCard label="Material Shortages" value={metrics.lowStockMaterials.length} subtext="Below reorder level" icon={<AlertTriangle className="h-4 w-4" />} tone="red" onClick={() => navigate('/mrp')} />
        <KpiCard label="Machines Under Maint." value={metrics.machinesMaint} subtext="Recorded manual state" icon={<Wrench className="h-4 w-4" />} tone="orange" onClick={() => navigate('/machines')} />
        <KpiCard label="FG Ready to Dispatch" value={formatQty(metrics.fgReady)} subtext="Available accepted" icon={<Boxes className="h-4 w-4" />} tone="green" onClick={() => navigate('/dispatch')} />
        <KpiCard label="Invoiced Revenue" value={formatINRCompact(metrics.invoicedRevenue)} subtext={`Collected: ${formatINRCompact(metrics.collections)}`} icon={<IndianRupee className="h-4 w-4" />} tone="green" onClick={() => navigate('/invoices')} />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Production Plan vs. Recorded Accepted Output</CardTitle>
            <CardDescription>Derived from live production order records</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.planVsActual} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Planned" fill="#2D5376" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Accepted" fill="#15803D" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Production Order Pipeline</CardTitle>
            <CardDescription>Grouped by execution stage</CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.pipelineCounts.filter((p) => p.value > 0)} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {metrics.pipelineCounts.filter((p) => p.value > 0).map((entry) => (
                    <Cell key={entry.name} fill={PIPELINE_COLORS[entry.name] ?? '#64748B'} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Work Centre Load & Financial Overview */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Work Centre Capacity Load (7 Days)</CardTitle>
              <CardDescription>Planned hours vs effective available capacity</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/capacity-planning')}>
              Details
            </Button>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.capacity.slice(0, 7)} layout="vertical" margin={{ top: 4, right: 16, left: 20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="workCentreCode" tick={{ fontSize: 11 }} width={64} stroke="hsl(var(--muted-foreground))" />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="effectiveAvailableHours" name="Available (h)" fill="#708497" radius={[0, 3, 3, 0]} />
                <Bar dataKey="allocatedHours" name="Allocated (h)" fill="#E47B28" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Revenue, Collections & Manufacturing Costs (INR)</CardTitle>
              <CardDescription>Demonstration management accounts — not audited</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/profitability')}>
              Details
            </Button>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.financeChart} margin={{ top: 8, right: 16, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} contentStyle={{ fontSize: 12, borderRadius: 6 }} />
                <Bar dataKey="amount" name="Amount (₹)" radius={[4, 4, 0, 0]}>
                  <Cell fill="#2D5376" />
                  <Cell fill="#15803D" />
                  <Cell fill="#E47B28" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Operational Panels Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 xl:grid-cols-4">
        {/* Material Shortages */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-amber-600" /> Material Shortages
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.lowStockMaterials.length === 0 ? (
              <p className="text-xs text-muted-foreground">No critical shortages detected.</p>
            ) : (
              metrics.lowStockMaterials.map((m) => (
                <div key={m.id} className="flex items-center justify-between gap-2 rounded border border-border bg-secondary/30 px-2.5 py-1.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium truncate">{m.itemName}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{m.itemCode}</div>
                  </div>
                  <div className="text-right font-tabular shrink-0">
                    <div className="font-semibold text-red-600 dark:text-red-400">{m.available} {m.uom}</div>
                    <div className="text-[10px] text-muted-foreground">Min {m.reorderLevel}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Active Shop Floor Job Cards */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Factory className="h-4 w-4 text-primary" /> Shop Floor Activity
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.activeJobs.map((jc) => (
              <div key={jc.id} className="flex items-center justify-between gap-2 rounded border border-border bg-secondary/30 px-2.5 py-1.5 text-xs">
                <div className="min-w-0">
                  <div className="font-mono font-medium truncate">{jc.jobCardNumber}</div>
                  <div className="text-[10px] text-muted-foreground truncate">{jc.operationName}</div>
                </div>
                <StatusBadge status={jc.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Quality Summary */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-violet-600" /> Quality Summary
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex justify-between rounded bg-emerald-50 px-2.5 py-2 dark:bg-emerald-950/40">
              <span>Recorded Accepted</span>
              <span className="font-bold font-tabular text-emerald-700 dark:text-emerald-300">{metrics.qaSummary.accepted}</span>
            </div>
            <div className="flex justify-between rounded bg-amber-50 px-2.5 py-2 dark:bg-amber-950/40">
              <span>Rework Qty</span>
              <span className="font-bold font-tabular text-amber-700 dark:text-amber-300">{metrics.qaSummary.rework}</span>
            </div>
            <div className="flex justify-between rounded bg-violet-50 px-2.5 py-2 dark:bg-violet-950/40">
              <span>Quality Hold</span>
              <span className="font-bold font-tabular text-violet-700 dark:text-violet-300">{metrics.qaSummary.holds}</span>
            </div>
            <div className="flex justify-between rounded bg-red-50 px-2.5 py-2 dark:bg-red-950/40">
              <span>Rejected Qty</span>
              <span className="font-bold font-tabular text-red-700 dark:text-red-300">{metrics.qaSummary.rejected}</span>
            </div>
          </CardContent>
        </Card>

        {/* Machine Maintenance */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5">
              <Siren className="h-4 w-4 text-accent" /> Recorded Breakdowns
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.openBreakdowns.length === 0 ? (
              <p className="text-xs text-muted-foreground">No open breakdown records.</p>
            ) : (
              metrics.openBreakdowns.map((b) => (
                <div key={b.id} className="rounded border border-border bg-secondary/30 p-2 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold">{b.breakdownNumber}</span>
                    <StatusBadge status={b.status} />
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">{b.concernSummary}</p>
                  <div className="mt-1 text-[10px] text-muted-foreground">
                    Logged downtime: {b.downtimeHours}h (manual demo record)
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
