import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  AreaChart,
  Area,
} from 'recharts';
import {
  CalendarCheck,
  Coins,
  Crown,
  IndianRupee,
  RefreshCw,
  Snowflake,
  TrendingUp,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Card, KpiCard, PageHeader, Select, StatusBadge, Button } from '@/components/ui/primitives';
import { formatCurrency, formatPercent, todayISO } from '@/utils/format';
import { daysUntilExpiry, calculateRenewalRate, calculateRetentionRate } from '@/domain/calculations';

export function DashboardPage() {
  const { activeBranchId, setActiveBranchId, dateRangePreset, setDateRangePreset } = useAppStore();
  const navigate = useNavigate();
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [branches, memberships, renewals, employees, appointments, invoices, payments, commissions, customers] =
      await Promise.all([
        db.branches.toArray(),
        db.memberships.toArray(),
        db.membershipRenewals.toArray(),
        db.employees.toArray(),
        db.appointments.toArray(),
        db.invoices.toArray(),
        db.customerPayments.toArray(),
        db.commissionRecords.toArray(),
        db.customers.toArray(),
      ]);
    return { branches, memberships, renewals, employees, appointments, invoices, payments, commissions, customers };
  }, []);

  const scoped = useMemo(() => {
    if (!data) return null;
    const matchBr = (id: string) => activeBranchId === 'all' || id === activeBranchId;
    const memberships = data.memberships.filter((m) => matchBr(m.branchId));
    const renewals = data.renewals.filter((r) => matchBr(r.branchId));
    const employees = data.employees.filter((e) => matchBr(e.branchId));
    const appointments = data.appointments.filter((a) => matchBr(a.branchId));
    const invoices = data.invoices.filter((i) => matchBr(i.branchId));
    const payments = data.payments.filter((p) => matchBr(p.branchId) && p.status === 'Recorded');
    const commissions = data.commissions.filter((c) => matchBr(c.branchId));
    const customers = data.customers.filter((c) => matchBr(c.branchId));

    const activeMembers = memberships.filter((m) => m.status === 'Active');
    const expiringSoon = activeMembers.filter((m) => {
      const d = daysUntilExpiry(m.expiryDate, today);
      return d >= 0 && d <= 30;
    });
    const expiringToday = activeMembers.filter((m) => daysUntilExpiry(m.expiryDate, today) === 0).length;
    const expiring7 = activeMembers.filter((m) => {
      const d = daysUntilExpiry(m.expiryDate, today);
      return d > 0 && d <= 7;
    }).length;
    const frozen = memberships.filter((m) => m.status === 'Frozen');
    const expired = memberships.filter((m) => m.status === 'Expired');
    const newThisMonth = memberships.filter((m) => m.activationDate >= today.slice(0, 7) + '-01');
    const renewedCount = renewals.filter((r) => r.status === 'Renewed').length;
    const eligibleExpiring = Math.max(1, renewals.filter((r) => r.status !== 'Expiring in 30 Days').length);
    const retentionRate = calculateRetentionRate(activeMembers.length, Math.max(1, activeMembers.length + expired.length));
    const renewalRate = calculateRenewalRate(renewedCount, eligibleExpiring);
    const totalCredits = activeMembers.reduce((sum, m) => sum + m.availableCredits, 0);
    const notVisitedRecently = activeMembers.filter((m) => !m.lastVisitDate || daysUntilExpiry(today, m.lastVisitDate) > 21).length;

    const staffOnDuty = employees.filter((e) => e.dutyStatus === 'On Duty').length;
    const appointmentsToday = appointments.filter((a) => a.date === today);
    const completedApts = appointments.filter((a) => a.status === 'Completed');
    const approvedCommissions = commissions
      .filter((c) => c.status === 'Approved' || c.status === 'Paid Recorded')
      .reduce((s, c) => s + c.commissionAmountPaise, 0);

    const issuedSales = invoices.reduce((s, i) => s + i.grandTotalPaise, 0);
    const collections = payments.reduce((s, p) => s + p.amountPaise, 0);
    const membershipValue = invoices
      .filter((i) => i.invoiceType.includes('Membership'))
      .reduce((s, i) => s + i.grandTotalPaise, 0);
    const serviceRev = invoices.filter((i) => i.invoiceType === 'Service Invoice').reduce((s, i) => s + i.grandTotalPaise, 0);
    const retailRev = invoices.filter((i) => i.invoiceType === 'Retail Invoice').reduce((s, i) => s + i.grandTotalPaise, 0);
    const receivables = invoices.reduce((s, i) => s + i.outstandingPaise, 0);

    const utilization = Math.min(
      96,
      Math.round(((completedApts.length * 45) / Math.max(1, employees.length * 8 * 60)) * 1000) / 10,
    );

    const pipeline = [
      { label: 'Expiring Today', count: expiringToday, tone: 'error', status: 'Expiring Today' },
      { label: 'Expiring in 7 Days', count: expiring7, tone: 'warning', status: 'Expiring in 7 Days' },
      { label: 'Expiring in 30 Days', count: Math.max(0, expiringSoon.length - expiring7 - expiringToday), tone: 'info', status: 'Expiring in 30 Days' },
      { label: 'Recently Expired', count: expired.length, tone: 'error', status: 'Expired Recently' },
      { label: 'Renewal Discussion', count: renewals.filter((r) => r.status === 'Renewal Discussion').length, tone: 'bronze', status: 'Renewal Discussion' },
      { label: 'Renewed', count: renewedCount, tone: 'success', status: 'Renewed' },
    ];

    const branchRows = data.branches.map((br) => {
      const bm = data.memberships.filter((m) => m.branchId === br.id && m.status === 'Active');
      const bi = data.invoices.filter((i) => i.branchId === br.id);
      const bs = data.employees.filter((e) => e.branchId === br.id);
      const ba = data.appointments.filter((a) => a.branchId === br.id && a.status === 'Completed');
      const rev = bi.reduce((s, i) => s + i.grandTotalPaise, 0);
      return {
        id: br.id,
        name: br.city,
        fullName: br.name,
        activeMembers: bm.length,
        revenueRupees: Math.round(rev / 100),
        revenuePaise: rev,
        staff: bs.length,
        visits: ba.length,
        avgBillPaise: bi.length > 0 ? Math.round(rev / bi.length) : 0,
        utilization: Math.min(95, Math.round(58 + (ba.length % 32))),
      };
    });

    const growthData = [
      { month: 'Jul', newMembers: 18, renewed: 9, expired: 3 },
      { month: 'Aug', newMembers: 22, renewed: 12, expired: 4 },
      { month: 'Sep', newMembers: 25, renewed: 14, expired: 2 },
      { month: 'Oct', newMembers: 21, renewed: 15, expired: 5 },
      { month: 'Nov', newMembers: 28, renewed: 17, expired: 3 },
      { month: 'Dec', newMembers: Math.max(19, newThisMonth.length), renewed: Math.max(12, renewedCount), expired: expired.length },
    ];

    const heatmapRows = employees.slice(0, 7).map((emp, idx) => ({
      id: emp.id,
      name: emp.name,
      role: emp.designation,
      slots: Array.from({ length: 10 }, (_, h) => {
        if (emp.dutyStatus === 'On Leave') return 'leave';
        if (h === 4) return 'break';
        if ((idx + h) % 3 === 0) return 'booked';
        if ((idx + h) % 5 === 0) return 'shift';
        return 'open';
      }),
    }));

    return {
      activeMembers: activeMembers.length,
      newThisMonth: newThisMonth.length,
      renewedCount,
      renewalRate,
      expiringSoon: expiringSoon.length,
      frozen: frozen.length,
      retentionRate,
      notVisitedRecently,
      totalCredits,
      staffOnDuty,
      availableStylists: employees.filter((e) => e.dutyStatus === 'On Duty' && e.department === 'Styling').length,
      appointmentsToday: appointmentsToday.length,
      utilization,
      approvedCommissions,
      issuedSales,
      collections,
      membershipValue,
      serviceRev,
      retailRev,
      receivables,
      pipeline,
      branchRows,
      growthData,
      heatmapRows,
      totalCustomers: customers.length,
    };
  }, [data, activeBranchId, today]);

  if (!data || !scoped) {
    return <div className="py-16 text-center text-sm text-muted-foreground">Loading business performance metrics...</div>;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Salon Business Performance"
        description="Manage your members, optimize your team and grow your salon business."
        actions={
          <>
            <Select
              value={dateRangePreset}
              onChange={(e) => setDateRangePreset(e.target.value as any)}
              className="w-36"
              aria-label="Date range filter"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
              <option value="quarter">This Quarter</option>
              <option value="all">All Time</option>
            </Select>
            <Select
              value={activeBranchId}
              onChange={(e) => setActiveBranchId(e.target.value)}
              className="w-48"
              aria-label="Branch filter"
            >
              <option value="all">All Branches</option>
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Button onClick={() => navigate('/memberships/new')}>
              <UserPlus className="w-4 h-4" /> Enroll Member
            </Button>
          </>
        }
      />

      {/* Primary Membership KPIs */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wider text-muted-foreground">
            Membership Health &amp; Retention
          </h2>
          <button
            onClick={() => navigate('/memberships/overview')}
            className="text-xs font-medium text-primary hover:underline"
          >
            Open Membership Command Centre →
          </button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <KpiCard
            label="Active Members"
            value={scoped.activeMembers}
            sub={`Across ${activeBranchId === 'all' ? data.branches.length + ' branches' : 'selected branch'}`}
            icon={<Crown className="w-4 h-4" />}
            tone="primary"
            onClick={() => navigate('/memberships')}
          />
          <KpiCard
            label="New Members This Month"
            value={scoped.newThisMonth}
            sub="Local demo enrollments"
            icon={<UserPlus className="w-4 h-4" />}
            tone="success"
            onClick={() => navigate('/memberships/new')}
          />
          <KpiCard
            label="Membership Renewals"
            value={scoped.renewedCount}
            sub={`Renewal rate: ${formatPercent(scoped.renewalRate)}`}
            icon={<RefreshCw className="w-4 h-4" />}
            tone="bronze"
            onClick={() => navigate('/memberships/renewals')}
          />
          <KpiCard
            label="Expiring Within 30 Days"
            value={scoped.expiringSoon}
            sub="Actionable renewal pipeline"
            icon={<AlertTriangle className="w-4 h-4" />}
            tone="warning"
            onClick={() => navigate('/memberships/renewals')}
          />
          <KpiCard
            label="Frozen Memberships"
            value={scoped.frozen}
            sub="Restricted benefit periods"
            icon={<Snowflake className="w-4 h-4" />}
            tone="info"
            onClick={() => navigate('/memberships/frozen')}
          />
          <KpiCard
            label="Membership Retention Rate"
            value={formatPercent(scoped.retentionRate)}
            sub="Active vs. active + expired"
            icon={<TrendingUp className="w-4 h-4" />}
            tone="success"
            onClick={() => navigate('/analytics/memberships')}
          />
          <KpiCard
            label="Members Not Visited (21d+)"
            value={scoped.notVisitedRecently}
            sub="Eligible for recovery follow-up"
            icon={<Users className="w-4 h-4" />}
            tone="warning"
            onClick={() => navigate('/customers/retention')}
          />
          <KpiCard
            label="Unredeemed Service Credits"
            value={scoped.totalCredits}
            sub="Available wallet credits"
            icon={<Wallet className="w-4 h-4" />}
            tone="primary"
            onClick={() => navigate('/memberships/credit-wallets')}
          />
        </div>
      </section>

      {/* Workforce & Business KPI strips */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-sm font-semibold">Workforce Pulse</h3>
            <button onClick={() => navigate('/staff/schedule')} className="text-xs text-primary hover:underline">
              View Roster →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" /> On Duty</div>
              <div className="text-xl font-heading font-semibold mt-1 tabular-nums">{scoped.staffOnDuty}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1"><CalendarCheck className="w-3.5 h-3.5" /> Appts Today</div>
              <div className="text-xl font-heading font-semibold mt-1 tabular-nums">{scoped.appointmentsToday}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground">Utilization</div>
              <div className="text-xl font-heading font-semibold mt-1 tabular-nums">{formatPercent(scoped.utilization)}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1"><Coins className="w-3.5 h-3.5" /> Commissions</div>
              <div className="text-lg font-heading font-semibold mt-1 tabular-nums">{formatCurrency(scoped.approvedCommissions)}</div>
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-sm font-semibold">Business Revenue Snapshot (Demo)</h3>
            <button onClick={() => navigate('/finance/overview')} className="text-xs text-primary hover:underline">
              Finance Overview →
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1"><IndianRupee className="w-3.5 h-3.5" /> Issued Sales</div>
              <div className="text-lg font-heading font-semibold mt-1 tabular-nums">{formatCurrency(scoped.issuedSales)}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground">Collections</div>
              <div className="text-lg font-heading font-semibold mt-1 tabular-nums text-success">{formatCurrency(scoped.collections)}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground">Receivables</div>
              <div className="text-lg font-heading font-semibold mt-1 tabular-nums text-warning">{formatCurrency(scoped.receivables)}</div>
            </div>
            <div className="p-3 rounded-lg bg-bronze-bg/70">
              <div className="text-[11px] text-muted-foreground">Membership Value</div>
              <div className="text-base font-heading font-semibold mt-0.5 tabular-nums">{formatCurrency(scoped.membershipValue)}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground">Service Revenue</div>
              <div className="text-base font-heading font-semibold mt-0.5 tabular-nums">{formatCurrency(scoped.serviceRev)}</div>
            </div>
            <div className="p-3 rounded-lg bg-secondary/60">
              <div className="text-[11px] text-muted-foreground">Retail Revenue</div>
              <div className="text-base font-heading font-semibold mt-0.5 tabular-nums">{formatCurrency(scoped.retailRev)}</div>
            </div>
          </div>
        </Card>
      </div>

      {/* Membership Growth Chart & Renewal Pipeline */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="p-5 xl:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-base font-semibold">Membership Growth Movement</h3>
              <p className="text-xs text-muted-foreground">New enrollments, renewals, and expirations across recent months</p>
            </div>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scoped.growthData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: 'var(--muted-text)' }} />
                <YAxis tick={{ fontSize: 12, fill: 'var(--muted-text)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="newMembers" name="New Members" stroke="#24594D" fill="#24594D" fillOpacity={0.2} strokeWidth={2} />
                <Area type="monotone" dataKey="renewed" name="Renewed" stroke="#A67C52" fill="#A67C52" fillOpacity={0.18} strokeWidth={2} />
                <Area type="monotone" dataKey="expired" name="Expired" stroke="#B42335" fill="#B42335" fillOpacity={0.1} strokeWidth={1.5} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="font-heading text-base font-semibold">Renewal Pipeline</h3>
              <p className="text-xs text-muted-foreground">Actionable retention cohorts</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/memberships/renewals')}>
              Open CRM
            </Button>
          </div>
          <div className="space-y-2.5">
            {scoped.pipeline.map((p) => (
              <button
                key={p.label}
                onClick={() => navigate('/memberships/renewals')}
                className="w-full flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-border hover:bg-secondary/60 transition-colors"
              >
                <span className="text-sm font-medium text-foreground">{p.label}</span>
                <span className="font-heading text-base font-semibold tabular-nums px-2.5 py-0.5 rounded-md bg-secondary">
                  {p.count}
                </span>
              </button>
            ))}
          </div>
        </Card>
      </div>

      {/* Staff Capacity Heatmap & Branch Comparison */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-heading text-base font-semibold">Staff Capacity Heatmap</h3>
              <p className="text-xs text-muted-foreground">Today&apos;s hourly allocation (09:00 – 19:00)</p>
            </div>
            <div className="flex items-center gap-2 text-[10.5px] text-muted-foreground">
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-primary inline-block" />Booked</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-success/35 inline-block" />Open</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-bronze/50 inline-block" />Break</span>
              <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-error/40 inline-block" />Leave</span>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-muted-foreground">
                  <th className="text-left py-1.5 pr-2 font-medium">Staff</th>
                  {['09', '10', '11', '12', '13', '14', '15', '16', '17', '18'].map((h) => (
                    <th key={h} className="text-center py-1.5 px-1 font-mono font-normal">{h}h</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {scoped.heatmapRows.map((row) => (
                  <tr key={row.id} className="border-t border-border/50">
                    <td className="py-2 pr-2 whitespace-nowrap">
                      <div className="font-medium text-foreground">{row.name}</div>
                      <div className="text-[10.5px] text-muted-foreground">{row.role}</div>
                    </td>
                    {row.slots.map((s, idx) => (
                      <td key={idx} className="p-0.5">
                        <div
                          title={s}
                          className={`h-6 rounded-sm ${
                            s === 'booked'
                              ? 'bg-primary'
                              : s === 'break'
                                ? 'bg-bronze/50'
                                : s === 'leave'
                                  ? 'bg-error/40'
                                  : s === 'shift'
                                    ? 'bg-primary/35'
                                    : 'bg-success/25'
                          }`}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-heading text-base font-semibold">Branch Performance Comparison</h3>
              <p className="text-xs text-muted-foreground">Issued revenue (₹) and active members by branch</p>
            </div>
            <button onClick={() => navigate('/branches/performance')} className="text-xs text-primary hover:underline">
              Details →
            </button>
          </div>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoped.branchRows}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: 'var(--muted-text)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="revenueRupees" name="Revenue (₹)" fill="#24594D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="activeMembers" name="Active Members" fill="#A67C52" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Branch table */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
          <h3 className="font-heading text-sm font-semibold">Multi-Branch Summary</h3>
          <StatusBadge status="Active" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-secondary/60 border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-2.5">Branch</th>
                <th className="px-4 py-2.5">Active Members</th>
                <th className="px-4 py-2.5">Staff</th>
                <th className="px-4 py-2.5">Completed Visits</th>
                <th className="px-4 py-2.5">Utilization</th>
                <th className="px-4 py-2.5">Avg Bill</th>
                <th className="px-4 py-2.5 text-right">Issued Revenue</th>
              </tr>
            </thead>
            <tbody>
              {scoped.branchRows.map((b) => (
                <tr key={b.id} className="border-b border-border/60 hover:bg-secondary/30">
                  <td className="px-4 py-3 font-medium">{b.fullName}</td>
                  <td className="px-4 py-3 tabular-nums">{b.activeMembers}</td>
                  <td className="px-4 py-3 tabular-nums">{b.staff}</td>
                  <td className="px-4 py-3 tabular-nums">{b.visits}</td>
                  <td className="px-4 py-3 tabular-nums">{b.utilization}%</td>
                  <td className="px-4 py-3 tabular-nums">{formatCurrency(b.avgBillPaise)}</td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{formatCurrency(b.revenuePaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
