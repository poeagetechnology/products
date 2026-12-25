import { useLiveQuery } from 'dexie-react-hooks';
import { Database, Download, RefreshCw, Shield, Upload } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { BRANDING } from '../../config/branding';
import { ROLES, type RoleKey } from '../../config/permissions';
import { db } from '../../database/db';
import { resetAndReseedDatabase } from '../../database/seed/seedData';
import { useAppStore } from '../../stores/appStore';

export function SettingsPage({ section = 'business' }: { section?: string }) {
  const { theme, setTheme, tableDensity, setTableDensity, activeRole, setActiveRole } = useAppStore();
  const profile = useLiveQuery(() => db.businessProfile.get('default'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [resetting, setResetting] = useState(false);

  const exportBackup = async () => {
    try {
      const payload: Record<string, unknown> = {
        app: BRANDING.shortProductName,
        version: BRANDING.version,
        exportedAt: new Date().toISOString(),
        tables: {},
      };
      const tablesObj: Record<string, unknown[]> = {};
      for (const t of db.tables) {
        tablesObj[t.name] = await t.toArray();
      }
      payload.tables = tablesObj;
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `poeage-civil-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Full JSON database backup downloaded');
    } catch (err) {
      toast.error(`Backup failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
    }
  };

  const handleRestore = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as { tables?: Record<string, unknown[]> };
        if (!parsed.tables || typeof parsed.tables !== 'object') {
          toast.error('Invalid backup file schema');
          return;
        }
        if (!window.confirm('Restore backup? Existing browser records will be replaced.')) return;
        for (const t of db.tables) {
          const rows = parsed.tables[t.name];
          if (Array.isArray(rows)) {
            await t.clear();
            if (rows.length > 0) await t.bulkPut(rows);
          }
        }
        toast.success('Backup restored successfully');
      } catch (err) {
        toast.error(`Restore failed: ${err instanceof Error ? err.message : 'Invalid JSON'}`);
      }
    };
    reader.readAsText(file);
  };

  const handleResetDemo = async () => {
    if (!window.confirm('Reset all local browser data and regenerate realistic demo records?')) return;
    setResetting(true);
    try {
      await resetAndReseedDatabase();
      toast.success('Demo database reset and reseeded');
      window.location.reload();
    } catch (err) {
      toast.error(`Reset failed: ${err instanceof Error ? err.message : 'Unknown error'}`);
      setResetting(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Settings & System Administration"
        description="Business profile, branches, appearance, demo roles, local IndexedDB backup/restore, and reset controls."
        badge={section.toUpperCase()}
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Business Profile */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <div className="flex items-center gap-3">
            <img
              src={BRANDING.localLogoUrl}
              onError={(e) => { (e.currentTarget as HTMLImageElement).src = BRANDING.remoteLogoUrl; }}
              alt="Poeage"
              className="h-12 w-12 rounded-lg border border-border bg-white object-contain p-1"
            />
            <div>
              <h2 className="font-heading text-sm font-bold text-text">{profile?.businessName ?? BRANDING.companyName}</h2>
              <p className="text-xs text-text-secondary">{BRANDING.fullProductName}</p>
            </div>
          </div>
          <dl className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border">
            <div><dt className="text-text-secondary">City / State</dt><dd className="font-medium text-text">{profile?.city ?? 'Coimbatore'}, {profile?.state ?? 'Tamil Nadu'}</dd></div>
            <div><dt className="text-text-secondary">Currency</dt><dd className="font-medium text-text">INR (₹) · Indian Format</dd></div>
            <div><dt className="text-text-secondary">OT Multiplier</dt><dd className="font-mono-tech font-medium text-text">{profile?.overtimeMultiplier ?? 1.5}x</dd></div>
            <div><dt className="text-text-secondary">Default Tax</dt><dd className="font-mono-tech font-medium text-text">{profile?.defaultTaxRate ?? 18}%</dd></div>
            <div className="col-span-2"><dt className="text-text-secondary">Website</dt><dd><a href={BRANDING.officialWebsite} target="_blank" rel="noreferrer" className="text-primary hover:underline">{BRANDING.officialWebsite}</a></dd></div>
          </dl>
        </div>

        {/* Appearance & Regional */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="font-heading text-sm font-bold text-text">Appearance &amp; Workspace Preferences</h2>
          <div className="space-y-2 text-xs">
            <label className="block font-medium text-text">Theme Mode</label>
            <div className="flex gap-2">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => setTheme(t)}
                  className={`rounded-md border px-3 py-1.5 capitalize font-medium ${theme === t ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface-muted text-text-secondary'}`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 text-xs pt-2">
            <label className="block font-medium text-text">Table Density</label>
            <div className="flex gap-2">
              {(['compact', 'comfortable'] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setTableDensity(d)}
                  className={`rounded-md border px-3 py-1.5 capitalize font-medium ${tableDensity === d ? 'border-primary bg-primary/10 text-primary' : 'border-border bg-surface-muted text-text-secondary'}`}
                >
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-2 text-xs pt-2">
            <label className="block font-medium text-text flex items-center gap-1.5"><Shield className="h-3.5 w-3.5 text-primary" /> Active Demonstration Role</label>
            <select
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as RoleKey)}
              className="w-full rounded-md border border-border bg-surface-muted px-2.5 py-2 text-xs text-text"
            >
              {ROLES.map((r) => <option key={r.key} value={r.key}>{r.label} — {r.description}</option>)}
            </select>
          </div>
        </div>

        {/* Branches */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-2">
          <h2 className="font-heading text-sm font-bold text-text">Operating Branches ({branches.length})</h2>
          <div className="divide-y divide-border/70 text-xs">
            {branches.map((b) => (
              <div key={b.id} className="py-2 flex items-center justify-between">
                <div>
                  <p className="font-semibold text-text">{b.name}</p>
                  <p className="text-[11px] text-text-secondary">{b.address} · Mgr: {b.managerName}</p>
                </div>
                <span className="font-mono-tech text-[11px] text-primary font-semibold">{b.code}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Backup, Restore & Reset */}
        <div className="rounded-lg border border-border bg-surface p-4 space-y-3">
          <h2 className="font-heading text-sm font-bold text-text flex items-center gap-1.5">
            <Database className="h-4 w-4 text-primary" /> Local IndexedDB Data Management
          </h2>
          <p className="text-xs text-text-secondary">
            Database <code className="font-mono-tech text-text">{BRANDING.dbName}</code> runs locally in this browser origin. Changes persist across refreshes and restarts with no external server.
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => void exportBackup()}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
            >
              <Download className="h-3.5 w-3.5" /> Export JSON Backup
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-border bg-surface-muted px-3 py-1.5 text-xs font-medium text-text hover:bg-surface">
              <Upload className="h-3.5 w-3.5" /> Restore Backup
              <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
            </label>
            <button
              type="button"
              disabled={resetting}
              onClick={() => void handleResetDemo()}
              className="inline-flex items-center gap-1.5 rounded-md border border-red-500/40 bg-red-500/10 px-3 py-1.5 text-xs font-semibold text-red-700 dark:text-red-300 hover:bg-red-500/20"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${resetting ? 'animate-spin' : ''}`} /> Reset Demo Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
