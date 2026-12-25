import { useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Archive, Download, RefreshCcw, Shield, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { PageHeader } from '@/components/common/PageHeader';
import { ROLE_PERMISSIONS } from '@/app/permissions';
import { FINANCIAL_YEARS, ROLE_IDS, ROLE_LABELS, type RoleId } from '@/constants/branding';
import { downloadJsonBackup, downloadZipBackupWithDocuments, restoreFromBackup, validateBackupPayload, type BackupPayload } from '@/database/backup';
import { db, getStorageEstimate } from '@/database/db';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { usePreferenceStore, type ThemeMode } from '@/stores/preference.store';
import { formatBytes } from '@/utils/format';

export function SettingsPage() {
  const fileRef = useRef<HTMLInputElement>(null);
  const { theme, setTheme, activeRole, setActiveRole, financialYear, setFinancialYear } = usePreferenceStore();
  const [tab, setTab] = useState<'firm' | 'appearance' | 'permissions' | 'backup'>('firm');
  const [storageInfo, setStorageInfo] = useState<{ usage: number; quota: number } | null>(null);

  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const [firmName, setFirmName] = useState('');
  const [address, setAddress] = useState('');
  const [gstin, setGstin] = useState('');
  const [email, setEmail] = useState('');

  const saveFirm = async () => {
    await db.settings.update('default', {
      firmName: firmName || settings?.firmName,
      address: address || settings?.address,
      gstin: gstin || settings?.gstin,
      email: email || settings?.email,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Firm settings saved locally');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as BackupPayload;
      const check = validateBackupPayload(parsed);
      if (!check.valid) return toast.error(check.error);
      if (!window.confirm('Replace existing local IndexedDB data with this backup? This cannot be undone.')) return;
      const res = await restoreFromBackup(parsed, 'replace');
      toast.success(`Restored ${res.restoredRecords} records from backup`);
    } catch {
      toast.error('Malformed or unsupported backup file');
    }
    if (fileRef.current) fileRef.current.value = '';
  };

  const resetDemo = async () => {
    if (!window.confirm('Reset ALL data back to fresh initial demo records?')) return;
    await seedDatabaseIfEmpty(true);
    toast.success('Demo database reset to initial state');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings & Governance"
        description="Configure firm profile, theme, simulated role permissions, and IndexedDB backup/restore."
      />

      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {([
          ['firm', 'Firm Profile'],
          ['appearance', 'Appearance & FY'],
          ['permissions', 'Role Permissions (Demo)'],
          ['backup', 'Backup & Restore'],
        ] as const).map(([k, l]) => (
          <button
            key={k}
            type="button"
            onClick={() => {
              setTab(k);
              if (k === 'backup') getStorageEstimate().then(setStorageInfo);
            }}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === k ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}
          >
            {l}
          </button>
        ))}
      </div>

      {tab === 'firm' && settings && (
        <div className="max-w-2xl rounded-lg border border-border bg-card p-5 shadow-sm space-y-3 text-xs">
          <div><label className="font-medium">Firm Name</label><input defaultValue={settings.firmName} onChange={(e) => setFirmName(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Address</label><input defaultValue={settings.address} onChange={(e) => setAddress(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="font-medium">Demo GSTIN</label><input defaultValue={settings.gstin} onChange={(e) => setGstin(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 font-mono" /></div>
            <div><label className="font-medium">Email</label><input defaultValue={settings.email} onChange={(e) => setEmail(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          </div>
          <button type="button" onClick={saveFirm} className="rounded-md bg-navy px-4 py-2 text-xs font-semibold text-white hover:bg-tealbrand">
            Save Firm Profile
          </button>
        </div>
      )}

      {tab === 'appearance' && (
        <div className="max-w-lg rounded-lg border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
          <div>
            <label className="font-semibold">Theme Mode</label>
            <div className="mt-2 flex gap-2">
              {(['light', 'dark', 'system'] as ThemeMode[]).map((t) => (
                <button key={t} type="button" onClick={() => setTheme(t)} className={`rounded-md border px-4 py-2 capitalize font-medium ${theme === t ? 'border-navy bg-navy text-white' : 'border-border hover:bg-muted'}`}>
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="font-semibold">Active Financial Year</label>
            <select value={financialYear} onChange={(e) => setFinancialYear(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">
              {FINANCIAL_YEARS.map((fy) => <option key={fy} value={fy}>FY {fy}</option>)}
            </select>
          </div>
        </div>
      )}

      {tab === 'permissions' && (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200">
            <div className="flex items-center gap-2"><Shield className="h-4 w-4" /> Frontend-only simulated permissions — not production security or real authentication.</div>
            <select value={activeRole} onChange={(e) => setActiveRole(e.target.value as RoleId)} className="h-8 rounded border border-input bg-card px-2 text-xs text-foreground">
              {ROLE_IDS.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {ROLE_IDS.map((r) => (
              <div key={r} className={`rounded-lg border p-3 text-xs ${activeRole === r ? 'border-tealbrand bg-tealbrand/5' : 'border-border bg-card'}`}>
                <div className="font-heading text-sm font-bold">{ROLE_LABELS[r]}</div>
                <p className="mt-1 text-muted-foreground">{ROLE_PERMISSIONS[r].description}</p>
                <div className="mt-2 flex flex-wrap gap-1">
                  {ROLE_PERMISSIONS[r].actions.map((a) => (
                    <span key={a} className="rounded bg-muted px-1.5 py-0.5 text-[10px] capitalize">{a.replace('_', ' ')}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'backup' && (
        <div className="max-w-2xl rounded-lg border border-border bg-card p-5 shadow-sm space-y-4 text-xs">
          <p className="text-muted-foreground">
            All data resides in your browser's IndexedDB. Clearing browser site data, using incognito mode, or storage eviction will erase local records. Use JSON or ZIP backups regularly.
          </p>
          {storageInfo && (
            <div className="rounded-md border border-border bg-muted/40 p-3 tabular-nums">
              Estimated Storage Used: <strong>{formatBytes(storageInfo.usage)}</strong> / Quota: <strong>{formatBytes(storageInfo.quota)}</strong>
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={downloadJsonBackup} className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3.5 py-2 font-semibold text-white hover:bg-tealbrand">
              <Download className="h-3.5 w-3.5" /> Export JSON Backup
            </button>
            <button type="button" onClick={downloadZipBackupWithDocuments} className="inline-flex items-center gap-1.5 rounded-md bg-tealbrand px-3.5 py-2 font-semibold text-white hover:bg-navy">
              <Archive className="h-3.5 w-3.5" /> Export ZIP (with Docs)
            </button>
            <input ref={fileRef} type="file" accept=".json" onChange={handleImportFile} className="hidden" />
            <button type="button" onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-md border border-border px-3.5 py-2 font-medium hover:bg-muted">
              <Upload className="h-3.5 w-3.5" /> Restore JSON
            </button>
            <button type="button" onClick={resetDemo} className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-red-50 px-3.5 py-2 font-medium text-red-700 hover:bg-red-100 dark:bg-red-950/40 dark:text-red-300 dark:border-red-800">
              <RefreshCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
