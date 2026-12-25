import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { db, exportDatabaseBackup, restoreDatabaseBackup } from '@/database/db';
import { seedDemoDatabase } from '@/database/seed/seedData';
import { useAppStore } from '@/stores/appStore';
import { ROLES } from '@/config/permissions';
import { BRANDING } from '@/config/branding';
import { downloadBlob } from '@/services/export/exportService';
import { Badge, Button, Card, Input, Label, PageHeader, Select } from '@/components/ui/primitives';
import { formatDate } from '@/utils/format';

export const PracticeSettingsPage: React.FC = () => {
  const profile = useLiveQuery(() => db.practiceProfile.get('default'), []);
  const [form, setForm] = useState<any>({});

  useEffect(() => {
    if (profile) setForm(profile);
  }, [profile]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await db.practiceProfile.put({ ...form, id: 'default', updatedAt: new Date().toISOString() });
    toast.success('Practice profile updated.');
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Practice Profile & Configuration" subtitle="Configure branding, GST defaults, drawing conventions, and document footers." />
      <Card className="p-5">
        <form onSubmit={save} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2 flex items-center gap-3 pb-3 border-b border-[var(--border)]">
            <img src={BRANDING.logoUrl} alt="Poeage Logo" className="h-12 w-12 object-contain rounded border border-[var(--border)] bg-white p-1" />
            <div>
              <div className="text-sm font-bold">{BRANDING.fullName}</div>
              <div className="text-xs text-[var(--text-secondary)]">{BRANDING.poweredBy} · {BRANDING.companyTagline}</div>
            </div>
          </div>
          <div><Label>Practice Name</Label><Input value={form.practiceName ?? ''} onChange={(e) => setForm({ ...form, practiceName: e.target.value })} /></div>
          <div><Label>Short Name</Label><Input value={form.shortName ?? ''} onChange={(e) => setForm({ ...form, shortName: e.target.value })} /></div>
          <div><Label>Address</Label><Input value={form.address ?? ''} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><Label>City / State</Label><Input value={form.city ?? ''} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><Label>Phone</Label><Input value={form.phone ?? ''} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Email</Label><Input value={form.email ?? ''} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>GSTIN Reference (Demo)</Label><Input value={form.gstin ?? ''} onChange={(e) => setForm({ ...form, gstin: e.target.value })} /></div>
          <div><Label>Default GST Rate (%)</Label><Input type="number" value={form.defaultGstRate ?? 18} onChange={(e) => setForm({ ...form, defaultGstRate: Number(e.target.value) })} /></div>
          <div className="sm:col-span-2"><Label>Drawing Number Format</Label><Input value={form.drawingNumberFormat ?? ''} onChange={(e) => setForm({ ...form, drawingNumberFormat: e.target.value })} className="font-mono-tech text-xs" /></div>
          <div className="sm:col-span-2 flex justify-end pt-2">
            <Button type="submit" variant="primary"><Save className="h-4 w-4" /> Save Practice Profile</Button>
          </div>
        </form>
      </Card>
    </div>
  );
};

