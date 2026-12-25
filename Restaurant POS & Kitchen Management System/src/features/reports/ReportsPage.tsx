import * as React from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { Download, FileSpreadsheet, FileText } from "lucide-react";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { exportTablePDF, exportToExcel } from "@/services/backup.service";
import { PageHeader } from "@/components/common/PageHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { formatINR } from "@/lib/utils";

export function ReportsPage() {
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const data = useLiveQuery(async () => {
    const [orders, bills, payments, kots, ingredients, expenses] = await Promise.all([
      db.orders.toArray(),
      db.bills.toArray(),
      db.payments.toArray(),
      db.kots.toArray(),
      db.ingredients.toArray(),
      db.expenses.toArray(),
    ]);
    const f = (bid: string) => activeBranchId === "all" || bid === activeBranchId;
    return {
      orders: orders.filter((x) => f(x.branchId)),
      bills: bills.filter((x) => f(x.branchId)),
      payments: payments.filter((x) => f(x.branchId)),
      kots: kots.filter((x) => f(x.branchId)),
      ingredients: ingredients.filter((x) => f(x.branchId)),
      expenses: expenses.filter((x) => f(x.branchId)),
    };
  }, [activeBranchId]);

  if (!data) return null;

  const reports = [
    {
      title: "Sales Summary Report",
      desc: `${data.bills.length} issued bills • Total ${formatINR(data.bills.reduce((s, b) => s + b.grandTotal, 0))}`,
      onPDF: () =>
        exportTablePDF(
          "Sales Summary Report",
          "Poeage DineFlow360 Demonstration",
          ["Bill #", "Order #", "Date", "Type", "Subtotal", "Tax", "Total"],
          data.bills.slice(0, 80).map((b) => [b.billNumber, b.orderNumber, b.businessDate, b.orderType, b.subtotal.toFixed(2), b.taxTotal.toFixed(2), b.grandTotal.toFixed(2)]),
          "poeage-sales-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-sales-report",
          "Sales",
          data.bills.map((b) => ({ BillNumber: b.billNumber, OrderNumber: b.orderNumber, Date: b.businessDate, Type: b.orderType, Subtotal: b.subtotal, Discount: b.discountTotal, Tax: b.taxTotal, GrandTotal: b.grandTotal, Status: b.status }))
        ),
    },
    {
      title: "Order History Report",
      desc: `${data.orders.length} total orders across dine-in, takeaway, and delivery`,
      onPDF: () =>
        exportTablePDF(
          "Order History Report",
          "All recorded orders",
          ["Order #", "Date", "Type", "Customer", "Total", "Status"],
          data.orders.slice(0, 80).map((o) => [o.orderNumber, o.businessDate, o.orderType, o.customerNameSnapshot ?? "Walk-in", o.grandTotal.toFixed(2), o.status]),
          "poeage-orders-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-orders-report",
          "Orders",
          data.orders.map((o) => ({ OrderNumber: o.orderNumber, Date: o.businessDate, Type: o.orderType, Table: o.tableNumberSnapshot ?? "", Customer: o.customerNameSnapshot ?? "Walk-in", Total: o.grandTotal, Status: o.status }))
        ),
    },
    {
      title: "Kitchen KOT Summary",
      desc: `${data.kots.length} generated kitchen order tickets`,
      onPDF: () =>
        exportTablePDF(
          "Kitchen KOT Report",
          "Station routing & preparation log",
          ["KOT #", "Order #", "Station", "Priority", "Items", "Status"],
          data.kots.slice(0, 80).map((k) => [k.kotNumber, k.orderNumber, k.stationName, k.priority, k.lines.length, k.status]),
          "poeage-kitchen-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-kitchen-report",
          "KOTs",
          data.kots.map((k) => ({ KOTNumber: k.kotNumber, OrderNumber: k.orderNumber, Station: k.stationName, Priority: k.priority, Items: k.lines.length, Status: k.status }))
        ),
    },
    {
      title: "Ingredient Inventory Report",
      desc: `${data.ingredients.length} ingredients • Valuation ${formatINR(data.ingredients.reduce((s, i) => s + i.currentStock * i.standardCost, 0))}`,
      onPDF: () =>
        exportTablePDF(
          "Ingredient Inventory Report",
          "Recorded stock & standard cost",
          ["SKU", "Ingredient", "Category", "Stock", "Reorder", "Std Cost"],
          data.ingredients.slice(0, 80).map((i) => [i.sku, i.name, i.category, `${i.currentStock} ${i.baseUnit}`, `${i.reorderLevel}`, i.standardCost.toFixed(2)]),
          "poeage-inventory-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-inventory-report",
          "Inventory",
          data.ingredients.map((i) => ({ SKU: i.sku, Name: i.name, Category: i.category, Stock: i.currentStock, Unit: i.baseUnit, ReorderLevel: i.reorderLevel, StdCost: i.standardCost }))
        ),
    },
    {
      title: "Payment Collection Report",
      desc: `${data.payments.length} recorded local payments`,
      onPDF: () =>
        exportTablePDF(
          "Payment Collection Report",
          "Local demonstration receipts",
          ["Payment #", "Bill #", "Method", "Amount", "Date", "Status"],
          data.payments.slice(0, 80).map((p) => [p.paymentNumber, p.billNumber, p.method, p.amount.toFixed(2), p.paymentDate.slice(0, 10), p.status]),
          "poeage-payments-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-payments-report",
          "Payments",
          data.payments.map((p) => ({ PaymentNumber: p.paymentNumber, BillNumber: p.billNumber, Method: p.method, Amount: p.amount, Date: p.paymentDate, Status: p.status }))
        ),
    },
    {
      title: "Expense Voucher Report",
      desc: `${data.expenses.length} vouchers • Total ${formatINR(data.expenses.reduce((s, e) => s + e.amount, 0))}`,
      onPDF: () =>
        exportTablePDF(
          "Operating Expense Report",
          "Recorded expense vouchers",
          ["Voucher #", "Category", "Vendor", "Date", "Amount", "Status"],
          data.expenses.map((e) => [e.voucherNumber, e.category, e.vendor, e.date, e.amount.toFixed(2), e.status]),
          "poeage-expenses-report"
        ),
      onExcel: () =>
        exportToExcel(
          "poeage-expenses-report",
          "Expenses",
          data.expenses.map((e) => ({ Voucher: e.voucherNumber, Category: e.category, Vendor: e.vendor, Date: e.date, Amount: e.amount, Status: e.status }))
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics Export"
        description="Export real stored demonstration records to PDF (jsPDF) or Excel (.xlsx via SheetJS)."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {reports.map((r) => (
          <Card key={r.title}>
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-base">
                <FileText className="h-4 w-4 text-primary" />
                {r.title}
              </CardTitle>
              <CardDescription>{r.desc}</CardDescription>
            </CardHeader>
            <CardContent className="flex gap-2">
              <Button size="sm" variant="outline" onClick={r.onPDF} className="flex-1">
                <Download className="h-3.5 w-3.5" />
                PDF
              </Button>
              <Button size="sm" variant="outline" onClick={r.onExcel} className="flex-1">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
