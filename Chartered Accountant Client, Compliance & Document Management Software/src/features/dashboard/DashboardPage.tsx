import { useMemo, useState } from 'react';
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
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  FilePlus2,
  FileText,
  FolderClock,
  IndianRupee,
  Receipt,
  ShieldAlert,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from 'lucide-react';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { usePreferenceStore } from '@/stores/preference.store';
import { addDaysISO, formatCompactINR, formatDate, todayISO } from '@/utils/format';

export function DashboardPage() {
  const navigate = useNavigate();
  const { financialYear, activeBranchFilter, setActiveBranchFilter } = usePreferenceStore();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [partnerFilter, setPartnerFilter] = useState<string>('all');

  const data = useLiveQuery(async () => {
    const [
      branches,
      employees,
      clients,
      compliances,
      gstReturns,
      itrReturns,
      tdsReturns,
      rocCompliances,
      audits,
      payroll,
      docRequests,
      invoices,
      payments,
      expenses,
      tasks,
      activities,
      notices,
    ] = await Promise.all([
      db.branches.toArray(),
      db.employees.toArray(),
      db.clients.toArray(),
      db.complianceInstances.toArray(),
      db.gstReturns.toArray(),
      db.incomeTaxReturns.toArray(),
      db.tdsReturns.toArray(),
      db.rocCompliances.toArray(),
      db.auditEngagements.toArray(),
      db.payrollAssignments.toArray(),
      db.documentRequests.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.tasks.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(10).toArray(),
      db.taxNotices.toArray(),
    ]);
    return {
      branches,
      employees,
      clients,
      compliances,
      gstReturns,
      itrReturns,
      tdsReturns,
      rocCompliances,
      audits,
      payroll,
      docRequests,
      invoices,
      payments,
      expenses,
      tasks,
      activities,
      notices,
    };
  }, []);

  const today = todayISO();
  const in7 = addDaysISO(today, 7);

  const metrics = useMemo(() => {
    if (!data) return null;
    const filteredClients = data.clients.filter(
      (c) =>
        !c.isArchived &&
        (activeBranchFilter === 'all' || c.branchId === activeBranchFilter) &&
        (categoryFilter === 'all' || c.category === categoryFilter) &&
        (partnerFilter === 'all' || c.assignedPartnerId === partnerFilter),
    );
    const clientIds = new Set(filteredClients.map((c) => c.id));
    const clientMap = new Map(data.clients.map((c) => [c.id, c]));
    const empMap = new Map(data.employees.map((e) => [e.id, e]));

    const cmps = data.compliances.filter((c) => !c.isArchived && clientIds.has(c.clientId));
    const dueToday = cmps.filter((c) => (c.revisedDueDate || c.originalDueDate) === today && c.status !== 'Completed' && c.status !== 'Filing Recorded').length;
    const due7 = cmps.filter((c) => {
      const d = c.revisedDueDate || c.originalDueDate;
      return d > today && d <= in7 && c.status !== 'Completed' && c.status !== 'Filing Recorded';
    }).length;
    const overdue = cmps.filter((c) => (c.revisedDueDate || c.originalDueDate) < today && c.status !== 'Completed' && c.status !== 'Filing Recorded').length;
    const completed = cmps.filter((c) => c.status === 'Completed' || c.status === 'Filing Recorded').length;
    const completionPct = cmps.length > 0 ? Math.round((completed / cmps.length) * 100) : 0;

    const pendingReturns =
      data.gstReturns.filter((g) => !g.isArchived && clientIds.has(g.clientId) && g.status !== 'Completed' && g.status !== 'Filing Recorded').length +
      data.itrReturns.filter((i) => !i.isArchived && clientIds.has(i.clientId) && i.status !== 'Completed' && i.status !== 'Filing Recorded').length;
    const filedReturns =
      data.gstReturns.filter((g) => !g.isArchived && clientIds.has(g.clientId) && (g.status === 'Completed' || g.status === 'Filing Recorded')).length +
      data.itrReturns.filter((i) => !i.isArchived && clientIds.has(i.clientId) && (i.status === 'Completed' || i.status === 'Filing Recorded')).length;

    const pendingDocs = data.docRequests.filter((d) => !d.isArchived && clientIds.has(d.clientId) && d.status !== 'Completed' && d.status !== 'Cancelled').length;
    const activeAudits = data.audits.filter((a) => !a.isArchived && clientIds.has(a.clientId) && a.status !== 'Completed').length;

    const invs = data.invoices.filter((i) => !i.isArchived && clientIds.has(i.clientId) && i.status !== 'Cancelled');
    const billedTotal = invs.reduce((s, i) => s + i.invoiceTotal, 0);
    const outstandingTotal = invs.reduce((s, i) => s + i.outstandingBalance, 0);
    const receivedTotal = data.payments.filter((p) => !p.isArchived && p.status === 'Received' && clientIds.has(p.clientId)).reduce((s, p) => s + p.amount, 0);

    // Compliance breakdown
    const complianceByCat = [
      { name: 'GST', pending: data.gstReturns.filter((g) => !g.isArchived && clientIds.has(g.clientId) && g.status !== 'Completed' && g.status !== 'Filing Recorded').length },
      { name: 'Income Tax', pending: data.itrReturns.filter((i) => !i.isArchived && clientIds.has(i.clientId) && i.status !== 'Completed' && i.status !== 'Filing Recorded').length },
      { name: 'TDS/TCS', pending: data.tdsReturns.filter((t) => !t.isArchived && clientIds.has(t.clientId) && t.status !== 'Completed' && t.status !== 'Filing Recorded').length },
      { name: 'ROC/MCA', pending: data.rocCompliances.filter((r) => !r.isArchived && clientIds.has(r.clientId) && r.status !== 'Completed' && r.status !== 'Filing Recorded').length },
      { name: 'Audit', pending: activeAudits },
      { name: 'Payroll', pending: data.payroll.filter((p) => !p.isArchived && clientIds.has(p.clientId) && p.status !== 'Completed').length },
    ];

    // Filing progress pie
    const filingStatusData = [
      { name: 'Completed / Filed', value: completed, color: '#16876B' },
      { name: 'Under Review', value: cmps.filter((c) => c.status === 'Under Review' || c.status === 'Approved Internally').length, color: '#2563EB' },
      { name: 'Pending / Active', value: cmps.filter((c) => c.status === 'Pending' || c.status === 'In Progress' || c.status === 'Documents Pending').length, color: '#D97706' },
      { name: 'Overdue', value: overdue, color: '#DC2626' },
    ];

    // Revenue vs collection monthly trend (last 6 months from actual invoices/payments/expenses)
    const monthBuckets = new Map<string, { month: string; billed: number; collected: number; expenses: number }>();
    for (let m = 5; m >= 0; m--) {
      const d = new Date();
      d.setMonth(d.getMonth() - m);
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleString('en-IN', { month: 'short' });
      monthBuckets.set(key, { month: label, billed: 0, collected: 0, expenses: 0 });
    }
    for (const inv of invs) {
      const b = monthBuckets.get(inv.date.slice(0, 7));
      if (b) b.billed += Math.round(inv.invoiceTotal);
    }
    for (const p of data.payments) {
      if (p.isArchived || p.status !== 'Received' || !clientIds.has(p.clientId)) continue;
      const b = monthBuckets.get(p.date.slice(0, 7));
      if (b) b.collected += Math.round(p.amount);
    }
    for (const e of data.expenses) {
      if (e.isArchived) continue;
      const b = monthBuckets.get(e.date.slice(0, 7));
      if (b) b.expenses += Math.round(e.amount);
    }
    const revenueTrend = Array.from(monthBuckets.values());

    // Upcoming deadlines list
    const upcomingDeadlines = cmps
      .filter((c) => c.status !== 'Completed' && c.status !== 'Filing Recorded')
      .sort((a, b) => (a.revisedDueDate || a.originalDueDate).localeCompare(b.revisedDueDate || b.originalDueDate))
      .slice(0, 8)
      .map((c) => ({
        ...c,
        clientName: clientMap.get(c.clientId)?.tradeName || 'Unknown',
        empName: empMap.get(c.assignedEmployeeId)?.fullName || 'Unassigned',
      }));

    // Employee workload
    const empWorkload = data.employees.slice(0, 8).map((emp) => {
      const empTasks = data.tasks.filter((t) => !t.isArchived && t.assignedEmployeeId === emp.id);
      const done = empTasks.filter((t) => t.status === 'Completed' || t.status === 'Approved').length;
      const pending = empTasks.length - done;
      const empOverdue = empTasks.filter((t) => t.dueDate < today && t.status !== 'Completed' && t.status !== 'Approved').length;
      return {
        name: emp.fullName.replace(/^CA\s+/, '').split(' ')[0],
        fullName: emp.fullName,
        designation: emp.designation,
        assigned: empTasks.length,
        pending,
        done,
        overdue: empOverdue,
      };
    });

    // Heatmap (next 28 days)
    const heatmap = Array.from({ length: 28 }, (_, i) => {
      const dateStr = addDaysISO(today, i - 3);
      const count = cmps.filter((c) => (c.revisedDueDate || c.originalDueDate) === dateStr).length;
      return { date: dateStr, day: dateStr.slice(8, 10), count };
    });

    const docSummary = {
      requested: data.docRequests.filter((d) => !d.isArchived && d.status === 'Requested').length,
      partial: data.docRequests.filter((d) => !d.isArchived && d.status === 'Partially Received').length,
      received: data.docRequests.filter((d) => !d.isArchived && (d.status === 'Received' || d.status === 'Under Review')).length,
      completed: data.docRequests.filter((d) => !d.isArchived && d.status === 'Completed').length,
    };

    const alerts = {
      overdueCompliance: overdue,
      criticalNotices: data.notices.filter((n) => !n.isArchived && n.status !== 'Resolved' && n.status !== 'Closed' && n.responseDeadline <= in7).length,
      overdueInvoices: invs.filter((i) => i.outstandingBalance > 0 && i.dueDate < today).length,
      pendingReviews: data.tasks.filter((t) => !t.isArchived && t.status === 'Under Review').length,
    };

    return {
      activeClients: filteredClients.length,
      dueToday,
      due7,
      overdue,
      completionPct,
      pendingReturns,
      filedReturns,
      pendingDocs,
      activeAudits,
      billedTotal,
      receivedTotal,
      outstandingTotal,
      complianceByCat,
      filingStatusData,
      revenueTrend,
      upcomingDeadlines,
      empWorkload,
      heatmap,
      docSummary,
      alerts,
    };
  }, [data, activeBranchFilter, categoryFilter, partnerFilter, today, in7]);

  if (!data || !metrics) {
    return <div className="p-8 text-sm text-muted-foreground">Loading live practice command centre...</div>;
  }

  const partners = data.employees.slice(0, 3);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Practice Command Centre"
        description={`Operational overview calculated dynamically from IndexedDB — FY ${financialYear}`}
        badge="Live Demo Data"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={activeBranchFilter}
              onChange={(e) => setActiveBranchFilter(e.target.value)}
              aria-label="Filter by branch"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              <option value="all">All Branches</option>
              {data.branches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <select
              value={partnerFilter}
              onChange={(e) => setPartnerFilter(e.target.value)}
              aria-label="Filter by partner"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              <option value="all">All Partners</option>
              {partners.map((p) => (
                <option key={p.id} value={p.id}>{p.fullName}</option>
              ))}
            </select>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              aria-label="Filter by client category"
              className="h-8 rounded-md border border-input bg-card px-2.5 text-xs"
            >
              <option value="all">All Categories</option>
              {['Premium', 'Retainer', 'Standard', 'VIP', 'Seasonal'].map((cat) => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>
        }
      />

      {/* Quick Actions */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: 'Add Client', icon: UserPlus, route: '/clients' },
          { label: 'GST Assignment', icon: Receipt, route: '/gst' },
          { label: 'ITR Assignment', icon: FileText, route: '/income-tax' },
          { label: 'Compliance Calendar', icon: CalendarClock, route: '/compliance' },
          { label: 'Request Document', icon: FolderClock, route: '/document-requests' },
          { label: 'Assign Task', icon: ClipboardCheck, route: '/tasks' },
          { label: 'Create Invoice', icon: FilePlus2, route: '/invoices' },
          { label: 'Record Payment', icon: Wallet, route: '/payments' },
        ].map((qa) => (
          <button
            key={qa.label}
            type="button"
            onClick={() => navigate(qa.route)}
            className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium text-foreground shadow-sm hover:border-tealbrand hover:bg-tealbrand/5 hover:text-tealbrand transition-colors"
          >
            <qa.icon className="h-3.5 w-3.5" /> {qa.label}
          </button>
        ))}
      </div>

      {/* 12 Primary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
        <KpiCard label="Active Clients" value={metrics.activeClients} icon={<Users className="h-4 w-4" />} onClick={() => navigate('/clients')} />
        <KpiCard label="Due Today" value={metrics.dueToday} tone="warning" icon={<CalendarClock className="h-4 w-4" />} onClick={() => navigate('/compliance')} />
        <KpiCard label="Due in 7 Days" value={metrics.due7} tone="info" icon={<CalendarClock className="h-4 w-4" />} onClick={() => navigate('/compliance')} />
        <KpiCard label="Overdue" value={metrics.overdue} tone="danger" icon={<AlertCircle className="h-4 w-4" />} onClick={() => navigate('/compliance')} />
        <KpiCard label="Returns Pending" value={metrics.pendingReturns} tone="warning" icon={<Receipt className="h-4 w-4" />} onClick={() => navigate('/gst')} />
        <KpiCard label="Returns Recorded" value={metrics.filedReturns} tone="success" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => navigate('/gst')} />
        <KpiCard label="Pending Docs" value={metrics.pendingDocs} tone="warning" icon={<FolderClock className="h-4 w-4" />} onClick={() => navigate('/document-requests')} />
        <KpiCard label="Active Audits" value={metrics.activeAudits} tone="info" icon={<ShieldAlert className="h-4 w-4" />} onClick={() => navigate('/audits')} />
        <KpiCard label="Fees Billed" value={formatCompactINR(metrics.billedTotal)} icon={<IndianRupee className="h-4 w-4" />} onClick={() => navigate('/invoices')} />
        <KpiCard label="Payments Recv." value={formatCompactINR(metrics.receivedTotal)} tone="success" icon={<Wallet className="h-4 w-4" />} onClick={() => navigate('/payments')} />
        <KpiCard label="Receivables" value={formatCompactINR(metrics.outstandingTotal)} tone="danger" icon={<TrendingUp className="h-4 w-4" />} onClick={() => navigate('/receivables')} />
        <KpiCard label="Completion %" value={`${metrics.completionPct}%`} tone="success" icon={<CheckCircle2 className="h-4 w-4" />} onClick={() => navigate('/analytics')} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm lg:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold">Revenue, Collections & Expenses (Last 6 Months)</h2>
            <span className="text-[11px] text-muted-foreground">Live INR totals</span>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.revenueTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="billed" name="Billed" fill="#142B45" radius={[3, 3, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#16876B" radius={[3, 3, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses" fill="#D97706" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 font-heading text-sm font-bold">Filing & Compliance Progress</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.filingStatusData} dataKey="value" nameKey="name" cx="50%" cy="48%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {metrics.filingStatusData.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Compliance Overview + Heatmap + Important Alerts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 font-heading text-sm font-bold">Pending by Compliance Area</h2>
          <div className="h-52">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.complianceByCat} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis type="category" dataKey="name" width={78} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="pending" name="Pending" fill="#087F8C" radius={[0, 3, 3, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-2 font-heading text-sm font-bold">Compliance Workload Heatmap (28 Days)</h2>
          <p className="mb-3 text-[11px] text-muted-foreground">Density of due dates relative to today</p>
          <div className="grid grid-cols-7 gap-1.5">
            {metrics.heatmap.map((cell) => {
              const cls =
                cell.count === 0
                  ? 'bg-muted text-muted-foreground'
                  : cell.count <= 2
                    ? 'bg-teal-100 text-teal-800 dark:bg-teal-900/50 dark:text-teal-200'
                    : cell.count <= 4
                      ? 'bg-amber-200 text-amber-900 dark:bg-amber-900/60 dark:text-amber-100'
                      : 'bg-red-500 text-white';
              const isToday = cell.date === today;
              return (
                <button
                  key={cell.date}
                  type="button"
                  onClick={() => navigate('/compliance')}
                  title={`${cell.date}: ${cell.count} due`}
                  className={`flex h-9 flex-col items-center justify-center rounded text-[10px] font-semibold tabular-nums transition-transform hover:scale-105 ${cls} ${isToday ? 'ring-2 ring-navy dark:ring-white' : ''}`}
                >
                  <span>{cell.day}</span>
                  <span className="text-[9px] opacity-80">{cell.count}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between text-[11px] text-muted-foreground">
            <span>Doc Requests: {metrics.docSummary.requested} req • {metrics.docSummary.partial} part • {metrics.docSummary.completed} done</span>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 font-heading text-sm font-bold">Important Alerts</h2>
          <div className="space-y-2">
            {[
              { label: 'Overdue Compliance Items', count: metrics.alerts.overdueCompliance, route: '/compliance', color: 'text-red-600 bg-red-50 dark:bg-red-950/40' },
              { label: 'Notices Due Within 7 Days', count: metrics.alerts.criticalNotices, route: '/tax-notices', color: 'text-orange-600 bg-orange-50 dark:bg-orange-950/40' },
              { label: 'Unpaid Overdue Invoices', count: metrics.alerts.overdueInvoices, route: '/receivables', color: 'text-amber-600 bg-amber-50 dark:bg-amber-950/40' },
              { label: 'Tasks Pending Review', count: metrics.alerts.pendingReviews, route: '/review-approval', color: 'text-blue-600 bg-blue-50 dark:bg-blue-950/40' },
            ].map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => navigate(a.route)}
                className="flex w-full items-center justify-between rounded-md border border-border px-3 py-2 text-left hover:border-tealbrand transition-colors"
              >
                <span className="text-xs font-medium text-foreground">{a.label}</span>
                <span className={`rounded-full px-2 py-0.5 text-xs font-bold tabular-nums ${a.color}`}>{a.count}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Deadlines Table + Employee Workload + Activity Timeline */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-lg border border-border bg-card p-4 shadow-sm xl:col-span-2">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-heading text-sm font-bold">Upcoming & Overdue Deadlines</h2>
            <button type="button" onClick={() => navigate('/compliance')} className="text-xs font-medium text-tealbrand hover:underline">
              View All
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-[10px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-2">Client</th>
                  <th className="py-2 pr-2">Compliance</th>
                  <th className="py-2 pr-2">Period</th>
                  <th className="py-2 pr-2">Due Date</th>
                  <th className="py-2 pr-2">Assigned</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {metrics.upcomingDeadlines.map((d) => (
                  <tr key={d.id} className="hover:bg-muted/35">
                    <td className="py-2 pr-2 font-medium">{d.clientName}</td>
                    <td className="py-2 pr-2">{d.formType}</td>
                    <td className="py-2 pr-2 text-muted-foreground">{d.filingPeriod}</td>
                    <td className="py-2 pr-2 tabular-nums">{formatDate(d.revisedDueDate || d.originalDueDate)}</td>
                    <td className="py-2 pr-2 text-muted-foreground truncate max-w-[120px]">{d.empName}</td>
                    <td className="py-2"><StatusBadge status={d.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <h2 className="mb-3 font-heading text-sm font-bold">Employee Workload</h2>
            <div className="space-y-2.5">
              {metrics.empWorkload.slice(0, 5).map((e) => {
                const pct = e.assigned > 0 ? Math.round((e.done / e.assigned) * 100) : 0;
                return (
                  <div key={e.fullName}>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="font-medium truncate">{e.fullName}</span>
                      <span className="tabular-nums text-muted-foreground">{e.done}/{e.assigned} done</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-muted overflow-hidden">
                      <div className="h-full bg-tealbrand rounded-full" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-lg border border-border bg-card p-4 shadow-sm">
            <h2 className="mb-3 font-heading text-sm font-bold">Recent Activity</h2>
            <div className="space-y-2 max-h-52 overflow-y-auto pr-1">
              {data.activities.slice(0, 6).map((act) => (
                <div key={act.id} className="border-l-2 border-tealbrand/50 pl-2.5 py-0.5">
                  <div className="text-xs text-foreground leading-snug">{act.summary}</div>
                  <div className="text-[10px] text-muted-foreground">{formatDate(act.timestamp)} • {act.module}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
