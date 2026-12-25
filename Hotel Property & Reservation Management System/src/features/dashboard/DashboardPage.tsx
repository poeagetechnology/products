import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';
import {
  BedDouble,
  CalendarCheck,
  ClipboardList,
  CreditCard,
  DoorClosed,
  DoorOpen,
  IndianRupee,
  LogIn,
  LogOut,
  Percent,
  TrendingUp,
  Users,
  Wrench,
  AlertTriangle,
  ArrowRight,
  Plus,
} from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { deriveRoomStatus, calculateHospitalityKPIs } from '@/domain/calculations/hospitality';
import { PageHeader, KpiCard } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Badge } from '@/components/ui/primitives';
import { addISODays, formatINR, formatPercent, formatShortDate, formatDate } from '@/utils/format';
import type { DerivedRoomStatus } from '@/types/models';

const ROOM_STATUS_COLORS: Record<DerivedRoomStatus, { bg: string; dot: string; label: string }> = {
  vacant_clean: { bg: 'bg-success/12 border-success/30 text-success', dot: 'bg-success', label: 'Vacant Clean' },
  vacant_dirty: { bg: 'bg-warning/15 border-warning/35 text-warning', dot: 'bg-warning', label: 'Vacant Dirty' },
  occupied: { bg: 'bg-info/12 border-info/30 text-info', dot: 'bg-info', label: 'Occupied' },
  reserved: { bg: 'bg-champagne/20 border-champagne/40 text-foreground', dot: 'bg-champagne', label: 'Reserved' },
  cleaning: { bg: 'bg-warning/15 border-warning/35 text-warning', dot: 'bg-warning', label: 'Cleaning' },
  inspection_pending: { bg: 'bg-info/12 border-info/30 text-info', dot: 'bg-info', label: 'Inspection' },
  out_of_order: { bg: 'bg-destructive/12 border-destructive/30 text-destructive', dot: 'bg-destructive', label: 'Out of Order' },
  out_of_service: { bg: 'bg-muted border-border text-muted-foreground', dot: 'bg-muted-foreground', label: 'Out of Service' },
};

const SOURCE_COLORS = ['#205B49', '#B9A16B', '#426DA9', '#248255', '#B47A23', '#7A5EA7', '#C74646'];

