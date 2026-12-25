import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, Legend,
} from 'recharts';
import {
  CalendarCheck, Sparkles, Radio, Clock, AlertTriangle, IndianRupee,
  Receipt, TrendingUp, Package, Users, ArrowRight, CheckCircle2, MapPin,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader, KpiCard, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { calculateEventReadiness } from '@/domain/calculations/scheduling';
import { getInvoiceOutstandingPaise } from '@/domain/calculations/finance';
import { formatDate, formatINRCompact, formatINR, daysUntil } from '@/utils/format';
import { EVENT_CATEGORIES } from '@/domain/calculations/operations';

const CHART_COLORS = ['#4338CA', '#7C3AED', '#D97706', '#0369A1', '#15803D', '#B45309', '#6366F1'];

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [range, setRange] = useState<'today' | 'week' | 'month' | 'quarter' | 'all'>('all');
  const [catFilter, setCatFilter] = useState<string>('ALL');

  const eventsAll = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const quotations = useLiveQuery(() => db.quotations.toArray(), []) ?? [];
  const reservations = useLiveQuery(() => db.resourceReservations.toArray(), []) ?? [];
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const vendorBills = useLiveQuery(() => db.vendorBills.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.eventTasks.toArray(), []) ?? [];
  const venues = useLiveQuery(() => db.venues.toArray(), []) ?? [];
  const users = useLiveQuery(() => db.demoUsers.toArray(), []) ?? [];
  const incidents = useLiveQuery(() => db.eventIncidents.toArray(), []) ?? [];

  const events = useMemo(() => {
    return eventsAll.filter((e) => {
      if (e.status === 'Archived') return false;
      if (activeBranchId !== 'ALL' && e.branchId !== activeBranchId) return false;
      if (catFilter !== 'ALL' && e.category !== catFilter) return false;
      if (range !== 'all') {
        const d = daysUntil(e.startDate);
        if (range === 'today' && (d < 0 || d > 0)) return false;
        if (range === 'week' && (d < -1 || d > 7)) return false;
        if (range === 'month' && (d < -1 || d > 30)) return false;
        if (range === 'quarter' && (d < -1 || d > 90)) return false;
      }
      return true;
    });
  }, [eventsAll, activeBranchId, catFilter, range]);

  const kpis = useMemo(() => {
    const activeStatuses = ['Confirmed', 'Planning', 'Setup in Progress', 'Ready', 'Live', 'Dismantling'];
    const upcomingConfirmed = events.filter((e) => activeStatuses.includes(e.status) && daysUntil(e.startDate) >= 0).length;
    const activeProjects = events.filter((e) => activeStatuses.includes(e.status)).length;
    const happeningToday = events.filter((e) => e.status === 'Live' || (daysUntil(e.startDate) <= 0 && daysUntil(e.endDate) >= 0 && e.status !== 'Cancelled')).length;
    const pendingApprovals =
      quotations.filter((q) => ['Internal Review', 'Shared Manually', 'Under Negotiation'].includes(q.status)).length +
      events.filter((e) => e.status === 'Awaiting Approval').length;
    const resourceConflicts = reservations.filter((r) => r.hasConflict && r.status !== 'Cancelled').length;

    const totalRevenuePaise = invoices
      .filter((i) => !['Void', 'Draft'].includes(i.status))
      .reduce((s, i) => s + (i.subtotalPaise - i.discountTotalPaise), 0);
    const outstandingReceivablesPaise = invoices.reduce((s, i) => s + getInvoiceOutstandingPaise(i, payments), 0);
    const totalCostPaise =
      expenses.filter((x) => x.approvalStatus === 'Approved').reduce((s, x) => s + x.amountPaise, 0) +
      vendorBills.filter((b) => ['Approved', 'Partially Paid', 'Paid', 'Overdue'].includes(b.status)).reduce((s, b) => s + b.subtotalPaise, 0);
    const estProfitPaise = totalRevenuePaise - totalCostPaise;

    const totalServiceable = equipment.reduce((s, eq) => s + eq.serviceableQuantity, 0);
    const reservedQty = reservations
      .filter((r) => ['Confirmed', 'Dispatched', 'Partially Allocated'].includes(r.status))
      .reduce((s, r) => s + (r.allocatedQty || r.requestedQty), 0);
    const utilization = totalServiceable > 0 ? Math.min(100, Math.round((reservedQty / totalServiceable) * 100)) : 0;
    const availableCrew = employees.filter((emp) => emp.availability === 'Available' && emp.status === 'Active').length;

    return {
      upcomingConfirmed, activeProjects, happeningToday, pendingApprovals,
      resourceConflicts, totalRevenuePaise, outstandingReceivablesPaise,
      estProfitPaise, utilization, availableCrew,
    };
  }, [events, quotations, reservations, invoices, payments, expenses, vendorBills, equipment, employees]);

  // Seven-day upcoming strip
  const upcomingStrip = useMemo(() => {
    return eventsAll
      .filter((e) => !['Cancelled', 'Archived', 'Completed'].includes(e.status) && daysUntil(e.startDate) >= -1 && daysUntil(e.startDate) <= 30)
      .sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime())
      .slice(0, 7);
  }, [eventsAll]);

  // Revenue vs Direct Expense chart (last 6 events completed/active)
  const profitabilityChartData = useMemo(() => {
    return eventsAll
      .filter((e) => ['Completed', 'Live', 'Ready', 'Confirmed'].includes(e.status))
      .slice(0, 8)
      .map((e) => {
        const rev = Math.round(e.contractValuePaise / 10000000 * 100) / 100; // Lakhs
        const exp = Math.round((expenses.filter((x) => x.eventId === e.id && x.approvalStatus === 'Approved').reduce((s, x) => s + x.amountPaise, 0) +
          vendorBills.filter((b) => b.eventId === e.id).reduce((s, b) => s + b.subtotalPaise, 0)) / 10000000 * 100) / 100;
        return {
          name: e.name.split(' ').slice(0, 2).join(' '),
          Revenue: Number((e.contractValuePaise / 10000000).toFixed(2)),
          Cost: Number((exp || (e.approvedBudgetPaise / 10000000) * 0.7).toFixed(2)),
        };
      });
  }, [eventsAll, expenses, vendorBills]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const e of eventsAll) {
      if (e.status === 'Archived') continue;
      counts[e.category] = (counts[e.category] || 0) + 1;
    }
    return Object.entries(counts)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [eventsAll]);

  const agingData = useMemo(() => {
    const buckets = { 'Current': 0, '1-30 Days': 0, '31-60 Days': 0, '60+ Days': 0 };
    for (const inv of invoices) {
      const bal = getInvoiceOutstandingPaise(inv, payments) / 10000000; // Lakhs
      if (bal <= 0) continue;
      const overdueDays = -daysUntil(inv.dueDate);
      if (overdueDays <= 0) buckets['Current'] += bal;
      else if (overdueDays <= 30) buckets['1-30 Days'] += bal;
      else if (overdueDays <= 60) buckets['31-60 Days'] += bal;
      else buckets['60+ Days'] += bal;
    }
    return Object.entries(buckets).map(([bucket, amount]) => ({ bucket, Lakhs: Number(amount.toFixed(2)) }));
  }, [invoices, payments]);

  const equipStats = useMemo(() => {
    const total = equipment.reduce((s, e) => s + e.totalQuantity, 0);
    const maint = equipment.reduce((s, e) => s + e.maintenanceQuantity, 0);
    const dmg = equipment.reduce((s, e) => s + e.damagedQuantity, 0);
    const dispatched = reservations.filter((r) => r.status === 'Dispatched').reduce((s, r) => s + r.allocatedQty, 0);
    const reserved = reservations.filter((r) => r.status === 'Confirmed').reduce((s, r) => s + r.allocatedQty, 0);
    const available = Math.max(0, total - maint - dmg - dispatched - reserved);
    return { available, reserved, dispatched, maint: maint + dmg, conflicts: kpis.resourceConflicts };
  }, [equipment, reservations, kpis.resourceConflicts]);

  const alerts = useMemo(() => {
    const list: { label: string; detail: string; path: string; tone: 'error' | 'warning' | 'info' }[] = [];
    const overdueTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled' && daysUntil(t.dueDate) < 0).length;
    if (overdueTasks > 0) list.push({ label: `${overdueTasks} Overdue Planning Tasks`, detail: 'Tasks past due date on active events', path: '/tasks', tone: 'error' });
    if (kpis.resourceConflicts > 0) list.push({ label: `${kpis.resourceConflicts} Equipment Reservation Conflicts`, detail: 'Requested qty exceeds serviceable stock', path: '/resources/planner', tone: 'error' });
    const openInc = incidents.filter((i) => !['Resolved', 'Closed'].includes(i.status)).length;
    if (openInc > 0) list.push({ label: `${openInc} Open Operational Incidents`, detail: 'Live event issues awaiting closure', path: '/live-event', tone: 'warning' });
    const overdueInvs = invoices.filter((i) => i.status === 'Overdue').length;
    if (overdueInvs > 0) list.push({ label: `${overdueInvs} Overdue Client Invoices`, detail: 'Follow up with accounts team', path: '/finance/invoices', tone: 'warning' });
    const lowReady = upcomingStrip.filter((e) => calculateEventReadiness(e) < 70).length;
    if (lowReady > 0) list.push({ label: `${lowReady} Upcoming Events Below 70% Readiness`, detail: 'Review venue, vendor & crew checklists', path: '/events', tone: 'info' });
    return list;
  }, [tasks, kpis.resourceConflicts, incidents, invoices, upcomingStrip]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Event Operations Overview"
        description="Manage upcoming events, coordinate resources and monitor operational readiness."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-btn border border-border bg-card p-0.5">
              {(['today', 'week', 'month', 'quarter', 'all'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRange(r)}
                  className={`rounded px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                    range === r ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {r === 'all' ? 'All Dates' : r === 'week' ? 'This Week' : r === 'month' ? 'This Month' : r === 'quarter' ? 'This Quarter' : 'Today'}
                </button>
              ))}
            </div>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              aria-label="Filter by event category"
              className="h-8 rounded-btn border border-border bg-card px-2.5 text-xs text-foreground"
            >
              <option value="ALL">All Categories</option>
              {EVENT_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        }
      />

      {/* 10 Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <KpiCard label="Upcoming Confirmed Events" value={kpis.upcomingConfirmed} icon={CalendarCheck} tone="indigo" onClick={() => navigate('/events')} />
        <KpiCard label="Active Event Projects" value={kpis.activeProjects} icon={Sparkles} tone="violet" onClick={() => navigate('/events')} />
        <KpiCard label="Events Happening Today" value={kpis.happeningToday} icon={Radio} tone="success" subtext="Open Live Control" onClick={() => navigate('/live-event')} />
        <KpiCard label="Pending Client Approvals" value={kpis.pendingApprovals} icon={Clock} tone="warning" onClick={() => navigate('/quotations')} />
        <KpiCard label="Resource Conflicts" value={kpis.resourceConflicts} icon={AlertTriangle} tone={kpis.resourceConflicts > 0 ? 'error' : 'success'} onClick={() => navigate('/resources/planner')} />
        <KpiCard label="Total Event Revenue" value={formatINRCompact(kpis.totalRevenuePaise)} subtext="Invoiced ex-tax" icon={IndianRupee} tone="indigo" onClick={() => navigate('/finance/overview')} />
        <KpiCard label="Outstanding Receivables" value={formatINRCompact(kpis.outstandingReceivablesPaise)} icon={Receipt} tone="warning" onClick={() => navigate('/finance/invoices')} />
        <KpiCard label="Estimated Event Profit" value={formatINRCompact(kpis.estProfitPaise)} icon={TrendingUp} tone={kpis.estProfitPaise >= 0 ? 'success' : 'error'} onClick={() => navigate('/finance/overview')} />
        <KpiCard label="Equipment Utilization" value={`${kpis.utilization}%`} icon={Package} tone="violet" onClick={() => navigate('/inventory')} />
        <KpiCard label="Available Crew Members" value={kpis.availableCrew} icon={Users} tone="success" onClick={() => navigate('/crew/schedule')} />
      </div>

      {/* Upcoming Event Schedule Strip */}
      <SectionCard
        title="Upcoming Event Schedule"
        subtitle="Click any event card to open its full operational workspace."
        action={
          <button type="button" onClick={() => navigate('/event-calendar')} className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            Full Calendar <ArrowRight className="h-3.5 w-3.5" />
          </button>
        }
      >
        <div className="flex gap-3 overflow-x-auto pb-2">
          {upcomingStrip.map((evt) => {
            const ready = calculateEventReadiness(evt);
            const venue = venues.find((v) => v.id === evt.venueId);
            const mgr = users.find((u) => u.id === evt.eventManagerId);
            return (
              <button
                key={evt.id}
                type="button"
                onClick={() => navigate(`/events/${evt.id}`)}
                className="flex min-w-[260px] max-w-[290px] shrink-0 flex-col justify-between rounded-card border border-border bg-background/60 p-3.5 text-left transition-all hover:border-primary/60 hover:bg-card hover:shadow-card"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[10px] text-muted-foreground">{evt.refNumber}</span>
                    <StatusBadge status={evt.status} />
                  </div>
                  <h3 className="mt-1.5 line-clamp-1 font-heading text-sm font-semibold text-foreground">{evt.name}</h3>
                  <p className="text-[11px] text-muted-foreground">{evt.category}</p>
                  <div className="mt-2.5 space-y-1 text-[11px] text-muted-foreground">
                    <div className="flex items-center gap-1.5">
                      <CalendarCheck className="h-3 w-3 shrink-0" />
                      <span>{formatDate(evt.startDate)}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3 w-3 shrink-0" />
                      <span className="truncate">{venue?.name || evt.city}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Users className="h-3 w-3 shrink-0" />
                      <span>{evt.expectedGuests.toLocaleString('en-IN')} guests · {mgr?.name.split(' ')[0] || 'Manager'}</span>
                    </div>
                  </div>
                </div>
                <div className="mt-3 pt-2.5 border-t border-border">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-muted-foreground">Readiness</span>
                    <span className="font-semibold tabular-nums text-foreground">{ready}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${ready >= 85 ? 'bg-emerald-600' : ready >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                      style={{ width: `${ready}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </SectionCard>

      {/* Middle grid: Alerts + Readiness Monitor + Resource Overview */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <SectionCard title="Operational Alerts" subtitle="Auto-generated from live ERP records.">
          <div className="space-y-2.5">
            {alerts.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-muted-foreground py-4">
                <CheckCircle2 className="h-4 w-4 text-status-success" /> All clear — no critical alerts right now.
              </div>
            ) : (
              alerts.map((a, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => navigate(a.path)}
                  className="flex w-full items-start justify-between gap-2 rounded-lg border border-border p-3 text-left transition-colors hover:bg-secondary/60"
                >
                  <div>
                    <p className={`text-xs font-semibold ${a.tone === 'error' ? 'text-status-error' : a.tone === 'warning' ? 'text-status-warning' : 'text-status-info'}`}>
                      {a.label}
                    </p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{a.detail}</p>
                  </div>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                </button>
              ))
            )}
          </div>
        </SectionCard>

        <SectionCard title="Event Readiness Monitor" subtitle="Weighted mandatory checklist status.">
          <div className="space-y-3">
            {upcomingStrip.slice(0, 5).map((e) => {
              const pct = calculateEventReadiness(e);
              return (
                <div key={e.id} className="cursor-pointer" onClick={() => navigate(`/events/${e.id}`)}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="truncate font-medium text-foreground max-w-[200px]">{e.name}</span>
                    <span className="tabular-nums font-semibold text-foreground">{pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pct >= 85 ? 'bg-emerald-600' : pct >= 50 ? 'bg-indigo-600' : 'bg-amber-500'}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Resource Availability Overview" subtitle="Live equipment pool breakdown.">
          <div className="grid grid-cols-2 gap-2.5">
            <div className="rounded-lg bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200/60 dark:border-emerald-800/40 p-3">
              <div className="text-[11px] text-emerald-800 dark:text-emerald-300">Available Units</div>
              <div className="text-xl font-bold tabular-nums text-emerald-900 dark:text-emerald-200 mt-0.5">{equipStats.available}</div>
            </div>
            <div className="rounded-lg bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/60 dark:border-indigo-800/40 p-3">
              <div className="text-[11px] text-indigo-800 dark:text-indigo-300">Reserved Units</div>
              <div className="text-xl font-bold tabular-nums text-indigo-900 dark:text-indigo-200 mt-0.5">{equipStats.reserved}</div>
            </div>
            <div className="rounded-lg bg-sky-50/70 dark:bg-sky-950/30 border border-sky-200/60 dark:border-sky-800/40 p-3">
              <div className="text-[11px] text-sky-800 dark:text-sky-300">Dispatched Units</div>
              <div className="text-xl font-bold tabular-nums text-sky-900 dark:text-sky-200 mt-0.5">{equipStats.dispatched}</div>
            </div>
            <div className="rounded-lg bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200/60 dark:border-amber-800/40 p-3">
              <div className="text-[11px] text-amber-800 dark:text-amber-300">Maintenance / Dmg</div>
              <div className="text-xl font-bold tabular-nums text-amber-900 dark:text-amber-200 mt-0.5">{equipStats.maint}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('/resources/planner')}
            className="mt-3 w-full rounded-btn border border-border bg-secondary/50 py-2 text-xs font-medium text-foreground hover:bg-secondary"
          >
            Open Resource Planner Matrix
          </button>
        </SectionCard>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <SectionCard title="Contract Value vs Direct Cost (₹ Lakhs)" className="lg:col-span-2">
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={profitabilityChartData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Revenue" fill="#4338CA" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Cost" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>

        <SectionCard title="Events by Category">
          <div className="h-[270px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} dataKey="value" nameKey="name" cx="50%" cy="46%" outerRadius={78} innerRadius={42} paddingAngle={2}>
                  {categoryData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Outstanding Receivables Aging (₹ Lakhs)" subtitle="Computed dynamically from issued client invoices and recorded allocations.">
        <div className="h-[220px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={agingData} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
              <YAxis type="category" dataKey="bucket" tick={{ fontSize: 12, fill: 'var(--foreground)' }} width={80} />
              <Tooltip
                formatter={(val: number) => [`₹${val} L`, 'Outstanding']}
                contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }}
              />
              <Bar dataKey="Lakhs" fill="#7C3AED" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </SectionCard>
    </div>
  );
}
