import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { Building2, Check, Plus, Star, X } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input, Label } from "@/components/ui/input";
import { formatDateTime, formatINR, uid } from "@/lib/utils";
import type { ApprovalRequest, Customer, Employee, OfferCoupon, Order, PayrollRecord } from "@/types";

export function TakeawayPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const orders = useLiveQuery(
    () =>
      db.orders
        .toArray()
        .then((r) =>
          r.filter((o) => (activeBranchId === "all" || o.branchId === activeBranchId) && (o.orderType === "takeaway" || o.orderType === "pickup"))
        ),
    [activeBranchId]
  ) ?? [];

  const columns: ColumnDef<Order>[] = [
    { key: "num", header: "Order #", render: (o) => <span className="font-mono-num font-bold text-primary">{o.orderNumber}</span> },
    { key: "cust", header: "Customer", render: (o) => <span className="text-xs font-medium">{o.customerNameSnapshot ?? "Counter Guest"}</span> },
    { key: "items", header: "Items", align: "center", render: (o) => <span className="font-mono-num text-xs">{o.lines.length}</span> },
    { key: "total", header: "Total", align: "right", render: (o) => <span className="font-mono-num font-bold">{formatINR(o.grandTotal)}</span> },
    { key: "pack", header: "Packing", render: (o) => <StatusBadge status={o.packingStatus ?? "pending"} /> },
    { key: "status", header: "Order Status", render: (o) => <StatusBadge status={o.status} /> },
    {
      key: "act",
      header: "Action",
      align: "right",
      render: (o) =>
        o.packingStatus !== "picked_up" ? (
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.orders.update(o.id, { packingStatus: o.packingStatus === "packed" ? "picked_up" : "packed" })}>
            {o.packingStatus === "packed" ? "Mark Picked Up" : "Mark Packed"}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Done</span>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Takeaway & Pickup Orders" description="Track counter takeaway packing, ready queue, and pickup handovers (no external SMS sent)." />
      <DataTable data={orders} columns={columns} searchPlaceholder="Search takeaway orders..." exportFilename="poeage-takeaway" />
    </div>
  );
}

export function DeliveryPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const orders = useLiveQuery(
    () => db.orders.toArray().then((r) => r.filter((o) => (activeBranchId === "all" || o.branchId === activeBranchId) && o.orderType === "delivery")),
    [activeBranchId]
  ) ?? [];
  const zones = useLiveQuery(() => db.deliveryZones.toArray(), []) ?? [];

  const columns: ColumnDef<Order>[] = [
    { key: "num", header: "Order #", render: (o) => <span className="font-mono-num font-bold text-primary">{o.orderNumber}</span> },
    { key: "addr", header: "Address (Fictional Demo)", render: (o) => <span className="text-xs">{o.deliveryAddress ?? "—"}</span> },
    { key: "total", header: "Total", align: "right", render: (o) => <span className="font-mono-num font-bold">{formatINR(o.grandTotal)}</span> },
    { key: "del", header: "Delivery Status", render: (o) => <StatusBadge status={o.deliveryStatus ?? "assigned"} /> },
    {
      key: "act",
      header: "Record Status",
      align: "right",
      render: (o) =>
        o.deliveryStatus !== "delivered" ? (
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.orders.update(o.id, { deliveryStatus: o.deliveryStatus === "dispatched" ? "delivered" : "dispatched" })}>
            {o.deliveryStatus === "dispatched" ? "Mark Delivered" : "Mark Dispatched"}
          </Button>
        ) : (
          <span className="text-xs text-muted-foreground">Recorded</span>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Delivery Order Records" description="Manual local delivery dispatch records (no live GPS tracking or third-party API sync)." />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {zones.slice(0, 3).map((z) => (
          <Card key={z.id}><CardContent className="p-3 text-xs flex justify-between items-center"><div><div className="font-semibold">{z.name}</div><div className="text-muted-foreground">Est. {z.estimatedMinutes} min • Min {formatINR(z.minOrderAmount)}</div></div><Badge variant="outline" className="font-mono-num">{formatINR(z.charge)}</Badge></CardContent></Card>
        ))}
      </div>
      <DataTable data={orders} columns={columns} searchPlaceholder="Search delivery orders..." exportFilename="poeage-delivery" />
    </div>
  );
}

