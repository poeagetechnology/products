import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, ShieldAlert, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { ensureDatabaseSeeded } from '@/db/seed/seedData';
import { exportDatabaseBackup, restoreDatabaseBackup } from '@/services/erpServices';
import { downloadBlob } from '@/utils/export';
import { useAppStore } from '@/stores/useAppStore';
import { BRAND } from '@/config/brand';
import { DEMO_ROLES } from '@/config/permissions';
import { DeveloperCredit, PoeageLogo } from '@/components/shared/Branding';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, DemoBanner, Field, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';

export function SchoolProfilePage() {
  const school = useLiveQuery(() => db.schoolProfiles.toCollection().first(), []);
  const [name, setName] = useState('');
  const [motto, setMotto] = useState('');
  const [principal, setPrincipal] = useState('');
  const [city, setCity] = useState('');

  useEffect(() => {
    if (school) {
      setName(school.schoolName);
      setMotto(school.motto);
      setPrincipal(school.principalName);
      setCity(school.city);
    }
  }, [school]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!school) return;
    await db.schoolProfiles.update(school.id, { schoolName: name, motto, principalName: principal, city, updatedAt: new Date().toISOString() });
    toast.success('School profile updated across sidebar and document headers.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="School Profile" description="Configure institutional identity used across printable reports, ID cards, and receipts." />
      <Card className="p-5 max-w-2xl">
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="School Name" required><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
            <Field label="Principal Name"><Input value={principal} onChange={(e) => setPrincipal(e.target.value)} /></Field>
            <Field label="City"><Input value={city} onChange={(e) => setCity(e.target.value)} /></Field>
            <Field label="School Motto"><Input value={motto} onChange={(e) => setMotto(e.target.value)} /></Field>
          </div>
          <Button type="submit"><Save className="h-4 w-4" /> Save Profile</Button>
        </form>
      </Card>
    </div>
  );
}

export function CampusesPage() {
  const campuses = useLiveQuery(() => db.campuses.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Campus Management" description="Multi-campus institutional locations and capacities." />
      <DataTable title="Campuses" rows={campuses} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs font-semibold">{r.code}</span> },
        { key: 'name', header: 'Campus Name', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'head', header: 'Campus Head', render: (r) => r.headName },
        { key: 'grades', header: 'Grades', render: (r) => r.availableGrades },
        { key: 'stu', header: 'Students / Cap', align: 'right', render: (r) => `${students.filter((s) => s.campusId === r.id).length} / ${r.capacity}` },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function RolesPermissionsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Roles & Simulated Permissions" description="22 role-based demonstration workspaces." />
      <DemoBanner message="Browser-based permissions are demonstrative simulations and do not provide production authentication or security." />
      <DataTable title="Demonstration Roles" rows={DEMO_ROLES} searchKeys={(r) => `${r.label} ${r.group} ${r.description}`} columns={[
        { key: 'role', header: 'Role', render: (r) => <span className="font-semibold">{r.label}</span> },
        { key: 'grp', header: 'Group', render: (r) => r.group },
        { key: 'desc', header: 'Workspace Scope', render: (r) => <span className="text-xs">{r.description}</span> },
        { key: 'edit', header: 'Edit', align: 'center', render: (r) => (r.canEdit ? 'Yes' : 'Read-only') },
        { key: 'app', header: 'Approve', align: 'center', render: (r) => (r.canApprove ? 'Yes' : '—') },
        { key: 'exp', header: 'Export', align: 'center', render: (r) => (r.canExport ? 'Yes' : '—') },
      ]} />
    </div>
  );
}

export function NumberingFormatsPage() {
  const seqs = useLiveQuery(() => db.numberSequences.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Automatic Reference Numbering" description="Transactional sequences preventing duplicate financial and student reference numbers." />
      <DataTable title="Number Sequences" rows={seqs} columns={[
        { key: 'label', header: 'Document Type', render: (r) => <span className="font-medium">{r.label}</span> },
        { key: 'prefix', header: 'Prefix', render: (r) => <span className="font-mono text-xs">{r.prefix}</span> },
        { key: 'year', header: 'Include Year', render: (r) => (r.yearPart ? 'Yes' : 'No') },
        { key: 'next', header: 'Next Sequence #', render: (r) => <span className="font-mono text-xs font-bold">{r.prefix}-{r.yearPart ? '2026-' : ''}{String(r.nextNumber).padStart(r.padLength, '0')}</span> },
      ]} />
    </div>
  );
}

