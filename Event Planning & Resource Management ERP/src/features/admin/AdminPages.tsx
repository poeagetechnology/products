import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Upload, RotateCcw, Sun, Moon, ExternalLink, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { resetDemoDatabase } from '@/database/seed/seedData';
import { downloadJsonBackup, validateBackupPayload, restoreJsonBackup, type BackupPayload } from '@/database/backup/backupService';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/stores/appStore';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { BrandLogo, PoweredByAttribution } from '@/components/ui/BrandLogo';
import { btnPrimary, btnSecondary, btnDanger, inputCls } from '@/components/ui/Modal';
import { formatDateTime } from '@/utils/format';

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(200).toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Activity History"
        description="Local demonstration activity log — not a tamper-proof or statutory audit system."
      />
      <SectionCard title="Recent Local Operations" subtitle={`${logs.length} recorded entries`}>
        <div className="divide-y divide-border text-xs">
          {logs.map((l) => (
            <div key={l.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 py-2.5">
              <div>
                <span className="rounded bg-secondary px-1.5 py-0.5 font-mono text-[10px] mr-2">{l.module}</span>
                <span className="font-semibold text-foreground">{l.summary}</span>
                <div className="text-[11px] text-muted-foreground mt-0.5">
                  By {l.userName} · Ref: <span className="font-mono">{l.recordRef}</span> · Action: {l.actionType}
                </div>
              </div>
              <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">{formatDateTime(l.timestamp)}</span>
            </div>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

export function DocumentsPage() {
  const docs = useLiveQuery(() => db.documents.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Document Library"
        description="Centralized metadata repository for event briefs, run sheets, contracts and completion reports."
      />
      <SectionCard title="Stored Documents" subtitle={`${docs.length} demonstration document records`}>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="border-b border-border bg-secondary/60 text-left text-muted-foreground">
              <tr><th className="p-2.5">Ref #</th><th className="p-2.5">Title</th><th className="p-2.5">Category</th><th className="p-2.5">Event</th><th className="p-2.5">File</th><th className="p-2.5">Size</th><th className="p-2.5">Uploaded By</th></tr>
            </thead>
            <tbody className="divide-y divide-border">
              {docs.map((d) => (
                <tr key={d.id}>
                  <td className="p-2.5 font-mono text-primary">{d.refNumber}</td>
                  <td className="p-2.5 font-medium">{d.title}</td>
                  <td className="p-2.5">{d.category}</td>
                  <td className="p-2.5">{events.find((e) => e.id === d.eventId)?.name || '—'}</td>
                  <td className="p-2.5 font-mono text-muted-foreground">{d.fileName}</td>
                  <td className="p-2.5 tabular-nums">{Math.round(d.fileSizeBytes / 1024)} KB</td>
                  <td className="p-2.5">{d.uploadedBy}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </SectionCard>
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity } = useAppStore();
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [resetConfirm, setResetConfirm] = useState('');

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const val = validateBackupPayload(parsed);
      if (!val.valid) {
        toast.error(val.error || 'Invalid backup file');
        return;
      }
      await restoreJsonBackup(parsed as BackupPayload);
      toast.success('Backup restored successfully');
    } catch {
      toast.error('Failed to parse backup JSON file');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetConfirm !== 'RESET') {
      toast.error('Type RESET exactly to confirm.');
      return;
    }
    await resetDemoDatabase();
    setResetConfirm('');
    toast.success('Demonstration database reset to default seed state.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Settings & Data Management"
        description="Configure appearance, table density, view branches, and manage local IndexedDB backups."
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="Appearance & Preferences">
          <div className="space-y-4 text-xs">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">Theme Mode</div>
                <div className="text-muted-foreground">Persists in browser LocalStorage</div>
              </div>
              <div className="inline-flex rounded-btn border border-border p-0.5">
                <button type="button" onClick={() => setTheme('light')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${theme === 'light' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
                  <Sun className="h-3.5 w-3.5" /> Light
                </button>
                <button type="button" onClick={() => setTheme('dark')} className={`inline-flex items-center gap-1 rounded px-2.5 py-1 ${theme === 'dark' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
                  <Moon className="h-3.5 w-3.5" /> Dark
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold text-foreground">Table Row Density</div>
                <div className="text-muted-foreground">Applies across all ERP tables</div>
              </div>
              <div className="inline-flex rounded-btn border border-border p-0.5">
                {(['comfortable', 'compact'] as const).map((d) => (
                  <button key={d} type="button" onClick={() => setTableDensity(d)} className={`capitalize rounded px-2.5 py-1 ${tableDensity === d ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>

        <SectionCard title="Business Branches">
          <div className="divide-y divide-border text-xs">
            {branches.map((b) => (
              <div key={b.id} className="flex items-center justify-between py-2">
                <div>
                  <span className="font-mono text-primary font-semibold mr-2">{b.code}</span>
                  <span className="font-medium text-foreground">{b.name}</span>
                  <div className="text-[11px] text-muted-foreground">{b.city}, {b.state} · Mgr: {b.managerName}</div>
                </div>
                <span className="text-[11px] text-status-success font-medium">Active</span>
              </div>
            ))}
          </div>
        </SectionCard>

        <SectionCard title="Backup & Restore (JSON)">
          <p className="text-xs text-muted-foreground mb-3">
            Export all persistent IndexedDB tables as a versioned JSON snapshot, or restore from a previous backup.
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={async () => { await downloadJsonBackup(); toast.success('Backup JSON downloaded'); }} className={btnPrimary}>
              <Download className="h-4 w-4" /> Download Backup
            </button>
            <label className={`${btnSecondary} cursor-pointer`}>
              <Upload className="h-4 w-4" /> Restore Backup
              <input type="file" accept="application/json" onChange={handleRestore} className="hidden" />
            </label>
          </div>
        </SectionCard>

        <SectionCard title="Reset Demonstration Data">
          <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 p-3 text-xs mb-3">
            <ShieldAlert className="h-4 w-4 text-status-warning shrink-0 mt-0.5" />
            <p className="text-muted-foreground">Type <strong className="text-foreground font-mono">RESET</strong> below to wipe local modifications and re-seed the default Tamil Nadu demo dataset.</p>
          </div>
          <div className="flex gap-2">
            <input className={inputCls} placeholder="Type RESET" value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} />
            <button type="button" onClick={handleReset} disabled={resetConfirm !== 'RESET'} className={btnDanger}>
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Help & About Software" description="Product identity, demonstration disclosures and developer attribution." />
      <SectionCard>
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pb-4 border-b border-border">
          <BrandLogo size="lg" />
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">{BRAND.fullName}</h2>
            <p className="text-sm text-primary font-medium">{BRAND.tagline}</p>
            <p className="text-xs text-muted-foreground mt-1">Version {BRAND.version} · Default Currency: INR (₹) · Timezone: {BRAND.timezone}</p>
          </div>
        </div>
        <div className="mt-4 space-y-2.5 text-xs text-muted-foreground leading-relaxed">
          <p><strong className="text-foreground">Developer:</strong> {BRAND.developer} — “{BRAND.companyTagline}”</p>
          <p>
            <strong className="text-foreground">Official Website:</strong>{' '}
            <a href={BRAND.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline font-medium">
              {BRAND.website} <ExternalLink className="h-3 w-3" />
            </a>
          </p>
          <p className="rounded-lg border border-amber-200 bg-amber-50/60 dark:border-amber-900/40 dark:bg-amber-950/20 p-3 text-amber-900 dark:text-amber-200">
            <strong>Demonstration Notice:</strong> {BRAND.demoNotice} Simulated roles, recorded payments, vendor confirmations,
            tax rates, venue capacities and floor plans are illustrative only and do not connect to external servers, payment gateways,
            email/WhatsApp APIs, or certified statutory systems.
          </p>
          <div className="pt-2"><PoweredByAttribution /></div>
        </div>
      </SectionCard>
    </div>
  );
}
