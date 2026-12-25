import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { AlertTriangle, Plus } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { calculateFoodCostPercent, calculateItemContribution, isLowStock } from "@/services/inventory.service";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { formatCompactINR, formatINR, uid } from "@/lib/utils";
import type { Ingredient, Recipe, Stocktake, StockTransfer, StockWastage } from "@/types";

export function InventoryDashboardPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const data = useLiveQuery(async () => {
    const [ings, batches, wastage, pos] = await Promise.all([
      db.ingredients.toArray(),
      db.stockBatches.toArray(),
      db.wastage.toArray(),
      db.purchaseOrders.toArray(),
    ]);
    const f = (bid: string) => activeBranchId === "all" || bid === activeBranchId;
    return {
      ings: ings.filter((i) => f(i.branchId)),
      batches: batches.filter((b) => f(b.branchId)),
      wastage: wastage.filter((w) => f(w.branchId)),
      pos: pos.filter((p) => f(p.branchId)),
    };
  }, [activeBranchId]);

  if (!data) return null;
  const invValue = data.ings.reduce((s, i) => s + i.currentStock * i.standardCost, 0);
  const lowCount = data.ings.filter(isLowStock).length;
  const expiringCount = data.batches.filter((b) => b.status === "near_expiry" || b.status === "expired").length;
  const wasteVal = data.wastage.reduce((s, w) => s + w.estimatedCost, 0);
  const pendingPOs = data.pos.filter((p) => p.status === "ordered" || p.status === "pending_approval").length;

  return (
    <div className="space-y-5">
      <PageHeader title="Inventory & Stock Overview" description="Live ingredient valuation, reorder alerts, expiry tracking, and wastage." />
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Total Ingredients</div><div className="mt-1 font-mono-num text-2xl font-bold">{data.ings.length}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Recorded Value</div><div className="mt-1 font-mono-num text-2xl font-bold text-primary">{formatCompactINR(invValue)}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Low Stock</div><div className="mt-1 font-mono-num text-2xl font-bold text-destructive">{lowCount}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Near-Expiry Batches</div><div className="mt-1 font-mono-num text-2xl font-bold text-[#D97706]">{expiringCount}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Wastage Value</div><div className="mt-1 font-mono-num text-2xl font-bold">{formatCompactINR(wasteVal)}</div></CardContent></Card>
      </div>
      <p className="text-xs text-muted-foreground">Pending Purchase Orders awaiting approval or delivery: <strong>{pendingPOs}</strong>.</p>
    </div>
  );
}

