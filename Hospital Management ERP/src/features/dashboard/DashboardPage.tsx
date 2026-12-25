import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { addDays, format, subDays } from 'date-fns';
import {
  Activity,
  AlertCircle,
  BedDouble,
  CalendarCheck,
  FlaskConical,
  IndianRupee,
  Pill,
  Plus,
  Siren,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { calculateBedOccupancyStats } from '@/domain/services/admissionService';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';
import { formatTimeDisplay, todayIsoDate } from '@/utils/format';

export const DashboardPage: React.FC = () => {
  const { selectedBranchId, settings, can } = useAppContext();
  const navigate = useNavigate();
  const today = todayIsoDate();

  const [trendRange, setTrendRange] = useState<'7d' | '30d' | '90d' | 'custom'>('30d');
  const [customStart, setCustomStart] = useState(() => format(subDays(new Date(), 14), 'yyyy-MM-dd'));
  const [customEnd, setCustomEnd] = useState(today);

  const data = useLiveQuery(async () => {
    const [
      appointments,
      encounters,
      admissions,
      emergencyVisits,
      beds,
      wards,
      doctors,
      departments,
      patients,
      invoices,
      payments,
      labRequests,
      inventoryItems,
      inventoryBatches,
      assets,
      housekeepingTasks,
      activityLogs,
    ] = await Promise.all([
      db.appointments.toArray(),
      db.encounters.toArray(),
      db.admissions.toArray(),
      db.emergencyVisits.toArray(),
      db.beds.toArray(),
      db.wards.toArray(),
      db.doctors.toArray(),
      db.departments.toArray(),
      db.patients.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.labRequests.toArray(),
      db.inventoryItems.toArray(),
      db.inventoryBatches.toArray(),
      db.assets.toArray(),
      db.housekeepingTasks.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(12).toArray(),
    ]);

    const byBranch = <T extends { branchId?: string }>(arr: T[]) =>
      selectedBranchId === 'all' ? arr : arr.filter((x) => x.branchId === selectedBranchId);

    return {
      appointments: byBranch(appointments),
      encounters: byBranch(encounters),
      admissions: byBranch(admissions),
      emergencyVisits: byBranch(emergencyVisits),
      beds: byBranch(beds),
      wards: byBranch(wards),
      doctors: byBranch(doctors),
      departments,
      patients,
      invoices: byBranch(invoices),
      payments: byBranch(payments),
      labRequests: byBranch(labRequests),
      inventoryItems: byBranch(inventoryItems),
      inventoryBatches: byBranch(inventoryBatches),
      assets: byBranch(assets),
      housekeepingTasks: byBranch(housekeepingTasks),
      activityLogs,
    };
  }, [selectedBranchId]);

  const metrics = useMemo(() => {
    if (!data) return null;
    const todayAppts = data.appointments.filter((a) => a.appointmentDate === today);
    const todayOpd = data.encounters.filter((e) => e.visitDate === today);
    const activeInpatients = data.admissions.filter(
      (a) => a.status === 'Admitted' || a.status === 'In Transfer' || a.status === 'Discharge Planned'
    );
    const activeEr = data.emergencyVisits.filter(
      (e) => e.status !== 'Administratively Completed' && e.status !== 'Admitted'
    );
    const occ = calculateBedOccupancyStats(data.beds);
    const activeDocsToday = data.doctors.filter((d) => d.status === 'Active').length;
    const todayBillingPaise = data.invoices
      .filter((i) => i.invoiceDate === today && i.status !== 'Cancelled' && i.status !== 'Draft')
      .reduce((s, i) => s + i.netAmountPaise, 0);
    const pendingPaymentsPaise = data.invoices
      .filter((i) => i.status !== 'Cancelled' && i.status !== 'Draft')
      .reduce((s, i) => s + i.balancePaise, 0);
    const pendingLabs = data.labRequests.filter(
      (l) => l.status !== 'Completed' && l.status !== 'Cancelled'
    ).length;
    const lowStockMeds = data.inventoryItems.filter(
      (m) => m.kind === 'Medicine' && m.availableQuantity <= m.reorderLevel
    ).length;

    return {
      todayApptsCount: todayAppts.length,
      todayOpdCount: todayOpd.length,
      activeInpatientsCount: activeInpatients.length,
      activeErCount: activeEr.length,
      occ,
      activeDocsToday,
      todayBillingPaise,
      pendingPaymentsPaise,
      pendingLabs,
      lowStockMeds,
    };
  }, [data, today]);

  const patientFlow = useMemo(() => {
    if (!data) return [];
    const todayEnc = data.encounters.filter((e) => e.visitDate === today);
    const stages: Array<{ label: string; count: number; route: string }> = [
      {
        label: 'Registered',
        count: todayEnc.filter((e) => e.status === 'Registered').length,
        route: '/opd?status=Registered',
      },
      {
        label: 'Checked In',
        count: data.appointments.filter((a) => a.appointmentDate === today && a.status === 'Checked In').length,
        route: '/appointments?status=Checked%20In',
      },
      {
        label: 'Waiting',
        count: todayEnc.filter((e) => e.status === 'Waiting').length,
        route: '/opd?status=Waiting',
      },
      {
        label: 'In Consultation',
        count: todayEnc.filter((e) => e.status === 'In Consultation').length,
        route: '/opd?status=In%20Consultation',
      },
      {
        label: 'Investigation Requested',
        count: todayEnc.filter((e) => e.status === 'Investigation Requested').length,
        route: '/opd?status=Investigation%20Requested',
      },
      {
        label: 'Billing Pending',
        count: todayEnc.filter((e) => e.status === 'Billing Pending').length,
        route: '/opd?status=Billing%20Pending',
      },
      {
        label: 'Completed',
        count: todayEnc.filter((e) => e.status === 'Completed').length,
        route: '/opd?status=Completed',
      },
    ];
    return stages;
  }, [data, today]);

  const visitsTrend = useMemo(() => {
    if (!data) return [];
    const start =
      trendRange === '7d'
        ? subDays(new Date(), 6)
        : trendRange === '30d'
          ? subDays(new Date(), 29)
          : trendRange === '90d'
            ? subDays(new Date(), 89)
            : new Date(customStart);
    const end = trendRange === 'custom' ? new Date(customEnd) : new Date();

    const buckets = new Map<string, { date: string; label: string; opd: number; ipd: number; er: number }>();
    let cursor = start;
    let safety = 0;
    while (cursor <= end && safety < 120) {
      const key = format(cursor, 'yyyy-MM-dd');
      buckets.set(key, {
        date: key,
        label: format(cursor, 'dd MMM'),
        opd: 0,
        ipd: 0,
        er: 0,
      });
      cursor = addDays(cursor, 1);
      safety++;
    }

    for (const e of data.encounters) {
      const b = buckets.get(e.visitDate);
      if (b) b.opd += 1;
    }
    for (const a of data.admissions) {
      const b = buckets.get(a.admissionDateTime.slice(0, 10));
      if (b) b.ipd += 1;
    }
    for (const er of data.emergencyVisits) {
      const b = buckets.get(er.arrivalDateTime.slice(0, 10));
      if (b) b.er += 1;
    }

    return Array.from(buckets.values());
  }, [data, trendRange, customStart, customEnd]);

  const revenueBreakdown = useMemo(() => {
    if (!data) return { collectedPaise: 0, outstandingPaise: 0, byCategory: [] as Array<{ category: string; collectedPaise: number; billedPaise: number }> };

    const validInvoices = data.invoices.filter((i) => i.status !== 'Cancelled' && i.status !== 'Draft');
    const collectedPaise = data.payments
      .filter((p) => p.status === 'Completed')
      .reduce((s, p) => s + p.allocatedAmountPaise, 0);
    const outstandingPaise = validInvoices.reduce((s, i) => s + i.balancePaise, 0);

    const catOrder = [
      { key: 'Consultation', label: 'Consultation' },
      { key: 'Room Charges', label: 'Room & Bed Charges' },
      { key: 'Diagnostics', label: 'Diagnostics (Lab & Radiology)' },
      { key: 'Pharmacy', label: 'Pharmacy' },
      { key: 'Procedures', label: 'Procedures' },
      { key: 'Other', label: 'Other Services' },
    ];

    const map = new Map<string, { billed: number; collected: number }>();
    catOrder.forEach((c) => map.set(c.key, { billed: 0, collected: 0 }));

    for (const inv of validInvoices) {
      const ratio = inv.netAmountPaise > 0 ? inv.paidAmountPaise / inv.netAmountPaise : 0;
      for (const l of inv.lines) {
        const bucketKey =
          l.category === 'Laboratory' || l.category === 'Radiology'
            ? 'Diagnostics'
            : map.has(l.category)
              ? l.category
              : 'Other';
        const cur = map.get(bucketKey)!;
        cur.billed += l.lineTotalPaise;
        cur.collected += Math.round(l.lineTotalPaise * ratio);
      }
    }

    return {
      collectedPaise,
      outstandingPaise,
      byCategory: catOrder.map((c) => ({
        category: c.label,
        billedPaise: map.get(c.key)?.billed ?? 0,
        collectedPaise: map.get(c.key)?.collected ?? 0,
      })),
    };
  }, [data]);

  const attentionItems = useMemo(() => {
    if (!data) return [];
    const expHorizon = format(addDays(new Date(), settings.inventory.expiryReminderDays), 'yyyy-MM-dd');
    const lowInv = data.inventoryItems.filter((i) => i.availableQuantity <= i.reorderLevel).length;
    const expBatches = data.inventoryBatches.filter(
      (b) => b.availableQuantity > 0 && b.expiryDate && b.expiryDate <= expHorizon
    ).length;
    const pendingInv = data.labRequests.filter((l) => l.status !== 'Completed' && l.status !== 'Cancelled').length;
    const pendingDisch = data.admissions.filter((a) => a.status === 'Discharge Planned').length;
    const unpaidInv = data.invoices.filter((i) => i.balancePaise > 0 && i.status !== 'Draft' && i.status !== 'Cancelled').length;
    const maintDue = data.assets.filter((a) => a.nextMaintenanceDate <= format(addDays(new Date(), 14), 'yyyy-MM-dd')).length;
    const unassignedHk = data.housekeepingTasks.filter((h) => h.status === 'Pending').length;

    return [
      { label: 'Low Inventory Items', count: lowInv, route: '/pharmacy/inventory', tone: 'warning' as const },
      { label: 'Batches Approaching Expiry', count: expBatches, route: '/pharmacy/inventory?tab=expiry', tone: 'danger' as const },
      { label: 'Pending Lab Reports', count: pendingInv, route: '/laboratory', tone: 'info' as const },
      { label: 'Discharge Docs Pending', count: pendingDisch, route: '/discharge', tone: 'warning' as const },
      { label: 'Unpaid / Open Invoices', count: unpaidInv, route: '/billing', tone: 'warning' as const },
      { label: 'Equipment Maintenance Due', count: maintDue, route: '/assets', tone: 'danger' as const },
      { label: 'Pending Housekeeping Tasks', count: unassignedHk, route: '/housekeeping', tone: 'info' as const },
    ].filter((x) => x.count > 0);
  }, [data, settings.inventory.expiryReminderDays]);

  if (!data || !metrics) {
    return <LoadingSkeleton rows={6} />;
  }

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d]));

  const todayAppointments = data.appointments
    .filter((a) => a.appointmentDate === today)
    .sort((a, b) => a.startTime.localeCompare(b.startTime))
    .slice(0, 8);

  const deptPerf = data.departments.slice(0, 8).map((dept) => {
    const visits = data.encounters.filter((e) => e.departmentId === dept.id).length;
    const activeAppts = data.appointments.filter(
      (a) => a.departmentId === dept.id && (a.status === 'Scheduled' || a.status === 'Confirmed')
    ).length;
    const completedEnc = data.encounters.filter(
      (e) => e.departmentId === dept.id && e.status === 'Completed'
    ).length;
    const billed = data.invoices
      .filter((i) => i.departmentId === dept.id && i.status !== 'Cancelled' && i.status !== 'Draft')
      .reduce((s, i) => s + i.netAmountPaise, 0);
    return { dept, visits, activeAppts, completedEnc, billed };
  });

  const stripMetrics = [
    { label: "Today's Appointments", value: metrics.todayApptsCount, icon: CalendarCheck, route: '/appointments' },
    { label: "Today's OPD", value: metrics.todayOpdCount, icon: Stethoscope, route: '/opd' },
    { label: 'Active Inpatients', value: metrics.activeInpatientsCount, icon: Users, route: '/admissions' },
    { label: 'ER Active', value: metrics.activeErCount, icon: Siren, route: '/emergency' },
    { label: 'Bed Occupancy', value: `${metrics.occ.occupancyPercent}%`, icon: BedDouble, route: '/beds' },
    { label: 'Doctors Active', value: metrics.activeDocsToday, icon: Activity, route: '/doctors' },
    { label: "Today's Billing", value: formatINR(metrics.todayBillingPaise), icon: IndianRupee, route: '/billing' },
    { label: 'Pending Payments', value: formatINR(metrics.pendingPaymentsPaise), icon: AlertCircle, route: '/payments' },
    { label: 'Pending Lab Reports', value: metrics.pendingLabs, icon: FlaskConical, route: '/laboratory' },
    { label: 'Low-Stock Meds', value: metrics.lowStockMeds, icon: Pill, route: '/pharmacy/inventory' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hospital Administration Command Centre"
        description="Operational metrics, patient flow, ward occupancy, and revenue derived live from local IndexedDB records."
        actions={
          <div className="flex flex-wrap gap-2">
            {can('patients', 'create') && (
              <Button size="sm" onClick={() => navigate('/patients/new')}>
                <UserPlus className="h-3.5 w-3.5" /> Register Patient
              </Button>
            )}
            {can('appointments', 'create') && (
              <Button variant="outline" size="sm" onClick={() => navigate('/appointments?action=new')}>
                <Plus className="h-3.5 w-3.5" /> Appointment
              </Button>
            )}
            {can('operations', 'view') && (
              <Button variant="secondary" size="sm" onClick={() => navigate('/operations')}>
                Operations Board
              </Button>
            )}
          </div>
        }
      />

      {/* Compact Metrics Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
        {stripMetrics.map((m) => {
          const Icon = m.icon;
          return (
            <button
              key={m.label}
              type="button"
              onClick={() => navigate(m.route)}
              className="flex flex-col justify-between rounded-[10px] border border-border bg-card p-3 text-left hover:border-primary/50 hover:bg-surface/40 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-muted-foreground">
                <span className="text-[11px] font-medium truncate">{m.label}</span>
                <Icon className="h-3.5 w-3.5 shrink-0 text-primary" />
              </div>
              <div className="mt-1.5 font-heading text-xl font-bold text-foreground tabular-nums truncate">
                {m.value}
              </div>
            </button>
          );
        })}
      </div>

      {/* A. Patient Flow Overview */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-sm">Patient Flow Overview (Today)</CardTitle>
        </CardHeader>
        <CardContent className="pt-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
            {patientFlow.map((stage, idx) => (
              <button
                key={stage.label}
                type="button"
                onClick={() => navigate(stage.route)}
                className="relative rounded-lg border border-border bg-surface/50 p-2.5 text-left hover:border-primary transition-colors"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                    Step {idx + 1}
                  </span>
                  <span className="font-heading text-lg font-bold text-primary tabular-nums">
                    {stage.count}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-foreground truncate">{stage.label}</p>
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* B. Patient Visits Trend + C. Live Bed Occupancy */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Patient Visits Trend</CardTitle>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['7d', '30d', '90d', 'custom'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setTrendRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                    trendRange === r
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'bg-card text-muted-foreground border-border hover:bg-surface'
                  }`}
                >
                  {r === '7d' ? 'Last 7d' : r === '30d' ? 'Last 30d' : r === '90d' ? 'Last 90d' : 'Custom'}
                </button>
              ))}
              {trendRange === 'custom' && (
                <div className="flex items-center gap-1 text-xs">
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                    className="h-7 rounded border border-border bg-card px-1.5 text-xs"
                  />
                  <span>to</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    className="h-7 rounded border border-border bg-card px-1.5 text-xs"
                  />
                </div>
              )}
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-[260px] w-full" aria-label="Patient Visits Trend Chart">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={visitsTrend} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--muted-foreground)' }} allowDecimals={false} />
                  <RechartsTooltip />
                  <Area type="monotone" dataKey="opd" name="OPD Visits" stroke="#087F8C" fill="#087F8C" fillOpacity={0.2} />
                  <Area type="monotone" dataKey="ipd" name="IPD Admissions" stroke="#2879BD" fill="#2879BD" fillOpacity={0.18} />
                  <Area type="monotone" dataKey="er" name="Emergency" stroke="#C83C4D" fill="#C83C4D" fillOpacity={0.15} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Live Bed Occupancy</CardTitle>
            <Link to="/beds" className="text-xs font-medium text-primary hover:underline">
              Bed Map
            </Link>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[300px] overflow-y-auto">
            {data.wards.map((ward) => {
              const wardBeds = data.beds.filter((b) => b.wardId === ward.id);
              const stats = calculateBedOccupancyStats(wardBeds);
              return (
                <button
                  key={ward.id}
                  type="button"
                  onClick={() => navigate(`/beds?wardId=${ward.id}`)}
                  className="w-full text-left group"
                >
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-foreground group-hover:text-primary truncate">
                      {ward.name}
                    </span>
                    <span className="tabular-nums text-muted-foreground">
                      {stats.occupied}/{stats.totalActive} ({stats.occupancyPercent}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-surface overflow-hidden">
                    <div
                      className="h-full bg-primary transition-all"
                      style={{ width: `${Math.min(100, stats.occupancyPercent)}%` }}
                    />
                  </div>
                  <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-muted-foreground tabular-nums">
                    <span>Avail: {stats.available}</span>
                    <span>Res: {stats.reserved}</span>
                    <span>Clean: {stats.cleaning}</span>
                    <span>Maint: {stats.maintenance}</span>
                  </div>
                </button>
              );
            })}
          </CardContent>
        </Card>
      </div>

      {/* D. Revenue Overview + F. Attention Required */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Revenue Overview (Collected vs Outstanding)</CardTitle>
            <Link to="/billing" className="text-xs font-medium text-primary hover:underline">
              Billing Desk
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-success/30 bg-success/5 p-3">
                <p className="text-xs text-muted-foreground">Collected Revenue (Allocated Payments)</p>
                <p className="mt-1 font-heading text-xl font-bold text-success tabular-nums">
                  {formatINR(revenueBreakdown.collectedPaise)}
                </p>
              </div>
              <div className="rounded-lg border border-warning/30 bg-warning/5 p-3">
                <p className="text-xs text-muted-foreground">Outstanding Invoice Balances</p>
                <p className="mt-1 font-heading text-xl font-bold text-warning tabular-nums">
                  {formatINR(revenueBreakdown.outstandingPaise)}
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-border text-muted-foreground">
                    <th className="py-1.5 text-left font-medium">Service Category</th>
                    <th className="py-1.5 text-right font-medium">Billed (Issued)</th>
                    <th className="py-1.5 text-right font-medium">Collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/60 tabular-nums">
                  {revenueBreakdown.byCategory.map((c) => (
                    <tr key={c.category}>
                      <td className="py-2 font-medium text-foreground">{c.category}</td>
                      <td className="py-2 text-right text-muted-foreground">{formatINR(c.billedPaise)}</td>
                      <td className="py-2 text-right font-semibold text-foreground">{formatINR(c.collectedPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Attention Required</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {attentionItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No pending operational alerts.
              </p>
            ) : (
              attentionItems.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => navigate(item.route)}
                  className="flex w-full items-center justify-between rounded-lg border border-border px-3 py-2 text-left hover:bg-surface/60 transition-colors"
                >
                  <span className="text-xs font-medium text-foreground">{item.label}</span>
                  <StatusBadge status={`${item.count}`} tone={item.tone} />
                </button>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* E. Today's Appointment Schedule + G. Department Performance + H. Recent Activity */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Today's Appointment Schedule</CardTitle>
            <Link to="/appointments" className="text-xs font-medium text-primary hover:underline">
              All Appointments
            </Link>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left font-medium">Time</th>
                  <th className="py-2 text-left font-medium">Patient</th>
                  <th className="py-2 text-left font-medium">Doctor</th>
                  <th className="py-2 text-left font-medium">Department</th>
                  <th className="py-2 text-left font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {todayAppointments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-6 text-center text-muted-foreground">
                      No appointments scheduled for today.
                    </td>
                  </tr>
                ) : (
                  todayAppointments.map((a) => (
                    <tr key={a.id} className="hover:bg-surface/40">
                      <td className="py-2 tabular-nums font-medium">
                        {formatTimeDisplay(a.startTime, settings.regional.timeFormat)}
                      </td>
                      <td className="py-2 font-medium">
                        <Link to={`/patients/${a.patientId}`} className="text-primary hover:underline">
                          {patientMap.get(a.patientId)?.fullName ?? a.patientId}
                        </Link>
                      </td>
                      <td className="py-2">{doctorMap.get(a.doctorId)?.name ?? a.doctorId}</td>
                      <td className="py-2 text-muted-foreground">{deptMap.get(a.departmentId)?.name ?? '—'}</td>
                      <td className="py-2">
                        <StatusBadge status={a.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Link to="/activity" className="text-xs font-medium text-primary hover:underline">
              Full Log
            </Link>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[300px] overflow-y-auto">
            {data.activityLogs.map((log) => (
              <div key={log.id} className="border-b border-border/50 pb-2 last:border-0">
                <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                  <span className="font-semibold text-primary">{log.module}</span>
                  <span className="tabular-nums">{new Date(log.timestamp).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
                </div>
                <p className="text-xs text-foreground mt-0.5">{log.summary}</p>
                <p className="text-[10px] text-muted-foreground">By {log.demoUser}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* G. Department Performance */}
      <Card>
        <CardHeader>
          <CardTitle>Department Performance Snapshot</CardTitle>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left font-medium">Department</th>
                <th className="py-2 text-right font-medium">Total Visits</th>
                <th className="py-2 text-right font-medium">Active Appointments</th>
                <th className="py-2 text-right font-medium">Completed Encounters</th>
                <th className="py-2 text-right font-medium">Billed Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {deptPerf.map((row) => (
                <tr key={row.dept.id} className="hover:bg-surface/40">
                  <td className="py-2 font-medium text-foreground">{row.dept.name}</td>
                  <td className="py-2 text-right">{row.visits}</td>
                  <td className="py-2 text-right">{row.activeAppts}</td>
                  <td className="py-2 text-right">{row.completedEnc}</td>
                  <td className="py-2 text-right font-semibold">{formatINR(row.billed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
};
