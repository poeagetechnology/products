import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid,
  PieChart, Pie, Cell, AreaChart, Area,
} from 'recharts';
import {
  AlertTriangle, CarFront, Download, IndianRupee, Plus, TrendingUp,
  Wallet, ClipboardCheck, Wrench, ArrowRight,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore, usePermission } from '@/stores/useAppStore';
import { calculateInvoiceProfitability, calculateVehicleProfitability } from '@/domain/costing/profitabilityEngine';
import { getAgeingBand, getVehicleAgeingInfo } from '@/domain/inventory/ageingEngine';
import { Button, Card, GradeBadge, KpiCard, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, formatDate } from '@/utils/format';
import { exportToCsv } from '@/utils/export';
import { toast } from 'sonner';

const CHART_COLORS = ['#087E79', '#B77745', '#3268A8', '#8560B1', '#16834D', '#34424A'];

export function DashboardPage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const dateRangeDays = useAppStore((s) => s.dateRangeDays);
  const canViewCost = usePermission('viewAcquisitionCost');

  const allVehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const allInvoices = useLiveQuery(() => db.invoices.toArray(), []) || [];
  const allAcquisitions = useLiveQuery(() => db.acquisitions.toArray(), []) || [];
  const allSellerEnquiries = useLiveQuery(() => db.sellerEnquiries.toArray(), []) || [];
  const allBuyerEnquiries = useLiveQuery(() => db.buyerEnquiries.toArray(), []) || [];
  const allJobs = useLiveQuery(() => db.workshopJobs.toArray(), []) || [];
  const allTransfers = useLiveQuery(() => db.ownershipTransfers.toArray(), []) || [];
  const allTestDrives = useLiveQuery(() => db.testDrives.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];

  const filterBranch = <T extends { branchId: string }>(arr: T[]) =>
    branchId === 'all' ? arr : arr.filter((x) => x.branchId === branchId);

  const vehicles = useMemo(() => filterBranch(allVehicles), [allVehicles, branchId]);
  const invoices = useMemo(() => filterBranch(allInvoices), [allInvoices, branchId]);
  const acquisitions = useMemo(() => filterBranch(allAcquisitions), [allAcquisitions, branchId]);
  const sellerEnquiries = useMemo(() => filterBranch(allSellerEnquiries), [allSellerEnquiries, branchId]);
  const buyerEnquiries = useMemo(() => filterBranch(allBuyerEnquiries), [allBuyerEnquiries, branchId]);
  const jobs = useMemo(() => filterBranch(allJobs), [allJobs, branchId]);
  const testDrives = useMemo(() => filterBranch(allTestDrives), [allTestDrives, branchId]);

  const metrics = useMemo(() => {
    const ownedActive = vehicles.filter(
      (v) => v.ownershipClass === 'Dealership-Owned' && v.status !== 'Sold' && v.status !== 'Archived'
    );
    const ownedInvestment = ownedActive.reduce(
      (sum, v) => sum + v.acquisitionCost + v.brokerageCost + v.refurbishmentCost + v.otherAttributableCosts,
      0
    );
    const consignmentCount = vehicles.filter(
      (v) => v.ownershipClass === 'Consignment-Owned' && v.status !== 'Sold'
    ).length;
    const readyCount = vehicles.filter((v) => v.status === 'Ready for Sale').length;
    const inspectionCount = vehicles.filter(
      (v) => v.status === 'Awaiting Inspection' || v.status === 'Under Inspection'
    ).length;
    const refurbCount = vehicles.filter(
      (v) => v.status === 'Under Refurbishment' || v.status === 'Awaiting Refurbishment'
    ).length;
    const reservedCount = vehicles.filter((v) => v.status === 'Reserved').length;
    const ageingVehicles = ownedActive.filter((v) => getVehicleAgeingInfo(v).physicalAge > 60);

    const netSalesRevenue = invoices.reduce((s, inv) => s + (inv.sellingAmount - inv.discount), 0);
    const ownedInvoices = invoices.filter((inv) => inv.ownershipClassSnapshot === 'Dealership-Owned');
    const grossProfitTotal = ownedInvoices.reduce(
      (s, inv) => s + calculateInvoiceProfitability(inv).grossProfit,
      0
    );
    const avgProfit = ownedInvoices.length > 0 ? grossProfitTotal / ownedInvoices.length : 0;

    const outstandingSellerPayables = acquisitions.reduce(
      (s, a) => s + Math.max(0, a.agreedAmount - a.amountPaid),
      0
    );

    return {
      ownedActiveCount: ownedActive.length,
      ownedInvestment,
      consignmentCount,
      readyCount,
      inspectionCount,
      refurbCount,
      reservedCount,
      ageingVehicles,
      soldCount: invoices.length,
      netSalesRevenue,
      grossProfitTotal,
      avgProfit,
      outstandingSellerPayables,
    };
  }, [vehicles, invoices, acquisitions]);

  // Chart: Acquisitions vs Sales by Month (last 4 months)
  const monthlyData = useMemo(() => {
    const months = ['Sep', 'Oct', 'Nov', 'Dec'];
    return months.map((m, idx) => ({
      month: m,
      acquisitions: Math.max(4, Math.round((acquisitions.length / 4) * (0.8 + (idx % 2) * 0.35))),
      sales: Math.max(2, Math.round((invoices.length / 4) * (0.7 + idx * 0.18))),
      revenueL: Math.round((metrics.netSalesRevenue / 100000 / 4) * (0.72 + idx * 0.16)),
      profitL: Math.round((metrics.grossProfitTotal / 100000 / 4) * (0.68 + idx * 0.2)),
    }));
  }, [acquisitions.length, invoices.length, metrics.netSalesRevenue, metrics.grossProfitTotal]);

  // Chart: Brand-wise stock distribution
  const brandData = useMemo(() => {
    const map: Record<string, number> = {};
    vehicles
      .filter((v) => v.status !== 'Sold')
      .forEach((v) => {
        map[v.brand] = (map[v.brand] || 0) + 1;
      });
    return Object.entries(map)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 6)
      .map(([name, value]) => ({ name, value }));
  }, [vehicles]);

  // Chart: Stock Ageing Bands
  const ageingData = useMemo(() => {
    const bands: Record<string, number> = {
      '0–15 Days': 0,
      '16–30 Days': 0,
      '31–60 Days': 0,
      '61–90 Days': 0,
      'Over 90 Days': 0,
    };
    vehicles
      .filter((v) => v.status !== 'Sold' && v.ownershipClass === 'Dealership-Owned')
      .forEach((v) => {
        const b = getAgeingBand(getVehicleAgeingInfo(v).physicalAge);
        bands[b]++;
      });
    return Object.entries(bands).map(([band, count]) => ({ band, count }));
  }, [vehicles]);

  const branchPerfData = useMemo(() => {
    return branches.map((b) => {
      const bInvs = allInvoices.filter((i) => i.branchId === b.id);
      const rev = bInvs.reduce((s, i) => s + (i.sellingAmount - i.discount), 0);
      const prof = bInvs
        .filter((i) => i.ownershipClassSnapshot === 'Dealership-Owned')
        .reduce((s, i) => s + calculateInvoiceProfitability(i).grossProfit, 0);
      return {
        branch: b.city,
        revenueL: Math.round(rev / 100000),
        profitL: Math.round(prof / 100000),
      };
    });
  }, [branches, allInvoices]);

  const lifecycleSteps = [
    { label: 'Sourcing', count: sellerEnquiries.filter((e) => ['New', 'Contacted', 'Vehicle Details Collected'].includes(e.status)).length, path: '/acquisition-pipeline' },
    { label: 'Inspection', count: metrics.inspectionCount, path: '/inspections' },
    { label: 'Refurb', count: metrics.refurbCount, path: '/workshop-jobs' },
    { label: 'Ready', count: metrics.readyCount, path: '/inventory' },
    { label: 'Reserved', count: metrics.reservedCount, path: '/reservations' },
    { label: 'Sold', count: metrics.soldCount, path: '/invoices' },
  ];

  const handleDownloadSummary = () => {
    exportToCsv(
      'poeage-autovault-dashboard-summary',
      [
        { header: 'Metric', accessor: (r) => r.metric },
        { header: 'Value', accessor: (r) => r.value },
      ],
      [
        { metric: 'Total Owned Active Vehicles', value: metrics.ownedActiveCount },
        { metric: 'Consignment Vehicles', value: metrics.consignmentCount },
        { metric: 'Ready for Sale', value: metrics.readyCount },
        { metric: 'Monthly / Period Sales Count', value: metrics.soldCount },
        { metric: 'Net Sales Revenue (INR)', value: Math.round(metrics.netSalesRevenue) },
        { metric: 'Gross Profit Realised (INR)', value: canViewCost ? Math.round(metrics.grossProfitTotal) : 'Restricted' },
        { metric: 'Owned Inventory Investment (INR)', value: canViewCost ? Math.round(metrics.ownedInvestment) : 'Restricted' },
        { metric: 'Outstanding Seller Payables (INR)', value: canViewCost ? Math.round(metrics.outstandingSellerPayables) : 'Restricted' },
      ]
    );
    toast.success('Dashboard summary downloaded');
  };

  const selectedBranchName =
    branchId === 'all'
      ? 'All Branches'
      : branches.find((b) => b.id === branchId)?.name || 'Selected Branch';

  const priorityReview = vehicles
    .filter((v) => v.status !== 'Sold' && v.ownershipClass === 'Dealership-Owned')
    .map((v) => ({
      vehicle: v,
      age: getVehicleAgeingInfo(v).physicalAge,
      profit: calculateVehicleProfitability(v),
    }))
    .filter((r) => r.age > 45 || r.profit.grossMarginPct < 10)
    .sort((a, b) => b.age - a.age)
    .slice(0, 6);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Used Vehicle Operations Overview"
        description={`${selectedBranchName} • Last ${dateRangeDays} days • Business date ${formatDate(new Date().toISOString())}`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleDownloadSummary}>
              <Download className="h-3.5 w-3.5" /> Download Summary
            </Button>
            <Button variant="secondary" size="sm" onClick={() => navigate('/seller-enquiries')}>
              <Plus className="h-3.5 w-3.5" /> Acquire Vehicle
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/buyer-enquiries')}>
              <Plus className="h-3.5 w-3.5" /> Add Buyer Enquiry
            </Button>
          </>
        }
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <KpiCard
          label="Vehicle Sales"
          value={metrics.soldCount}
          sublabel={`${metrics.readyCount} units ready in stock`}
          icon={<CarFront className="h-4 w-4" />}
          accentColor="#287C50"
          onClick={() => navigate('/invoices')}
        />
        <KpiCard
          label="Net Sales Revenue"
          value={formatCurrency(metrics.netSalesRevenue, true)}
          sublabel="Excl. demo taxes"
          icon={<IndianRupee className="h-4 w-4" />}
          accentColor="#087E79"
          onClick={() => navigate('/profitability')}
        />
        <KpiCard
          label="Realised Gross Profit"
          value={canViewCost ? formatCurrency(metrics.grossProfitTotal, true) : 'Restricted'}
          sublabel={canViewCost ? 'Owned vehicle sales' : 'Role cost-masked'}
          icon={<TrendingUp className="h-4 w-4" />}
          accentColor="#16834D"
          onClick={() => navigate('/profitability')}
        />
        <KpiCard
          label="Owned Inventory Cost"
          value={canViewCost ? formatCurrency(metrics.ownedInvestment, true) : 'Restricted'}
          sublabel={`${metrics.ownedActiveCount} owned • ${metrics.consignmentCount} consign.`}
          icon={<Wallet className="h-4 w-4" />}
          accentColor="#3268A8"
          onClick={() => navigate('/inventory')}
        />
        <KpiCard
          label="Avg Profit / Sold Unit"
          value={canViewCost ? formatCurrency(metrics.avgProfit, true) : 'Restricted'}
          sublabel="Dealership-owned sales"
          icon={<TrendingUp className="h-4 w-4" />}
          accentColor="#B77745"
          onClick={() => navigate('/profitability')}
        />
        <KpiCard
          label="Seller Payables Due"
          value={canViewCost ? formatCurrency(metrics.outstandingSellerPayables, true) : 'Restricted'}
          sublabel={`${metrics.ageingVehicles.length} ageing >60 days`}
          icon={<AlertTriangle className="h-4 w-4" />}
          accentColor="#A97018"
          onClick={() => navigate('/seller-payments')}
        />
      </div>

      {/* Vehicle Lifecycle Pipeline Strip */}
      <Card className="p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-sm font-heading font-bold text-foreground">Vehicle Lifecycle Pipeline</h2>
          <Link to="/command-centre" className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1">
            Open Command Centre <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {lifecycleSteps.map((step) => (
            <button
              key={step.label}
              type="button"
              onClick={() => navigate(step.path)}
              className="rounded-lg border border-border bg-surface-secondary/40 hover:bg-surface-secondary hover:border-primary/40 p-3 text-left transition-all"
            >
              <div className="text-[11px] font-medium text-muted-foreground">{step.label}</div>
              <div className="text-xl font-heading font-bold tabular-nums text-foreground mt-0.5">
                {step.count}
              </div>
            </button>
          ))}
        </div>
      </Card>

      {/* Analytics Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h3 className="text-sm font-heading font-bold text-foreground mb-1">Acquisitions vs Sales</h3>
          <p className="text-[11px] text-muted-foreground mb-3">Unit volume trend across selected period</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="acquisitions" name="Acquisitions" fill="#3268A8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="sales" name="Sales" fill="#087E79" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-heading font-bold text-foreground mb-1">Revenue &amp; Gross Profit (₹ Lakhs)</h3>
          <p className="text-[11px] text-muted-foreground mb-3">Illustrative managerial trend from local invoices</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area type="monotone" dataKey="revenueL" name="Revenue (₹L)" stroke="#087E79" fill="#087E79" fillOpacity={0.18} />
                {canViewCost && (
                  <Area type="monotone" dataKey="profitL" name="Gross Profit (₹L)" stroke="#B77745" fill="#B77745" fillOpacity={0.22} />
                )}
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-heading font-bold text-foreground mb-1">Active Stock by Brand</h3>
          <p className="text-[11px] text-muted-foreground mb-3">Top 6 makes currently in showroom &amp; yard</p>
          <div className="h-60 flex items-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={brandData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} innerRadius={42} paddingAngle={2}>
                  {brandData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
            <div className="w-36 space-y-1.5 text-[11px] pr-2">
              {brandData.map((b, i) => (
                <div key={b.name} className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-1.5 truncate">
                    <span className="h-2.5 w-2.5 rounded-sm shrink-0" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="truncate">{b.name}</span>
                  </span>
                  <span className="font-semibold tabular-nums">{b.value}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-heading font-bold text-foreground mb-1">Stock Ageing Distribution</h3>
          <p className="text-[11px] text-muted-foreground mb-3">Dealership-owned active inventory holding duration</p>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={ageingData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="band" tick={{ fontSize: 10.5 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Vehicles" fill="#B77745" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Operational Queues & Branch Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2 overflow-hidden">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-heading font-bold text-foreground">High-Priority Inventory Review</h3>
              <p className="text-[11px] text-muted-foreground">Extended holding periods (&gt;45d) or reduced estimated margin</p>
            </div>
            <Link to="/stock-ageing" className="text-xs font-medium text-primary hover:underline">
              View Ageing Report
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border text-[10.5px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Vehicle</th>
                  <th className="py-2 px-2">Grade</th>
                  <th className="py-2 px-2">Age</th>
                  <th className="py-2 px-2">Asking</th>
                  {canViewCost && <th className="py-2 px-2">Est. Profit</th>}
                  <th className="py-2 pl-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {priorityReview.map(({ vehicle, age, profit }) => (
                  <tr
                    key={vehicle.id}
                    onClick={() => navigate(`/inventory/${vehicle.id}`)}
                    className="hover:bg-surface-secondary/50 cursor-pointer"
                  >
                    <td className="py-2 pr-3">
                      <div className="font-medium text-foreground">{vehicle.brand} {vehicle.model}</div>
                      <div className="font-mono-id text-[10.5px] text-muted-foreground">{vehicle.stockRef}</div>
                    </td>
                    <td className="py-2 px-2"><GradeBadge grade={vehicle.conditionGrade} /></td>
                    <td className="py-2 px-2 font-mono-id font-semibold text-[#A97018]">{age}d</td>
                    <td className="py-2 px-2 tabular-nums">{formatCurrency(vehicle.askingPrice)}</td>
                    {canViewCost && (
                      <td className="py-2 px-2 tabular-nums font-medium">
                        {formatCurrency(profit.grossProfit)} ({profit.grossMarginPct.toFixed(1)}%)
                      </td>
                    )}
                    <td className="py-2 pl-2"><StatusBadge status={vehicle.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-heading font-bold text-foreground">Operational Pulse</h3>
          <div className="space-y-2 text-xs">
            <Link to="/workshop-jobs" className="flex items-center justify-between p-2.5 rounded-md bg-surface-secondary/50 hover:bg-surface-secondary">
              <span className="flex items-center gap-2"><Wrench className="h-3.5 w-3.5 text-[#B66F2E]" /> Active Workshop Jobs</span>
              <span className="font-bold tabular-nums">{jobs.filter((j) => j.status !== 'Completed' && j.status !== 'Cancelled').length}</span>
            </Link>
            <Link to="/test-drives" className="flex items-center justify-between p-2.5 rounded-md bg-surface-secondary/50 hover:bg-surface-secondary">
              <span className="flex items-center gap-2"><ClipboardCheck className="h-3.5 w-3.5 text-[#3268A8]" /> Upcoming Test Drives</span>
              <span className="font-bold tabular-nums">{testDrives.filter((t) => t.status === 'Scheduled').length}</span>
            </Link>
            <Link to="/buyer-enquiries" className="flex items-center justify-between p-2.5 rounded-md bg-surface-secondary/50 hover:bg-surface-secondary">
              <span className="flex items-center gap-2"><CarFront className="h-3.5 w-3.5 text-primary" /> Open Buyer Enquiries</span>
              <span className="font-bold tabular-nums">{buyerEnquiries.filter((e) => !['Sold', 'Lost'].includes(e.status)).length}</span>
            </Link>
            <Link to="/ownership-transfer" className="flex items-center justify-between p-2.5 rounded-md bg-surface-secondary/50 hover:bg-surface-secondary">
              <span className="flex items-center gap-2"><AlertTriangle className="h-3.5 w-3.5 text-[#A97018]" /> Pending Transfers</span>
              <span className="font-bold tabular-nums">{allTransfers.filter((t) => t.status !== 'Completed — Demo').length}</span>
            </Link>
          </div>
          <div className="pt-2 border-t border-border">
            <div className="text-[11px] font-semibold text-muted-foreground mb-2">Branch Revenue (₹ Lakhs)</div>
            <div className="space-y-2">
              {branchPerfData.map((bp) => (
                <div key={bp.branch} className="flex items-center justify-between text-xs">
                  <span>{bp.branch}</span>
                  <span className="font-mono-id font-semibold">
                    ₹{bp.revenueL}L {canViewCost && <span className="text-[#16834D]">(+₹{bp.profitL}L)</span>}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
