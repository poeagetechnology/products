import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Download,
  FileCheck2,
  IndianRupee,
  Navigation,
  Package,
  PackagePlus,
  Route,
  Truck,
  Users,
  Wallet,
  Wrench,
} from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { KpiCard } from '@/components/ui/KpiCard'
import { PageHeader } from '@/components/ui/PageHeader'
import { StatusBadge } from '@/components/ui/StatusBadge'
import { formatCompactCurrency, formatDate } from '@/utils/format'
import { exportToPdf } from '@/utils/export'
import { toast } from 'sonner'

const PIE_COLORS = ['#16849B', '#19824E', '#326FBD', '#B77D1D', '#7864AE', '#C74343', '#8B697D']

export function DashboardPage() {
  const navigate = useNavigate()
  const branchId = useAppStore((s) => s.selectedBranchId)
  const dateRangeDays = useAppStore((s) => s.dateRangeDays)

  const branches = useLiveQuery(() => db.branches.toArray(), [], [])
  const shipmentsAll = useLiveQuery(() => db.shipments.toArray(), [], [])
  const tripsAll = useLiveQuery(() => db.trips.toArray(), [], [])
  const vehiclesAll = useLiveQuery(() => db.vehicles.toArray(), [], [])
  const driversAll = useLiveQuery(() => db.drivers.toArray(), [], [])
  const invoicesAll = useLiveQuery(() => db.invoices.toArray(), [], [])
  const vendorInvoicesAll = useLiveQuery(() => db.vendorInvoices.toArray(), [], [])
  const tripExpensesAll = useLiveQuery(() => db.tripExpenses.toArray(), [], [])
  const fuelAll = useLiveQuery(() => db.fuelRecords.toArray(), [], [])
  const podsAll = useLiveQuery(() => db.pods.toArray(), [], [])
  const pickupsAll = useLiveQuery(() => db.pickupRequests.toArray(), [], [])
  const maintAll = useLiveQuery(() => db.maintenanceRecords.toArray(), [], [])
  const settlementsAll = useLiveQuery(() => db.tripSettlements.toArray(), [], [])

  const matchBranch = <T extends { branchId?: string }>(items: T[]) =>
    branchId === 'all' ? items : items.filter((i) => i.branchId === branchId)

  const shipments = useMemo(() => matchBranch(shipmentsAll), [shipmentsAll, branchId])
  const trips = useMemo(() => matchBranch(tripsAll), [tripsAll, branchId])
  const vehicles = useMemo(() => matchBranch(vehiclesAll), [vehiclesAll, branchId])
  const drivers = useMemo(() => matchBranch(driversAll), [driversAll, branchId])
  const invoices = useMemo(() => matchBranch(invoicesAll), [invoicesAll, branchId])
  const vendorInvoices = useMemo(() => matchBranch(vendorInvoicesAll), [vendorInvoicesAll, branchId])
  const tripExpenses = useMemo(() => matchBranch(tripExpensesAll), [tripExpensesAll, branchId])
  const fuelRecords = useMemo(() => matchBranch(fuelAll), [fuelAll, branchId])
  const pickups = useMemo(() => matchBranch(pickupsAll), [pickupsAll, branchId])
  const maint = useMemo(() => matchBranch(maintAll), [maintAll, branchId])
  const settlements = useMemo(() => matchBranch(settlementsAll), [settlementsAll, branchId])

  const selectedBranchName =
    branchId === 'all'
      ? 'All Branches (Consolidated)'
      : branches.find((b) => b.id === branchId)?.name ?? 'Selected Branch'

  const kpis = useMemo(() => {
    const activeShipments = shipments.filter(
      (s) => !['delivered', 'cancelled', 'returned'].includes(s.status)
    ).length
    const awaitingPickup = shipments.filter(
      (s) => s.status === 'booked' || s.status === 'awaiting_pickup'
    ).length
    const inTransit = shipments.filter((s) => s.status === 'in_transit').length
    const outForDelivery = shipments.filter((s) => s.status === 'out_for_delivery').length
    const delivered = shipments.filter((s) => s.status === 'delivered').length
    const delayed = shipments.filter((s) => s.status === 'delayed').length
    const atHub = shipments.filter((s) => s.status === 'at_hub' || s.status === 'loading').length
    const availableVehicles = vehicles.filter((v) => v.status === 'available').length
    const activeTrips = trips.filter((t) =>
      ['dispatched', 'in_transit', 'at_intermediate_hub'].includes(t.status)
    ).length
    const availableDrivers = drivers.filter((d) => d.availability === 'available').length
    const pendingPods = shipments.filter(
      (s) => s.status === 'delivered' && !podsAll.some((p) => p.shipmentId === s.id)
    ).length

    const revenue = invoices.reduce((sum, i) => sum + i.totalAmount, 0)
    const collected = invoices.reduce((sum, i) => sum + i.amountPaid, 0)
    const receivables = Math.max(0, revenue - collected)
    const payables = vendorInvoices.reduce(
      (sum, vi) => sum + Math.max(0, vi.totalPayable - vi.amountPaid),
      0
    )
    const opCost =
      tripExpenses.reduce((sum, e) => sum + e.amount, 0) +
      fuelRecords.filter((f) => !f.tripId).reduce((sum, f) => sum + f.totalAmount, 0)
    const contribution = revenue - opCost

    return {
      totalBookings: shipments.length,
      activeShipments,
      awaitingPickup,
      inTransit,
      outForDelivery,
      delivered,
      delayed,
      atHub,
      availableVehicles,
      activeTrips,
      availableDrivers,
      pendingPods,
      revenue,
      collected,
      receivables,
      payables,
      opCost,
      contribution,
    }
  }, [shipments, vehicles, trips, drivers, podsAll, invoices, vendorInvoices, tripExpenses, fuelRecords])

  // Lifecycle pipeline counts
  const pipeline = useMemo(
    () => [
      { label: 'Booked', count: shipments.filter((s) => s.status === 'booked').length, color: '#326FBD' },
      { label: 'Pickup Pending', count: shipments.filter((s) => s.status === 'awaiting_pickup').length, color: '#B77D1D' },
      { label: 'At Origin Hub', count: shipments.filter((s) => s.status === 'at_hub').length, color: '#7864AE' },
      { label: 'Loading', count: shipments.filter((s) => s.status === 'loading').length, color: '#BA6D30' },
      { label: 'In Transit', count: shipments.filter((s) => s.status === 'in_transit').length, color: '#16849B' },
      { label: 'Out for Delivery', count: shipments.filter((s) => s.status === 'out_for_delivery').length, color: '#287B9E' },
      { label: 'Delivered', count: shipments.filter((s) => s.status === 'delivered').length, color: '#19824E' },
    ],
    [shipments]
  )

  // Volume by route
  const routeVolume = useMemo(() => {
    const map = new Map<string, { route: string; shipments: number; revenue: number }>()
    for (const s of shipments) {
      const key = `${s.originCity} → ${s.destinationCity}`
      const prev = map.get(key) ?? { route: key, shipments: 0, revenue: 0 }
      prev.shipments += 1
      prev.revenue += s.totalAmount
      map.set(key, prev)
    }
    return Array.from(map.values())
      .sort((a, b) => b.shipments - a.shipments)
      .slice(0, 7)
  }, [shipments])

  // Status distribution
  const statusPie = useMemo(() => {
    const map = new Map<string, number>()
    for (const s of shipments) {
      const label = s.status.replace(/_/g, ' ')
      map.set(label, (map.get(label) ?? 0) + 1)
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6)
  }, [shipments])

  // Trend series (derived from actual booking dates bucketed)
  const trendData = useMemo(() => {
    const buckets: { label: string; shipments: number; revenue: number; cost: number }[] = [
      { label: 'W-5', shipments: 0, revenue: 0, cost: 0 },
      { label: 'W-4', shipments: 0, revenue: 0, cost: 0 },
      { label: 'W-3', shipments: 0, revenue: 0, cost: 0 },
      { label: 'W-2', shipments: 0, revenue: 0, cost: 0 },
      { label: 'W-1', shipments: 0, revenue: 0, cost: 0 },
      { label: 'Current', shipments: 0, revenue: 0, cost: 0 },
    ]
    const now = Date.now()
    for (const s of shipments) {
      const days = Math.max(0, Math.floor((now - Date.parse(s.bookingDate)) / 86_400_000))
      const idx = Math.min(5, Math.max(0, 5 - Math.floor(days / 10)))
      buckets[idx].shipments += 1
      buckets[idx].revenue += Math.round(s.totalAmount / 1000)
      buckets[idx].cost += Math.round((s.baseFreight * 0.62) / 1000)
    }
    return buckets
  }, [shipments])

  // Branch performance
  const branchPerf = useMemo(() => {
    return branches.map((b) => {
      const bShp = shipmentsAll.filter((s) => s.branchId === b.id)
      const bRev = invoicesAll
        .filter((i) => i.branchId === b.id)
        .reduce((sum, i) => sum + i.totalAmount, 0)
      return {
        branch: b.city,
        shipments: bShp.length,
        delivered: bShp.filter((s) => s.status === 'delivered').length,
        revenueK: Math.round(bRev / 1000),
      }
    })
  }, [branches, shipmentsAll, invoicesAll])

  const handleDownloadSummary = async () => {
    await exportToPdf(
      'POEAGE-FreightFlow-Control-Tower-Summary',
      `Control Tower Summary — ${selectedBranchName}`,
      ['Metric', 'Value'],
      [
        ['Total Shipment Bookings', kpis.totalBookings],
        ['Active Consignments', kpis.activeShipments],
        ['In Transit Shipments', kpis.inTransit],
        ['Delivered Shipments', kpis.delivered],
        ['Available Vehicles', kpis.availableVehicles],
        ['Active Trips', kpis.activeTrips],
        ['Freight Revenue (Demo)', `Rs. ${kpis.revenue.toFixed(2)}`],
        ['Customer Collections (Demo)', `Rs. ${kpis.collected.toFixed(2)}`],
        ['Outstanding Receivables (Demo)', `Rs. ${kpis.receivables.toFixed(2)}`],
        ['Estimated Contribution (Demo)', `Rs. ${kpis.contribution.toFixed(2)}`],
      ]
    )
    toast.success('Control Tower summary PDF downloaded.')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Logistics Control Tower"
        badge="Demo Data"
        subtitle={`${selectedBranchName} · ${formatDate(new Date())} · Reporting window: Last ${dateRangeDays} days`}
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-card)] hover:bg-[var(--color-surface)] text-[13px] font-medium cursor-pointer"
            >
              <Download className="w-4 h-4" /> Download Summary
            </button>
            <button
              type="button"
              onClick={() => navigate('/trip-planning')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-[var(--color-border)] bg-[var(--color-secondary)] text-white hover:opacity-90 text-[13px] font-medium cursor-pointer"
            >
              <Route className="w-4 h-4" /> Plan Trip
            </button>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-[#C95618] hover:bg-[#A84412] text-white text-[13px] font-medium cursor-pointer"
            >
              <PackagePlus className="w-4 h-4" /> New Shipment
            </button>
          </>
        }
      />

      {/* Row 1: Shipment KPI Cards */}
      <section aria-label="Shipment KPIs" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Total Bookings" value={kpis.totalBookings} sublabel="All demo consignments" icon={Package} accent="blue" onClick={() => navigate('/shipments')} />
        <KpiCard label="Active Consignments" value={kpis.activeShipments} sublabel="Open lifecycle stages" icon={Navigation} accent="teal" onClick={() => navigate('/command-centre')} />
        <KpiCard label="Awaiting Pickup" value={kpis.awaitingPickup} sublabel="Needs dispatch slot" icon={Clock} accent="amber" onClick={() => navigate('/pickup-requests')} />
        <KpiCard label="In Transit" value={kpis.inTransit} sublabel="On active line-haul" icon={Truck} accent="teal" onClick={() => navigate('/active-trips')} />
        <KpiCard label="Out for Delivery" value={kpis.outForDelivery} sublabel="Last-mile assigned" icon={Navigation} accent="blue" onClick={() => navigate('/deliveries')} />
        <KpiCard label="Delivered" value={kpis.delivered} sublabel="POD tracked locally" icon={CheckCircle2} accent="green" onClick={() => navigate('/proof-of-delivery')} />
      </section>

      {/* Row 2: Operational KPI Cards */}
      <section aria-label="Operational KPIs" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Available Vehicles" value={kpis.availableVehicles} sublabel={`Of ${vehicles.length} total fleet`} icon={Truck} accent="green" onClick={() => navigate('/vehicle-availability')} />
        <KpiCard label="Active Trips" value={kpis.activeTrips} sublabel="Dispatched & in transit" icon={Route} accent="orange" onClick={() => navigate('/active-trips')} />
        <KpiCard label="Available Drivers" value={kpis.availableDrivers} sublabel={`Of ${drivers.length} active roster`} icon={Users} accent="blue" onClick={() => navigate('/drivers')} />
        <KpiCard label="Delayed Deliveries" value={kpis.delayed} sublabel="Review SLA risk" icon={AlertTriangle} accent="red" onClick={() => navigate('/delayed-shipments')} />
        <KpiCard label="Pending POD" value={kpis.pendingPods} sublabel="Awaiting demo confirm" icon={FileCheck2} accent="amber" onClick={() => navigate('/proof-of-delivery')} />
        <KpiCard label="Cargo at Hub" value={kpis.atHub} sublabel="Awaiting hub dispatch" icon={Package} accent="purple" onClick={() => navigate('/cargo-custody')} />
      </section>

      {/* Row 3: Financial Overview Banner */}
      <section aria-label="Financial overview" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Freight Revenue" value={formatCompactCurrency(kpis.revenue)} sublabel="Invoiced (demo)" icon={IndianRupee} accent="blue" onClick={() => navigate('/invoices')} />
        <KpiCard label="Collections" value={formatCompactCurrency(kpis.collected)} sublabel="Received locally" icon={Wallet} accent="green" onClick={() => navigate('/collections')} />
        <KpiCard label="Receivables" value={formatCompactCurrency(kpis.receivables)} sublabel="Open customer bal." icon={Clock} accent="amber" onClick={() => navigate('/receivables')} />
        <KpiCard label="Vendor Payables" value={formatCompactCurrency(kpis.payables)} sublabel="Hired transport due" icon={IndianRupee} accent="red" onClick={() => navigate('/payables')} />
        <KpiCard label="Operating Cost" value={formatCompactCurrency(kpis.opCost)} sublabel="Fuel & trip expenses" icon={Wrench} accent="orange" onClick={() => navigate('/trip-expenses')} />
        <KpiCard label="Contribution Est." value={formatCompactCurrency(kpis.contribution)} sublabel="Gross operating margin" icon={CheckCircle2} accent="green" onClick={() => navigate('/profitability')} />
      </section>

      {/* Freight Lifecycle Pipeline */}
      <section className="poeage-card p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-display text-[17px] font-semibold text-[var(--color-text)]">
            Shipment Lifecycle Pipeline
          </h2>
          <button
            type="button"
            onClick={() => navigate('/command-centre')}
            className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
          >
            Open Command Centre <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
          {pipeline.map((step) => (
            <button
              key={step.label}
              type="button"
              onClick={() => navigate('/command-centre')}
              className="p-2.5 rounded-lg bg-[var(--color-surface)]/70 border border-[var(--color-border)] hover:border-[var(--color-primary)]/40 text-left transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: step.color }} />
                <span className="text-[11px] font-medium text-[var(--color-text-secondary)] truncate">
                  {step.label}
                </span>
              </div>
              <div className="mt-1.5 font-display text-[22px] font-bold tabular-nums text-[var(--color-text)]">
                {step.count}
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="poeage-card p-4 lg:col-span-2">
          <h3 className="font-display text-[16px] font-semibold mb-1">
            Revenue vs Operating Cost Trend (₹ Thousands)
          </h3>
          <p className="text-[11px] text-[var(--color-text-muted)] mb-3">
            Aggregated locally from demonstration shipment records
          </p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#16849B" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#16849B" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#C95618" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#C95618" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,128,145,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#6B8091' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B8091' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Area type="monotone" dataKey="revenue" name="Revenue (₹k)" stroke="#16849B" fill="url(#revFill)" strokeWidth={2} />
                <Area type="monotone" dataKey="cost" name="Est. Cost (₹k)" stroke="#C95618" fill="url(#costFill)" strokeWidth={2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="poeage-card p-4">
          <h3 className="font-display text-[16px] font-semibold mb-1">
            Delivery Status Mix
          </h3>
          <p className="text-[11px] text-[var(--color-text-muted)] mb-3">
            Distribution of current consignments
          </p>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={80} paddingAngle={2}>
                  {statusPie.map((_, i) => (
                    <Cell key={i} fill={PIE_COLORS[i % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Route Volume & Branch Performance */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="poeage-card p-4">
          <h3 className="font-display text-[16px] font-semibold mb-3">
            Top Routes by Freight Volume
          </h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={routeVolume} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,128,145,0.2)" />
                <XAxis type="number" tick={{ fontSize: 11, fill: '#6B8091' }} />
                <YAxis type="category" dataKey="route" width={128} tick={{ fontSize: 11, fill: '#6B8091' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="shipments" name="Shipments" fill="#355B79" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="poeage-card p-4">
          <h3 className="font-display text-[16px] font-semibold mb-3">
            Branch Performance (Shipments &amp; Revenue ₹k)
          </h3>
          <div className="h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchPerf}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(107,128,145,0.2)" />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: '#6B8091' }} />
                <YAxis tick={{ fontSize: 11, fill: '#6B8091' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="shipments" name="Shipments" fill="#16849B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="revenueK" name="Revenue (₹k)" fill="#C95618" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      {/* Operational Action Panels */}
      <section className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="poeage-card p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[15px] font-semibold">Active Trips</h3>
            <button onClick={() => navigate('/active-trips')} className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer">View all</button>
          </div>
          <div className="space-y-2">
            {trips.filter((t) => ['in_transit', 'dispatched'].includes(t.status)).slice(0, 4).map((t) => (
              <div key={t.id} className="p-2 rounded-md bg-[var(--color-surface)]/55 border border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-id text-[12px] font-semibold">{t.tripNo}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate">{t.originCity} → {t.destinationCity}</div>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="poeage-card p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[15px] font-semibold">Pending Pickups</h3>
            <button onClick={() => navigate('/pickup-requests')} className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer">View all</button>
          </div>
          <div className="space-y-2">
            {pickups.filter((p) => p.status !== 'collected').slice(0, 4).map((p) => (
              <div key={p.id} className="p-2 rounded-md bg-[var(--color-surface)]/55 border border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-id text-[12px] font-semibold">{p.pickupNo}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate">{p.packageCount} pkgs · {p.estimatedWeightKg} kg</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="poeage-card p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[15px] font-semibold">Maintenance Active</h3>
            <button onClick={() => navigate('/maintenance')} className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer">View all</button>
          </div>
          <div className="space-y-2">
            {maint.filter((m) => m.status !== 'completed').slice(0, 4).map((m) => (
              <div key={m.id} className="p-2 rounded-md bg-[var(--color-surface)]/55 border border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[12px] font-semibold truncate">{m.category}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate">{m.reportedConcern}</div>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="poeage-card p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="font-display text-[15px] font-semibold">Pending Settlements</h3>
            <button onClick={() => navigate('/trip-settlements')} className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer">View all</button>
          </div>
          <div className="space-y-2">
            {settlements.filter((s) => s.status !== 'closed').slice(0, 4).map((s) => (
              <div key={s.id} className="p-2 rounded-md bg-[var(--color-surface)]/55 border border-[var(--color-border)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="font-mono-id text-[12px] font-semibold">{s.settlementNo}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">Adv: {formatCompactCurrency(s.driverAdvanceTotal)}</div>
                </div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
