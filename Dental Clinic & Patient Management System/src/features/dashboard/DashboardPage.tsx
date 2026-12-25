import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell,
} from 'recharts';
import {
  AlertTriangle, Armchair, ArrowRight, CalendarCheck, CalendarDays, CheckCircle2,
  ClipboardList, Clock, CreditCard, Stethoscope, TrendingUp, Users,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDateDisplay, formatTimeDisplay, todayISO } from '@/utils/date';
import { formatINR } from '@/utils/money';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle,
  Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogTitle,
  PageHeader, StatCard, StatusBadge,
} from '@/components/ui/primitives';
import { checkInAndCreateConsultation } from '@/domain/services';
import { toast } from 'sonner';
import type { Appointment } from '@/types/models';
import { format, subDays } from 'date-fns';

const CHART_COLORS = ['#197C83', '#34436B', '#4169C1', '#198754', '#B7791F', '#7C3AED', '#C24155', '#0D9488'];

const TIME_SLOTS = ['09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00', '18:00'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const today = todayISO();
  const [range, setRange] = useState<'7d' | '30d' | '90d'>('30d');
  const [selectedAppt, setSelectedAppt] = useState<Appointment | null>(null);

  const data = useLiveQuery(async () => {
    const [
      appointments, consultations, chairs, patients, dentists, plans,
      invoices, payments, followUps, inventory, labCases, equipment, activity,
    ] = await Promise.all([
      db.appointments.toArray(),
      db.consultations.toArray(),
      db.chairs.toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.treatmentPlans.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.followUps.toArray(),
      db.inventoryItems.toArray(),
      db.labCases.toArray(),
      db.equipment.toArray(),
      db.activityLogs.orderBy('timestamp').reverse().limit(10).toArray(),
    ]);
    return {
      appointments, consultations, chairs, patients, dentists, plans,
      invoices, payments, followUps, inventory, labCases, equipment, activity,
    };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const inBranch = <T extends { branchId?: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);

    const appts = inBranch(data.appointments);
    const todayAppts = appts.filter((a) => a.date === today && a.status !== 'Cancelled');
    const chairs = inBranch(data.chairs);
    const cons = inBranch(data.consultations);
    const plans = inBranch(data.plans);
    const invoices = inBranch(data.invoices).filter((i) => i.status !== 'Cancelled' && i.status !== 'Draft');
    const payments = inBranch(data.payments).filter((p) => p.status !== 'Cancelled');
    const followUps = inBranch(data.followUps);

    const todayCollections = payments
      .filter((p) => p.paymentDate === today)
      .reduce((s, p) => s + Math.max(0, p.amountPaise - p.refundedPaise), 0);
    const outstandingTotal = invoices.reduce((s, i) => s + i.outstandingPaise, 0);

    // Patient flow counts for today
    const flow = [
      { label: 'Scheduled', count: todayAppts.filter((a) => a.status === 'Scheduled' || a.status === 'Confirmed').length, status: 'Scheduled' },
      { label: 'Checked In', count: todayAppts.filter((a) => a.status === 'Checked In').length, status: 'Checked In' },
      { label: 'Waiting', count: todayAppts.filter((a) => a.status === 'Waiting').length, status: 'Waiting' },
      { label: 'In Consultation', count: todayAppts.filter((a) => a.status === 'In Consultation').length, status: 'In Consultation' },
      { label: 'In Treatment', count: todayAppts.filter((a) => a.status === 'In Treatment').length, status: 'In Treatment' },
      { label: 'Billing Pending', count: invoices.filter((i) => i.outstandingPaise > 0).length, status: 'Billing Pending' },
      { label: 'Completed', count: todayAppts.filter((a) => a.status === 'Completed').length, status: 'Completed' },
    ];

    // Financial trend grouped into buckets
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    const bucketSize = range === '7d' ? 1 : range === '30d' ? 5 : 15;
    const financialSeries: { label: string; billed: number; collected: number }[] = [];
    for (let d = days - 1; d >= 0; d -= bucketSize) {
      const start = format(subDays(new Date(), d), 'yyyy-MM-dd');
      const end = format(subDays(new Date(), Math.max(0, d - bucketSize + 1)), 'yyyy-MM-dd');
      const billed = invoices
        .filter((i) => i.invoiceDate >= start && i.invoiceDate <= end)
        .reduce((s, i) => s + i.totalPaise, 0);
      const collected = payments
        .filter((p) => p.paymentDate >= start && p.paymentDate <= end)
        .reduce((s, p) => s + Math.max(0, p.amountPaise - p.refundedPaise), 0);
      financialSeries.push({
        label: format(subDays(new Date(), d), 'dd MMM'),
        billed: Math.round(billed / 100),
        collected: Math.round(collected / 100),
      });
    }

    // Treatment category distribution from invoices lines
    const catMap = new Map<string, number>();
    invoices.forEach((inv) => {
      inv.lines.forEach((l) => {
        catMap.set(l.category, (catMap.get(l.category) || 0) + 1);
      });
    });
    const categoryData = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 7);

    // Follow-up summary
    const fupSummary = {
      dueToday: followUps.filter((f) => f.dueDate === today && f.status !== 'Completed' && f.status !== 'Cancelled').length,
      overdue: followUps.filter((f) => f.dueDate < today && f.status !== 'Completed' && f.status !== 'Cancelled').length,
      scheduled: followUps.filter((f) => f.status === 'Appointment Scheduled').length,
      completed: followUps.filter((f) => f.status === 'Completed').length,
    };

    // Alerts
    const lowStock = data.inventory.filter((i) => i.availableQuantity <= i.reorderLevel && i.status === 'Active').length;
    const pendingLabs = data.labCases.filter((l) => ['Sent to Lab — Demo', 'In Progress', 'Awaiting Delivery'].includes(l.status)).length;
    const maintDue = data.equipment.filter((e) => e.status === 'Under Maintenance' || e.nextServiceDate <= today).length;
    const overdueInvoices = invoices.filter((i) => i.status === 'Overdue').length;

    const patientMap = new Map(data.patients.map((p) => [p.id, p]));
    const dentistMap = new Map(data.dentists.map((d) => [d.id, d]));

    // Chair schedule (first 5 chairs in active branch)
    const scheduleChairs = chairs.slice(0, 5);

    return {
      todayAppts,
      checkedIn: todayAppts.filter((a) => ['Checked In', 'Waiting', 'In Consultation', 'In Treatment'].includes(a.status)).length,
      consultsCompleted: cons.filter((c) => c.visitDate === today && c.status === 'Completed').length,
      availableChairs: chairs.filter((c) => c.status === 'Available').length,
      totalChairs: chairs.length,
      activePlans: plans.filter((p) => ['Accepted — Demo', 'In Progress'].includes(p.status)).length,
      todayCollections,
      outstandingTotal,
      upcomingFollowUps: followUps.filter((f) => f.dueDate >= today && f.status !== 'Completed' && f.status !== 'Cancelled').length,
      flow,
      financialSeries,
      categoryData,
      fupSummary,
      alerts: [
        { label: 'Low stock dental materials', count: lowStock, tone: 'warning' as const, to: '/inventory?tab=alerts' },
        { label: 'Pending laboratory cases', count: pendingLabs, tone: 'info' as const, to: '/dental-lab' },
        { label: 'Equipment maintenance due', count: maintDue, tone: 'danger' as const, to: '/equipment' },
        { label: 'Overdue patient invoices', count: overdueInvoices, tone: 'danger' as const, to: '/billing' },
        { label: 'Overdue follow-ups', count: fupSummary.overdue, tone: 'warning' as const, to: '/follow-ups' },
      ],
      scheduleChairs,
      patientMap,
      dentistMap,
      activity: data.activity,
    };
  }, [data, branchId, today, range]);

  if (!computed) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-72 animate-pulse rounded-lg bg-border/50" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="h-24 animate-pulse rounded-card bg-border/40" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dental Practice Dashboard"
        description={`Live administrative overview for ${formatDateDisplay(today)} • All metrics calculated from local demonstration database.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/today')}>
              <Clock className="h-4 w-4" /> Today&apos;s Clinic
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/dental-chart')}>
              Open Odontogram
            </Button>
            <Button size="sm" onClick={() => navigate('/appointments?new=1')}>
              <CalendarDays className="h-4 w-4" /> New Appointment
            </Button>
          </>
        }
      />

      {/* Daily Practice Summary KPI Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Today's Appointments" value={computed.todayAppts.length} sublabel="Scheduled across active chairs" icon={<CalendarDays className="h-4 w-4" />} tone="primary" onClick={() => navigate('/appointments')} />
        <StatCard label="Patients Checked In" value={computed.checkedIn} sublabel="In queue / consultation / treatment" icon={<Users className="h-4 w-4" />} tone="info" onClick={() => navigate('/today')} />
        <StatCard label="Consultations Completed" value={computed.consultsCompleted} sublabel="Recorded today" icon={<Stethoscope className="h-4 w-4" />} tone="success" onClick={() => navigate('/consultations')} />
        <StatCard label="Available Dental Chairs" value={`${computed.availableChairs} / ${computed.totalChairs}`} sublabel="Administrative readiness" icon={<Armchair className="h-4 w-4" />} tone="secondary" onClick={() => navigate('/chairs')} />
        <StatCard label="Active Treatment Plans" value={computed.activePlans} sublabel="Accepted or in progress" icon={<ClipboardList className="h-4 w-4" />} tone="primary" onClick={() => navigate('/treatment-plans')} />
        <StatCard label="Today's Collections" value={formatINR(computed.todayCollections)} sublabel="Recorded demo payments" icon={<TrendingUp className="h-4 w-4" />} tone="success" onClick={() => navigate('/payments')} />
        <StatCard label="Outstanding Payments" value={formatINR(computed.outstandingTotal, { compact: true })} sublabel="Issued unpaid invoice balances" icon={<CreditCard className="h-4 w-4" />} tone="warning" onClick={() => navigate('/billing')} />
        <StatCard label="Upcoming Follow-ups" value={computed.upcomingFollowUps} sublabel={`${computed.fupSummary.dueToday} due today`} icon={<CalendarCheck className="h-4 w-4" />} tone="info" onClick={() => navigate('/follow-ups')} />
      </div>

      {/* Patient Flow Bar */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="flex items-center gap-2 text-sm">
            <CheckCircle2 className="h-4 w-4 text-primary" /> Patient Flow Overview
          </CardTitle>
          <Button variant="ghost" size="xs" onClick={() => navigate('/today')}>
            Open Queue Board <ArrowRight className="h-3 w-3" />
          </Button>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 p-3.5 sm:grid-cols-4 lg:grid-cols-7">
          {computed.flow.map((f) => (
            <button
              key={f.label}
              onClick={() => navigate(f.status === 'Billing Pending' ? '/billing' : '/today')}
              className="rounded-lg border border-border bg-surface-secondary/50 px-3 py-2.5 text-left transition-colors hover:border-primary/45 hover:bg-sidebar-active/50"
            >
              <div className="text-[11px] font-medium text-text-secondary truncate">{f.label}</div>
              <div className="mt-1 font-heading text-xl font-bold text-text-primary tabular-nums">{f.count}</div>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Central Visual: Today's Dental Chair Schedule Timeline */}
      <Card>
        <CardHeader>
          <div>
            <CardTitle className="flex items-center gap-2">
              <Armchair className="h-4 w-4 text-primary" /> Today&apos;s Dental Chair Schedule
            </CardTitle>
            <p className="mt-0.5 text-xs text-text-muted">Click any appointment block to inspect details or check in.</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => navigate('/chairs')}>
            Manage Chairs
          </Button>
        </CardHeader>
        <CardContent className="p-0 overflow-x-auto">
          <div className="min-w-[820px]">
            <div className="grid grid-cols-[170px_1fr] border-b border-border bg-surface-secondary/60 text-[11px] font-semibold text-text-secondary">
              <div className="px-4 py-2.5">Dental Chair / Room</div>
              <div className="grid grid-cols-9 divide-x divide-border/60">
                {TIME_SLOTS.map((s) => (
                  <div key={s} className="px-2 py-2.5 text-center tabular-nums">{s}</div>
                ))}
              </div>
            </div>
            {computed.scheduleChairs.map((chair) => {
              const chairAppts = computed.todayAppts.filter((a) => a.chairId === chair.id);
              return (
                <div key={chair.id} className="grid grid-cols-[170px_1fr] border-b border-border/60 last:border-b-0">
                  <div className="flex flex-col justify-center gap-1 border-r border-border/60 px-4 py-3">
                    <div className="text-xs font-bold text-text-primary">{chair.name}</div>
                    <div className="text-[11px] text-text-muted">{chair.room}</div>
                    <StatusBadge status={chair.status} className="w-fit text-[10px] py-0 px-2" />
                  </div>
                  <div className="relative min-h-[76px] grid grid-cols-9 divide-x divide-border/40 bg-surface">
                    {TIME_SLOTS.map((s) => <div key={s} />)}
                    {chairAppts.map((appt) => {
                      const pat = computed.patientMap.get(appt.patientId);
                      const den = computed.dentistMap.get(appt.dentistId);
                      const [hh, mm] = appt.startTime.split(':').map(Number);
                      const startMins = hh * 60 + mm;
                      const relStart = startMins - 9 * 60;
                      const leftPct = Math.max(0, Math.min(92, (relStart / (9.5 * 60)) * 100));
                      const widthPct = Math.max(11, Math.min(26, (appt.durationMinutes / (9.5 * 60)) * 100));
                      return (
                        <button
                          key={appt.id}
                          onClick={() => setSelectedAppt(appt)}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%`, borderLeftColor: den?.color || '#197C83' }}
                          className="absolute top-2 bottom-2 flex flex-col justify-center overflow-hidden rounded-md border border-border border-l-4 bg-surface-secondary/90 px-2 py-1 text-left shadow-sm transition-transform hover:z-10 hover:scale-[1.02] hover:border-primary"
                          title={`${pat?.fullName} • ${appt.startTime} • ${appt.category}`}
                        >
                          <div className="truncate text-[11px] font-bold text-text-primary">{pat?.fullName || 'Patient'}</div>
                          <div className="truncate text-[10px] text-text-secondary tabular-nums">
                            {formatTimeDisplay(appt.startTime)} • {den?.name.replace('Dr. ', '')}
                          </div>
                          <div className="truncate text-[10px] font-medium text-primary">{appt.status}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Analytics Row */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <div>
              <CardTitle>Financial Performance</CardTitle>
              <p className="text-xs text-text-muted">Billed invoices vs collected demo payments (estimates excluded).</p>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border p-0.5">
              {(['7d', '30d', '90d'] as const).map((r) => (
                <button
                  key={r}
                  onClick={() => setRange(r)}
                  className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                    range === r ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.financialSeries} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} tickFormatter={(v) => `₹${v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v}`} />
                <Tooltip
                  formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, '']}
                  contentStyle={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 10, fontSize: 12 }}
                />
                <Bar dataKey="billed" name="Billed" fill="#34436B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="collected" name="Collected" fill="#197C83" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Treatment Categories</CardTitle>
          </CardHeader>
          <CardContent className="h-[280px] flex flex-col">
            <div className="flex-1 min-h-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={computed.categoryData} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={2}>
                    {computed.categoryData.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 8, fontSize: 12 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 grid grid-cols-2 gap-1.5 text-[11px]">
              {computed.categoryData.slice(0, 6).map((c, idx) => (
                <div key={c.name} className="flex items-center gap-1.5 truncate">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: CHART_COLORS[idx % CHART_COLORS.length] }} />
                  <span className="truncate text-text-secondary">{c.name}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Row: Operational Alerts + Follow-up Summary + Recent Activity */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" /> Operational Alerts
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 p-4">
            {computed.alerts.map((al) => (
              <button
                key={al.label}
                onClick={() => navigate(al.to)}
                className="flex w-full items-center justify-between rounded-lg border border-border bg-surface-secondary/40 px-3 py-2.5 text-left text-xs transition-colors hover:border-primary/40"
              >
                <span className="font-medium text-text-primary">{al.label}</span>
                <Badge tone={al.count > 0 ? al.tone : 'success'} className="tabular-nums">{al.count}</Badge>
              </button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarCheck className="h-4 w-4 text-primary" /> Follow-up & Recall
            </CardTitle>
            <Button variant="ghost" size="xs" onClick={() => navigate('/follow-ups')}>View All</Button>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 p-4">
            {[
              { label: 'Due Today', value: computed.fupSummary.dueToday, tone: 'text-info' },
              { label: 'Overdue', value: computed.fupSummary.overdue, tone: 'text-danger' },
              { label: 'Scheduled', value: computed.fupSummary.scheduled, tone: 'text-primary' },
              { label: 'Completed', value: computed.fupSummary.completed, tone: 'text-success' },
            ].map((item) => (
              <div key={item.label} className="rounded-lg border border-border bg-surface-secondary/40 p-3">
                <div className="text-[11px] font-medium text-text-secondary">{item.label}</div>
                <div className={`mt-1 font-heading text-2xl font-bold tabular-nums ${item.tone}`}>{item.value}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Activity</CardTitle>
            <Button variant="ghost" size="xs" onClick={() => navigate('/activity')}>History</Button>
          </CardHeader>
          <CardContent className="space-y-2.5 p-4 max-h-[260px] overflow-y-auto">
            {computed.activity.map((act) => (
              <div key={act.id} className="border-l-2 border-primary/40 pl-3 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-text-primary">{act.module} • {act.action}</span>
                  <span className="text-[10.5px] text-text-muted tabular-nums">{formatDateDisplay(act.timestamp)}</span>
                </div>
                <p className="mt-0.5 text-text-secondary line-clamp-2">{act.description}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Appointment Detail Modal */}
      <Dialog open={!!selectedAppt} onOpenChange={(o) => !o && setSelectedAppt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Appointment {selectedAppt?.referenceNumber}</DialogTitle>
          </DialogHeader>
          {selectedAppt && (
            <>
              <DialogBody className="space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-text-secondary">Status</span>
                  <StatusBadge status={selectedAppt.status} />
                </div>
                <div className="grid grid-cols-2 gap-3 rounded-lg bg-surface-secondary/60 p-3 text-xs">
                  <div><span className="text-text-muted block">Patient</span><strong>{computed.patientMap.get(selectedAppt.patientId)?.fullName}</strong></div>
                  <div><span className="text-text-muted block">Dentist</span><strong>{computed.dentistMap.get(selectedAppt.dentistId)?.name}</strong></div>
                  <div><span className="text-text-muted block">Date & Time</span><strong className="tabular-nums">{formatDateDisplay(selectedAppt.date)} • {formatTimeDisplay(selectedAppt.startTime)}</strong></div>
                  <div><span className="text-text-muted block">Duration</span><strong className="tabular-nums">{selectedAppt.durationMinutes} min</strong></div>
                  <div className="col-span-2"><span className="text-text-muted block">Category</span><strong>{selectedAppt.category}</strong></div>
                  <div className="col-span-2"><span className="text-text-muted block">Visit Reason</span><strong>{selectedAppt.visitReason}</strong></div>
                </div>
              </DialogBody>
              <DialogFooter>
                <Button variant="outline" onClick={() => navigate(`/patients/${selectedAppt.patientId}`)}>
                  Patient Profile
                </Button>
                <Button
                  onClick={async () => {
                    const res = await checkInAndCreateConsultation(selectedAppt.id);
                    if (res.ok) {
                      toast.success(`Checked in! Consultation ${res.consultation.referenceNumber} opened.`);
                      setSelectedAppt(null);
                    } else {
                      toast.error(res.error);
                    }
                  }}
                >
                  Check In & Consult
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};
