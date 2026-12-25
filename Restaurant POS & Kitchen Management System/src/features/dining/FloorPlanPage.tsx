import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { ArrowRightLeft, CheckCircle2, Plus, ShoppingCart, Sparkles, Users } from "lucide-react";
import { db, broadcastDataChange } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/common/PageHeader";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label, Select } from "@/components/ui/input";
import { elapsedMinutes, formatINR } from "@/lib/utils";
import type { RestaurantTable, TableStatus } from "@/types";

const TABLE_STYLE: Record<TableStatus, string> = {
  available: "border-[#15803D]/50 bg-[#15803D]/8 hover:bg-[#15803D]/14",
  reserved: "border-[#2563EB]/50 bg-[#2563EB]/8 hover:bg-[#2563EB]/14",
  occupied: "border-[#D97706]/60 bg-[#D97706]/10",
  order_taken: "border-[#2563EB]/60 bg-[#2563EB]/10",
  preparing: "border-[#7C3AED]/60 bg-[#7C3AED]/10",
  ready_to_serve: "border-[#15803D] bg-[#15803D]/16 ring-2 ring-[#15803D]/30",
  dining: "border-[#C2412D]/60 bg-[#C2412D]/10",
  bill_requested: "border-[#D97706] bg-[#D97706]/15 ring-2 ring-[#D97706]/30",
  partially_paid: "border-[#D97706] bg-[#D97706]/15",
  awaiting_clearance: "border-[#DC2626] bg-[#DC2626]/10",
  unavailable: "border-border bg-muted/60 opacity-60",
};

