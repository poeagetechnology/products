import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { ArrowLeft, Cpu, Plus, CheckCircle2, Play } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { computeMRP } from '@/domain/mrp/mrpEngine';
import { calculateProductionOrderCosting } from '@/domain/finance/financeEngine';
import { computeWorkCentreCapacity, detectScheduleConflict } from '@/domain/production/productionEngine';
import type {
  FinishedGoodsReceipt,
  Machine,
  MRPRecommendation,
  ProductionOrder,
  ProductionPlan,
  ShopFloorJobCard,
  WorkCentre,
} from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader, KpiCard } from '@/components/common/PageHeader';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Modal } from '@/components/ui/dialog';
import { Input, Label, Select } from '@/components/ui/input';
import { addDaysISO, formatDate, formatINR, formatPercent, formatQty, nowISO, todayISO } from '@/utils/format';
import { createId } from '@/utils/ids';

/* ===================== PRODUCTION PLANNING ===================== */
export function ProductionPlanningPage() {
  const navigate = useNavigate();
  const plans = useLiveQuery(() => db.productionPlans.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const boms = useLiveQuery(() => db.boms.toArray(), []) ?? [];
  const routings = useLiveQuery(() => db.routings.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p]));

  const convertToOrder = async (plan: ProductionPlan) => {
    if (plan.status === 'Converted') return;
    const prod = prodMap.get(plan.productId);
    const bom = boms.find((b) => b.productId === plan.productId && (b.approvalStatus === 'Approved' || b.approvalStatus === 'Effective'));
    const rt = routings.find((r) => r.productId === plan.productId && (r.approvalStatus === 'Approved' || r.approvalStatus === 'Effective'));
    if (!prod || !bom || !rt) {
      toast.error('Product must have an approved BOM and routing revision before creating a production order.');
      return;
    }
    const orderNumber = await nextRef('POEAGE-PRO');
    const batchNumber = await nextRef('POEAGE-BAT');
    const ts = nowISO();
    const poId = createId();
    await db.transaction('rw', db.productionOrders, db.productionPlans, async () => {
      await db.productionOrders.add({
        id: poId,
        orderNumber,
        productId: prod.id,
        productRevision: prod.revision,
        bomId: bom.id,
        bomRevisionSnapshot: bom.revision,
        bomLinesSnapshot: bom.lines.map((l) => ({ ...l })),
        routingId: rt.id,
        routingRevisionSnapshot: rt.revision,
        routingOpsSnapshot: rt.operations.map((o) => ({ ...o })),
        salesOrderId: plan.salesOrderId,
        demandSourceRef: plan.demandSourceRef,
        plannedQty: plan.netRequirementQty,
        releasedQty: 0,
        completedQty: 0,
        acceptedQty: 0,
        reworkQty: 0,
        rejectedQty: 0,
        holdQty: 0,
        fgrReceivedQty: 0,
        plantId: plan.plantId,
        supervisorName: 'Manikandan R',
        plannedStartDate: plan.proposedStartDate,
        targetCompletionDate: plan.requiredDate,
        priority: 'Normal',
        batchNumber,
        status: 'Planned',
        plannedCostPaise: plan.netRequirementQty * prod.standardCostPaise,
        actualMaterialCostPaise: 0,
        actualLabourCostPaise: 0,
        actualMachineCostPaise: 0,
        actualSubcontractCostPaise: 0,
        actualOverheadCostPaise: 0,
        actualReworkCostPaise: 0,
        actualScrapCostPaise: 0,
        createdAt: ts,
        updatedAt: ts,
      });
      await db.productionPlans.update(plan.id, { status: 'Converted', updatedAt: ts });
    });
    await logActivity('Production Planning', 'create', orderNumber, `Converted plan ${plan.planNumber} into production order ${orderNumber}.`);
    toast.success(`Production Order ${orderNumber} created with locked BOM snapshot.`);
    navigate(`/production-orders/${poId}`);
  };

  const columns: ColumnDef<ProductionPlan, unknown>[] = [
    { accessorKey: 'planNumber', header: 'Plan #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { accessorKey: 'demandSourceRef', header: 'Source Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'requiredQty', header: 'Req. Qty', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'netRequirementQty', header: 'Net Req.', cell: ({ getValue }) => <span className="font-tabular font-semibold">{String(getValue())}</span> },
    { accessorKey: 'requiredDate', header: 'Required By', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Converted' ? (
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); convertToOrder(row.original); }}>
            Convert to Order
          </Button>
        ) : (
          <span className="text-[11px] text-muted-foreground">Converted</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Planning"
        subtitle="Review confirmed sales demand, internal requirements, and convert approved plans into production orders."
      />
      <DataTable
        data={plans as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-production-plans"
        exportTitle="Production Plans"
        statusFilterKey="status"
        statusOptions={['Draft', 'Approved', 'Converted', 'Cancelled']}
      />
    </div>
  );
}