export function IngredientsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const ings = useLiveQuery(
    () => db.ingredients.toArray().then((r) => r.filter((i) => activeBranchId === "all" || i.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];

  const columns: ColumnDef<Ingredient>[] = [
    { key: "sku", header: "SKU", render: (i) => <span className="font-mono-num text-xs text-muted-foreground">{i.sku}</span>, exportValue: (i) => i.sku },
    { key: "name", header: "Ingredient", sortable: true, sortValue: (i) => i.name, render: (i) => <span className="font-semibold">{i.name}</span>, exportValue: (i) => i.name },
    { key: "cat", header: "Category", render: (i) => <span className="text-xs">{i.category}</span> },
    { key: "loc", header: "Storage", render: (i) => <span className="text-xs text-muted-foreground">{i.storageLocation}</span> },
    {
      key: "stock",
      header: "Current Stock",
      align: "right",
      sortable: true,
      sortValue: (i) => i.currentStock,
      render: (i) => (
        <span className={`font-mono-num font-bold ${isLowStock(i) ? "text-destructive" : "text-foreground"}`}>
          {i.currentStock} {i.baseUnit}
        </span>
      ),
      exportValue: (i) => `${i.currentStock} ${i.baseUnit}`,
    },
    { key: "reorder", header: "Reorder", align: "right", render: (i) => <span className="font-mono-num text-xs text-muted-foreground">{i.reorderLevel} {i.baseUnit}</span> },
    { key: "cost", header: "Std Cost", align: "right", render: (i) => <span className="font-mono-num text-xs">{formatINR(i.standardCost)}</span> },
    {
      key: "flag",
      header: "Status",
      render: (i) => (isLowStock(i) ? <Badge variant="danger"><AlertTriangle className="h-3 w-3" />Low</Badge> : <Badge variant="success">Healthy</Badge>),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Ingredient Inventory" description="Base-unit tracked stock register with reorder threshold alerts." />
      <DataTable data={ings} columns={columns} searchPlaceholder="Search SKU, ingredient, category..." exportFilename="poeage-ingredients" />
    </div>
  );
}

export function RecipesPage() {
  const recipes = useLiveQuery(() => db.recipes.toArray(), []) ?? [];
  const menuItems = useLiveQuery(() => db.menuItems.toArray(), []) ?? [];

  const columns: ColumnDef<Recipe>[] = [
    { key: "name", header: "Menu Item", sortable: true, sortValue: (r) => r.menuItemName, render: (r) => <span className="font-semibold">{r.menuItemName}</span> },
    { key: "ver", header: "Ver", align: "center", render: (r) => <span className="font-mono-num text-xs">v{r.version}</span> },
    { key: "comps", header: "Ingredients", align: "center", render: (r) => <span className="font-mono-num text-xs">{r.components.length}</span> },
    { key: "cost", header: "Est. Recipe Cost", align: "right", sortable: true, sortValue: (r) => r.totalCost, render: (r) => <span className="font-mono-num font-bold">{formatINR(r.totalCost)}</span> },
    {
      key: "price",
      header: "Selling Price",
      align: "right",
      render: (r) => {
        const mi = menuItems.find((m) => m.id === r.menuItemId);
        return <span className="font-mono-num text-xs">{formatINR(mi?.basePrice ?? 0)}</span>;
      },
    },
    {
      key: "fc",
      header: "Food Cost %",
      align: "right",
      render: (r) => {
        const mi = menuItems.find((m) => m.id === r.menuItemId);
        const pct = calculateFoodCostPercent(r.totalCost, mi?.basePrice ?? 0);
        return <Badge variant={pct > 38 ? "warning" : "success"} className="font-mono-num">{pct}%</Badge>;
      },
    },
    {
      key: "contrib",
      header: "Est. Contribution",
      align: "right",
      render: (r) => {
        const mi = menuItems.find((m) => m.id === r.menuItemId);
        return <span className="font-mono-num text-xs text-[#15803D] font-semibold">{formatINR(calculateItemContribution(mi?.basePrice ?? 0, r.totalCost))}</span>;
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Recipes & Food Costing" description="Bill of materials, estimated food cost percentage, and item contribution analysis." />
      <DataTable data={recipes} columns={columns} searchPlaceholder="Search recipe..." exportFilename="poeage-recipes" />
    </div>
  );
}

export function WastagePage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ ingredientId: "", quantity: 1, reason: "Preparation waste" });

  const wastage = useLiveQuery(() => db.wastage.toArray(), []) ?? [];
  const ingredients = useLiveQuery(() => db.ingredients.where("branchId").equals(branchId).toArray(), [branchId]) ?? [];

  const handleSave = async () => {
    const ing = ingredients.find((i) => i.id === form.ingredientId);
    if (!ing || form.quantity <= 0) return toast.error("Select ingredient and valid quantity.");
    const now = new Date().toISOString();
    await db.wastage.put({
      id: uid("wst"),
      wastageNumber: `WST-${String(100 + wastage.length + 1)}`,
      branchId,
      ingredientId: ing.id,
      itemName: ing.name,
      quantity: Number(form.quantity),
      unit: ing.baseUnit,
      reason: form.reason,
      estimatedCost: Number((form.quantity * ing.standardCost).toFixed(2)),
      recordedBy: "Staff",
      isAlreadyConsumed: false,
      status: "approved",
      createdAt: now,
      updatedAt: now,
    });
    await db.ingredients.update(ing.id, { currentStock: Math.max(0, Number((ing.currentStock - form.quantity).toFixed(2))), updatedAt: now });
    toast.success("Wastage recorded and stock adjusted.");
    setOpen(false);
  };

  const columns: ColumnDef<StockWastage>[] = [
    { key: "num", header: "Ref #", render: (w) => <span className="font-mono-num font-semibold">{w.wastageNumber}</span> },
    { key: "item", header: "Ingredient / Item", render: (w) => <span className="font-semibold">{w.itemName}</span> },
    { key: "qty", header: "Quantity", align: "right", render: (w) => <span className="font-mono-num">{w.quantity} {w.unit}</span> },
    { key: "reason", header: "Reason", render: (w) => <span className="text-xs">{w.reason}</span> },
    { key: "cost", header: "Est. Cost", align: "right", render: (w) => <span className="font-mono-num font-bold text-destructive">{formatINR(w.estimatedCost)}</span> },
    { key: "status", header: "Status", render: (w) => <StatusBadge status={w.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Food & Ingredient Wastage" description="Track spoilage, overproduction, and preparation waste." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Record Wastage</Button>} />
      <DataTable data={wastage} columns={columns} searchPlaceholder="Search wastage..." />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Record Wastage</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Ingredient</Label>
              <Select value={form.ingredientId} onChange={(e) => setForm({ ...form, ingredientId: e.target.value })}>
                <option value="">Select ingredient...</option>
                {ingredients.map((i) => <option key={i.id} value={i.id}>{i.name} ({i.currentStock} {i.baseUnit})</option>)}
              </Select>
            </div>
            <div><Label>Quantity</Label><Input type="number" min={0.1} step={0.1} value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} /></div>
            <div><Label>Reason</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleSave}>Record</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function StocktakePage() {
  const stocktakes = useLiveQuery(() => db.stocktakes.toArray(), []) ?? [];
  const columns: ColumnDef<Stocktake>[] = [
    { key: "num", header: "Stocktake #", render: (s) => <span className="font-mono-num font-bold text-primary">{s.stocktakeNumber}</span> },
    { key: "area", header: "Storage Area", render: (s) => <span>{s.storageArea}</span> },
    { key: "date", header: "Count Date", render: (s) => <span className="font-mono-num text-xs">{s.countDate}</span> },
    { key: "items", header: "Lines", align: "center", render: (s) => <span className="font-mono-num">{s.items.length}</span> },
    { key: "var", header: "Variance Value", align: "right", render: (s) => <span className="font-mono-num font-semibold">{formatINR(s.totalVarianceValue)}</span> },
    { key: "status", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Physical Stocktake" description="Auditable physical count reconciliation sessions." />
      <DataTable data={stocktakes} columns={columns} searchPlaceholder="Search stocktake..." />
    </div>
  );
}

export function StockTransfersPage() {
  const transfers = useLiveQuery(() => db.stockTransfers.toArray(), []) ?? [];
  const columns: ColumnDef<StockTransfer>[] = [
    { key: "num", header: "Transfer #", render: (t) => <span className="font-mono-num font-bold text-primary">{t.transferNumber}</span> },
    { key: "ing", header: "Ingredient", render: (t) => <span className="font-semibold">{t.ingredientName}</span> },
    { key: "qty", header: "Qty", align: "right", render: (t) => <span className="font-mono-num">{t.quantity} {t.baseUnit}</span> },
    { key: "date", header: "Date", render: (t) => <span className="font-mono-num text-xs">{t.transferDate}</span> },
    { key: "status", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Branch Stock Transfers" description="Track inter-branch ingredient dispatch and receipt." />
      <DataTable data={transfers} columns={columns} searchPlaceholder="Search transfers..." />
    </div>
  );
}
