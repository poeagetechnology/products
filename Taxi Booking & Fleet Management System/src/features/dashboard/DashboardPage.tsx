import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { format, subDays } from 'date-fns';
import {
  BookOpen,
  Navigation,
  AlertCircle,
  UserCheck,
  Car,
  CheckCircle2,
  XCircle,
  IndianRupee,
  Wallet,
  TrendingUp,
  Gauge,
  AlertTriangle,
  ArrowRight,
  Clock,
  Calculator,
  Radio,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDateTime, formatINR, safePercent } from '@/utils/format';
import { Card, KpiCard, PageHeader, Button } from '@/components/shared/UIPrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';

const FLEET_COLORS = ['#16835D', '#2878C2', '#D97706', '#F4B740', '#C63D4C', '#64748B'];

export function DashboardPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [trendDays, setTrendDays] = useState<7 | 30 | 90>(30);

  const data = useLiveQuery(async () => {
    const [bookings, drivers, vehicles, categories, invoices, payments, driverSettlements, vendorSettlements, maintenance, docs, trips, expenses] =
      await Promise.all([
        db.bookings.toArray(),
        db.drivers.toArray(),
        db.vehicles.toArray(),
        db.vehicleCategories.toArray(),
        db.invoices.toArray(),
        db.payments.toArray(),
        db.driverSettlements.toArray(),
        db.vendorSettlements.toArray(),
        db.maintenanceRecords.toArray(),
        db.documents.toArray(),
        db.trips.toArray(),
        db.expenses.toArray(),
      ]);

    const f = <T extends { branchId?: string }>(arr: T[]) =>
      branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);

    return {
      bookings: f(bookings),
      drivers: f(drivers),
      vehicles: f(vehicles),
      categories,
      invoices: f(invoices),
      payments: f(payments),
      driverSettlements: f(driverSettlements),
      vendorSettlements: f(vendorSettlements),
      maintenance: f(maintenance),
      docs: f(docs),
      trips: f(trips),
      expenses: f(expenses),
    };
  }, [branchId]);

  const metrics = useMemo(() => {
    if (!data) return null;
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const todaysBookings = data.bookings.filter((b) => b.pickupDateTime.slice(0, 10) === todayStr);
    const upcoming = data.bookings.filter(
      (b) => (b.status === 'Confirmed' || b.status === 'Assigned' || b.status === 'Pending Assignment') && b.pickupDateTime >= new Date().toISOString()
    );
    const activeTrips = data.bookings.filter((b) => b.status === 'Trip Started');
    const pendingAssignments = data.bookings.filter((b) => b.status === 'Pending Assignment');
    const availableDrivers = data.drivers.filter((d) => d.status === 'Available');
    const availableVehicles = data.vehicles.filter((v) => v.status === 'Available');
    const busyVehicles = data.vehicles.filter((v) => v.status === 'On Trip' || v.status === 'Assigned' || v.status === 'Reserved');
    const completedToday = data.bookings.filter((b) => b.status === 'Trip Completed' || b.status === 'Closed').length;
    const cancelledTotal = data.bookings.filter((b) => b.status === 'Cancelled').length;

    const totalBilled = data.invoices.reduce((s, i) => s + i.totalPaise, 0);
    const totalCollected = data.payments.filter((p) => p.status !== 'Refunded').reduce((s, p) => s + p.amountPaise, 0);
    const todayCollected = data.payments.filter((p) => p.paymentDate === todayStr && p.status !== 'Refunded').reduce((s, p) => s + p.amountPaise, 0);
    const outstanding = data.invoices.reduce((s, i) => s + i.outstandingPaise, 0);
    const pendingDriverPayouts = data.driverSettlements
      .filter((d) => d.status !== 'Recorded Paid — Demo' && d.status !== 'Cancelled')
      .reduce((s, d) => s + Math.max(0, d.netPayablePaise - d.paidPaise), 0);
    const pendingVendorPayouts = data.vendorSettlements
      .filter((v) => v.status !== 'Recorded Paid — Demo' && v.status !== 'Cancelled')
      .reduce((s, v) => s + Math.max(0, v.netPayablePaise - v.paidPaise), 0);
    const directCosts =
      data.driverSettlements.reduce((s, d) => s + d.netPayablePaise, 0) +
      data.vendorSettlements.reduce((s, v) => s + v.netPayablePaise, 0) +
      data.expenses.filter((e) => e.scope === 'Trip').reduce((s, e) => s + e.amountPaise, 0);
    const estGrossProfit = Math.max(0, totalBilled - directCosts);

    const utilization = safePercent(busyVehicles.length, data.vehicles.filter((v) => v.status !== 'Inactive' && v.status !== 'Retired').length);

    // Pipeline counts
    const pipeline = [
      { label: 'New / Draft', count: data.bookings.filter((b) => b.status === 'Draft' || b.status === 'Pending Confirmation').length, to: '/bookings' },
      { label: 'Confirmed', count: data.bookings.filter((b) => b.status === 'Confirmed').length, to: '/bookings/upcoming' },
      { label: 'Pending Assign', count: pendingAssignments.length, to: '/bookings/pending-assignments' },
      { label: 'Driver Assigned', count: data.bookings.filter((b) => b.status === 'Assigned').length, to: '/dispatch' },
      { label: 'In Progress', count: activeTrips.length, to: '/bookings/active' },
      { label: 'Completed', count: data.bookings.filter((b) => b.status === 'Trip Completed').length, to: '/bookings/completed' },
      { label: 'Billing Pending', count: data.bookings.filter((b) => b.status === 'Billing Pending').length, to: '/invoices' },
    ];

    // Fleet pie
    const fleetPie = [
      { name: 'Available', value: availableVehicles.length },
      { name: 'Reserved', value: data.vehicles.filter((v) => v.status === 'Reserved').length },
      { name: 'Assigned', value: data.vehicles.filter((v) => v.status === 'Assigned').length },
      { name: 'On Trip', value: data.vehicles.filter((v) => v.status === 'On Trip').length },
      { name: 'Maintenance', value: data.vehicles.filter((v) => v.status === 'Maintenance').length },
      { name: 'Inactive', value: data.vehicles.filter((v) => v.status === 'Inactive' || v.status === 'Retired').length },
    ].filter((x) => x.value > 0);

    // Category availability
    const catAvail = data.categories.slice(0, 6).map((c) => {
      const catVehs = data.vehicles.filter((v) => v.categoryId === c.id);
      const avail = catVehs.filter((v) => v.status === 'Available').length;
      return { id: c.id, name: c.name, total: catVehs.length, avail };
    });

    // Booking trend
    const buckets: Array<{ date: string; Bookings: number; Completed: number; Cancelled: number }> = [];
    const step = trendDays === 90 ? 6 : trendDays === 30 ? 3 : 1;
    for (let i = trendDays - 1; i >= 0; i -= step) {
      const end = subDays(new Date(), i);
      const start = subDays(end, step - 1);
      const startStr = format(start, 'yyyy-MM-dd');
      const endStr = format(end, 'yyyy-MM-dd');
      const inRange = data.bookings.filter((b) => {
        const d = b.pickupDateTime.slice(0, 10);
        return d >= startStr && d <= endStr;
      });
      buckets.push({
        date: format(end, 'dd MMM'),
        Bookings: inRange.length,
        Completed: inRange.filter((b) => b.status === 'Closed' || b.status === 'Trip Completed').length,
        Cancelled: inRange.filter((b) => b.status === 'Cancelled').length,
      });
    }

    // Popular routes
    const routeMap = new Map<string, { route: string; trips: number; completed: number; totalFare: number }>();
    for (const b of data.bookings) {
      const key = `${b.pickupCity} → ${b.dropCity}`;
      const existing = routeMap.get(key) ?? { route: key, trips: 0, completed: 0, totalFare: 0 };
      existing.trips += 1;
      if (b.status === 'Closed' || b.status === 'Trip Completed') existing.completed += 1;
      existing.totalFare += b.estimatedFarePaise;
      routeMap.set(key, existing);
    }
    const popularRoutes = Array.from(routeMap.values())
      .sort((a, b) => b.trips - a.trips)
      .slice(0, 6)
      .map((r) => ({
        ...r,
        avgFare: Math.round(r.totalFare / Math.max(1, r.trips)),
        completionRate: safePercent(r.completed, r.trips),
      }));

    // Upcoming pickups
    const upcomingPickups = [...data.bookings]
      .filter((b) => b.status === 'Pending Assignment' || b.status === 'Confirmed' || b.status === 'Assigned')
      .sort((a, b) => a.pickupDateTime.localeCompare(b.pickupDateTime))
      .slice(0, 7);

    // Operational alerts
    const alerts = [
      { label: 'Pending driver assignments', count: pendingAssignments.length, tone: 'warning', to: '/dispatch' },
      { label: 'Vehicles under maintenance', count: data.maintenance.filter((m) => m.blockVehicle).length, tone: 'info', to: '/maintenance' },
      { label: 'Document renewals due / soon', count: data.docs.filter((d) => d.status === 'Renewal Due' || d.status === 'Approaching Renewal').length, tone: 'danger', to: '/vehicle-documents' },
      { label: 'Outstanding customer invoices', count: data.invoices.filter((i) => i.outstandingPaise > 0 && i.status !== 'Cancelled').length, tone: 'warning', to: '/invoices' },
      { label: 'Trip exceptions requiring review', count: data.bookings.filter((b) => b.isException).length, tone: 'danger', to: '/trip-exceptions' },
      { label: 'Pending driver settlements', count: data.driverSettlements.filter((d) => d.status === 'Pending Review').length, tone: 'info', to: '/driver-settlements' },
    ];

    return {
      todaysBookings: todaysBookings.length,
      upcoming: upcoming.length,
      activeTrips: activeTrips.length,
      pendingAssignments: pendingAssignments.length,
      availableDrivers: availableDrivers.length,
      availableVehicles: availableVehicles.length,
      completedTotal: completedToday,
      cancelledTotal,
      totalBilled,
      totalCollected,
      todayCollected,
      outstanding,
      pendingDriverPayouts,
      pendingVendorPayouts,
      directCosts,
      estGrossProfit,
      utilization,
      pipeline,
      fleetPie,
      catAvail,
      buckets,
      popularRoutes,
      upcomingPickups,
      alerts,
    };
  }, [data, trendDays]);

  if (!metrics) {
    return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading operational command centre...</div>;
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Taxi Operations Dashboard"
        subtitle="Real-time demonstration overview derived from persisted IndexedDB fleet, booking & finance records."
        actions={
          <>
            <Link to="/fare-calculator">
              <Button variant="outline" size="sm">
                <Calculator className="h-4 w-4" />
                Fare Calculator
              </Button>
            </Link>
            <Link to="/dispatch">
              <Button variant="secondary" size="sm">
                <Radio className="h-4 w-4" />
                Dispatch Centre
              </Button>
            </Link>
            <Link to="/bookings/new">
              <Button size="sm">
                <BookOpen className="h-4 w-4" />
                New Booking
              </Button>
            </Link>
          </>
        }
      />

      {/* Core KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <KpiCard label="Today's Bookings" value={metrics.todaysBookings} sublabel={`${metrics.upcoming} upcoming`} icon={BookOpen} to="/bookings" accent="amber" />
        <KpiCard label="Active Trips" value={metrics.activeTrips} sublabel="In progress — Demo" icon={Navigation} to="/bookings/active" accent="blue" />
        <KpiCard label="Pending Assign" value={metrics.pendingAssignments} sublabel="Needs dispatch" icon={AlertCircle} to="/dispatch" accent="red" />
        <KpiCard label="Available Drivers" value={metrics.availableDrivers} sublabel="Ready for shift" icon={UserCheck} to="/driver-availability" accent="green" />
        <KpiCard label="Available Vehicles" value={metrics.availableVehicles} sublabel={`${metrics.utilization}% fleet utilized`} icon={Car} to="/fleet" accent="green" />
        <KpiCard label="Completed Trips" value={metrics.completedTotal} sublabel={`${metrics.cancelledTotal} cancelled`} icon={CheckCircle2} to="/bookings/completed" accent="slate" />
      </div>

      {/* Financial KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Total Collections" value={formatINR(metrics.totalCollected)} sublabel={`Today: ${formatINR(metrics.todayCollected)}`} icon={IndianRupee} to="/payments" accent="green" />
        <KpiCard label="Outstanding Receivables" value={formatINR(metrics.outstanding)} sublabel={`Billed: ${formatINR(metrics.totalBilled)}`} icon={Wallet} to="/invoices" accent="amber" />
        <KpiCard label="Driver Payouts Pending" value={formatINR(metrics.pendingDriverPayouts)} sublabel={`Vendor pending: ${formatINR(metrics.pendingVendorPayouts)}`} icon={Clock} to="/driver-settlements" accent="blue" />
        <KpiCard label="Est. Gross Profit" value={formatINR(metrics.estGrossProfit)} sublabel={`Direct costs: ${formatINR(metrics.directCosts)}`} icon={TrendingUp} to="/profitability" accent="green" />
      </div>

      {/* Active Trip Pipeline */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-[16px] font-bold text-foreground">Active Trip Pipeline</h2>
          <Link to="/trip-progress" className="text-[12px] font-medium text-primary hover:underline inline-flex items-center gap-1">
            Open Trip Progress <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
          {metrics.pipeline.map((step) => (
            <Link
              key={step.label}
              to={step.to}
              className="rounded-lg border border-border bg-muted/40 p-3 hover:border-primary/50 hover:bg-muted transition-colors"
            >
              <p className="text-[11px] font-medium text-muted-foreground truncate">{step.label}</p>
              <p className="mt-1 font-heading text-[24px] font-bold text-foreground tabular-nums">{step.count}</p>
            </Link>
          ))}
        </div>
      </Card>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="p-4 xl:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-heading text-[16px] font-bold text-foreground">Booking &amp; Trip Trend</h2>
              <p className="text-[12px] text-muted-foreground">Total bookings vs completed vs cancelled</p>
            </div>
            <div className="inline-flex rounded-md border border-border overflow-hidden">
              {([7, 30, 90] as const).map((d) => (
                <button
                  key={d}
                  onClick={() => setTrendDays(d)}
                  className={`px-2.5 py-1 text-[11.5px] font-medium transition-colors ${
                    trendDays === d ? 'bg-primary text-primary-foreground' : 'bg-card text-muted-foreground hover:bg-muted'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.buckets}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748B' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    borderRadius: 8,
                    border: '1px solid #DDE4EC',
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Bookings" fill="#2878C2" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Completed" fill="#16835D" radius={[4, 4, 0, 0]} />
                <Bar dataKey="Cancelled" fill="#C63D4C" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2">
            <h2 className="font-heading text-[16px] font-bold text-foreground">Fleet Status Mix</h2>
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
              <Gauge className="h-3.5 w-3.5" /> {metrics.utilization}% util.
            </span>
          </div>
          <div className="h-[195px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.fleetPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={74} paddingAngle={2}>
                  {metrics.fleetPie.map((_, i) => (
                    <Cell key={i} fill={FLEET_COLORS[i % FLEET_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-border pt-2.5">
            {metrics.catAvail.map((c) => (
              <Link key={c.id} to="/fleet" className="flex items-center justify-between rounded px-2 py-1 text-[11.5px] bg-muted/40 hover:bg-muted">
                <span className="truncate font-medium text-foreground">{c.name}</span>
                <span className="tabular-nums text-muted-foreground">
                  <strong className="text-[#16835D] dark:text-[#58C995]">{c.avail}</strong>/{c.total}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Operational Grids */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="p-4 xl:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[16px] font-bold text-foreground">Upcoming Pickup Schedule</h2>
            <Link to="/dispatch" className="text-[12px] font-medium text-primary hover:underline">
              Assign in Dispatch
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                  <th className="py-2 pr-3">Booking</th>
                  <th className="py-2 pr-3">Customer</th>
                  <th className="py-2 pr-3">Route</th>
                  <th className="py-2 pr-3">Pickup</th>
                  <th className="py-2 pr-3">Driver</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border text-[12.5px]">
                {metrics.upcomingPickups.map((b) => (
                  <tr key={b.id} className="hover:bg-muted/40">
                    <td className="py-2.5 pr-3 font-medium text-primary tabular-nums whitespace-nowrap">
                      <Link to={`/bookings/${b.id}`} className="hover:underline">{b.referenceNumber}</Link>
                    </td>
                    <td className="py-2.5 pr-3 truncate max-w-[140px]">{b.customerName}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap">{b.pickupCity} → {b.dropCity}</td>
                    <td className="py-2.5 pr-3 whitespace-nowrap tabular-nums text-muted-foreground">{formatDateTime(b.pickupDateTime, 'dd MMM, hh:mm a')}</td>
                    <td className="py-2.5 pr-3 truncate max-w-[120px]">{b.assignedDriverName ?? <span className="text-[#C63D4C]">Unassigned</span>}</td>
                    <td className="py-2.5"><StatusBadge status={b.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-heading text-[16px] font-bold text-foreground">Operational Alerts</h2>
            <AlertTriangle className="h-4 w-4 text-[#D97706]" />
          </div>
          <div className="space-y-2">
            {metrics.alerts.map((al) => (
              <Link
                key={al.label}
                to={al.to}
                className="flex items-center justify-between rounded-lg border border-border px-3 py-2.5 hover:bg-muted/50 transition-colors"
              >
                <span className="text-[12.5px] font-medium text-foreground">{al.label}</span>
                <span
                  className={`inline-flex h-6 min-w-[26px] items-center justify-center rounded-full px-2 text-[11.5px] font-bold tabular-nums ${
                    al.tone === 'danger'
                      ? 'bg-[#FCEBED] text-[#C63D4C] dark:bg-[#361A1E] dark:text-[#F17D89]'
                      : al.tone === 'warning'
                        ? 'bg-[#FDF6E7] text-[#B7791F] dark:bg-[#332710] dark:text-[#EAC06C]'
                        : 'bg-[#EBF3FB] text-[#2878C2] dark:bg-[#14293E] dark:text-[#76B4F2]'
                  }`}
                >
                  {al.count}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </div>

      {/* Popular Routes Table */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-[16px] font-bold text-foreground">Popular Routes Performance</h2>
          <Link to="/routes" className="text-[12px] font-medium text-primary hover:underline">
            View Route Master
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-border text-[11px] uppercase tracking-wide text-muted-foreground">
                <th className="py-2 pr-4">Route</th>
                <th className="py-2 pr-4 text-right">Trips</th>
                <th className="py-2 pr-4 text-right">Average Fare</th>
                <th className="py-2 pr-4 text-right">Total Booked Value</th>
                <th className="py-2 text-right">Completion Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border text-[13px]">
              {metrics.popularRoutes.map((rt) => (
                <tr key={rt.route} className="hover:bg-muted/40">
                  <td className="py-2.5 pr-4 font-medium text-foreground">{rt.route}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{rt.trips}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums">{formatINR(rt.avgFare)}</td>
                  <td className="py-2.5 pr-4 text-right tabular-nums font-medium">{formatINR(rt.totalFare)}</td>
                  <td className="py-2.5 text-right tabular-nums">
                    <span className="text-[#16835D] dark:text-[#58C995] font-semibold">{rt.completionRate}%</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
