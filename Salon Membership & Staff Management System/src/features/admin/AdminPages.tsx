import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Bell, CheckCheck, Download, ExternalLink, RotateCcw, Trash2, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { ensureSeedData } from '@/database/seed';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatDateTime } from '@/utils/format';

export function NotificationsPage() {
  const notifications = useLiveQuery(() => db.notifications.orderBy('createdAt').reverse().toArray(), []) || [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked read');
  };

  const markRead = async (id: string) => {
    await db.notifications.update(id, { read: true });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description="Local condition-based alerts (no external SMS, WhatsApp, or email sent)."
        actions={<Button variant="outline" onClick={markAllRead}><CheckCheck className="w-4 h-4" /> Mark All Read</Button>}
      />
      <Card className="divide-y divide-border/60">
        {notifications.map((n) => (
          <div
            key={n.id}
            onClick={() => markRead(n.id)}
            className={`px-4 py-3 flex items-start justify-between gap-3 cursor-pointer hover:bg-secondary/40 ${!n.read ? 'bg-primary/5' : ''}`}
          >
            <div className="flex items-start gap-3">
              <Bell className={`w-4 h-4 mt-0.5 shrink-0 ${!n.read ? 'text-primary' : 'text-muted-foreground'}`} />
              <div>
                <div className="text-sm font-medium flex items-center gap-2">
                  {n.title}
                  {!n.read && <span className="w-2 h-2 rounded-full bg-primary inline-block" />}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">{n.message}</div>
                <div className="text-[11px] text-muted-foreground mt-1">{formatDateTime(n.createdAt)}</div>
              </div>
            </div>
            <StatusBadge status={n.priority} />
          </div>
        ))}
      </Card>
    </div>
  );
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Document Title' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'fileType', header: 'Type' },
    { accessorKey: 'version', header: 'Version' },
    { accessorKey: 'sizeKb', header: 'Size', cell: ({ getValue }) => `${String(getValue())} KB` },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Document Library" description="Centralized local document templates, roster exports, and summaries." />
      <DataTable data={docs} columns={columns} title="Documents" exportFilename="poeage-documents" />
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'ID', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'createdAt', header: 'Timestamp', cell: ({ getValue }) => formatDateTime(String(getValue())) },
    { accessorKey: 'demoUser', header: 'Demo User' },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'actionType', header: 'Action', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'targetRef', header: 'Record', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'summary', header: 'Summary' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" description="Local demonstration change log (not a regulatory audit system)." />
      <DataTable data={logs} columns={columns} title="Activity History" exportFilename="poeage-activity-logs" emptyTitle="No user actions logged yet" emptyDescription="Enrollments, freezes, renewals, and settings changes will appear here." />
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const [resetModal, setResetModal] = useState(false);
  const [resetText, setResetText] = useState('');

  const handleBackup = async () => {
    const dump: Record<string, any[]> = {};
    for (const table of db.tables) {
      dump[table.name] = await table.toArray();
    }
    const payload = {
      schemaVersion: '1.0.0',
      product: BRAND.fullName,
      exportedAt: new Date().toISOString(),
      tables: dump,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poeage-salon-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    toast.success('JSON backup downloaded');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.tables || !parsed.schemaVersion) {
        throw new Error('Invalid backup file format');
      }
      await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
          if (Array.isArray(parsed.tables[table.name])) {
            await table.clear();
            await table.bulkPut(parsed.tables[table.name]);
          }
        }
      });
      toast.success('Backup restored successfully');
    } catch (err: any) {
      toast.error(err?.message || 'Restore failed');
    }
  };

  const handleReset = async () => {
    if (resetText !== 'RESET') {
      toast.error('Please type RESET in uppercase to confirm');
      return;
    }
    await ensureSeedData(true);
    toast.success('Demo database reset to initial seed state');
    setResetModal(false);
    setResetText('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="Settings & Data Management" description="Configure appearance, business preferences, and local IndexedDB backups." />

      <Card className="p-5 space-y-4">
        <h3 className="font-heading text-base font-semibold">Appearance Preferences</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Theme Mode">
            <Select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
              <option value="light">Light Theme (Salon Performance Club)</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Preference</option>
            </Select>
          </Field>
          <Field label="Table Density">
            <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </Select>
          </Field>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h3 className="font-heading text-base font-semibold">Backup, Restore &amp; Reset</h3>
        <p className="text-xs text-muted-foreground">
          All application data is stored locally in your browser via IndexedDB (Dexie.js). Clearing browser site data will remove local edits unless backed up.
        </p>
        <div className="flex flex-wrap gap-2.5">
          <Button onClick={handleBackup}><Download className="w-4 h-4" /> Export JSON Backup</Button>
          <label className="inline-flex items-center gap-2 h-9 px-4 rounded-btn border border-border text-sm font-medium cursor-pointer hover:bg-secondary">
            <Upload className="w-4 h-4" /> Restore Backup
            <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
          </label>
          <Button variant="danger" onClick={() => setResetModal(true)}><Trash2 className="w-4 h-4" /> Reset Demo Data</Button>
        </div>
      </Card>

      <Modal open={resetModal} onClose={() => setResetModal(false)} title="Confirm Demo Data Reset">
        <div className="space-y-4">
          <p className="text-xs text-muted-foreground">
            This will erase all local modifications and re-seed fresh fictional demonstration data. Type <strong>RESET</strong> below to confirm.
          </p>
          <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetModal(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleReset}><RotateCcw className="w-4 h-4" /> Confirm Reset</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Help & About Software" description="Official product identity and frontend-only demonstration disclosure." />
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <div className="w-16 h-16 rounded-xl bg-white border border-border p-2 flex items-center justify-center shrink-0">
            <img src={BRAND.logoUrl} alt="Poeage Official Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <h2 className="font-heading text-xl font-semibold text-foreground">{BRAND.fullName}</h2>
            <p className="text-sm text-bronze font-medium">{BRAND.tagline}</p>
            <p className="text-xs text-muted-foreground mt-1">
              Developed by{' '}
              <a href={BRAND.website} target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                {BRAND.developer} <ExternalLink className="w-3 h-3" />
              </a>{' '}
              — {BRAND.companyTagline}
            </p>
          </div>
        </div>

        <div className="p-4 rounded-lg bg-bronze-bg/60 border border-bronze/20 text-xs space-y-1.5">
          <div className="font-semibold text-foreground">Strict Frontend-Only Demonstration Notice</div>
          <p className="text-muted-foreground">{BRAND.demoDisclaimer}</p>
          <ul className="list-disc pl-4 text-muted-foreground space-y-0.5 pt-1">
            <li>Data is persisted locally in IndexedDB and does not sync across devices.</li>
            <li>Simulated role permissions are for UX demonstration only, not production authentication.</li>
            <li>No external payment gateways, SMS/WhatsApp APIs, biometric hardware, or backend servers are connected.</li>
            <li>All prices, taxes, commissions, and financial indicators are illustrative INR (₹) values.</li>
          </ul>
        </div>

        <div className="text-xs text-muted-foreground border-t border-border pt-4 flex justify-between items-center">
          <span>
            Powered by{' '}
            <a href={BRAND.website} target="_blank" rel="noreferrer" className="text-primary font-semibold hover:underline">
              Poeage
            </a>
          </span>
          <span>Currency: INR (₹) · Asia/Kolkata · DD/MM/YYYY</span>
        </div>
      </Card>
    </div>
  );
}
