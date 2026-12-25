import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Calculator,
  Calendar,
  FileCheck2,
  FileText,
  IndianRupee,
  Package,
  Plus,
  ShieldCheck,
  Sun,
  Target,
  Wrench,
  Zap,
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
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCapacity, formatDate, formatINR } from '@/utils/format';

const SEGMENT_COLORS = ['#1B5948', '#E9A82D', '#709487', '#2563EB', '#7C3AED'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { selectedBranchId } = useAppStore();
  const [segmentFilter, setSegmentFilter] = useState<'all' | 'Residential' | 'Commercial'>('all');

  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const quotations = useLiveQuery(() => db.quotations.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const installedSystems = useLiveQuery(() => db.installedSolarSystems.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const amcs = useLiveQuery(() => db.amcContracts.toArray(), []) ?? [];
  const warranties = useLiveQuery(() => db.warrantyRecords.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const inventory = useLiveQuery(() => db.inventoryBalances.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(6).toArray(), []) ?? [];
  const appointments = useLiveQuery(() => db.appointments.orderBy('date').limit(5).toArray(), []) ?? [];

  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      if (selectedBranchId !== 'all' && p.branchId !== selectedBranchId) return false;
      if (segmentFilter === 'Residential') return p.systemCategory === 'Residential Solar';
      if (segmentFilter === 'Commercial') return p.systemCategory !== 'Residential Solar';
      return true;
    });
  }, [projects, selectedBranchId, segmentFilter]);

  const filteredLeads = useMemo(
    () => leads.filter((l) => selectedBranchId === 'all' || l.branchId === selectedBranchId),
    [leads, selectedBranchId]
  );

  const filteredInvoices = useMemo(
    () => invoices.filter((i) => selectedBranchId === 'all' || i.branchId === selectedBranchId),
    [invoices, selectedBranchId]
  );

  // KPI calculations derived strictly from persisted IndexedDB records
  const kpis = useMemo(() => {
    const newLeads = filteredLeads.filter((l) => ['New', 'Contacted', 'Assessment Pending'].includes(l.status)).length;
    const openProposals = quotations.filter((q) => ['Draft', 'Under Review', 'Issued', 'Negotiation'].includes(q.status)).length;
    const approvedProjectValue = filteredProjects.filter((p) => p.status !== 'Cancelled').reduce((s, p) => s + p.contractValuePaise, 0);
    const activeProjects = filteredProjects.filter((p) => !['Completed', 'Cancelled'].includes(p.status));
    const plannedDcKwp = activeProjects.reduce((s, p) => s + p.plannedDcKwp, 0);
    const installedDcKwp = filteredProjects.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.plannedDcKwp, 0);
    const dueThisMonth = activeProjects.length;
    const materialShortageProjects = activeProjects.filter((p) => p.materialReadiness !== 'Ready').length;
    const docsPendingProjects = activeProjects.filter((p) => p.documentationReadiness !== 'Ready').length;
    const activeAmcCount = amcs.filter((a) => a.status === 'Active' || a.status === 'Expiring Soon').length;
    const invoicedRevenue = filteredInvoices.filter((i) => i.status !== 'Draft' && i.status !== 'Voided').reduce((s, i) => s + i.totalPaise, 0);
    const outstandingBalance = filteredInvoices
      .filter((i) => i.status !== 'Draft' && i.status !== 'Voided')
      .reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise - i.creditPaise), 0);

    return {
      newLeads,
      openProposals,
      approvedProjectValue,
      activeProjectsCount: activeProjects.length,
      plannedDcKwp,
      installedDcKwp,
      dueThisMonth,
      materialShortageProjects,
      docsPendingProjects,
      activeAmcCount,
      invoicedRevenue,
      outstandingBalance,
    };
  }, [filteredLeads, quotations, filteredProjects, amcs, filteredInvoices]);

  // Low stock items
  const lowStockItems = useMemo(() => {
    const prodMap = new Map(products.map((p) => [p.id, p]));
    const whMap = new Map(warehouses.map((w) => [w.id, w]));
    return inventory
      .map((bal) => {
        const prod = prodMap.get(bal.productId);
        if (!prod || prod.minStock <= 0) return null;
        const available = Math.max(0, bal.onHandQty - bal.reservedQty);
        if (available >= prod.minStock) return null;
        return {
          id: bal.id,
          name: prod.name,
          sku: prod.sku,
          warehouse: whMap.get(bal.warehouseId)?.name || bal.warehouseId,
          available,
          minStock: prod.minStock,
          inTransit: bal.inTransitQty,
        };
      })
      .filter(Boolean)
      .slice(0, 5) as Array<{ id: string; name: string; sku: string; warehouse: string; available: number; minStock: number; inTransit: number }>;
  }, [inventory, products, warehouses]);

  // Capacity Trend Chart (grouped by planned vs completed DC kWp)
  const capacityChartData = useMemo(() => {
    const categories = ['Residential Solar', 'Commercial Solar', 'Industrial Solar', 'Hybrid Solar', 'Grid-Connected Rooftop Solar'];
    return categories
      .map((cat) => {
        const matches = filteredProjects.filter((p) => p.systemCategory === cat);
        const planned = matches.filter((p) => p.status !== 'Completed' && p.status !== 'Cancelled').reduce((s, p) => s + p.plannedDcKwp, 0);
        const completed = matches.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.plannedDcKwp, 0);
        return {
          category: cat.replace(' Solar', '').replace('Grid-Connected Rooftop', 'Rooftop Grid'),
          planned: Number(planned.toFixed(1)),
          completed: Number(completed.toFixed(1)),
        };
      })
      .filter((d) => d.planned > 0 || d.completed > 0);
  }, [filteredProjects]);

  // Revenue vs Collections by Project
  const financeChartData = useMemo(() => {
    return filteredInvoices.slice(0, 6).map((inv) => {
      const cust = customers.find((c) => c.id === inv.customerId);
      return {
        name: (cust?.name || inv.refNumber).split(' ').slice(0, 2).join(' '),
        invoiced: Math.round(inv.totalPaise / 100000), // Lakhs
        collected: Math.round(inv.paidPaise / 100000),
      };
    });
  }, [filteredInvoices, customers]);

  // Segment distribution
  const segmentData = useMemo(() => {
    const buckets: Record<string, number> = {
      Residential: 0,
      Commercial: 0,
      Industrial: 0,
      Institutional: 0,
      Agricultural: 0,
    };
    customers.forEach((c) => {
      if (c.category.includes('Residential') || c.category.includes('Apartment')) buckets.Residential++;
      else if (c.category.includes('Industrial') || c.category.includes('Warehouse')) buckets.Industrial++;
      else if (c.category.includes('Educational') || c.category.includes('Hospital')) buckets.Institutional++;
      else if (c.category.includes('Agricultural')) buckets.Agricultural++;
      else buckets.Commercial++;
    });
    return Object.entries(buckets).map(([name, value]) => ({ name, value })).filter((d) => d.value > 0);
  }, [customers]);

  // Pipeline counts
  const pipelineStages = useMemo(() => {
    const stages = ['Approved', 'Documentation Review', 'Material Planning', 'Scheduled', 'Installation In Progress', 'Handover Pending', 'Completed'];
    return stages.map((st) => ({
      stage: st,
      count: filteredProjects.filter((p) => p.status === st).length,
      dcKwp: filteredProjects.filter((p) => p.status === st).reduce((s, p) => s + p.plannedDcKwp, 0),
    }));
  }, [filteredProjects]);

  const expiringAmcs = amcs.filter((a) => a.status === 'Expiring Soon').length;
  const expiringWarranties = warranties.filter((w) => w.status === 'Expiring Soon').length;

  const kpiCards = [
    { label: 'New Solar Enquiries', value: String(kpis.newLeads), sub: 'Open sales pipeline', icon: Target, to: '/leads', tone: 'text-primary' },
    { label: 'Open Proposals', value: String(kpis.openProposals), sub: 'Pending customer decision', icon: FileText, to: '/quotations', tone: 'text-[#2563EB]' },
    { label: 'Approved Project Value', value: formatINR(kpis.approvedProjectValue, { compact: true }), sub: 'Portfolio contract value', icon: IndianRupee, to: '/projects', tone: 'text-[#15803D]' },
    { label: 'Active Installations', value: String(kpis.activeProjectsCount), sub: `${kpis.dueThisMonth} scheduled / planned`, icon: Sun, to: '/projects', tone: 'text-[#E9A82D]' },
    { label: 'Planned DC Capacity', value: formatCapacity(kpis.plannedDcKwp, 'kWp', 1), sub: 'Not yet installed', icon: Zap, to: '/project-pipeline', tone: 'text-[#2563EB]' },
    { label: 'Installed DC Capacity', value: formatCapacity(kpis.installedDcKwp, 'kWp', 1), sub: `${installedSystems.length} completed systems`, icon: Activity, to: '/installed-systems', tone: 'text-[#15803D]' },
    { label: 'Material Shortage Projects', value: String(kpis.materialShortageProjects), sub: 'Awaiting allocation', icon: Package, to: '/bill-of-materials', tone: 'text-[#B45309]' },
    { label: 'Documentation Pending', value: String(kpis.docsPendingProjects), sub: 'Commissioning & review', icon: FileCheck2, to: '/engineering-documents', tone: 'text-[#7C3AED]' },
    { label: 'Active AMC Contracts', value: String(kpis.activeAmcCount), sub: `${expiringAmcs} expiring soon`, icon: ShieldCheck, to: '/amc-contracts', tone: 'text-primary' },
    { label: 'Invoiced Revenue', value: formatINR(kpis.invoicedRevenue, { compact: true }), sub: `${payments.length} recorded payments`, icon: IndianRupee, to: '/invoices', tone: 'text-[#15803D]' },
    { label: 'Outstanding Payments', value: formatINR(kpis.outstandingBalance, { compact: true }), sub: 'Pending collections', icon: AlertTriangle, to: '/collections', tone: 'text-[#DC2626]' },
    { label: 'Expiring Warranties', value: String(expiringWarranties), sub: 'Within next 30 days', icon: Wrench, to: '/warranties', tone: 'text-[#B45309]' },
  ];

  return (
    <div className="space-y-5">
      <DemoBanner message="Demonstration Environment — Fictional Data & Local Browser Storage. Solar estimates and statuses are illustrative, not guaranteed or certified." />

      <PageHeader
        title="Solar Operations Overview"
        description="Real-time operational snapshot derived directly from local IndexedDB records across sales, installation capacity, equipment readiness, and finances."
        actions={
          <>
            <select
              aria-label="Filter by segment"
              value={segmentFilter}
              onChange={(e) => setSegmentFilter(e.target.value as typeof segmentFilter)}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
            >
              <option value="all">All Segments</option>
              <option value="Residential">Residential</option>
              <option value="Commercial">Commercial & Industrial</option>
            </select>
            <Button variant="outline" size="sm" onClick={() => navigate('/leads')}>
              <Plus className="h-3.5 w-3.5" /> Add Lead
            </Button>
            <Button variant="accent" size="sm" onClick={() => navigate('/solar-estimates/new')}>
              <Calculator className="h-3.5 w-3.5" /> New Estimate
            </Button>
          </>
        }
      />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Schedule Survey', to: '/site-surveys', icon: Calendar },
          { label: 'Prepare Proposal', to: '/quotations', icon: FileText },
          { label: 'Create Project', to: '/projects', icon: Sun },
          { label: 'Request Materials', to: '/material-requests', icon: Package },
          { label: 'Service Request', to: '/service-requests', icon: Wrench },
          { label: 'Record Payment', to: '/payments', icon: IndianRupee },
        ].map((qa) => (
          <Button key={qa.label} variant="secondary" size="sm" onClick={() => navigate(qa.to)} className="h-8 text-xs">
            <qa.icon className="h-3.5 w-3.5" />
            {qa.label}
          </Button>
        ))}
      </div>

      {/* 12 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {kpiCards.map((kpi) => (
          <Link key={kpi.label} to={kpi.to} className="group block">
            <Card className="h-full hover:border-primary/40 hover:shadow-card transition-all duration-150">
              <CardContent className="p-4">
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-medium text-muted-foreground leading-tight">{kpi.label}</span>
                  <kpi.icon className={`h-4 w-4 shrink-0 ${kpi.tone}`} />
                </div>
                <div className="mt-2 font-heading text-[26px] font-semibold tracking-tight tabular-nums text-foreground leading-none">
                  {kpi.value}
                </div>
                <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="truncate">{kpi.sub}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0" />
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Solar Capacity by Category (Planned vs Installed DC kWp)</CardTitle>
            <CardDescription>Planned capacity is kept strictly distinct from completed installed capacity.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={capacityChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" kWp" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="planned" name="Planned DC (kWp)" fill="#E9A82D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="completed" name="Installed DC (kWp)" fill="#1B5948" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Customer Segment Distribution</CardTitle>
            <CardDescription>Active accounts grouped by property segment.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={segmentData} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={48} outerRadius={78} paddingAngle={3}>
                    {segmentData.map((_, idx) => (
                      <Cell key={idx} fill={SEGMENT_COLORS[idx % SEGMENT_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Revenue vs Collections + Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Invoiced Revenue vs Recorded Collections (₹ Lakhs)</CardTitle>
            <CardDescription>Issued invoice totals and payment allocations tracked separately.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-[240px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={financeChartData} margin={{ top: 8, right: 12, left: -12, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit="L" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="invoiced" name="Invoiced (₹L)" fill="#709487" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Collected (₹L)" fill="#15803D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Installation Project Pipeline</CardTitle>
                <CardDescription>Projects grouped by controlled workflow stage.</CardDescription>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/project-pipeline')}>
                View Kanban <ArrowUpRight className="h-3.5 w-3.5" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {pipelineStages.map((ps) => (
              <div key={ps.stage} className="flex items-center justify-between gap-3 text-xs">
                <span className="font-medium text-foreground min-w-[160px]">{ps.stage}</span>
                <div className="flex-1 h-2 rounded-full bg-secondary overflow-hidden">
                  <div
                    className="h-full bg-primary rounded-full transition-all"
                    style={{ width: `${Math.min(100, filteredProjects.length ? (ps.count / filteredProjects.length) * 100 * 2.2 : 0)}%` }}
                  />
                </div>
                <span className="tabular-nums font-semibold text-foreground w-6 text-right">{ps.count}</span>
                <span className="tabular-nums text-muted-foreground w-16 text-right">{ps.dcKwp.toFixed(1)} kWp</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Bottom Operational Grids */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Equipment Stock Attention */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Equipment Stock Attention</CardTitle>
              <Link to="/inventory" className="text-xs text-primary hover:underline">Open Inventory</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {lowStockItems.length === 0 ? (
              <p className="text-xs text-muted-foreground">All tracked stock is above minimum levels.</p>
            ) : (
              lowStockItems.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-2 p-2.5 rounded-md border bg-secondary/30 text-xs">
                  <div className="min-w-0">
                    <div className="font-medium text-foreground truncate">{it.name}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{it.warehouse}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-mono-tech font-semibold text-[#DC2626]">{it.available} avail</div>
                    <div className="text-[10px] text-muted-foreground">Min {it.minStock}</div>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        {/* Upcoming Appointments */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Upcoming Schedule</CardTitle>
              <Link to="/calendar" className="text-xs text-primary hover:underline">Open Calendar</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {appointments.map((a) => (
              <div key={a.id} className="flex items-start justify-between gap-2 p-2.5 rounded-md border bg-secondary/30 text-xs">
                <div className="min-w-0">
                  <div className="font-medium text-foreground truncate">{a.title}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {formatDate(a.date)} • {a.startTime}–{a.endTime}
                  </div>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Recent Activity</CardTitle>
              <Link to="/activity" className="text-xs text-primary hover:underline">View All</Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {activities.map((act) => (
              <div key={act.id} className="text-xs border-b last:border-b-0 pb-2 last:pb-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{act.action}</span>
                  <span className="font-mono-tech text-[10px] text-muted-foreground">{act.recordRef}</span>
                </div>
                <p className="text-muted-foreground text-[11px] mt-0.5">{act.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
