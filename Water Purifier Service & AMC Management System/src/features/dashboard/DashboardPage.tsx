import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Users,
  Droplets,
  UserPlus,
  PackagePlus,
  AlertCircle,
  CalendarClock,
  Filter,
  FileSignature,
  RefreshCw,
  Receipt,
  Wallet,
  Plus,
  ArrowRight,
  Boxes,
  Clock,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import {
  PageHeader,
  Card,
  StatCard,
  Button,
  StatusBadge,
  PriorityBadge,
  Select,
} from '@/components/ui/primitives';
import { formatCompactINR, formatINR, formatDate, daysUntil, todayISO } from '@/utils/format';
import { calculateInvoiceOutstanding } from '@/domain/calculations';

const PIE_COLORS = ['#145C78', '#0B9DAD', '#2563EB', '#B45309', '#7C3AED', '#15803D'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { activeBranchId } = useUIStore();
  const [serviceFilter, setServiceFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [
      customers,
      purifiers,
      leads,
      installs,
      requests,
      workOrders,
      components,
      amcs,
      invoices,
      payments,
      staff,
      balances,
      products,
      activities,
    ] = await Promise.all([
      db.customers.toArray(),
      db.installedPurifiers.toArray(),
      db.leads.toArray(),
      db.installations.toArray(),
      db.serviceRequests.toArray(),
      db.workOrders.toArray(),
      db.purifierComponents.toArray(),
      db.amcContracts.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.staff.toArray(),
      db.inventoryBalances.toArray(),
      db.products.toArray(),
      db.activityLogs.reverse().limit(8).toArray(),
    ]);
    return {
      customers,
      purifiers,
      leads,
      installs,
      requests,
      workOrders,
      components,
      amcs,
      invoices,
      payments,
      staff,
      balances,
      products,
      activities,
    };
  }, []);

  const metrics = useMemo(() => {
    if (!data) return null;
    const byBranch = <T extends { branchId?: string }>(arr: T[]) =>
      activeBranchId === 'all' ? arr : arr.filter((x) => x.branchId === activeBranchId);

    const customers = byBranch(data.customers).filter((c) => c.active);
    const purifiers = byBranch(data.purifiers);
    const leads = byBranch(data.leads).filter((l) => !['Won', 'Lost'].includes(l.status));
    const pendingInstalls = byBranch(data.installs).filter((i) => !['Completed', 'Cancelled'].includes(i.status));
    const rawRequests = byBranch(data.requests);
    const requests =
      serviceFilter === 'all' ? rawRequests : rawRequests.filter((r) => r.category === serviceFilter);
    const openRequests = requests.filter((r) => !['Resolved', 'Closed', 'Cancelled'].includes(r.status));
    const workOrders = byBranch(data.workOrders);
    const today = todayISO();
    const todaysJobs = workOrders.filter((w) => w.scheduledDate === today && w.status !== 'Cancelled');
    const overdueJobs = workOrders.filter(
      (w) => !['Completed', 'Reviewed', 'Cancelled'].includes(w.status) && w.scheduledDate < today
    );

    const activePurifierIds = new Set(purifiers.map((p) => p.id));
    const comps = data.components.filter((c) => activePurifierIds.has(c.purifierId) && c.status !== 'Replacement Recorded');
    const filterOverdue = comps.filter((c) => daysUntil(c.nextReviewDate) < 0).length;
    const filter7 = comps.filter((c) => {
      const d = daysUntil(c.nextReviewDate);
      return d >= 0 && d <= 7;
    }).length;
    const filter15 = comps.filter((c) => {
      const d = daysUntil(c.nextReviewDate);
      return d > 7 && d <= 15;
    }).length;
    const filter30 = comps.filter((c) => {
      const d = daysUntil(c.nextReviewDate);
      return d > 15 && d <= 30;
    }).length;

    const amcs = byBranch(data.amcs);
    const activeAmc = amcs.filter((a) => ['Active', 'Expiring Soon'].includes(a.status));
    const amcExpiring30 = amcs.filter((a) => {
      if (['Cancelled', 'Renewed', 'Draft'].includes(a.status)) return false;
      const d = daysUntil(a.expiryDate);
      return d >= 0 && d <= 30;
    });
    const amcExpired = amcs.filter((a) => daysUntil(a.expiryDate) < 0 && !['Renewed', 'Cancelled'].includes(a.status));

    const invoices = byBranch(data.invoices).filter((i) => i.status !== 'Voided');
    const totalInvoiced = invoices.reduce((s, i) => s + i.totalPaise, 0);
    const totalCollected = invoices.reduce((s, i) => s + i.paidPaise, 0);
    const totalOutstanding = invoices.reduce((s, i) => s + calculateInvoiceOutstanding(i), 0);

    // Purifier portfolio by category
    const catCount = new Map<string, number>();
    purifiers.forEach((p) => catCount.set(p.category, (catCount.get(p.category) || 0) + 1));
    const portfolioChart = Array.from(catCount.entries())
      .map(([name, count]) => ({ name: name.replace('Purifiers', '').replace('Water', '').trim(), count }))
      .sort((a, b) => b.count - a.count);

    // Service request distribution
    const srStatusMap = new Map<string, number>();
    requests.forEach((r) => srStatusMap.set(r.status, (srStatusMap.get(r.status) || 0) + 1));
    const srDistChart = Array.from(srStatusMap.entries()).map(([name, value]) => ({ name, value }));

    // Technician workload
    const techMap = new Map(data.staff.filter((s) => s.isTechnician).map((t) => [t.id, t]));
    const workloadMap = new Map<string, { name: string; assigned: number; completed: number; pending: number }>();
    workOrders.forEach((w) => {
      if (!w.technicianId) return;
      const tech = techMap.get(w.technicianId);
      if (!tech) return;
      const cur = workloadMap.get(tech.id) || { name: tech.name.split(' ')[0], assigned: 0, completed: 0, pending: 0 };
      cur.assigned += 1;
      if (w.status === 'Completed' || w.status === 'Reviewed') cur.completed += 1;
      else if (w.status !== 'Cancelled') cur.pending += 1;
      workloadMap.set(tech.id, cur);
    });
    const workloadChart = Array.from(workloadMap.values()).slice(0, 8);

    // Low stock
    const prodMap = new Map(data.products.map((p) => [p.id, p]));
    const lowStockItems = data.balances
      .map((b) => {
        const prod = prodMap.get(b.productId);
        if (!prod || prod.isService) return null;
        const avail = b.onHandQty - b.reservedQty;
        if (avail > prod.minStock) return null;
        return { id: b.id, name: prod.name, sku: prod.sku, avail, min: prod.minStock };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .slice(0, 6);

    const cusMap = new Map(data.customers.map((c) => [c.id, c]));
    const todayBoard = todaysJobs.map((w) => ({
      id: w.id,
      number: w.workOrderNumber,
      time: `${w.startTime} - ${w.endTime}`,
      tech: w.technicianId ? techMap.get(w.technicianId)?.name || 'Unassigned' : 'Unassigned',
      customer: cusMap.get(w.customerId)?.name || '—',
      locality: cusMap.get(w.customerId)?.city || '—',
      type: w.type,
      status: w.status,
      priority: w.priority,
    }));

    const revenueCompare = [
      { label: 'Invoiced', amount: Math.round(totalInvoiced / 100) },
      { label: 'Collected', amount: Math.round(totalCollected / 100) },
      { label: 'Outstanding', amount: Math.round(totalOutstanding / 100) },
    ];

    const serviceCategories = Array.from(new Set(data.requests.map((r) => r.category)));

    return {
      totalCustomers: customers.length,
      totalPurifiers: purifiers.length,
      newLeads: leads.length,
      pendingInstalls: pendingInstalls.length,
      openRequests: openRequests.length,
      todaysJobsCount: todaysJobs.length,
      overdueJobsCount: overdueJobs.length,
      filterUpcoming: filter7 + filter15 + filter30 + filterOverdue,
      filterOutlook: [
        { label: 'Overdue', count: filterOverdue, tone: 'text-[#DC2626] bg-red-50 dark:bg-red-950/40' },
        { label: 'Next 7 Days', count: filter7, tone: 'text-[#B45309] bg-amber-50 dark:bg-amber-950/40' },
        { label: '8–15 Days', count: filter15, tone: 'text-[#2563EB] bg-blue-50 dark:bg-blue-950/40' },
        { label: '16–30 Days', count: filter30, tone: 'text-[#145C78] bg-[#EAF4F8] dark:bg-[#1D3949]' },
      ],
      activeAmc: activeAmc.length,
      amcExpiring30: amcExpiring30.length,
      amcExpired: amcExpired.length,
      totalInvoiced,
      totalCollected,
      totalOutstanding,
      portfolioChart,
      srDistChart,
      workloadChart,
      lowStockItems,
      todayBoard,
      revenueCompare,
      activities: data.activities,
      serviceCategories,
    };
  }, [data, activeBranchId, serviceFilter]);

  if (!metrics) {
    return (
      <div className="space-y-4">
        <div className="h-8 w-72 bg-secondary rounded animate-pulse" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 rounded-[12px] bg-card border border-border animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Service & Customer Care Overview"
        description="Operational command centre for installed purifiers, field service schedules, filter reviews, AMC renewals and collections."
        actions={
          <Select
            value={serviceFilter}
            onChange={(e) => setServiceFilter(e.target.value)}
            className="w-48"
            aria-label="Filter by service type"
          >
            <option value="all">All Service Types</option>
            {metrics.serviceCategories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        }
      />

      {/* Quick Actions Strip */}
      <Card className="p-3 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-1 shrink-0">
          Quick Actions:
        </span>
        {[
          { label: 'Add Customer', path: '/customers?new=1' },
          { label: 'Add Lead', path: '/leads?new=1' },
          { label: 'Schedule Installation', path: '/installations?new=1' },
          { label: 'Create Service Request', path: '/service-requests?new=1' },
          { label: 'Filter Replacement', path: '/filter-replacements' },
          { label: 'Create AMC Contract', path: '/amc-contracts?new=1' },
          { label: 'Record Payment', path: '/payments?new=1' },
        ].map((qa) => (
          <Button key={qa.path} variant="secondary" size="sm" onClick={() => navigate(qa.path)} className="shrink-0">
            <Plus className="h-3.5 w-3.5 text-primary" />
            {qa.label}
          </Button>
        ))}
      </Card>

      {/* Group 1: Customers & Installed Equipment */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
          Customers &amp; Equipment Portfolio
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Active Customers" value={metrics.totalCustomers} sub="View customer directory" icon={Users} tone="ocean" onClick={() => navigate('/customers')} />
          <StatCard label="Installed Water Purifiers" value={metrics.totalPurifiers} sub="Registered asset records" icon={Droplets} tone="aqua" onClick={() => navigate('/installed-purifiers')} />
          <StatCard label="Active Enquiries" value={metrics.newLeads} sub="Open sales pipeline" icon={UserPlus} tone="ocean" onClick={() => navigate('/leads')} />
          <StatCard label="Pending Installations" value={metrics.pendingInstalls} sub="Scheduled or unassigned" icon={PackagePlus} tone="amber" onClick={() => navigate('/installations')} />
        </div>
      </div>

      {/* Group 2: Service & Maintenance Operations */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
          Service &amp; Maintenance Operations
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Open Service Requests" value={metrics.openRequests} sub="Active customer tickets" icon={AlertCircle} tone="amber" onClick={() => navigate('/service-requests')} />
          <StatCard label="Today's Appointments" value={metrics.todaysJobsCount} sub="Scheduled field jobs" icon={CalendarClock} tone="ocean" onClick={() => navigate('/dispatch')} />
          <StatCard label="Overdue Service Jobs" value={metrics.overdueJobsCount} sub="Needs immediate scheduling" icon={Clock} tone="red" onClick={() => navigate('/work-orders')} />
          <StatCard label="Filter Reviews (30d + Overdue)" value={metrics.filterUpcoming} sub="Configurable reminders" icon={Filter} tone="violet" onClick={() => navigate('/filter-replacements')} />
        </div>
      </div>

      {/* Group 3: AMC & Revenue */}
      <div>
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
          AMC Recurring Care &amp; Revenue
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <StatCard label="Active AMC Contracts" value={metrics.activeAmc} sub="Valid coverage agreements" icon={FileSignature} tone="emerald" onClick={() => navigate('/amc-contracts')} />
          <StatCard label="AMC Renewals (30 Days)" value={metrics.amcExpiring30} sub={`${metrics.amcExpired} expired`} icon={RefreshCw} tone="amber" onClick={() => navigate('/amc-renewals')} />
          <StatCard label="Total Invoiced (Demo)" value={formatCompactINR(metrics.totalInvoiced)} sub={formatINR(metrics.totalInvoiced)} icon={Receipt} tone="ocean" onClick={() => navigate('/invoices')} />
          <StatCard label="Outstanding Payments" value={formatCompactINR(metrics.totalOutstanding)} sub={`Collected ${formatCompactINR(metrics.totalCollected)}`} icon={Wallet} tone="red" onClick={() => navigate('/collections')} />
        </div>
      </div>

      {/* Today's Field Service Board & Filter Replacement Outlook */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2 p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-heading font-semibold">Today&apos;s Field Service Board</h2>
              <p className="text-xs text-muted-foreground">Scheduled technician visits for {formatDate(todayISO())}</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/dispatch')}>
              Dispatch Board <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          {metrics.todayBoard.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">No jobs scheduled for today in this branch.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-[13px]">
                <thead className="border-b border-border text-[11px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-3 text-left font-semibold">Time</th>
                    <th className="py-2 pr-3 text-left font-semibold">Technician</th>
                    <th className="py-2 pr-3 text-left font-semibold">Customer</th>
                    <th className="py-2 pr-3 text-left font-semibold">Locality</th>
                    <th className="py-2 pr-3 text-left font-semibold">Job Type</th>
                    <th className="py-2 pr-3 text-left font-semibold">Priority</th>
                    <th className="py-2 text-left font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {metrics.todayBoard.map((row) => (
                    <tr key={row.id} className="hover:bg-secondary/40 cursor-pointer" onClick={() => navigate('/work-orders')}>
                      <td className="py-2 pr-3 font-mono text-xs whitespace-nowrap">{row.time}</td>
                      <td className="py-2 pr-3 font-medium whitespace-nowrap">{row.tech}</td>
                      <td className="py-2 pr-3 truncate max-w-[180px]">{row.customer}</td>
                      <td className="py-2 pr-3 text-muted-foreground whitespace-nowrap">{row.locality}</td>
                      <td className="py-2 pr-3 whitespace-nowrap">{row.type}</td>
                      <td className="py-2 pr-3"><PriorityBadge priority={row.priority} /></td>
                      <td className="py-2"><StatusBadge status={row.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <Card className="p-4 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-heading font-semibold">Filter Replacement Outlook</h2>
              <p className="text-xs text-muted-foreground">Configurable administrative reminders</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/filter-replacements')}>
              Planner <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="grid grid-cols-2 gap-2.5 flex-1">
            {metrics.filterOutlook.map((f) => (
              <button
                key={f.label}
                type="button"
                onClick={() => navigate('/filter-replacements')}
                className={`rounded-[10px] p-3.5 text-left border border-border hover:border-primary/40 transition-colors ${f.tone}`}
              >
                <div className="text-2xl font-heading font-semibold tabular-nums">{f.count}</div>
                <div className="text-xs font-medium mt-0.5">{f.label}</div>
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground mt-3 pt-2 border-t border-border">
            Reminder intervals are configurable records and do not determine drinking water safety.
          </p>
        </Card>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4">
          <h2 className="text-base font-heading font-semibold mb-1">Installed Purifier Portfolio</h2>
          <p className="text-xs text-muted-foreground mb-3">Active asset counts by category</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.portfolioChart} layout="vertical" margin={{ left: 10, right: 16 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" fill="#145C78" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-base font-heading font-semibold mb-1">Service Request Distribution</h2>
          <p className="text-xs text-muted-foreground mb-3">Tickets grouped by workflow status</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.srDistChart} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {metrics.srDistChart.map((_, idx) => (
                    <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground mt-1">
            {metrics.srDistChart.map((d, i) => (
              <span key={d.name} className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ background: PIE_COLORS[i % PIE_COLORS.length] }} />
                {d.name} ({d.value})
              </span>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-base font-heading font-semibold mb-1">Revenue vs Collections</h2>
          <p className="text-xs text-muted-foreground mb-3">Invoiced revenue, receipts &amp; receivables (INR)</p>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.revenueCompare}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Bar dataKey="amount" radius={[6, 6, 0, 0]}>
                  <Cell fill="#145C78" />
                  <Cell fill="#15803D" />
                  <Cell fill="#B45309" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Bottom Row: Technician Workload, Spare Parts Attention, Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-heading font-semibold">Technician Workload</h2>
              <p className="text-xs text-muted-foreground">Completed vs pending work orders</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/technician-performance')}>
              Details <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.workloadChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="completed" stackId="a" fill="#0B9DAD" name="Completed" />
                <Bar dataKey="pending" stackId="a" fill="#477C9D" name="Pending" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-heading font-semibold">Spare Parts Attention</h2>
              <p className="text-xs text-muted-foreground">Items at or below reorder threshold</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/inventory')}>
              Inventory <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          {metrics.lowStockItems.length === 0 ? (
            <div className="text-sm text-muted-foreground py-8 text-center">All stocked items are above reorder level.</div>
          ) : (
            <ul className="divide-y divide-border">
              {metrics.lowStockItems.map((item) => (
                <li key={item.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <div className="flex items-center gap-2 min-w-0">
                    <Boxes className="h-4 w-4 text-[#B45309] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{item.name}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">{item.sku}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-semibold text-[#DC2626] tabular-nums">{item.avail} avail</div>
                    <div className="text-[10px] text-muted-foreground">Min: {item.min}</div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-base font-heading font-semibold">Recent Activity</h2>
              <p className="text-xs text-muted-foreground">Latest recorded business events</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/activity')}>
              All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <ul className="space-y-2.5">
            {metrics.activities.map((a) => (
              <li key={a.id} className="text-xs border-l-2 border-primary/40 pl-2.5 py-0.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-foreground truncate">{a.module} • {a.action}</span>
                  <span className="font-mono text-[10px] text-muted-foreground shrink-0">{a.recordRef}</span>
                </div>
                <div className="text-muted-foreground mt-0.5 line-clamp-1">{a.description}</div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
