import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CheckCheck, Trash2, Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate } from '@/utils/dates';
import { exportToCSV, exportToExcel, exportTableToPDF } from '@/utils/export';
import { formatINRCompact } from '@/utils/currency';
import type { ActivityLog, DocumentRecord, SeasonalPlan } from '@/types/erp';

export function SeasonalPlannerPage() {
  const rows = useLiveQuery(() => db.seasonalPlans.toArray(), [], []);
  const columns: ColumnDef<SeasonalPlan, any>[] = [
    { accessorKey: 'planCode', header: 'Plan #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'seasonName', header: 'Season / Window' },
    { accessorKey: 'district', header: 'District' },
    { accessorKey: 'cropTag', header: 'Crop Tag' },
    { accessorKey: 'machineryCategory', header: 'Machinery Focus' },
    { accessorKey: 'historicalSalesRef', header: 'Hist. Sales', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'expectedDemoDemand', header: 'Assumed Demos', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'targetStockQty', header: 'Target Stock', cell: ({ getValue }) => <span className="tabular-nums font-bold">{String(getValue())}</span> },
    { accessorKey: 'requiredServiceStaff', header: 'Service Staff', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Seasonal Demand Planner" subtitle="Manually configured seasonal planning assumptions and historical demo references. Not a market forecast." badge="Assumed Planning Inputs" />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search season, crop, district…" exportFilename="poeage-agromach-seasonal-plan" exportTitle="Seasonal Demand Planner" />
    </div>
  );
}

export function ReportsPage() {
  const data = useLiveQuery(async () => {
    const [customers, leads, orders, units, jobs, invoices, payments, expenses, balances] = await Promise.all([
      db.customers.toArray(),
      db.leads.toArray(),
      db.salesOrders.toArray(),
      db.machineryStockUnits.toArray(),
      db.workshopJobCards.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.expenses.toArray(),
      db.inventoryBalances.toArray(),
    ]);
    return { customers, leads, orders, units, jobs, invoices, payments, expenses, balances };
  }, []);

  const cards = useMemo(() => {
    if (!data) return [];
    const totalInvoiced = data.invoices.reduce((s, i) => s + i.totalPaise, 0);
    const totalPaid = data.payments.reduce((s, p) => s + p.amountPaise, 0);
    const totalExp = data.expenses.filter((e) => e.posted).reduce((s, e) => s + e.amountPaise, 0);
    const stockVal = data.units.filter((u) => u.status === 'Available').reduce((s, u) => s + u.purchaseCostPaise, 0);
    return [
      { title: 'Sales Summary Report', desc: `${data.leads.length} leads · ${data.orders.length} sales orders · ${data.customers.length} customers`, headers: ['Metric', 'Value'], rows: [['Total Leads', data.leads.length], ['Sales Orders', data.orders.length], ['Customers', data.customers.length]] },
      { title: 'Machinery Inventory Valuation', desc: `Available serialized stock value: ${formatINRCompact(stockVal)}`, headers: ['Unit ID', 'Serial', 'Status', 'Cost (INR)'], rows: data.units.map((u) => [u.unitCode, u.serialNumber, u.status, Math.round(u.purchaseCostPaise / 100)]) },
      { title: 'Workshop Service Report', desc: `${data.jobs.length} total job cards across dealership bays`, headers: ['Job Card', 'Complaint', 'Status', 'Received'], rows: data.jobs.map((j) => [j.jobCode, j.reportedComplaint, j.status, j.receivedDate]) },
      { title: 'Financial Summary Report', desc: `Invoiced ${formatINRCompact(totalInvoiced)} · Collected ${formatINRCompact(totalPaid)} · Expenses ${formatINRCompact(totalExp)}`, headers: ['Invoice', 'Type', 'Date', 'Total (INR)', 'Status'], rows: data.invoices.map((i) => [i.invoiceCode, i.type, i.invoiceDate, Math.round(i.totalPaise / 100), i.status]) },
    ];
  }, [data]);

  return (
    <div className="space-y-4">
      <PageHeader title="Reports & Analytics Centre" subtitle="Export live filtered dealership reports in CSV, Excel, or branded PDF format." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((c) => (
          <div key={c.title} className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle flex flex-col justify-between gap-3">
            <div>
              <h3 className="font-heading text-lg font-bold text-foreground">{c.title}</h3>
              <p className="text-[13px] text-text-secondary mt-1">{c.desc}</p>
            </div>
            <div className="flex items-center gap-2 pt-2 border-t border-border/60">
              <button type="button" onClick={() => { exportToCSV(c.title.toLowerCase().replace(/\s+/g, '-'), c.headers, c.rows); toast.success('CSV exported'); }} className="inline-flex items-center gap-1 rounded-[6px] border border-border px-2.5 py-1.5 text-[12px] font-medium hover:bg-surface-secondary">
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button type="button" onClick={async () => { await exportToExcel(c.title.toLowerCase().replace(/\s+/g, '-'), c.title, c.headers, c.rows); toast.success('Excel exported'); }} className="inline-flex items-center gap-1 rounded-[6px] border border-border px-2.5 py-1.5 text-[12px] font-medium hover:bg-surface-secondary">
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </button>
              <button type="button" onClick={async () => { await exportTableToPDF(c.title.toLowerCase().replace(/\s+/g, '-'), c.title, c.headers, c.rows.slice(0, 150)); toast.success('PDF downloaded'); }} className="inline-flex items-center gap-1 rounded-[6px] bg-primary px-2.5 py-1.5 text-[12px] font-semibold text-primary-foreground">
                <FileText className="h-3.5 w-3.5" /> PDF
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const rows = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), [], []);
  const markAllRead = async () => {
    await db.transaction('rw', db.notifications, async () => {
      for (const n of rows) await db.notifications.update(n.id, { read: true });
    });
    toast.success('All notifications marked read');
  };
  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        subtitle="Local operational alerts generated from dealership records (no external SMS/WhatsApp/email sent)."
        actions={
          <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-surface px-3 py-1.5 text-[12px] font-semibold hover:bg-surface-secondary">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />
      <div className="space-y-2.5">
        {rows.map((n) => (
          <div key={n.id} className={`rounded-[8px] border p-4 flex items-start justify-between gap-4 ${n.read ? 'border-border bg-surface' : 'border-primary/40 bg-surface shadow-subtle'}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-bold uppercase tracking-wide text-primary">{n.category}</span>
                {!n.read && <span className="h-2 w-2 rounded-full bg-[#E6A425]" />}
                <StatusBadge status={n.severity === 'critical' ? 'Critical' : n.severity === 'warning' ? 'Pending' : 'Open'} />
              </div>
              <div className="font-heading text-[15px] font-bold text-foreground mt-1">{n.title}</div>
              <div className="text-[13px] text-text-secondary mt-0.5">{n.message}</div>
              {n.relatedPath && (
                <Link to={n.relatedPath} className="inline-block mt-2 text-[12px] font-semibold text-primary hover:underline">
                  Open related module →
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={async () => { await db.notifications.update(n.id, { dismissed: true }); toast.info('Notification dismissed'); }}
              className="rounded-[6px] p-1.5 text-text-muted hover:bg-surface-secondary hover:text-foreground shrink-0"
              title="Dismiss"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        {rows.length === 0 && <div className="rounded-[8px] border border-border bg-surface p-8 text-center text-text-muted text-sm">All caught up! No active notifications.</div>}
      </div>
    </div>
  );
}

export function DocumentsPage() {
  const rows = useLiveQuery(() => db.documents.toArray(), [], []);
  const columns: ColumnDef<DocumentRecord, any>[] = [
    { accessorKey: 'docCode', header: 'Doc ID', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'title', header: 'Title' },
    { accessorKey: 'relatedCode', header: 'Linked Record', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'sizeBytes', header: 'Size', cell: ({ getValue }) => <span className="tabular-nums">{Math.round(Number(getValue()) / 1024)} KB</span> },
    { accessorKey: 'uploadedBy', header: 'Created By' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Documents" subtitle="Local document registry linked across quotations, orders, PDIs, deliveries, job cards, and invoices." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search document ID, category, title…" exportFilename="poeage-agromach-documents" exportTitle="Documents Registry" />
    </div>
  );
}

export function ActivityHistoryPage() {
  const rows = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), [], []);
  const columns: ColumnDef<ActivityLog, any>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ getValue }) => <span className="tabular-nums text-[12px]">{formatDate(String(getValue()), 'dd MMM yyyy, HH:mm')}</span> },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'action', header: 'Action' },
    { accessorKey: 'entityCode', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-[12px] text-primary">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'description', header: 'Description' },
    { accessorKey: 'user', header: 'Simulated User' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" subtitle="Local operational event log (not a tamper-proof production audit log)." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search action, module, reference…" exportFilename="poeage-agromach-activity" exportTitle="Activity History" />
    </div>
  );
}
