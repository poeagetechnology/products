import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { resetAndReseedDatabase } from '@/database/seed';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { Button, Field, inputCls, textareaCls } from '@/components/common/Button';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { exportFullBackupJSON, restoreFullBackupJSON } from '@/services/export.service';
import { formatDate } from '@/utils/format';

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const logs = useLiveQuery(() => db.activityLogs.reverse().limit(15).toArray(), []) ?? [];
  const [confirmReset, setConfirmReset] = useState(false);

  const [form, setForm] = useState({
    instituteName: '',
    instituteShortName: '',
    address: '',
    phone: '',
    email: '',
    ownerName: '',
    signatoryLabel: '',
    hostelEnabled: true,
    attendanceLowThreshold: 75,
  });

  useEffect(() => {
    if (settings) {
      setForm({
        instituteName: settings.instituteName,
        instituteShortName: settings.instituteShortName,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        ownerName: settings.ownerName,
        signatoryLabel: settings.signatoryLabel,
        hostelEnabled: settings.hostelEnabled,
        attendanceLowThreshold: settings.attendanceLowThreshold,
      });
    }
  }, [settings]);

  const handleSave = async () => {
    if (!settings) return;
    await db.settings.put({ ...settings, ...form, updatedAt: new Date().toISOString() });
    toast.success('Institute settings saved locally.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const res = await restoreFullBackupJSON(file);
    if (res.ok) toast.success(res.message);
    else toast.error(res.message);
    e.target.value = '';
  };

  return (
    <div className="space-y-4">
      <PageHeader title="System Settings & Data Management" description="Configure institute branding, theme, hostel module visibility, backups, and demo data." />

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface space-y-3 p-5">
          <h2 className="font-display text-sm font-bold">Institute Profile</h2>
          <Field label="Institute Name"><input className={inputCls} value={form.instituteName} onChange={(e) => setForm({ ...form, instituteName: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Short Name"><input className={inputCls} value={form.instituteShortName} onChange={(e) => setForm({ ...form, instituteShortName: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
            <Field label="Email"><input className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
            <Field label="Owner / Head"><input className={inputCls} value={form.ownerName} onChange={(e) => setForm({ ...form, ownerName: e.target.value })} /></Field>
          </div>
          <Field label="Address"><textarea rows={2} className={textareaCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <div className="flex flex-wrap items-center gap-4 pt-1 text-xs">
            <label className="flex items-center gap-2 font-medium">
              <input type="checkbox" checked={form.hostelEnabled} onChange={(e) => setForm({ ...form, hostelEnabled: e.target.checked })} />
              Enable Hostel & Accommodation Module
            </label>
          </div>
          <Button onClick={handleSave}><Save className="h-4 w-4" /> Save Settings</Button>
        </div>

        <div className="space-y-4">
          <div className="card-surface space-y-3 p-5">
            <h2 className="font-display text-sm font-bold">Appearance</h2>
            <div className="flex gap-2">
              {(['light', 'dark', 'system'] as const).map((t) => (
                <Button key={t} size="sm" variant={theme === t ? 'primary' : 'outline'} onClick={() => setTheme(t)} className="capitalize">
                  {t} Mode
                </Button>
              ))}
            </div>
          </div>

          <div className="card-surface space-y-3 p-5">
            <h2 className="font-display text-sm font-bold">Backup, Restore & Reset</h2>
            <p className="text-xs text-[var(--text-secondary)]">Export all IndexedDB records to JSON, restore from a verified backup, or reset to fresh demonstration records.</p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" onClick={() => void exportFullBackupJSON()}><Download className="h-3.5 w-3.5" /> Export JSON Backup</Button>
              <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-2.5 text-xs font-medium hover:bg-[var(--bg)]">
                <Upload className="h-3.5 w-3.5" /> Restore Backup
                <input type="file" accept=".json" className="hidden" onChange={handleRestore} />
              </label>
              <Button variant="danger" size="sm" onClick={() => setConfirmReset(true)}><RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data</Button>
            </div>
          </div>
        </div>
      </div>

      <div className="card-surface p-5">
        <h2 className="mb-3 font-display text-sm font-bold">Recent Activity Logs</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border-color)] text-[var(--text-secondary)]"><tr><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">User</th><th className="py-2 pr-3">Module</th><th className="py-2 pr-3">Action</th><th className="py-2">Description</th></tr></thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {logs.map((l) => (
                <tr key={l.id}>
                  <td className="py-2 pr-3 whitespace-nowrap">{formatDate(l.timestamp)}</td>
                  <td className="py-2 pr-3 font-medium">{l.user}</td>
                  <td className="py-2 pr-3">{l.module}</td>
                  <td className="py-2 pr-3 font-semibold text-[var(--primary)]">{l.action}</td>
                  <td className="py-2 text-[var(--text-secondary)]">{l.description}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReset}
        onOpenChange={setConfirmReset}
        title="Reset All Demonstration Data?"
        description="This clears all local IndexedDB records and regenerates fresh interconnected demo data for Poeage Aspire Coaching Academy."
        confirmLabel="Reset & Reseed"
        onConfirm={async () => {
          await resetAndReseedDatabase();
          toast.success('Demo database reset successfully.');
        }}
      />
    </div>
  );
}
