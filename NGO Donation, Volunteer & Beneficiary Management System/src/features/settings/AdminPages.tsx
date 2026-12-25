import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Download, RefreshCw, RotateCcw, Upload } from 'lucide-react';
import { db } from '@/database/db';
import { downloadJsonBackup, downloadZipBackup, restoreFromPayload, validateBackupPayload } from '@/database/backup';
import { ensureSeeded } from '@/database/seed';
import { BRAND, FINANCIAL_YEARS, ROLES } from '@/constants/ngo';
import { useAppStore } from '@/stores/appStore';
import { formatDate } from '@/utils/format';
import { BrandCredit, BrandLogo } from '@/components/common/Brand';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Label, PageHeader, Select } from '@/components/common/ui';
import type { RoleId } from '@/types/models';

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Activity History (Demo Log)"
        subtitle="Local IndexedDB activity trail — distinct from a tamper-proof production audit log"
      />
      <DataTable
        data={logs}
        exportTitle="Activity History"
        exportHeaders={['Timestamp', 'Actor', 'Module', 'Action', 'Ref', 'Summary']}
        exportRow={(l) => [l.timestamp, l.actor, l.module, l.action, l.entityRef ?? '', l.summary]}
        columns={[
          { accessorKey: 'timestamp', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue()).slice(0, 10)) },
          { accessorKey: 'actor', header: 'Actor' },
          { accessorKey: 'module', header: 'Module' },
          { accessorKey: 'action', header: 'Action' },
          { accessorKey: 'entityRef', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue() ?? '—')}</span> },
          { accessorKey: 'summary', header: 'Summary' },
        ]}
      />
    </div>
  );
}

export function RecycleBinPage() {
  const archivedDonors = useLiveQuery(() => db.donors.filter((d) => d.archived).toArray(), [], []);
  const restoreDonor = async (id: string, name: string) => {
    await db.donors.update(id, { archived: false, updatedAt: new Date().toISOString() });
    toast.success(`${name} restored from Recycle Bin.`);
  };
  return (
    <div className="space-y-4">
      <PageHeader title="Recycle Bin" subtitle="Restore archived records without losing historical references" />
      <Card className="p-4">
        <h2 className="mb-3 font-heading text-sm font-bold">Archived Donors ({archivedDonors.length})</h2>
        {archivedDonors.length === 0 ? (
          <p className="text-xs text-[var(--text-secondary)]">No archived donors currently in Recycle Bin.</p>
        ) : (
          <div className="space-y-2">
            {archivedDonors.map((d) => (
              <div key={d.id} className="flex items-center justify-between rounded-lg border border-[var(--border)] p-3 text-xs">
                <div>
                  <span className="font-mono mr-2">{d.ref}</span>
                  <span className="font-semibold">{d.name}</span>
                </div>
                <Button variant="outline" size="sm" onClick={() => restoreDonor(d.id, d.name)}>
                  <RotateCcw className="h-3.5 w-3.5 text-emerald-600" />
                  Restore
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme, activeFinancialYear, setActiveFinancialYear, roleId, setRoleId } = useAppStore();
  const [busy, setBusy] = useState(false);

  const handleReset = async () => {
    if (!window.confirm('Reset all local browser data back to the initial deterministic demo dataset?')) return;
    setBusy(true);
    try {
      await ensureSeeded(true);
      toast.success('Demo database reset successfully.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const val = validateBackupPayload(parsed);
      if (!val.valid || !val.payload) {
        toast.error(val.error ?? 'Invalid backup file.');
        return;
      }
      const res = await restoreFromPayload(val.payload, 'replace');
      toast.success(`Restored ${res.restoredRecords} records from backup.`);
    } catch (err) {
      toast.error((err as Error).message || 'Failed to restore backup.');
    }
    e.target.value = '';
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings & Data Management" subtitle="Preferences saved in LocalStorage; operational records in IndexedDB" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="font-heading text-base font-bold">Appearance & Demo Session</h2>
          <div>
            <Label>Theme Mode</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
              <option value="light">Light Mode</option>
              <option value="dark">Dark Mode</option>
              <option value="system">System Preference</option>
            </Select>
          </div>
          <div>
            <Label>Active Financial Year</Label>
            <Select value={activeFinancialYear} onChange={(e) => setActiveFinancialYear(e.target.value)}>
              {FINANCIAL_YEARS.map((fy) => <option key={fy} value={fy}>{fy}</option>)}
            </Select>
          </div>
          <div>
            <Label>Active Demo Role (Frontend Permissions)</Label>
            <Select value={roleId} onChange={(e) => setRoleId(e.target.value as RoleId)}>
              {ROLES.map((r) => <option key={r.id} value={r.id}>{r.label} — {r.scope}</option>)}
            </Select>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <h2 className="font-heading text-base font-bold">Backup, Restore & Reset</h2>
          <p className="text-xs text-[var(--text-secondary)]">
            Local browser storage may be cleared if site data is reset. Download a JSON or document-inclusive ZIP backup anytime.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => downloadJsonBackup().then(() => toast.success('JSON backup downloaded.'))}>
              <Download className="h-4 w-4" />
              JSON Backup
            </Button>
            <Button variant="outline" onClick={() => downloadZipBackup().then(() => toast.success('ZIP backup downloaded.'))}>
              <Download className="h-4 w-4" />
              ZIP Backup (with Docs)
            </Button>
            <label className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] px-3.5 text-sm font-medium hover:bg-[var(--surface-elevated)]">
              <Upload className="h-4 w-4" />
              Restore JSON
              <input type="file" accept=".json,application/json" className="hidden" onChange={handleRestoreJson} />
            </label>
          </div>
          <div className="border-t border-[var(--border)] pt-3">
            <Button variant="danger" size="sm" onClick={handleReset} disabled={busy}>
              <RefreshCw className="h-3.5 w-3.5" />
              {busy ? 'Resetting...' : 'Reset Demo Data'}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function HelpAboutPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Help & About" subtitle="Product identity, architecture, and demonstration disclaimers" />
      <Card className="p-6">
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
          <BrandLogo className="h-16 w-16 rounded-xl border border-[var(--border)] bg-white p-1" />
          <div>
            <h2 className="font-heading text-xl font-bold text-[var(--text-primary)]">{BRAND.fullName}</h2>
            <p className="text-sm text-[var(--text-secondary)]">{BRAND.tagline} • Version 1.0.0</p>
            <div className="mt-2"><BrandCredit className="text-sm" /></div>
          </div>
        </div>
        <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[var(--border)] pt-5 text-xs text-[var(--text-secondary)] md:grid-cols-2">
          <div>
            <h3 className="mb-1 font-semibold text-[var(--text-primary)]">Architecture</h3>
            <p>100% frontend-only React 19, TypeScript, Tailwind CSS v4, Zustand, and IndexedDB (Dexie.js). Zero backend, zero external databases, zero paid services, and zero required API keys.</p>
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-[var(--text-primary)]">Demonstration Safety & Limitations</h3>
            <p>All records are synthetic fictional data. Receipts and certificates carry explicit DEMO watermarks and are not valid for tax deductions (80G) or official accreditations. No real payments, emails, or government filings are executed.</p>
          </div>
        </div>
      </Card>
    </div>
  );
}