/* ===================== MASTER PRODUCTION SCHEDULE ===================== */
export function MasterSchedulePage() {
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const balances = useLiveQuery(() => db.inventoryBalances.where('itemType').equals('product').toArray(), []) ?? [];
  const salesOrders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? [];
  const prodOrders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];

  const rows = products.map((p) => {
    const opening = balances.filter((b) => b.itemId === p.id).reduce((s, b) => s + Math.max(0, b.onHandQty - b.reservedQty - b.qualityHoldQty), 0);
    const demand = salesOrders
      .filter((so) => !['Completed', 'Cancelled', 'Dispatched'].includes(so.status))
      .flatMap((so) => so.items)
      .filter((i) => i.productId === p.id)
      .reduce((s, i) => s + Math.max(0, i.quantity - i.dispatchedQty), 0);
    const scheduled = prodOrders
      .filter((po) => po.productId === p.id && !['Completed', 'Closed', 'Cancelled'].includes(po.status))
      .reduce((s, po) => s + Math.max(0, po.plannedQty - po.completedQty), 0);
    const projected = opening + scheduled - demand;
    return {
      id: p.id,
      productCode: p.productCode,
      name: p.name,
      opening,
      demand,
      scheduled,
      projected,
      netReq: projected < 0 ? Math.abs(projected) : 0,
      status: projected < 0 ? 'Warning' : 'Completed',
    };
  });

  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'productCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Product' },
    { accessorKey: 'opening', header: 'Avail. Opening', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'demand', header: 'Confirmed Demand', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'scheduled', header: 'Scheduled Prod.', cell: ({ getValue }) => <span className="font-tabular text-blue-600 dark:text-blue-400">{String(getValue())}</span> },
    { accessorKey: 'projected', header: 'Projected Bal.', cell: ({ getValue }) => <span className="font-tabular font-semibold">{String(getValue())}</span> },
    { accessorKey: 'netReq', header: 'Net Shortfall', cell: ({ getValue }) => <span className="font-tabular font-semibold text-red-600 dark:text-red-400">{String(getValue())}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Master Production Schedule (MPS)"
        subtitle="Projected inventory balance clearly separated from physical available stock."
      />
      <DataTable
        data={rows as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-mps"
        exportTitle="Master Production Schedule"
      />
    </div>
  );
}

