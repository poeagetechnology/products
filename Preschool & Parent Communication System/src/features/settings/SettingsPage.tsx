import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Download, Upload, RotateCcw, Save } from 'lucide-react';
import { db } from '@/database/db';
import { resetAndReseedDatabase } from '@/database/seed';
import { createBackupJSON, downloadBackupFile, restoreFromBackupJSON, validateBackupPayload } from '@/services/backup.service';
import { useAppStore } from '@/store/useAppStore';
import { Button, Card, FormField, PageHeader, inputCls } from '@/components/common/UIPrimitives';

export function SettingsPage() {
  const { theme, setTheme, parentReadingSize, setParentReadingSize, tableDensity, setTableDensity } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(25).toArray(), []) ?? [];

  const [instName, setInstName] = useState('');
  const [address, setAddress] = useState('');
  const [lateThreshold, setLateThreshold] = useState(15);
  const [graceMins, setGraceMins] = useState(15);

  useEffect(() => {
    if (settings) {
      setInstName(settings.institutionName);
      setAddress(settings.address);
      setLateThreshold(settings.lateArrivalThresholdMins);
      setGraceMins(settings.defaultGracePeriodMins);
    }
  }, [settings]);

  const saveSettings = async () => {
    if (!settings) return;
    await db.settings.update('default', {
      institutionName: instName,
      address,
      lateArrivalThresholdMins: Number(lateThreshold),
      defaultGracePeriodMins: Number(graceMins),
      updatedAt: new Date().toISOString(),
    });
    toast.success('Institution settings saved to IndexedDB.');
  };

  const handleBackup = async () => {
    const payload = await createBackupJSON();
    downloadBackupFile(payload);
    toast.success('Unencrypted JSON backup downloaded locally.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const val = validateBackupPayload(parsed);
      if (!val.valid) {
        toast.error(`Invalid backup: ${val.errors.join(' ')}`);
        return;
      }
      const res = await restoreFromBackupJSON(parsed);
      toast.success(`Restored ${res.restoredRows} records across ${res.restoredTables} tables.`);
    } catch {
      toast.error('Failed to parse or restore backup file.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all local data and re-seed the default fictional demonstration dataset?')) return;
    await resetAndReseedDatabase();
    toast.success('Demo database reset and re-seeded.');
  };

  return (
    <div className="space-y-6 animate-fade-in max-w-4xl">
      <PageHeader title="System Settings & Data Management" description="Configure institution profile, appearance, thresholds, backups, and demo data reset." />

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-bold font-heading">Institution Profile & Operational Rules</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <FormField label="Institution Name">
            <input className={inputCls} value={instName} onChange={(e) => setInstName(e.target.value)} />
          </FormField>
          <FormField label="Demo Address">
            <input className={inputCls} value={address} onChange={(e) => setAddress(e.target.value)} />
          </FormField>
          <FormField label="Late Arrival Threshold (mins)">
            <input type="number" className={inputCls} value={lateThreshold} onChange={(e) => setLateThreshold(Number(e.target.value))} />
          </FormField>
          <FormField label="Extended Care Grace Period (mins)">
            <input type="number" className={inputCls} value={graceMins} onChange={(e) => setGraceMins(Number(e.target.value))} />
          </FormField>
        </div>
        <Button size="sm" onClick={saveSettings}><Save className="w-3.5 h-3.5" /> Save Settings</Button>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-bold font-heading">Appearance & Accessibility</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <FormField label="Theme">
            <select className={inputCls} value={theme} onChange={(e) => setTheme(e.target.value as any)}>
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Preference</option>
            </select>
          </FormField>
          <FormField label="Parent Portal Reading Size">
            <select className={inputCls} value={parentReadingSize} onChange={(e) => setParentReadingSize(e.target.value as any)}>
              <option value="normal">Standard</option>
              <option value="large">Large (Readable)</option>
            </select>
          </FormField>
          <FormField label="Table Density">
            <select className={inputCls} value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)}>
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </FormField>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-bold font-heading">Backup, Restore & Reset Demo Data</h2>
        <p className="text-xs text-muted-foreground">
          Downloaded JSON backups are unencrypted local exports. Do not store real confidential child information.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button size="sm" onClick={handleBackup}><Download className="w-3.5 h-3.5" /> Download JSON Backup</Button>
          <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm rounded-lg border border-border bg-card hover:bg-muted cursor-pointer font-medium">
            <Upload className="w-3.5 h-3.5" /> Restore JSON Backup
            <input type="file" accept=".json" className="hidden" onChange={handleRestore} />
          </label>
          <Button size="sm" variant="danger" onClick={handleReset}><RotateCcw className="w-3.5 h-3.5" /> Reset Demo Data</Button>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-bold font-heading">Recent Activity Logs (Local, Not Tamper-Proof)</h2>
        <div className="divide-y max-h-64 overflow-y-auto text-xs">
          {logs.map((l) => (
            <div key={l.id} className="py-2 flex items-center justify-between gap-2">
              <div>
                <span className="font-semibold">{l.action}</span> — <span className="text-muted-foreground">{l.description}</span>
              </div>
              <span className="text-[11px] text-muted-foreground whitespace-nowrap">{l.userName}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