export function AppearanceSettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity, activeLanguage, setLanguage } = useAppStore();
  return (
    <div className="space-y-5">
      <PageHeader title="Appearance & Regional Settings" description="All preferences persist in LocalStorage." />
      <Card className="p-5 max-w-xl space-y-4">
        <Field label="Theme Mode">
          <Select value={theme} onChange={(e) => setTheme(e.target.value as typeof theme)}>
            <option value="light">Light Mode</option>
            <option value="dark">Dark Mode</option>
            <option value="system">System Default</option>
          </Select>
        </Field>
        <Field label="Table Density">
          <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as typeof tableDensity)}>
            <option value="compact">Compact</option>
            <option value="comfortable">Comfortable</option>
          </Select>
        </Field>
        <Field label="Language (English / தமிழ்)">
          <Select value={activeLanguage} onChange={(e) => setLanguage(e.target.value as typeof activeLanguage)}>
            <option value="en">English (India — INR ₹)</option>
            <option value="ta">தமிழ் (Tamil)</option>
          </Select>
        </Field>
      </Card>
    </div>
  );
}

export function BackupRestorePage() {
  const handleBackup = async () => {
    const json = await exportDatabaseBackup();
    downloadBlob(new Blob([json], { type: 'application/json' }), `poeage-school360-backup-${new Date().toISOString().slice(0, 10)}.json`);
    toast.success('Full IndexedDB backup exported.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const res = await restoreDatabaseBackup(text);
      toast.success(`Restored ${res.totalRecords} records across ${res.restoredTables} tables.`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleReset = async () => {
    await ensureDatabaseSeeded(true);
    toast.success('Demo database reset to initial Cauvery Valley Academy snapshot.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Backup, Restore & Reset Demo Data" description="Manage local browser IndexedDB data snapshots safely." />
      <DemoBanner message="Browser storage is local to this device and may be cleared by browser settings. Export regular backups." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Export JSON Backup</h3>
          <p className="text-xs text-[#64748B]">Download all tables, students, fees, exams, and settings as a single JSON archive.</p>
          <Button onClick={handleBackup}><Download className="h-4 w-4" /> Export Backup</Button>
        </Card>
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Restore Backup</h3>
          <p className="text-xs text-[#64748B]">Validate and transactionally restore a previously exported JSON backup.</p>
          <label className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-lg border border-[#E2E8F0] dark:border-[#334155] text-sm font-medium cursor-pointer hover:bg-slate-50 dark:hover:bg-[#1E293B]">
            <Upload className="h-4 w-4" /> Select JSON File
            <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
          </label>
        </Card>
        <Card className="p-5 space-y-3">
          <h3 className="text-sm font-bold">Reset Demo Data</h3>
          <p className="text-xs text-[#64748B]">Re-initialize Cauvery Valley Academy back to its clean deterministic seed state.</p>
          <Button variant="danger" onClick={handleReset}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
        </Card>
      </div>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.auditLogs.reverse().limit(100).toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History & Audit Log" description="Local browser audit trail (not tamper-proof in frontend-only mode)." />
      <DataTable title="Audit Log" rows={logs} searchKeys={(r) => `${r.action} ${r.summary} ${r.role}`} columns={[
        { key: 'time', header: 'Timestamp', render: (r) => <span className="font-mono text-xs">{r.timestamp.slice(0, 19).replace('T', ' ')}</span> },
        { key: 'role', header: 'Role', render: (r) => <span className="text-xs font-semibold">{r.role}</span> },
        { key: 'action', header: 'Action', render: (r) => <span className="font-mono text-xs text-[#4338CA]">{r.action}</span> },
        { key: 'summary', header: 'Summary', render: (r) => <span className="text-xs">{r.summary}</span> },
      ]} />
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title={`About ${BRAND.shortName}`} description={BRAND.tagline} />
      <Card className="p-6 space-y-5">
        <div className="flex items-center gap-4">
          <PoeageLogo className="scale-110" />
          <div>
            <h2 className="text-xl font-bold">{BRAND.productName}</h2>
            <p className="text-xs text-[#64748B]">{BRAND.companyTagline} · Version {BRAND.version}</p>
          </div>
        </div>
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/50 text-xs text-amber-900 dark:text-amber-200 space-y-1.5">
          <div className="flex items-center gap-1.5 font-bold"><ShieldAlert className="h-4 w-4" /> Demonstration Limitations & Privacy Notice</div>
          <p>{BRAND.demoNotice}</p>
          <p>Data is stored locally in the current browser using IndexedDB. It is not synchronized across devices, and clearing browser storage will remove application records. Production deployment with real student records requires a secure backend, authentication, authorization, and compliance review.</p>
        </div>
        <div className="flex items-center justify-between pt-2 border-t text-xs text-[#64748B]">
          <span>Powered by <strong>{BRAND.companyName}</strong></span>
          <DeveloperCredit />
        </div>
      </Card>
    </div>
  );
}
