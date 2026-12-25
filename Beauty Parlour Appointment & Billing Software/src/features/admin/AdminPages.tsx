import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCheck, Download, ExternalLink, RotateCcw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { exportDatabaseBackup, restoreDatabaseBackup, type BackupPayload } from '@/database/backup';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/stores/appStore';
import { Badge, Button, Card, Input, Label, PageHeader, Select } from '@/components/ui/primitives';
import { BrandLogo, PoweredByFooter } from '@/components/ui/BrandLogo';
import { DataTable } from '@/components/tables/DataTable';
import { downloadJSON, formatDateTime } from '@/utils/format';

export const DocumentsPage: React.FC = () => {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Document Library" description="Local document archive for invoices, bridal quotations, price lists, and reports." />
      <Card className="p-10 text-center text-sm text-text-muted">
        {docs.length === 0 ? 'Generated PDF invoices, bridal quotations, and price lists download directly to your device. Upload/archive workflows operate locally via IndexedDB.' : `${docs.length} archived document(s)`}
      </Card>
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };
  return (
    <div className="space-y-5">
      <PageHeader
        title="Notification Centre"
        description="Operational reminders generated from local studio conditions."
        actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <div className="space-y-2.5">
        {notifications.map((n) => (
          <Card key={n.id} className={`p-4 flex items-start justify-between gap-3 ${!n.read ? 'border-primary/40 bg-soft-accent/30' : ''}`}>
            <div>
              <div className="flex items-center gap-2">
                <p className="text-sm font-semibold text-text">{n.title}</p>
                <Badge tone={n.priority === 'High' || n.priority === 'Urgent' ? 'error' : n.priority === 'Medium' ? 'warning' : 'neutral'}>{n.priority}</Badge>
                {!n.read && <Badge tone="primary">Unread</Badge>}
              </div>
              <p className="text-xs text-text-secondary mt-1">{n.message}</p>
              <p className="text-[10px] text-text-muted mt-1">{n.type} • {formatDateTime(n.createdAt)}</p>
            </div>
            {!n.read && (
              <Button size="sm" variant="ghost" onClick={() => db.notifications.update(n.id, { read: true })}>
                Mark Read
              </Button>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(150).toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" description="Local demonstration audit log (not a tamper-proof production audit trail)." />
      <DataTable
        data={logs}
        columns={[
          { key: 'ts', header: 'Timestamp', render: (l) => <span className="text-xs tabular-nums">{formatDateTime(l.timestamp)}</span> },
          { key: 'user', header: 'Demo User', render: (l) => <span className="font-medium">{l.userName}</span> },
          { key: 'mod', header: 'Module', render: (l) => <Badge tone="lavender">{l.module}</Badge> },
          { key: 'ref', header: 'Ref', render: (l) => <span className="font-mono text-xs">{l.recordRef}</span> },
          { key: 'act', header: 'Action', render: (l) => l.action },
          { key: 'sum', header: 'Summary', render: (l) => <span className="text-xs text-text-secondary">{l.summary}</span> },
        ]}
      />
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('singleton'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [resetText, setResetText] = useState('');
  const [restoring, setRestoring] = useState(false);

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadJSON(`poeage-beauty-backup-${new Date().toISOString().slice(0, 10)}.json`, payload);
    toast.success('Versioned JSON backup downloaded.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const payload = JSON.parse(text) as BackupPayload;
      const res = await restoreDatabaseBackup(payload);
      toast.success(`Restored ${res.totalRecords} records across ${res.restoredTables} tables.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Restore failed.');
    } finally {
      setRestoring(false);
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') return toast.error('Type RESET to confirm clearing local demo data.');
    await seedDatabaseIfEmpty(true);
    setResetText('');
    toast.success('Demonstration data has been reset to defaults.');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="System Settings & Data Management" description="Configure studio profile, appearance, branches, local backup/restore, and demo reset." />

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-bold">Business Profile &amp; Localization</h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
          <div><Label>Business Name</Label><Input value={settings?.businessName ?? BRAND.fullName} readOnly /></div>
          <div><Label>Currency / Timezone</Label><Input value="INR (₹) • Asia/Kolkata • DD/MM/YYYY" readOnly /></div>
        </div>
        <p className="text-xs text-text-muted">Official Poeage branding and developer attribution remain protected.</p>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-bold">Appearance</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Theme Mode</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark')}>
              <option value="light">Light Theme (Dusty Rose &amp; Ivory)</option>
              <option value="dark">Dark Theme (Deep Plum)</option>
            </Select>
          </div>
          <div>
            <Label>Table Density</Label>
            <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as 'comfortable' | 'compact')}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-base font-bold">Configured Branches ({branches.length})</h2>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {branches.map((b) => (
            <div key={b.id} className="rounded-lg border border-border p-3 text-xs">
              <p className="font-bold text-text">{b.name}</p>
              <p className="text-text-muted">{b.address}</p>
              <p className="text-text-secondary mt-1">{b.openingTime} – {b.closingTime}</p>
            </div>
          ))}
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-bold">Backup, Restore &amp; Reset Demo Data</h2>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleBackup}><Download className="h-4 w-4" /> Download JSON Backup</Button>
          <label className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-card px-4 text-sm font-medium hover:bg-surface cursor-pointer">
            <Upload className="h-4 w-4" /> {restoring ? 'Restoring...' : 'Restore Backup'}
            <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
          </label>
        </div>
        <div className="border-t border-border pt-4 space-y-2">
          <Label>Reset All Local Demonstration Data (Type RESET to confirm)</Label>
          <div className="flex gap-2 max-w-md">
            <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
            <Button variant="danger" onClick={handleReset}><RotateCcw className="h-4 w-4" /> Reset</Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export const HelpAboutPage: React.FC = () => (
  <div className="space-y-5 max-w-3xl">
    <PageHeader title="Help & About Software" description="Product identity, demonstration disclosures, and developer attribution." />
    <Card className="p-6 flex flex-col items-center text-center space-y-3">
      <div className="rounded-xl bg-white p-3 border border-border shadow-xs">
        <BrandLogo size="xl" />
      </div>
      <h2 className="text-xl font-bold text-text">{BRAND.fullName}</h2>
      <p className="text-sm text-primary font-medium">{BRAND.tagline}</p>
      <p className="text-xs text-text-muted">Version {BRAND.version} • {BRAND.companyTagline}</p>
      <div className="pt-2">
        <PoweredByFooter />
      </div>
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
      >
        Visit {BRAND.companyName} <ExternalLink className="h-3.5 w-3.5" />
      </a>
    </Card>

    <Card className="p-5 space-y-2 text-xs text-text-secondary">
      <h3 className="text-sm font-bold text-text">Important Demonstration Disclosures</h3>
      <p>• All data is stored locally in this browser via IndexedDB (Dexie.js). Clearing browser storage removes local changes.</p>
      <p>• Demo records are not synchronized across devices. Use Settings → Download JSON Backup regularly.</p>
      <p>• Simulated user roles are demonstration permissions only, not secure production authentication.</p>
      <p>• All prices, tax calculations, financial reports, and payment recordings are illustrative — no actual money transfers or statutory tax filings occur.</p>
      <p>• No real SMS, WhatsApp, or Email messages are transmitted.</p>
    </Card>
  </div>
);
