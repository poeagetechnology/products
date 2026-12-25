import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, ExternalLink, RefreshCw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { BRANDING } from '@/config/branding';
import { db } from '@/database/db';
import {
  clearAllDatabaseTables,
  exportDatabaseBackup,
  restoreDatabaseBackup,
  validateBackupPayload,
} from '@/database/backup/backupService';
import { ensureSeeded } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/useAppStore';
import { PageHeader } from '@/components/shared/PageHeader';
import { BrandLogo } from '@/components/branding/BrandLogo';
import { PoweredByPoeage } from '@/components/branding/BrandingPieces';
import { downloadTextFile } from '@/utils/format';

export const SettingsPage: React.FC = () => {
  const profile = useLiveQuery(() => db.bakeryProfiles.get('default-profile'), []);
  const settings = useLiveQuery(() => db.settings.get('default-settings'), []);
  const theme = useAppStore((s) => s.theme);
  const setTheme = useAppStore((s) => s.setTheme);
  const compactTables = useAppStore((s) => s.compactTables);
  const setCompactTables = useAppStore((s) => s.setCompactTables);

  const [resetText, setResetText] = useState('');
  const [restoreMsg, setRestoreMsg] = useState<string>('');

  const handleBackupDownload = async () => {
    const payload = await exportDatabaseBackup();
    downloadTextFile(
      `poeage-bakery-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
    toast.success('JSON backup downloaded.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupPayload(parsed);
      if (!validation.valid || !validation.payload) {
        setRestoreMsg(`Rejected: ${validation.error}`);
        toast.error(validation.error ?? 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(validation.payload);
      setRestoreMsg(`Restored ${validation.totalRecords} records successfully.`);
      toast.success(`Backup restored (${validation.totalRecords} records).`);
    } catch {
      setRestoreMsg('Failed to parse JSON backup file.');
      toast.error('Invalid JSON file.');
    }
    e.target.value = '';
  };

  const handleResetDemo = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capitals to confirm.');
      return;
    }
    await clearAllDatabaseTables();
    await ensureSeeded(true);
    setResetText('');
    toast.success('Demonstration database reset to fresh seed records.');
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Settings & Data Management"
        description="Configure appearance, fictional bakery profile, regional defaults, backups, and demo database reset."
      />

      <div className="bakery-card p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-app">Appearance &amp; Display</h2>
        <div className="flex flex-wrap gap-3 items-center">
          {(['light', 'dark', 'system'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTheme(t)}
              className={`rounded-lg border px-4 py-2 text-xs font-semibold capitalize cursor-pointer ${
                theme === t
                  ? 'border-[var(--color-primary)] bg-primary-bakery text-white'
                  : 'border-app bg-app text-app'
              }`}
            >
              {t} Theme
            </button>
          ))}
          <label className="ml-4 inline-flex items-center gap-2 text-xs text-app cursor-pointer">
            <input
              type="checkbox"
              checked={compactTables}
              onChange={(e) => setCompactTables(e.target.checked)}
              className="accent-[var(--color-primary)]"
            />
            Compact Table Mode
          </label>
        </div>
      </div>

      <div className="bakery-card p-5 space-y-3">
        <h2 className="font-heading text-lg font-semibold text-app">Fictional Bakery Profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-lg bg-app border border-app p-3">
            <div className="text-app-muted">Business Name</div>
            <div className="font-semibold text-app mt-0.5">{profile?.name ?? BRANDING.defaultBakeryName}</div>
          </div>
          <div className="rounded-lg bg-app border border-app p-3">
            <div className="text-app-muted">Location</div>
            <div className="font-semibold text-app mt-0.5">{profile?.city ?? 'Erode'}, {profile?.state ?? 'Tamil Nadu'}</div>
          </div>
          <div className="rounded-lg bg-app border border-app p-3">
            <div className="text-app-muted">Currency / Locale / Timezone</div>
            <div className="font-semibold text-app mt-0.5">
              {settings?.currency ?? 'INR'} • {settings?.locale ?? 'en-IN'} • {settings?.timezone ?? 'Asia/Kolkata'}
            </div>
          </div>
          <div className="rounded-lg bg-app border border-app p-3">
            <div className="text-app-muted">Costing &amp; Expiry Policy</div>
            <div className="font-semibold text-app mt-0.5">
              {settings?.costingPolicy ?? 'Weighted Average'} • Alert {settings?.expiryAlertDays ?? 3}d
            </div>
          </div>
        </div>
      </div>

      <div className="bakery-card p-5 space-y-4">
        <h2 className="font-heading text-lg font-semibold text-app">Backup &amp; Restore (IndexedDB JSON)</h2>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={handleBackupDownload}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <Download className="h-4 w-4" /> Download JSON Backup
          </button>
          <label className="inline-flex items-center gap-2 rounded-lg border border-app bg-surface px-4 py-2 text-xs font-semibold text-app hover:bg-surface-secondary cursor-pointer">
            <Upload className="h-4 w-4" /> Restore JSON Backup
            <input type="file" accept=".json,application/json" onChange={handleRestoreFile} className="hidden" />
          </label>
        </div>
        {restoreMsg && <p className="text-xs font-medium text-app-secondary">{restoreMsg}</p>}
      </div>

      <div className="bakery-card border-[#c24148]/40 p-5 space-y-3">
        <h2 className="font-heading text-lg font-semibold text-[#c24148]">Reset Demonstration Data</h2>
        <p className="text-xs text-app-secondary">
          This clears all browser-stored records and re-seeds fresh fictional bakery data. Type <strong>RESET</strong> to confirm.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={resetText}
            onChange={(e) => setResetText(e.target.value)}
            placeholder="Type RESET"
            className="rounded-lg border border-app bg-app px-3 py-2 text-xs font-semibold text-app w-44"
          />
          <button
            type="button"
            onClick={handleResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#c24148] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset Database
          </button>
        </div>
      </div>
    </div>
  );
};

export const HelpPage: React.FC = () => (
  <div className="space-y-4 max-w-4xl">
    <PageHeader
      title="Help & User Guide"
      description="Quick-start reference for exploring every interconnected bakery ERP workflow."
    />
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
      {[
        ['Retail POS Billing', 'Open Point of Sale, filter categories or scan a barcode, adjust quantities, hold/resume bills, split payments, and print 58mm/80mm demo receipts. Inventory deducts atomically using FEFO batch selection.'],
        ['Recipes, Costing & MRP', 'Inspect versioned recipes in Recipe Management, check margin vs markup in Ingredient Costing, and scale ingredient requirements in Production Planning.'],
        ['Batch Production', 'Create Production Orders and receive finished goods batches exactly once in Batch Production. Yield % and actual unit costs update automatically.'],
        ['Custom Cake Orders', 'Log birthday, wedding, and corporate cake orders, view the chronological Cake Order Calendar, record deposits, and print branded quotations.'],
        ['Procurement & Transfers', 'Receive Purchase Orders via Goods Receipt (GRN) to create ingredient batches, or receive Stock Transfers across branches.'],
        ['Backup & Persistence', 'All data is stored locally in IndexedDB via Dexie.js. Use Settings → Backup & Restore to export or safely validate and restore JSON snapshots.'],
      ].map(([title, body]) => (
        <div key={title} className="bakery-card p-4 space-y-1.5">
          <h3 className="font-heading text-base font-bold text-app">{title}</h3>
          <p className="text-xs leading-relaxed text-app-secondary">{body}</p>
        </div>
      ))}
    </div>
  </div>
);

export const AboutPage: React.FC = () => (
  <div className="max-w-3xl space-y-5">
    <PageHeader title="About Software" />
    <div className="bakery-card p-6 sm:p-8 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        <BrandLogo size="xl" />
        <div>
          <h2 className="font-heading text-2xl font-bold text-app">{BRANDING.productName}</h2>
          <p className="text-sm font-medium text-primary-bakery mt-0.5">{BRANDING.productTagline}</p>
          <p className="text-xs text-app-muted mt-1">Version {BRANDING.version} • Static Client-Side Demonstration</p>
        </div>
      </div>

      <div className="rounded-xl bg-surface-secondary p-4 space-y-1.5 text-sm">
        <div className="text-xs uppercase tracking-wider font-semibold text-app-muted">Developed By</div>
        <a
          href={BRANDING.companyWebsite}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 font-heading text-lg font-bold text-primary-bakery hover:underline"
        >
          {BRANDING.companyName} <ExternalLink className="h-4 w-4" />
        </a>
        <div className="text-xs text-app-secondary">{BRANDING.companyTagline}</div>
        <div className="text-xs text-app-muted">{BRANDING.companyWebsite}</div>
      </div>

      <div className="space-y-2 text-xs text-app-secondary leading-relaxed">
        <p className="font-semibold text-app">Demonstration Notice &amp; Limitations</p>
        <p>
          {BRANDING.demoNotice} No real payment processing, external delivery integrations, backend servers,
          databases, or regulatory compliance claims (FSSAI, HACCP, GST, statutory payroll, or GS1 registration) are
          provided in this demonstration build.
        </p>
      </div>

      <PoweredByPoeage />
    </div>
  </div>
);
