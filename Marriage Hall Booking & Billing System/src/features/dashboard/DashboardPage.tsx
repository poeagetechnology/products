import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { addDays, format } from 'date-fns';
import {
  AlertTriangle,
  BadgeIndianRupee,
  BedDouble,
  Building2,
  CalendarCheck2,
  CalendarSearch,
  Clock,
  Hammer,
  IndianRupee,
  Plus,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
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
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, KpiCard, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, todayISO } from '@/utils/format';
import { calcDepositBalance, calcOccupancyPercent, isHoldActive } from '@/domain/calculations';
import { cn } from '@/utils/cn';

const CHART_COLORS = ['#78283D', '#A78343', '#56344C', '#18784B', '#2563A6', '#A15C08'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { activeBranchId } = useAppStore();
  const [hallFilter, setHallFilter] = useState('all');
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [halls, bookings, holds, invoices, payments, deposits, expenses, rooms, roomRes, hkTasks, maint, decorations, catering, specialDates] =
      await Promise.all([
        db.halls.toArray(),
        db.bookings.toArray(),
        db.bookingHolds.toArray(),
        db.invoices.toArray(),
        db.customerPayments.toArray(),
        db.securityDeposits.toArray(),
        db.expenses.toArray(),
        db.guestRooms.toArray(),
        db.roomReservations.toArray(),
        db.housekeepingTasks.toArray(),
        db.maintenanceRecords.toArray(),
        db.decorationAssignments.toArray(),
        db.cateringArrangements.toArray(),
        db.specialDates.toArray(),
      ]);
    return { halls, bookings, holds, invoices, payments, deposits, expenses, rooms, roomRes, hkTasks, maint, decorations, catering, specialDates };
  }, []);

  const computed = useMemo(() => {
    if (!data) return null;
    const matchBranch = (branchId: string) => activeBranchId === 'all' || branchId === activeBranchId;
    const halls = data.halls.filter((h) => matchBranch(h.branchId) && (hallFilter === 'all' || h.id === hallFilter));
    const hallIds = new Set(halls.map((h) => h.id));
    const bookings = data.bookings.filter((b) => matchBranch(b.branchId) && hallIds.has(b.hallId));
    const holds = data.holds.filter((h) => matchBranch(h.branchId) && hallIds.has(h.hallId));
    const invoices = data.invoices.filter((i) => matchBranch(i.branchId) && hallIds.has(i.hallId) && i.status !== 'Void');
    const payments = data.payments.filter((p) => matchBranch(p.branchId) && p.status !== 'Reversed');
    const deposits = data.deposits.filter((d) => matchBranch(d.branchId));
    const expenses = data.expenses.filter((e) => matchBranch(e.branchId) && e.status === 'Active' && e.approvalStatus === 'Approved');

    const todaysFunctions = bookings.filter((b) => b.functionDate === today && b.status !== 'Cancelled');
    const upcomingConfirmed = bookings.filter(
      (b) => b.functionDate >= today && ['Confirmed', 'Preparation in Progress', 'Ready for Handover', 'Checked In', 'Function in Progress'].includes(b.status)
    );
    const activeHolds = holds.filter((h) => isHoldActive(h));
    const occupiedTodayIds = new Set(todaysFunctions.map((b) => b.hallId));
    const availableHallsToday = halls.filter((h) => h.status === 'Active' && !occupiedTodayIds.has(h.id)).length;
    const occupancyRate = calcOccupancyPercent(bookings, Math.max(1, halls.length), 30);

    const totalBookingValue = bookings
      .filter((b) => !['Cancelled', 'Draft', 'Archived'].includes(b.status))
      .reduce((s, b) => s + b.totalPaise, 0);
    const monthlyInvoiced = invoices.reduce((s, i) => s + i.totalPaise, 0);
    const collected = payments.reduce((s, p) => s + p.amountPaise, 0);
    const outstanding = invoices.reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise), 0);
    const depositsHeld = deposits.reduce((s, d) => s + calcDepositBalance(d), 0);

    // Revenue by hall
    const revByHall = halls.map((h) => ({
      name: h.name.replace('Poeage ', ''),
      revenue: Math.round(
        invoices.filter((i) => i.hallId === h.id).reduce((s, i) => s + i.totalPaise, 0) / 100
      ),
    }));

    // Revenue vs Expenses by month bucket
    const monthBuckets = new Map<string, { month: string; revenue: number; expense: number }>();
    for (let m = -2; m <= 1; m++) {
      const d = addDays(new Date(), m * 30);
      const key = format(d, 'MMM yy');
      monthBuckets.set(key, { month: key, revenue: 0, expense: 0 });
    }
    invoices.forEach((i) => {
      const key = format(new Date(i.issueDate), 'MMM yy');
      const b = monthBuckets.get(key);
      if (b) b.revenue += Math.round(i.totalPaise / 100);
    });
    expenses.forEach((e) => {
      const key = format(new Date(e.expenseDate), 'MMM yy');
      const b = monthBuckets.get(key);
      if (b) b.expense += Math.round(e.amountPaise / 100);
    });
    const revVsExp = Array.from(monthBuckets.values());

    // Function category distribution
    const catMap = new Map<string, number>();
    bookings
      .filter((b) => b.status !== 'Cancelled')
      .forEach((b) => catMap.set(b.functionType, (catMap.get(b.functionType) ?? 0) + 1));
    const catDist = Array.from(catMap.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);

    // Availability Board (next 10 days)
    const boardDates = Array.from({ length: 10 }).map((_, i) => format(addDays(new Date(), i), 'yyyy-MM-dd'));

    // Upcoming celebrations
    const upcomingList = [...upcomingConfirmed]
      .sort((a, b) => a.functionDate.localeCompare(b.functionDate))
      .slice(0, 8);

    // Operational alerts
    const alerts: Array<{ title: string; detail: string; path: string; tone: 'warning' | 'danger' | 'info' }> = [];
    const expiringSoon = activeHolds.filter((h) => new Date(h.expiresAt).getTime() - Date.now() < 24 * 3600 * 1000);
    if (expiringSoon.length > 0) {
      alerts.push({
        title: `${expiringSoon.length} tentative hold(s) expiring within 24h`,
        detail: 'Follow up with customers to record advance and confirm.',
        path: '/bookings/tentative',
        tone: 'warning',
      });
    }
    const overdueInvoices = invoices.filter((i) => i.status === 'Overdue' || (i.balancePaise > 0 && i.dueDate < today));
    if (overdueInvoices.length > 0) {
      alerts.push({
        title: `${overdueInvoices.length} overdue invoice balance(s)`,
        detail: `Total outstanding ${formatINR(overdueInvoices.reduce((s, i) => s + i.balancePaise, 0))}`,
        path: '/finance/invoices',
        tone: 'danger',
      });
    }
    const openMaint = data.maint.filter((m) => matchBranch(m.branchId) && !['Completed', 'Cancelled'].includes(m.status));
    if (openMaint.length > 0) {
      alerts.push({
        title: `${openMaint.length} open maintenance task(s)`,
        detail: 'Check hall availability impact for scheduled blocks.',
        path: '/resources/maintenance',
        tone: 'info',
      });
    }
    const pendingDeposits = deposits.filter((d) => ['Inspection Pending', 'Settlement Approved'].includes(d.status));
    if (pendingDeposits.length > 0) {
      alerts.push({
        title: `${pendingDeposits.length} security deposit(s) awaiting settlement`,
        detail: 'Complete checkout inspection before releasing refunds.',
        path: '/finance/security-deposits',
        tone: 'warning',
      });
    }

    const roomsOccupied = data.roomRes.filter((r) => r.status === 'Checked In').length;
    const roomsCleaning = data.hkTasks.filter((t) => t.category.includes('Room') && t.status !== 'Completed').length;
    const pendingDec = data.decorations.filter((d) => !['Completed', 'Cancelled', 'Removed'].includes(d.status)).length;
    const pendingCat = data.catering.filter((c) => !['Completed', 'Cancelled'].includes(c.status)).length;

    return {
      halls,
      bookings,
      holds,
      todaysFunctions,
      upcomingConfirmed,
      activeHolds,
      availableHallsToday,
      occupancyRate,
      totalBookingValue,
      monthlyInvoiced,
      collected,
      outstanding,
      depositsHeld,
      revByHall,
      revVsExp,
      catDist,
      boardDates,
      upcomingList,
      alerts,
      ops: {
        roomsTotal: data.rooms.filter((r) => matchBranch(r.branchId)).length,
        roomsOccupied,
        roomsCleaning,
        pendingDec,
        pendingCat,
        openMaint: openMaint.length,
        handoversToday: todaysFunctions.length,
      },
      allHalls: data.halls.filter((h) => matchBranch(h.branchId)),
      specialDateSet: new Set(data.specialDates.map((s) => s.date)),
    };
  }, [data, activeBranchId, hallFilter, today]);

  if (!computed) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 bg-surface-secondary rounded animate-pulse" />
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-28 bg-surface-secondary rounded-[10px] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marriage Hall Overview"
        description="Manage reservations, upcoming functions, venue readiness and financial operations."
        actions={
          <>
            <Select
              value={hallFilter}
              onChange={(e) => setHallFilter(e.target.value)}
              className="w-48"
              aria-label="Filter by hall"
            >
              <option value="all">All Halls ({computed.allHalls.length})</option>
              {computed.allHalls.map((h) => (
                <option key={h.id} value={h.id}>
                  {h.name}
                </option>
              ))}
            </Select>
            <Button variant="outline" onClick={() => navigate('/availability')}>
              <CalendarSearch className="w-4 h-4" /> Check Availability
            </Button>
            <Button onClick={() => navigate('/bookings/new')}>
              <Plus className="w-4 h-4" /> New Booking
            </Button>
          </>
        }
      />

      {/* 10 Dynamic KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <KpiCard label="Today's Functions" value={computed.todaysFunctions.length} subtext={formatDate(today)} icon={Sparkles} accent="primary" onClick={() => navigate('/operations/today')} />
        <KpiCard label="Upcoming Confirmed" value={computed.upcomingConfirmed.length} subtext="Active future events" icon={CalendarCheck2} accent="success" onClick={() => navigate('/bookings/confirmed')} />
        <KpiCard label="Tentative Holds" value={computed.activeHolds.length} subtext="Active reservations" icon={Clock} accent="warning" onClick={() => navigate('/bookings/tentative')} />
        <KpiCard label="Available Halls Today" value={`${computed.availableHallsToday} / ${computed.halls.length}`} subtext="Ready to book" icon={Building2} accent="info" onClick={() => navigate('/availability')} />
        <KpiCard label="30-Day Occupancy" value={`${computed.occupancyRate}%`} subtext="Confirmed hall days" icon={TrendingUp} accent="gold" onClick={() => navigate('/reports')} />
        <KpiCard label="Total Booking Value" value={formatINR(computed.totalBookingValue)} subtext="Excluding cancelled" icon={BadgeIndianRupee} accent="primary" onClick={() => navigate('/bookings')} />
        <KpiCard label="Invoiced Revenue" value={formatINR(computed.monthlyInvoiced)} subtext="Issued invoices" icon={IndianRupee} accent="info" onClick={() => navigate('/finance/invoices')} />
        <KpiCard label="Customer Collections" value={formatINR(computed.collected)} subtext="Recorded locally" icon={Wallet} accent="success" onClick={() => navigate('/finance/customer-payments')} />
        <KpiCard label="Outstanding Balances" value={formatINR(computed.outstanding)} subtext="Pending receipts" icon={AlertTriangle} accent="danger" onClick={() => navigate('/finance/invoices')} />
        <KpiCard label="Security Deposits Held" value={formatINR(computed.depositsHeld)} subtext="Separate refundable ledger" icon={ShieldCheck} accent="gold" onClick={() => navigate('/finance/security-deposits')} />
      </div>

      {/* Hall Availability Board */}
      <Card className="overflow-hidden">
        <div className="px-5 py-3.5 border-b border-border flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-foreground">Hall Availability Board</h2>
            <p className="text-xs text-muted">Click an available slot to start a booking or a reserved slot to view details.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-foreground-secondary">
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-success/20 border border-success/50" /> Available</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-primary/20 border border-primary/50" /> Confirmed</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-info/25 border border-info/50" /> In Progress</span>
            <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-warning/25 border border-warning/50" /> Hold</span>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-surface-secondary/70 border-b border-border">
                <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary sticky left-0 bg-surface-secondary min-w-[180px]">
                  Marriage Hall
                </th>
                {computed.boardDates.map((d) => {
                  const isSpecial = computed.specialDateSet.has(d);
                  return (
                    <th key={d} className={cn('px-2 py-2.5 text-center font-semibold min-w-[82px] border-l border-border/60', isSpecial && 'bg-gold-bg/60')}>
                      <div className="text-[10px] uppercase text-muted">{format(new Date(d), 'EEE')}</div>
                      <div className="text-foreground">{format(new Date(d), 'dd MMM')}</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {computed.halls.map((h) => (
                <tr key={h.id}>
                  <td className="px-4 py-2.5 font-semibold text-foreground sticky left-0 bg-surface border-r border-border/60">
                    <div>{h.name}</div>
                    <div className="text-[10px] font-normal text-muted">{h.seatingCapacity} seats • {h.location}</div>
                  </td>
                  {computed.boardDates.map((d) => {
                    const b = computed.bookings.find(
                      (x) => x.hallId === h.id && x.functionDate === d && !['Cancelled', 'Draft', 'Archived'].includes(x.status)
                    );
                    const hold = !b
                      ? computed.holds.find((x) => x.hallId === h.id && x.functionDate === d && isHoldActive(x))
                      : undefined;
                    if (b) {
                      const inProg = ['Function in Progress', 'Checked In'].includes(b.status);
                      return (
                        <td key={d} className="p-1 border-l border-border/50">
                          <button
                            type="button"
                            onClick={() => navigate(`/bookings/${b.id}`)}
                            className={cn(
                              'w-full h-11 rounded-[6px] border px-1 text-[10px] font-semibold transition-opacity hover:opacity-85',
                              inProg
                                ? 'bg-info/15 border-info/40 text-info'
                                : 'bg-primary/12 border-primary/35 text-primary'
                            )}
                            title={`${b.refNo} — ${b.functionName} (${b.status})`}
                          >
                            <div className="truncate">{inProg ? 'Live' : 'Booked'}</div>
                            <div className="truncate font-normal opacity-80">{b.customerName.split(' ')[0]}</div>
                          </button>
                        </td>
                      );
                    }
                    if (hold) {
                      return (
                        <td key={d} className="p-1 border-l border-border/50">
                          <button
                            type="button"
                            onClick={() => navigate('/bookings/tentative')}
                            className="w-full h-11 rounded-[6px] border bg-warning/15 border-warning/40 text-warning px-1 text-[10px] font-semibold"
                            title={`Hold ${hold.refNo} — ${hold.customerName}`}
                          >
                            <div>Hold</div>
                            <div className="truncate font-normal opacity-80">{hold.customerName.split(' ')[0]}</div>
                          </button>
                        </td>
                      );
                    }
                    return (
                      <td key={d} className="p-1 border-l border-border/50">
                        <button
                          type="button"
                          onClick={() => navigate(`/bookings/new?hallId=${h.id}&date=${d}`)}
                          className="w-full h-11 rounded-[6px] border border-dashed border-success/35 bg-success/5 text-success hover:bg-success/15 text-[10px] font-medium transition-colors"
                          title={`Book ${h.name} on ${formatDate(d)}`}
                        >
                          Open
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Upcoming Celebrations + Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="xl:col-span-2 overflow-hidden">
          <div className="px-5 py-3.5 border-b border-border flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">Upcoming Celebrations</h2>
            <Button variant="ghost" size="sm" onClick={() => navigate('/bookings/upcoming')}>
              View All
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface-secondary/70 border-b border-border">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Function & Customer</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Hall</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Date</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Payment</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Readiness</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-foreground-secondary">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {computed.upcomingList.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 py-8 text-center text-muted">
                      No upcoming confirmed bookings for this filter.
                    </td>
                  </tr>
                ) : (
                  computed.upcomingList.map((b) => {
                    const hallName = computed.allHalls.find((h) => h.id === b.hallId)?.name ?? '—';
                    const payPct = b.totalPaise > 0 ? Math.min(100, Math.round((b.paidAmountPaise / b.totalPaise) * 100)) : 0;
                    return (
                      <tr
                        key={b.id}
                        onClick={() => navigate(`/bookings/${b.id}`)}
                        className="hover:bg-gold-bg/35 cursor-pointer"
                      >
                        <td className="px-4 py-3">
                          <div className="font-semibold text-foreground">{b.functionName}</div>
                          <div className="text-[11px] text-muted">{b.customerName} • <span className="font-mono">{b.refNo}</span></div>
                        </td>
                        <td className="px-4 py-3 text-foreground-secondary">{hallName}</td>
                        <td className="px-4 py-3 font-medium whitespace-nowrap">{formatDate(b.functionDate)}</td>
                        <td className="px-4 py-3 min-w-[110px]">
                          <div className="flex justify-between text-[10px] mb-1">
                            <span>{payPct}%</span>
                            <span className="tabular-nums">{formatINR(b.balancePaise)} due</span>
                          </div>
                          <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                            <div className="h-full bg-success rounded-full" style={{ width: `${payPct}%` }} />
                          </div>
                        </td>
                        <td className="px-4 py-3 min-w-[90px]">
                          <div className="text-[10px] mb-1 font-medium">{b.readinessScore}%</div>
                          <div className="h-1.5 rounded-full bg-surface-secondary overflow-hidden">
                            <div className="h-full bg-gold rounded-full" style={{ width: `${b.readinessScore}%` }} />
                          </div>
                        </td>
                        <td className="px-4 py-3"><StatusBadge status={b.status} /></td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Operations Summary & Critical Alerts */}
        <div className="space-y-5">
          <Card className="p-4">
            <h2 className="text-sm font-bold text-foreground mb-3">Operations Summary</h2>
            <div className="grid grid-cols-2 gap-2.5 text-xs">
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="flex items-center gap-1.5 text-muted"><BedDouble className="w-3.5 h-3.5" /> Rooms Occupied</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.roomsOccupied} / {computed.ops.roomsTotal}</div>
              </div>
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="flex items-center gap-1.5 text-muted"><Sparkles className="w-3.5 h-3.5" /> Pending Cleaning</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.roomsCleaning}</div>
              </div>
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="text-muted">Decoration Active</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.pendingDec}</div>
              </div>
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="text-muted">Catering Active</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.pendingCat}</div>
              </div>
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="flex items-center gap-1.5 text-muted"><Hammer className="w-3.5 h-3.5" /> Maintenance</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.openMaint}</div>
              </div>
              <div className="p-2.5 rounded-[8px] bg-surface-secondary/70 border border-border">
                <div className="text-muted">Today Handovers</div>
                <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{computed.ops.handoversToday}</div>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="text-sm font-bold text-foreground mb-3">Critical Operational Alerts</h2>
            {computed.alerts.length === 0 ? (
              <p className="text-xs text-muted py-4 text-center">All operations are running smoothly.</p>
            ) : (
              <div className="space-y-2.5">
                {computed.alerts.map((a, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => navigate(a.path)}
                    className={cn(
                      'w-full text-left p-3 rounded-[8px] border transition-colors hover:opacity-90',
                      a.tone === 'danger'
                        ? 'bg-danger/8 border-danger/30'
                        : a.tone === 'warning'
                          ? 'bg-warning/8 border-warning/30'
                          : 'bg-info/8 border-info/30'
                    )}
                  >
                    <div className="text-xs font-semibold text-foreground">{a.title}</div>
                    <div className="text-[11px] text-foreground-secondary mt-0.5">{a.detail}</div>
                  </button>
                ))}
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Financial Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-4 lg:col-span-2">
          <h2 className="text-sm font-bold text-foreground mb-1">Invoiced Revenue vs Approved Expenses (₹)</h2>
          <p className="text-xs text-muted mb-3">Dynamic comparison from stored local invoices and expenses</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={computed.revVsExp}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="revenue" name="Invoiced Revenue" fill="#78283D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expense" name="Expenses" fill="#A78343" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-bold text-foreground mb-1">Bookings by Function Type</h2>
          <p className="text-xs text-muted mb-3">Top categories across active halls</p>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={computed.catDist} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={48} outerRadius={78} paddingAngle={3}>
                  {computed.catDist.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 10 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-bold text-foreground mb-1">Invoiced Revenue by Marriage Hall (₹)</h2>
        <p className="text-xs text-muted mb-3">Comparing issued invoice value across venues</p>
        <div className="h-[230px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={computed.revByHall} layout="vertical" margin={{ left: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
              <YAxis type="category" dataKey="name" width={140} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip formatter={(val: number) => `₹${val.toLocaleString('en-IN')}`} />
              <Bar dataKey="revenue" name="Revenue" fill="#56344C" radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
