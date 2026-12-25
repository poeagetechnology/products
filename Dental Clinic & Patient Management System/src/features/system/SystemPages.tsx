import React, { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, Download, ExternalLink, RefreshCw, ShieldAlert, Upload } from 'lucide-react';
import { db } from '@/database/db';
import { resetAndSeedDatabase } from '@/database/seed';
import { downloadBackupFile, exportDatabaseBackup, restoreDatabaseBackup, validateBackupPayload } from '@/database/backup';
import { BRANDING } from '@/config/branding';
import { useAppStore } from '@/stores/appStore';
import { ROLE_DEFINITIONS } from '@/config/roles';
import { formatDateDisplay, nowISO } from '@/utils/date';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/Branding';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Badge, Button, Card, CardContent, CardHeader, CardTitle,
  Input, Label, PageHeader,
} from '@/components/ui/primitives';
import { toast } from 'sonner';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];

  const markAllRead = async () => {
    await Promise.all(notifications.map((n) => db.notifications.update(n.id, { read: true, updatedAt: nowISO() })));
    toast.success('All notifications marked read.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        description="Local administrative alerts derived from demonstration records. No external SMS/WhatsApp sent."
        actions={<Button variant="outline" size="sm" onClick={markAllRead}><CheckCheck className="h-4 w-4" /> Mark All Read</Button>}
      />
      <div className="space-y-2.5">
        {notifications.map((n) => (
          <Card key={n.id} className={n.read ? 'opacity-75' : 'border-primary/40'}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Bell className="h-4 w-4" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-text-primary">{n.title}</span>
                    {!n.read && <Badge tone="primary">New</Badge>}
                  </div>
                  <p className="text-xs text-text-secondary mt-0.5">{n.message}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {n.linkTo && <Button size="xs" variant="outline" onClick={() => navigate(n.linkTo!)}>Open Record</Button>}
                {!n.read && <Button size="xs" variant="ghost" onClick={() => db.notifications.update(n.id, { read: true })}>Mark Read</Button>}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History (Demo Audit Log)" description="Browser-based demonstration activity history. Not legally compliant or tamper-proof." />
      <DataTable
        data={logs as unknown as Record<string, unknown>[]}
        columns={[
          { accessorKey: 'timestamp', header: 'Date', cell: ({ row }) => <span className="tabular-nums text-xs">{formatDateDisplay(String(row.original.timestamp), '12h')}</span> },
          { accessorKey: 'module', header: 'Module' },
          { accessorKey: 'action', header: 'Action', cell: ({ row }) => <Badge tone="primary">{String(row.original.action)}</Badge> },
          { accessorKey: 'recordNumber', header: 'Reference', cell: ({ row }) => <span className="font-mono text-xs">{String(row.original.recordNumber || '—')}</span> },
          { accessorKey: 'userName', header: 'Demo User' },
          { accessorKey: 'description', header: 'Description' },
        ]}
        exportTitle="Activity History — Demo"
        exportFilename="poeage-dental-activity-log"
      />
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const [params] = useSearchParams();
  const initialTab = params.get('tab') === 'about' ? 'about' : 'clinic';
  const [tab, setTab] = useState<'clinic' | 'appearance' | 'roles' | 'data' | 'about'>(initialTab);
  const { theme, setTheme, compactTable, setCompactTable } = useAppStore();
  const profile = useLiveQuery(() => db.clinicProfiles.get('default'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const [clinicName, setClinicName] = useState('');
  const [resetText, setResetText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveClinic = async () => {
    await db.clinicProfiles.update('default', {
      name: clinicName || profile?.name || 'Poeage Multispeciality Dental Clinic — Demo',
      updatedAt: nowISO(),
    });
    toast.success('Updated clinic profile.');
  };

  const handleExportBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadBackupFile(payload);
    toast.success('Downloaded JSON database backup.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      const res = await restoreDatabaseBackup(parsed);
      if (res.ok) toast.success('Backup restored transactionally! Reloading data...');
      else toast.error(res.error || 'Restore failed.');
    } catch {
      toast.error('Could not parse JSON backup file.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Type RESET in uppercase to confirm resetting demonstration data.');
      return;
    }
    await resetAndSeedDatabase();
    setResetText('');
    toast.success('Demonstration database reset and re-seeded cleanly.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="System Settings & Data Management" description="Configure clinic profile, theme preferences, roles, JSON backups, and software attribution." />

      <div className="flex flex-wrap gap-1.5 rounded-card border border-border bg-surface p-1.5">
        {([
          ['clinic', 'Clinic & Branches'],
          ['appearance', 'Appearance'],
          ['roles', 'Demo Roles'],
          ['data', 'Backup & Reset'],
          ['about', 'About Software'],
        ] as const).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold ${tab === key ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-secondary'}`}>{label}</button>
        ))}
      </div>

      {tab === 'clinic' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Fictional Clinic Profile</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div>
                <Label>Clinic Display Name</Label>
                <Input defaultValue={profile?.name} onChange={(e) => setClinicName(e.target.value)} />
              </div>
              <div className="text-xs text-text-secondary">
                {profile?.address}, {profile?.city}, {profile?.state} - {profile?.pinCode}
              </div>
              <Button size="sm" onClick={handleSaveClinic}>Save Profile</Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Configured Branches ({branches.length})</CardTitle></CardHeader>
            <CardContent className="divide-y divide-border/60 p-0">
              {branches.map((b) => (
                <div key={b.id} className="flex items-center justify-between px-4 py-3 text-xs">
                  <div><strong>{b.name}</strong><div className="text-text-muted">{b.workingHours} • {b.city}</div></div>
                  <Badge tone={b.isPrimary ? 'primary' : 'neutral'}>{b.isPrimary ? 'Primary' : b.code}</Badge>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'appearance' && (
        <Card>
          <CardHeader><CardTitle>Theme &amp; Density Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div>
              <Label>Theme Mode</Label>
              <div className="flex gap-2">
                {(['light', 'dark', 'system'] as const).map((m) => (
                  <Button key={m} size="sm" variant={theme === m ? 'primary' : 'outline'} onClick={() => setTheme(m)} className="capitalize">{m}</Button>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <input id="compact-toggle" type="checkbox" checked={compactTable} onChange={(e) => setCompactTable(e.target.checked)} className="h-4 w-4 accent-primary" />
              <label htmlFor="compact-toggle" className="text-xs font-medium text-text-primary">Enable compact table row density</label>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'roles' && (
        <Card>
          <CardHeader><CardTitle>Simulated Demonstration Roles ({ROLE_DEFINITIONS.length})</CardTitle></CardHeader>
          <CardContent className="divide-y divide-border/60 p-0">
            {ROLE_DEFINITIONS.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs">
                <div><strong>{r.name}</strong><div className="text-text-muted">{r.description}</div></div>
                <Badge tone="warning">Demo Only</Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'data' && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>JSON Backup &amp; Restore</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs text-text-secondary">
              <p>Export all IndexedDB demonstration tables, counters, and settings as a versioned JSON backup. Invalid backups are rejected without overwriting valid data.</p>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" onClick={handleExportBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
                <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Import JSON Backup</Button>
                <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleImportBackup} />
              </div>
            </CardContent>
          </Card>
          <Card className="border-danger/35">
            <CardHeader><CardTitle className="text-danger flex items-center gap-2"><ShieldAlert className="h-4 w-4" /> Reset Demonstration Data</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-xs text-text-secondary">
              <p>Type <strong>RESET</strong> below to clear all local changes and regenerate the deterministic fictional dental clinic database.</p>
              <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET to confirm" />
              <Button size="sm" variant="danger" onClick={handleReset}><RefreshCw className="h-4 w-4" /> Reset Demo Database</Button>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'about' && (
        <Card>
          <CardContent className="p-6 space-y-5">
            <div className="flex flex-wrap items-center gap-4">
              <BrandLogo size="xl" />
              <div>
                <h2 className="font-heading text-2xl font-bold text-text-primary">{BRANDING.productName}</h2>
                <p className="text-sm font-medium text-primary">{BRANDING.productTagline}</p>
                <div className="mt-1 text-xs text-text-muted">Version {BRANDING.version} • Schema v{BRANDING.schemaVersion}</div>
              </div>
            </div>
            <div className="rounded-xl border border-border bg-surface-secondary/50 p-4 space-y-2 text-sm">
              <div className="font-semibold text-text-primary">Developed by{' '}
                <a href={BRANDING.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline inline-flex items-center gap-1">
                  {BRANDING.companyName} <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
              <div className="text-xs italic text-text-secondary">{BRANDING.companyTagline}</div>
              <p className="text-xs text-text-secondary pt-1">
                {BRANDING.demoNotice} All data persists locally inside your browser using IndexedDB (Dexie.js). Clearing browser site data removes local demonstration records.
              </p>
            </div>
            <PoweredByPoeage />
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export const HelpPage: React.FC = () => (
  <div className="space-y-4">
    <PageHeader title="Help & User Guide" description="Quick guide to exploring the Poeage Dental Clinic & Patient Management System demonstration." />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {[
        { title: 'Interactive Odontogram', body: 'Open Dental Charting from the sidebar or any Patient Profile. Switch between Adult, Primary, and Mixed dentition (FDI), click any tooth, choose surfaces, and save revisions.' },
        { title: 'Conflict-Safe Scheduling', body: 'Appointments validate against dentist overlap, chair overlap, and approved dentist leave before saving. Check-in creates a single linked consultation and updates chair occupancy.' },
        { title: 'Estimates & Billing', body: 'Treatment plans generate estimates kept separate from issued invoices. Convert accepted items to invoices once, then record simulated partial or full payments in integer paise.' },
        { title: 'Backup & Role Switching', body: 'Use the header Role Switcher to preview simulated permissions across 11 roles. Export/restore JSON backups anytime under Settings → Backup & Reset.' },
      ].map((c) => (
        <Card key={c.title}>
          <CardHeader><CardTitle className="text-sm">{c.title}</CardTitle></CardHeader>
          <CardContent className="text-xs text-text-secondary leading-relaxed">{c.body}</CardContent>
        </Card>
      ))}
    </div>
  </div>
);
