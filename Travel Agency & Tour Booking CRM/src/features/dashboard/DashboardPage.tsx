import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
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
import {
  AlertTriangle,
  ArrowRight,
  CalendarDays,
  Compass,
  FileText,
  IndianRupee,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PageHeader,
  Select,
  StatCard,
  StatusBadge,
} from '@/components/ui/primitives';
import { formatCompactINR, formatDate, formatINR, toISODate } from '@/utils/format';

const CHART_COLORS = ['#185A9D', '#E68152', '#19865D', '#347FC1', '#B7791F', '#C44150', '#64758A'];

const PIPELINE_OVERVIEW_STAGES = [
  'New Lead',
  'Contacted',
  'Requirements Collected',
  'Itinerary Preparing',
  'Quotation Sent — Demo',
  'Negotiation',
  'Booking Confirmed',
  'Lost',
];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [dateRange, setDateRange] = useState<'7' | '30' | '90' | 'fy'>('90');
  const today = toISODate();

  const data = useLiveQuery(async () => {
    const [leads, enquiries, quotations, bookings, departures, payments, supplierBills, followUps, refunds, logs, employees, settings] =
      await Promise.all([
        db.leads.toArray(),
        db.enquiries.toArray(),
        db.quotations.toArray(),
        db.bookings.toArray(),
        db.departures.toArray(),
        db.payments.toArray(),
        db.supplierBills.toArray(),
        db.followUps.toArray(),
        db.refunds.toArray(),
        db.activityLogs.orderBy('timestamp').reverse().limit(12).toArray(),
        db.employees.toArray(),
        db.settings.get('default'),
      ]);
    return { leads, enquiries, quotations, bookings, departures, payments, supplierBills, followUps, refunds, logs, employees, settings };
  }, []);

  const scoped = useMemo(() => {
    if (!data) return null;
    const byBranch = <T extends { branchId: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((i) => i.branchId === branchId);

    const leads = byBranch(data.leads);
    const enquiries = byBranch(data.enquiries);
    const quotations = byBranch(data.quotations);
    const bookings = byBranch(data.bookings);
    const departures = byBranch(data.departures);
    const payments = byBranch(data.payments);
    const supplierBills = byBranch(data.supplierBills);
    const followUps = byBranch(data.followUps);
    const refunds = byBranch(data.refunds);
    const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
    const completedBookings = bookings.filter((b) => b.status === 'Completed');
    const minMargin = data.settings?.minMarginThreshold ?? 12;

    const kpis = {
      newLeadsToday: leads.filter((l) => l.createdAt.slice(0, 10) === today).length,
      activeEnquiries: enquiries.filter((e) => !['Converted', 'Closed'].includes(e.status)).length,
      qualifiedLeads: leads.filter((l) => l.stage === 'Qualified').length,
      quotationsPending: quotations.filter((q) => ['Draft', 'Approval Required', 'Shared — Demo'].includes(q.status)).length,
      confirmedBookings: activeBookings.length,
      upcomingDepartures: departures.filter((d) => d.departureDate >= today && d.status !== 'Cancelled').length,
      totalTravelers: activeBookings.filter((b) => b.departureDate >= today).reduce((s, b) => s + b.totalTravelers, 0),
      todayCollections: payments.filter((p) => p.paymentDate === today && p.status !== 'Reversed').reduce((s, p) => s + p.amount, 0),
      outstandingCustomer: activeBookings.reduce((s, b) => s + b.outstandingAmount, 0),
      outstandingSupplier: supplierBills.filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.outstandingAmount, 0),
      estimatedProfit: activeBookings.reduce((s, b) => s + (b.netSellingAmount - b.estimatedSupplierCost), 0),
      realizedProfit: completedBookings.reduce((s, b) => s + (b.netSellingAmount - (b.confirmedSupplierCost || b.estimatedSupplierCost) - b.directExpenses), 0),
    };

    const pipelineStages = PIPELINE_OVERVIEW_STAGES.map((stage) => {
      const items = leads.filter((l) => l.stage === stage);
      return {
        stage,
        count: items.length,
        value: items.reduce((s, l) => s + l.approxBudget, 0),
      };
    });

    // Monthly Sales & Collections
    const monthBuckets = new Map<string, { month: string; booked: number; collected: number; outstanding: number }>();
    activeBookings.forEach((b) => {
      const key = b.bookingDate.slice(0, 7);
      const curr = monthBuckets.get(key) || { month: key, booked: 0, collected: 0, outstanding: 0 };
      curr.booked += b.totalBookingValue;
      curr.collected += b.amountPaid;
      curr.outstanding += b.outstandingAmount;
      monthBuckets.set(key, curr);
    });
    const monthlySeries = Array.from(monthBuckets.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(dateRange === '7' ? -2 : dateRange === '30' ? -3 : dateRange === '90' ? -6 : -12);

    // Destination Performance
    const destMap = new Map<string, { name: string; bookings: number; travelers: number; value: number; profit: number }>();
    activeBookings.forEach((b) => {
      const d = destMap.get(b.destinationName) || { name: b.destinationName, bookings: 0, travelers: 0, value: 0, profit: 0 };
      d.bookings += 1;
      d.travelers += b.totalTravelers;
      d.value += b.totalBookingValue;
      d.profit += b.netSellingAmount - b.estimatedSupplierCost;
      destMap.set(b.destinationName, d);
    });
    const topDestinations = Array.from(destMap.values())
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    // Booking Source Breakdown
    const sourceMap = new Map<string, number>();
    leads.forEach((l) => {
      sourceMap.set(l.source, (sourceMap.get(l.source) || 0) + 1);
    });
    const sourceData = Array.from(sourceMap.entries())
      .map(([name, value]) => ({ name: name.replace(' — Demo', ''), value }))
      .sort((a, b) => b.value - a.value);

    const upcomingDeps = departures
      .filter((d) => d.departureDate >= today && d.status !== 'Cancelled')
      .sort((a, b) => a.departureDate.localeCompare(b.departureDate))
      .slice(0, 6);

    const lowMarginBookings = activeBookings.filter((b) => {
      if (b.netSellingAmount <= 0) return false;
      const margin = ((b.netSellingAmount - b.estimatedSupplierCost) / b.netSellingAmount) * 100;
      return margin < minMargin;
    });

    const attention = {
      pendingDeposits: activeBookings.filter((b) => b.status === 'Pending Deposit').length,
      overdueFollowUps: followUps.filter((f) => f.status === 'Overdue').length,
      dueTodayFollowUps: followUps.filter((f) => f.status === 'Due').length,
      pendingSupplierBills: supplierBills.filter((s) => s.outstandingAmount > 0 && s.status !== 'Cancelled').length,
      lowMarginCount: lowMarginBookings.length,
      pendingRefunds: refunds.filter((r) => r.status === 'Requested').length,
    };

    const empName = (id?: string) => data.employees.find((e) => e.id === id)?.name || 'Unassigned';

    return {
      kpis,
      pipelineStages,
      monthlySeries,
      topDestinations,
      sourceData,
      upcomingDeps,
      followUps: followUps
        .filter((f) => ['Due', 'Overdue'].includes(f.status))
        .sort((a, b) => a.followUpDate.localeCompare(b.followUpDate))
        .slice(0, 6),
      attention,
      logs: data.logs.slice(0, 8),
      empName,
    };
  }, [data, branchId, dateRange, today]);

  if (!scoped) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        Loading travel business dashboard...
      </div>
    );
  }

  const { kpis, pipelineStages, monthlySeries, topDestinations, sourceData, upcomingDeps, followUps, attention, logs, empName } = scoped;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Travel Business Dashboard"
        subtitle="Real-time overview calculated from persistent demonstration records across CRM, departures, operations & finance."
        actions={
          <>
            <Select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value as '7' | '30' | '90' | 'fy')}
              className="w-[160px]"
              aria-label="Chart date range"
            >
              <option value="7">Last 7 Days View</option>
              <option value="30">Last 30 Days View</option>
              <option value="90">Last 90 Days View</option>
              <option value="fy">Financial Year</option>
            </Select>
            <Button onClick={() => navigate('/bookings/new')}>New Booking</Button>
          </>
        }
      />

      {/* Core KPIs Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="New Leads Today"
          value={kpis.newLeadsToday}
          hint={`${kpis.qualifiedLeads} qualified leads active`}
          icon={<UserPlus className="h-5 w-5" />}
          tone="info"
          onClick={() => navigate('/leads')}
        />
        <StatCard
          label="Active Enquiries"
          value={kpis.activeEnquiries}
          hint={`${kpis.quotationsPending} quotations pending`}
          icon={<FileText className="h-5 w-5" />}
          tone="primary"
          onClick={() => navigate('/enquiries')}
        />
        <StatCard
          label="Confirmed Bookings"
          value={kpis.confirmedBookings}
          hint={`${kpis.totalTravelers} travelers scheduled`}
          icon={<Compass className="h-5 w-5" />}
          tone="success"
          onClick={() => navigate('/bookings')}
        />
        <StatCard
          label="Upcoming Departures"
          value={kpis.upcomingDepartures}
          hint="Fixed group departure batches"
          icon={<CalendarDays className="h-5 w-5" />}
          tone="accent"
          onClick={() => navigate('/departures')}
        />
        <StatCard
          label="Today's Collections"
          value={formatINR(kpis.todayCollections)}
          hint="Simulated local receipts"
          icon={<IndianRupee className="h-5 w-5" />}
          tone="success"
          onClick={() => navigate('/finance/payments')}
        />
        <StatCard
          label="Customer Receivables"
          value={formatCompactINR(kpis.outstandingCustomer)}
          hint="Uncollected booking balance"
          icon={<Wallet className="h-5 w-5" />}
          tone="warning"
          onClick={() => navigate('/billing')}
        />
        <StatCard
          label="Supplier Payables"
          value={formatCompactINR(kpis.outstandingSupplier)}
          hint="Open supplier bill balances"
          icon={<Users className="h-5 w-5" />}
          tone="danger"
          onClick={() => navigate('/suppliers/settlements')}
        />
        <StatCard
          label="Estimated Gross Profit"
          value={formatCompactINR(kpis.estimatedProfit)}
          hint={`Realized (completed): ${formatCompactINR(kpis.realizedProfit)}`}
          icon={<TrendingUp className="h-5 w-5" />}
          tone="primary"
          onClick={() => navigate('/finance/profitability')}
        />
      </div>

      {/* Pipeline Overview Strip */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Pipeline Overview</CardTitle>
          <Button variant="ghost" size="sm" onClick={() => navigate('/pipeline')}>
            Open Pipeline Board <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-8">
            {pipelineStages.map((s) => (
              <button
                key={s.stage}
                type="button"
                onClick={() => navigate(`/pipeline?stage=${encodeURIComponent(s.stage)}`)}
                className="rounded-lg border border-border bg-surface-secondary/40 p-3 text-left hover:border-primary/50 hover:bg-surface-secondary transition-colors"
              >
                <div className="text-[11px] font-medium text-muted-foreground truncate" title={s.stage}>
                  {s.stage}
                </div>
                <div className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
                  {s.count}
                </div>
                <div className="mt-0.5 text-[11px] font-medium text-primary tabular-nums">
                  {formatCompactINR(s.value)}
                </div>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Monthly Sales &amp; Collections</CardTitle>
            <span className="text-xs text-muted-foreground">Bookings vs Collected vs Outstanding</span>
          </CardHeader>
          <CardContent>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlySeries} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                  <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--text-secondary)' }} />
                  <YAxis
                    tickFormatter={(v) => `₹${Math.round(v / 1000)}k`}
                    tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  />
                  <Tooltip
                    formatter={(val: number) => formatINR(val)}
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="booked" name="Booked Value" fill="#185A9D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="collected" name="Collected" fill="#19865D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outstanding" name="Outstanding" fill="#E68152" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lead Source Breakdown</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[290px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={sourceData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={56}
                    outerRadius={88}
                    paddingAngle={2}
                  >
                    {sourceData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--bg-surface)',
                      borderColor: 'var(--border-color)',
                      borderRadius: 10,
                      fontSize: 12,
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Destination Performance & Attention Panel */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>Destination Performance</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/reports')}>
              Full Reports <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-surface-secondary/60 text-[12px] uppercase text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-5 py-2.5">Destination</th>
                  <th className="px-4 py-2.5 text-right">Bookings</th>
                  <th className="px-4 py-2.5 text-right">Travelers</th>
                  <th className="px-4 py-2.5 text-right">Booking Value</th>
                  <th className="px-5 py-2.5 text-right">Est. Gross Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {topDestinations.map((d) => (
                  <tr key={d.name} className="hover:bg-surface-secondary/40">
                    <td className="px-5 py-3 font-medium">{d.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{d.bookings}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{d.travelers}</td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">{formatINR(d.value)}</td>
                    <td className="px-5 py-3 text-right tabular-nums text-success font-medium">
                      {formatINR(d.profit)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Financial &amp; Ops Attention
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {[
              { label: 'Customer Deposits Pending', val: attention.pendingDeposits, link: '/bookings', tone: 'text-warning' },
              { label: 'Overdue Follow-ups', val: attention.overdueFollowUps, link: '/follow-ups', tone: 'text-danger' },
              { label: 'Follow-ups Due Today', val: attention.dueTodayFollowUps, link: '/follow-ups', tone: 'text-info' },
              { label: 'Supplier Bills Payable', val: attention.pendingSupplierBills, link: '/suppliers/settlements', tone: 'text-warning' },
              { label: 'Low-Margin Bookings (<Threshold)', val: attention.lowMarginCount, link: '/finance/profitability', tone: 'text-danger' },
              { label: 'Refund Requests Pending', val: attention.pendingRefunds, link: '/cancellations', tone: 'text-warning' },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => navigate(item.link)}
                className="flex w-full items-center justify-between rounded-lg border border-border px-3.5 py-2.5 text-left hover:bg-surface-secondary/60 transition-colors"
              >
                <span className="text-xs font-medium text-foreground">{item.label}</span>
                <span className={`font-heading text-sm font-bold tabular-nums ${item.tone}`}>
                  {item.val}
                </span>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Upcoming Departures & Follow-up Queue + Activity */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Tour Departures</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/departures')}>
              View All
            </Button>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-secondary/60 uppercase text-muted-foreground">
                <tr className="border-b border-border">
                  <th className="px-4 py-2.5">Ref / Package</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5 text-right">Seats</th>
                  <th className="px-3 py-2.5">Coordinator</th>
                  <th className="px-4 py-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {upcomingDeps.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => navigate('/departures')}
                    className="hover:bg-surface-secondary/45 cursor-pointer"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-semibold text-primary tabular-nums">{d.referenceNumber}</div>
                      <div className="text-muted-foreground truncate max-w-[190px]">{d.packageName}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">{formatDate(d.departureDate)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums whitespace-nowrap">
                      <strong>{d.confirmedTravelers}</strong>/{d.totalCapacity}
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">{empName(d.coordinatorId)}</td>
                    <td className="px-4 py-2.5">
                      <StatusBadge status={d.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader>
              <CardTitle>Follow-up Queue</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/follow-ups')}>
                Manage
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {followUps.map((f) => (
                <div key={f.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                  <div className="min-w-0">
                    <div className="font-semibold text-foreground truncate">{f.customerName}</div>
                    <div className="text-muted-foreground truncate">
                      {f.category} · {f.relatedRef} · {formatDate(f.followUpDate)} {f.followUpTime}
                    </div>
                  </div>
                  <StatusBadge status={f.status} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Recent Activity</CardTitle>
              <Button variant="ghost" size="sm" onClick={() => navigate('/activity')}>
                Full Log
              </Button>
            </CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {logs.map((l) => (
                <div key={l.id} className="px-4 py-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground">{l.action}</span>
                    <span className="text-[11px] text-subtle-foreground tabular-nums">
                      {formatDate(l.timestamp)}
                    </span>
                  </div>
                  <p className="mt-0.5 text-muted-foreground line-clamp-1">{l.description}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
