import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Bell, CheckCheck, Download, Upload, RotateCcw, ExternalLink, Info, ShieldAlert } from 'lucide-react';
import { BRAND } from '@/config/branding';
import { db } from '@/database/db';
import { resetAndReseedDatabase } from '@/database/seed/seedData';
import {
  downloadJsonFile,
  exportDatabaseBackup,
  restoreDatabaseBackup,
  validateBackupPayload,
} from '@/database/backup/backupService';
import { useAppStore } from '@/stores/appStore';
import { formatDateTime } from '@/utils/format';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';
import { DataTable } from '@/components/shared/DataTable';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { InputField, inputCls } from '@/components/shared/Modal';

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.reverse().toArray(), []) ?? [];
  const active = notifications.filter((n) => !n.dismissed);

  const markAllRead = async () => {
    for (const n of active) {
      if (!n.read) await db.notifications.update(n.id, { read: true });
    }
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        subtitle="Local demonstration alerts generated from persisted dispatch, fleet, document, and finance records."
        actions={
          <Button variant="outline" size="sm" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />
      <div className="space-y-2.5">
        {active.map((n) => (
          <Card key={n.id} className={`p-4 flex items-start justify-between gap-3 ${!n.read ? 'border-l-4 border-primary' : ''}`}>
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-muted text-primary">
                <Bell className="h-4 w-4" />
              </div>
              <div>
                <p className="text-[13.5px] font-semibold text-foreground">{n.title}</p>
                <p className="text-[12.5px] text-muted-foreground">{n.message}</p>
                <p className="mt-1 text-[11px] text-muted-foreground">{n.category} · {formatDateTime(n.createdAt)}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <Button variant="outline" size="sm" onClick={async () => { await db.notifications.update(n.id, { read: true }); navigate(n.targetRoute); }}>
                Open
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(250).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" subtitle="Local browser-based demonstration audit trail (not tamper-proof production auditing)." />
      <DataTable
        data={logs}
        columns={[
          { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ row }) => <span className="tabular-nums text-[12px] text-muted-foreground">{formatDateTime(row.original.timestamp)}</span> },
          { accessorKey: 'module', header: 'Module' },
          { accessorKey: 'action', header: 'Action', cell: ({ row }) => <span className="font-medium">{row.original.action}</span> },
          { accessorKey: 'recordRef', header: 'Reference', cell: ({ row }) => <span className="text-primary tabular-nums">{row.original.recordRef}</span> },
          { accessorKey: 'actor', header: 'Demo User' },
          { accessorKey: 'description', header: 'Description' },
        ]}
      />
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme, compactTable, setCompactTable } = useAppStore();
  const profile = useLiveQuery(() => db.companyProfile.get('default'), []);
  const [companyName, setCompanyName] = useState('');
  const [resetText, setResetText] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleSaveCompany = async () => {
    const name = companyName.trim() || profile?.companyName || 'Poeage Cabs & Fleet Services — Demo';
    await db.companyProfile.update('default', { companyName: name, invoiceDisplayName: name, updatedAt: new Date().toISOString() });
    toast.success('Company profile updated.');
  };

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadJsonFile(payload, `poeage-fleet-backup-${new Date().toISOString().slice(0, 10)}.backup.json`);
    toast.success('JSON backup downloaded.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid || !check.payload) {
        toast.error(`Invalid backup: ${check.errors.join(' ')}`);
        return;
      }
      await restoreDatabaseBackup(check.payload);
      toast.success('Backup restored transactionally! Reloading view...');
    } catch (err: any) {
      toast.error(err.message || 'Restore failed.');
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capitals to confirm database reset.');
      return;
    }
    await resetAndReseedDatabase();
    setResetText('');
    toast.success('Demonstration database reset and reseeded cleanly.');
  };

  return (
    <div className="space-y-4">
      <PageHeader title="System Settings & Data Management" subtitle="Configure fictional company identity, appearance, JSON backups, and demo database reset." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="font-heading text-[16px] font-bold">Company Profile (Fictional Tenant)</h2>
          <p className="text-[12px] text-muted-foreground">Permanent Poeage software branding and the official Poeage logo remain unchanged.</p>
          <InputField label="Company Display Name">
            <input
              value={companyName || profile?.companyName || ''}
              onChange={(e) => setCompanyName(e.target.value)}
              className={inputCls}
            />
          </InputField>
          <Button size="sm" onClick={handleSaveCompany}>Save Company Profile</Button>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-heading text-[16px] font-bold">Appearance &amp; Regional Defaults</h2>
          <div className="flex gap-2">
            {(['light', 'dark', 'system'] as const).map((t) => (
              <Button key={t} variant={theme === t ? 'primary' : 'outline'} size="sm" onClick={() => setTheme(t)} className="capitalize">
                {t}
              </Button>
            ))}
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer pt-1">
            <input type="checkbox" checked={compactTable} onChange={(e) => setCompactTable(e.target.checked)} />
            Compact table density mode
          </label>
          <p className="text-[12px] text-muted-foreground">Currency: INR (₹) · Locale: en-IN · Timezone: Asia/Kolkata · Distance: Kilometer</p>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="font-heading text-[16px] font-bold">JSON Backup &amp; Restore</h2>
          <p className="text-[12px] text-muted-foreground">Export all IndexedDB tables or restore a validated JSON backup snapshot.</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
            <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Restore Backup</Button>
            <input ref={fileRef} type="file" accept=".json" className="hidden" onChange={handleRestore} />
          </div>
        </Card>

        <Card className="p-5 space-y-3 border-[#F3C2C7] dark:border-[#5E2B32]">
          <h2 className="font-heading text-[16px] font-bold flex items-center gap-2 text-[#C63D4C]">
            <ShieldAlert className="h-4 w-4" /> Reset Demonstration Database
          </h2>
          <p className="text-[12px] text-muted-foreground">Type <strong>RESET</strong> below to clear all local IndexedDB changes and regenerate the initial fictional dataset.</p>
          <div className="flex gap-2">
            <input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" className={`${inputCls} max-w-[180px]`} />
            <Button variant="danger" size="sm" onClick={handleReset}><RotateCcw className="h-3.5 w-3.5" /> Reset DB</Button>
          </div>
        </Card>
      </div>
    </div>
  );
}