/* ===================== MRP ENGINE ===================== */
export function MRPPage() {
  const [horizonDays, setHorizonDays] = useState(60);
  const [running, setRunning] = useState(false);

  const runs = useLiveQuery(() => db.mrpRuns.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const recs = useLiveQuery(() => db.mrpRecommendations.toArray(), []) ?? [];
  const plants = useLiveQuery(() => db.plants.toArray(), []) ?? [];

  const handleRunMRP = async () => {
    setRunning(true);
    try {
      const [salesOrders, productionOrders, boms, products, materials, inventoryBalances, purchaseOrders, existingPurchaseRequests, existingRecommendations] =
        await Promise.all([
          db.salesOrders.toArray(),
          db.productionOrders.toArray(),
          db.boms.toArray(),
          db.products.toArray(),
          db.materials.toArray(),
          db.inventoryBalances.toArray(),
          db.purchaseOrders.toArray(),
          db.purchaseRequests.toArray(),
          db.mrpRecommendations.toArray(),
        ]);

      const runId = createId();
      const runNumber = await nextRef('POEAGE-MRP');
      const start = todayISO();
      const end = addDaysISO(start, horizonDays);

      const output = computeMRP({
        runId,
        plantId: 'all',
        horizonStart: start,
        horizonEnd: end,
        salesOrders,
        productionOrders,
        boms,
        products,
        materials,
        inventoryBalances,
        purchaseOrders,
        existingPurchaseRequests,
        existingRecommendations,
      });

      const ts = nowISO();
      await db.transaction('rw', db.mrpRuns, db.mrpRecommendations, async () => {
        await db.mrpRuns.add({
          id: runId,
          runNumber,
          plantId: 'all',
          horizonStart: start,
          horizonEnd: end,
          runBy: 'Production Planner',
          totalShortages: output.totalShortages,
          totalPurchaseRecommendations: output.totalPurchaseRecommendations,
          totalProductionRecommendations: output.totalProductionRecommendations,
          exceptionsCount: output.exceptionsCount,
          createdAt: ts,
          updatedAt: ts,
        });
        if (output.recommendations.length > 0) {
          await db.mrpRecommendations.bulkAdd(output.recommendations);
        }
      });
      await logActivity('MRP', 'post', runNumber, `Executed MRP run (${output.totalPurchaseRecommendations} purchase, ${output.totalProductionRecommendations} production recommendations).`);
      toast.success(`MRP Run ${runNumber} completed: ${output.totalPurchaseRecommendations} material shortages found.`);
    } catch (err) {
      toast.error(`MRP error: ${err instanceof Error ? err.message : 'Unknown error'}`);
    } finally {
      setRunning(false);
    }
  };

  const handleCreatePR = async (rec: MRPRecommendation) => {
    if (rec.status !== 'Pending') return;
    const prNumber = await nextRef('POEAGE-PR');
    const mat = await db.materials.get(rec.itemId);
    const ts = nowISO();
    await db.transaction('rw', db.purchaseRequests, db.mrpRecommendations, async () => {
      await db.purchaseRequests.add({
        id: createId(),
        prNumber,
        materialId: rec.itemId,
        materialName: rec.itemName,
        quantity: rec.suggestedQty,
        uom: rec.uom,
        requiredDate: rec.requiredByDate,
        sourceDemand: `MRP (${rec.sourceOrderRef})`,
        plantId: plants[0]?.id ?? 'default',
        preferredSupplierId: mat?.preferredSupplierId,
        estimatedUnitCostPaise: mat?.unitCostPaise ?? 0,
        priority: 'High',
        requestedBy: 'MRP Engine (Reviewed)',
        status: 'Approved',
        dedupKey: rec.dedupKey,
        createdAt: ts,
        updatedAt: ts,
      });
      await db.mrpRecommendations.update(rec.id, { status: 'PR Created', updatedAt: ts });
    });
    await logActivity('MRP', 'create', prNumber, `Converted MRP suggestion into Purchase Request ${prNumber}.`);
    toast.success(`Purchase Request ${prNumber} created.`);
  };

  const columns: ColumnDef<MRPRecommendation, unknown>[] = [
    { accessorKey: 'type', header: 'Type', cell: ({ getValue }) => <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-secondary">{String(getValue())}</span> },
    { accessorKey: 'itemCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'itemName', header: 'Item' },
    { accessorKey: 'grossRequirement', header: 'Gross Req', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'availableStock', header: 'Available', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'scheduledReceipts', header: 'Open PO', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'netRequirement', header: 'Net Short', cell: ({ getValue }) => <span className="font-tabular font-semibold text-red-600 dark:text-red-400">{String(getValue())}</span> },
    { accessorKey: 'suggestedQty', header: 'Suggested', cell: ({ getValue }) => <span className="font-tabular font-bold">{String(getValue())}</span> },
    { accessorKey: 'requiredByDate', header: 'Req. Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.type === 'purchase' && row.original.status === 'Pending' ? (
          <Button size="sm" variant="outline" onClick={() => handleCreatePR(row.original)}>
            Create PR
          </Button>
        ) : (
          <span className="text-[11px] text-muted-foreground">—</span>
        ),
    },
  ];

  const pendingShortages = recs.filter((r) => r.type === 'purchase' && r.status === 'Pending').length;
  const latestRun = runs[0];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Material Requirements Planning (MRP)"
        subtitle="Explodes multi-level approved BOMs against confirmed sales demand, subtracts eligible inventory & open POs, and prevents duplicate purchase suggestions."
        actions={
          <div className="flex items-center gap-2">
            <Select value={String(horizonDays)} onChange={(e) => setHorizonDays(Number(e.target.value))} className="w-32">
              <option value="30">30-Day Horizon</option>
              <option value="60">60-Day Horizon</option>
              <option value="90">90-Day Horizon</option>
            </Select>
            <Button variant="accent" onClick={handleRunMRP} disabled={running}>
              <Play className="h-3.5 w-3.5" /> {running ? 'Running...' : 'Run MRP Engine'}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Total MRP Runs" value={runs.length} icon={<Cpu className="h-4 w-4" />} tone="blue" />
        <KpiCard label="Pending Shortages" value={pendingShortages} icon={<Cpu className="h-4 w-4" />} tone={pendingShortages > 0 ? 'red' : 'green'} />
        <KpiCard label="Last Run" value={latestRun ? latestRun.runNumber : 'None'} subtext={latestRun ? formatDate(latestRun.createdAt) : 'Click Run MRP'} icon={<CheckCircle2 className="h-4 w-4" />} tone="slate" />
        <KpiCard label="PRs Generated" value={recs.filter((r) => r.status === 'PR Created').length} icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
      </div>

      <DataTable
        data={recs as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-mrp-recommendations"
        exportTitle="MRP Recommendations"
        statusFilterKey="status"
        statusOptions={['Pending', 'PR Created', 'Production Created', 'Ignored']}
      />
    </div>
  );
}

/* ===================== CAPACITY PLANNING ===================== */
export function CapacityPlanningPage() {
  const [periodDays, setPeriodDays] = useState(7);
  const workCentres = useLiveQuery(() => db.workCentres.toArray(), []) ?? [];
  const jobCards = useLiveQuery(() => db.jobCards.toArray(), []) ?? [];
  const breakdowns = useLiveQuery(() => db.breakdowns.toArray(), []) ?? [];

  const summary = useMemo(
    () => computeWorkCentreCapacity(workCentres, jobCards, breakdowns, periodDays),
    [workCentres, jobCards, breakdowns, periodDays]
  );

  const columns: ColumnDef<(typeof summary)[number], unknown>[] = [
    { accessorKey: 'workCentreCode', header: 'WC Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'workCentreName', header: 'Work Centre' },
    { accessorKey: 'availableHours', header: 'Planned Cap. (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'maintenanceDeductionHours', header: 'Maint. Ded. (h)', cell: ({ getValue }) => <span className="font-tabular text-amber-700 dark:text-amber-400">{String(getValue())}</span> },
    { accessorKey: 'effectiveAvailableHours', header: 'Effective (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'allocatedHours', header: 'Allocated (h)', cell: ({ getValue }) => <span className="font-tabular font-medium">{String(getValue())}</span> },
    { accessorKey: 'remainingHours', header: 'Remaining (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'utilizationPercent', header: 'Utilization', cell: ({ getValue }) => <span className="font-tabular font-semibold">{formatPercent(getValue() as number)}</span> },
    { id: 'overload', header: 'State', accessorFn: (r) => (r.isOverloaded ? 'Critical' : r.utilizationPercent > 85 ? 'Review Due' : 'Available'), cell: ({ row }) => <StatusBadge status={row.original.isOverloaded ? 'Overloaded' : row.original.utilizationPercent > 85 ? 'Watch' : 'Available'} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Capacity Planning"
        subtitle="Planned work centre workload divided by effective scheduled capacity (accounting for recorded breakdown deductions)."
        actions={
          <Select value={String(periodDays)} onChange={(e) => setPeriodDays(Number(e.target.value))} className="w-36">
            <option value="1">Daily (1 Day)</option>
            <option value="7">Weekly (7 Days)</option>
            <option value="30">Monthly (30 Days)</option>
          </Select>
        }
      />
      <Card>
        <CardHeader><CardTitle>Work Centre Load Comparison</CardTitle></CardHeader>
        <CardContent className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={summary} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis dataKey="workCentreCode" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 6 }} />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="effectiveAvailableHours" name="Effective Available (h)" fill="#708497" radius={[3, 3, 0, 0]} />
              <Bar dataKey="allocatedHours" name="Allocated Load (h)" fill="#E47B28" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
      <DataTable
        data={summary as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-capacity-planning"
        exportTitle="Capacity Planning"
      />
    </div>
  );
}

/* ===================== PRODUCTION ORDERS ===================== */
export function ProductionOrdersPage() {
  const navigate = useNavigate();
  const orders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const boms = useLiveQuery(() => db.boms.toArray(), []) ?? [];
  const routings = useLiveQuery(() => db.routings.toArray(), []) ?? [];
  const plants = useLiveQuery(() => db.plants.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p]));

  const [open, setOpen] = useState(false);
  const [productId, setProductId] = useState('');
  const [qty, setQty] = useState(20);
  const [priority, setPriority] = useState<ProductionOrder['priority']>('Normal');

  const handleCreate = async () => {
    const prod = products.find((p) => p.id === productId) ?? products[0];
    const bom = boms.find((b) => b.productId === prod?.id && (b.approvalStatus === 'Approved' || b.approvalStatus === 'Effective'));
    const rt = routings.find((r) => r.productId === prod?.id && (r.approvalStatus === 'Approved' || r.approvalStatus === 'Effective'));
    if (!prod || !bom || !rt || qty <= 0) {
      toast.error('Product needs an approved BOM & routing and positive quantity.');
      return;
    }
    const orderNumber = await nextRef('POEAGE-PRO');
    const batchNumber = await nextRef('POEAGE-BAT');
    const ts = nowISO();
    const id = createId();
    await db.productionOrders.add({
      id,
      orderNumber,
      productId: prod.id,
      productRevision: prod.revision,
      bomId: bom.id,
      bomRevisionSnapshot: bom.revision,
      bomLinesSnapshot: bom.lines.map((l) => ({ ...l })),
      routingId: rt.id,
      routingRevisionSnapshot: rt.revision,
      routingOpsSnapshot: rt.operations.map((o) => ({ ...o })),
      plannedQty: qty,
      releasedQty: 0,
      completedQty: 0,
      acceptedQty: 0,
      reworkQty: 0,
      rejectedQty: 0,
      holdQty: 0,
      fgrReceivedQty: 0,
      plantId: plants[0]?.id ?? 'default',
      supervisorName: 'Manikandan R',
      plannedStartDate: todayISO(),
      targetCompletionDate: addDaysISO(todayISO(), prod.leadTimeDays),
      priority,
      batchNumber,
      status: 'Planned',
      plannedCostPaise: qty * prod.standardCostPaise,
      actualMaterialCostPaise: 0,
      actualLabourCostPaise: 0,
      actualMachineCostPaise: 0,
      actualSubcontractCostPaise: 0,
      actualOverheadCostPaise: 0,
      actualReworkCostPaise: 0,
      actualScrapCostPaise: 0,
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Production Orders', 'create', orderNumber, `Created production order with locked BOM ${bom.revision} snapshot.`);
    toast.success(`Production Order ${orderNumber} created.`);
    setOpen(false);
    navigate(`/production-orders/${id}`);
  };

  const columns: ColumnDef<ProductionOrder, unknown>[] = [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { accessorKey: 'bomRevisionSnapshot', header: 'BOM Snap.', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'plannedQty', header: 'Planned', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400 font-medium">{String(getValue())}</span> },
    { accessorKey: 'targetCompletionDate', header: 'Target Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <PriorityBadge priority={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Orders"
        subtitle="Click any order to inspect its locked BOM snapshot, operations, shop floor job cards, and costing."
        actions={<Button variant="accent" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Production Order</Button>}
      />
      <DataTable
        data={orders as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-production-orders"
        exportTitle="Production Orders"
        statusFilterKey="status"
        statusOptions={['Draft', 'Planned', 'Released', 'Material Pending', 'Scheduled', 'In Progress', 'Quality Hold', 'Partially Completed', 'Completed', 'Closed', 'Cancelled']}
        onRowClick={(r) => navigate(`/production-orders/${String(r.id)}`)}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Production Order">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2"><Label>Product</Label><Select className="mt-1" value={productId} onChange={(e) => setProductId(e.target.value)}>{products.map((p) => <option key={p.id} value={p.id}>{p.productCode} — {p.name}</option>)}</Select></div>
          <div><Label>Planned Quantity</Label><Input className="mt-1" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} /></div>
          <div><Label>Priority</Label><Select className="mt-1" value={priority} onChange={(e) => setPriority(e.target.value as ProductionOrder['priority'])}><option>Low</option><option>Normal</option><option>High</option><option>Urgent</option></Select></div>
        </div>
        <div className="mt-4 flex justify-end gap-2"><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create Order</Button></div>
      </Modal>
    </div>
  );
}

/* ===================== PRODUCTION ORDER DETAIL ===================== */
export function ProductionOrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const order = useLiveQuery(() => (id ? db.productionOrders.get(id) : undefined), [id]);
  const product = useLiveQuery(() => (order ? db.products.get(order.productId) : undefined), [order?.productId]);
  const jobCards = useLiveQuery(() => (id ? db.jobCards.where('productionOrderId').equals(id).toArray() : []), [id]) ?? [];

  if (!order) {
    return (
      <div className="space-y-4">
        <Button variant="outline" size="sm" onClick={() => navigate('/production-orders')}><ArrowLeft className="h-3.5 w-3.5" /> Back</Button>
        <p className="text-sm text-muted-foreground">Production order not found.</p>
      </div>
    );
  }

  const costing = calculateProductionOrderCosting(order);
  const progressPct = order.plannedQty > 0 ? Math.min(100, Math.round((order.acceptedQty / order.plannedQty) * 100)) : 0;

  return (
    <div className="space-y-4">
      <Button variant="outline" size="sm" onClick={() => navigate('/production-orders')}><ArrowLeft className="h-3.5 w-3.5" /> All Production Orders</Button>
      <PageHeader
        title={`${order.orderNumber} — ${product?.name ?? 'Product'}`}
        subtitle={`Batch ${order.batchNumber ?? '—'} • Locked BOM ${order.bomRevisionSnapshot} • Routing ${order.routingRevisionSnapshot} • Supervisor ${order.supervisorName}`}
        badge={order.productRevision}
        actions={<StatusBadge status={order.status} />}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard label="Planned Qty" value={formatQty(order.plannedQty)} icon={<CheckCircle2 className="h-4 w-4" />} tone="blue" />
        <KpiCard label="Accepted Qty" value={formatQty(order.acceptedQty)} subtext={`${progressPct}% achieved`} icon={<CheckCircle2 className="h-4 w-4" />} tone="green" />
        <KpiCard label="Actual Cost" value={formatINR(costing.totalActualPaise, true)} subtext={`Planned: ${formatINR(order.plannedCostPaise, true)}`} icon={<CheckCircle2 className="h-4 w-4" />} tone="orange" />
        <KpiCard label="Unit Cost" value={order.acceptedQty > 0 ? formatINR(costing.unitCostPaise) : '—'} subtext="Accepted output basis" icon={<CheckCircle2 className="h-4 w-4" />} tone="slate" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Locked BOM Snapshot ({order.bomRevisionSnapshot})</CardTitle>
            <CardDescription>Preserved immutably even if the product BOM master is edited</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {order.bomLinesSnapshot.map((l) => (
              <div key={l.id} className="flex items-center justify-between rounded border border-border px-2.5 py-1.5">
                <div><div className="font-medium">{l.componentName}</div><div className="text-[10px] font-mono text-muted-foreground">{l.componentCode}</div></div>
                <div className="font-tabular font-semibold">{Math.round(l.quantity * order.plannedQty * 100) / 100} {l.uom}</div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Shop Floor Job Cards ({jobCards.length})</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-xs">
            {jobCards.length === 0 ? <p className="text-muted-foreground">No job cards released yet.</p> : jobCards.map((jc) => (
              <div key={jc.id} className="flex items-center justify-between rounded border border-border px-2.5 py-1.5">
                <div><div className="font-mono font-medium">{jc.jobCardNumber} • Op {jc.operationSeq}</div><div className="text-[11px] text-muted-foreground">{jc.operationName}</div></div>
                <StatusBadge status={jc.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ===================== JOB CARDS ===================== */
export function JobCardsPage() {
  const jobCards = useLiveQuery(() => db.jobCards.toArray(), []) ?? [];
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const workCentres = useLiveQuery(() => db.workCentres.toArray(), []) ?? [];
  const wcMap = new Map(workCentres.map((w) => [w.id, w.name]));
  const mMap = new Map(machines.map((m) => [m.id, m.name]));

  const columns: ColumnDef<ShopFloorJobCard, unknown>[] = [
    { accessorKey: 'jobCardNumber', header: 'Job Card #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'operationName', header: 'Operation' },
    { id: 'wc', header: 'Work Centre', accessorFn: (r) => wcMap.get(r.workCentreId) ?? '—' },
    { id: 'machine', header: 'Machine', accessorFn: (r) => (r.machineId ? mMap.get(r.machineId) ?? '—' : '—') },
    { accessorKey: 'plannedQty', header: 'Planned', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400">{String(getValue())}</span> },
    { accessorKey: 'plannedHours', header: 'Plan (h)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Shop Floor Job Cards" subtitle="Track operation-level execution assignments, quantities, and recorded work hours." />
      <DataTable
        data={jobCards as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-job-cards"
        exportTitle="Shop Floor Job Cards"
        statusFilterKey="status"
        statusOptions={['Pending', 'Ready', 'Assigned', 'Scheduled', 'In Progress', 'Paused', 'Awaiting Material', 'Quality Hold', 'Completed', 'Cancelled']}
      />
    </div>
  );
}

/* ===================== PRODUCTION SCHEDULE ===================== */
export function ProductionSchedulePage() {
  const jobCards = useLiveQuery(() => db.jobCards.toArray(), []) ?? [];
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const conflicts = useMemo(() => {
    const found: { a: string; b: string; machine: string }[] = [];
    for (let i = 0; i < Math.min(jobCards.length, 40); i++) {
      const c = detectScheduleConflict({ ...jobCards[i], excludeId: jobCards[i].id }, jobCards);
      if (c && jobCards[i].id < c.id) {
        const mName = machines.find((m) => m.id === jobCards[i].machineId)?.name ?? 'Machine';
        found.push({ a: jobCards[i].jobCardNumber, b: c.jobCardNumber, machine: mName });
      }
    }
    return found;
  }, [jobCards, machines]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Schedule"
        subtitle="Work centre & machine timeline with automated overlap conflict checks. List fallback ensures full mobile readability."
      />
      {conflicts.length > 0 && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-200">
          <strong>{conflicts.length} scheduling overlap(s) detected:</strong>{' '}
          {conflicts.slice(0, 3).map((c) => `${c.a} ↔ ${c.b} on ${c.machine}`).join(' • ')}
        </div>
      )}
      <div className="space-y-2">
        {jobCards.slice(0, 20).map((jc) => {
          const machine = machines.find((m) => m.id === jc.machineId);
          return (
            <div key={jc.id} className="flex flex-col sm:flex-row sm:items-center gap-2 rounded-lg border border-border bg-card p-3">
              <div className="sm:w-48 shrink-0">
                <div className="font-mono text-xs font-semibold">{jc.jobCardNumber}</div>
                <div className="text-[11px] text-muted-foreground truncate">{machine?.name ?? 'Unassigned'}</div>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-[11px] mb-1">
                  <span className="font-medium truncate">{jc.operationName}</span>
                  <span className="font-tabular text-muted-foreground">{jc.plannedHours}h</span>
                </div>
                <div className="h-3 w-full rounded bg-secondary overflow-hidden">
                  <div
                    className={`h-full rounded ${jc.status === 'Completed' ? 'bg-emerald-600' : jc.status === 'Quality Hold' ? 'bg-violet-600' : jc.status === 'In Progress' ? 'bg-accent' : 'bg-primary'}`}
                    style={{ width: `${Math.min(100, Math.max(15, jc.plannedHours * 10))}%` }}
                  />
                </div>
              </div>
              <div className="shrink-0"><StatusBadge status={jc.status} /></div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ===================== WORK CENTRES & MACHINES ===================== */
export function WorkCentresPage() {
  const wcs = useLiveQuery(() => db.workCentres.toArray(), []) ?? [];
  const columns: ColumnDef<WorkCentre, unknown>[] = [
    { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Work Centre Name' },
    { accessorKey: 'plannedCapacityHoursPerDay', header: 'Cap. (h/day)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'labourCapacity', header: 'Labour Cap.', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'hourlyCostPaise', header: 'Hourly Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'supervisorName', header: 'Supervisor' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Work Centres" subtitle="Configured manufacturing departments, shift capacities, and hourly cost rates." />
      <DataTable data={wcs as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-work-centres" exportTitle="Work Centres" />
    </div>
  );
}

export function MachinesPage() {
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const columns: ColumnDef<Machine, unknown>[] = [
    { accessorKey: 'machineCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Machine Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'model', header: 'Model', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'statusSource', header: 'State Source', cell: ({ getValue }) => <span className="uppercase text-[10px] text-muted-foreground">{String(getValue())}</span> },
    { accessorKey: 'recordedCondition', header: 'Condition', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Machines & Equipment" subtitle="Manually recorded demonstration machine registry. No real PLC, CNC, or sensor connectivity exists." />
      <DataTable
        data={machines as unknown as Record<string, unknown>[]}
        columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]}
        exportFilename="poeage-machines"
        exportTitle="Machines Registry"
        statusFilterKey="status"
        statusOptions={['Available', 'Allocated', 'Recorded In Production', 'Planned Maintenance', 'Breakdown Reported', 'Under Review', 'Retired']}
      />
    </div>
  );
}

export function ProductionProgressPage() {
  return <ProductionOrdersPage />;
}

export function WIPPage() {
  const orders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];
  const active = orders.filter((p) => !['Completed', 'Closed', 'Cancelled'].includes(p.status));
  const columns: ColumnDef<ProductionOrder, unknown>[] = [
    { accessorKey: 'orderNumber', header: 'Order #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'plannedQty', header: 'Planned', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'holdQty', header: 'Hold', cell: ({ getValue }) => <span className="font-tabular text-violet-700 dark:text-violet-400">{String(getValue())}</span> },
    { accessorKey: 'actualMaterialCostPaise', header: 'Mat. Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'actualLabourCostPaise', header: 'Lab. Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Work-in-Progress (WIP)" subtitle="Active production orders with separated normal WIP, hold quantities, and incurred cost accumulation." />
      <DataTable data={active as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-wip" exportTitle="Work-in-Progress" />
    </div>
  );
}

export function FinishedGoodsReceiptsPage() {
  const fgrs = useLiveQuery(() => db.finishedGoodsReceipts.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = new Map(products.map((p) => [p.id, p.name]));
  const columns: ColumnDef<FinishedGoodsReceipt, unknown>[] = [
    { accessorKey: 'fgrNumber', header: 'FGR #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'product', header: 'Product', accessorFn: (r) => prodMap.get(r.productId) ?? '—' },
    { accessorKey: 'batchNumber', header: 'Batch', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'receivedQty', header: 'Received', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'acceptedQty', header: 'Accepted', cell: ({ getValue }) => <span className="font-tabular text-emerald-700 dark:text-emerald-400 font-medium">{String(getValue())}</span> },
    { accessorKey: 'totalCostPaise', header: 'Total Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number, true)}</span> },
    { accessorKey: 'receiptDate', header: 'Receipt Date', cell: ({ getValue }) => formatDate(getValue() as string) },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Finished Goods Receipts" subtitle="Controlled manufacturing completion receipts transferring accepted output & cost from WIP to finished goods." />
      <DataTable data={fgrs as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-fgr" exportTitle="Finished Goods Receipts" />
    </div>
  );
}
