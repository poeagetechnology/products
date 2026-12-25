import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  Award,
  Calendar,
  Compass,
  CreditCard,
  HandHeart,
  Heart,
  Package,
  Plus,
  RefreshCw,
  Target,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { TN_DISTRICTS } from '@/constants/ngo';
import { calcCampaignProgress, calcFundBalance } from '@/services/business.service';
import { formatINRCompact, fromPaise } from '@/utils/currency';
import { formatDate, formatHours } from '@/utils/format';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/common/ui';

const PIE_COLORS = ['#166534', '#115E59', '#0284C7', '#D97706', '#10B981', '#6366F1', '#EC4899'];

export function DashboardPage() {
  const navigate = useNavigate();
  const activeFY = useAppStore((s) => s.activeFinancialYear);
  const [districtFilter, setDistrictFilter] = useState('ALL');
  const [programFilter, setProgramFilter] = useState('ALL');

  const data = useLiveQuery(async () => {
    const [
      donors,
      donations,
      refunds,
      recurring,
      campaigns,
      beneficiaries,
      apps,
      volunteers,
      attendance,
      programs,
      projects,
      funds,
      fundTxs,
      events,
      inventory,
      grants,
      pledges,
      compliance,
      expenses,
      activityLogs,
    ] = await Promise.all([
      db.donors.toArray(),
      db.donations.toArray(),
      db.donationRefunds.toArray(),
      db.recurringDonations.toArray(),
      db.campaigns.toArray(),
      db.beneficiaries.toArray(),
      db.beneficiaryApplications.toArray(),
      db.volunteers.toArray(),
      db.volunteerAttendance.toArray(),
      db.programs.toArray(),
      db.projects.toArray(),
      db.funds.toArray(),
      db.fundTransactions.toArray(),
      db.events.toArray(),
      db.inventoryItems.toArray(),
      db.grants.toArray(),
      db.donationPledges.toArray(),
      db.complianceRecords.toArray(),
      db.expenses.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(10).toArray(),
    ]);
    return {
      donors,
      donations,
      refunds,
      recurring,
      campaigns,
      beneficiaries,
      apps,
      volunteers,
      attendance,
      programs,
      projects,
      funds,
      fundTxs,
      events,
      inventory,
      grants,
      pledges,
      compliance,
      expenses,
      activityLogs,
    };
  }, []);

  const stats = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const thisMonthKey = now.toISOString().slice(0, 7);

    const validDonations = data.donations.filter(
      (d) => !d.archived && d.status === 'Confirmed' && (programFilter === 'ALL' || d.programId === programFilter)
    );
    const totalDonationsPaise = validDonations.reduce((acc, d) => acc + d.amountPaise, 0);
    const monthDonationsPaise = validDonations
      .filter((d) => d.donationDate.startsWith(thisMonthKey))
      .reduce((acc, d) => acc + d.amountPaise, 0);

    const activeDonors = data.donors.filter(
      (d) => !d.archived && d.status !== 'Inactive' && d.status !== 'Archived' && (districtFilter === 'ALL' || d.district === districtFilter)
    );
    const newDonorsMonth = activeDonors.filter((d) => d.joiningDate.startsWith(thisMonthKey)).length;
    const activeRecurring = data.recurring.filter((r) => !r.archived && r.status === 'Active').length;

    const activeBeneficiaries = data.beneficiaries.filter(
      (b) =>
        !b.archived &&
        ['Active', 'Approved'].includes(b.status) &&
        (districtFilter === 'ALL' || b.district === districtFilter) &&
        (programFilter === 'ALL' || b.programId === programFilter)
    );
    const activeVolunteers = data.volunteers.filter(
      (v) => !v.archived && ['Active', 'Approved'].includes(v.status) && (districtFilter === 'ALL' || v.district === districtFilter)
    );
    const volunteerMinutesMonth = data.attendance
      .filter((a) => !a.archived && a.approved && a.date.startsWith(thisMonthKey))
      .reduce((acc, a) => acc + a.totalMinutes, 0);
    const totalApprovedMinutes = data.attendance
      .filter((a) => !a.archived && a.approved)
      .reduce((acc, a) => acc + a.totalMinutes, 0);

    const activePrograms = data.programs.filter((p) => !p.archived && p.status === 'Active').length;
    const ongoingProjects = data.projects.filter(
      (p) => !p.archived && ['In Progress', 'Approved', 'Planning'].includes(p.status)
    ).length;

    let fundsAvailablePaise = 0;
    let fundsUtilizedPaise = 0;
    for (const f of data.funds.filter((x) => !x.archived)) {
      const bal = calcFundBalance(f, data.fundTxs);
      fundsAvailablePaise += Math.max(0, bal.availablePaise);
      fundsUtilizedPaise += bal.expensesPaise;
    }

    const pendingApps = data.apps.filter(
      (a) => !a.archived && ['Submitted', 'Initial Screening', 'Document Review', 'Field Verification', 'Human Review'].includes(a.stage)
    ).length;

    const upcomingEvents = data.events
      .filter((e) => !e.archived && e.startDate >= now.toISOString().slice(0, 10) && e.status !== 'Cancelled')
      .sort((a, b) => a.startDate.localeCompare(b.startDate))
      .slice(0, 5);

    // Monthly Donation Trend (last 8 months)
    const monthBuckets = new Map<string, { month: string; individual: number; corporate: number; total: number }>();
    const donorMap = new Map(data.donors.map((d) => [d.id, d]));
    for (const d of validDonations) {
      const key = d.donationDate.slice(0, 7);
      const entry = monthBuckets.get(key) ?? { month: key, individual: 0, corporate: 0, total: 0 };
      const donor = donorMap.get(d.donorId);
      const rupees = fromPaise(d.amountPaise);
      if (donor && (donor.category === 'Corporate' || donor.category === 'Foundation')) {
        entry.corporate += rupees;
      } else {
        entry.individual += rupees;
      }
      entry.total += rupees;
      monthBuckets.set(key, entry);
    }
    const donationTrend = Array.from(monthBuckets.values())
      .sort((a, b) => a.month.localeCompare(b.month))
      .slice(-8)
      .map((m) => ({
        ...m,
        label: m.month.slice(2),
      }));

    // Campaign performance (top 5)
    const campaignStats = data.campaigns
      .filter((c) => !c.archived && c.status !== 'Cancelled')
      .slice(0, 6)
      .map((c) => {
        const confirmed = data.donations
          .filter((d) => !d.archived && d.campaignId === c.id && d.status === 'Confirmed')
          .reduce((a, d) => a + d.amountPaise, 0);
        const ref = data.refunds
          .filter((r) => {
            const dn = data.donations.find((d) => d.id === r.donationId);
            return dn?.campaignId === c.id;
          })
          .reduce((a, r) => a + r.amountPaise, 0);
        const prog = calcCampaignProgress(confirmed, ref, c.targetAmountPaise);
        return { ...c, ...prog };
      })
      .sort((a, b) => b.percent - a.percent);

    // Beneficiary categories
    const benCatMap = new Map<string, number>();
    for (const b of data.beneficiaries.filter((x) => !x.archived)) {
      benCatMap.set(b.category, (benCatMap.get(b.category) ?? 0) + 1);
    }
    const benByCategory = Array.from(benCatMap.entries())
      .map(([name, value]) => ({ name: name.length > 16 ? name.slice(0, 15) + '…' : name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);

    // District geographic impact
    const distMap = new Map<string, { district: string; beneficiaries: number; volunteers: number }>();
    for (const dist of TN_DISTRICTS) {
      distMap.set(dist, { district: dist.slice(0, 7), beneficiaries: 0, volunteers: 0 });
    }
    for (const b of data.beneficiaries.filter((x) => !x.archived)) {
      const e = distMap.get(b.district);
      if (e) e.beneficiaries += 1;
    }
    for (const v of data.volunteers.filter((x) => !x.archived)) {
      const e = distMap.get(v.district);
      if (e) e.volunteers += 1;
    }
    const districtImpact = Array.from(distMap.values()).slice(0, 10);

    // Priority alerts
    const lowStock = data.inventory.filter((i) => !i.archived && i.availableStock <= i.minimumStock).length;
    const overduePledges = data.pledges.filter((p) => !p.archived && p.status === 'Overdue').length;
    const grantReportsDue = data.grants.filter((g) => !g.archived && g.status === 'Reporting Due').length;
    const compRenewals = data.compliance.filter((c) => !c.archived && c.status === 'Renewal Due').length;
    const pendingExp = data.expenses.filter((e) => !e.archived && ['Submitted', 'Under Review'].includes(e.status)).length;
    const delayedProjects = data.projects.filter((p) => !p.archived && p.status === 'Delayed').length;

    const alerts = [
      { label: 'Pending Beneficiary Approvals', count: pendingApps, route: '/beneficiaries/applications', severity: 'amber' },
      { label: 'Low Stock Inventory Alerts', count: lowStock, route: '/inventory/items', severity: 'rose' },
      { label: 'Overdue Donation Pledges', count: overduePledges, route: '/fundraising/pledges', severity: 'rose' },
      { label: 'Grant Reporting Deadlines', count: grantReportsDue, route: '/csr-grants/grant-reporting', severity: 'amber' },
      { label: 'Compliance Renewals Due', count: compRenewals, route: '/organization/compliance', severity: 'sky' },
      { label: 'Pending Expense Approvals', count: pendingExp, route: '/finance/expenses', severity: 'amber' },
      { label: 'Delayed Projects', count: delayedProjects, route: '/programs/projects', severity: 'rose' },
    ];

    return {
      totalDonationsPaise,
      monthDonationsPaise,
      activeDonorsCount: activeDonors.length,
      newDonorsMonth,
      activeRecurring,
      activeBeneficiariesCount: activeBeneficiaries.length,
      activeVolunteersCount: activeVolunteers.length,
      volunteerMinutesMonth,
      totalApprovedMinutes,
      activePrograms,
      ongoingProjects,
      fundsAvailablePaise,
      fundsUtilizedPaise,
      pendingApps,
      upcomingEvents,
      donationTrend,
      campaignStats,
      benByCategory,
      districtImpact,
      alerts,
    };
  }, [data, districtFilter, programFilter]);

  if (!data || !stats) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-[var(--text-secondary)]">
        Loading operational metrics from IndexedDB...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operations Command Centre"
        subtitle={`Nila Social Welfare Foundation • ${activeFY} • Live metrics derived from local IndexedDB`}
        badge="DEMO MODE"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={districtFilter}
              onChange={(e) => setDistrictFilter(e.target.value)}
              className="w-auto min-w-[140px]"
              aria-label="Filter by District"
            >
              <option value="ALL">All TN Districts</option>
              {TN_DISTRICTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
            <Select
              value={programFilter}
              onChange={(e) => setProgramFilter(e.target.value)}
              className="w-auto min-w-[155px]"
              aria-label="Filter by Program"
            >
              <option value="ALL">All Programs</option>
              {data.programs.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name.slice(0, 24)}
                </option>
              ))}
            </Select>
            <Button onClick={() => navigate('/fundraising/donations')}>
              <Plus className="h-4 w-4" />
              Record Donation
            </Button>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Add Donor', route: '/donors', icon: UserPlus },
          { label: 'Record Donation', route: '/fundraising/donations', icon: HandHeart },
          { label: 'Create Campaign', route: '/fundraising/campaigns', icon: Target },
          { label: 'Register Beneficiary', route: '/beneficiaries', icon: Users },
          { label: 'Register Volunteer', route: '/volunteers', icon: Award },
          { label: 'Create Event', route: '/programs/events', icon: Calendar },
          { label: 'Allocate Funds', route: '/finance/allocations', icon: Wallet },
          { label: 'Record Expense', route: '/finance/expenses', icon: CreditCard },
          { label: 'Distribute Supplies', route: '/inventory/distribution', icon: Package },
        ].map((qa) => (
          <Button
            key={qa.label}
            variant="outline"
            size="sm"
            onClick={() => navigate(qa.route)}
          >
            <qa.icon className="h-3.5 w-3.5 text-[#166534] dark:text-emerald-400" />
            {qa.label}
          </Button>
        ))}
      </div>

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5">
        <KpiCard
          label="Total Confirmed Donations"
          value={formatINRCompact(stats.totalDonationsPaise)}
          sublabel="Excludes pending & cancelled"
          icon={HandHeart}
          accent="green"
          onClick={() => navigate('/fundraising/donations')}
        />
        <KpiCard
          label="Donations This Month"
          value={formatINRCompact(stats.monthDonationsPaise)}
          sublabel="Current calendar month"
          icon={TrendingUp}
          accent="teal"
          onClick={() => navigate('/fundraising/donations')}
        />
        <KpiCard
          label="Active Donors"
          value={stats.activeDonorsCount}
          sublabel={`${stats.newDonorsMonth} joined this month`}
          icon={Heart}
          accent="sky"
          onClick={() => navigate('/donors')}
        />
        <KpiCard
          label="Active Recurring Donors"
          value={stats.activeRecurring}
          sublabel="Scheduled commitments"
          icon={RefreshCw}
          accent="teal"
          onClick={() => navigate('/fundraising/recurring')}
        />
        <KpiCard
          label="Active Beneficiaries"
          value={stats.activeBeneficiariesCount}
          sublabel={`${stats.pendingApps} apps pending review`}
          icon={Users}
          accent="amber"
          onClick={() => navigate('/beneficiaries')}
        />
        <KpiCard
          label="Active Volunteers"
          value={stats.activeVolunteersCount}
          sublabel={`Total: ${formatHours(stats.totalApprovedMinutes)}`}
          icon={Award}
          accent="green"
          onClick={() => navigate('/volunteers')}
        />
        <KpiCard
          label="Active Programs"
          value={stats.activePrograms}
          sublabel={`${stats.ongoingProjects} ongoing projects`}
          icon={Compass}
          accent="sky"
          onClick={() => navigate('/programs')}
        />
        <KpiCard
          label="Funds Available"
          value={formatINRCompact(stats.fundsAvailablePaise)}
          sublabel="Net of expenses & refunds"
          icon={Wallet}
          accent="green"
          onClick={() => navigate('/finance/funds')}
        />
        <KpiCard
          label="Funds Utilized"
          value={formatINRCompact(stats.fundsUtilizedPaise)}
          sublabel="Posted expenditure"
          icon={CreditCard}
          accent="amber"
          onClick={() => navigate('/finance/expenses')}
        />
        <KpiCard
          label="Upcoming Events"
          value={stats.upcomingEvents.length}
          sublabel="Scheduled across TN"
          icon={Calendar}
          accent="teal"
          onClick={() => navigate('/programs/events')}
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                Donation Trend (Individual vs Corporate)
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Confirmed receipts in INR</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/analytics/fundraising')}>
              Analytics
            </Button>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.donationTrend}>
                <defs>
                  <linearGradient id="indFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#166534" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#166534" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="corpFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0284C7" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0284C7" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis
                  tick={{ fontSize: 11, fill: 'var(--text-secondary)' }}
                  tickFormatter={(v) => `₹${(v / 100000).toFixed(0)}L`}
                />
                <Tooltip
                  formatter={(value: number) => [`₹${Math.round(value).toLocaleString('en-IN')}`, '']}
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="individual"
                  name="Individual"
                  stroke="#166534"
                  strokeWidth={2}
                  fill="url(#indFill)"
                />
                <Area
                  type="monotone"
                  dataKey="corporate"
                  name="Corporate / CSR"
                  stroke="#0284C7"
                  strokeWidth={2}
                  fill="url(#corpFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
            Beneficiary Overview
          </h2>
          <p className="mb-2 text-xs text-[var(--text-secondary)]">By support category</p>
          <div className="h-[245px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stats.benByCategory}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={2}
                >
                  {stats.benByCategory.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[var(--text-secondary)]">
            {stats.benByCategory.slice(0, 5).map((b, i) => (
              <span key={b.name} className="inline-flex items-center gap-1">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: PIE_COLORS[i] }} />
                {b.name} ({b.value})
              </span>
            ))}
          </div>
        </Card>
      </div>

      {/* Charts Row 2: Geographic Impact + Campaign Progress */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="p-4">
          <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
            Tamil Nadu Geographic Impact
          </h2>
          <p className="mb-3 text-xs text-[var(--text-secondary)]">
            Beneficiaries & volunteers across active districts
          </p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.districtImpact}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="district" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="beneficiaries" name="Beneficiaries" fill="#166534" radius={[4, 4, 0, 0]} />
                <Bar dataKey="volunteers" name="Volunteers" fill="#D97706" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <div>
              <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
                Campaign Performance
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">Confirmed donations net of refunds</p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/fundraising/campaigns')}>
              View All
            </Button>
          </div>
          <div className="space-y-3">
            {stats.campaignStats.slice(0, 5).map((c) => (
              <div key={c.id}>
                <div className="flex items-center justify-between text-xs">
                  <span className="truncate pr-2 font-medium text-[var(--text-primary)]">
                    {c.name}
                  </span>
                  <span className="shrink-0 font-semibold text-[#166534] dark:text-emerald-400 tabular-nums">
                    {c.percent}%
                  </span>
                </div>
                <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                  <div
                    className="h-full rounded-full bg-[#166534] transition-all dark:bg-emerald-500"
                    style={{ width: `${Math.min(100, c.percent)}%` }}
                  />
                </div>
                <div className="mt-0.5 flex justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span>Raised: {formatINRCompact(c.netRaisedPaise)}</span>
                  <span>Target: {formatINRCompact(c.targetAmountPaise)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row: Priority Alerts + Upcoming Events + Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-[#D97706]" />
            <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Priority Alerts
            </h2>
          </div>
          <ul className="space-y-2">
            {stats.alerts.map((a) => (
              <li key={a.label}>
                <button
                  type="button"
                  onClick={() => navigate(a.route)}
                  className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-[var(--border)] px-3 py-2 text-left text-xs transition-colors hover:bg-[var(--surface-elevated)]"
                >
                  <span className="font-medium text-[var(--text-primary)]">{a.label}</span>
                  <span
                    className={`rounded-full px-2 py-0.5 font-bold tabular-nums ${
                      a.severity === 'rose'
                        ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                        : a.severity === 'amber'
                          ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                          : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                    }`}
                  >
                    {a.count}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Upcoming Events
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/programs/events')}>
              All
            </Button>
          </div>
          <div className="space-y-2.5">
            {stats.upcomingEvents.map((e) => (
              <div
                key={e.id}
                className="rounded-lg border border-[var(--border)] p-2.5 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[var(--text-primary)]">{e.title}</span>
                  <StatusBadge status={e.status} />
                </div>
                <div className="mt-1 flex flex-wrap gap-x-3 text-[var(--text-secondary)]">
                  <span>{formatDate(e.startDate)}</span>
                  <span>{e.district}</span>
                  <span>{e.registeredParticipants}/{e.expectedParticipants} reg.</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold text-[var(--text-primary)]">
              Recent Activity
            </h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/admin/activity')}>
              Log
            </Button>
          </div>
          <ul className="space-y-2">
            {data.activityLogs.slice(0, 7).map((log) => (
              <li
                key={log.id}
                className="flex items-start gap-2.5 border-b border-[var(--border)] pb-2 text-xs last:border-0 last:pb-0"
              >
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#166534] dark:bg-emerald-400" />
                <div className="min-w-0">
                  <p className="truncate font-medium text-[var(--text-primary)]">
                    {log.action} — {log.module}
                  </p>
                  <p className="truncate text-[var(--text-secondary)]">
                    {log.actor} • {formatDate(log.timestamp.slice(0, 10))}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
