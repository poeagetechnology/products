import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Link, useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCheck, Download, ExternalLink, RefreshCw, Trash2, Upload } from 'lucide-react';
import { db } from '@/database/db';
import {
  exportDatabaseBackup,
  restoreDatabaseBackup,
  validateBackupData,
} from '@/database/backup/backupService';
import { resetAndSeedDemoDatabase } from '@/database/seed/seedData';
import { BRANDING } from '@/config/branding';
import { useAppStore } from '@/stores/useAppStore';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { DataTable } from '@/components/data-table/DataTable';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Modal,
  PageHeader,
  StatusBadge,
  Tabs,
} from '@/components/ui/primitives';
import { formatDateTime } from '@/utils/format';
import type { ActivityLog } from '@/types/models';
import { toast } from 'sonner';

export const NotificationsPage: React.FC = () => {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.filter((n) => !n.isDismissed).toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Notification Centre"
        subtitle="Local administrative alerts generated from stored demonstration records."
        actions={
          <Button
            variant="outline"
            onClick={async () => {
              await db.notifications.toCollection().modify({ isRead: true });
              toast.success('All notifications marked read.');
            }}
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        }
      />
      <div className="space-y-2.5">
        {notifications.map((n) => (
          <Card key={n.id} className={!n.isRead ? 'border-primary/40' : ''}>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm text-foreground">{n.title}</span>
                  <StatusBadge status={n.category} />
                </div>
                <p className="mt-1 text-xs text-muted-foreground">{n.message}</p>
              </div>
              <div className="flex items-center gap-2">
                {n.link && (
                  <Button size="sm" variant="outline" onClick={() => navigate(n.link!)}>
                    Open
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={async () => {
                    await db.notifications.update(n.id, { isDismissed: true });
                    toast.success('Notification dismissed.');
                  }}
                >
                  Dismiss
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) || [];
  const cols: ColumnDef<ActivityLog>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ getValue }) => <span className="tabular-nums text-xs">{formatDateTime(String(getValue()))}</span> },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'action', header: 'Action', cell: ({ getValue }) => <span className="font-semibold">{String(getValue())}</span> },
    { accessorKey: 'relatedRef', header: 'Ref', cell: ({ getValue }) => <span className="tabular-nums text-primary">{String(getValue())}</span> },
    { accessorKey: 'userName', header: 'Demo User' },
    { accessorKey: 'description', header: 'Description', cell: ({ getValue }) => <div className="max-w-[340px] truncate">{String(getValue())}</div> },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" subtitle="Local demonstration audit trail. Not a tamper-proof or statutory compliance log." />
      <DataTable data={logs} columns={cols} searchPlaceholder="Search module, action, reference..." />
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const [tab, setTab] = useState<'agency' | 'finance' | 'appearance' | 'data'>('agency');
  const { theme, setTheme, compactTables, setCompactTables } = useAppStore();
  const profile = useLiveQuery(() => db.agencyProfiles.get('default'), []);
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];

  const [agencyForm, setAgencyForm] = useState({ companyName: '', city: '', phone: '', email: '' });
  const [resetModal, setResetModal] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  const handleSaveAgency = async () => {
    if (!profile) return;
    await db.agencyProfiles.update('default', {
      companyName: agencyForm.companyName || profile.companyName,
      city: agencyForm.city || profile.city,
      phone: agencyForm.phone || profile.phone,
      email: agencyForm.email || profile.email,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Agency profile updated.');
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupData(parsed);
      if (!check.valid || !check.envelope) {
        toast.error(check.error || 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(check.envelope);
      toast.success('Backup validated and restored successfully!');
    } catch {
      toast.error('Failed to read backup file — existing data was preserved.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetConfirmText.trim() !== 'RESET') {
      toast.error('Please type RESET to confirm.');
      return;
    }
    await resetAndSeedDemoDatabase();
    setResetModal(false);
    setResetConfirmText('');
    toast.success('Demonstration database reset and re-seeded.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="System Settings" subtitle="Configure fictional agency profile, financial rules, appearance, and persistent IndexedDB backups." />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'agency', label: 'Agency Profile & Branches' },
          { id: 'finance', label: 'Financial Rules' },
          { id: 'appearance', label: 'Appearance' },
          { id: 'data', label: 'Backup & Data Management' },
        ]}
      />

      {tab === 'agency' && profile && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          <Card>
            <CardHeader><CardTitle>Fictional Travel Agency Profile</CardTitle></CardHeader>
            <CardContent className="space-y-3">
              <div><Label>Company Name</Label><Input defaultValue={profile.companyName} onChange={(e) => setAgencyForm({ ...agencyForm, companyName: e.target.value })} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div><Label>City</Label><Input defaultValue={profile.city} onChange={(e) => setAgencyForm({ ...agencyForm, city: e.target.value })} /></div>
                <div><Label>Masked Phone</Label><Input defaultValue={profile.phone} onChange={(e) => setAgencyForm({ ...agencyForm, phone: e.target.value })} /></div>
              </div>
              <div><Label>Demo Email</Label><Input defaultValue={profile.email} onChange={(e) => setAgencyForm({ ...agencyForm, email: e.target.value })} /></div>
              <Button onClick={() => void handleSaveAgency()}>Save Agency Profile</Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Configured Branches ({branches.length})</CardTitle></CardHeader>
            <CardContent className="divide-y divide-border p-0">
              {branches.map((b) => (
                <div key={b.id} className="p-4 text-xs">
                  <div className="flex justify-between font-semibold"><span>{b.name} ({b.code})</span><StatusBadge status={b.status} /></div>
                  <div className="text-muted-foreground mt-0.5">{b.address}</div>
                  <div className="text-subtle-foreground mt-0.5">Manager: {b.managerName} · {b.workingHours}</div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'finance' && settings && (
        <Card className="max-w-xl">
          <CardHeader><CardTitle>Demonstration Financial Defaults</CardTitle></CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Currency</Label><Input value={settings.currency} disabled /></div>
              <div><Label>Default Demo Tax (%)</Label><Input type="number" defaultValue={settings.defaultTaxRate} onBlur={async (e) => { await db.settings.update('default', { defaultTaxRate: Number(e.target.value) }); toast.success('Updated tax rate'); }} /></div>
              <div><Label>Deposit Requirement (%)</Label><Input type="number" defaultValue={settings.defaultDepositPercent} onBlur={async (e) => { await db.settings.update('default', { defaultDepositPercent: Number(e.target.value) }); toast.success('Updated deposit %'); }} /></div>
              <div><Label>Min Margin Alert (%)</Label><Input type="number" defaultValue={settings.minMarginThreshold} onBlur={async (e) => { await db.settings.update('default', { minMarginThreshold: Number(e.target.value) }); toast.success('Updated margin threshold'); }} /></div>
            </div>
            <p className="text-xs text-muted-foreground">Tax and currency rates are fictional demonstration configuration values, not statutory rules or live rates.</p>
          </CardContent>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card className="max-w-xl">
          <CardHeader><CardTitle>Theme &amp; Workspace Preferences</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="flex flex-wrap gap-2">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <Button key={t} variant={theme === t ? 'primary' : 'outline'} onClick={() => setTheme(t)}>
                  {t[0].toUpperCase() + t.slice(1)} Mode
                </Button>
              ))}
            </div>
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={compactTables} onChange={(e) => setCompactTables(e.target.checked)} className="accent-primary" />
              <span>Enable compact table row density</span>
            </label>
          </CardContent>
        </Card>
      )}

      {tab === 'data' && (
        <Card className="max-w-2xl">
          <CardHeader><CardTitle>Persistent Local Database (IndexedDB)</CardTitle></CardHeader>
          <CardContent className="space-y-4 text-sm">
            <p className="text-xs text-muted-foreground">
              All records persist locally in your browser&apos;s IndexedDB. Clearing browser site data will remove local demonstration records.
            </p>
            <div className="flex flex-wrap gap-2.5">
              <Button onClick={async () => { await exportDatabaseBackup(); toast.success('JSON backup downloaded.'); }}>
                <Download className="h-4 w-4" /> Export JSON Backup
              </Button>
              <label className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-btn border border-border bg-surface px-4 text-sm font-medium hover:bg-surface-secondary">
                <Upload className="h-4 w-4" /> Restore JSON Backup
                <input type="file" accept=".json,application/json" onChange={handleImportBackup} className="hidden" />
              </label>
              <Button variant="danger" onClick={() => setResetModal(true)}>
                <Trash2 className="h-4 w-4" /> Reset Demo Data
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <Modal
        open={resetModal}
        onClose={() => setResetModal(false)}
        title="Reset Demonstration Database"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setResetModal(false)}>Cancel</Button>
            <Button variant="danger" onClick={() => void handleReset()}><RefreshCw className="h-4 w-4" /> Reset Now</Button>
          </>
        }
      >
        <p className="text-xs text-muted-foreground mb-3">
          This will clear all local changes and re-seed the initial fictional demonstration dataset. Type <strong>RESET</strong> below to confirm:
        </p>
        <Input value={resetConfirmText} onChange={(e) => setResetConfirmText(e.target.value)} placeholder="Type RESET" />
      </Modal>
    </div>
  );
};

export const HelpGuidePage: React.FC = () => (
  <div className="space-y-5 max-w-4xl">
    <PageHeader title="Help & User Guide" subtitle="Quick workflow reference for exploring Poeage Travel Agency & Tour Booking CRM." />
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {[
        { title: '1. Lead → Enquiry Conversion', text: 'Open Leads, create or select a lead, and click the convert button to create a linked customer and travel enquiry transactionally.' },
        { title: '2. Interactive Sales Pipeline', text: 'Drag and drop lead cards across 10 stages or use the accessible dropdown selector on each card. Lost moves require a reason.' },
        { title: '3. Day-by-Day Itinerary Builder', text: 'Reorder days, duplicate days, add activities from templates, adjust cost components, preview customer-facing print layouts, and convert to quotations.' },
        { title: '4. Quotations → Bookings', text: 'Revise quotations while keeping history, approve/accept them, and convert once into a booking with automatic invoice and onboarding task creation.' },
        { title: '5. Departures & Capacity', text: 'Fixed departures prevent overbooking. Cancelling a linked booking releases confirmed seats automatically and calculates eligible refunds.' },
        { title: '6. Keyboard Shortcuts & Search', text: 'Press Ctrl+K / Cmd+K anywhere to open Global Search across leads, bookings, customers, invoices, suppliers, and departures.' },
      ].map((card) => (
        <Card key={card.title}><CardHeader className="py-3 px-4"><CardTitle className="text-sm">{card.title}</CardTitle></CardHeader><CardContent className="p-4 text-xs text-muted-foreground leading-relaxed">{card.text}</CardContent></Card>
      ))}
    </div>
  </div>
);

export const AboutSoftwarePage: React.FC = () => (
  <div className="space-y-5 max-w-3xl">
    <PageHeader title="About Software" subtitle={BRANDING.productTagline} />
    <Card>
      <CardContent className="p-6 space-y-5">
        <div className="flex flex-wrap items-center gap-4 border-b border-border pb-5">
          <BrandLogo className="border border-border h-14 px-4" imgClassName="h-10 max-w-[200px]" />
          <div>
            <h2 className="font-heading text-xl font-bold text-foreground">{BRANDING.productName}</h2>
            <p className="text-sm text-muted-foreground">{BRANDING.productTagline}</p>
            <p className="text-xs text-subtle-foreground mt-1">Version {BRANDING.version} · Schema v{BRANDING.schemaVersion}</p>
          </div>
        </div>
        <div className="space-y-2 text-sm text-muted-foreground">
          <p>
            Developed by{' '}
            <a href={BRANDING.officialWebsite} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline inline-flex items-center gap-1">
              {BRANDING.developerCompany} <ExternalLink className="h-3.5 w-3.5" />
            </a>{' '}
            — <em>{BRANDING.companyTagline}</em>.
          </p>
          <p className="text-xs leading-relaxed">
            <strong>Demonstration Notice:</strong> {BRANDING.demoNotice} All records are stored locally in browser IndexedDB. No real airlines, hotels, payment gateways, visa portals, or messaging services are connected.
          </p>
        </div>
        <PoweredByPoeage />
      </CardContent>
    </Card>
  </div>
);

export const NotFoundPage: React.FC = () => (
  <div className="flex flex-col items-center justify-center py-20 text-center">
    <div className="font-heading text-5xl font-bold text-primary">404</div>
    <h1 className="mt-2 font-heading text-xl font-semibold">Page Not Found</h1>
    <p className="mt-1 text-sm text-muted-foreground">The requested workspace route does not exist.</p>
    <Link to="/dashboard" className="mt-4 inline-flex h-9 items-center rounded-btn bg-primary px-4 text-sm font-medium text-white hover:bg-primary-hover">
      Return to Dashboard
    </Link>
  </div>
);
