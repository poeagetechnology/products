import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Boxes,
  Building2,
  ClipboardCheck,
  Clock,
  HardHat,
  IndianRupee,
  PackageX,
  ShieldAlert,
  TrendingUp,
  Truck,
  UserCheck,
  UserX,
  Wrench,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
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
import { KpiCard } from '../../components/ui/KpiCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import { computeInventoryBalances } from '../../services/business/calculations';
import { useAppStore } from '../../stores/appStore';
import { formatDate, formatINR, formatINRCompact, formatPercent, todayISO } from '../../utils/format';

const CHART_COLORS = ['#0F766E', '#EA580C', '#0284C7', '#15803D', '#D97706', '#64748B', '#DC2626'];

export function DashboardPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeDate = useAppStore((s) => s.activeDate) || todayISO();

  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.labourAllocations.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const stockTx = useLiveQuery(() => db.stockTransactions.toArray(), []) ?? [];
  const materialRequests = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const consumptions = useLiveQuery(() => db.materialConsumptions.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.siteExpenses.toArray(), []) ?? [];
  const issues = useLiveQuery(() => db.siteIssues.toArray(), []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const inspections = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? [];
  const safety = useLiveQuery(() => db.safetyRecords.toArray(), []) ?? [];
  const dprs = useLiveQuery(() => db.dailyProgressReports.toArray(), []) ?? [];
  const wageSettlements = useLiveQuery(() => db.wageSettlements.toArray(), []) ?? [];
  const purchaseOrders = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];

  const inScope = (siteId?: string) => activeSiteId === 'all' || !siteId || siteId === activeSiteId;

  const metrics = useMemo(() => {
    const scSites = sites.filter((s) => inScope(s.id));
    const activeSites = scSites.filter((s) => s.status === 'active' || s.status === 'mobilization');
    const scActivities = activities.filter((a) => inScope(a.siteId));
    const scWorkers = workers.filter((w) => inScope(w.siteId));
    const scAttAll = attendance.filter((a) => inScope(a.siteId));
    // Fallback to latest available attendance date if user picks an empty date
    const dates = [...new Set(scAttAll.map((a) => a.attendanceDate))].sort().reverse();
    const targetDate = scAttAll.some((a) => a.attendanceDate === activeDate)
      ? activeDate
      : (dates[0] ?? activeDate);
    const todayAtt = scAttAll.filter((a) => a.attendanceDate === targetDate);
    const presentCount = todayAtt.filter((a) => a.status === 'present').length;
    const halfDayCount = todayAtt.filter((a) => a.status === 'half_day').length;
    const absentCount = todayAtt.filter((a) => a.status === 'absent').length;
    const attendancePct = todayAtt.length > 0 ? ((presentCount + halfDayCount * 0.5) / todayAtt.length) * 100 : 0;

    const workerMap = new Map(workers.map((w) => [w.id, w]));
    const todayLabourCost = todayAtt.reduce((sum, a) => {
      const w = workerMap.get(a.workerId);
      if (!w) return sum;
      return sum + a.payableDayFraction * w.wageRate + a.overtimeHours * w.overtimeRate;
    }, 0);

    const scCons = consumptions.filter((c) => inScope(c.siteId));
    const totalConsValue = scCons.reduce((s, c) => s + c.totalCost, 0);
    const scExpenses = expenses.filter((e) => inScope(e.siteId) && e.status !== 'rejected');
    const totalExpenses = scExpenses.reduce((s, e) => s + e.totalAmount, 0);
    const dailySiteExp = todayLabourCost + Math.round(totalConsValue / 6) + Math.round(totalExpenses / 10);

    const scTx = stockTx.filter((t) => inScope(t.siteId));
    const inv = computeInventoryBalances(scTx);
    let lowStockCount = 0;
    let stockValueTotal = 0;
    const matMap = new Map(materials.map((m) => [m.id, m]));
    for (const row of inv.values()) {
      stockValueTotal += row.stockValue;
      const m = matMap.get(row.materialId);
      if (m && row.closingQty <= m.reorderLevel) lowStockCount++;
    }

    const pendingRequests = materialRequests.filter(
      (r) => inScope(r.siteId) && (r.status === 'submitted' || r.status === 'purchase_required'),
    ).length;
    const delayedActivities = scActivities.filter((a) => a.status === 'delayed' || a.status === 'blocked').length;
    const openIssues = issues.filter((i) => inScope(i.siteId) && (i.status === 'open' || i.status === 'in_progress')).length;
    const pendingAttApprovals = scAttAll.filter((a) => a.approvalStatus === 'submitted').length;
    const pendingWageSettlements = wageSettlements.filter(
      (w) => inScope(w.siteId) && (w.status === 'calculated' || w.status === 'approved'),
    ).length;
    const operatingEqp = equipment.filter((e) => inScope(e.siteId) && (e.status === 'operating' || e.status === 'allocated')).length;
    const unavailableEqp = equipment.filter((e) => inScope(e.siteId) && (e.status === 'under_maintenance' || e.status === 'breakdown')).length;
    const pendingQc = inspections.filter((q) => inScope(q.siteId) && (q.status === 'requested' || q.status === 'reinspection_required')).length;
    const openSafety = safety.filter((s) => inScope(s.siteId) && s.recordType === 'observation' && s.status !== 'closed').length;
    const allocatedWorkers = allocations.filter((a) => inScope(a.siteId) && a.status === 'assigned').length;
    const awaitingAllocation = Math.max(0, scWorkers.length - allocatedWorkers);
    const pendingDeliveries = purchaseOrders.filter(
      (p) => inScope(p.siteId) && (p.status === 'issued' || p.status === 'partially_received'),
    ).length;

    // Chart 1: Attendance trend by date
    const attTrend = [...new Set(scAttAll.map((a) => a.attendanceDate))]
      .sort()
      .map((date) => {
        const recs = scAttAll.filter((a) => a.attendanceDate === date);
        return {
          date: formatDate(date, 'dd MMM'),
          Present: recs.filter((r) => r.status === 'present').length,
          HalfDay: recs.filter((r) => r.status === 'half_day').length,
          Absent: recs.filter((r) => r.status === 'absent').length,
        };
      });

    // Chart 2: Site progress & labour deployment
    const siteComparison = scSites
      .filter((s) => s.status !== 'planned')
      .slice(0, 8)
      .map((s) => ({
        site: s.name.split(' ')[0],
        Progress: s.physicalProgress,
        Workers: workers.filter((w) => w.siteId === s.id).length,
      }));

    // Chart 3: Labour category distribution
    const catCount = new Map<string, number>();
    scWorkers.forEach((w) => catCount.set(w.category, (catCount.get(w.category) ?? 0) + 1));
    const categoryDist = [...catCount.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }));

    // Chart 4: Stock value by site
    const siteValMap = new Map<string, number>();
    for (const row of inv.values()) {
      siteValMap.set(row.siteId, (siteValMap.get(row.siteId) ?? 0) + row.stockValue);
    }
    const stockBySite = scSites
      .filter((s) => (siteValMap.get(s.id) ?? 0) > 0)
      .map((s) => ({
        site: s.name.split(' ')[0],
        ValueLakhs: Number(((siteValMap.get(s.id) ?? 0) / 100000).toFixed(2)),
      }));

    // Chart 5: Labour vs Material vs Expense cost
    const costSplit = [
      { name: 'Labour Cost (Est.)', value: Math.round(todayLabourCost * 5) },
      { name: 'Material Consumption', value: Math.round(totalConsValue) },
      { name: 'Site Expenses', value: Math.round(totalExpenses) },
    ];

    // Critical low stock list
    const lowStockList = [...inv.values()]
      .map((row) => {
        const m = matMap.get(row.materialId);
        const s = sites.find((st) => st.id === row.siteId);
        if (!m || row.closingQty > m.reorderLevel) return null;
        return {
          id: `${row.siteId}-${row.materialId}`,
          material: m.name,
          site: s?.name ?? row.siteId,
          qty: row.closingQty,
          reorder: m.reorderLevel,
          unit: m.baseUnit,
        };
      })
      .filter((x): x is NonNullable<typeof x> => Boolean(x))
      .slice(0, 6);

    return {
      activeSites: activeSites.length,
      activeActivities: scActivities.filter((a) => a.status === 'in_progress').length,
      totalActivities: scActivities.length,
      labourStrength: presentCount + halfDayCount,
      totalWorkers: scWorkers.length,
      attendancePct,
      absentCount,
      todayLabourCost,
      totalConsValue,
      dailySiteExp,
      pendingRequests,
      lowStockCount,
      stockValueTotal,
      delayedActivities,
      openIssues,
      pendingAttApprovals,
      pendingWageSettlements,
      operatingEqp,
      unavailableEqp,
      pendingQc,
      openSafety,
      allocatedWorkers,
      awaitingAllocation,
      pendingDeliveries,
      attTrend,
      siteComparison,
      categoryDist,
      stockBySite,
      costSplit,
      lowStockList,
      recentDprs: dprs.filter((d) => inScope(d.siteId)).slice(0, 5),
      criticalIssues: issues.filter((i) => inScope(i.siteId) && i.status !== 'closed').slice(0, 5),
    };
  }, [
    sites, activities, workers, attendance, allocations, materials, stockTx,
    materialRequests, consumptions, expenses, issues, equipment, inspections,
    safety, dprs, wageSettlements, purchaseOrders, activeSiteId, activeDate,
  ]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operations Dashboard"
        description="Real-time civil engineering site execution, labour strength, material stock & expenditure metrics calculated directly from local records."
        badge={activeSiteId === 'all' ? 'All Sites Combined' : sites.find((s) => s.id === activeSiteId)?.name}
        actions={
          <div className="flex items-center gap-2">
            <Link
              to="/today"
              className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-text hover:bg-surface-muted"
            >
              Today&apos;s Command Centre
            </Link>
            <Link
              to="/labour/attendance"
              className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
            >
              Mark Attendance
            </Link>
          </div>
        }
      />

      {/* Primary KPI Grid (12 cards) */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <KpiCard label="Active Sites" value={metrics.activeSites} sublabel={`${sites.length} total sites`} icon={Building2} tone="teal" to="/sites/active" />
        <KpiCard label="Active Activities" value={metrics.activeActivities} sublabel={`${metrics.totalActivities} total planned`} icon={ClipboardCheck} tone="sky" to="/planning/activities" />
        <KpiCard label="Labour Strength" value={metrics.labourStrength} sublabel={`of ${metrics.totalWorkers} registered`} icon={HardHat} tone="orange" to="/labour" />
        <KpiCard label="Attendance Rate" value={formatPercent(metrics.attendancePct)} sublabel={`${metrics.absentCount} absent today`} icon={UserCheck} tone="emerald" to="/labour/attendance" />
        <KpiCard label="Absentees" value={metrics.absentCount} sublabel="Manual muster roll" icon={UserX} tone="red" to="/labour/attendance" />
        <KpiCard label="Today's Labour Cost" value={formatINRCompact(metrics.todayLabourCost)} sublabel={formatINR(metrics.todayLabourCost)} icon={IndianRupee} tone="teal" to="/wages/daily" />
        <KpiCard label="Material Consumed" value={formatINRCompact(metrics.totalConsValue)} sublabel="Issued & posted" icon={Boxes} tone="sky" to="/materials/consumption" />
        <KpiCard label="Daily Site Exp." value={formatINRCompact(metrics.dailySiteExp)} sublabel="Combined estimate" icon={TrendingUp} tone="orange" to="/finance/expenses" />
        <KpiCard label="Pending Mat. Req." value={metrics.pendingRequests} sublabel="Awaiting review/PO" icon={Truck} tone="amber" to="/materials/requests" />
        <KpiCard label="Low Stock Alerts" value={metrics.lowStockCount} sublabel={`Stock: ${formatINRCompact(metrics.stockValueTotal)}`} icon={PackageX} tone="red" to="/inventory/low-stock" />
        <KpiCard label="Delayed Activities" value={metrics.delayedActivities} sublabel="Blocked / behind plan" icon={Clock} tone="amber" to="/planning/activities" />
        <KpiCard label="Open Site Issues" value={metrics.openIssues} sublabel={`${metrics.openSafety} safety obs.`} icon={AlertTriangle} tone="red" to="/progress/issues" />
      </div>

      {/* Secondary Operational Strip */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
        {[
          { label: 'Workers Allocated', val: metrics.allocatedWorkers, to: '/labour/allocation' },
          { label: 'Awaiting Allocation', val: metrics.awaitingAllocation, to: '/labour/allocation' },
          { label: 'Pending Att. Appr.', val: metrics.pendingAttApprovals, to: '/labour/attendance' },
          { label: 'Pending Wage Settle.', val: metrics.pendingWageSettlements, to: '/wages/weekly' },
          { label: 'Pending Deliveries', val: metrics.pendingDeliveries, to: '/procurement/deliveries' },
          { label: 'Equip. Operating', val: metrics.operatingEqp, to: '/equipment' },
          { label: 'Equip. Maintenance', val: metrics.unavailableEqp, to: '/equipment/maintenance' },
          { label: 'Pending QC Checks', val: metrics.pendingQc, to: '/quality/inspections' },
        ].map((item) => (
          <Link
            key={item.label}
            to={item.to}
            className="rounded-md border border-border bg-surface px-3 py-2 hover:border-primary/40 transition-colors"
          >
            <p className="text-[10px] font-medium text-text-secondary truncate">{item.label}</p>
            <p className="text-base font-bold text-text tabular-nums mt-0.5">{item.val}</p>
          </Link>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-text">Daily Labour Attendance Trend</h2>
            <span className="text-[11px] text-text-secondary">Recent shifts</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.attTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--poeage-surface)', borderColor: 'var(--poeage-border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Area type="monotone" dataKey="Present" stackId="1" stroke="#0F766E" fill="#0F766E" fillOpacity={0.35} />
                <Area type="monotone" dataKey="HalfDay" stackId="1" stroke="#D97706" fill="#D97706" fillOpacity={0.35} />
                <Area type="monotone" dataKey="Absent" stackId="1" stroke="#DC2626" fill="#DC2626" fillOpacity={0.3} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-text">Site Progress &amp; Labour Deployment</h2>
            <span className="text-[11px] text-text-secondary">% progress vs workers</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.siteComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis dataKey="site" tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--poeage-surface)', borderColor: 'var(--poeage-border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Progress" name="Progress %" fill="#0F766E" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Workers" name="Workers" fill="#EA580C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="font-heading text-sm font-bold text-text mb-3">Labour Category Distribution</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.categoryDist} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {metrics.categoryDist.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--poeage-surface)', borderColor: 'var(--poeage-border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="font-heading text-sm font-bold text-text mb-3">Material Stock Value by Site (₹ Lakhs)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.stockBySite}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--poeage-border)" />
                <XAxis dataKey="site" tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--poeage-text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--poeage-surface)', borderColor: 'var(--poeage-border)', fontSize: 12 }} />
                <Bar dataKey="ValueLakhs" name="Stock Value (₹ L)" fill="#0284C7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface p-4">
          <h2 className="font-heading text-sm font-bold text-text mb-3">Operational Cost Breakdown</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.costSplit} dataKey="value" nameKey="name" outerRadius={78} labelLine={false}>
                  {metrics.costSplit.map((_, idx) => (
                    <Cell key={idx} fill={[CHART_COLORS[0], CHART_COLORS[1], CHART_COLORS[2]][idx]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v) => formatINR(Number(v))} contentStyle={{ background: 'var(--poeage-surface)', borderColor: 'var(--poeage-border)', fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Bottom Operational Widgets */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        {/* Critical Material Stock */}
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-sm font-bold text-text flex items-center gap-1.5">
              <PackageX className="h-4 w-4 text-red-500" />
              Critical Material Stock
            </h2>
            <Link to="/inventory/low-stock" className="text-xs font-medium text-primary hover:underline">
              View all
            </Link>
          </div>
          {metrics.lowStockList.length === 0 ? (
            <p className="text-xs text-text-secondary py-6 text-center">All materials are above reorder levels.</p>
          ) : (
            <ul className="divide-y divide-border/70">
              {metrics.lowStockList.map((item) => (
                <li key={item.id} className="flex items-center justify-between py-2 text-xs">
                  <div className="min-w-0 pr-2">
                    <p className="font-medium text-text truncate">{item.material}</p>
                    <p className="text-[11px] text-text-secondary truncate">{item.site}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-mono-tech font-semibold text-red-600 dark:text-red-400">
                      {item.qty} {item.unit}
                    </p>
                    <p className="text-[10px] text-text-secondary">ROL: {item.reorder}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Recent DPRs */}
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-sm font-bold text-text flex items-center gap-1.5">
              <Wrench className="h-4 w-4 text-teal-600" />
              Recent Daily Progress Reports
            </h2>
            <Link to="/progress/daily-reports" className="text-xs font-medium text-primary hover:underline">
              Open DPR
            </Link>
          </div>
          <ul className="divide-y divide-border/70">
            {metrics.recentDprs.map((d) => (
              <li key={d.id} className="flex items-center justify-between py-2 text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-medium text-text truncate">
                    {d.code} · {formatDate(d.reportDate, 'dd MMM')}
                  </p>
                  <p className="text-[11px] text-text-secondary truncate">{d.activitiesSummary}</p>
                </div>
                <StatusBadge status={d.status} />
              </li>
            ))}
          </ul>
        </div>

        {/* Open Site Issues */}
        <div className="rounded-lg border border-border bg-surface p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-sm font-bold text-text flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 text-orange-500" />
              Open Site Issues
            </h2>
            <Link to="/progress/issues" className="text-xs font-medium text-primary hover:underline">
              Manage
            </Link>
          </div>
          <ul className="divide-y divide-border/70">
            {metrics.criticalIssues.map((iss) => (
              <li key={iss.id} className="flex items-center justify-between py-2 text-xs">
                <div className="min-w-0 pr-2">
                  <p className="font-medium text-text truncate">{iss.description}</p>
                  <p className="text-[11px] text-text-secondary truncate">
                    {iss.code} · {iss.category}
                  </p>
                </div>
                <StatusBadge status={iss.priority} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
