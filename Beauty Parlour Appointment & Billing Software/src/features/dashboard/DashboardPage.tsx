import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  BadgeCheck,
  CalendarCheck2,
  CalendarPlus,
  Clock,
  Crown,
  IndianRupee,
  PackageX,
  ScanBarcode,
  Sparkles,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, KpiCard, PageHeader, Select } from '@/components/ui/primitives';
import { formatDuration, formatINR, formatINRCompact, formatTime, todayISO } from '@/utils/format';
import type { Appointment } from '@/types/models';

const CHART_COLORS = ['#A44968', '#7865A8', '#527A68', '#493044', '#A15C08', '#2864A3'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { selectedBranchId } = useAppStore();
  const [range, setRange] = useState<'today' | 'week' | 'month'>('month');
  const today = todayISO();

  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const stations = useLiveQuery(() => db.serviceStations.toArray(), []) ?? [];
  const walkIns = useLiveQuery(() => db.walkInQueue.toArray(), []) ?? [];
  const bridal = useLiveQuery(() => db.bridalBookings.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.customerPayments.toArray(), []) ?? [];
  const memberships = useLiveQuery(() => db.customerMemberships.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const serviceLines = useLiveQuery(() => db.appointmentServiceLines.toArray(), []) ?? [];

  const inBranch = <T extends { branchId: string }>(arr: T[]) =>
    selectedBranchId === 'all' ? arr : arr.filter((x) => x.branchId === selectedBranchId);

  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e])), [employees]);
  const stMap = useMemo(() => new Map(stations.map((s) => [s.id, s])), [stations]);

  const metrics = useMemo(() => {
    const bApts = inBranch(appointments);
    const todayApts = bApts.filter((a) => a.date === today);
    const inService = todayApts.filter((a) => a.status === 'In Service').length;
    const waitingWalkIns = inBranch(walkIns).filter((w) => w.status === 'Waiting' || w.status === 'Called');
    const activeStaff = inBranch(employees).filter((e) => e.status === 'Active' && ['Senior Beautician', 'Junior Beautician', 'Hair Stylist', 'Nail Technician', 'Makeup Artist', 'Bridal Makeup Artist'].includes(e.category));
    const busyStaffIds = new Set(todayApts.filter((a) => a.status === 'In Service').map((a) => a.primaryBeauticianId));
    const availableBeauticians = activeStaff.filter((e) => !busyStaffIds.has(e.id)).length;
    const upcomingBridal = inBranch(bridal).filter((b) => b.weddingDate >= today && !['Cancelled', 'Completed'].includes(b.status)).length;
    const bInv = inBranch(invoices);
    const todaySalesPaise = bInv.filter((i) => i.invoiceDate === today && i.status !== 'Void').reduce((s, i) => s + i.grandTotalPaise, 0);
    const todayCollectionsPaise = inBranch(payments).filter((p) => p.date === today && p.status !== 'Reversed').reduce((s, p) => s + p.amountPaise, 0);
    const outstandingPaise = bInv.filter((i) => i.status !== 'Void').reduce((s, i) => s + i.balancePaise, 0);
    const activeMemberships = inBranch(memberships).filter((m) => m.status === 'Active' || m.status === 'Expiring Soon').length;
    const lowStock = inBranch(products).filter((p) => p.status === 'Low Stock' || p.status === 'Out of Stock').length;

    return {
      todayApts: todayApts.sort((a, b) => a.startTime.localeCompare(b.startTime)),
      inService,
      waitingWalkIns,
      activeStaff,
      busyStaffIds,
      availableBeauticians,
      upcomingBridal,
      todaySalesPaise,
      todayCollectionsPaise,
      outstandingPaise,
      activeMemberships,
      lowStock,
    };
  }, [appointments, walkIns, employees, bridal, invoices, payments, memberships, products, selectedBranchId, today]);

  // Charts
  const revenueSplitData = useMemo(() => {
    const bInv = inBranch(invoices).filter((i) => i.status !== 'Void');
    const serviceRev = bInv.reduce((s, i) => s + i.serviceSubtotalPaise, 0) / 100;
    const retailRev = bInv.reduce((s, i) => s + i.productSubtotalPaise, 0) / 100;
    const bridalRev = inBranch(bridal).filter((b) => b.status !== 'Cancelled').reduce((s, b) => s + b.advancePaidPaise, 0) / 100;
    return [
      { name: 'Beauty Services', value: Math.round(serviceRev) },
      { name: 'Retail Products', value: Math.round(retailRev) },
      { name: 'Bridal Advances', value: Math.round(bridalRev) },
    ];
  }, [invoices, bridal, selectedBranchId]);

  const dailyTrendData = useMemo(() => {
    const days = range === 'today' ? 1 : range === 'week' ? 7 : 14;
    const map = new Map<string, { day: string; sales: number; appointments: number }>();
    const bInv = inBranch(invoices).filter((i) => i.status !== 'Void');
    const bApts = inBranch(appointments);
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
      map.set(iso, { day: label, sales: 0, appointments: 0 });
    }
    bInv.forEach((inv) => {
      const entry = map.get(inv.invoiceDate);
      if (entry) entry.sales += Math.round(inv.grandTotalPaise / 100);
    });
    bApts.forEach((a) => {
      const entry = map.get(a.date);
      if (entry) entry.appointments += 1;
    });
    return Array.from(map.values());
  }, [invoices, appointments, selectedBranchId, range]);

  const alerts = useMemo(() => {
    const list: { id: string; title: string; detail: string; tone: 'error' | 'warning' | 'info'; path: string }[] = [];
    if (metrics.waitingWalkIns.length > 0) {
      list.push({
        id: 'wlq',
        title: `${metrics.waitingWalkIns.length} Walk-In Customer(s) Waiting`,
        detail: 'Assign an available beautician from the reception queue.',
        tone: 'warning',
        path: '/walk-ins',
      });
    }
    if (metrics.lowStock > 0) {
      list.push({
        id: 'stk',
        title: `${metrics.lowStock} Low / Out-of-Stock Products`,
        detail: 'Review stock levels and raise supplier purchase orders.',
        tone: 'error',
        path: '/inventory/stock',
      });
    }
    const pendingBridal = inBranch(bridal).filter((b) => b.status === 'Awaiting Advance').length;
    if (pendingBridal > 0) {
      list.push({
        id: 'brd',
        title: `${pendingBridal} Bridal Booking(s) Awaiting Advance`,
        detail: 'Record booking deposit before locking artist schedule.',
        tone: 'warning',
        path: '/bridal-bookings',
      });
    }
    const expiringMbr = inBranch(memberships).filter((m) => m.status === 'Expiring Soon').length;
    if (expiringMbr > 0) {
      list.push({
        id: 'mbr',
        title: `${expiringMbr} Membership Renewal Opportunities`,
        detail: 'Contact eligible members before expiry.',
        tone: 'info',
        path: '/retention/renewals',
      });
    }
    return list;
  }, [metrics, bridal, memberships, selectedBranchId]);

  const updateAptStatus = async (apt: Appointment, status: Appointment['status']) => {
    await db.appointments.update(apt.id, { status, updatedAt: new Date().toISOString() });
    await logActivity({
      branchId: apt.branchId,
      module: 'Appointments',
      recordRef: apt.ref,
      action: `Status -> ${status}`,
      summary: `Updated ${apt.ref} to ${status} from dashboard timeline.`,
    });
    toast.success(`${apt.ref} marked as ${status}`);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Beauty Studio Overview"
        description="Manage today’s appointments, service availability, customer experiences and studio performance."
        actions={
          <>
            <Select
              value={range}
              onChange={(e) => setRange(e.target.value as 'today' | 'week' | 'month')}
              className="w-36"
            >
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">Last 14 Days</option>
            </Select>
            <Button variant="outline" onClick={() => navigate('/pos')}>
              <ScanBarcode className="h-4 w-4" /> Open POS
            </Button>
            <Button onClick={() => navigate('/appointments/new')}>
              <CalendarPlus className="h-4 w-4" /> New Appointment
            </Button>
          </>
        }
      />

      {/* 10 Primary KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <KpiCard
          label="Today's Appointments"
          value={metrics.todayApts.length}
          sublabel="Click to view schedule"
          icon={<CalendarCheck2 className="h-5 w-5" />}
          tone="primary"
          onClick={() => navigate('/appointments')}
        />
        <KpiCard
          label="Currently in Service"
          value={metrics.inService}
          sublabel="Active studio sessions"
          icon={<Sparkles className="h-5 w-5" />}
          tone="info"
          onClick={() => navigate('/today-operations')}
        />
        <KpiCard
          label="Walk-Ins Waiting"
          value={metrics.waitingWalkIns.length}
          sublabel="Reception queue"
          icon={<Users className="h-5 w-5" />}
          tone="warning"
          onClick={() => navigate('/walk-ins')}
        />
        <KpiCard
          label="Available Beauticians"
          value={`${metrics.availableBeauticians} / ${metrics.activeStaff.length}`}
          sublabel="Ready for assignment"
          icon={<UserCheck className="h-5 w-5" />}
          tone="success"
          onClick={() => navigate('/beauticians')}
        />
        <KpiCard
          label="Upcoming Bridal"
          value={metrics.upcomingBridal}
          sublabel="Confirmed & pipeline"
          icon={<Crown className="h-5 w-5" />}
          tone="lavender"
          onClick={() => navigate('/bridal-bookings')}
        />
        <KpiCard
          label="Today's Invoiced Sales"
          value={formatINRCompact(metrics.todaySalesPaise)}
          sublabel={formatINR(metrics.todaySalesPaise)}
          icon={<IndianRupee className="h-5 w-5" />}
          tone="primary"
          onClick={() => navigate('/billing/invoices')}
        />
        <KpiCard
          label="Today's Collections"
          value={formatINRCompact(metrics.todayCollectionsPaise)}
          sublabel="Recorded local payments"
          icon={<Wallet className="h-5 w-5" />}
          tone="success"
          onClick={() => navigate('/billing/payments')}
        />
        <KpiCard
          label="Outstanding Balances"
          value={formatINRCompact(metrics.outstandingPaise)}
          sublabel="Receivable invoices"
          icon={<Clock className="h-5 w-5" />}
          tone="warning"
          onClick={() => navigate('/billing/invoices')}
        />
        <KpiCard
          label="Active Memberships"
          value={metrics.activeMemberships}
          sublabel="Silver, Gold, Platinum"
          icon={<BadgeCheck className="h-5 w-5" />}
          tone="lavender"
          onClick={() => navigate('/memberships')}
        />
        <KpiCard
          label="Low-Stock Products"
          value={metrics.lowStock}
          sublabel="Below reorder level"
          icon={<PackageX className="h-5 w-5" />}
          tone={metrics.lowStock > 0 ? 'error' : 'success'}
          onClick={() => navigate('/inventory/stock')}
        />
      </div>

      {/* Main operational grid */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        {/* Today's Appointment Timeline */}
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-base font-bold text-text">Today's Appointment Timeline</h2>
              <p className="text-xs text-text-muted">{metrics.todayApts.length} scheduled visits for {today}</p>
            </div>
            <Button variant="outline" size="sm" onClick={() => navigate('/calendar')}>
              Full Calendar
            </Button>
          </div>
          <div className="divide-y divide-border max-h-[460px] overflow-y-auto">
            {metrics.todayApts.length === 0 ? (
              <div className="p-8 text-center text-sm text-text-muted">
                No appointments scheduled for today in this branch.
              </div>
            ) : (
              metrics.todayApts.map((apt) => {
                const cust = custMap.get(apt.customerId);
                const emp = empMap.get(apt.primaryBeauticianId);
                const st = apt.primaryStationId ? stMap.get(apt.primaryStationId) : undefined;
                const lines = serviceLines.filter((l) => l.appointmentId === apt.id);
                return (
                  <div key={apt.id} className="flex flex-col gap-2 px-5 py-3.5 sm:flex-row sm:items-center sm:justify-between hover:bg-soft-accent/30">
                    <div className="flex items-start gap-3 min-w-0">
                      <div className="rounded-lg bg-surface px-2.5 py-1.5 text-center shrink-0 min-w-[74px]">
                        <p className="text-xs font-bold text-text tabular-nums">{formatTime(apt.startTime)}</p>
                        <p className="text-[10px] text-text-muted">{formatDuration(apt.totalDurationMin)}</p>
                      </div>
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => navigate(`/appointments/${apt.id}`)}
                            className="font-semibold text-sm text-text hover:text-primary cursor-pointer truncate"
                          >
                            {cust?.name ?? 'Customer'}
                          </button>
                          <Badge>{apt.status}</Badge>
                          <Badge tone={apt.paymentStatus === 'Paid' ? 'success' : 'neutral'}>{apt.paymentStatus}</Badge>
                        </div>
                        <p className="text-xs text-text-secondary mt-0.5 truncate">
                          {lines.map((l) => l.serviceName).join(', ') || 'Beauty Service'} •{' '}
                          <span className="font-medium">{emp?.name ?? 'Staff'}</span>
                          {st ? ` • ${st.name}` : ''}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      {apt.status === 'Confirmed' && (
                        <Button size="sm" variant="outline" onClick={() => updateAptStatus(apt, 'Arrived')}>
                          Check In
                        </Button>
                      )}
                      {(apt.status === 'Arrived' || apt.status === 'Waiting') && (
                        <Button size="sm" onClick={() => updateAptStatus(apt, 'In Service')}>
                          Start
                        </Button>
                      )}
                      {apt.status === 'In Service' && (
                        <Button size="sm" variant="success" onClick={() => updateAptStatus(apt, 'Completed')}>
                          Complete
                        </Button>
                      )}
                      {apt.status === 'Completed' && apt.paymentStatus !== 'Paid' && (
                        <Button size="sm" variant="outline" onClick={() => navigate(`/pos?appointmentId=${apt.id}`)}>
                          Bill at POS
                        </Button>
                      )}
                      <Button size="sm" variant="ghost" onClick={() => navigate(`/appointments/${apt.id}`)}>
                        Open
                      </Button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        {/* Operational Alerts & Walk-In Queue */}
        <div className="space-y-5">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-text flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-warning" /> Operational Alerts
              </h2>
              <button
                type="button"
                onClick={() => navigate('/notifications')}
                className="text-xs font-medium text-primary hover:underline cursor-pointer"
              >
                View all
              </button>
            </div>
            <div className="space-y-2">
              {alerts.length === 0 ? (
                <p className="text-xs text-text-muted py-4 text-center">All operations running smoothly.</p>
              ) : (
                alerts.map((al) => (
                  <button
                    key={al.id}
                    type="button"
                    onClick={() => navigate(al.path)}
                    className="w-full rounded-lg border border-border bg-surface/50 p-3 text-left hover:border-primary/40 cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-text">{al.title}</p>
                      <Badge tone={al.tone}>{al.tone === 'error' ? 'Action' : 'Notice'}</Badge>
                    </div>
                    <p className="mt-1 text-[11px] text-text-secondary">{al.detail}</p>
                  </button>
                ))
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold text-text">Walk-In Queue Summary</h2>
              <Button variant="outline" size="sm" onClick={() => navigate('/walk-ins')}>
                Manage Queue
              </Button>
            </div>
            <div className="space-y-2">
              {metrics.waitingWalkIns.length === 0 ? (
                <p className="text-xs text-text-muted py-4 text-center">No walk-in customers waiting right now.</p>
              ) : (
                metrics.waitingWalkIns.slice(0, 4).map((w) => {
                  const waitMin = Math.max(0, Math.round((Date.now() - new Date(w.arrivalTime).getTime()) / 60000));
                  return (
                    <div key={w.id} className="flex items-center justify-between rounded-lg border border-border p-2.5">
                      <div>
                        <p className="text-xs font-semibold text-text">
                          #{w.queueNumber} {w.customerName}
                        </p>
                        <p className="text-[11px] text-text-muted">Waiting ~{waitMin} min • {w.priority}</p>
                      </div>
                      <Badge tone={w.priority === 'Urgent' ? 'error' : w.priority === 'VIP' ? 'lavender' : 'warning'}>
                        {w.status}
                      </Badge>
                    </div>
                  );
                })
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* Staff Availability Board */}
      <Card className="p-5">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-text">Beautician Availability Board</h2>
            <p className="text-xs text-text-muted">Live local scheduling snapshot</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/staff-schedules')}>
            Staff Schedules
          </Button>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {metrics.activeStaff.slice(0, 8).map((emp) => {
            const isBusy = metrics.busyStaffIds.has(emp.id);
            const empApts = metrics.todayApts.filter((a) => a.primaryBeauticianId === emp.id);
            return (
              <div key={emp.id} className="rounded-xl border border-border bg-surface/40 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-text truncate">{emp.name}</p>
                    <p className="text-[11px] text-text-secondary truncate">{emp.designation}</p>
                  </div>
                  <Badge tone={isBusy ? 'info' : 'success'}>{isBusy ? 'In Service' : 'Available'}</Badge>
                </div>
                <div className="mt-2.5 flex items-center justify-between text-[11px] text-text-muted">
                  <span>{empApts.length} apt(s) today</span>
                  <span>Break {emp.breakStart}–{emp.breakEnd}</span>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-text mb-1">Invoiced Sales &amp; Appointment Trend</h2>
          <p className="text-xs text-text-muted mb-4">Daily studio revenue (₹) from persisted invoices</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyTrendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: 'var(--theme-text-muted)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--theme-text-muted)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--theme-card)',
                    borderColor: 'var(--theme-border)',
                    borderRadius: '8px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px' }} />
                <Line type="monotone" dataKey="sales" name="Sales (₹)" stroke="#A44968" strokeWidth={2.5} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h2 className="text-base font-bold text-text mb-1">Revenue Mix (Illustrative)</h2>
          <p className="text-xs text-text-muted mb-4">Services vs retail vs bridal advances</p>
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={revenueSplitData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={88}
                  paddingAngle={3}
                >
                  {revenueSplitData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>
    </div>
  );
};
