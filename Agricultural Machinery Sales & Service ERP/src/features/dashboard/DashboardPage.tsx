import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import {
  UserPlus,
  FileText,
  ShoppingCart,
  Tractor,
  BookmarkCheck,
  Truck,
  TrendingUp,
  ClipboardList,
  MapPin,
  CalendarCheck2,
  IndianRupee,
  ClockAlert,
  Wrench,
  AlertTriangle,
  Plus,
  Activity,
} from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { MetricCard } from '@/components/common/MetricCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINRCompact, formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/dates';
import { calculateAvailablePartQty, calculateInvoiceOutstandingPaise } from '@/domain/calculations';

const PIE_COLORS = ['#49652C', '#E6A425', '#88704E', '#2563EB', '#15803D', '#7C3AED'];

export function DashboardPage() {
  const { activeBranchId } = useUIStore();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const data = useLiveQuery(async () => {
    const [
      leads,
      quotations,
      salesOrders,
      units,
      products,
      deliveries,
      jobs,
      fieldOrders,
      maintenance,
      invoices,
      payments,
      balances,
      customers,
      employees,
      activity,
      reservations,
      pdis,
    ] = await Promise.all([
      db.leads.toArray(),
      db.quotations.toArray(),
      db.salesOrders.toArray(),
      db.machineryStockUnits.toArray(),
      db.products.toArray(),
      db.deliveries.toArray(),
      db.workshopJobCards.toArray(),
      db.fieldServiceOrders.toArray(),
      db.maintenanceSchedules.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.inventoryBalances.toArray(),
      db.customers.toArray(),
      db.employees.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(10).toArray(),
      db.reservations.toArray(),
      db.inspectionRecords.toArray(),
    ]);
    return {
      leads,
      quotations,
      salesOrders,
      units,
      products,
      deliveries,
      jobs,
      fieldOrders,
      maintenance,
      invoices,
      payments,
      balances,
      customers,
      employees,
      activity,
      reservations,
      pdis,
    };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const inBranch = <T extends { branchId?: string }>(arr: T[]) =>
      activeBranchId === 'all' ? arr : arr.filter((i) => i.branchId === activeBranchId);

    const prodMap = new Map(data.products.map((p) => [p.id, p]));
    const custMap = new Map(data.customers.map((c) => [c.id, c]));
    const empMap = new Map(data.employees.map((e) => [e.id, e]));

    const leads = inBranch(data.leads);
    const quotations = inBranch(data.quotations);
    const salesOrders = inBranch(data.salesOrders);
    const units = inBranch(data.units).filter((u) => {
      if (categoryFilter === 'all') return true;
      return prodMap.get(u.productId)?.category === categoryFilter;
    });
    const deliveries = inBranch(data.deliveries);
    const jobs = inBranch(data.jobs);
    const fieldOrders = inBranch(data.fieldOrders);
    const maintenance = inBranch(data.maintenance);
    const invoices = inBranch(data.invoices);
    const payments = inBranch(data.payments);
    const balances = inBranch(data.balances);
    const reservations = inBranch(data.reservations);

    const newLeads = leads.filter((l) => l.status === 'New' || l.status === 'Contacted').length;
    const openQuotations = quotations.filter((q) => ['Draft', 'Issued', 'Negotiation', 'Under Review'].includes(q.status)).length;
    const confirmedOrders = salesOrders.filter((o) => !['Cancelled', 'Delivered', 'Completed'].includes(o.status)).length;
    const availableUnits = units.filter((u) => u.status === 'Available').length;
    const reservedUnits = units.filter((u) => u.status === 'Reserved').length;
    const deliveriesScheduled = salesOrders.filter((o) => ['Ready for Delivery', 'Inspection Pending', 'Machinery Reserved'].includes(o.status)).length;
    const soldUnits = units.filter((u) => u.status === 'Sold and Delivered').length;
    const activeJobs = jobs.filter((j) => !['Closed', 'Delivered', 'Cancelled'].includes(j.status)).length;
    const pendingField = fieldOrders.filter((f) => ['Requested', 'Assigned', 'Scheduled', 'In Progress'].includes(f.status)).length;
    const maintDue = maintenance.filter((m) => ['Due for Review', 'Overdue Review'].includes(m.status)).length;

    const totalInvoicedPaise = invoices.filter((i) => i.status !== 'Voided' && i.status !== 'Draft').reduce((s, i) => s + i.totalPaise, 0);
    const totalCollectedPaise = payments.filter((p) => !p.reversed).reduce((s, p) => s + p.amountPaise, 0);
    const outstandingPaise = invoices.reduce((s, i) => s + calculateInvoiceOutstandingPaise(i), 0);

    // Inventory Composition
    const compMap = new Map<string, number>();
    for (const u of units) {
      const cat = prodMap.get(u.productId)?.category ?? 'Other';
      const bucket = cat.includes('Tractor')
        ? 'Tractors'
        : cat.includes('Tiller')
        ? 'Power Tillers'
        : cat.includes('Harvester')
        ? 'Harvesters'
        : prodMap.get(u.productId)?.type === 'implement'
        ? 'Implements'
        : 'Other Equipment';
      compMap.set(bucket, (compMap.get(bucket) ?? 0) + 1);
    }
    const inventoryComposition = Array.from(compMap.entries()).map(([name, value]) => ({ name, value }));

    // Sales Pipeline
    const pipelineStages = [
      { stage: 'New Enquiry', count: leads.filter((l) => l.status === 'New' || l.status === 'Contacted').length },
      { stage: 'Demo Scheduled', count: leads.filter((l) => l.status === 'Demonstration Scheduled').length },
      { stage: 'Quotation', count: leads.filter((l) => l.status === 'Quotation Prepared').length },
      { stage: 'Negotiation', count: leads.filter((l) => l.status === 'Negotiation').length },
      { stage: 'Confirmed', count: confirmedOrders },
      { stage: 'Delivered', count: deliveries.length },
    ];

    // Revenue Trend grouped by month from invoices
    const monthBuckets = new Map<string, { month: string; invoiced: number; collected: number }>();
    for (const inv of invoices) {
      if (inv.status === 'Voided' || inv.status === 'Draft') continue;
      const m = inv.invoiceDate.slice(0, 7);
      const entry = monthBuckets.get(m) ?? { month: m, invoiced: 0, collected: 0 };
      entry.invoiced += Math.round(inv.totalPaise / 100);
      monthBuckets.set(m, entry);
    }
    for (const pay of payments) {
      if (pay.reversed) continue;
      const m = pay.paymentDate.slice(0, 7);
      const entry = monthBuckets.get(m) ?? { month: m, invoiced: 0, collected: 0 };
      entry.collected += Math.round(pay.amountPaise / 100);
      monthBuckets.set(m, entry);
    }
    const revenueTrend = Array.from(monthBuckets.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-6)
      .map((r) => ({
        month: r.month.slice(5) + '/' + r.month.slice(2, 4),
        Invoiced: r.invoiced,
        Collected: r.collected,
      }));

    // Today's Workshop Jobs
    const activeJobRows = jobs
      .filter((j) => !['Closed', 'Delivered', 'Cancelled'].includes(j.status))
      .slice(0, 6)
      .map((j) => ({
        ...j,
        customerName: custMap.get(j.customerId)?.name ?? 'Customer',
        mechanicName: j.mechanicId ? empMap.get(j.mechanicId)?.name ?? 'Unassigned' : 'Unassigned',
      }));

    // Low stock parts
    const lowStockRows = balances
      .map((b) => {
        const p = prodMap.get(b.productId);
        const avail = calculateAvailablePartQty(b);
        return { balance: b, product: p, available: avail };
      })
      .filter((r) => r.product && r.available < r.product.reorderLevel)
      .slice(0, 6);

    // Delivery readiness
    const readinessRows = reservations
      .filter((r) => r.status === 'Active' || r.status === 'Expiring Soon')
      .slice(0, 5)
      .map((r) => {
        const unit = data.units.find((u) => u.id === r.machineryUnitId);
        const pdi = data.pdis.find((p) => p.machineryUnitId === r.machineryUnitId);
        return {
          ...r,
          unitCode: unit?.unitCode ?? '—',
          serialNumber: unit?.serialNumber ?? '—',
          customerName: custMap.get(r.customerId)?.name ?? 'Customer',
          pdiStatus: pdi?.status ?? 'Required',
        };
      });

    return {
      newLeads,
      openQuotations,
      confirmedOrders,
      availableUnits,
      reservedUnits,
      deliveriesScheduled,
      soldUnits,
      activeJobs,
      pendingField,
      maintDue,
      totalInvoicedPaise,
      totalCollectedPaise,
      outstandingPaise,
      inventoryComposition,
      pipelineStages,
      revenueTrend,
      activeJobRows,
      lowStockRows,
      readinessRows,
      categories: Array.from(new Set(data.products.filter((p) => p.type !== 'spare_part').map((p) => p.category))).sort(),
      activity: data.activity,
    };
  }, [data, activeBranchId, categoryFilter]);

  if (!computed) {
    return (
      <div className="flex items-center justify-center py-20 text-text-secondary text-sm">
        Loading dealership operations overview…
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Agricultural Dealership Overview"
        subtitle="Live operational telemetry derived from local IndexedDB sales, stock, workshop, and financial records."
        badge="Fictional Demo Data"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px] font-medium text-foreground focus:border-primary focus:outline-none"
              aria-label="Filter machinery category"
            >
              <option value="all">All Machinery Categories</option>
              {computed.categories.map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
            <Link
              to="/leads"
              className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[12px] font-semibold text-primary-foreground hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Enquiry
            </Link>
            <Link
              to="/workshop-jobs"
              className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-surface px-3 py-1.5 text-[12px] font-semibold text-foreground hover:bg-surface-secondary"
            >
              <Wrench className="h-3.5 w-3.5" />
              New Job Card
            </Link>
          </div>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { label: 'Register Farmer', to: '/customers' },
          { label: 'Schedule Demo', to: '/demonstrations' },
          { label: 'Create Quotation', to: '/quotations' },
          { label: 'Sales Order', to: '/sales-orders' },
          { label: 'Reserve Machinery', to: '/reservations' },
          { label: 'Schedule Delivery', to: '/deliveries' },
          { label: 'Field Service', to: '/field-service' },
          { label: 'Record Payment', to: '/payments' },
        ].map((qa) => (
          <Link
            key={qa.to}
            to={qa.to}
            className="shrink-0 rounded-[6px] border border-border bg-surface px-3 py-1.5 text-[12px] font-medium text-text-secondary hover:border-primary/50 hover:text-foreground hover:bg-surface-secondary/50 transition-colors"
          >
            {qa.label}
          </Link>
        ))}
      </div>

      {/* KPI Grid (12 metrics grouped visually) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <MetricCard label="New Farmer Enquiries" value={computed.newLeads} hint="New & contacted leads" icon={UserPlus} to="/leads" accent="primary" />
        <MetricCard label="Open Quotations" value={computed.openQuotations} hint="Draft, issued & negotiation" icon={FileText} to="/quotations" accent="scheduled" />
        <MetricCard label="Confirmed Sales Orders" value={computed.confirmedOrders} hint="Awaiting delivery" icon={ShoppingCart} to="/sales-orders" accent="primary" />
        <MetricCard label="Units Sold & Delivered" value={computed.soldUnits} hint="Historical serialized deliveries" icon={TrendingUp} to="/deliveries" accent="completed" />

        <MetricCard label="Machinery Available" value={computed.availableUnits} hint="Ready in stockyard" icon={Tractor} to="/machinery-stock" accent="completed" />
        <MetricCard label="Reserved Units" value={computed.reservedUnits} hint="Allocated to active orders" icon={BookmarkCheck} to="/reservations" accent="amber" />
        <MetricCard label="Deliveries Pending" value={computed.deliveriesScheduled} hint="PDI / handover stage" icon={Truck} to="/inspection-records" accent="scheduled" />
        <MetricCard label="Maintenance Due" value={computed.maintDue} hint="Configured review reminders" icon={CalendarCheck2} to="/maintenance" accent="amber" />

        <MetricCard label="Active Workshop Jobs" value={computed.activeJobs} hint="Across dealership bays" icon={ClipboardList} to="/workshop-jobs" accent="scheduled" />
        <MetricCard label="Pending Field Service" value={computed.pendingField} hint="On-site visits queued" icon={MapPin} to="/field-service" accent="amber" />
        <MetricCard label="Invoiced Revenue" value={formatINRCompact(computed.totalInvoicedPaise)} hint={`Collected: ${formatINRCompact(computed.totalCollectedPaise)}`} icon={IndianRupee} to="/invoices" accent="completed" />
        <MetricCard label="Outstanding Balance" value={formatINRCompact(computed.outstandingPaise)} hint="Receivables awaiting payment" icon={ClockAlert} to="/collections" accent="critical" />
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-foreground">Invoiced Revenue vs Collections</h2>
              <p className="text-[12px] text-text-muted">Invoices and posted fictional payment collections shown separately (INR)</p>
            </div>
            <Link to="/profitability" className="text-[12px] font-semibold text-primary hover:underline">
              Profitability →
            </Link>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.revenueTrend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v: number) => formatINR(v * 100)}
                  contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Invoiced" fill="#49652C" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Collected" fill="#E6A425" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <h2 className="font-heading text-[17px] font-bold text-foreground">Inventory Composition</h2>
          <p className="text-[12px] text-text-muted mb-2">Serialized machinery units by category</p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={computed.inventoryComposition}
                  cx="50%"
                  cy="45%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                  dataKey="value"
                >
                  {computed.inventoryComposition.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Pipeline & Workshop Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <h2 className="font-heading text-[17px] font-bold text-foreground">Sales Pipeline</h2>
          <p className="text-[12px] text-text-muted mb-3">Active enquiry progression to delivery</p>
          <div className="h-[230px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.pipelineStages} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="stage" width={100} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="#49652C" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-2 rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-heading text-[17px] font-bold text-foreground">Active Workshop Operations</h2>
              <p className="text-[12px] text-text-muted">Live job cards across dealership workshop bays</p>
            </div>
            <Link to="/workshop-board" className="text-[12px] font-semibold text-primary hover:underline">
              Planning Board →
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase tracking-wide text-text-muted">
                <tr>
                  <th className="py-2 pr-3">Job Card</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Mechanic</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 text-right">Est. Completion</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {computed.activeJobRows.map((j) => (
                  <tr key={j.id} className="hover:bg-surface-secondary/40">
                    <td className="py-2 pr-3 font-mono font-semibold text-primary">
                      <Link to={`/workshop-jobs/${j.id}`} className="hover:underline">{j.jobCode}</Link>
                    </td>
                    <td className="py-2 pr-3 truncate max-w-[160px]">{j.customerName}</td>
                    <td className="py-2 pr-3 text-text-secondary">{j.mechanicName}</td>
                    <td className="py-2 pr-3"><StatusBadge status={j.status} /></td>
                    <td className="py-2 text-right tabular-nums text-text-secondary">{formatDate(j.expectedCompletionDate)}</td>
                  </tr>
                ))}
                {computed.activeJobRows.length === 0 && (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-text-muted">No active workshop jobs in this branch.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Bottom Panels: Delivery Readiness, Spare Parts Attention, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Delivery Readiness */}
        <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[16px] font-bold text-foreground">Delivery Readiness</h2>
            <Link to="/reservations" className="text-[12px] font-semibold text-primary hover:underline">View all</Link>
          </div>
          <div className="space-y-2.5">
            {computed.readinessRows.map((r) => (
              <div key={r.id} className="rounded-[6px] border border-border bg-background/60 p-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[12px] font-semibold text-foreground">{r.unitCode}</span>
                  <StatusBadge status={r.pdiStatus} />
                </div>
                <div className="text-[12px] text-text-secondary mt-1 truncate">{r.customerName}</div>
                <div className="text-[11px] text-text-muted mt-0.5 tabular-nums">
                  Serial: {r.serialNumber} · Expires {formatDate(r.expiryDate)}
                </div>
              </div>
            ))}
            {computed.readinessRows.length === 0 && (
              <p className="text-[12px] text-text-muted py-4 text-center">No active reservations pending delivery.</p>
            )}
          </div>
        </div>

        {/* Spare Parts Attention */}
        <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[16px] font-bold text-foreground inline-flex items-center gap-1.5">
              <AlertTriangle className="h-4 w-4 text-[#B45309]" />
              Spare Parts Attention
            </h2>
            <Link to="/inventory" className="text-[12px] font-semibold text-primary hover:underline">Inventory</Link>
          </div>
          <div className="space-y-2">
            {computed.lowStockRows.map((row) => (
              <div key={row.balance.id} className="flex items-center justify-between gap-2 rounded-[6px] border border-border bg-background/60 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold text-foreground truncate">{row.product?.name}</div>
                  <div className="text-[11px] text-text-muted font-mono">{row.product?.sku} · Reorder: {row.product?.reorderLevel}</div>
                </div>
                <span className="shrink-0 rounded-[6px] bg-[#DC2626]/10 px-2 py-0.5 text-[11px] font-bold text-[#DC2626] tabular-nums">
                  {row.available} left
                </span>
              </div>
            ))}
            {computed.lowStockRows.length === 0 && (
              <p className="text-[12px] text-text-muted py-4 text-center">All spare parts are above reorder thresholds.</p>
            )}
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[16px] font-bold text-foreground inline-flex items-center gap-1.5">
              <Activity className="h-4 w-4 text-primary" />
              Recent Activity
            </h2>
            <Link to="/activity" className="text-[12px] font-semibold text-primary hover:underline">History</Link>
          </div>
          <div className="space-y-2.5 max-h-[270px] overflow-y-auto pr-1">
            {computed.activity.map((a) => (
              <div key={a.id} className="border-l-2 border-primary/40 pl-2.5 py-0.5">
                <div className="text-[12px] font-semibold text-foreground">{a.action}</div>
                <div className="text-[11px] text-text-secondary line-clamp-2">{a.description}</div>
                <div className="text-[10px] text-text-muted mt-0.5">{a.user} · {formatDate(a.timestamp, 'dd MMM, HH:mm')}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
