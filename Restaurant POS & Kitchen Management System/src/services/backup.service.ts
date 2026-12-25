import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import * as XLSX from "xlsx";
import { BRAND } from "@/config/brand";
import { db } from "@/database/db";
import type { Bill } from "@/types";
import { formatDateTime, formatINR } from "@/lib/utils";

export interface BackupPayload {
  appId: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  recordCounts: Record<string, number>;
  tables: Record<string, unknown[]>;
}

export async function exportFullBackupJSON(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  const recordCounts: Record<string, number> = {};
  for (const table of db.tables) {
    const rows = await table.toArray();
    tables[table.name] = rows;
    recordCounts[table.name] = rows.length;
  }
  return {
    appId: "poeage-dineflow360",
    appVersion: BRAND.version,
    schemaVersion: BRAND.dbVersion,
    exportedAt: new Date().toISOString(),
    recordCounts,
    tables,
  };
}

export function validateBackupJSON(raw: unknown): { valid: boolean; error?: string; payload?: BackupPayload } {
  if (!raw || typeof raw !== "object") return { valid: false, error: "Invalid JSON object." };
  const obj = raw as Partial<BackupPayload>;
  if (obj.appId !== "poeage-dineflow360") {
    return { valid: false, error: "File is not a valid Poeage DineFlow360 backup." };
  }
  if (!obj.tables || typeof obj.tables !== "object") {
    return { valid: false, error: "Backup is missing database tables." };
  }
  return { valid: true, payload: obj as BackupPayload };
}

export async function restoreFromBackupJSON(payload: BackupPayload): Promise<void> {
  await db.transaction("rw", db.tables, async () => {
    for (const table of db.tables) {
      const rows = payload.tables[table.name];
      if (Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) await table.bulkPut(rows as never[]);
      }
    }
  });
}

export function exportToExcel(filename: string, sheetName: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
  XLSX.writeFile(wb, `${filename}.xlsx`);
}

export function exportTablePDF(
  title: string,
  subtitle: string,
  headers: string[],
  rows: (string | number)[][],
  filename: string
) {
  const doc = new jsPDF({ orientation: rows[0]?.length > 6 ? "landscape" : "portrait" });
  doc.setFontSize(15);
  doc.setTextColor(194, 65, 45);
  doc.text(title, 14, 16);
  doc.setFontSize(9);
  doc.setTextColor(100);
  doc.text(`${BRAND.demoRestaurantName} • ${subtitle}`, 14, 22);
  doc.text(`Generated: ${formatDateTime(new Date().toISOString())} (DEMO DATA)`, 14, 27);

  autoTable(doc, {
    startY: 32,
    head: [headers],
    body: rows,
    styles: { fontSize: 8, cellPadding: 2.2 },
    headStyles: { fillColor: [194, 65, 45], textColor: 255 },
  });

  doc.setFontSize(8);
  doc.setTextColor(120);
  doc.text(`Powered by ${BRAND.productShortName} — Crafted By ${BRAND.developerName}`, 14, doc.internal.pageSize.height - 8);
  doc.save(`${filename}.pdf`);
}

