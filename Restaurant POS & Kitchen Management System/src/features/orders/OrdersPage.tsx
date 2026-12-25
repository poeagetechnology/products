import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Eye, Plus, ShoppingCart } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/input";
import { formatDateTime, formatINR } from "@/lib/utils";
import type { Order } from "@/types";

export function OrdersPage({ mode = "all" }: { mode?: "all" | "held" | "open" | "completed" }) {
  const navigate = useNavigate();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const [statusFilter, setStatusFilter] = React.useState("all");

  const orders = useLiveQuery(async () => {
    const all = await db.orders.orderBy("createdAt").reverse().toArray();
    return all.filter((o) => {
      if (activeBranchId !== "all" && o.branchId !== activeBranchId) return false;
      if (mode === "held" && o.status !== "held") return false;
      if (mode === "open" && ["paid", "closed", "cancelled", "held"].includes(o.status)) return false;
      if (mode === "completed" && !["paid", "closed"].includes(o.status)) return false;
      if (statusFilter !== "all" && o.status !== statusFilter) return false;
      return true;
    });
  }, [activeBranchId, mode, statusFilter]) ?? [];

  const title =
    mode === "held" ? "Held Draft Orders" : mode === "open" ? "Open Orders" : mode === "completed" ? "Completed Orders" : "All Restaurant Orders";

  const columns: ColumnDef<Order>[] = [
    {
      key: "num",
      header: "Order #",
      sortable: true,
      sortValue: (o) => o.orderNumber,
      render: (o) => <span className="font-mono-num font-bold text-primary">{o.orderNumber}</span>,
      exportValue: (o) => o.orderNumber,
    },
    {
      key: "type",
      header: "Type / Table",
      render: (o) => (
        <div className="text-xs">
          <div className="font-medium capitalize">{o.orderType.replace("_", " ")}</div>
          {o.tableNumberSnapshot && <div className="text-muted-foreground">Table {o.tableNumberSnapshot}</div>}
        </div>
      ),
      exportValue: (o) => `${o.orderType} ${o.tableNumberSnapshot ?? ""}`,
    },
    {
      key: "customer",
      header: "Customer",
      render: (o) => <span className="text-xs">{o.customerNameSnapshot ?? "Walk-in"}</span>,
      exportValue: (o) => o.customerNameSnapshot ?? "Walk-in",
    },
    {
      key: "items",
      header: "Items",
      align: "center",
      render: (o) => <span className="font-mono-num text-xs">{o.lines.reduce((s, l) => s + l.quantity, 0)}</span>,
      exportValue: (o) => o.lines.length,
    },
    {
      key: "total",
      header: "Grand Total",
      align: "right",
      sortable: true,
      sortValue: (o) => o.grandTotal,
      render: (o) => <span className="font-mono-num font-bold">{formatINR(o.grandTotal)}</span>,
      exportValue: (o) => o.grandTotal,
    },
    {
      key: "time",
      header: "Created At",
      sortable: true,
      sortValue: (o) => o.createdAt,
      render: (o) => <span className="text-xs text-muted-foreground">{formatDateTime(o.createdAt)}</span>,
      exportValue: (o) => o.createdAt,
    },
    { key: "status", header: "Status", render: (o) => <StatusBadge status={o.status} />, exportValue: (o) => o.status },
    {
      key: "actions",
      header: "Actions",
      align: "right",
      render: (o) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => navigate(`/pos?orderId=${o.id}`)}>
            <Eye className="h-3 w-3" />
            {o.status === "held" ? "Resume" : "Open"}
          </Button>
          {o.status !== "paid" && o.status !== "cancelled" && (
            <Button
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-destructive"
              onClick={async () => {
                await db.orders.update(o.id, { status: "cancelled", updatedAt: new Date().toISOString() });
                toast.info(`Order ${o.orderNumber} cancelled.`);
              }}
            >
              Cancel
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Complete order lifecycle history with immutable line snapshots and POS resume."
        actions={
          <Button onClick={() => navigate("/pos")}>
            <Plus className="h-4 w-4" />
            New Order
          </Button>
        }
      />
      <DataTable
        data={orders}
        columns={columns}
        searchPlaceholder="Search order #, customer, table..."
        exportFilename={`poeage-orders-${mode}`}
        toolbarExtra={
          mode === "all" && (
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 w-[150px] text-xs">
              <option value="all">All Statuses</option>
              <option value="sent_to_kitchen">Sent to Kitchen</option>
              <option value="in_preparation">Preparing</option>
              <option value="ready">Ready</option>
              <option value="held">Held</option>
              <option value="paid">Paid</option>
              <option value="cancelled">Cancelled</option>
            </Select>
          )
        }
      />
    </div>
  );
}
