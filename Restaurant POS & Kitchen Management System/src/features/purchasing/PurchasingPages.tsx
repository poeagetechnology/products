import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { db } from "@/database/db";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";
import type { GoodsReceipt, PurchaseOrder, Supplier } from "@/types";

export function SuppliersPage() {
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const columns: ColumnDef<Supplier>[] = [
    { key: "code", header: "Code", render: (s) => <span className="font-mono-num text-xs text-muted-foreground">{s.code}</span> },
    { key: "name", header: "Supplier Company", sortable: true, sortValue: (s) => s.companyName, render: (s) => <div><div className="font-semibold">{s.companyName}</div><div className="text-[11px] text-muted-foreground">{s.contactPerson} • {s.phone}</div></div> },
    { key: "terms", header: "Terms", render: (s) => <span className="text-xs">{s.paymentTerms}</span> },
    { key: "bal", header: "Balance Due", align: "right", render: (s) => <span className="font-mono-num font-bold text-foreground">{formatINR(s.outstandingBalance)}</span> },
    { key: "status", header: "Status", render: (s) => <StatusBadge status={s.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Supplier Directory" description="Vendor contacts, payment terms, and outstanding payable balances." />
      <DataTable data={suppliers} columns={columns} searchPlaceholder="Search suppliers..." exportFilename="poeage-suppliers" />
    </div>
  );
}

export function PurchaseOrdersPage() {
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];

  const markReceived = async (po: PurchaseOrder) => {
    const now = new Date().toISOString();
    await db.transaction("rw", db.purchaseOrders, db.ingredients, async () => {
      await db.purchaseOrders.update(po.id, { status: "received", updatedAt: now });
      for (const l of po.lines) {
        const ing = await db.ingredients.get(l.ingredientId);
        if (ing) {
          await db.ingredients.update(ing.id, { currentStock: Number((ing.currentStock + l.orderedQty).toFixed(2)), updatedAt: now });
        }
      }
    });
    toast.success(`${po.poNumber} marked received — ingredient stock updated!`);
  };

  const columns: ColumnDef<PurchaseOrder>[] = [
    { key: "num", header: "PO #", render: (p) => <span className="font-mono-num font-bold text-primary">{p.poNumber}</span> },
    { key: "sup", header: "Supplier", render: (p) => <span className="font-medium text-xs">{p.supplierName}</span> },
    { key: "date", header: "Order Date", render: (p) => <span className="font-mono-num text-xs">{p.orderDate}</span> },
    { key: "total", header: "Total", align: "right", sortable: true, sortValue: (p) => p.total, render: (p) => <span className="font-mono-num font-bold">{formatINR(p.total)}</span> },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    {
      key: "act",
      header: "Action",
      align: "right",
      render: (p) => (
        <div className="flex justify-end gap-1">
          {p.status === "pending_approval" && (
            <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.purchaseOrders.update(p.id, { status: "ordered" })}>
              Approve
            </Button>
          )}
          {p.status === "ordered" && (
            <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => markReceived(p)}>
              Receive GRN
            </Button>
          )}
        </div>
      ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Purchase Orders" description="Manage supplier procurement, approvals, and stock-updating goods receipts." />
      <DataTable data={pos} columns={columns} searchPlaceholder="Search PO #, supplier..." exportFilename="poeage-purchase-orders" />
    </div>
  );
}

export function GoodsReceiptsPage() {
  const grns = useLiveQuery(() => db.goodsReceipts.toArray(), []) ?? [];
  const columns: ColumnDef<GoodsReceipt>[] = [
    { key: "num", header: "GRN #", render: (g) => <span className="font-mono-num font-bold text-primary">{g.grnNumber}</span> },
    { key: "po", header: "PO #", render: (g) => <span className="font-mono-num text-xs">{g.poNumber}</span> },
    { key: "sup", header: "Supplier", render: (g) => <span className="text-xs">{g.supplierName}</span> },
    { key: "date", header: "Received", render: (g) => <span className="font-mono-num text-xs">{g.receivedDate}</span> },
    { key: "val", header: "Accepted Value", align: "right", render: (g) => <span className="font-mono-num font-bold">{formatINR(g.totalAcceptedValue)}</span> },
    { key: "status", header: "Status", render: (g) => <StatusBadge status={g.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Goods Received Notes (GRN)" description="Accepted deliveries and supplier invoice references." />
      <DataTable data={grns} columns={columns} searchPlaceholder="Search GRN #, PO #..." />
    </div>
  );
}
