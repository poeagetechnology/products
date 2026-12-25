import { useLiveQuery } from 'dexie-react-hooks';
import { BarChart3, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { useState } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { db } from '../../database/db';
import { computeInventoryBalances } from '../../services/business/calculations';
import { exportToCsv, exportToExcel, exportToPdf, type ExportColumn } from '../../services/export/exportService';
import { formatINR } from '../../utils/format';

type DatasetKey = 'sites' | 'labour' | 'attendance' | 'wages' | 'inventory' | 'po' | 'expenses' | 'issues' | 'quality';

const DATASETS: Array<{ key: DatasetKey; label: string; desc: string }> = [
  { key: 'sites', label: 'Construction Sites Summary', desc: 'Budgets, progress, engineers, and site statuses' },
  { key: 'labour', label: 'Labour Master Register', desc: 'Workers, trade categories, skills, and daily wage rates' },
  { key: 'attendance', label: 'Daily Attendance Log', desc: 'Recorded muster entries with hours & approval status' },
  { key: 'wages', label: 'Wage Settlements Register', desc: 'Gross wages, OT, advance recovery, and balances' },
  { key: 'inventory', label: 'Site Inventory Valuation', desc: 'Weighted-average stock ledger balances by site' },
  { key: 'po', label: 'Purchase Orders Report', desc: 'Procurement commitments, received qty, and status' },
  { key: 'expenses', label: 'Site Expense Register', desc: 'Daily operational overhead vouchers by category' },
  { key: 'issues', label: 'Site Issues & Escalations', desc: 'Open blockers, priorities, and assigned owners' },
  { key: 'quality', label: 'Quality Inspections Register', desc: 'QA/QC inspections and checklist pass rates' },
];

export function ReportsPage({ title = 'Reports Centre & Custom Builder' }: { title?: string }) {
  const [selected, setSelected] = useState<DatasetKey>('sites');

  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const wages = useLiveQuery(() => db.wageSettlements.toArray(), []) ?? [];
  const materials = useLiveQuery(() => db.materials.toArray(), []) ?? [];
  const stockTx = useLiveQuery(() => db.stockTransactions.toArray(), []) ?? [];
  const pos = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.siteExpenses.toArray(), []) ?? [];
  const issues = useLiveQuery(() => db.siteIssues.toArray(), []) ?? [];
  const qc = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? [];

  const getDatasetPayload = (key: DatasetKey): { title: string; columns: ExportColumn[]; rows: Array<Record<string, unknown>> } => {
    switch (key) {
      case 'sites':
        return {
          title: 'Construction Sites Summary',
          columns: [
            { header: 'Code', key: 'code' }, { header: 'Site Name', key: 'name' },
            { header: 'City', key: 'city' }, { header: 'Stage', key: 'stage' },
            { header: 'Budget', key: 'budget' }, { header: 'Progress', key: 'progress' },
            { header: 'Status', key: 'status' },
          ],
          rows: sites.map((s) => ({ code: s.code, name: s.name, city: s.city, stage: s.stage, budget: formatINR(s.approvedBudget), progress: `${s.physicalProgress}%`, status: s.status })),
        };
      case 'labour':
        return {
          title: 'Labour Master Register',
          columns: [
            { header: 'ID', key: 'code' }, { header: 'Name', key: 'name' },
            { header: 'Category', key: 'cat' }, { header: 'Skill', key: 'skill' },
            { header: 'Wage Rate', key: 'rate' }, { header: 'Status', key: 'status' },
          ],
          rows: workers.map((w) => ({ code: w.code, name: w.name, cat: w.category, skill: w.skillLevel, rate: formatINR(w.wageRate), status: w.status })),
        };
      case 'attendance':
        return {
          title: 'Daily Attendance Log',
          columns: [
            { header: 'Ref', key: 'code' }, { header: 'Date', key: 'date' },
            { header: 'Worker', key: 'worker' }, { header: 'Status', key: 'status' },
            { header: 'Reg Hrs', key: 'reg' }, { header: 'OT Hrs', key: 'ot' },
            { header: 'Approval', key: 'appr' },
          ],
          rows: attendance.slice(0, 120).map((a) => ({ code: a.code, date: a.attendanceDate, worker: workers.find((w) => w.id === a.workerId)?.name ?? a.workerId, status: a.status, reg: a.regularHours, ot: a.overtimeHours, appr: a.approvalStatus })),
        };
      case 'wages':
        return {
          title: 'Wage Settlements Register',
          columns: [
            { header: 'Code', key: 'code' }, { header: 'Period', key: 'period' },
            { header: 'Workers', key: 'cnt' }, { header: 'Gross', key: 'gross' },
            { header: 'Net Payable', key: 'net' }, { header: 'Outstanding', key: 'out' },
            { header: 'Status', key: 'status' },
          ],
          rows: wages.map((w) => ({ code: w.code, period: `${w.periodStart} to ${w.periodEnd}`, cnt: w.workerCount, gross: formatINR(w.grossWages), net: formatINR(w.netPayable), out: formatINR(w.outstandingAmount), status: w.status })),
        };
      case 'inventory': {
        const inv = [...computeInventoryBalances(stockTx).values()];
        return {
          title: 'Site Inventory Valuation Report',
          columns: [
            { header: 'Material', key: 'mat' }, { header: 'Site', key: 'site' },
            { header: 'Closing Qty', key: 'qty' }, { header: 'Avg Cost', key: 'avg' },
            { header: 'Stock Value', key: 'val' },
          ],
          rows: inv.map((r) => ({ mat: materials.find((m) => m.id === r.materialId)?.name ?? r.materialId, site: sites.find((s) => s.id === r.siteId)?.name ?? r.siteId, qty: r.closingQty, avg: formatINR(r.avgUnitCost), val: formatINR(r.stockValue) })),
        };
      }
      case 'po':
        return {
          title: 'Purchase Orders Report',
          columns: [
            { header: 'PO No', key: 'code' }, { header: 'Date', key: 'date' },
            { header: 'Material', key: 'mat' }, { header: 'Ordered', key: 'ord' },
            { header: 'Value', key: 'val' }, { header: 'Status', key: 'status' },
          ],
          rows: pos.map((p) => ({ code: p.code, date: p.orderDate, mat: materials.find((m) => m.id === p.materialId)?.name ?? p.materialId, ord: `${p.orderedQty} ${p.unit}`, val: formatINR(p.totalAmount), status: p.status })),
        };
      case 'expenses':
        return {
          title: 'Site Expenses Register',
          columns: [
            { header: 'Voucher', key: 'code' }, { header: 'Date', key: 'date' },
            { header: 'Category', key: 'cat' }, { header: 'Description', key: 'desc' },
            { header: 'Amount', key: 'amt' }, { header: 'Status', key: 'status' },
          ],
          rows: expenses.map((e) => ({ code: e.code, date: e.expenseDate, cat: e.category, desc: e.description, amt: formatINR(e.totalAmount), status: e.status })),
        };
      case 'issues':
        return {
          title: 'Site Issues Report',
          columns: [
            { header: 'Issue No', key: 'code' }, { header: 'Category', key: 'cat' },
            { header: 'Description', key: 'desc' }, { header: 'Priority', key: 'prio' },
            { header: 'Status', key: 'status' },
          ],
          rows: issues.map((i) => ({ code: i.code, cat: i.category, desc: i.description, prio: i.priority, status: i.status })),
        };
      case 'quality':
        return {
          title: 'Quality Inspections Report',
          columns: [
            { header: 'QC No', key: 'code' }, { header: 'Date', key: 'date' },
            { header: 'Type', key: 'type' }, { header: 'Inspector', key: 'ins' },
            { header: 'Status', key: 'status' },
          ],
          rows: qc.map((q) => ({ code: q.code, date: q.inspectionDate, type: q.inspectionType, ins: q.inspectorName, status: q.status })),
        };
    }
  };

  const payload = getDatasetPayload(selected);

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Generate branded A4 PDFs, ExcelJS workbooks, and UTF-8 safe CSVs directly from live IndexedDB records."
        actions={
          <>
            <button
              type="button"
              onClick={() => exportToCsv(selected + '-report', payload.columns, payload.rows)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
            <button
              type="button"
              onClick={() => void exportToExcel(selected + '-report', payload.title, payload.title, payload.columns, payload.rows)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
            </button>
            <button
              type="button"
              onClick={() => exportToPdf({ fileName: selected + '-report', title: payload.title, subtitle: `${payload.rows.length} rows`, columns: payload.columns, rows: payload.rows })}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
            >
              <FileText className="h-3.5 w-3.5" /> Branded PDF
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {DATASETS.map((d) => (
          <button
            key={d.key}
            type="button"
            onClick={() => setSelected(d.key)}
            className={`rounded-lg border p-3 text-left transition-all ${
              selected === d.key
                ? 'border-primary bg-primary/5 shadow-sm'
                : 'border-border bg-surface hover:border-primary/40'
            }`}
          >
            <div className="flex items-center gap-2">
              <BarChart3 className={`h-4 w-4 ${selected === d.key ? 'text-primary' : 'text-text-secondary'}`} />
              <span className="text-xs font-bold text-text">{d.label}</span>
            </div>
            <p className="text-[11px] text-text-secondary mt-1">{d.desc}</p>
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <div className="border-b border-border px-4 py-2.5 flex items-center justify-between bg-surface-muted/40">
          <h3 className="text-xs font-bold text-text">{payload.title} Preview</h3>
          <span className="text-[11px] text-text-secondary">{payload.rows.length} total rows (showing first 25)</span>
        </div>
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/70 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              {payload.columns.map((c) => <th key={c.key} className="px-3.5 py-2">{c.header}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {payload.rows.slice(0, 25).map((r, i) => (
              <tr key={i} className="hover:bg-surface-muted/30">
                {payload.columns.map((c) => <td key={c.key} className="px-3.5 py-2 text-text">{String(r[c.key] ?? '—')}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