export function CustomersPage() {
  const [open, setOpen] = React.useState(false);
  const [name, setName] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];

  const addCust = async () => {
    if (!name.trim() || !phone.trim()) return toast.error("Name and phone required.");
    const now = new Date().toISOString();
    await db.customers.put({
      id: uid("cust"),
      customerCode: `CUS-${String(customers.length + 1).padStart(4, "0")}`,
      name: name.trim(),
      phone: phone.trim(),
      email: `${name.trim().toLowerCase().replace(/\s+/g, ".")}@mail.demo`,
      preferredBranchId: "br_salem",
      loyaltyTier: "Bronze",
      totalVisits: 0,
      totalSpent: 0,
      loyaltyPoints: 0,
      status: "active",
      createdAt: now,
      updatedAt: now,
    });
    setName("");
    setPhone("");
    setOpen(false);
    toast.success("Customer added.");
  };

  const columns: ColumnDef<Customer>[] = [
    { key: "code", header: "Code", render: (c) => <span className="font-mono-num text-xs text-muted-foreground">{c.customerCode}</span> },
    { key: "name", header: "Customer", sortable: true, sortValue: (c) => c.name, render: (c) => <div><div className="font-semibold">{c.name}</div><div className="text-[11px] text-muted-foreground">{c.phone}</div></div> },
    { key: "tier", header: "Tier", render: (c) => <Badge variant={c.loyaltyTier === "Platinum" ? "default" : c.loyaltyTier === "Gold" ? "warning" : "outline"}>{c.loyaltyTier}</Badge> },
    { key: "visits", header: "Visits", align: "center", render: (c) => <span className="font-mono-num text-xs">{c.totalVisits}</span> },
    { key: "spent", header: "Total Spent", align: "right", sortable: true, sortValue: (c) => c.totalSpent, render: (c) => <span className="font-mono-num font-bold">{formatINR(c.totalSpent)}</span> },
    { key: "pts", header: "Points", align: "right", render: (c) => <span className="font-mono-num font-semibold text-primary">{c.loyaltyPoints}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Directory" description="Fictional CRM profiles, visit history, and loyalty balances." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Customer</Button>} />
      <DataTable data={customers} columns={columns} searchPlaceholder="Search name, phone, code..." exportFilename="poeage-customers" />
      {open && (
        <Card className="max-w-md p-4 space-y-3">
          <div className="font-semibold text-sm">New Customer</div>
          <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label>Phone (Demo)</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div className="flex gap-2 justify-end"><Button variant="outline" size="sm" onClick={() => setOpen(false)}>Cancel</Button><Button size="sm" onClick={addCust}>Save</Button></div>
        </Card>
      )}
    </div>
  );
}

