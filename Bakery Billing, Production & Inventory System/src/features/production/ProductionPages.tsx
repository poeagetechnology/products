import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, ChefHat, Factory, Layers, PackageCheck, Plus, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import {
  calculateProfitMetrics,
  calculateScalingFactor,
  calculateShortage,
} from '@/domain/calculations/bakeryMath';
import { receiveProductionBatchToStock } from '@/domain/workflows/bakeryWorkflows';
import { DataTable } from '@/components/data-table/DataTable';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { ProductionBatch, ProductionOrder, Recipe } from '@/types/models';
import { formatCurrency, formatDate, generateId, roundMoney } from '@/utils/format';

export const ProductionDashboardPage: React.FC = () => {
  const orders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.productionBatches.toArray(), []) ?? [];
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];

  const planned = orders.filter((o) => o.status === 'Planned' || o.status === 'Materials Reserved').length;
  const active = orders.filter((o) => o.status === 'In Production').length;
  const pendingDocs = orders.filter((o) => o.status === 'Documentation Review Pending').length;
  const avgYield =
    batches.filter((b) => b.yieldPercent > 0).reduce((a, b) => a + b.yieldPercent, 0) /
    Math.max(1, batches.filter((b) => b.yieldPercent > 0).length);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Production Dashboard"
        description="Central kitchen batch overview, active production queues, recipe coverage, and recorded yields."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Planned / Reserved" value={planned} icon={<ChefHat className="h-4 w-4" />} tone="caramel" />
        <KpiCard label="In Production" value={active} icon={<Factory className="h-4 w-4" />} tone="info" />
        <KpiCard label="Review Pending" value={pendingDocs} icon={<Layers className="h-4 w-4" />} tone="warning" />
        <KpiCard label="Avg Recorded Yield" value={`${avgYield.toFixed(1)}%`} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
      </div>

      <div className="bakery-card p-5">
        <h2 className="font-heading text-lg font-semibold text-app mb-3">
          Active Kitchen Board ({recipes.length} Active Recipes)
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
          {orders.slice(0, 9).map((o) => (
            <div key={o.id} className="rounded-xl border border-app bg-app p-3.5 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-primary-bakery">{o.orderNumber}</div>
                  <div className="font-heading text-sm font-bold text-app">{o.productName}</div>
                </div>
                <StatusBadge status={o.status} />
              </div>
              <div className="flex justify-between text-xs text-app-secondary tabular-nums">
                <span>Planned: {o.plannedQty}</span>
                <span>Team: {o.assignedTeam}</span>
              </div>
              <div className="flex justify-between text-xs text-app-muted tabular-nums">
                <span>Schedule: {formatDate(o.scheduledDate)}</span>
                <span>Est. Cost: {formatCurrency(o.estimatedCost)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const RecipesPage: React.FC = () => {
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const [selected, setSelected] = useState<Recipe | null>(null);

  const columns: ColumnDef<Recipe, any>[] = [
    { accessorKey: 'code', header: 'Recipe Code' },
    {
      accessorKey: 'name',
      header: 'Recipe Name',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold text-app">{row.original.name}</div>
          <div className="text-[11px] text-app-muted">v{row.original.version} • {row.original.ingredients.length} ingredients</div>
        </div>
      ),
    },
    {
      accessorKey: 'expectedOutput',
      header: 'Batch Yield',
      cell: ({ row }) => <span className="tabular-nums">{row.original.expectedOutput} {row.original.outputUnit}</span>,
    },
    { accessorKey: 'materialCost', header: 'Material Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'packagingCost', header: 'Packaging', cell: ({ getValue }) => formatCurrency(getValue()) },
    {
      accessorKey: 'estimatedBatchCost',
      header: 'Total Batch Cost',
      cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: 'estimatedUnitCost',
      header: 'Cost / Unit',
      cell: ({ getValue }) => <span className="font-bold tabular-nums text-primary-bakery">{formatCurrency(getValue())}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Recipe & Bill of Materials Management"
        description="Versioned fictional BOM formulas showing ingredient scaling, packaging lines, labor/overhead allowances, and calculated batch costs."
      />
      <DataTable
        data={recipes}
        columns={columns}
        exportTitle="Recipes BOM"
        onRowClick={(r) => setSelected(r)}
        searchPlaceholder="Search recipe code or name..."
      />

      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setSelected(null)}>
          <div className="bakery-card w-full max-w-2xl max-h-[88vh] overflow-y-auto p-5 space-y-4" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start justify-between border-b border-app pb-3">
              <div>
                <div className="text-xs font-semibold text-primary-bakery">{selected.code} • v{selected.version}</div>
                <h2 className="font-heading text-xl font-bold text-app">{selected.name}</h2>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="cursor-pointer"><X className="h-5 w-5 text-app-muted" /></button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
              <div className="rounded-lg bg-surface-secondary p-2.5">
                <div className="text-app-muted">Expected Output</div>
                <div className="font-bold text-sm tabular-nums">{selected.expectedOutput} {selected.outputUnit}</div>
              </div>
              <div className="rounded-lg bg-surface-secondary p-2.5">
                <div className="text-app-muted">Material Cost</div>
                <div className="font-bold text-sm tabular-nums">{formatCurrency(selected.materialCost)}</div>
              </div>
              <div className="rounded-lg bg-surface-secondary p-2.5">
                <div className="text-app-muted">Labor + Overhead</div>
                <div className="font-bold text-sm tabular-nums">{formatCurrency(selected.laborAllowance + selected.overheadAllowance)}</div>
              </div>
              <div className="rounded-lg bg-primary-bakery/10 border border-[var(--color-primary)]/30 p-2.5">
                <div className="text-primary-bakery">Est. Unit Cost</div>
                <div className="font-bold text-sm tabular-nums text-primary-bakery">{formatCurrency(selected.estimatedUnitCost)}</div>
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-app-secondary mb-2">Ingredients</h3>
              <table className="w-full text-xs border border-app rounded-lg overflow-hidden">
                <thead className="bg-surface-secondary">
                  <tr>
                    <th className="p-2 text-left">Ingredient</th>
                    <th className="p-2 text-right">Qty</th>
                    <th className="p-2 text-right">Base Qty</th>
                    <th className="p-2 text-right">Line Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {selected.ingredients.map((l) => (
                    <tr key={l.ingredientId}>
                      <td className="p-2 font-medium">{l.ingredientName}</td>
                      <td className="p-2 text-right tabular-nums">{l.quantity} {l.unit}</td>
                      <td className="p-2 text-right tabular-nums">{l.baseQuantity} {l.baseUnit}</td>
                      <td className="p-2 text-right font-semibold tabular-nums">{formatCurrency(l.lineCost)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-app-secondary mb-2">Packaging</h3>
              <div className="space-y-1 text-xs">
                {selected.packaging.map((pk) => (
                  <div key={pk.packagingId} className="flex justify-between rounded-lg bg-app border border-app px-3 py-2">
                    <span>{pk.packagingName} × {pk.quantity}</span>
                    <span className="font-semibold tabular-nums">{formatCurrency(pk.lineCost)}</span>
                  </div>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-app-muted">{selected.notes}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export const CostingPage: React.FC = () => {
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];

  const rows = useMemo(
    () =>
      recipes.map((r) => {
        const p = products.find((x) => x.id === r.productId);
        const price = p?.sellingPrice ?? 0;
        const m = calculateProfitMetrics(price, r.estimatedUnitCost);
        return {
          id: r.id,
          product: p?.name ?? r.name,
          version: `v${r.version}`,
          output: `${r.expectedOutput} ${r.outputUnit}`,
          material: r.materialCost,
          packaging: r.packagingCost,
          overhead: r.laborAllowance + r.overheadAllowance,
          unitCost: r.estimatedUnitCost,
          price,
          profit: m.grossProfit,
          margin: m.grossMarginPercent,
          markup: m.markupPercent,
        };
      }),
    [recipes, products]
  );

  const columns: ColumnDef<(typeof rows)[0], any>[] = [
    { accessorKey: 'product', header: 'Product' },
    { accessorKey: 'version', header: 'Ver' },
    { accessorKey: 'material', header: 'Ingredients', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'packaging', header: 'Packaging', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'overhead', header: 'Labor+OH', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'unitCost', header: 'Est. Cost/Unit', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'price', header: 'Selling Price', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'profit', header: 'Gross Profit', cell: ({ getValue }) => <span className={`font-semibold tabular-nums ${getValue() < 0 ? 'text-[#c24148]' : 'text-[#27805b]'}`}>{formatCurrency(getValue())}</span> },
    { accessorKey: 'margin', header: 'Margin %', cell: ({ getValue }) => <span className="tabular-nums">{getValue()}%</span> },
    { accessorKey: 'markup', header: 'Markup %', cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{getValue()}%</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Ingredient & Product Costing"
        description="Weighted-average recipe costing separating gross margin (profit ÷ selling price) from markup (profit ÷ unit cost)."
      />
      <DataTable data={rows} columns={columns} exportTitle="Product Costing" />
    </div>
  );
};

export const ProductionPlanningPage: React.FC = () => {
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const [selectedRecipeId, setSelectedRecipeId] = useState<string>('');
  const [plannedQty, setPlannedQty] = useState<number>(30);

  const activeRecipe = recipes.find((r) => r.id === selectedRecipeId) ?? recipes[0];

  const mrpRows = useMemo(() => {
    if (!activeRecipe) return [];
    const factor = calculateScalingFactor(activeRecipe.expectedOutput, plannedQty);
    return activeRecipe.ingredients.map((line) => {
      const ing = ingredients.find((i) => i.id === line.ingredientId);
      const req = roundMoney(line.baseQuantity * factor);
      const avail = Math.max(0, (ing?.availableQty ?? 0) - (ing?.reservedQty ?? 0));
      const shortage = calculateShortage(req, avail);
      return {
        ingredient: line.ingredientName,
        unit: line.baseUnit,
        required: req,
        available: avail,
        shortage,
        estCost: roundMoney(shortage * (ing?.unitCost ?? line.unitCostSnapshot)),
        status: shortage > 0 ? 'Shortage' : 'Available',
      };
    });
  }, [activeRecipe, plannedQty, ingredients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Planning & MRP Calculator"
        description="Scale any recipe for planned production output and immediately inspect raw material requirements and shortages."
      />
      <div className="bakery-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
        <div className="sm:col-span-2">
          <label className="text-xs font-medium text-app-secondary">Select Recipe to Scale</label>
          <select
            value={activeRecipe?.id ?? ''}
            onChange={(e) => setSelectedRecipeId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
          >
            {recipes.map((r) => (
              <option key={r.id} value={r.id}>{r.code} — {r.name} (std batch: {r.expectedOutput} {r.outputUnit})</option>
            ))}
          </select>
        </div>
        <div>
          <label className="text-xs font-medium text-app-secondary">Planned Output Quantity</label>
          <input
            type="number"
            min={1}
            value={plannedQty}
            onChange={(e) => setPlannedQty(Math.max(1, Number(e.target.value) || 1))}
            className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm font-bold tabular-nums text-app"
          />
        </div>
      </div>

      <DataTable
        data={mrpRows}
        columns={[
          { accessorKey: 'ingredient', header: 'Ingredient' },
          { accessorKey: 'required', header: 'Required Qty', cell: ({ row }) => <span className="font-semibold tabular-nums">{row.original.required} {row.original.unit}</span> },
          { accessorKey: 'available', header: 'Eligible Available', cell: ({ row }) => <span className="tabular-nums">{row.original.available} {row.original.unit}</span> },
          { accessorKey: 'shortage', header: 'Shortage', cell: ({ row }) => <span className={`font-bold tabular-nums ${row.original.shortage > 0 ? 'text-[#c24148]' : 'text-[#27805b]'}`}>{row.original.shortage} {row.original.unit}</span> },
          { accessorKey: 'estCost', header: 'Est. Purchase Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
          { accessorKey: 'status', header: 'Material Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
        ]}
        exportTitle="MRP Requirements"
      />
    </div>
  );
};

export const ProductionOrdersPage: React.FC = () => {
  const orders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? [];
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));
  const [open, setOpen] = useState(false);
  const [recipeId, setRecipeId] = useState('');
  const [plannedQty, setPlannedQty] = useState(24);
  const [team, setTeam] = useState('Morning Bread Crew');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const rcp = recipes.find((r) => r.id === recipeId) ?? recipes[0];
    if (!rcp) return;
    const prod = await db.products.get(rcp.productId);
    const orderNum = await nextRef('PRO', 'PRO', true, 5);
    const batchNum = await nextRef('BATCH', 'BATCH', true, 5);
    const now = new Date().toISOString();
    const estCost = roundMoney((rcp.estimatedBatchCost / rcp.expectedOutput) * plannedQty);
    const poId = generateId();

    await db.productionOrders.add({
      id: poId,
      orderNumber: orderNum,
      branchId: 'br-erode-ck',
      productId: rcp.productId,
      productName: prod?.name ?? rcp.name,
      recipeId: rcp.id,
      recipeVersion: rcp.version,
      plannedQty,
      recordedOutput: 0,
      acceptableOutput: 0,
      rejectedQty: 0,
      scheduledDate: now,
      startTime: '06:00',
      expectedCompletion: '10:00',
      assignedTeam: team,
      priority: 'Normal',
      materialStatus: 'Reserved',
      status: 'Planned',
      estimatedCost: estCost,
      actualCost: 0,
      createdAt: now,
      updatedAt: now,
    });

    await db.productionBatches.add({
      id: generateId(),
      batchNumber: batchNum,
      productionOrderId: poId,
      orderNumber: orderNum,
      branchId: 'br-erode-ck',
      productId: rcp.productId,
      productName: prod?.name ?? rcp.name,
      recipeId: rcp.id,
      recipeVersion: rcp.version,
      plannedQty,
      actualOutput: 0,
      acceptableOutput: 0,
      rejectedQty: 0,
      yieldPercent: 0,
      totalCost: estCost,
      actualUnitCost: rcp.estimatedUnitCost,
      productionDate: now,
      expiryDate: now,
      assignedStaff: roleDef.defaultUser,
      status: 'Planned',
      stockReceived: false,
      createdAt: now,
    });

    await logActivity({
      branchId: 'br-erode-ck',
      module: 'Production',
      action: 'Order Created',
      recordRef: orderNum,
      userName: roleDef.defaultUser,
      description: `Created production order for ${prod?.name ?? rcp.name} (Qty ${plannedQty}).`,
    });
    toast.success(`Created production order ${orderNum} & linked batch ${batchNum}.`);
    setOpen(false);
  };

  const columns: ColumnDef<ProductionOrder, any>[] = [
    { accessorKey: 'orderNumber', header: 'Order #' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'recipeVersion', header: 'Ver', cell: ({ getValue }) => `v${getValue()}` },
    { accessorKey: 'plannedQty', header: 'Planned' },
    { accessorKey: 'acceptableOutput', header: 'Output' },
    { accessorKey: 'assignedTeam', header: 'Assigned Team' },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'materialStatus', header: 'Materials', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Production Orders"
        description="Manage planned, active, and completed bakery production orders linked to versioned recipes."
        actions={
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Production Order
          </button>
        }
      />
      <DataTable data={orders} columns={columns} exportTitle="Production Orders" />

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleCreate} className="bakery-card w-full max-w-md p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-lg font-bold text-app">New Production Order</h2>
              <button type="button" onClick={() => setOpen(false)}><X className="h-5 w-5 text-app-muted" /></button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-medium text-app-secondary">Recipe</label>
                <select value={recipeId} onChange={(e) => setRecipeId(e.target.value)} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app">
                  {recipes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Planned Quantity</label>
                <input type="number" min={1} value={plannedQty} onChange={(e) => setPlannedQty(Number(e.target.value))} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Assigned Team</label>
                <input value={team} onChange={(e) => setTeam(e.target.value)} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setOpen(false)} className="rounded-lg border border-app px-4 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Create Order</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const ProductionBatchesPage: React.FC = () => {
  const batches = useLiveQuery(() => db.productionBatches.toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));

  const handleReceive = async (b: ProductionBatch) => {
    try {
      await receiveProductionBatchToStock({
        batchId: b.id,
        actualOutput: b.actualOutput > 0 ? b.actualOutput : b.plannedQty,
        acceptableOutput: b.acceptableOutput > 0 ? b.acceptableOutput : b.plannedQty,
        reviewerName: roleDef.defaultUser,
      });
      toast.success(`Received batch ${b.batchNumber} into finished goods inventory.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Receipt failed.');
    }
  };

  const columns: ColumnDef<ProductionBatch, any>[] = [
    { accessorKey: 'batchNumber', header: 'Batch Ref' },
    { accessorKey: 'orderNumber', header: 'Order #' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'plannedQty', header: 'Planned' },
    { accessorKey: 'acceptableOutput', header: 'Acceptable' },
    { accessorKey: 'rejectedQty', header: 'Rejected' },
    {
      accessorKey: 'yieldPercent',
      header: 'Yield %',
      cell: ({ getValue }) => <span className="font-semibold tabular-nums">{getValue()}%</span>,
    },
    { accessorKey: 'actualUnitCost', header: 'Unit Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'act',
      header: 'Receipt',
      cell: ({ row }) =>
        row.original.stockReceived ? (
          <span className="text-xs text-[#27805b] font-medium">Received</span>
        ) : (
          <button
            type="button"
            onClick={() => handleReceive(row.original)}
            className="inline-flex items-center gap-1 rounded-md bg-primary-bakery px-2.5 py-1 text-xs font-medium text-white cursor-pointer"
          >
            <PackageCheck className="h-3 w-3" /> Receive Stock
          </button>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Batch Production & Yield Tracking"
        description="Track batch outputs, yield percentages, actual unit costs, and receive finished stock atomically (duplicate receipts prevented)."
      />
      <DataTable data={batches} columns={columns} exportTitle="Production Batches" />
    </div>
  );
};

export const QualityRecordsPage: React.FC = () => {
  const batches = useLiveQuery(() => db.productionBatches.toArray(), []) ?? [];
  const columns: ColumnDef<ProductionBatch, any>[] = [
    { accessorKey: 'batchNumber', header: 'Batch Ref' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'reviewerName', header: 'Reviewer', cell: ({ getValue }) => getValue() || 'Pending' },
    { accessorKey: 'reviewNotes', header: 'Administrative Observations', cell: ({ getValue }) => getValue() || 'Awaiting documentation entry' },
    { accessorKey: 'productionDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'status', header: 'Disposition', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  return (
    <div>
      <PageHeader
        title="Quality Documentation"
        description="Administrative batch documentation log only. Does not certify food safety, freshness, or regulatory compliance."
      />
      <DataTable data={batches} columns={columns} exportTitle="Quality Documentation" />
    </div>
  );
};
