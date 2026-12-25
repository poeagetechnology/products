import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { resetDatabase } from '@/database/seed';
import { exportFullBackup, restoreFullBackup } from '@/database/transactions';
import { useAppStore, type TableDensity, type ThemeMode } from '@/stores/appStore';
import { ROLE_LIST } from '@/config/roles';
import { downloadBlob, formatDateTime, nowISO } from '@/lib/utils';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';

export function SettingsPage() {
  const { theme, tableDensity, setTheme, setTableDensity } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const [taxRate, setTaxRate] = useState<string>('');
  const [validity, setValidity] = useState<string>('');

  const handleSave = async () => {
    if (!settings) return;
    await db.settings.update('default', {
      defaultTaxRatePct: taxRate ? Number(taxRate) : settings.defaultTaxRatePct,
      quotationValidityDays: validity ? Number(validity) : settings.quotationValidityDays,
      updatedAt: nowISO(),
    });
    toast.success('Application settings saved locally.');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="System Settings" subtitle="Configure dealership defaults, pricing rules, and appearance preferences" />

      <div className="panel-card p-5 space-y-4 text-[13px]">
        <h2 className="section-title">Appearance & Workspace</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Theme Mode</label>
            <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Default</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Table Density</label>
            <select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as TableDensity)} className="w-full h-9 px-3 rounded-md border border-input bg-background">
              <option value="compact">Compact</option>
              <option value="normal">Normal</option>
              <option value="comfortable">Comfortable</option>
            </select>
          </div>
        </div>
      </div>

      <div className="panel-card p-5 space-y-4 text-[13px]">
        <h2 className="section-title">Sales & Pricing Defaults (Demonstration)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block font-medium mb-1">Default Configured Tax Rate (%)</label>
            <input type="number" placeholder={String(settings?.defaultTaxRatePct ?? 28)} value={taxRate} onChange={(e) => setTaxRate(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <label className="block font-medium mb-1">Quotation Validity (Days)</label>
            <input type="number" placeholder={String(settings?.quotationValidityDays ?? 14)} value={validity} onChange={(e) => setValidity(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
        </div>
        <button type="button" onClick={handleSave} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium">
          <Save className="h-4 w-4" /> Save Defaults
        </button>
      </div>
    </div>
  );
}

export function BackupRestorePage() {
  const [confirmReset, setConfirmReset] = useState('');
  const [restoring, setRestoring] = useState(false);

  const handleExport = async () => {
    const backup = await exportFullBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `poeage-autodrive-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Complete JSON backup downloaded.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRestoring(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await restoreFullBackup(parsed);
      toast.success(`Backup restored: ${res.recordCount} records across ${res.tableCount} tables.`);
    } catch (err) {
      toast.error(`Restore failed: ${(err as Error).message}`);
    } finally {
      setRestoring(false);
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (confirmReset.trim() !== 'RESET') {
      toast.error('Please type RESET in capital letters to confirm.');
      return;
    }
    await resetDatabase();
    setConfirmReset('');
    toast.success('Demonstration data reset to fresh defaults.');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="Backup, Restore & Data Reset" subtitle="Versioned local JSON backup snapshots stored safely on your computer" />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="panel-card p-5 space-y-3">
          <h2 className="section-title">Export Backup Snapshot</h2>
          <p className="text-[12.5px] text-muted-foreground">Download all IndexedDB tables, settings, sequences, and activity history as a versioned JSON file.</p>
          <button type="button" onClick={handleExport} className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] font-medium">
            <Download className="h-4 w-4" /> Download JSON Backup
          </button>
        </div>

        <div className="panel-card p-5 space-y-3">
          <h2 className="section-title">Restore from Backup</h2>
          <p className="text-[12.5px] text-muted-foreground">Validates schema before transactionally replacing local records. Invalid files will never overwrite working data.</p>
          <label className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md border border-border bg-card hover:bg-surface text-[13px] font-medium cursor-pointer">
            <Upload className="h-4 w-4" /> {restoring ? 'Restoring…' : 'Choose Backup JSON'}
            <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
          </label>
        </div>
      </div>

      <div className="panel-card p-5 border-rose-200 dark:border-rose-900 space-y-3">
        <h2 className="section-title text-rose-600 dark:text-rose-400 flex items-center gap-2">
          <AlertTriangle className="h-4 w-4" /> Reset Demonstration Data
        </h2>
        <p className="text-[12.5px] text-muted-foreground">
          This removes all local changes and restores the original coherent demonstration dataset. Type <strong>RESET</strong> below to confirm.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            value={confirmReset}
            onChange={(e) => setConfirmReset(e.target.value)}
            placeholder="Type RESET to confirm"
            className="h-9 px-3 rounded-md border border-input bg-background text-[13px] max-w-xs"
          />
          <button
            type="button"
            onClick={handleReset}
            disabled={confirmReset.trim() !== 'RESET'}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-md bg-destructive text-destructive-foreground text-[13px] font-medium disabled:opacity-40"
          >
            <RotateCcw className="h-4 w-4" /> Reset Workspace
          </button>
        </div>
      </div>
    </div>
  );
}

export function PermissionsPage() {
  return (
    <div className="space-y-4">
      <PageHeader
        title="Roles & Permissions Matrix"
        subtitle="Frontend roles demonstrate operational behaviour and do not provide production-grade authentication or authorisation."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {ROLE_LIST.map((r) => (
          <div key={r.id} className="panel-card p-4 space-y-2">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-[15px]">{r.label}</h3>
              <span className="text-[11px] font-code px-2 py-0.5 rounded bg-surface">{r.permissions.length} perms</span>
            </div>
            <p className="text-[12.5px] text-muted-foreground">{r.description}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {r.permissions.slice(0, 8).map((p) => (
                <span key={p} className="text-[10.5px] px-1.5 py-0.5 rounded bg-primary/10 text-primary font-code">{p}</span>
              ))}
              {r.permissions.length > 8 && (
                <span className="text-[10.5px] px-1.5 py-0.5 rounded bg-surface text-muted-foreground">+{r.permissions.length - 8} more</span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(250).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" subtitle="Read-only local log of operational actions across modules" />
      <DataTable
        data={logs}
        exportFilename="activity-history"
        columns={[
          { key: 'createdAt', header: 'Timestamp', render: (r) => <span className="text-[12px] tabular-nums">{formatDateTime(r.createdAt)}</span> },
          { key: 'userName', header: 'User' },
          { key: 'role', header: 'Role', render: (r) => <StatusBadge status={r.role} /> },
          { key: 'module', header: 'Module' },
          { key: 'action', header: 'Action' },
          { key: 'reference', header: 'Reference', render: (r) => <span className="font-code text-[11.5px]">{r.reference}</span> },
        ]}
      />
    </div>
  );
}
