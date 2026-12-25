import { BRAND } from '@/config/branding';
import { db } from '@/database/db';

export interface BackupPayload {
  appName: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, any[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, any[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  return {
    appName: BRAND.productName,
    appVersion: BRAND.version,
    schemaVersion: BRAND.schemaVersion,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  errors: string[];
  summary: Array<{ table: string; count: number }>;
  payload?: BackupPayload;
} {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Backup file is not a valid JSON object.'], summary: [] };
  }
  const obj = raw as Record<string, any>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BRAND.schemaVersion) {
    errors.push('Unsupported or missing schemaVersion.');
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    errors.push('Missing "tables" object in backup payload.');
  }

  const summary: Array<{ table: string; count: number }> = [];
  if (obj.tables && typeof obj.tables === 'object') {
    const validTableNames = new Set(db.tables.map((t) => t.name));
    for (const [name, rows] of Object.entries(obj.tables)) {
      if (!validTableNames.has(name)) continue;
      if (!Array.isArray(rows)) {
        errors.push(`Table "${name}" is not an array.`);
        continue;
      }
      summary.push({ table: name, count: rows.length });
    }
    if (summary.length === 0) {
      errors.push('No recognized database tables found in backup.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    summary,
    payload: errors.length === 0 ? (obj as BackupPayload) : undefined,
  };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const check = validateBackupPayload(payload);
  if (!check.valid) {
    throw new Error(`Invalid backup: ${check.errors.join(' ')}`);
  }
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = payload.tables[table.name];
      if (Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows);
        }
      }
    }
  });
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function exportRowsToCsv(
  rows: Record<string, any>[],
  filename: string,
  headers?: Array<{ key: string; label: string }>
): void {
  if (rows.length === 0) return;
  const cols = headers ?? Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  const escape = (v: any) => {
    const s = String(v ?? '');
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const csv = [
    cols.map((c) => escape(c.label)).join(','),
    ...rows.map((r) => cols.map((c) => escape(r[c.key])).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportRowsToExcel(
  rows: Record<string, any>[],
  sheetName: string,
  filename: string,
  headers?: Array<{ key: string; label: string }>
): Promise<void> {
  if (rows.length === 0) return;
  const ExcelJS = (await import('exceljs')).default;
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND.companyName;
  const ws = wb.addWorksheet(sheetName.slice(0, 31));
  const cols = headers ?? Object.keys(rows[0]).map((k) => ({ key: k, label: k }));
  ws.columns = cols.map((c) => ({ header: c.label, key: c.key, width: Math.max(14, c.label.length + 4) }));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF202831' } };
  rows.forEach((r) => ws.addRow(r));
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function exportDocumentToPdf(params: {
  title: string;
  subtitle?: string;
  reference?: string;
  meta?: Array<[string, string]>;
  columns: string[];
  rows: Array<Array<string | number>>;
  totals?: Array<[string, string]>;
  filename: string;
}): Promise<void> {
  const { jsPDF } = await import('jspdf');
  const autoTable = (await import('jspdf-autotable')).default;
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header bar
  doc.setFillColor(32, 40, 49);
  doc.rect(0, 0, pageWidth, 68, 'F');
  doc.setTextColor(244, 183, 64);
  doc.setFontSize(15);
  doc.setFont('helvetica', 'bold');
  doc.text(BRAND.productName, 40, 30);
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text(params.subtitle || 'Poeage Cabs & Fleet Services — Demo', 40, 46);
  if (params.reference) {
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.text(params.reference, pageWidth - 40, 30, { align: 'right' });
  }
  doc.setFontSize(8);
  doc.setTextColor(200, 210, 220);
  doc.text(BRAND.watermarkText, pageWidth - 40, 46, { align: 'right' });

  let y = 94;
  doc.setTextColor(33, 43, 56);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text(params.title, 40, y);
  y += 18;

  if (params.meta && params.meta.length > 0) {
    doc.setFontSize(9);
    params.meta.forEach(([k, v], idx) => {
      const colX = idx % 2 === 0 ? 40 : pageWidth / 2 + 10;
      const rowY = y + Math.floor(idx / 2) * 15;
      doc.setFont('helvetica', 'bold');
      doc.text(`${k}: `, colX, rowY);
      doc.setFont('helvetica', 'normal');
      doc.text(v, colX + 95, rowY);
    });
    y += Math.ceil(params.meta.length / 2) * 15 + 12;
  }

  autoTable(doc, {
    startY: y,
    head: [params.columns],
    body: params.rows,
    styles: { fontSize: 8.5, cellPadding: 5 },
    headStyles: { fillColor: [217, 119, 6], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [244, 246, 249] },
    margin: { left: 40, right: 40 },
  });

  const finalY = (doc as any).lastAutoTable?.finalY ?? y + 60;
  if (params.totals && params.totals.length > 0) {
    let ty = finalY + 18;
    params.totals.forEach(([label, val]) => {
      doc.setFontSize(9.5);
      doc.setFont('helvetica', label.toLowerCase().includes('total') ? 'bold' : 'normal');
      doc.text(label, pageWidth - 200, ty);
      doc.text(val, pageWidth - 40, ty, { align: 'right' });
      ty += 15;
    });
  }

  const pageHeight = doc.internal.pageSize.getHeight();
  doc.setFontSize(8);
  doc.setTextColor(120, 130, 145);
  doc.text(`Powered by ${BRAND.companyName} (${BRAND.companyUrl}) — ${BRAND.demoNotice}`, 40, pageHeight - 24);

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`);
}
