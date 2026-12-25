import * as React from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { ChefHat, ClipboardList, ShoppingCart, Utensils, Warehouse } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { isLowStock } from "@/services/inventory.service";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatINR } from "@/lib/utils";

export function CashierPortalPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const shifts = useLiveQuery(() => db.cashierShifts.where("status").equals("open").toArray(), []) ?? [];
  const openOrders = useLiveQuery(
    () => db.orders.toArray().then((r) => r.filter((o) => (activeBranchId === "all" || o.branchId === activeBranchId) && !["paid", "closed", "cancelled"].includes(o.status))),
    [activeBranchId]
  ) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Cashier Portal"
        description="Quick access to active shift totals, held drafts, and POS billing."
        actions={<Button onClick={() => navigate("/pos")}><ShoppingCart className="h-4 w-4" />Launch POS Terminal</Button>}
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {shifts.slice(0, 1).map((s) => (
          <Card key={s.id}><CardHeader className="pb-2"><CardTitle className="text-base">{s.shiftNumber}</CardTitle></CardHeader><CardContent className="text-xs space-y-1"><div className="flex justify-between"><span>Opening Cash</span><span className="font-mono-num">{formatINR(s.openingCash)}</span></div><div className="flex justify-between font-bold text-primary"><span>Expected Cash</span><span className="font-mono-num">{formatINR(s.expectedCash)}</span></div></CardContent></Card>
        ))}
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Active Orders</CardTitle></CardHeader><CardContent><div className="font-mono-num text-3xl font-bold">{openOrders.length}</div></CardContent></Card>
        <Card><CardHeader className="pb-2"><CardTitle className="text-base">Quick Actions</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2"><Button size="sm" variant="outline" onClick={() => navigate("/orders/held")}>Held Orders</Button><Button size="sm" variant="outline" onClick={() => navigate("/shifts")}>Close Shift</Button></CardContent></Card>
      </div>
    </div>
  );
}

export function WaiterPortalPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const tables = useLiveQuery(() => db.restaurantTables.where("branchId").equals(branchId).toArray(), [branchId]) ?? [];
  const readyKots = useLiveQuery(() => db.kots.where("status").equals("ready").toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Waiter Order-Taking Portal"
        description="Mobile-first view for assigned tables, quick ordering, and ready kitchen alerts."
        actions={<Button onClick={() => navigate("/kitchen/ready")}><ClipboardList className="h-4 w-4" />Ready Queue ({readyKots.length})</Button>}
      />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
        {tables.map((t) => (
          <button
            key={t.id}
            onClick={() => navigate(`/pos?type=dine_in&tableId=${t.id}`)}
            className="rounded-xl border border-border bg-card p-3.5 text-left hover:border-primary/50 transition-colors cursor-pointer"
          >
            <div className="flex items-center justify-between mb-1">
              <span className="font-heading text-lg font-bold">{t.tableNumber}</span>
              <span className="text-xs text-muted-foreground">{t.capacity}p</span>
            </div>
            <StatusBadge status={t.status} />
          </button>
        ))}
      </div>
    </div>
  );
}

export function KitchenPortalPage() {
  const navigate = useNavigate();
  const kots = useLiveQuery(() => db.kots.toArray(), []) ?? [];
  const active = kots.filter((k) => !["completed", "cancelled"].includes(k.status));
  return (
    <div className="space-y-4">
      <PageHeader
        title="Chef & Kitchen Portal"
        description="Production overview with direct launch to full-screen KDS."
        actions={<Button onClick={() => navigate("/kitchen")}><ChefHat className="h-4 w-4" />Open Full-Screen KDS</Button>}
      />
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">New Tickets</div><div className="font-mono-num text-3xl font-bold text-blue-600">{active.filter((k) => k.status === "new").length}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Preparing</div><div className="font-mono-num text-3xl font-bold text-amber-600">{active.filter((k) => k.status === "preparing").length}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Ready at Pass</div><div className="font-mono-num text-3xl font-bold text-emerald-600">{active.filter((k) => k.status === "ready").length}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Total Active</div><div className="font-mono-num text-3xl font-bold">{active.length}</div></CardContent></Card>
      </div>
    </div>
  );
}

export function InventoryPortalPage() {
  const navigate = useNavigate();
  const ings = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const low = ings.filter(isLowStock);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Inventory Manager Portal"
        description="Focused workspace for low-stock alerts, wastage, and receiving."
        actions={<Button onClick={() => navigate("/inventory/ingredients")}><Warehouse className="h-4 w-4" />Manage Stock</Button>}
      />
      <Card>
        <CardHeader><CardTitle className="text-base">Action Required: Low-Stock Ingredients ({low.length})</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-xs">
          {low.slice(0, 10).map((i) => (
            <div key={i.id} className="flex justify-between border-b border-border/60 py-1.5 last:border-0">
              <span className="font-medium">{i.name}</span>
              <span className="font-mono-num font-bold text-destructive">{i.currentStock} / min {i.reorderLevel} {i.baseUnit}</span>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

export function CustomerMenuDemoPage() {
  const { tableReference = "M1" } = useParams();
  const items = useLiveQuery(() => db.menuItems.toArray(), []) ?? [];
  const [cart, setCart] = React.useState<{ name: string; price: number }[]>([]);

  return (
    <div className="space-y-4 max-w-4xl mx-auto">
      <PageHeader
        title={`Digital Table Menu — Table ${tableReference}`}
        badge={<Badge variant="warning">Local Same-Browser Demo</Badge>}
        description="QR links opened on separate devices cannot reach local browser IndexedDB without a backend."
      />
      {cart.length > 0 && (
        <Card className="border-primary/40 bg-primary/5">
          <CardContent className="p-3 flex items-center justify-between text-sm">
            <span><strong>{cart.length}</strong> item(s) • {formatINR(cart.reduce((s, c) => s + c.price, 0))}</span>
            <Button size="sm" onClick={() => { toast.success(`Demo order request noted for Table ${tableReference}!`); setCart([]); }}>
              Submit Local Demo Request
            </Button>
          </CardContent>
        </Card>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {items.slice(0, 24).map((m) => (
          <Card key={m.id}>
            <CardContent className="p-3.5 flex flex-col justify-between h-full gap-2">
              <div>
                <div className="font-semibold text-sm flex items-center gap-1.5"><Utensils className="h-3.5 w-3.5 text-primary" />{m.name}</div>
                {m.localName && <div className="font-tamil text-xs text-muted-foreground">{m.localName}</div>}
              </div>
              <div className="flex items-center justify-between pt-2">
                <span className="font-mono-num font-bold text-primary">{formatINR(m.basePrice)}</span>
                <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => setCart((p) => [...p, { name: m.name, price: m.basePrice }])}>Add</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