export function DashboardPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, propertyName, isAllProperties } = usePropertyScope();
  const [outlookDays, setOutlookDays] = useState<7 | 14 | 30>(14);

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(arr: T[]) =>
      isAllProperties ? arr : arr.filter((x) => x.propertyId === propertyId);

    const [
      rooms,
      roomTypes,
      reservations,
      stays,
      roomBlocks,
      hkTasks,
      folioCharges,
      payments,
      folios,
      guestRequests,
      inventoryItems,
      cashiers,
    ] = await Promise.all([
      db.rooms.toArray(),
      db.roomTypes.toArray(),
      db.reservations.toArray(),
      db.stays.toArray(),
      db.roomBlocks.toArray(),
      db.housekeepingTasks.toArray(),
      db.folioCharges.toArray(),
      db.payments.toArray(),
      db.folios.toArray(),
      db.guestRequests.toArray(),
      db.inventoryItems.toArray(),
      db.cashierSessions.toArray(),
    ]);

    return {
      rooms: scope(rooms).filter((r) => r.status === 'active'),
      roomTypes: scope(roomTypes),
      reservations: scope(reservations),
      stays: scope(stays),
      roomBlocks: scope(roomBlocks),
      hkTasks: scope(hkTasks),
      folioCharges: scope(folioCharges),
      payments: scope(payments),
      folios: scope(folios),
      guestRequests: scope(guestRequests),
      inventoryItems: scope(inventoryItems),
      cashiers: scope(cashiers),
    };
  }, [propertyId, isAllProperties]);

  const metrics = useMemo(() => {
    if (!data) return null;
    const activeStays = data.stays.filter((s) => s.status === 'active');
    const derivedRooms = data.rooms.map((room) => ({
      room,
      ...deriveRoomStatus(room, activeStays, data.reservations, data.roomBlocks, businessDate),
    }));

    const oooCount = derivedRooms.filter((d) => d.status === 'out_of_order' || d.status === 'out_of_service').length;
    const availableCapacity = Math.max(0, data.rooms.length - oooCount);
    const occupiedCount = derivedRooms.filter((d) => d.status === 'occupied').length;
    const availableRoomsCount = derivedRooms.filter((d) => d.status === 'vacant_clean' || d.status === 'vacant_dirty').length;

    const todayRoomCharges = data.folioCharges
      .filter((c) => !c.isCredit && c.category === 'accommodation' && c.businessDate === businessDate)
      .reduce((s, c) => s + c.totalAmount, 0);

    const fbCharges = data.folioCharges
      .filter((c) => !c.isCredit && (c.category === 'restaurant' || c.category === 'room_service'))
      .reduce((s, c) => s + c.totalAmount, 0);

    const serviceCharges = data.folioCharges
      .filter((c) => !c.isCredit && ['laundry', 'transport', 'amenities', 'other'].includes(c.category))
      .reduce((s, c) => s + c.totalAmount, 0);

    const totalRoomCharges = data.folioCharges
      .filter((c) => !c.isCredit && c.category === 'accommodation')
      .reduce((s, c) => s + c.totalAmount, 0);

    const todayCollections = data.payments
      .filter((p) => p.paymentType === 'payment' && p.businessDate === businessDate)
      .reduce((s, p) => s + p.amount, 0);

    const totalCollected = data.payments
      .filter((p) => p.paymentType === 'payment')
      .reduce((s, p) => s + p.amount, 0);

    const totalOutstanding = data.folios
      .filter((f) => f.balance > 0)
      .reduce((s, f) => s + f.balance, 0);

    const completedStays = data.stays.filter((s) => s.status === 'checked_out');
    const kpis = calculateHospitalityKPIs({
      availableRoomNights: availableCapacity,
      soldRoomNights: occupiedCount,
      roomRevenue: todayRoomCharges > 0 ? todayRoomCharges : activeStays.reduce((s, st) => s + st.nightlyRate, 0),
      completedStaysCount: completedStays.length,
      completedStayNights: completedStays.reduce((s, st) => s + st.nights, 0),
      cancelledReservationsCount: data.reservations.filter((r) => r.status === 'cancelled').length,
      totalReservationsCount: data.reservations.length,
      confirmedValue: data.reservations.filter((r) => !['cancelled', 'no_show'].includes(r.status)).reduce((s, r) => s + r.totalAmount, 0),
      confirmedCount: data.reservations.filter((r) => !['cancelled', 'no_show'].includes(r.status)).length,
    });

    const todayArrivals = data.reservations.filter(
      (r) => r.checkInDate === businessDate && (r.status === 'confirmed' || r.status === 'room_assigned' || r.status === 'tentative')
    );
    const todayDepartures = activeStays.filter((s) => s.expectedCheckOutDate <= businessDate);
    const inHouseGuestsCount = activeStays.reduce((s, st) => s + st.adults + st.children, 0);

    const hkPending = data.hkTasks.filter((t) => t.status !== 'completed');
    const hkCounts = {
      pending: data.hkTasks.filter((t) => t.status === 'pending').length,
      assigned: data.hkTasks.filter((t) => t.status === 'assigned').length,
      in_progress: data.hkTasks.filter((t) => t.status === 'in_progress').length,
      inspection_pending: data.hkTasks.filter((t) => t.status === 'inspection_pending').length,
      completed: data.hkTasks.filter((t) => t.status === 'completed').length,
    };

    // Outlook chart
    const outlookData = Array.from({ length: outlookDays }).map((_, i) => {
      const date = addISODays(businessDate, i);
      const confirmed = data.reservations.filter(
        (r) =>
          (r.status === 'confirmed' || r.status === 'room_assigned' || r.status === 'checked_in') &&
          r.checkInDate <= date &&
          r.checkOutDate > date
      ).length;
      const tentative = data.reservations.filter(
        (r) => r.status === 'tentative' && r.checkInDate <= date && r.checkOutDate > date
      ).length;
      const blocked = data.roomBlocks.filter(
        (b) => b.status === 'active' && b.startDate <= date && b.endDate > date
      ).length;
      return {
        date: formatShortDate(date),
        Confirmed: confirmed,
        Tentative: tentative,
        Blocked: blocked,
        Available: Math.max(0, data.rooms.length - confirmed - blocked),
      };
    });

    // Booking source breakdown
    const sourceMap = new Map<string, number>();
    for (const r of data.reservations) {
      if (r.status === 'cancelled') continue;
      sourceMap.set(r.bookingSource, (sourceMap.get(r.bookingSource) ?? 0) + 1);
    }
    const sourceData = Array.from(sourceMap.entries())
      .map(([name, value]) => ({ name: name.replace(' — Demo', '').replace(' — Simulated', ''), value }))
      .sort((a, b) => b.value - a.value);

    // Revenue breakdown
    const revenueData = [
      { name: 'Rooms', amount: Math.round(totalRoomCharges) },
      { name: 'F&B', amount: Math.round(fbCharges) },
      { name: 'Services', amount: Math.round(serviceCharges) },
      { name: 'Collected', amount: Math.round(totalCollected) },
      { name: 'Outstanding', amount: Math.round(totalOutstanding) },
    ];

    // Operational Alerts
    const alerts = [
      { label: 'Unassigned upcoming reservations', count: data.reservations.filter((r) => !r.assignedRoomId && ['confirmed', 'tentative'].includes(r.status)).length, path: '/reservations', tone: 'warning' as const },
      { label: 'Outstanding guest folios', count: data.folios.filter((f) => f.balance > 0).length, path: '/folios', tone: 'warning' as const },
      { label: 'Pending room cleaning tasks', count: hkPending.length, path: '/housekeeping', tone: 'info' as const },
      { label: 'Out-of-order / blocked rooms', count: oooCount, path: '/maintenance', tone: 'danger' as const },
      { label: 'Low stock inventory items', count: data.inventoryItems.filter((i) => i.status !== 'in_stock').length, path: '/inventory', tone: 'warning' as const },
      { label: 'Open guest requests', count: data.guestRequests.filter((r) => r.status === 'open' || r.status === 'in_progress').length, path: '/guest-requests', tone: 'info' as const },
      { label: 'Open cashier shifts pending close', count: data.cashiers.filter((c) => c.status === 'open').length, path: '/cashier', tone: 'info' as const },
    ].filter((a) => a.count > 0);

    // Floor grouping for live room map
    const floorMap = new Map<number, typeof derivedRooms>();
    for (const d of derivedRooms) {
      const list = floorMap.get(d.room.floorNumber) ?? [];
      list.push(d);
      floorMap.set(d.room.floorNumber, list);
    }
    const floors = Array.from(floorMap.entries()).sort((a, b) => a[0] - b[0]);

    return {
      totalRooms: data.rooms.length,
      occupiedCount,
      availableRoomsCount,
      oooCount,
      todayArrivals,
      todayDepartures,
      inHouseGuestsCount,
      todayCollections,
      todayRoomRevenue: todayRoomCharges > 0 ? todayRoomCharges : activeStays.reduce((s, st) => s + st.nightlyRate, 0),
      kpis,
      hkPendingCount: hkPending.length,
      hkCounts,
      outlookData,
      sourceData,
      revenueData,
      alerts,
      floors,
      roomTypes: data.roomTypes,
      rooms: data.rooms,
    };
  }, [data, businessDate, outlookDays]);

  if (!metrics) {
    return (
      <div className="space-y-4">
        <div className="h-10 w-64 rounded-lg bg-muted animate-pulse" />
        <div className="grid grid-cols-2 md:grid-cols-4 xl:grid-cols-6 gap-3">
          {Array.from({ length: 12 }).map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotel Command Centre"
        description={`${propertyName} • Business Date ${formatDate(businessDate)} • Real-time metrics from local demonstration records`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/reservation-calendar')}>
              <CalendarCheck className="h-3.5 w-3.5" /> Tape Chart
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/room-status')}>
              <BedDouble className="h-3.5 w-3.5" /> Room Board
            </Button>
            <Button size="sm" onClick={() => navigate('/reservations/new')}>
              <Plus className="h-3.5 w-3.5" /> New Reservation
            </Button>
          </>
        }
      />

      {/* Core Hotel KPI Grid (12 operational metrics) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
        <KpiCard
          label="Occupancy Rate"
          value={formatPercent(metrics.kpis.occupancyRate)}
          subtext={`${metrics.occupiedCount} of ${metrics.totalRooms - metrics.oooCount} sellable`}
          icon={Percent}
          tone="default"
          tooltip="Occupied Room Nights ÷ Available Room Nights × 100"
          onClick={() => navigate('/reports/occupancy')}
        />
        <KpiCard
          label="Available Rooms"
          value={metrics.availableRoomsCount}
          subtext="Ready or turnover"
          icon={DoorOpen}
          tone="success"
          onClick={() => navigate('/room-status')}
        />
        <KpiCard
          label="Occupied Rooms"
          value={metrics.occupiedCount}
          subtext="Active stays"
          icon={DoorClosed}
          tone="info"
          onClick={() => navigate('/in-house')}
        />
        <KpiCard
          label="Today's Arrivals"
          value={metrics.todayArrivals.length}
          subtext="Expected check-ins"
          icon={LogIn}
          tone="champagne"
          onClick={() => navigate('/arrivals')}
        />
        <KpiCard
          label="Today's Departures"
          value={metrics.todayDepartures.length}
          subtext="Scheduled check-outs"
          icon={LogOut}
          tone="warning"
          onClick={() => navigate('/departures')}
        />
        <KpiCard
          label="In-house Guests"
          value={metrics.inHouseGuestsCount}
          subtext="Adults & children"
          icon={Users}
          tone="info"
          onClick={() => navigate('/in-house')}
        />
        <KpiCard
          label="Room Revenue (Est.)"
          value={formatINR(metrics.todayRoomRevenue)}
          subtext="Business date"
          icon={IndianRupee}
          tone="default"
          onClick={() => navigate('/reports/revenue')}
        />
        <KpiCard
          label="Today's Collections"
          value={formatINR(metrics.todayCollections)}
          subtext="Recorded payments"
          icon={CreditCard}
          tone="success"
          onClick={() => navigate('/payments')}
        />
        <KpiCard
          label="ADR"
          value={formatINR(metrics.kpis.adr)}
          subtext="Avg. Daily Rate"
          icon={TrendingUp}
          tone="champagne"
          tooltip="ADR = Recorded Room Revenue ÷ Sold Room Nights"
          onClick={() => navigate('/reports/revenue')}
        />
        <KpiCard
          label="RevPAR"
          value={formatINR(metrics.kpis.revPar)}
          subtext="Rev per Available Rm"
          icon={TrendingUp}
          tone="default"
          tooltip="RevPAR = Recorded Room Revenue ÷ Available Room Nights"
          onClick={() => navigate('/reports/revenue')}
        />
        <KpiCard
          label="Out of Order"
          value={metrics.oooCount}
          subtext="OOO / OOS blocks"
          icon={Wrench}
          tone="danger"
          onClick={() => navigate('/maintenance')}
        />
        <KpiCard
          label="Housekeeping Pending"
          value={metrics.hkPendingCount}
          subtext="Open tasks"
          icon={ClipboardList}
          tone="warning"
          onClick={() => navigate('/housekeeping')}
        />
      </div>

      {/* Row 2: Reservation Outlook + Daily Operational Alerts */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card className="xl:col-span-2">
          <CardHeader className="flex-row items-center justify-between gap-2 space-y-0">
            <div>
              <CardTitle>Reservation &amp; Occupancy Outlook</CardTitle>
              <CardDescription>Confirmed bookings, tentative holds, and maintenance blocks</CardDescription>
            </div>
            <div className="flex items-center gap-1 rounded-lg border border-border p-0.5 bg-surface-secondary">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setOutlookDays(d)}
                  className={`px-2.5 py-1 text-[11.5px] font-medium rounded-md transition-colors ${
                    outlookDays === d ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {d}D
                </button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={metrics.outlookData} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: '10px',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11.5px' }} />
                <Area type="monotone" dataKey="Confirmed" stackId="1" stroke="#205B49" fill="#205B49" fillOpacity={0.28} />
                <Area type="monotone" dataKey="Tentative" stackId="1" stroke="#B9A16B" fill="#B9A16B" fillOpacity={0.35} />
                <Area type="monotone" dataKey="Blocked" stackId="1" stroke="#C74646" fill="#C74646" fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-warning" />
              Daily Operations Alerts
            </CardTitle>
            <CardDescription>Actionable exceptions requiring staff attention</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {metrics.alerts.map((a) => (
              <button
                key={a.label}
                type="button"
                onClick={() => navigate(a.path)}
                className="w-full flex items-center justify-between gap-2 rounded-lg border border-border bg-surface-secondary/50 px-3 py-2.5 text-left hover:bg-surface-secondary hover:border-primary/30 transition-colors"
              >
                <span className="text-[12.5px] font-medium text-foreground truncate">{a.label}</span>
                <div className="flex items-center gap-1.5 shrink-0">
                  <Badge variant={a.tone} className="tabular-nums">{a.count}</Badge>
                  <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" />
                </div>
              </button>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Row 3: Live Room Status Floor Grid */}
      <Card>
        <CardHeader className="flex-row items-center justify-between gap-2 space-y-0 flex-wrap">
          <div>
            <CardTitle>Live Room Status Overview</CardTitle>
            <CardDescription>Derived dynamically from stays, arrivals, housekeeping, and maintenance blocks</CardDescription>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap text-[11px]">
            {(Object.entries(ROOM_STATUS_COLORS) as Array<[DerivedRoomStatus, { dot: string; label: string }]>).map(([k, v]) => (
              <span key={k} className="inline-flex items-center gap-1 text-muted-foreground">
                <span className={`h-2 w-2 rounded-full ${v.dot}`} />
                {v.label}
              </span>
            ))}
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {metrics.floors.map(([floorNo, items]) => (
            <div key={floorNo} className="flex flex-col sm:flex-row sm:items-center gap-2 border-b border-border/60 pb-3 last:border-0 last:pb-0">
              <div className="w-20 shrink-0 text-[12px] font-semibold text-muted-foreground">Floor {floorNo}</div>
              <div className="flex flex-wrap gap-1.5">
                {items.slice(0, 14).map(({ room, status, activeStay }) => {
                  const st = ROOM_STATUS_COLORS[status];
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => navigate('/room-status')}
                      title={`Room ${room.roomNumber} • ${st.label}${activeStay ? ` — ${activeStay.guestName}` : ''}`}
                      className={`px-2.5 py-1.5 rounded-md border text-[11.5px] font-semibold tabular-nums transition-transform hover:scale-105 ${st.bg}`}
                    >
                      {room.roomNumber}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Row 4: Arrivals & Departures */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Today&apos;s Expected Arrivals</CardTitle>
              <CardDescription>{metrics.todayArrivals.length} guest(s) scheduled</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/arrivals')}>
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {metrics.todayArrivals.slice(0, 6).map((r) => {
                const rt = metrics.roomTypes.find((t) => t.id === r.roomTypeId);
                const rm = metrics.rooms.find((x) => x.id === r.assignedRoomId);
                return (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-2.5">
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium text-foreground truncate">{r.guestName}</div>
                      <div className="text-[11.5px] text-muted-foreground tabular-nums">
                        {r.referenceNumber} • {rt?.code ?? 'RM'} {rm ? `• Room ${rm.roomNumber}` : '• Unassigned'} • {r.expectedArrivalTime}
                      </div>
                    </div>
                    <StatusBadge status={r.status} />
                  </div>
                );
              })}
              {metrics.todayArrivals.length === 0 && (
                <p className="py-6 text-center text-[12.5px] text-muted-foreground">No arrivals pending for today.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Today&apos;s Expected Departures</CardTitle>
              <CardDescription>{metrics.todayDepartures.length} stay(s) due out</CardDescription>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/departures')}>
              View All <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </CardHeader>
          <CardContent>
            <div className="divide-y divide-border">
              {metrics.todayDepartures.slice(0, 6).map((s) => (
                <div key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <div className="text-[13px] font-medium text-foreground truncate">{s.guestName}</div>
                    <div className="text-[11.5px] text-muted-foreground tabular-nums">
                      {s.referenceNumber} • Room {s.roomNumber} • {s.nights} night(s)
                    </div>
                  </div>
                  <Button variant="outline" size="sm" onClick={() => navigate('/check-out')}>
                    Check-out
                  </Button>
                </div>
              ))}
              {metrics.todayDepartures.length === 0 && (
                <p className="py-6 text-center text-[12.5px] text-muted-foreground">No departures scheduled for today.</p>
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Row 5: Revenue Performance, Booking Sources, Housekeeping Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle>Revenue Performance</CardTitle>
            <CardDescription>Billed charges vs collected &amp; outstanding (INR)</CardDescription>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.revenueData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 10.5, fill: 'hsl(var(--muted-foreground))' }} tickFormatter={(v) => `${Math.round(v / 1000)}k`} />
                <Tooltip formatter={(val: number) => formatINR(val)} />
                <Bar dataKey="amount" fill="#205B49" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Booking Source Breakdown</CardTitle>
            <CardDescription>Active and historical reservation channels</CardDescription>
          </CardHeader>
          <CardContent className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={metrics.sourceData} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={2}>
                  {metrics.sourceData.map((_, i) => (
                    <Cell key={i} fill={SOURCE_COLORS[i % SOURCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '10.5px' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Housekeeping Progress</CardTitle>
            <CardDescription>Current task status distribution</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            {[
              { label: 'Pending', value: metrics.hkCounts.pending, color: 'bg-warning' },
              { label: 'Assigned', value: metrics.hkCounts.assigned, color: 'bg-info' },
              { label: 'Cleaning in Progress', value: metrics.hkCounts.in_progress, color: 'bg-champagne' },
              { label: 'Inspection Pending', value: metrics.hkCounts.inspection_pending, color: 'bg-primary' },
              { label: 'Completed', value: metrics.hkCounts.completed, color: 'bg-success' },
            ].map((row) => {
              const total = Math.max(1, Object.values(metrics.hkCounts).reduce((a, b) => a + b, 0));
              const pct = Math.round((row.value / total) * 100);
              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="text-foreground font-medium">{row.label}</span>
                    <span className="tabular-nums text-muted-foreground">{row.value} ({pct}%)</span>
                  </div>
                  <div className="h-2 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full rounded-full ${row.color}`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
