import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { exportTableToPDF, exportToCSV, exportToExcel } from '@/services/export/exportService';
import { Badge, Button, Card, PageHeader, Select } from '@/components/ui/primitives';

const DATASETS = [
  { key: 'projects', label: 'Project Portfolio Register', cols: ['projectCode', 'name', 'clientName', 'buildingType', 'city', 'currentStage', 'designProgress', 'contractedProfessionalFee'] },
  { key: 'enquiries', label: 'Enquiries & Lead Register', cols: ['enquiryNumber', 'clientName', 'buildingType', 'location', 'estimatedProfessionalFee', 'probability', 'status'] },
  { key: 'proposals', label: 'Architectural Proposals Report', cols: ['proposalNumber', 'clientName', 'projectName', 'pricingMethod', 'professionalFee', 'validityDate', 'status'] },
  { key: 'drawings', label: 'Architectural Drawing Register', cols: ['drawingNumber', 'title', 'projectName', 'discipline', 'currentRevision', 'sheetSize', 'issuePurpose', 'status'] },
  { key: 'transmittals', label: 'Drawing Transmittal Register', cols: ['transmittalNumber', 'projectName', 'recipient', 'organization', 'issueDate', 'issuePurpose', 'status'] },
  { key: 'consultants', label: 'Consultant Appointments Report', cols: ['appointmentNumber', 'projectName', 'consultantName', 'discipline', 'arrangement', 'agreedFee', 'status'] },
  { key: 'statutoryApplications', label: 'Statutory Approval Register', cols: ['approvalRef', 'projectName', 'category', 'authorityName', 'applicationRef', 'status'] },
  { key: 'rfis', label: 'RFI Register', cols: ['rfiNumber', 'projectName', 'discipline', 'subject', 'receivedDate', 'responseDueDate', 'priority', 'status'] },
  { key: 'invoices', label: 'Professional Fee Invoice Register', cols: ['invoiceNumber', 'clientName', 'projectName', 'invoiceType', 'totalAmount', 'paidAmount', 'outstandingAmount', 'status'] },
  { key: 'timesheets', label: 'Timesheet Effort Report', cols: ['timesheetRef', 'employeeName', 'projectName', 'workCategory', 'workDate', 'workedHours', 'billableHours', 'status'] },
] as const;

export const ReportsHubPage: React.FC<{ defaultDataset?: string; title?: string }> = ({
  defaultDataset = 'projects',
  title = 'Reports Centre & Custom Report Builder',
}) => {
  const [datasetKey, setDatasetKey] = useState(defaultDataset);
  const [statusFilter, setStatusFilter] = useState('ALL');

  const meta = DATASETS.find((d) => d.key === datasetKey) ?? DATASETS[0];
  const rows = useLiveQuery(async () => {
    const table = (db as any)[meta.key];
    return table ? table.toArray() : [];
  }, [meta.key]) ?? [];

  const statuses = useMemo<string[]>(
    () => Array.from(new Set(rows.map((r: any) => String(r.status ?? '')).filter(Boolean))) as string[],
    [rows],
  );

  const filtered = useMemo(
    () => rows.filter((r: any) => statusFilter === 'ALL' || String(r.status ?? '') === statusFilter),
    [rows, statusFilter],
  );

  const exportCols = meta.cols.map((c) => ({ header: c.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase()), key: c }));

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        subtitle="Real-time operational & financial reports generated from live IndexedDB records."
        badge={`${filtered.length} rows`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportToCSV(meta.key, exportCols, filtered)}>
              <Download className="h-3.5 w-3.5" /> CSV
            </Button>
            <Button variant="outline" size="sm" onClick={() => exportToExcel(meta.key, meta.label, exportCols, filtered)}>
              <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
            </Button>
            <Button variant="primary" size="sm" onClick={() => exportTableToPDF({ filename: meta.key, title: meta.label, columns: exportCols, rows: filtered })}>
              <FileText className="h-3.5 w-3.5" /> PDF Report
            </Button>
          </>
        }
      />

      <Card className="p-3.5 flex flex-wrap items-center gap-3">
        <div>
          <span className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">Dataset</span>
          <Select value={datasetKey} onChange={(e) => { setDatasetKey(e.target.value); setStatusFilter('ALL'); }} className="h-8 text-xs w-64">
            {DATASETS.map((d) => (
              <option key={d.key} value={d.key}>{d.label}</option>
            ))}
          </Select>
        </div>
        {statuses.length > 0 && (
          <div>
            <span className="text-[11px] font-medium text-[var(--text-secondary)] block mb-1">Status Filter</span>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="h-8 text-xs w-48">
              <option value="ALL">All Statuses</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </Select>
          </div>
        )}
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="bg-[var(--surface-alt)] border-b border-[var(--border)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              {exportCols.map((c) => (
                <th key={c.key} className="px-3 py-2 whitespace-nowrap">{c.header}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {filtered.slice(0, 50).map((row: any, i: number) => (
              <tr key={row.id ?? i} className="hover:bg-[var(--surface-alt)]/50">
                {exportCols.map((c) => (
                  <td key={c.key} className="px-3 py-2 whitespace-nowrap">
                    {c.key === 'status' ? (
                      <Badge variant="status">{String(row[c.key] ?? '—')}</Badge>
                    ) : typeof row[c.key] === 'number' ? (
                      <span className="font-mono-tech tabular-nums">{row[c.key].toLocaleString('en-IN')}</span>
                    ) : (
                      String(row[c.key] ?? '—').slice(0, 42)
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length > 50 && (
          <div className="p-2.5 text-center text-[11px] text-[var(--text-secondary)] border-t border-[var(--border)]">
            Showing first 50 rows in preview — export CSV, Excel, or PDF to download all {filtered.length} rows.
          </div>
        )}
      </Card>
    </div>
  );
};