export function generateBillPDF(bill: Bill, restaurantName: string, address: string, format: "80mm" | "58mm" | "a4" = "80mm") {
  const doc =
    format === "a4"
      ? new jsPDF()
      : new jsPDF({
          orientation: "portrait",
          unit: "mm",
          format: [format === "58mm" ? 58 : 80, Math.max(140, 95 + bill.lines.length * 7)],
        });

  if (format === "a4") {
    doc.setFontSize(18);
    doc.setTextColor(194, 65, 45);
    doc.text(restaurantName, 14, 18);
    doc.setFontSize(9);
    doc.setTextColor(80);
    doc.text(address, 14, 24);
    doc.text(`DEMONSTRATION INVOICE • Bill #${bill.billNumber}`, 14, 32);
    doc.text(`Order #${bill.orderNumber}  |  Date: ${formatDateTime(bill.createdAt)}`, 14, 37);
    doc.text(`Type: ${bill.orderType.toUpperCase()}  ${bill.tableNumber ? `|  Table: ${bill.tableNumber}` : ""}`, 14, 42);

    autoTable(doc, {
      startY: 48,
      head: [["Item", "Qty", "Rate", "Disc", "Total"]],
      body: bill.lines.map((l) => [
        l.variationName ? `${l.itemName} (${l.variationName})` : l.itemName,
        l.quantity,
        formatINR(l.unitPrice + l.modifierPrice),
        formatINR(l.lineDiscount),
        formatINR(l.lineTotal),
      ]),
      headStyles: { fillColor: [39, 39, 42] },
    });

    const y = (doc as unknown as { lastAutoTable?: { finalY: number } }).lastAutoTable?.finalY ?? 100;
    doc.setFontSize(10);
    doc.text(`Subtotal: ${formatINR(bill.subtotal)}`, 140, y + 10);
    doc.text(`Discount: -${formatINR(bill.discountTotal)}`, 140, y + 16);
    doc.text(`Charges: ${formatINR(bill.chargeTotal)}`, 140, y + 22);
    doc.text(`Tax (Demo): ${formatINR(bill.taxTotal)}`, 140, y + 28);
    doc.setFontSize(12);
    doc.setTextColor(194, 65, 45);
    doc.text(`Grand Total: ${formatINR(bill.grandTotal)}`, 140, y + 36);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(`DEMO RECEIPT - Not a valid statutory tax invoice. Crafted By ${BRAND.developerName}.`, 14, y + 48);
  } else {
    const w = format === "58mm" ? 58 : 80;
    const cx = w / 2;
    let y = 8;
    doc.setFontSize(format === "58mm" ? 9 : 11);
    doc.text(restaurantName, cx, y, { align: "center" });
    y += 5;
    doc.setFontSize(6.5);
    doc.text(address.slice(0, 46), cx, y, { align: "center" });
    y += 4;
    doc.text("*** DEMO RECEIPT ***", cx, y, { align: "center" });
    y += 5;
    doc.text(`Bill: ${bill.billNumber}`, 4, y);
    doc.text(`${formatDateTime(bill.createdAt).slice(0, 17)}`, w - 4, y, { align: "right" });
    y += 4;
    doc.text(`Order: ${bill.orderNumber} (${bill.orderType})`, 4, y);
    if (bill.tableNumber) doc.text(`Tbl: ${bill.tableNumber}`, w - 4, y, { align: "right" });
    y += 3;
    doc.line(3, y, w - 3, y);
    y += 4;
    for (const l of bill.lines) {
      doc.text(`${l.itemName.slice(0, format === "58mm" ? 18 : 26)}`, 4, y);
      doc.text(`${l.quantity}x ${l.lineTotal.toFixed(2)}`, w - 4, y, { align: "right" });
      y += 4;
    }
    doc.line(3, y, w - 3, y);
    y += 4;
    doc.text(`Subtotal`, 4, y);
    doc.text(bill.subtotal.toFixed(2), w - 4, y, { align: "right" });
    y += 3.5;
    if (bill.discountTotal > 0) {
      doc.text(`Discount`, 4, y);
      doc.text(`-${bill.discountTotal.toFixed(2)}`, w - 4, y, { align: "right" });
      y += 3.5;
    }
    doc.text(`Tax (Demo)`, 4, y);
    doc.text(bill.taxTotal.toFixed(2), w - 4, y, { align: "right" });
    y += 4;
    doc.setFontSize(format === "58mm" ? 8.5 : 10);
    doc.text(`TOTAL`, 4, y);
    doc.text(`INR ${bill.grandTotal.toFixed(2)}`, w - 4, y, { align: "right" });
    y += 6;
    doc.setFontSize(6.5);
    doc.text(`Crafted By ${BRAND.developerName}`, cx, y, { align: "center" });
  }

  doc.save(`${bill.billNumber}-${format}.pdf`);
}
