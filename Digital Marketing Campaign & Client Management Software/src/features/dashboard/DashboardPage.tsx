import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Building2,
  Megaphone,
  ListChecks,
  CheckCircle2,
  CalendarDays,
  ReceiptIndianRupee,
  Contact,
  TrendingUp,
  IndianRupee,
  RotateCcw,
  AlertCircle,
  Sparkles,
  Plus,
  ArrowUpRight,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { aggregatePerformance } from '@/domain/campaignAnalytics';
import { formatCompactNumber, formatINRFromPaise, formatShortDate, formatPercent } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';

type TrendMetric = 'impressions' | 'clicks' | 'leads' | 'spend';

export function DashboardPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [clientFilter, setClientFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [trendMetric, setTrendMetric] = useState<TrendMetric>('impressions');

  const data = useLiveQuery(async () => {
    const [
      clients,
      campaigns,
      snapshots,
      deliverables,
      approvals,
      calendar,
      invoices,
      agreements,
      monthlyPeriods,
      payments,
    ] = await Promise.all([
      db.clients.toArray(),
      db.campaigns.toArray(),
      db.performanceSnapshots.toArray(),
      db.creativeDeliverables.toArray(),
      db.approvals.toArray(),
      db.contentCalendar.toArray(),
      db.invoices.toArray(),
      db.serviceAgreements.toArray(),
      db.monthlyDeliverablePeriods.toArray(),
      db.clientPayments.toArray(),
    ]);
    return {
      clients,
      campaigns,
      snapshots,
      deliverables,
      approvals,
      calendar,
      invoices,
      agreements,
      monthlyPeriods,
      payments,
    };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const branchClients =
      activeBranchId === 'all'
        ? data.clients
        : data.clients.filter((c) => c.branchId === activeBranchId);
    const filteredClients =
      clientFilter === 'all'
        ? branchClients
        : branchClients.filter((c) => c.id === clientFilter);
    const clientIds = new Set(filteredClients.map((c) => c.id));

    const campaigns = data.campaigns.filter(
      (c) =>
        clientIds.has(c.clientId) &&
        (channelFilter === 'all' || c.channel === channelFilter),
    );
    const campIds = new Set(campaigns.map((c) => c.id));

    const scopedSnaps = data.snapshots.filter(
      (s) =>
        s.reportingLevel === 'campaign' &&
        campIds.has(s.campaignId) &&
        (channelFilter === 'all' || s.channel === channelFilter),
    );

    const perf = aggregatePerformance(scopedSnaps, 'campaign');

    // Trend by date
    const byDate = new Map<string, { date: string; impressions: number; clicks: number; leads: number; spend: number }>();
    for (const s of scopedSnaps) {
      const curr = byDate.get(s.date) ?? { date: s.date, impressions: 0, clicks: 0, leads: 0, spend: 0 };
      curr.impressions += s.impressions;
      curr.clicks += s.clicks;
      curr.leads += s.leads;
      curr.spend += Math.round(s.spendPaise / 100);
      byDate.set(s.date, curr);
    }
    const trendData = Array.from(byDate.values())
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((d) => ({ ...d, label: formatShortDate(d.date) }));

    // Pipeline by status
    const pipelineOrder = [
      'Brief Received',
      'Assigned',
      'In Production',
      'Internal Review',
      'Client Review',
      'Revision Required',
      'Approved',
      'Completed',
    ];
    const clientDel = data.deliverables.filter((d) => clientIds.has(d.clientId));
    const pipelineData = pipelineOrder.map((st) => ({
      name: st.replace('Brief Received', 'Brief').replace('Internal Review', 'Int. Rev').replace('Client Review', 'Cli. Rev').replace('Revision Required', 'Revisions').replace('In Production', 'Production'),
      count: clientDel.filter((d) => d.status === st).length,
    }));

    // Top campaigns pacing
    const budgetData = campaigns.slice(0, 6).map((c) => {
      const campSpend = scopedSnaps
        .filter((s) => s.campaignId === c.id)
        .reduce((sum, s) => sum + s.spendPaise, 0);
      return {
        name: c.name.length > 18 ? `${c.name.slice(0, 18)}…` : c.name,
        Approved: Math.round(c.approvedBudgetPaise / 100),
        Recorded: Math.round(campSpend / 100),
      };
    });

    const activeClientsCount = filteredClients.filter((c) => c.status === 'Active').length;
    const activeCampaignsCount = campaigns.filter((c) => c.status === 'Active — Demo Record').length;
    const deliverablesDue = data.monthlyPeriods
      .filter((p) => clientIds.has(p.clientId))
      .reduce(
        (sum, p) =>
          sum +
          Math.max(0, p.contractedPosters - p.completedPosters) +
          Math.max(0, p.contractedReels - p.completedReels),
        0,
      );
    const pendingApprovals = data.approvals.filter(
      (a) =>
        clientIds.has(a.clientId) &&
        (a.status === 'Awaiting Review' || a.status === 'Submitted — Demo Record'),
    ).length;
    const scheduledContent = data.calendar.filter(
      (e) => clientIds.has(e.clientId) && e.publishingStatus === 'Scheduled — Local Demo',
    ).length;

    const clientInvoices = data.invoices.filter((i) => clientIds.has(i.clientId) && i.status !== 'Voided');
    const monthlyAgencyInvoicedPaise = clientInvoices.reduce(
      (sum, i) => sum + (i.subtotalPaise - i.discountPaise),
      0,
    );
    const outstandingPaymentsPaise = clientInvoices.reduce(
      (sum, i) => sum + Math.max(0, i.totalPaise - i.allocatedPaidPaise),
      0,
    );
    const agencyCollectionsPaise = data.payments
      .filter((p) => clientIds.has(p.clientId) && !p.isAdFundDeposit)
      .reduce((sum, p) => sum + p.amountPaise, 0);

    const thirtyDaysLater = new Date();
    thirtyDaysLater.setDate(thirtyDaysLater.getDate() + 30);
    const soonISO = thirtyDaysLater.toISOString().slice(0, 10);
    const upcomingRenewals = data.agreements.filter(
      (a) => clientIds.has(a.clientId) && a.status === 'Active' && a.endDate <= soonISO,
    ).length;

    const upcomingCalendar = data.calendar
      .filter((e) => clientIds.has(e.clientId) && e.publishingStatus !== 'Recorded Published — Demo')
      .sort((a, b) => a.plannedDate.localeCompare(b.plannedDate))
      .slice(0, 6);

    const revenueChart = [
      { name: 'Agency Invoiced', amount: Math.round(monthlyAgencyInvoicedPaise / 100) },
      { name: 'Collected', amount: Math.round(agencyCollectionsPaise / 100) },
      { name: 'Outstanding', amount: Math.round(outstandingPaymentsPaise / 100) },
    ];

    return {
      branchClients,
      campaigns,
      perf,
      trendData,
      pipelineData,
      budgetData,
      revenueChart,
      upcomingCalendar,
      activeClientsCount,
      activeCampaignsCount,
      deliverablesDue,
      pendingApprovals,
      scheduledContent,
      monthlyAgencyInvoicedPaise,
      outstandingPaymentsPaise,
      upcomingRenewals,
    };
  }, [data, activeBranchId, clientFilter, channelFilter]);

  if (!computed || !data) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-lg bg-secondary animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-card border border-border animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  const kpis = [
    { label: 'Active Clients', value: String(computed.activeClientsCount), sub: 'Portfolio accounts', icon: Building2, path: '/clients', color: 'text-[#6944B3]' },
    { label: 'Active Campaigns', value: String(computed.activeCampaignsCount), sub: 'Demo records running', icon: Megaphone, path: '/campaigns', color: 'text-[#2563EB]' },
    { label: 'Deliverables Due', value: String(computed.deliverablesDue), sub: 'Remaining this month', icon: ListChecks, path: '/monthly-deliverables', color: 'text-[#9366D9]' },
    { label: 'Approvals Pending', value: String(computed.pendingApprovals), sub: 'Awaiting client review', icon: CheckCircle2, path: '/approvals', color: 'text-[#B45309]' },
    { label: 'Content Scheduled', value: String(computed.scheduledContent), sub: 'Local demo plan', icon: CalendarDays, path: '/content-calendar', color: 'text-[#0E998B]' },
    { label: 'Recorded Ad Spend', value: formatINRFromPaise(computed.perf.spendPaise), sub: 'Client media (separate)', icon: ReceiptIndianRupee, path: '/ad-spend', color: 'text-[#EB6C72]' },
    { label: 'Campaign Leads', value: formatCompactNumber(computed.perf.leads), sub: `CTR ${formatPercent(computed.perf.ctr)}`, icon: Contact, path: '/campaign-leads', color: 'text-[#0E998B]' },
    { label: 'Recorded CPL', value: computed.perf.cplPaise !== null ? formatINRFromPaise(computed.perf.cplPaise) : 'N/A', sub: 'Cost per attributed lead', icon: Sparkles, path: '/performance', color: 'text-[#7C3AED]' },
    { label: 'Conversions', value: formatCompactNumber(computed.perf.conversions), sub: 'Simulated records', icon: TrendingUp, path: '/conversions', color: 'text-[#15803D]' },
    { label: 'Agency Invoiced', value: formatINRFromPaise(computed.monthlyAgencyInvoicedPaise), sub: 'Service revenue (excl. ad spend)', icon: IndianRupee, path: '/invoices', color: 'text-[#6944B3]' },
    { label: 'Upcoming Renewals', value: String(computed.upcomingRenewals), sub: 'Next 30 days', icon: RotateCcw, path: '/renewals', color: 'text-[#B45309]' },
    { label: 'Outstanding Due', value: formatINRFromPaise(computed.outstandingPaymentsPaise), sub: 'Receivable balance', icon: AlertCircle, path: '/collections', color: 'text-[#DC2626]' },
  ];

  const trendColors: Record<TrendMetric, string> = {
    impressions: '#6944B3',
    clicks: '#0E998B',
    leads: '#EB6C72',
    spend: '#2563EB',
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Agency Growth Overview"
        description="Real-time operational snapshot across clients, campaigns, creative production, advertising spend and agency revenue."
        badge="Live Local Data"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            <select
              value={clientFilter}
              onChange={(e) => setClientFilter(e.target.value)}
              aria-label="Filter dashboard by client"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-[12px]"
            >
              <option value="all">All Clients</option>
              {computed.branchClients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.businessName}
                </option>
              ))}
            </select>
            <select
              value={channelFilter}
              onChange={(e) => setChannelFilter(e.target.value)}
              aria-label="Filter dashboard by channel"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-[12px]"
            >
              <option value="all">All Channels</option>
              <option value="Meta Ads">Meta Ads</option>
              <option value="Google Search Ads">Google Search Ads</option>
              <option value="Google Display Ads">Google Display Ads</option>
              <option value="YouTube Ads">YouTube Ads</option>
              <option value="Instagram">Instagram</option>
              <option value="LinkedIn">LinkedIn</option>
            </select>
          </div>
        }
      />

      {/* Quick Actions Strip */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {[
          { label: 'Add Lead', path: '/leads' },
          { label: 'Register Client', path: '/clients' },
          { label: 'Create Campaign', path: '/campaigns' },
          { label: 'Content Brief', path: '/creative-briefs' },
          { label: 'Schedule Content', path: '/content-calendar' },
          { label: 'Client Report', path: '/client-reports' },
          { label: 'Create Invoice', path: '/invoices' },
          { label: 'Record Payment', path: '/payments' },
        ].map((qa) => (
          <button
            key={qa.path}
            type="button"
            onClick={() => navigate(qa.path)}
            className="inline-flex h-8 flex-shrink-0 items-center gap-1 rounded-full border border-border bg-card px-3 text-[12px] font-medium text-foreground hover:border-primary/50 hover:bg-secondary transition-colors"
          >
            <Plus className="h-3.5 w-3.5 text-primary" />
            {qa.label}
          </button>
        ))}
      </div>

      {/* 12 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={() => navigate(kpi.path)}
              className="group rounded-xl border border-border bg-card p-3.5 text-left shadow-sm hover:border-primary/50 hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-[11px] font-semibold text-muted-foreground truncate">
                  {kpi.label}
                </span>
                <Icon className={`h-4 w-4 flex-shrink-0 ${kpi.color}`} />
              </div>
              <div className="font-metric text-xl font-bold text-foreground tracking-tight">
                {kpi.value}
              </div>
              <div className="mt-1 flex items-center justify-between text-[10.5px] text-muted-foreground">
                <span className="truncate">{kpi.sub}</span>
                <ArrowUpRight className="h-3 w-3 opacity-0 group-hover:opacity-100 text-primary transition-opacity flex-shrink-0" />
              </div>
            </button>
          );
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Marketing Performance Trend (Single scale per selected metric) */}
        <div className="lg:col-span-2 rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Marketing Performance Trend
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Campaign-level daily snapshots (separate scale per metric — no mixed units)
              </p>
            </div>
            <div className="flex items-center gap-1 rounded-lg bg-secondary p-0.5">
              {(['impressions', 'clicks', 'leads', 'spend'] as TrendMetric[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setTrendMetric(m)}
                  className={`rounded-md px-2.5 py-1 text-[11px] font-semibold capitalize transition-colors ${
                    trendMetric === m
                      ? 'bg-card text-foreground shadow-sm'
                      : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {m === 'spend' ? 'Spend (₹)' : m}
                </button>
              ))}
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={computed.trendData}>
                <defs>
                  <linearGradient id="trendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={trendColors[trendMetric]} stopOpacity={0.28} />
                    <stop offset="95%" stopColor={trendColors[trendMetric]} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey={trendMetric}
                  stroke={trendColors[trendMetric]}
                  strokeWidth={2.2}
                  fill="url(#trendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Agency Revenue vs Collections */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <h2 className="font-heading text-base font-bold text-foreground">
            Agency Revenue &amp; Collections
          </h2>
          <p className="text-[11.5px] text-muted-foreground mb-4">
            Retainer service fees only (excludes client ad spend)
          </p>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.revenueChart} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis type="category" dataKey="name" width={105} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="amount" fill="#0E998B" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Second Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Campaign Budget Pacing */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Campaign Budget Pacing
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Approved media budget vs recorded spend (₹)
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/budget-pacing')}
              className="text-[12px] font-semibold text-primary hover:underline"
            >
              View all
            </button>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.budgetData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`}
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="Approved" fill="#9366D9" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Recorded" fill="#EB6C72" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Creative Production Pipeline */}
        <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Creative Production Pipeline
              </h2>
              <p className="text-[11.5px] text-muted-foreground">
                Original deliverable status distribution
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/production-pipeline')}
              className="text-[12px] font-semibold text-primary hover:underline"
            >
              Open board
            </button>
          </div>
          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.pipelineData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 10 }} stroke="hsl(var(--muted-foreground))" />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="count" fill="#6944B3" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Upcoming Content Schedule */}
      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-heading text-base font-bold text-foreground">
              Upcoming Content Calendar
            </h2>
            <p className="text-[11.5px] text-muted-foreground">
              Local publishing plan only — not connected to social platforms.
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/content-calendar')}
            className="text-[12px] font-semibold text-primary hover:underline"
          >
            Full calendar
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {computed.upcomingCalendar.map((entry) => {
            const client = data.clients.find((c) => c.id === entry.clientId);
            return (
              <div
                key={entry.id}
                className="rounded-lg border border-border bg-background/60 p-3 flex flex-col gap-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-primary font-semibold">
                    {entry.platform}
                  </span>
                  <span className="text-[11px] text-muted-foreground tabular-nums">
                    {formatShortDate(entry.plannedDate)} • {entry.plannedTime}
                  </span>
                </div>
                <div className="text-[13px] font-semibold text-foreground truncate">
                  {entry.title}
                </div>
                <div className="flex items-center justify-between gap-2 mt-1">
                  <span className="text-[11px] text-muted-foreground truncate">
                    {client?.businessName ?? 'Client'}
                  </span>
                  <StatusBadge status={entry.publishingStatus} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
