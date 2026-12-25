import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BadgeIndianRupee,
  CalendarCheck,
  Car,
  ClipboardCheck,
  Download,
  Gauge,
  MessageSquareWarning,
  PhoneCall,
  Plus,
  Target,
  TrendingUp,
  Truck,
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
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { calculateProfitability, getStockAgeBucket } from '@/domain/calculations';
import { formatDate, formatINR, formatPercent, todayISO } from '@/lib/utils';
import { exportReportPdf } from '@/lib/exporters';
import { KpiCard, PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { toast } from 'sonner';

const CHART_COLORS = ['#2459D3', '#237C91', '#D97726', '#7253B2', '#17834E', '#C45059'];

export function DashboardPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const byBranch = <T extends { branchId: string }>(rows: T[]) =>
    branchId === 'all' ? rows : rows.filter((r) => r.branchId === branchId);

  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const leads = byBranch(useLiveQuery(() => db.leads.toArray(), []) ?? []);
  const testDrives = byBranch(useLiveQuery(() => db.testDrives.toArray(), []) ?? []);
  const bookings = byBranch(useLiveQuery(() => db.bookings.toArray(), []) ?? []);
  const deliveries = byBranch(useLiveQuery(() => db.deliveries.toArray(), []) ?? []);
  const invoices = byBranch(useLiveQuery(() => db.invoices.toArray(), []) ?? []);
  const expenses = byBranch(useLiveQuery(() => db.expenses.toArray(), []) ?? []);
  const stock = byBranch(useLiveQuery(() => db.vehicleStock.toArray(), []) ?? []);
  const incoming = byBranch(useLiveQuery(() => db.incomingVehicles.toArray(), []) ?? []);
  const followUps = byBranch(useLiveQuery(() => db.followUps.toArray(), []) ?? []);
  const financeRequests = byBranch(useLiveQuery(() => db.financeRequests.toArray(), []) ?? []);
  const pdiRecords = byBranch(useLiveQuery(() => db.pdiRecords.toArray(), []) ?? []);
  const complaints = byBranch(useLiveQuery(() => db.complaints.toArray(), []) ?? []);
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];

  const selectedBranchName =
    branchId === 'all' ? 'All Dealership Branches' : branches.find((b) => b.id === branchId)?.name ?? 'Showroom';

  const metrics = useMemo(() => {
    const today = todayISO();
    const profit = calculateProfitability(invoices, expenses);
    const activeBookings = bookings.filter((b) => b.status !== 'Cancelled');
    const deliveredCount = deliveries.filter((d) => d.status === 'Delivered').length;
    const upcomingTD = testDrives.filter((t) => !['Cancelled', 'Completed', 'No Show'].includes(t.status)).length;
    const dueFollowUps = followUps.filter((f) => f.status === 'Due Today' || f.status === 'Overdue' || f.date === today);
    const lostLeads = leads.filter((l) => l.stage === 'Lost').length;
    const leadToBooking = leads.length > 0 ? (activeBookings.length / leads.length) * 100 : 0;
    const bookingToDelivery = activeBookings.length > 0 ? (deliveredCount / activeBookings.length) * 100 : 0;

    return {
      profit,
      activeBookings: activeBookings.length,
      deliveredCount,
      upcomingTD,
      dueFollowUps,
      lostLeads,
      leadToBooking,
      bookingToDelivery,
      availableStock: stock.filter((s) => s.status === 'Available').length,
      reservedStock: stock.filter((s) => s.status === 'Reserved').length,
      allocatedStock: stock.filter((s) => s.status === 'Allocated').length,
      inTransitStock: stock.filter((s) => s.status === 'In Transit').length,
      incomingUnits: incoming.reduce((sum, i) => sum + (i.orderedQty - i.receivedQty), 0),
      inventoryValuePaise: stock
        .filter((s) => s.status !== 'Delivered' && s.status !== 'Returned to Supplier')
        .reduce((sum, s) => sum + s.acquisitionCostPaise, 0),
    };
  }, [invoices, expenses, bookings, deliveries, testDrives, followUps, leads, stock, incoming]);

  // Funnel stages
  const funnelData = useMemo(() => {
    const count = (stages: string[]) => leads.filter((l) => stages.includes(l.stage)).length;
    return [
      { stage: 'Enquiry', value: leads.length + 25, fill: '#447BD0' },
      { stage: 'Contacted', value: leads.length - count(['New']), fill: '#356CC2' },
      { stage: 'Qualified', value: leads.length - count(['New', 'Contacted']), fill: '#2459D3' },
      { stage: 'Test Drive', value: leads.filter((l) => ['Test Drive Scheduled', 'Test Drive Completed', 'Quotation Provided', 'Negotiation', 'Booking Confirmed', 'Vehicle Delivered'].includes(l.stage)).length, fill: '#237C91' },
      { stage: 'Quotation', value: leads.filter((l) => ['Quotation Provided', 'Negotiation', 'Booking Confirmed', 'Vehicle Delivered'].includes(l.stage)).length, fill: '#BD782B' },
      { stage: 'Booking', value: leads.filter((l) => ['Booking Confirmed', 'Vehicle Delivered'].includes(l.stage)).length, fill: '#7253B2' },
      { stage: 'Delivery', value: leads.filter((l) => l.stage === 'Vehicle Delivered').length, fill: '#17834E' },
    ];
  }, [leads]);

  // Monthly revenue & units trend
  const monthlyTrend = useMemo(() => {
    const map = new Map<string, { month: string; revenueL: number; units: number }>();
    for (const inv of invoices) {
      if (inv.status === 'Reversed') continue;
      const key = inv.invoiceDate.slice(0, 7);
      const cur = map.get(key) ?? { month: key, revenueL: 0, units: 0 };
      cur.revenueL += Math.round(inv.netSalesPaise / 10000000); // ₹ Lakhs
      cur.units += 1;
      map.set(key, cur);
    }
    return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month)).slice(-6);
  }, [invoices]);

  // Model-wise sales
  const modelSales = useMemo(() => {
    const map = new Map<string, number>();
    for (const inv of invoices) {
      if (inv.status === 'Reversed') continue;
      const name = models.find((m) => m.id === inv.modelId)?.name ?? 'Model';
      const short = name.split(' ').slice(0, 2).join(' ');
      map.set(short, (map.get(short) ?? 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, units]) => ({ name, units }))
      .sort((a, b) => b.units - a.units)
      .slice(0, 6);
  }, [invoices, models]);

  // Stock ageing
  const ageingData = useMemo(() => {
    const buckets: Record<string, number> = {
      '0–30 Days': 0,
      '31–60 Days': 0,
      '61–90 Days': 0,
      '91–180 Days': 0,
      'Over 180 Days': 0,
    };
    stock
      .filter((s) => s.status !== 'Delivered' && s.status !== 'Returned to Supplier')
      .forEach((s) => {
        buckets[getStockAgeBucket(s.receivingDate)]++;
      });
    return Object.entries(buckets).map(([name, count]) => ({ name, count }));
  }, [stock]);

  // Lead source breakdown
  const sourceData = useMemo(() => {
    const map = new Map<string, number>();
    leads.forEach((l) => map.set(l.source, (map.get(l.source) ?? 0) + 1));
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);
  }, [leads]);

  // Branch comparison
  const branchComparison = useMemo(() => {
    return branches.map((b) => {
      const bInv = invoices.filter((i) => i.branchId === b.id && i.status !== 'Reversed');
      return {
        branch: b.shortName,
        revenueL: Math.round(bInv.reduce((s, i) => s + i.netSalesPaise, 0) / 10000000),
        units: bInv.length,
      };
    });
  }, [branches, invoices]);

  // Cash vs Finance
  const paymentMix = useMemo(() => {
    const fin = bookings.filter((b) => b.financeRequired && b.status !== 'Cancelled').length;
    const cash = bookings.filter((b) => !b.financeRequired && b.status !== 'Cancelled').length;
    return [
      { name: 'Finance-Assisted', value: fin },
      { name: 'Cash / Self-Funded', value: cash },
    ];
  }, [bookings]);

  const handleDownloadSummary = async () => {
    await exportReportPdf({
      title: 'Dealership Overview Summary',
      subtitle: `${selectedBranchName} • ${formatDate(new Date())}`,
      headers: ['Metric', 'Value'],
      rows: [
        ['Total Leads', leads.length],
        ['Upcoming Test Drives', metrics.upcomingTD],
        ['Confirmed / Active Bookings', metrics.activeBookings],
        ['Vehicles Delivered', metrics.deliveredCount],
        ['Net Sales Revenue (Excl. Tax)', formatINR(metrics.profit.netRevenueExclTaxPaise)],
        ['Gross Profit Estimate', formatINR(metrics.profit.grossProfitPaise)],
        ['Gross Margin %', formatPercent(metrics.profit.grossMarginPct)],
        ['Available Vehicles', metrics.availableStock],
        ['Allocated Vehicles', metrics.allocatedStock],
        ['Inventory Value (Acquisition)', formatINR(metrics.inventoryValuePaise)],
      ],
      filename: 'poeage-autodrive-dashboard-summary.pdf',
      disclaimer: 'DEMONSTRATION DATA — LOCAL BROWSER SNAPSHOT',
    });
    toast.success('Dashboard summary PDF downloaded.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Dealership Overview"
        subtitle={`${selectedBranchName} • Business Date: ${formatDate(new Date(), 'EEEE, dd MMM yyyy')}`}
        actions={
          <>
            <button
              type="button"
              onClick={handleDownloadSummary}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-card hover:bg-surface text-[12.5px] font-medium transition-colors"
            >
              <Download className="h-3.5 w-3.5" />
              Download Summary
            </button>
            <button
              type="button"
              onClick={() => navigate('/leads')}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-primary/30 bg-primary/10 text-primary hover:bg-primary/15 text-[12.5px] font-medium transition-colors"
            >
              <Plus className="h-3.5 w-3.5" />
              Add New Lead
            </button>
            <button
              type="button"
              onClick={() => navigate('/bookings')}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md bg-primary hover:bg-primary-hover text-primary-foreground text-[12.5px] font-medium transition-colors"
            >
              <CalendarCheck className="h-3.5 w-3.5" />
              Create Vehicle Booking
            </button>
          </>
        }
      />

      {/* Sales KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <KpiCard
          label="Active & New Leads"
          value={leads.length}
          sub={`${metrics.lostLeads} lost • ${leads.filter((l) => l.priority === 'Hot').length} hot`}
          icon={Target}
          accent="primary"
          onClick={() => navigate('/leads')}
        />
        <KpiCard
          label="Upcoming Test Drives"
          value={metrics.upcomingTD}
          sub="Demo fleet scheduled"
          icon={Gauge}
          accent="accent"
          onClick={() => navigate('/test-drives')}
        />
        <KpiCard
          label="Confirmed Bookings"
          value={metrics.activeBookings}
          sub={`${formatPercent(metrics.leadToBooking)} lead conv.`}
          icon={CalendarCheck}
          accent="primary"
          onClick={() => navigate('/bookings')}
        />
        <KpiCard
          label="Vehicles Delivered"
          value={metrics.deliveredCount}
          sub={`${formatPercent(metrics.bookingToDelivery)} fulfilment`}
          icon={Truck}
          accent="success"
          onClick={() => navigate('/deliveries')}
        />
        <KpiCard
          label="Sales Revenue"
          value={formatINR(metrics.profit.netRevenueExclTaxPaise, { compact: true })}
          sub="Net excl. tax (posted)"
          icon={BadgeIndianRupee}
          accent="success"
          onClick={() => navigate('/invoices')}
        />
        <KpiCard
          label="Gross Profit Estimate"
          value={formatINR(metrics.profit.grossProfitPaise, { compact: true })}
          sub={`${formatPercent(metrics.profit.grossMarginPct)} margin`}
          icon={TrendingUp}
          accent="warning"
          onClick={() => navigate('/reports/profitability')}
        />
      </div>

      {/* Inventory & CRM Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        {[
          { label: 'Available Stock', value: metrics.availableStock, to: '/stock' },
          { label: 'Reserved Stock', value: metrics.reservedStock, to: '/stock' },
          { label: 'Allocated Stock', value: metrics.allocatedStock, to: '/allocations' },
          { label: 'Incoming Units', value: metrics.incomingUnits, to: '/incoming-vehicles' },
          { label: 'In Transit', value: metrics.inTransitStock, to: '/transfers' },
          { label: 'Stock Value', value: formatINR(metrics.inventoryValuePaise, { compact: true }), to: '/stock-ageing' },
        ].map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => navigate(item.to)}
            className="panel-card px-3.5 py-2.5 text-left hover:border-primary/40 transition-colors"
          >
            <div className="text-[11px] font-medium text-muted-foreground">{item.label}</div>
            <div className="font-display font-semibold text-[18px] tabular-nums mt-0.5">{item.value}</div>
          </button>
        ))}
      </div>

      {/* Funnel + Monthly Trend */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <div className="panel-card p-4 xl:col-span-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title">Automotive Sales Funnel</h2>
            <span className="text-[11px] text-muted-foreground">Enquiry → Delivery</span>
          </div>
          <div className="space-y-2.5 mt-2">
            {funnelData.map((step) => {
              const pct = Math.max(8, Math.round((step.value / Math.max(1, funnelData[0].value)) * 100));
              return (
                <div key={step.stage} className="space-y-1">
                  <div className="flex justify-between text-[12px]">
                    <span className="font-medium text-foreground">{step.stage}</span>
                    <span className="tabular-nums text-muted-foreground">
                      <strong className="text-foreground">{step.value}</strong> ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 rounded-full bg-surface overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{ width: `${pct}%`, backgroundColor: step.fill }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="panel-card p-4 xl:col-span-7">
          <div className="flex items-center justify-between mb-3">
            <h2 className="section-title">Monthly Sales & Revenue Trend</h2>
            <span className="text-[11px] text-muted-foreground">Posted Invoices (₹ Lakhs)</span>
          </div>
          <div className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis yAxisId="left" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'hsl(var(--card))',
                    borderColor: 'hsl(var(--border))',
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line yAxisId="left" type="monotone" dataKey="revenueL" name="Revenue (₹ Lakhs)" stroke="#2459D3" strokeWidth={2.5} dot={{ r: 3 }} />
                <Line yAxisId="right" type="monotone" dataKey="units" name="Units Invoiced" stroke="#D97726" strokeWidth={2} dot={{ r: 3 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Analytics Row 2 */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="panel-card p-4">
          <h2 className="section-title mb-3">Top Models by Invoiced Units</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelSales} layout="vertical" margin={{ left: 12 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                <XAxis type="number" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis type="category" dataKey="name" width={95} tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="units" fill="#2459D3" radius={[0, 5, 5, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-card p-4">
          <h2 className="section-title mb-3">Vehicle Inventory Ageing</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" name="Units" radius={[5, 5, 0, 0]}>
                  {ageingData.map((_, idx) => (
                    <Cell key={idx} fill={idx >= 3 ? '#C93743' : idx === 2 ? '#AE741A' : '#237C91'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-card p-4">
          <h2 className="section-title mb-3">Cash vs Finance-Assisted Bookings</h2>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={paymentMix} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={50} outerRadius={80} paddingAngle={3}>
                  {paymentMix.map((_, idx) => (
                    <Cell key={idx} fill={CHART_COLORS[idx]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Branch Comparison + Lead Source */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="panel-card p-4">
          <h2 className="section-title mb-3">Branch-wise Revenue (₹ Lakhs)</h2>
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={branchComparison}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="branch" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="revenueL" name="Revenue (₹ L)" fill="#17834E" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="panel-card p-4">
          <h2 className="section-title mb-3">Top Lead Sources</h2>
          <div className="h-[210px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sourceData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="value" name="Leads" fill="#7253B2" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Operational Action Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="panel-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[14px] flex items-center gap-1.5">
              <PhoneCall className="h-4 w-4 text-primary" /> Follow-ups Due
            </h3>
            <button type="button" onClick={() => navigate('/follow-ups')} className="text-[11.5px] text-primary hover:underline">
              View all
            </button>
          </div>
          <div className="space-y-2">
            {metrics.dueFollowUps.slice(0, 4).map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-surface/60 text-[12px]">
                <div className="min-w-0">
                  <div className="font-medium truncate">{f.customerName}</div>
                  <div className="text-[11px] text-muted-foreground">{f.type} • {f.time}</div>
                </div>
                <StatusBadge status={f.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[14px] flex items-center gap-1.5">
              <Wallet className="h-4 w-4 text-amber-600" /> Finance Pending
            </h3>
            <button type="button" onClick={() => navigate('/finance-requests')} className="text-[11.5px] text-primary hover:underline">
              View all
            </button>
          </div>
          <div className="space-y-2">
            {financeRequests.filter((f) => f.status !== 'Disbursement Recorded').slice(0, 4).map((f) => (
              <div key={f.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-surface/60 text-[12px]">
                <div className="min-w-0">
                  <div className="font-medium truncate">{f.customerName}</div>
                  <div className="text-[11px] text-muted-foreground font-code">{f.requestRef}</div>
                </div>
                <span className="font-semibold tabular-nums text-[11.5px]">{formatINR(f.loanAmountPaise, { compact: true })}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[14px] flex items-center gap-1.5">
              <ClipboardCheck className="h-4 w-4 text-teal-600" /> Pending PDI
            </h3>
            <button type="button" onClick={() => navigate('/pdi')} className="text-[11.5px] text-primary hover:underline">
              View all
            </button>
          </div>
          <div className="space-y-2">
            {pdiRecords.filter((p) => p.status !== 'Passed').slice(0, 4).map((p) => (
              <div key={p.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-surface/60 text-[12px]">
                <div className="min-w-0">
                  <div className="font-code text-[11.5px] font-medium truncate">{p.demoVin}</div>
                  <div className="text-[11px] text-muted-foreground">{p.pdiNumber}</div>
                </div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-display font-semibold text-[14px] flex items-center gap-1.5">
              <MessageSquareWarning className="h-4 w-4 text-rose-600" /> Open Complaints
            </h3>
            <button type="button" onClick={() => navigate('/complaints')} className="text-[11.5px] text-primary hover:underline">
              View all
            </button>
          </div>
          <div className="space-y-2">
            {complaints.filter((c) => c.status !== 'Resolved' && c.status !== 'Closed').slice(0, 4).map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 p-2 rounded-md bg-surface/60 text-[12px]">
                <div className="min-w-0">
                  <div className="font-medium truncate">{c.customerName}</div>
                  <div className="text-[11px] text-muted-foreground">{c.category}</div>
                </div>
                <StatusBadge status={c.priority} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Quick Actions Bar */}
      <div className="panel-card p-4">
        <div className="text-[12px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">
          Quick Operational Actions
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Register New Lead', to: '/leads' },
            { label: 'Schedule Test Drive', to: '/test-drives' },
            { label: 'Create Quotation', to: '/quotations' },
            { label: 'Book Vehicle', to: '/bookings' },
            { label: 'Register Vehicle Stock', to: '/stock' },
            { label: 'Evaluate Exchange Vehicle', to: '/exchange-evaluations' },
            { label: 'Schedule Delivery', to: '/deliveries' },
            { label: 'Record Customer Payment', to: '/payments' },
          ].map((a) => (
            <button
              key={a.label}
              type="button"
              onClick={() => navigate(a.to)}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md border border-border bg-surface/60 hover:bg-surface hover:border-primary/40 text-[12px] font-medium transition-colors"
            >
              <Car className="h-3.5 w-3.5 text-primary" />
              {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
