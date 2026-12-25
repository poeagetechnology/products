import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, Download, Upload, RotateCcw, ExternalLink, Info, HelpCircle } from 'lucide-react';
import { db } from '@/database/db';
import { exportDatabaseBackup, validateBackupPayload, restoreDatabaseBackup, downloadJsonFile } from '@/database/backup/backupService';
import { seedDatabaseForce } from '@/database/seed/seedData';
import { BRANDING } from '@/config/branding';
import { useAppStore } from '@/stores/appStore';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, CardContent, CardHeader, CardTitle, CardDescription, Input, Label, Badge } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { formatDateTime } from '@/utils/format';
import type { ActivityLog } from '@/types/models';
import { toast } from 'sonner';

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.reverse().toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        description="Local administrative alerts for arrivals, housekeeping, low stock, maintenance, and night audit."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={async () => {
              await db.notifications.toCollection().modify({ read: true });
              toast.success('All notifications marked as read');
            }}
          >
            <CheckCheck className="h-3.5 w-3.5" /> Mark All Read
          </Button>
        }
      />
      <div className="space-y-2.5">
        {notifications.filter((n) => !n.dismissed).map((n) => (
          <Card key={n.id} className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.read ? 'border-primary/40 bg-primary/5' : ''}`}>
            <div className="flex items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <Bell className="h-4 w-4" />
              </span>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-[13.5px] text-foreground">{n.title}</span>
                  <Badge variant={n.severity === 'danger' ? 'danger' : n.severity === 'warning' ? 'warning' : 'info'}>{n.category}</Badge>
                  {!n.read && <span className="h-2 w-2 rounded-full bg-primary" />}
                </div>
                <p className="text-[12.5px] text-muted-foreground mt-0.5">{n.message}</p>
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Button variant="outline" size="sm" onClick={async () => {
                await db.notifications.update(n.id, { read: true });
                navigate(n.linkPath);
              }}>Open</Button>
              {!n.read && (
                <Button variant="ghost" size="sm" onClick={() => db.notifications.update(n.id, { read: true })}>Read</Button>
              )}
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().toArray(), []) ?? [];
  const cols: SimpleColumn<ActivityLog>[] = [
    { key: 'createdAt', header: 'Timestamp', render: (l) => <span className="tabular-nums text-[12px]">{formatDateTime(l.createdAt)}</span> },
    { key: 'module', header: 'Module' },
    { key: 'action', header: 'Action', className: 'font-medium' },
    { key: 'reference', header: 'Reference', className: 'font-mono text-[12px]' },
    { key: 'demoUser', header: 'Demo User' },
    { key: 'description', header: 'Description', className: 'max-w-[320px] truncate' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Activity History" description="Local audit log of demonstration operations (not tamper-proof production auditing)." />
      <DataTable data={logs} columns={cols} exportTitle="Activity History" exportFilename="poeage-activity-log" />
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadJsonFile(payload, `poeage-hotel-pms-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Full JSON backup downloaded');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const raw = JSON.parse(text);
      const check = validateBackupPayload(raw);
      if (!check.valid) {
        toast.error(check.error ?? 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(raw);
      toast.success(`Restored ${check.summary?.recordCount} records across ${check.summary?.tableCount} tables!`);
    } catch {
      toast.error('Failed to parse or restore backup JSON. Existing data unchanged.');
    } finally {
      e.target.value = '';
    }
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') return;
    await seedDatabaseForce();
    setResetOpen(false);
    setResetText('');
    toast.success('Demonstration database reset to fresh seed state.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="System Settings & Data Management" description="Configure theme, regional defaults, backups, restore, and demo data reset." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Appearance &amp; Theme</CardTitle><CardDescription>Preferences persist in LocalStorage.</CardDescription></CardHeader>
          <CardContent className="flex items-center gap-2">
            {(['light', 'dark', 'system'] as const).map((t) => (
              <Button key={t} variant={theme === t ? 'default' : 'outline'} size="sm" onClick={() => setTheme(t)} className="capitalize">
                {t} Mode
              </Button>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Regional &amp; Billing Defaults</CardTitle><CardDescription>Configured for Indian hospitality demonstration.</CardDescription></CardHeader>
          <CardContent className="grid grid-cols-2 gap-3 text-[13px]">
            <div><span className="text-muted-foreground">Currency:</span> <strong>{settings?.currency ?? 'INR'}</strong></div>
            <div><span className="text-muted-foreground">Locale:</span> <strong>{settings?.locale ?? 'en-IN'}</strong></div>
            <div><span className="text-muted-foreground">Date Format:</span> <strong>{settings?.dateFormat ?? 'DD/MM/YYYY'}</strong></div>
            <div><span className="text-muted-foreground">Default Tax:</span> <strong>{settings?.defaultTaxRate ?? 12}%</strong></div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>IndexedDB Backup, Restore &amp; Reset</CardTitle>
            <CardDescription>All operational data lives locally in your browser. Clearing site data removes local changes.</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-wrap items-center gap-3">
            <Button onClick={handleBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
            <input ref={fileRef} type="file" accept="application/json" className="hidden" onChange={handleRestore} />
            <Button variant="outline" onClick={() => fileRef.current?.click()}><Upload className="h-4 w-4" /> Restore Backup JSON</Button>
            <Button variant="destructive" onClick={() => setResetOpen(true)}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
          </CardContent>
        </Card>
      </div>

      <Dialog open={resetOpen} onOpenChange={setResetOpen}>
        <DialogContent size="sm">
          <DialogHeader>
            <DialogTitle>Reset Demonstration Database</DialogTitle>
            <DialogDescription>This permanently removes all locally recorded changes and restores the default seed dataset. Type <strong>RESET</strong> to confirm.</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label>Confirmation Text</Label>
            <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={resetText.trim() !== 'RESET'} onClick={handleReset}>Confirm Reset</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Help & User Guide" description="Quick operational walkthrough for Poeage Hotel PMS." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
        {[
          { title: '1. Reservations & Tape Chart', body: 'Search availability, create validated reservations with automatic nightly rate breakdowns, and inspect allocations on the horizontal Tape Chart.' },
          { title: '2. Front Office Check-in / Out', body: 'Move arrivals into active stays with one-click folio opening. Transfer rooms atomically and check out to generate final invoices and housekeeping turnovers.' },
          { title: '3. Housekeeping & Room Status', body: 'Advance room cleaning tasks across the 5-stage Kanban board. The Room Status Board automatically reflects occupancy, readiness, and maintenance blocks.' },
          { title: '4. Restaurant POS & Night Audit', body: 'Settle restaurant bills locally or post charges once to active guest folios. Execute Night Audit to post nightly room charges and advance the business date.' },
        ].map((item) => (
          <Card key={item.title}>
            <CardHeader className="pb-2"><CardTitle className="flex items-center gap-2"><HelpCircle className="h-4 w-4 text-primary" /> {item.title}</CardTitle></CardHeader>
            <CardContent className="text-muted-foreground">{item.body}</CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AboutSoftwarePage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="About Software" description="Official product identity, developer attribution, and demonstration scope." />
      <Card>
        <CardContent className="p-6 flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <BrandLogo size="xl" />
          <div className="space-y-1.5">
            <h2 className="font-heading text-[22px] font-semibold text-foreground">{BRANDING.productName}</h2>
            <p className="text-[13.5px] font-medium text-primary">{BRANDING.productTagline}</p>
            <p className="text-[13px] text-muted-foreground">
              Developed by{' '}
              <a href={BRANDING.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-primary font-semibold hover:underline inline-flex items-center gap-1">
                {BRANDING.companyName} <ExternalLink className="h-3 w-3" />
              </a>{' '}
              — {BRANDING.companyTagline}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <Badge variant="outline">Version {BRANDING.appVersion}</Badge>
              <Badge variant="champagne">Client-side IndexedDB Demo</Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><Info className="h-4 w-4 text-info" /> Demonstration Scope &amp; Limitations</CardTitle></CardHeader>
        <CardContent className="text-[13px] text-muted-foreground space-y-2">
          <p>{BRANDING.demoNotice}</p>
          <p>This software runs entirely in the browser using IndexedDB (Dexie.js) and LocalStorage. No backend server, external database, payment gateway, OTA channel manager, or real authentication service is connected.</p>
          <p>Do not store actual guest personal data, government IDs, payment card details, or confidential hotel accounting records inside this demonstration environment.</p>
          <div className="pt-2"><PoweredByPoeage /></div>
        </CardContent>
      </Card>
    </div>
  );
}

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <div className="min-h-[60vh] flex items-center justify-center p-6">
      <Card className="max-w-md w-full p-6 text-center space-y-3">
        <div className="font-heading text-[40px] font-bold text-primary">404</div>
        <h2 className="font-heading text-[18px] font-semibold">Page Not Found</h2>
        <p className="text-[13px] text-muted-foreground">The requested workspace route does not exist in Poeage Hotel PMS.</p>
        <Button onClick={() => navigate('/dashboard')}>Return to Dashboard</Button>
      </Card>
    </div>
  );
}
