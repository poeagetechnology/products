import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { toast } from "sonner";
import { CheckCircle2, Plus, Printer, RotateCcw } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { generateBillPDF } from "@/services/backup.service";
import { calculateExpectedCash } from "@/services/inventory.service";
import { PageHeader } from "@/components/common/PageHeader";
import { DataTable, type ColumnDef } from "@/components/common/DataTable";
import { StatusBadge } from "@/components/common/StatusBadge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/input";
import { formatCompactINR, formatDateTime, formatINR, todayISO, uid } from "@/lib/utils";
import type { Bill, CashierShift, ExpenseRecord, PaymentRecord, RefundRecord } from "@/types";

export function FinanceDashboardPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const data = useLiveQuery(async () => {
    const [bills, payments, refunds, expenses, supplierBills] = await Promise.all([
      db.bills.toArray(),
      db.payments.toArray(),
      db.refunds.toArray(),
      db.expenses.toArray(),
      db.supplierBills.toArray(),
    ]);
    const f = (bid: string) => activeBranchId === "all" || bid === activeBranchId;
    return {
      bills: bills.filter((x) => f(x.branchId)),
      payments: payments.filter((x) => f(x.branchId)),
      refunds: refunds.filter((x) => f(x.branchId)),
      expenses: expenses.filter((x) => f(x.branchId)),
      supplierBills: supplierBills.filter((x) => f(x.branchId)),
    };
  }, [activeBranchId]);

  if (!data) return null;
  const gross = data.bills.reduce((s, b) => s + b.subtotal, 0);
  const discounts = data.bills.reduce((s, b) => s + b.discountTotal, 0);
  const taxes = data.bills.reduce((s, b) => s + b.taxTotal, 0);
  const collections = data.payments.filter((p) => p.status === "completed").reduce((s, p) => s + p.amount, 0);
  const refundsTotal = data.refunds.reduce((s, r) => s + r.amount, 0);
  const expensesTotal = data.expenses.reduce((s, e) => s + e.amount, 0);
  const supDue = data.supplierBills.filter((b) => b.status !== "paid").reduce((s, b) => s + (b.amount - b.paidAmount), 0);
  const netSales = gross - discounts;

  const cards = [
    { label: "Gross Sales", val: formatCompactINR(gross), sub: `${data.bills.length} issued bills` },
    { label: "Discounts Applied", val: formatCompactINR(discounts), sub: "Validated offers & manual" },
    { label: "Net Sales (Excl. Tax)", val: formatCompactINR(netSales), sub: "Gross minus discounts" },
    { label: "Tax Recorded (Demo)", val: formatCompactINR(taxes), sub: "Separate GST components" },
    { label: "Collections Recorded", val: formatCompactINR(collections), sub: "Local demo receipts" },
    { label: "Customer Refunds", val: formatCompactINR(refundsTotal), sub: `${data.refunds.length} record(s)` },
    { label: "Operating Expenses", val: formatCompactINR(expensesTotal), sub: `${data.expenses.length} vouchers` },
    { label: "Supplier Balance Due", val: formatCompactINR(supDue), sub: "Unpaid supplier bills" },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Finance Dashboard"
        description="Distinct view of sales revenue, taxes, recorded collections, refunds, operating expenses, and payables (Demo Accounting)."
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        {cards.map((c) => (
          <Card key={c.label}>
            <CardContent className="p-4">
              <div className="text-xs text-muted-foreground">{c.label}</div>
              <div className="mt-1.5 font-mono-num text-2xl font-bold text-foreground">{c.val}</div>
              <div className="mt-1 text-[11px] text-muted-foreground">{c.sub}</div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BillsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const bills = useLiveQuery(
    () => db.bills.orderBy("createdAt").reverse().toArray().then((r) => r.filter((b) => activeBranchId === "all" || b.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];
  const settings = useLiveQuery(() => db.settings.get("global"), []);

  const columns: ColumnDef<Bill>[] = [
    { key: "num", header: "Bill #", sortable: true, sortValue: (b) => b.billNumber, render: (b) => <span className="font-mono-num font-bold text-primary">{b.billNumber}</span>, exportValue: (b) => b.billNumber },
    { key: "ord", header: "Order #", render: (b) => <span className="font-mono-num text-xs">{b.orderNumber}</span>, exportValue: (b) => b.orderNumber },
    { key: "cust", header: "Customer", render: (b) => <span className="text-xs">{b.customerName ?? "Walk-in"}</span> },
    { key: "tax", header: "Tax (Demo)", align: "right", render: (b) => <span className="font-mono-num text-xs">{formatINR(b.taxTotal)}</span>, exportValue: (b) => b.taxTotal },
    { key: "total", header: "Grand Total", align: "right", sortable: true, sortValue: (b) => b.grandTotal, render: (b) => <span className="font-mono-num font-bold">{formatINR(b.grandTotal)}</span>, exportValue: (b) => b.grandTotal },
    { key: "date", header: "Issued At", render: (b) => <span className="text-xs text-muted-foreground">{formatDateTime(b.createdAt)}</span> },
    { key: "status", header: "Status", render: (b) => <StatusBadge status={b.status} /> },
    {
      key: "print",
      header: "Receipt PDF",
      align: "right",
      render: (b) => (
        <div className="flex justify-end gap-1">
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => generateBillPDF(b, settings?.restaurantName ?? "Poeage Spice & Stone", settings?.restaurantAddress ?? "Salem, TN", "80mm")}>
            <Printer className="h-3 w-3" />80mm
          </Button>
          <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => generateBillPDF(b, settings?.restaurantName ?? "Poeage Spice & Stone", settings?.restaurantAddress ?? "Salem, TN", "a4")}>
            A4
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Sales Bills & Receipts" description="Download thermal (58mm/80mm) or A4 demonstration PDF invoices." />
      <DataTable data={bills} columns={columns} searchPlaceholder="Search bill #, order #, customer..." exportFilename="poeage-bills" />
    </div>
  );
}

export function PaymentsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const payments = useLiveQuery(
    () => db.payments.orderBy("paymentDate").reverse().toArray().then((r) => r.filter((p) => activeBranchId === "all" || p.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];

  const columns: ColumnDef<PaymentRecord>[] = [
    { key: "num", header: "Payment #", render: (p) => <span className="font-mono-num font-semibold text-primary">{p.paymentNumber}</span>, exportValue: (p) => p.paymentNumber },
    { key: "bill", header: "Bill #", render: (p) => <span className="font-mono-num text-xs">{p.billNumber}</span>, exportValue: (p) => p.billNumber },
    { key: "method", header: "Method (Demo)", render: (p) => <span className="text-xs capitalize">{p.method.replace(/_/g, " ")}</span>, exportValue: (p) => p.method },
    { key: "amt", header: "Amount", align: "right", sortable: true, sortValue: (p) => p.amount, render: (p) => <span className="font-mono-num font-bold">{formatINR(p.amount)}</span>, exportValue: (p) => p.amount },
    { key: "ref", header: "Reference", render: (p) => <span className="font-mono-num text-xs text-muted-foreground">{p.referenceNo ?? "—"}</span> },
    { key: "date", header: "Date", render: (p) => <span className="text-xs text-muted-foreground">{formatDateTime(p.paymentDate)}</span> },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Payment Records" description="All recorded local cash, UPI reference, and card reference allocations." />
      <DataTable data={payments} columns={columns} searchPlaceholder="Search payment #, bill #, ref..." exportFilename="poeage-payments" />
    </div>
  );
}

export function RefundsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const activeUserName = useAppStore((s) => s.activeUserName);
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ billId: "", amount: 0, reason: "" });

  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const bills = useLiveQuery(() => db.bills.toArray(), []) ?? [];

  const handleSave = async () => {
    const bill = bills.find((b) => b.id === form.billId);
    if (!bill) return toast.error("Select an original bill.");
    if (form.amount <= 0 || form.amount > bill.grandTotal - bill.refundedAmount) {
      return toast.error("Refund amount exceeds refundable balance.");
    }
    const now = new Date().toISOString();
    await db.refunds.put({
      id: uid("ref"),
      refundNumber: `RFD-${String(refunds.length + 1).padStart(3, "0")}`,
      billId: bill.id,
      billNumber: bill.billNumber,
      branchId,
      amount: Number(form.amount),
      method: "cash",
      reason: form.reason || "Customer adjustment",
      requestedBy: activeUserName,
      approvedBy: activeUserName,
      status: "processed",
      createdAt: now,
      updatedAt: now,
    });
    await db.bills.update(bill.id, {
      refundedAmount: bill.refundedAmount + Number(form.amount),
      status: bill.refundedAmount + Number(form.amount) >= bill.grandTotal ? "refunded" : "partially_refunded",
      updatedAt: now,
    });
    toast.success("Refund recorded locally.");
    setOpen(false);
  };

  const columns: ColumnDef<RefundRecord>[] = [
    { key: "num", header: "Refund #", render: (r) => <span className="font-mono-num font-bold text-destructive">{r.refundNumber}</span> },
    { key: "bill", header: "Original Bill", render: (r) => <span className="font-mono-num text-xs">{r.billNumber}</span> },
    { key: "amt", header: "Amount", align: "right", render: (r) => <span className="font-mono-num font-bold">{formatINR(r.amount)}</span> },
    { key: "reason", header: "Reason", render: (r) => <span className="text-xs">{r.reason}</span> },
    { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Refunds & Adjustments"
        description="Controlled customer refunds linked to original bills."
        actions={<Button onClick={() => setOpen(true)}><RotateCcw className="h-4 w-4" />Record Refund</Button>}
      />
      <DataTable data={refunds} columns={columns} searchPlaceholder="Search refunds..." />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Record Local Refund</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Original Bill</Label>
              <Select value={form.billId} onChange={(e) => setForm({ ...form, billId: e.target.value })}>
                <option value="">Select bill...</option>
                {bills.slice(0, 40).map((b) => <option key={b.id} value={b.id}>{b.billNumber} ({formatINR(b.grandTotal)})</option>)}
              </Select>
            </div>
            <div><Label>Refund Amount (₹)</Label><Input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
            <div><Label>Reason</Label><Input value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Reason for refund..." /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleSave}>Process Refund</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ExpensesPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const [open, setOpen] = React.useState(false);
  const [form, setForm] = React.useState({ category: "Electricity", vendor: "", description: "", amount: 1500 });

  const expenses = useLiveQuery(
    () => db.expenses.orderBy("date").reverse().toArray().then((r) => r.filter((e) => activeBranchId === "all" || e.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];

  const handleSave = async () => {
    if (!form.vendor.trim() || form.amount <= 0) return toast.error("Enter valid vendor and amount.");
    const now = new Date().toISOString();
    await db.expenses.put({
      id: uid("exp"),
      voucherNumber: `EXP-${String(900 + expenses.length + 1)}`,
      branchId,
      category: form.category,
      date: todayISO(),
      vendor: form.vendor.trim(),
      description: form.description || form.category,
      amount: Number(form.amount),
      paymentMethod: "cash",
      status: "paid",
      createdAt: now,
      updatedAt: now,
    });
    toast.success("Expense voucher recorded.");
    setOpen(false);
  };

  const columns: ColumnDef<ExpenseRecord>[] = [
    { key: "v", header: "Voucher #", render: (e) => <span className="font-mono-num font-semibold">{e.voucherNumber}</span> },
    { key: "cat", header: "Category", render: (e) => <span className="text-xs font-medium">{e.category}</span> },
    { key: "vendor", header: "Vendor", render: (e) => <span className="text-xs">{e.vendor}</span> },
    { key: "date", header: "Date", render: (e) => <span className="font-mono-num text-xs">{e.date}</span> },
    { key: "amt", header: "Amount", align: "right", sortable: true, sortValue: (e) => e.amount, render: (e) => <span className="font-mono-num font-bold">{formatINR(e.amount)}</span> },
    { key: "status", header: "Status", render: (e) => <StatusBadge status={e.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Restaurant Expense Vouchers"
        description="Track utilities, fuel, maintenance, rent, and operational petty cash."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Add Expense</Button>}
      />
      <DataTable data={expenses} columns={columns} searchPlaceholder="Search vouchers..." exportFilename="poeage-expenses" />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader><DialogTitle>Record Expense Voucher</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label>Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {["Electricity", "Cooking Fuel (LPG)", "Packaging Supplies", "Kitchen Maintenance", "Rent", "Internet", "Marketing", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div><Label>Vendor</Label><Input value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} /></div>
            <div><Label>Description</Label><Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
            <div><Label>Amount (₹)</Label><Input type="number" min={1} value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={handleSave}>Save Voucher</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function ShiftsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const shifts = useLiveQuery(
    () => db.cashierShifts.toArray().then((r) => r.filter((s) => activeBranchId === "all" || s.branchId === activeBranchId)),
    [activeBranchId]
  ) ?? [];
  const [closingShift, setClosingShift] = React.useState<CashierShift | null>(null);
  const [countedCash, setCountedCash] = React.useState<string>("");

  const handleCloseShift = async () => {
    if (!closingShift) return;
    const additions = closingShift.cashMovements.filter((m) => m.type === "addition").reduce((s, m) => s + m.amount, 0);
    const withdrawals = closingShift.cashMovements.filter((m) => m.type === "withdrawal").reduce((s, m) => s + m.amount, 0);
    const expected = calculateExpectedCash(closingShift.openingCash, closingShift.cashReceipts, additions, closingShift.cashRefunds, withdrawals);
    const counted = Number(countedCash || expected);
    const variance = Number((counted - expected).toFixed(2));
    await db.cashierShifts.update(closingShift.id, {
      expectedCash: expected,
      countedCash: counted,
      variance,
      closingTime: new Date().toISOString(),
      status: "closed",
      updatedAt: new Date().toISOString(),
    });
    toast.success(`Shift ${closingShift.shiftNumber} closed. Variance: ${formatINR(variance)}`);
    setClosingShift(null);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Cashier Shifts & Reconciliation" description="Open cash floats, expected physical cash, non-cash collections, and variance closing." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {shifts.map((s) => (
          <Card key={s.id} className={s.status === "open" ? "border-[#15803D]/40" : ""}>
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="font-mono-num text-base">{s.shiftNumber}</CardTitle>
                <StatusBadge status={s.status} />
              </div>
              <p className="text-xs text-muted-foreground">{s.cashierName} • {s.businessDate}</p>
            </CardHeader>
            <CardContent className="space-y-1.5 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Opening Cash</span><span className="font-mono-num">{formatINR(s.openingCash)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Cash Receipts</span><span className="font-mono-num">{formatINR(s.cashReceipts)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Non-Cash (UPI/Card)</span><span className="font-mono-num">{formatINR(s.nonCashTotal)}</span></div>
              <div className="flex justify-between border-t border-border pt-1.5 font-bold"><span>Expected Cash</span><span className="font-mono-num text-primary">{formatINR(s.expectedCash)}</span></div>
              {s.countedCash !== undefined && (
                <div className="flex justify-between"><span>Counted / Variance</span><span className="font-mono-num">{formatINR(s.countedCash)} ({formatINR(s.variance ?? 0)})</span></div>
              )}
              {s.status === "open" && (
                <Button size="sm" className="w-full mt-2" onClick={() => { setClosingShift(s); setCountedCash(String(s.expectedCash)); }}>
                  Close &amp; Reconcile Shift
                </Button>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={!!closingShift} onOpenChange={(o) => !o && setClosingShift(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader><DialogTitle>Close Shift {closingShift?.shiftNumber}</DialogTitle></DialogHeader>
          {closingShift && (
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span>Expected Physical Cash</span><span className="font-mono-num font-bold">{formatINR(closingShift.expectedCash)}</span></div>
              <div>
                <Label>Counted Closing Cash (₹)</Label>
                <Input type="number" value={countedCash} onChange={(e) => setCountedCash(e.target.value)} />
              </div>
              <div className="text-xs text-muted-foreground">
                Variance: <span className="font-mono-num font-semibold">{formatINR(Number(countedCash || 0) - closingShift.expectedCash)}</span>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setClosingShift(null)}>Cancel</Button>
            <Button onClick={handleCloseShift}>Confirm Closure</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function DailyClosingPage() {
  const today = todayISO();
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const branchId = activeBranchId === "all" ? "br_salem" : activeBranchId;
  const activeUserName = useAppStore((s) => s.activeUserName);

  const summary = useLiveQuery(async () => {
    const [orders, bills, shifts, closings] = await Promise.all([
      db.orders.where("businessDate").equals(today).toArray(),
      db.bills.where("businessDate").equals(today).toArray(),
      db.cashierShifts.where("businessDate").equals(today).toArray(),
      db.dailyClosings.toArray(),
    ]);
    return {
      openOrders: orders.filter((o) => !["paid", "closed", "cancelled"].includes(o.status)).length,
      unpaidBills: bills.filter((b) => b.status === "issued" || b.status === "partially_paid").length,
      openShifts: shifts.filter((s) => s.status === "open").length,
      netSales: orders.filter((o) => o.status !== "cancelled").reduce((s, o) => s + o.grandTotal, 0),
      closings,
    };
  }, [today]);

  const handleCloseDay = async () => {
    const now = new Date().toISOString();
    await db.dailyClosings.put({
      id: uid("dc"),
      branchId,
      businessDate: today,
      grossSales: summary?.netSales ?? 0,
      discounts: 0,
      netSales: summary?.netSales ?? 0,
      taxTotal: 0,
      collections: summary?.netSales ?? 0,
      refunds: 0,
      openOrdersCount: summary?.openOrders ?? 0,
      unpaidBillsCount: summary?.unpaidBills ?? 0,
      activeShiftsCount: summary?.openShifts ?? 0,
      closedBy: activeUserName,
      status: "closed",
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Business date ${today} closing record saved.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Daily Sales & Business Date Closing"
        description={`Review unresolved items before closing business date ${today}.`}
        actions={<Button onClick={handleCloseDay}><CheckCircle2 className="h-4 w-4" />Save Daily Closing</Button>}
      />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Today's Net Sales</div><div className="mt-1 font-mono-num text-2xl font-bold text-primary">{formatINR(summary?.netSales ?? 0)}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Open Orders</div><div className="mt-1 font-mono-num text-2xl font-bold">{summary?.openOrders ?? 0}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Unpaid Bills</div><div className="mt-1 font-mono-num text-2xl font-bold">{summary?.unpaidBills ?? 0}</div></CardContent></Card>
        <Card><CardContent className="p-4"><div className="text-xs text-muted-foreground">Active Shifts</div><div className="mt-1 font-mono-num text-2xl font-bold">{summary?.openShifts ?? 0}</div></CardContent></Card>
      </div>
    </div>
  );
}
