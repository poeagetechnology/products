import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Upload, Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { initializeDatabase } from '@/database/seed';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/useAppStore';
import { PageHeader } from '@/components/common/PageHeader';
import { validateBackupPayload } from '@/services/business';
import { formatDateTime } from '@/utils/format';

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(25).toArray(), []) ?? [];
  const [instName, setInstName] = useState(settings?.instituteName ?? BRAND.demoInstitute.name);
  const [attThreshold, setAttThreshold] = useState(settings?.attendanceThresholdPct ?? 75);

  const handleSaveSettings = async () => {
    await db.settings.put({
      id: 'default',
      instituteName: instName || BRAND.demoInstitute.name,
      headOfficeAddress: BRAND.demoInstitute.headOffice,
      contactPhone: BRAND.demoInstitute.phone,
      contactEmail: BRAND.demoInstitute.email,
      website: BRAND.demoInstitute.website,
      signatoryLabel: BRAND.demoInstitute.signatoryLabel,
      currency: 'INR',
      attendanceThresholdPct: attThreshold,
      minPassPct: 40,
      minPracticalHoursPct: 80,
      stationSharingPolicy: '1:1 Dedicated',
      dateFormat: 'dd MMM yyyy',
      editorFontSize: 13,
      sidebarCompact: false,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Institution settings saved to IndexedDB.');
  };

  const handleExportBackup = async () => {
    const data: Record<string, unknown[]> = {};
    for (const table of db.tables) {
      data[table.name] = await table.toArray();
    }
    const payload = {
      app: BRAND.shortName,
      appVersion: BRAND.appVersion,
      schemaVersion: BRAND.schemaVersion,
      exportedAt: new Date().toISOString(),
      data,
    };
    const blob = new Blob([JSON.stringify(payload)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poeage-techacademy360-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Full JSON backup exported.');
  };

  const handleRestoreBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const parsed = JSON.parse(await file.text());
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        toast.error(check.reason);
        return;
      }
      await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
          const rows = parsed.data[table.name];
          if (Array.isArray(rows)) {
            await table.clear();
            await table.bulkPut(rows);
          }
        }
      });
      toast.success('Backup validated and restored successfully!');
    } catch {
      toast.error('Invalid JSON backup file. Existing records preserved.');
    }
    e.target.value = '';
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all local IndexedDB records back to the default demo dataset?')) return;
    await initializeDatabase(true);
    toast.success('Demo database reset successfully.');
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <PageHeader title="System Settings & Data Management" subtitle="Configure institution details, appearance, JSON backup/restore, and local activity history." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="surface-card p-5 space-y-4">
          <h3 className="font-heading text-sm font-bold">Institution &amp; Academic Rules</h3>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Institution Name</label>
            <input value={instName} onChange={(e) => setInstName(e.target.value)} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Minimum Attendance Threshold (%)</label>
            <input type="number" min={0} max={100} value={attThreshold} onChange={(e) => setAttThreshold(Number(e.target.value))} className="mt-1 w-full rounded-lg border bg-[var(--bg-elevated)] px-3 py-2 text-sm font-mono-num" />
          </div>
          <div>
            <label className="text-xs font-medium text-[var(--text-secondary)]">Appearance Theme</label>
            <div className="mt-1.5 flex gap-2">
              {(['light', 'dark', 'system'] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setTheme(m)}
                  className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize ${
                    theme === m ? 'border-blue-600 bg-blue-600 text-white' : 'bg-[var(--bg-elevated)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
          <button onClick={handleSaveSettings} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800">
            <Save className="h-3.5 w-3.5" /> Save Settings
          </button>
        </div>

        <div className="surface-card p-5 space-y-4">
          <h3 className="font-heading text-sm font-bold">Backup, Restore &amp; Demo Reset</h3>
          <p className="text-xs text-[var(--text-secondary)]">
            Export a full IndexedDB snapshot as JSON, validate &amp; restore from a previous backup, or reset demonstration data.
          </p>
          <div className="flex flex-wrap gap-2">
            <button onClick={handleExportBackup} className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800">
              <Download className="h-3.5 w-3.5" /> Export JSON Backup
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border bg-[var(--bg-elevated)] px-3.5 py-2 text-xs font-semibold hover:border-blue-400">
              <Upload className="h-3.5 w-3.5" /> Restore Backup
              <input type="file" accept=".json,application/json" onChange={handleRestoreBackup} className="hidden" />
            </label>
          </div>
          <div className="border-t pt-4">
            <button onClick={handleResetDemo} className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 hover:bg-red-100 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </button>
          </div>
        </div>
      </div>

      <div className="surface-card p-5 space-y-3">
        <h3 className="font-heading text-sm font-bold">Recent Activity Logs (Local Demonstration Log)</h3>
        <div className="space-y-2">
          {logs.map((l) => (
            <div key={l.id} className="surface-elevated flex flex-wrap items-center justify-between gap-2 p-2.5 text-xs">
              <div>
                <span className="font-semibold">{l.action}</span>
                <span className="mx-1.5 text-[var(--text-secondary)]">•</span>
                <span>{l.description}</span>
              </div>
              <span className="font-mono-num text-[11px] text-[var(--text-secondary)]">{formatDateTime(l.timestamp)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