export const RolesSettingsPage: React.FC = () => {
  const { activeRole, setActiveRole } = useAppStore();
  return (
    <div className="space-y-4">
      <PageHeader
        title="Users & Simulated Roles"
        subtitle="Switch between 16 demonstration roles. Frontend permissions are simulated and not production-grade security."
        disclaimer="Switching roles changes visible navigation, KPIs, and internal cost visibility immediately."
      />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {ROLES.map((r) => (
          <Card key={r.id} className={`p-4 flex flex-col justify-between gap-3 ${activeRole === r.id ? 'border-[#b85c38] border-2' : ''}`}>
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold">{r.name}</h3>
                {r.isExternal && <Badge variant="accent">External</Badge>}
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-1">{r.description}</p>
            </div>
            <div className="flex items-center justify-between pt-2 border-t border-[var(--border)]">
              <span className="text-[11px] font-mono-tech text-[var(--text-secondary)]">{r.permissions.length} perms</span>
              <Button variant={activeRole === r.id ? 'accent' : 'outline'} size="sm" onClick={() => { setActiveRole(r.id); toast.success(`Switched to ${r.name}`); }}>
                {activeRole === r.id ? 'Active Role' : 'Switch Role'}
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const AppearanceSettingsPage: React.FC = () => {
  const { theme, density, setTheme, setDensity } = useAppStore();
  return (
    <div className="space-y-4">
      <PageHeader title="Appearance & Workspace Preferences" subtitle="Control theme mode and table information density (persisted in LocalStorage)." />
      <Card className="p-5 space-y-5 max-w-2xl">
        <div>
          <Label>Theme Mode</Label>
          <div className="flex gap-2 mt-1">
            {(['light', 'dark', 'system'] as const).map((m) => (
              <Button key={m} variant={theme === m ? 'primary' : 'outline'} onClick={() => setTheme(m)} className="capitalize">
                {m} Mode
              </Button>
            ))}
          </div>
        </div>
        <div>
          <Label>Operational Table Density</Label>
          <div className="flex gap-2 mt-1">
            {(['comfortable', 'compact'] as const).map((d) => (
              <Button key={d} variant={density === d ? 'primary' : 'outline'} onClick={() => setDensity(d)} className="capitalize">
                {d}
              </Button>
            ))}
          </div>
        </div>
      </Card>
    </div>
  );
};

export const BackupRestorePage: React.FC = () => {
  async function handleExport() {
    const json = await exportDatabaseBackup();
    const blob = new Blob([json], { type: 'application/json' });
    downloadBlob(blob, `poeage-archstudio-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Full IndexedDB JSON backup downloaded.');
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await restoreDatabaseBackup(text);
      toast.success(`Restored ${res.totalRecords} records across ${res.restoredTables} tables.`);
    } catch (err: any) {
      toast.error(err?.message ?? 'Backup restore failed — existing database preserved.');
    }
  }

  async function handleReset() {
    if (!window.confirm('Reset ALL local data and reinitialize fresh demonstration records?')) return;
    await seedDemoDatabase(true);
    toast.success('Demo database reset and reinitialized.');
    window.location.reload();
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Backup, Restore & Demo Reset" subtitle="Manage your browser-local IndexedDB database (poeage-archstudio)." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold">Export Complete Backup</h3>
          <p className="text-xs text-[var(--text-secondary)]">Download all tables and records as a versioned JSON snapshot.</p>
          <Button variant="primary" onClick={handleExport}><Download className="h-4 w-4" /> Download JSON Backup</Button>
        </Card>
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-semibold">Restore from Backup</h3>
          <p className="text-xs text-[var(--text-secondary)]">Validate and restore a Poeage ArchStudio JSON backup transactionally.</p>
          <label className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-md border border-[var(--border)] bg-[var(--surface-alt)] text-xs font-medium cursor-pointer hover:border-[var(--border-strong)]">
            <Upload className="h-4 w-4" /> Choose JSON File
            <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
          </label>
        </Card>
        <Card className="p-5 space-y-3 border-rose-500/30">
          <h3 className="text-sm font-semibold text-[#b54545]">Reset Demo Data</h3>
          <p className="text-xs text-[var(--text-secondary)]">Clear local database and reseed interconnected Tamil Nadu architectural demo data.</p>
          <Button variant="danger" onClick={handleReset}><RotateCcw className="h-4 w-4" /> Reset Demo Database</Button>
        </Card>
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(100).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Practice Activity History" subtitle="Traceable log of local create, update, approval, revision, and payment events (browser demonstration log)." />
      <Card className="divide-y divide-[var(--border)]">
        {logs.map((l) => (
          <div key={l.id} className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge variant="accent">{l.action}</Badge>
                <Badge variant="mono">{l.entityRef}</Badge>
                <span className="text-xs font-medium">{l.userName} ({l.userRole})</span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5">{l.description}</p>
            </div>
            <span className="text-[11px] font-mono-tech text-[var(--text-secondary)] shrink-0">
              {formatDate(l.createdAt, 'dd MMM yyyy HH:mm')}
            </span>
          </div>
        ))}
      </Card>
    </div>
  );
};
