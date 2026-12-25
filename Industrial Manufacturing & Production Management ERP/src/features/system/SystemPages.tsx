import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Check, Database, Download, RotateCcw, ShieldAlert, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { exportBackupJSON, resetDemoDatabase, restoreBackupJSON, validateBackupPayload } from '@/database/backup/backupService';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input, Label, Select } from '@/components/ui/input';
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/export';
import { formatDate, formatDateTime, formatINR } from '@/utils/format';
import type { ActivityLog, AppDocument } from '@/types/entities';

/* ===================== REPORTS & ANALYTICS CENTRE ===================== */
export function ReportsPage() {
  const reports = [
    { key: 'sales', title: 'Sales Order Pipeline', category: 'Sales', desc: 'Open orders, customer commitments, and delivery totals.' },
    { key: 'production', title: 'Production Plan vs Actual', category: 'Production', desc: 'Planned vs accepted output and status distribution.' },
    { key: 'inventory', title: 'Warehouse Stock Valuation', category: 'Inventory', desc: 'On-hand, reserved, quality-hold, and available value.' },
    { key: 'quality', title: 'Quality Inspection Summary', category: 'Quality', desc: 'Incoming, in-process, and final dispositions.' },
    { key: 'invoices', title: 'Invoiced Revenue & Aging', category: 'Finance', desc: 'Invoice totals, collections, and outstanding balances.' },
    { key: 'costing', title: 'Production Cost Variance', category: 'Costing', desc: 'Planned vs recorded manufacturing costs per order.' },
  ];

  const runExport = async (key: string, kind: 'csv' | 'excel' | 'pdf') => {
    try {
      let headers: string[] = [];
      let rows: (string | number)[][] = [];
      let title = 'Report';

      if (key === 'sales') {
        title = 'Sales Order Pipeline';
        const data = await db.salesOrders.toArray();
        headers = ['Order #', 'PO Ref', 'Promised Date', 'Total (INR)', 'Status'];
        rows = data.map((s) => [s.orderNumber, s.customerPoRef, s.promisedDeliveryDate, formatINR(s.totalPaise), s.status]);
      } else if (key === 'production') {
        title = 'Production Orders Summary';
        const data = await db.productionOrders.toArray();
        headers = ['Order #', 'BOM Rev', 'Planned', 'Accepted', 'Rejected', 'Status'];
        rows = data.map((p) => [p.orderNumber, p.bomRevisionSnapshot, p.plannedQty, p.acceptedQty, p.rejectedQty, p.status]);
      } else if (key === 'inventory') {
        title = 'Inventory Stock Valuation';
        const data = await db.inventoryBalances.toArray();
        headers = ['Code', 'Item', 'Lot', 'On Hand', 'Reserved', 'Hold', 'Available'];
        rows = data.map((b) => [b.itemCode, b.itemName, b.lotOrBatch, b.onHandQty, b.reservedQty, b.qualityHoldQty, Math.max(0, b.onHandQty - b.reservedQty - b.qualityHoldQty)]);
      } else if (key === 'quality') {
        title = 'Quality Inspections';
        const data = await db.qualityInspections.toArray();
        headers = ['Inspection #', 'Type', 'Item', 'Batch', 'Accepted', 'Hold', 'Rejected', 'Disposition'];
        rows = data.map((q) => [q.inspectionNumber, q.type, q.itemName, q.batchNumber, q.acceptedQty, q.heldQty, q.rejectedQty, q.disposition]);
      } else if (key === 'invoices') {
        title = 'Invoices Report';
        const data = await db.invoices.toArray();
        headers = ['Invoice #', 'Date', 'Due Date', 'Total', 'Paid', 'Status'];
        rows = data.map((i) => [i.invoiceNumber, i.invoiceDate, i.dueDate, formatINR(i.totalPaise), formatINR(i.paidPaise), i.status]);
      } else {
        title = 'Production Costing';
        const data = await db.productionOrders.toArray();
        headers = ['Order #', 'Planned Cost', 'Material', 'Labour', 'Machine', 'Overhead'];
        rows = data.map((p) => [p.orderNumber, formatINR(p.plannedCostPaise), formatINR(p.actualMaterialCostPaise), formatINR(p.actualLabourCostPaise), formatINR(p.actualMachineCostPaise), formatINR(p.actualOverheadCostPaise)]);
      }

      if (kind === 'csv') exportToCSV(`poeage-${key}-report`, headers, rows);
      else if (kind === 'excel') await exportToExcel(`poeage-${key}-report`, title, headers, rows);
      else exportToPDF(`poeage-${key}-report`, title, headers, rows);
      toast.success(`Exported ${title} (${rows.length} rows) as ${kind.toUpperCase()}.`);
    } catch (err) {
      toast.error(`Export failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Analytics Centre"
        subtitle="Export real local manufacturing records as CSV (formula-safe), Excel (ExcelJS), or printable PDF (jsPDF)."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {reports.map((r) => (
          <Card key={r.key}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>{r.title}</CardTitle>
                <span className="rounded bg-secondary px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">{r.category}</span>
              </div>
              <CardDescription>{r.desc}</CardDescription>
            </CardHeader>
            <CardContent className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => runExport(r.key, 'csv')}>CSV</Button>
              <Button variant="outline" size="sm" onClick={() => runExport(r.key, 'excel')}>Excel</Button>
              <Button variant="default" size="sm" onClick={() => runExport(r.key, 'pdf')}>PDF</Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ===================== NOTIFICATIONS ===================== */
export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];

  const markRead = async (id: string) => {
    await db.notifications.update(id, { read: true });
  };
  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        subtitle="Local operational alerts generated from stored records. No external emails, SMS, or WhatsApp messages are sent."
        actions={<Button variant="outline" size="sm" onClick={markAllRead}><Check className="h-3.5 w-3.5" /> Mark All Read</Button>}
      />
      <div className="space-y-2">
        {notifications.map((n) => (
          <Card key={n.id} className={n.read ? 'opacity-70' : 'border-primary/40'}>
            <CardContent className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <StatusBadge status={n.type === 'critical' ? 'Critical' : n.type === 'warning' ? 'Pending' : n.type === 'quality' ? 'Quality Hold' : 'In Progress'} />
                  <span className="font-semibold text-xs text-foreground">{n.title}</span>
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {!n.read && <Button variant="ghost" size="sm" onClick={() => markRead(n.id)}>Mark Read</Button>}
                <Button variant="outline" size="sm" onClick={() => navigate(n.linkPath)}>Open</Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ===================== DOCUMENTS & ACTIVITY ===================== */
export function DocumentsPage() {
  const rows = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  const columns: ColumnDef<AppDocument, unknown>[] = [
    { accessorKey: 'docNumber', header: 'Doc #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Document Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'relatedRef', header: 'Linked Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'format', header: 'Format' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Documents" subtitle="Centralized local document references stored inside browser IndexedDB." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-documents" exportTitle="Document Registry" />
    </div>
  );
}

export function ActivityPage() {
  const rows = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const columns: ColumnDef<ActivityLog, unknown>[] = [
    { accessorKey: 'createdAt', header: 'Timestamp', cell: ({ getValue }) => <span className="font-mono text-[11px]">{formatDateTime(getValue() as string)}</span> },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'actionType', header: 'Action', cell: ({ getValue }) => <span className="uppercase text-[10px] font-semibold px-1.5 py-0.5 rounded bg-secondary">{String(getValue())}</span> },
    { accessorKey: 'recordRef', header: 'Record Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'actorName', header: 'Simulated User' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" subtitle="Local operational activity log (demonstration convenience — not tamper-proof auditing)." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-activity" exportTitle="Activity History" />
    </div>
  );
}

/* ===================== SETTINGS & DATA MANAGEMENT ===================== */
export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const [resetText, setResetText] = useState('');
  const [busy, setBusy] = useState(false);

  const handleBackup = async () => {
    const payload = await exportBackupJSON();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poeage-forgeworks-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success('JSON backup downloaded.');
  };

  const handleRestore = async (file: File | undefined) => {
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        toast.error(check.error ?? 'Invalid backup file.');
        return;
      }
      const res = await restoreBackupJSON(parsed);
      toast.success(`Restored ${res.restoredCount} records from backup.`);
    } catch (err) {
      toast.error(`Restore rejected: ${err instanceof Error ? err.message : 'Invalid JSON'}`);
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Type RESET exactly to confirm database reset.');
      return;
    }
    setBusy(true);
    try {
      await resetDemoDatabase();
      setResetText('');
      toast.success('Demonstration database reset to fresh seed records.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Settings & Data Management" subtitle="Appearance preferences, backup/restore, and controlled demonstration reset." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Appearance & Display</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            <div>
              <Label>Theme Mode</Label>
              <Select className="mt-1" value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
                <option value="light">Light Theme (Industrial Blue & Graphite)</option>
                <option value="dark">Dark Theme (Control Tower Night)</option>
                <option value="system">System Preference</option>
              </Select>
            </div>
            <div>
              <Label>Table Density</Label>
              <Select className="mt-1" value={tableDensity} onChange={(e) => setTableDensity(e.target.value as 'compact' | 'comfortable')}>
                <option value="compact">Compact (High-Density ERP)</option>
                <option value="comfortable">Comfortable</option>
              </Select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5"><Database className="h-4 w-4 text-primary" /> Backup & Restore</CardTitle>
            <CardDescription>Versioned JSON backup of all local IndexedDB tables</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <Button onClick={handleBackup} disabled={busy}><Download className="h-3.5 w-3.5" /> Export Backup JSON</Button>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium hover:bg-secondary">
                <Upload className="h-3.5 w-3.5" /> Restore Backup JSON
                <input type="file" accept=".json,application/json" className="hidden" onChange={(e) => handleRestore(e.target.files?.[0])} />
              </label>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2 border-red-200 dark:border-red-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-1.5 text-red-700 dark:text-red-400">
              <RotateCcw className="h-4 w-4" /> Controlled Demo Reset
            </CardTitle>
            <CardDescription>Erases all local browser changes and restores the fresh coherent seed dataset. Export a backup first if needed.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col sm:flex-row sm:items-center gap-2">
            <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET to confirm" className="sm:max-w-xs font-mono" />
            <Button variant="destructive" onClick={handleReset} disabled={busy || resetText.trim() !== 'RESET'}>
              Reset Demo Database
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ===================== ABOUT PAGE ===================== */
export function AboutPage() {
  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader title={`About ${BRAND.shortName}`} subtitle={BRAND.fullName} />
      <Card>
        <CardContent className="p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-border pb-5">
            <BrandLogo size="lg" showText />
            <div className="sm:ml-auto text-xs text-muted-foreground space-y-1">
              <div><strong>Version:</strong> {BRAND.version}</div>
              <div><strong>Tagline:</strong> {BRAND.tagline}</div>
              <div><DeveloperCredit /></div>
            </div>
          </div>

          <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-200 flex gap-3">
            <ShieldAlert className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
            <div>
              <div className="font-semibold">{BRAND.demoBanner}</div>
              <p className="mt-1 leading-relaxed">{BRAND.safetyDisclaimer}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <h3 className="font-heading font-semibold text-sm mb-1.5">Developer Information</h3>
              <p className="text-muted-foreground">
                Developed by <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">{BRAND.companyName}</a> — {BRAND.companyTagline}.
              </p>
              <p className="mt-1 text-muted-foreground">Official Website: <a href={BRAND.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">{BRAND.websiteUrl}</a></p>
            </div>
            <div>
              <h3 className="font-heading font-semibold text-sm mb-1.5">Architecture Overview</h3>
              <p className="text-muted-foreground">
                React 18, TypeScript (Strict), Vite, Tailwind CSS, TanStack Table, Recharts, Dexie.js (IndexedDB), Zustand, jsPDF, ExcelJS, Sonner, and Vitest. 100% static frontend — no backend, external database, or API keys required.
              </p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
