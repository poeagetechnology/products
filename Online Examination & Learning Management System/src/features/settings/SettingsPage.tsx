import React, { useState } from 'react';
import { toast } from 'sonner';
import { Download, RotateCcw, Upload } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { useAppStore, type ThemeMode } from '@/store/useAppStore';
import { exportDatabaseBackup, restoreDatabaseBackup, validateBackupPayload } from '@/services/backup.service';
import { resetDemoDatabase } from '@/database/seed';
import { BRAND_CONFIG } from '@/config/brand';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme, readingScale, setReadingScale } = useAppStore();
  const [busy, setBusy] = useState(false);

  const handleBackup = async () => {
    setBusy(true);
    try {
      const payload = await exportDatabaseBackup();
      toast.success(`Backup exported (${Object.keys(payload.counts).length} tables).`);
    } catch {
      toast.error('Backup export failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.payload) {
        toast.error(check.error ?? 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(check.payload);
      toast.success('Backup restored successfully. Refreshing state...');
      setTimeout(() => window.location.reload(), 600);
    } catch {
      toast.error('Failed to parse backup JSON. Existing data was left untouched.');
    }
  };

  const handleReset = async () => {
    if (!window.confirm('Reset all local IndexedDB data back to the initial demonstration seed?')) return;
    setBusy(true);
    try {
      await resetDemoDatabase();
      toast.success('Demo database reset successfully.');
      setTimeout(() => window.location.reload(), 500);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="System Settings & Data Management"
        description="Appearance, reading accessibility, JSON backup & restore, and demonstration reset."
      />

      <div className="rounded-lg border bg-card p-5 space-y-4">
        <h3 className="text-sm font-semibold">Appearance &amp; Accessibility</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium block mb-1.5">Theme Mode</label>
            <div className="flex gap-2">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`h-8 flex-1 rounded-md border text-xs font-medium capitalize ${
                    theme === t ? 'bg-primary text-primary-foreground border-primary' : 'hover:bg-muted'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="text-xs font-medium block mb-1.5">Learner Reading Font Scale ({Math.round(readingScale * 100)}%)</label>
            <input
              type="range"
              min={0.85}
              max={1.35}
              step={0.05}
              value={readingScale}
              onChange={(e) => setReadingScale(Number(e.target.value))}
              className="w-full"
            />
          </div>
        </div>
      </div>

      <div className="rounded-lg border bg-card p-5 space-y-4">
        <h3 className="text-sm font-semibold">Local IndexedDB Backup &amp; Restore</h3>
        <p className="text-xs text-muted-foreground">
          Exports structured records as a validated JSON file (excludes local binary media blobs). Invalid backups are rejected without modifying your existing database.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <button
            disabled={busy}
            onClick={handleBackup}
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-4 text-xs font-medium text-primary-foreground hover:bg-primary/90"
          >
            <Download className="h-4 w-4" /> Export JSON Backup
          </button>
          <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-md border bg-background px-4 text-xs font-medium hover:bg-muted">
            <Upload className="h-4 w-4" /> Restore from JSON
            <input
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => e.target.files?.[0] && handleRestore(e.target.files[0])}
            />
          </label>
          <button
            disabled={busy}
            onClick={handleReset}
            className="inline-flex h-9 items-center gap-1.5 rounded-md border border-red-200 px-4 text-xs font-medium text-red-600 hover:bg-red-50"
          >
            <RotateCcw className="h-4 w-4" /> Reset Demo Data
          </button>
        </div>
      </div>

      <div className="rounded-lg border bg-muted/30 p-5 text-xs text-muted-foreground space-y-1">
        <p><strong className="text-foreground">Product:</strong> {BRAND_CONFIG.productName} ({BRAND_CONFIG.productShortName}) v{BRAND_CONFIG.applicationVersion}</p>
        <p><strong className="text-foreground">Developer:</strong> {BRAND_CONFIG.developerName} — {BRAND_CONFIG.developerTagline}</p>
        <p><strong className="text-foreground">Security Disclaimer:</strong> This application is a frontend-only demonstration workspace. Browser storage, timers, roles, and answer keys are inspectable locally and not intended for high-stakes official examinations.</p>
      </div>
    </div>
  );
};