export function FloorPlanPage() {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [areaId, setAreaId] = React.useState("all");
  const [selectedTable, setSelectedTable] = React.useState<RestaurantTable | null>(null);
  const [transferTargetId, setTransferTargetId] = React.useState("");

  const data = useLiveQuery(async () => {
    const [areas, tables, orders] = await Promise.all([
      db.diningAreas.where("branchId").equals(branchId).sortBy("displayOrder"),
      db.restaurantTables.where("branchId").equals(branchId).toArray(),
      db.orders.where("branchId").equals(branchId).toArray(),
    ]);
    return { areas, tables, orders };
  }, [branchId]);

  const activeOrderForTable = (tableId: string) =>
    data?.orders.find(
      (o) =>
        o.tableId === tableId &&
        !["paid", "closed", "cancelled", "held"].includes(o.status)
    );

  const visibleTables = (data?.tables ?? []).filter((t) => areaId === "all" || t.areaId === areaId);

  const markCleared = async (tbl: RestaurantTable) => {
    await db.restaurantTables.update(tbl.id, { status: "available", activeSessionId: undefined, updatedAt: new Date().toISOString() });
    broadcastDataChange("tables");
    toast.success(`Table ${tbl.tableNumber} marked cleaned & available.`);
    setSelectedTable(null);
  };

  const handleTransfer = async () => {
    if (!selectedTable || !transferTargetId) return;
    const target = data?.tables.find((t) => t.id === transferTargetId);
    const activeOrd = activeOrderForTable(selectedTable.id);
    if (!target || target.status !== "available") {
      toast.error("Destination table must be available.");
      return;
    }
    const now = new Date().toISOString();
    await db.transaction("rw", [db.restaurantTables, db.orders, db.kots], async () => {
      if (activeOrd) {
        await db.orders.update(activeOrd.id, {
          tableId: target.id,
          tableNumberSnapshot: target.tableNumber,
          updatedAt: now,
        });
        const relKots = await db.kots.where("orderId").equals(activeOrd.id).toArray();
        await Promise.all(
          relKots.map((k) => db.kots.update(k.id, { tableId: target.id, tableNumber: target.tableNumber, updatedAt: now }))
        );
      }
      await db.restaurantTables.update(target.id, { status: selectedTable.status, activeSessionId: selectedTable.activeSessionId, updatedAt: now });
      await db.restaurantTables.update(selectedTable.id, { status: "awaiting_clearance", activeSessionId: undefined, updatedAt: now });
    });
    broadcastDataChange("tables");
    broadcastDataChange("orders");
    broadcastDataChange("kitchen");
    toast.success(`Transferred ${selectedTable.tableNumber} → ${target.tableNumber}.`);
    setTransferTargetId("");
    setSelectedTable(null);
  };

  const counts = React.useMemo(() => {
    const all = data?.tables ?? [];
    return {
      total: all.length,
      available: all.filter((t) => t.status === "available").length,
      active: all.filter((t) => ["occupied", "order_taken", "preparing", "ready_to_serve", "dining", "bill_requested"].includes(t.status)).length,
      clearance: all.filter((t) => t.status === "awaiting_clearance").length,
      reserved: all.filter((t) => t.status === "reserved").length,
    };
  }, [data?.tables]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Dining Floor Plan"
        description="Real-time table status, order tracking, transfers, and table clearance workflow."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate("/dining/reservations")}>Reservations</Button>
            <Button onClick={() => navigate("/pos?type=dine_in")}>
              <Plus className="h-4 w-4" />
              New Dine-In
            </Button>
          </>
        }
      />

      {/* Summary & Legend */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {[
          { label: "Total Tables", val: counts.total, cls: "text-foreground" },
          { label: "Available", val: counts.available, cls: "text-[#15803D]" },
          { label: "Active Dining", val: counts.active, cls: "text-[#D97706]" },
          { label: "Reserved", val: counts.reserved, cls: "text-[#2563EB]" },
          { label: "Needs Clearance", val: counts.clearance, cls: "text-[#DC2626]" },
        ].map((s) => (
          <Card key={s.label}>
            <CardContent className="p-3 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">{s.label}</span>
              <span className={`font-mono-num text-xl font-bold ${s.cls}`}>{s.val}</span>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Area Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setAreaId("all")}
          className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
            areaId === "all" ? "bg-primary text-white" : "border border-border bg-card hover:bg-muted"
          }`}
        >
          All Areas
        </button>
        {data?.areas.map((a) => (
          <button
            key={a.id}
            onClick={() => setAreaId(a.id)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
              areaId === a.id ? "bg-primary text-white" : "border border-border bg-card hover:bg-muted"
            }`}
          >
            {a.name} ({a.capacity}p)
          </button>
        ))}
      </div>

      {/* Table Visual Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
        {visibleTables.map((tbl) => {
          const ord = activeOrderForTable(tbl.id);
          return (
            <button
              key={tbl.id}
              onClick={() => {
                setSelectedTable(tbl);
                setTransferTargetId("");
              }}
              className={`flex flex-col justify-between rounded-xl border-2 p-3.5 text-left transition-all cursor-pointer min-h-[126px] ${
                tbl.shape === "round" ? "rounded-3xl" : ""
              } ${TABLE_STYLE[tbl.status]}`}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-heading text-lg font-extrabold text-foreground">{tbl.tableNumber}</span>
                <span className="inline-flex items-center gap-0.5 text-[11px] font-medium text-muted-foreground">
                  <Users className="h-3 w-3" />
                  {tbl.capacity}
                </span>
              </div>

              <div className="my-1.5">
                <StatusBadge status={tbl.status} />
              </div>

              {ord ? (
                <div className="text-[11px] space-y-0.5 border-t border-black/10 dark:border-white/10 pt-1.5">
                  <div className="flex justify-between">
                    <span className="font-mono-num font-semibold">{ord.orderNumber}</span>
                    <span className="text-muted-foreground">{elapsedMinutes(ord.createdAt)}m</span>
                  </div>
                  <div className="font-mono-num font-bold text-primary">{formatINR(ord.grandTotal)}</div>
                </div>
              ) : (
                <div className="text-[10px] text-muted-foreground capitalize">{tbl.shape} table</div>
              )}
            </button>
          );
        })}
      </div>

      {/* Table Action Dialog */}
      <Dialog open={!!selectedTable} onOpenChange={(o) => !o && setSelectedTable(null)}>
        <DialogContent className="max-w-md">
          {selectedTable && (() => {
            const ord = activeOrderForTable(selectedTable.id);
            const freeTables = (data?.tables ?? []).filter((t) => t.status === "available" && t.id !== selectedTable.id);
            return (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2">
                    Table {selectedTable.tableNumber}
                    <StatusBadge status={selectedTable.status} />
                  </DialogTitle>
                  <DialogDescription>
                    {selectedTable.displayName} • Capacity {selectedTable.capacity} guests
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  {ord && (
                    <div className="rounded-lg border border-border bg-muted/40 p-3 text-xs space-y-1">
                      <div className="flex justify-between"><span className="text-muted-foreground">Active Order</span><span className="font-mono-num font-bold">{ord.orderNumber}</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Items</span><span>{ord.lines.length} line(s)</span></div>
                      <div className="flex justify-between"><span className="text-muted-foreground">Bill Amount</span><span className="font-mono-num font-bold text-primary">{formatINR(ord.grandTotal)}</span></div>
                    </div>
                  )}

                  {selectedTable.status !== "available" && selectedTable.status !== "awaiting_clearance" && (
                    <div className="space-y-1.5 border-t border-border pt-3">
                      <Label className="flex items-center gap-1.5">
                        <ArrowRightLeft className="h-3.5 w-3.5" />
                        Transfer Table To
                      </Label>
                      <div className="flex gap-2">
                        <Select value={transferTargetId} onChange={(e) => setTransferTargetId(e.target.value)} className="text-xs">
                          <option value="">Choose available table...</option>
                          {freeTables.map((ft) => (
                            <option key={ft.id} value={ft.id}>
                              {ft.tableNumber} ({ft.capacity} seats)
                            </option>
                          ))}
                        </Select>
                        <Button variant="outline" size="sm" onClick={handleTransfer} disabled={!transferTargetId}>
                          Transfer
                        </Button>
                      </div>
                    </div>
                  )}
                </div>
                <DialogFooter className="flex-wrap">
                  {selectedTable.status === "awaiting_clearance" && (
                    <Button variant="secondary" onClick={() => markCleared(selectedTable)}>
                      <Sparkles className="h-4 w-4" />
                      Mark Cleaned &amp; Available
                    </Button>
                  )}
                  {ord ? (
                    <Button onClick={() => navigate(`/pos?orderId=${ord.id}`)}>
                      <ShoppingCart className="h-4 w-4" />
                      Open Order in POS
                    </Button>
                  ) : (
                    selectedTable.status !== "awaiting_clearance" && (
                      <Button onClick={() => navigate(`/pos?type=dine_in&tableId=${selectedTable.id}`)}>
                        <CheckCircle2 className="h-4 w-4" />
                        Start Order
                      </Button>
                    )
                  )}
                </DialogFooter>
              </>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
}
