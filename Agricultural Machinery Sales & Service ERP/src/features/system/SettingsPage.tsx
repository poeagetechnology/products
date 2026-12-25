import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import {
  downloadBackupFile,
  exportDatabaseBackup,
  restoreDatabaseBackup,
  validateBackupPayload,
} from '@/database/backup';
import { resetDemoDatabase } from '@/database/seed/initDatabase';
import { useUIStore, type TableDensity, type ThemeMode } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { Modal } from '@/components/common/Modal';

export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity } = useUIStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const [businessName, setBusinessName] = useState('');
  const [taxReference, setTaxReference] = useState('');
  const [defaultTaxPercent, setDefaultTaxPercent] = useState(12);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  useEffect(() => {
    if (settings) {
      setBusinessName(settings.businessName);
      setTaxReference(settings.taxReference);
      setDefaultTaxPercent(settings.defaultTaxPercent);
    }
  }, [settings]);

  const handleSaveBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await db.settings.put({
      ...settings,
      businessName,
      taxReference,
      defaultTaxPercent: Number(defaultTaxPercent) || 12,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Business profile settings saved locally');
  };

  const handleExportBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadBackupFile(payload);
    toast.success('JSON backup downloaded');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const check = validateBackupPayload(raw);
      if (!check.valid || !check.payload) {
        toast.error(check.error ?? 'Invalid backup file');
        return;
      }
      await restoreDatabaseBackup(check.payload);
      toast.success(`Restored ${check.recordCount} records from backup`);
    } catch {
      toast.error('Failed to parse backup JSON file. Existing records preserved.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText !== 'RESET') {
      toast.error('Type RESET exactly to confirm.');
      return;
    }
    await resetDemoDatabase();
    toast.success('Demo database reset to fresh seed state');
    setResetOpen(false);
    setResetText('');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader title="Settings" subtitle="Configure business profile, appearance preferences, JSON backup/restore, and controlled demo reset." />

      {/* Business Profile */}
      <form onSubmit={handleSaveBusiness} className="rounded-[8px] border border-border bg-surface p-4 space-y-3 text-[13px]">
        <h2 className="font-heading text-lg font-bold">Business Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="sm:col-span-2">
            <label className="block font-medium mb-1">Dealership Name</label>
            <input value={businessName} onChange={(e) => setBusinessName(e.target.value)} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5" />
          </div>
          <div>
            <label className="block font-medium mb-1">Sample Tax Reference</label>
            <input value={taxReference} onChange={(e) => setTaxReference(e.target.value)} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 font-mono" />
          </div>
          <div>
            <label className="block font-medium mb-1">Default Demo Tax (%)</label>
            <input type="number" min={0} max={28} value={defaultTaxPercent} onChange={(e) => setDefaultTaxPercent(Number(e.target.value))} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
        </div>
        <button type="submit" className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">
          <Save className="h-3.5 w-3.5" /> Save Profile
        </button>
      </form>

      {/* Appearance */}
      <div className="rounded-[8px] border border-border bg-surface p-4 space-y-3 text-[13px]">
        <h2 className="font-heading text-lg font-bold">Appearance & Regional</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-medium mb-1">Theme Mode</label>
            <select value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              <option value="light">Light Theme</option>
              <option value="dark">Dark Theme</option>
              <option value="system">System Default</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Table Density</label>
            <select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as TableDensity)} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              <option value="comfortable">Comfortable</option>
              <option value="compact">Compact</option>
            </select>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div className="rounded-[8px] border border-border bg-surface p-4 space-y-3 text-[13px]">
        <h2 className="font-heading text-lg font-bold">Data Management (IndexedDB Local Storage)</h2>
        <p className="text-text-secondary">All records remain locally in your browser. Export a versioned JSON backup before restoring or resetting.</p>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={handleExportBackup} className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-background px-3 py-1.5 font-semibold hover:bg-surface-secondary">
            <Download className="h-3.5 w-3.5" /> Export Backup (JSON)
          </button>
          <label className="inline-flex items-center gap-1.5 rounded-[6px] border border-border bg-background px-3 py-1.5 font-semibold hover:bg-surface-secondary cursor-pointer">
            <Upload className="h-3.5 w-3.5" /> Restore Backup
            <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
          </label>
          <button type="button" onClick={() => setResetOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] border border-[#DC2626]/40 bg-[#DC2626]/10 px-3 py-1.5 font-semibold text-[#DC2626] hover:bg-[#DC2626]/20">
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </button>
        </div>
      </div>

      <Modal open={resetOpen} onOpenChange={setResetOpen} title="Reset Demonstration Database" description="This clears all local browser records and re-initializes the default fictional seed dataset." size="sm">
        <div className="space-y-3 text-[13px]">
          <p className="text-[#DC2626] font-medium">Type <strong>RESET</strong> below to confirm.</p>
          <input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 font-mono" />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setResetOpen(false)} className="rounded-[6px] border border-border px-3 py-1.5">Cancel</button>
            <button type="button" onClick={handleReset} disabled={resetText !== 'RESET'} className="rounded-[6px] bg-[#DC2626] px-4 py-1.5 font-semibold text-white disabled:opacity-40">
              Confirm Reset
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