export function LoyaltyFeedbackPage() {
  const feedback = useLiveQuery(() => db.feedback.toArray(), []) ?? [];
  const txs = useLiveQuery(() => db.loyaltyTransactions.orderBy("createdAt").reverse().limit(30).toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Loyalty Program & Guest Feedback" description="Earned/redeemed point ledger and internal demo feedback reviews." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle className="text-base">Recent Loyalty Transactions</CardTitle></CardHeader>
          <CardContent className="space-y-2 max-h-[380px] overflow-y-auto">
            {txs.map((t) => (
              <div key={t.id} className="flex items-center justify-between border-b border-border/60 py-2 text-xs last:border-0">
                <div><div className="font-semibold">{t.customerName}</div><div className="text-muted-foreground">{t.description}</div></div>
                <span className="font-mono-num font-bold text-[#15803D]">+{t.points} pts</span>
              </div>
            ))}
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle className="text-base">Guest Feedback (Internal Demo)</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 max-h-[380px] overflow-y-auto">
            {feedback.map((f) => (
              <div key={f.id} className="rounded-lg border border-border p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{f.customerName ?? "Anonymous"}</span>
                  <span className="inline-flex items-center gap-0.5 text-amber-500 font-bold"><Star className="h-3 w-3 fill-current" />{f.rating}/5</span>
                </div>
                <p className="text-muted-foreground">{f.comments}</p>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function StaffPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const employees = useLiveQuery(
    () => db.employees.toArray().then((r) => r.filter((e) => activeBranchId === "all" || e.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];

  const columns: ColumnDef<Employee>[] = [
    { key: "code", header: "ID", render: (e) => <span className="font-mono-num text-xs text-muted-foreground">{e.employeeCode}</span> },
    { key: "name", header: "Employee", sortable: true, sortValue: (e) => e.name, render: (e) => <div><div className="font-semibold">{e.name}</div><div className="text-[11px] text-muted-foreground">{e.designation}</div></div> },
    { key: "dept", header: "Department", render: (e) => <Badge variant="outline">{e.department}</Badge> },
    { key: "shift", header: "Shift", render: (e) => <span className="text-xs">{e.shiftName}</span> },
    { key: "salary", header: "Monthly Salary", align: "right", render: (e) => <span className="font-mono-num text-xs font-semibold">{formatINR(e.monthlySalary)}</span> },
    { key: "status", header: "Status", render: (e) => <StatusBadge status={e.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Employee Directory & Shifts" description="Staff assignments across service, kitchen, cashier, and management." />
      <DataTable data={employees} columns={columns} searchPlaceholder="Search staff, designation, department..." exportFilename="poeage-staff" />
    </div>
  );
}

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray(), []) ?? [];
  const columns: ColumnDef<PayrollRecord>[] = [
    { key: "emp", header: "Employee", render: (p) => <span className="font-semibold">{p.employeeName}</span> },
    { key: "mo", header: "Month", render: (p) => <span className="font-mono-num text-xs">{p.month}</span> },
    { key: "basic", header: "Basic Pay", align: "right", render: (p) => <span className="font-mono-num text-xs">{formatINR(p.basicPay)}</span> },
    { key: "gross", header: "Gross", align: "right", render: (p) => <span className="font-mono-num text-xs">{formatINR(p.grossPay)}</span> },
    { key: "ded", header: "Deductions", align: "right", render: (p) => <span className="font-mono-num text-xs text-destructive">-{formatINR(p.deductions)}</span> },
    { key: "net", header: "Net Pay", align: "right", render: (p) => <span className="font-mono-num font-bold text-primary">{formatINR(p.netPay)}</span> },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    {
      key: "act",
      header: "Action",
      align: "right",
      render: (p) => p.status === "draft" ? (
        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => db.payroll.update(p.id, { status: "approved" })}>Approve</Button>
      ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Payroll Management (Demo)" description="Configurable earnings, deductions, and local approval records." />
      <DataTable data={payroll} columns={columns} searchPlaceholder="Search employee..." exportFilename="poeage-payroll" />
    </div>
  );
}

export function MarketingPage() {
  const offers = useLiveQuery(() => db.offers.toArray(), []) ?? [];
  const columns: ColumnDef<OfferCoupon>[] = [
    { key: "code", header: "Coupon Code", render: (o) => <Badge variant="default" className="font-mono-num">{o.code}</Badge> },
    { key: "name", header: "Offer Name", render: (o) => <span className="font-semibold">{o.name}</span> },
    { key: "val", header: "Discount", render: (o) => <span className="font-mono-num font-bold">{o.type === "percentage" ? `${o.value}%` : formatINR(o.value)}</span> },
    { key: "min", header: "Min Order", align: "right", render: (o) => <span className="font-mono-num text-xs">{formatINR(o.minOrderValue)}</span> },
    { key: "used", header: "Usage", align: "center", render: (o) => <span className="font-mono-num text-xs">{o.usedCount} / {o.usageLimit}</span> },
    { key: "status", header: "Status", render: (o) => <StatusBadge status={o.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Offers, Coupons & Campaigns" description="Validated discount codes consumed directly inside the POS terminal." />
      <DataTable data={offers} columns={columns} searchPlaceholder="Search offers..." />
    </div>
  );
}

export function BranchesPage() {
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const orders = useLiveQuery(() => db.orders.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Restaurant Branches" description="Multi-branch configuration demonstrated inside local IndexedDB storage." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {branches.map((b) => {
          const brOrders = orders.filter((o) => o.branchId === b.id && o.status !== "cancelled");
          const brSales = brOrders.reduce((s, o) => s + o.grandTotal, 0);
          return (
            <Card key={b.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base"><Building2 className="h-4 w-4 text-primary" />{b.name}</CardTitle>
                  <StatusBadge status={b.status} />
                </div>
                <p className="text-xs text-muted-foreground">{b.code} • {b.city}</p>
              </CardHeader>
              <CardContent className="space-y-1.5 text-xs">
                <div className="text-muted-foreground">{b.address}</div>
                <div className="flex justify-between pt-2 border-t border-border"><span>Manager</span><span className="font-medium">{b.managerName}</span></div>
                <div className="flex justify-between"><span>Hours</span><span>{b.businessHours}</span></div>
                <div className="flex justify-between"><span>Seating</span><span className="font-mono-num">{b.seatingCapacity} seats</span></div>
                <div className="flex justify-between font-bold text-primary pt-1"><span>Recorded Sales</span><span className="font-mono-num">{formatINR(brSales)}</span></div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function ApprovalsPage() {
  const activeUserName = useAppStore((s) => s.activeUserName);
  const approvals = useLiveQuery(() => db.approvals.toArray(), []) ?? [];
  const decide = async (a: ApprovalRequest, status: "approved" | "rejected") => {
    await db.approvals.update(a.id, { status, approver: activeUserName, decidedAt: new Date().toISOString() });
    toast.success(`${a.requestNumber} ${status}.`);
  };
  const columns: ColumnDef<ApprovalRequest>[] = [
    { key: "num", header: "Req #", render: (a) => <span className="font-mono-num font-bold text-primary">{a.requestNumber}</span> },
    { key: "mod", header: "Module", render: (a) => <Badge variant="outline" className="capitalize">{a.category.replace("_", " ")}</Badge> },
    { key: "src", header: "Source / Reason", render: (a) => <div><div className="font-semibold text-xs">{a.sourceLabel}</div><div className="text-[11px] text-muted-foreground">{a.reason}</div></div> },
    { key: "amt", header: "Amount", align: "right", render: (a) => <span className="font-mono-num text-xs font-bold">{a.requestedAmount ? formatINR(a.requestedAmount) : "—"}</span> },
    { key: "date", header: "Requested", render: (a) => <span className="text-xs text-muted-foreground">{formatDateTime(a.createdAt)}</span> },
    { key: "status", header: "Status", render: (a) => <StatusBadge status={a.status} /> },
    {
      key: "act",
      header: "Decision",
      align: "right",
      render: (a) =>
        a.status === "pending" ? (
          <div className="flex justify-end gap-1">
            <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => decide(a, "approved")}><Check className="h-3 w-3" />Approve</Button>
            <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive" onClick={() => decide(a, "rejected")}><X className="h-3 w-3" />Reject</Button>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">{a.approver ?? "Reviewed"}</span>
        ),
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Tasks & Approvals Center" description="Review discount, cancellation, wastage, and purchase order requests." />
      <DataTable data={approvals} columns={columns} searchPlaceholder="Search approval requests..." />
    </div>
  );
}