export function HelpPage() {
  const sections = [
    ['1. Getting Started', 'Poeage Fleet opens directly into the Taxi Operations Dashboard with an active Super Administrator demo session and interconnected fictional data persisted in IndexedDB.'],
    ['2. Booking & Fare Engine', 'Use New Booking or Fare Calculator to estimate fares using configured static routes, per-km tariffs, daily minimums, rental packages, and demo coupon codes.'],
    ['3. Dispatch Command Centre', 'Select unassigned bookings from the left queue, choose compatible drivers and vehicles, and let the conflict engine validate overlapping schedules, seating capacity, approved leave, and maintenance blocks before committing atomically.'],
    ['4. Trip Completion & Billing', 'Start and complete trips from Booking Details or Trip Progress. Generate one invoice per trip (duplicates prevented), record simulated partial/full payments, and reconcile driver cash handovers.'],
    ['5. Backups & Role Switching', 'Switch demonstration roles from the top header bar. Export JSON backups or reset the demo dataset anytime inside Settings.'],
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Help & User Guide" subtitle="Quick operational handbook for exploring Poeage Taxi Booking & Fleet Management System." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map(([title, body]) => (
          <Card key={title} className="p-5 space-y-1.5">
            <h2 className="font-heading text-[16px] font-bold text-foreground">{title}</h2>
            <p className="text-[13px] text-muted-foreground leading-relaxed">{body}</p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AboutSoftwarePage() {
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="About Software" subtitle="Product identity, attribution, and demonstration environment limitations." />
      <Card className="p-6 space-y-4">
        <BrandLogo variant="light" />
        <div className="space-y-1">
          <h2 className="font-heading text-[22px] font-bold text-foreground">{BRAND.productName}</h2>
          <p className="text-[13px] text-primary font-semibold">{BRAND.productTagline}</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[13px] border-y border-border py-4">
          <div><p className="text-[11px] uppercase text-muted-foreground">Developer Company</p><p className="font-semibold">{BRAND.companyName}</p></div>
          <div><p className="text-[11px] uppercase text-muted-foreground">Company Tagline</p><p className="font-medium">{BRAND.companyTagline}</p></div>
          <div><p className="text-[11px] uppercase text-muted-foreground">Application Version</p><p className="font-medium tabular-nums">v{BRAND.version} (Schema v{BRAND.schemaVersion})</p></div>
          <div>
            <p className="text-[11px] uppercase text-muted-foreground">Official Website</p>
            <a href={BRAND.companyUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-primary hover:underline">
              {BRAND.companyUrl} <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>
        <div className="flex items-start gap-2.5 rounded-lg bg-muted/50 p-3 text-[12.5px] text-muted-foreground">
          <Info className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
          <p>
            {BRAND.demoNotice} No backend server, real GPS tracking, live routing API, payment gateway, or real personal identity documents are used. All data persists locally inside your browser via IndexedDB (Dexie.js).
          </p>
        </div>
        <PoweredByPoeage />
      </Card>
    </div>
  );
}
