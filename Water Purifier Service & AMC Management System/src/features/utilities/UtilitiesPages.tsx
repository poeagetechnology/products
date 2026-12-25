import { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, RotateCcw, CheckCheck, ExternalLink, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { exportDatabaseBackup, resetDemoDatabase, restoreDatabaseBackup, validateBackupPayload } from '@/database/backup';
import { BRAND } from '@/config/brand';
import { useUIStore } from '@/stores/uiStore';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { Button, Card, Input, Label, Select, PageHeader, StatusBadge, DateDisplay } from '@/components/ui/primitives';
import { Modal } from '@/components/forms/ModalDrawer';
import { formatINR } from '@/utils/format';
import { exportToExcel, exportTableToPDF } from '@/utils/exports';
import { calculateInvoiceOutstanding } from '@/domain/calculations';

export function ReportsPage() {
  const data = useLiveQuery(async () => {
    const [customers, purifiers, requests, workOrders, amcs, invoices, expenses, components, balances] = await Promise.all([
      db.customers.toArray(),
      db.installedPurifiers.toArray(),
      db.serviceRequests.toArray(),
      db.workOrders.toArray(),
      db.amcContracts.toArray(),
      db.invoices.toArray(),
      db.expenses.toArray(),
      db.purifierComponents.toArray(),
      db.inventoryBalances.toArray(),
    ]);
    return { customers, purifiers, requests, workOrders, amcs, invoices, expenses, components, balances };
  }, []);

  if (!data) return <div className="p-6 text-sm text-muted-foreground">Preparing reports...</div>;

  const reports = [
    {
      title: 'Financial & Receivables Report',
      desc: `${data.invoices.length} invoices • Outstanding ${formatINR(data.invoices.reduce((s, i) => s + calculateInvoiceOutstanding(i), 0))}`,
      exportExcel: () => exportToExcel('poeage-financial-report.xlsx', 'Invoices', ['Invoice #', 'Category', 'Date', 'Total', 'Paid', 'Outstanding', 'Status'], data.invoices.map((i) => [i.invoiceNumber, i.sourceCategory, i.invoiceDate, formatINR(i.totalPaise), formatINR(i.paidPaise), formatINR(calculateInvoiceOutstanding(i)), i.status])),
      exportPDF: () => exportTableToPDF('poeage-financial-report.pdf', 'Financial & Receivables Report', 'Filtered invoice ledger (demo)', ['Invoice #', 'Category', 'Date', 'Total', 'Paid', 'Status'], data.invoices.map((i) => [i.invoiceNumber, i.sourceCategory, i.invoiceDate, formatINR(i.totalPaise), formatINR(i.paidPaise), i.status])),
    },
    {
      title: 'AMC Contracts & Renewal Report',
      desc: `${data.amcs.length} contracts • Active & expiring coverage summary`,
      exportExcel: () => exportToExcel('poeage-amc-report.xlsx', 'AMC', ['Contract #', 'Plan', 'Start', 'Expiry', 'Visits Used', 'Total Visits', 'Value', 'Status'], data.amcs.map((a) => [a.contractNumber, a.planName, a.startDate, a.expiryDate, a.completedVisits, a.includedVisits, formatINR(a.contractAmountPaise), a.status])),
      exportPDF: () => exportTableToPDF('poeage-amc-report.pdf', 'AMC Contracts Report', 'Contract coverage & visit utilization', ['Contract #', 'Plan', 'Expiry', 'Visits', 'Value', 'Status'], data.amcs.map((a) => [a.contractNumber, a.planName, a.expiryDate, `${a.completedVisits}/${a.includedVisits}`, formatINR(a.contractAmountPaise), a.status])),
    },
    {
      title: 'Installed Purifier Asset Report',
      desc: `${data.purifiers.length} registered purifier assets with serial numbers`,
      exportExcel: () => exportToExcel('poeage-purifiers-report.xlsx', 'Purifiers', ['Asset ID', 'Brand', 'Model', 'Serial', 'Installed', 'Warranty Expiry', 'Status'], data.purifiers.map((p) => [p.assetCode, p.brand, p.model, p.serialNumber, p.installationDate, p.warrantyExpiry, p.status])),
      exportPDF: () => exportTableToPDF('poeage-purifiers-report.pdf', 'Installed Purifier Assets', 'Asset registry snapshot', ['Asset ID', 'Model', 'Serial', 'Installed', 'Status'], data.purifiers.map((p) => [p.assetCode, `${p.brand} ${p.model}`, p.serialNumber, p.installationDate, p.status])),
    },
    {
      title: 'Filter Replacement Reminder Report',
      desc: `${data.components.length} component lifecycle & review records`,
      exportExcel: () => exportToExcel('poeage-filters-report.xlsx', 'Filters', ['Ref', 'Component', 'Prev Date', 'Review Date', 'Status'], data.components.map((c) => [c.recordCode, c.category, c.installedDate, c.nextReviewDate, c.status])),
      exportPDF: () => exportTableToPDF('poeage-filters-report.pdf', 'Filter Replacement Reminders', 'Configurable review schedule export', ['Ref', 'Component', 'Prev Date', 'Review Date', 'Status'], data.components.map((c) => [c.recordCode, c.category, c.installedDate, c.nextReviewDate, c.status])),
    },
    {
      title: 'Service Requests & Work Orders',
      desc: `${data.requests.length} tickets • ${data.workOrders.length} work orders`,
      exportExcel: () => exportToExcel('poeage-service-report.xlsx', 'WorkOrders', ['WO #', 'Type', 'Scheduled', 'Priority', 'Status'], data.workOrders.map((w) => [w.workOrderNumber, w.type, w.scheduledDate, w.priority, w.status])),
      exportPDF: () => exportTableToPDF('poeage-service-report.pdf', 'Service Work Orders Report', 'Field service operational export', ['WO #', 'Type', 'Date', 'Priority', 'Status'], data.workOrders.map((w) => [w.workOrderNumber, w.type, w.scheduledDate, w.priority, w.status])),
    },
    {
      title: 'Operational Expenses Report',
      desc: `${data.expenses.length} recorded expense entries`,
      exportExcel: () => exportToExcel('poeage-expenses-report.xlsx', 'Expenses', ['Ref', 'Date', 'Category', 'Amount', 'Status'], data.expenses.map((e) => [e.expenseRef, e.date, e.category, formatINR(e.amountPaise), e.status])),
      exportPDF: () => exportTableToPDF('poeage-expenses-report.pdf', 'Operational Expenses Report', 'Posted & pending demo expenses', ['Ref', 'Date', 'Category', 'Amount', 'Status'], data.expenses.map((e) => [e.expenseRef, e.date, e.category, formatINR(e.amountPaise), e.status])),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Reports & Analytics" description="Generate filtered Excel and PDF reports directly from live IndexedDB records with formula-safe export escaping." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
        {reports.map((r) => (
          <Card key={r.title} className="p-4 flex flex-col justify-between gap-4">
            <div>
              <h3 className="font-heading font-semibold text-base">{r.title}</h3>
              <p className="text-xs text-muted-foreground mt-1">{r.desc}</p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={() => { r.exportExcel(); toast.success('Excel exported'); }}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
              <Button variant="primary" size="sm" onClick={() => { r.exportPDF(); toast.success('PDF exported'); }}><FileText className="h-3.5 w-3.5" /> PDF</Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifs = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).reverse().toArray(), []) ?? [];
  const markAllRead = async () => {
    const all = await db.notifications.filter((n) => !n.read).toArray();
    for (const n of all) await db.notifications.update(n.id, { read: true });
    toast.success('All notifications marked read');
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Notifications" description="Local operational alerts for service tickets, filter reviews, AMC expiry, inventory and finance."
        actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <Card className="divide-y divide-border">
        {notifs.map((n) => (
          <div key={n.id} className={`p-4 flex items-center justify-between gap-3 ${!n.read ? 'bg-[#DDF5F3]/25 dark:bg-[#153A44]/40' : ''}`}>
            <div className="min-w-0">
              <div className="flex items-center gap-2"><span className="text-sm font-semibold">{n.title}</span><StatusBadge status={n.category} /></div>
              <p className="text-xs text-muted-foreground mt-0.5">{n.message}</p>
            </div>
            {n.relatedPath && (
              <Button variant="outline" size="sm" onClick={async () => { await db.notifications.update(n.id, { read: true }); navigate(n.relatedPath!); }}>Open</Button>
            )}
          </div>
        ))}
      </Card>
    </div>
  );
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Documents" description="Centralized local document metadata workspace (all attachments remain strictly in browser IndexedDB)." />
      <Card className="divide-y divide-border">
        {docs.map((d) => (
          <div key={d.id} className="p-4 flex items-center justify-between gap-3 text-sm">
            <div>
              <div className="font-semibold"><span className="font-mono text-xs text-primary mr-2">{d.docCode}</span>{d.title}</div>
              <div className="text-xs text-muted-foreground mt-0.5">{d.category} • {d.fileName} • {Math.round(d.sizeBytes / 1024)} KB</div>
            </div>
            <StatusBadge status="Local Demo" />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function ActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(100).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" description="Local business event log (not a tamper-proof production audit trail)." />
      <Card className="divide-y divide-border">
        {logs.map((l) => (
          <div key={l.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs">
            <div>
              <span className="font-semibold text-foreground">{l.module} • {l.action}</span>
              <span className="font-mono text-primary mx-2">{l.recordRef}</span>
              <span className="text-muted-foreground">{l.description}</span>
            </div>
            <div className="text-muted-foreground shrink-0">{l.userName} • <DateDisplay date={l.timestamp} /></div>
          </div>
        ))}
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const { theme, setTheme } = useUIStore();
  const [bizName, setBizName] = useState('');
  const [taxRef, setTaxRef] = useState('');
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveProfile = async () => {
    if (!settings) return;
    await db.settings.update('default', {
      businessName: bizName || settings.businessName,
      taxRef: taxRef || settings.taxRef,
    });
    toast.success('Business profile saved');
  };

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poeage-aquacare-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Versioned JSON backup downloaded');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const json = JSON.parse(text);
      const check = validateBackupPayload(json);
      if (!check.valid) {
        toast.error(check.error || 'Invalid backup file');
        return;
      }
      await restoreDatabaseBackup(json);
      toast.success(`Restored ${check.recordCount} record(s) from backup`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed; existing data preserved.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText !== 'RESET') {
      toast.error('Please type RESET to confirm.');
      return;
    }
    await resetDemoDatabase();
    setResetOpen(false);
    setResetText('');
    toast.success('Demonstration data reset to fresh seed.');
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Settings" description="Configure business profile, appearance and local IndexedDB backup, restore and reset controls." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="font-heading font-semibold text-base">Business Profile (Affects New Documents)</h3>
          <div><Label>Business Name</Label><Input defaultValue={settings?.businessName} onChange={(e) => setBizName(e.target.value)} /></div>
          <div><Label>Sample Tax Reference</Label><Input defaultValue={settings?.taxRef} onChange={(e) => setTaxRef(e.target.value)} /></div>
          <div><Label>Website</Label><Input defaultValue={settings?.website} disabled /></div>
          <Button onClick={handleSaveProfile}>Save Profile</Button>
        </Card>

        <Card className="p-5 space-y-3">
          <h3 className="font-heading font-semibold text-base">Appearance &amp; Theme</h3>
          <div>
            <Label>Color Theme</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
              <option value="light">Light Theme (Aqua Clean)</option>
              <option value="dark">Dark Theme (Deep Marine)</option>
              <option value="system">Follow System Preference</option>
            </Select>
          </div>
          <p className="text-xs text-muted-foreground">Theme and sidebar preferences are stored locally in browser LocalStorage.</p>
        </Card>

        <Card className="p-5 space-y-3 lg:col-span-2">
          <h3 className="font-heading font-semibold text-base">Data Management (IndexedDB)</h3>
          <p className="text-xs text-muted-foreground">Export a versioned JSON backup, restore a previously saved backup, or perform a confirmed reset to the default fictional dataset.</p>
          <div className="flex flex-wrap gap-2.5 pt-1">
            <Button variant="outline" onClick={handleBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Restore Backup</Button>
            <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" onChange={handleRestoreFile} />
            <Button variant="danger" onClick={() => setResetOpen(true)}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
          </div>
        </Card>
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Confirm Demonstration Data Reset" maxWidth="max-w-md"
        footer={<><Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button><Button variant="danger" onClick={handleReset} disabled={resetText !== 'RESET'}>Confirm Reset</Button></>}
      >
        <div className="space-y-3 text-sm">
          <p className="text-muted-foreground">This will replace all local changes in IndexedDB with fresh fictional demonstration records. Type <strong className="font-mono text-foreground">RESET</strong> to confirm.</p>
          <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
        </div>
      </Modal>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="About Poeage AquaCare" description={BRAND.fullName} />
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <BrandLogo size="lg" />
          <div>
            <h2 className="font-heading text-xl font-semibold">{BRAND.shortName}</h2>
            <p className="text-sm text-muted-foreground">{BRAND.tagline}</p>
            <p className="text-xs font-mono text-primary mt-1">Version {BRAND.version}</p>
          </div>
        </div>
        <div className="border-t border-border pt-4 text-sm space-y-2">
          <div><span className="font-semibold">Company:</span> {BRAND.companyName} — <em>{BRAND.companyTagline}</em></div>
          <div className="flex items-center gap-1.5">
            <span className="font-semibold">Official Website:</span>
            <a href={BRAND.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
              {BRAND.website} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
          <div><span className="font-semibold">Stack:</span> React 18, TypeScript, Vite, Tailwind CSS, Dexie.js (IndexedDB), Zustand, TanStack Table, Recharts, jsPDF, ExcelJS, JsBarcode.</div>
        </div>
        <div className="rounded-[10px] bg-[#EAF4F8] dark:bg-[#153A44] p-4 text-xs text-foreground space-y-1.5 leading-relaxed">
          <div className="font-semibold text-primary">{BRAND.demoNotice}</div>
          <p>All customer records, addresses, phone numbers, supplier details, product prices and technical observations are fictional demonstration data stored solely in your browser. No live purifier sensors, IoT devices, GPS tracking, payment gateways or external messaging APIs are connected. TDS readings and filter reminder schedules are administrative records only and do not certify drinking water safety.</p>
        </div>
        <div className="pt-2 border-t border-border text-center">
          <DeveloperCredit />
        </div>
      </Card>
    </div>
  );
}
