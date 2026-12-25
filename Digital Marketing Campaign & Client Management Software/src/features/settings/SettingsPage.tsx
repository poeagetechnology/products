import { useState, useRef } from 'react';
import { Download, Upload, RotateCcw, Sun, Moon, Monitor } from 'lucide-react';
import { toast } from 'sonner';
import { useAppStore } from '@/stores/useAppStore';
import { ROLES, type UserRoleId } from '@/config/roles';
import {
  downloadBackupFile,
  exportBackupJSON,
  resetDemoData,
  restoreBackupPayload,
  validateBackupPayload,
} from '@/database/backup';
import { PageHeader } from '@/components/common/PageHeader';

export function SettingsPage() {
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const tableDensity = useAppStore((s) => s.tableDensity);
  const setTableDensity = useAppStore((s) => s.setTableDensity);
  const activeRole = useAppStore((s) => s.activeRole);
  const setActiveRole = useAppStore((s) => s.setActiveRole);

  const fileRef = useRef<HTMLInputElement>(null);
  const [resetText, setResetText] = useState('');
  const [busy, setBusy] = useState(false);

  const handleBackup = async () => {
    const payload = await exportBackupJSON();
    downloadBackupFile(payload);
    toast.success('Exported versioned JSON backup');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.payload) {
        toast.error(check.error ?? 'Invalid backup file. Current data preserved.');
        return;
      }
      await restoreBackupPayload(check.payload);
      toast.success('Backup restored successfully');
    } catch {
      toast.error('Failed to parse JSON backup file. Current data preserved.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Type RESET exactly to confirm.');
      return;
    }
    setBusy(true);
    try {
      await resetDemoData();
      setResetText('');
      toast.success('Demonstration data reset cleanly.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Settings & Data Management"
        description="Configure appearance, simulated user role, table density, JSON backup/restore and controlled demo reset."
      />

      {/* Appearance */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-heading text-lg font-bold">Appearance</h2>
        <div className="flex flex-wrap gap-2">
          {[
            { id: 'light', label: 'Light', icon: Sun },
            { id: 'dark', label: 'Dark', icon: Moon },
            { id: 'system', label: 'System', icon: Monitor },
          ].map((opt) => {
            const Icon = opt.icon;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTheme(opt.id as 'light' | 'dark' | 'system')}
                className={`inline-flex h-9 items-center gap-2 rounded-lg border px-3.5 text-[13px] font-medium ${
                  theme === opt.id
                    ? 'border-primary bg-accent text-accent-foreground'
                    : 'border-border bg-background hover:bg-secondary'
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>

        <div>
          <label className="block text-[12px] font-semibold mb-1.5">Table Density</label>
          <select
            value={tableDensity}
            onChange={(e) => setTableDensity(e.target.value as 'comfortable' | 'compact')}
            className="h-9 rounded-md border border-input bg-background px-3 text-[13px]"
          >
            <option value="comfortable">Comfortable</option>
            <option value="compact">Compact</option>
          </select>
        </div>
      </div>

      {/* Simulated Role */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-3">
        <h2 className="font-heading text-lg font-bold">Simulated User Role</h2>
        <p className="text-[12.5px] text-muted-foreground">
          Controls visible sidebar groups and simulated actions. This is a frontend-only demonstration, not production-grade security.
        </p>
        <select
          value={activeRole}
          onChange={(e) => setActiveRole(e.target.value as UserRoleId)}
          className="h-9 w-full max-w-sm rounded-md border border-input bg-background px-3 text-[13px]"
        >
          {ROLES.map((r) => (
            <option key={r.id} value={r.id}>{r.label}</option>
          ))}
        </select>
      </div>

      {/* Backup & Restore */}
      <div className="rounded-xl border border-border bg-card p-5 space-y-4">
        <h2 className="font-heading text-lg font-bold">IndexedDB Backup &amp; Restore</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => void handleBackup()}
            className="inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-4 text-[13px] font-semibold text-primary-foreground hover:opacity-90"
          >
            <Download className="h-4 w-4" />
            Export JSON Backup
          </button>
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-background px-4 text-[13px] font-medium hover:bg-secondary"
          >
            <Upload className="h-4 w-4" />
            Restore Backup
          </button>
          <input ref={fileRef} type="file" accept="application/json" onChange={(e) => void handleRestoreFile(e)} className="hidden" />
        </div>
      </div>

      {/* Controlled Demo Reset */}
      <div className="rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50/60 dark:bg-rose-950/20 p-5 space-y-3">
        <h2 className="font-heading text-lg font-bold text-rose-700 dark:text-rose-300">Controlled Demo Reset</h2>
        <p className="text-[12.5px] text-rose-800/90 dark:text-rose-200/80">
          This replaces all local IndexedDB records with a fresh coherent demonstration dataset. Type <strong>RESET</strong> to enable.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={resetText}
            onChange={(e) => setResetText(e.target.value)}
            placeholder="Type RESET"
            className="h-9 rounded-md border border-rose-300 bg-background px-3 text-[13px] w-44"
          />
          <button
            type="button"
            disabled={resetText.trim() !== 'RESET' || busy}
            onClick={() => void handleReset()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-rose-600 px-4 text-[13px] font-semibold text-white disabled:opacity-40 hover:bg-rose-700"
          >
            <RotateCcw className="h-4 w-4" />
            {busy ? 'Resetting...' : 'Reset Demo Data'}
          </button>
        </div>
      </div>
    </div>
  );
}
