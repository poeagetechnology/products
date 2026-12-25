import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RefreshCw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { exportBackupJSON, getStorageSummary, resetDemoDatabase, restoreBackupJSON } from '@/database/backup';
import { useAppStore } from '@/stores/appStore';
import { Button, Card, Input, Label, Modal, PageHeader, Select } from '@/components/ui/primitives';
import { DEMO_ROLE_LIST, type DemoRoleId } from '@/config/roles';

export const SettingsPage: React.FC = () => {
  const { theme, setTheme, activeRole, setActiveRole } = useAppStore();
  const saved = useLiveQuery(() => db.settings.get('default'), []);
  const [form, setForm] = useState({
    businessName: '',
    address: '',
    phone: '',
    email: '',
    defaultTaxPercent: 18,
    holdExpiryHours: 48,
    defaultSetupBufferMinutes: 180,
    defaultCleaningBufferMinutes: 120,
    defaultAdvancePercent: 25,
    defaultDepositRupees: 25000,
  });
  const [storage, setStorage] = useState<Array<{ table: string; count: number }>>([]);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  useEffect(() => {
    if (saved) {
      setForm({
        businessName: saved.businessName,
        address: saved.address,
        phone: saved.phone,
        email: saved.email,
        defaultTaxPercent: saved.defaultTaxPercent,
        holdExpiryHours: saved.holdExpiryHours,
        defaultSetupBufferMinutes: saved.defaultSetupBufferMinutes,
        defaultCleaningBufferMinutes: saved.defaultCleaningBufferMinutes,
        defaultAdvancePercent: saved.defaultAdvancePercent,
        defaultDepositRupees: Math.round(saved.defaultDepositPaise / 100),
      });
    }
  }, [saved]);

  useEffect(() => {
    getStorageSummary().then(setStorage);
  }, []);

  const handleSave = async () => {
    if (!saved) return;
    await db.settings.put({
      ...saved,
      businessName: form.businessName,
      address: form.address,
      phone: form.phone,
      email: form.email,
      defaultTaxPercent: Number(form.defaultTaxPercent),
      holdExpiryHours: Number(form.holdExpiryHours),
      defaultSetupBufferMinutes: Number(form.defaultSetupBufferMinutes),
      defaultCleaningBufferMinutes: Number(form.defaultCleaningBufferMinutes),
      defaultAdvancePercent: Number(form.defaultAdvancePercent),
      defaultDepositPaise: Math.round(Number(form.defaultDepositRupees) * 100),
      updatedAt: new Date().toISOString(),
    });
    toast.success('Application settings saved locally.');
  };

  const handleBackup = async () => {
    const count = await exportBackupJSON();
    toast.success(`Backup JSON downloaded (${count} total records).`);
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const res = await restoreBackupJSON(file);
      toast.success(`Restored ${res.totalRestored} records across ${res.tableCount} tables.`);
      getStorageSummary().then(setStorage);
    } catch (err) {
      toast.error((err as Error).message || 'Backup restore failed.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetText.trim() !== 'RESET') return toast.error('Type RESET to confirm.');
    await resetDemoDatabase();
    setResetOpen(false);
    setResetText('');
    getStorageSummary().then(setStorage);
    toast.success('Demo database reset and re-seeded.');
  };

  const totalRecords = storage.reduce((s, x) => s + x.count, 0);

  return (
    <div className="space-y-5 max-w-5xl">
      <PageHeader title="Settings & Data Management" description="Configure business defaults, theme, demo role permissions, backup and restore." />

      <Card className="p-5 space-y-4">
        <h2 className="text-base font-bold">Business Profile & Operational Defaults</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div><Label>Business Display Name</Label><Input value={form.businessName} onChange={(e) => setForm({ ...form, businessName: e.target.value })} /></div>
          <div><Label>Email (Demo)</Label><Input value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><Label>Address</Label><Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><Label>Masked Contact</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><Label>Default Tax Rate (%)</Label><Input type="number" value={form.defaultTaxPercent} onChange={(e) => setForm({ ...form, defaultTaxPercent: Number(e.target.value) })} /></div>
          <div><Label>Tentative Hold Expiry (Hours)</Label><Input type="number" value={form.holdExpiryHours} onChange={(e) => setForm({ ...form, holdExpiryHours: Number(e.target.value) })} /></div>
          <div><Label>Setup Buffer (Minutes)</Label><Input type="number" value={form.defaultSetupBufferMinutes} onChange={(e) => setForm({ ...form, defaultSetupBufferMinutes: Number(e.target.value) })} /></div>
          <div><Label>Cleaning Buffer (Minutes)</Label><Input type="number" value={form.defaultCleaningBufferMinutes} onChange={(e) => setForm({ ...form, defaultCleaningBufferMinutes: Number(e.target.value) })} /></div>
          <div><Label>Default Advance (%)</Label><Input type="number" value={form.defaultAdvancePercent} onChange={(e) => setForm({ ...form, defaultAdvancePercent: Number(e.target.value) })} /></div>
          <div><Label>Default Security Deposit (₹)</Label><Input type="number" value={form.defaultDepositRupees} onChange={(e) => setForm({ ...form, defaultDepositRupees: Number(e.target.value) })} /></div>
        </div>
        <Button onClick={handleSave}><Save className="w-4 h-4" /> Save Settings</Button>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold">Appearance & Demo Role</h2>
          <div>
            <Label>Color Theme</Label>
            <Select value={theme} onChange={(e) => setTheme(e.target.value as 'light' | 'dark' | 'system')}>
              <option value="light">Light Theme (Ivory & Burgundy)</option>
              <option value="dark">Dark Theme (Plum & Rose Gold)</option>
              <option value="system">System Preference</option>
            </Select>
          </div>
          <div>
            <Label>Active Demo Role</Label>
            <Select value={activeRole} onChange={(e) => setActiveRole(e.target.value as DemoRoleId)}>
              {DEMO_ROLE_LIST.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </Select>
          </div>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-base font-bold">Backup, Restore & Reset</h2>
          <p className="text-xs text-muted">Currently storing <strong>{totalRecords}</strong> local records across {storage.length} IndexedDB tables.</p>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleBackup}><Download className="w-4 h-4" /> Export Backup JSON</Button>
            <label className="inline-flex items-center gap-2 h-9 px-4 text-sm font-medium rounded-[7px] border border-border bg-surface hover:bg-surface-secondary cursor-pointer">
              <Upload className="w-4 h-4" /> Restore JSON
              <input type="file" accept="application/json" className="hidden" onChange={handleRestore} />
            </label>
            <Button variant="danger" onClick={() => setResetOpen(true)}><RefreshCw className="w-4 h-4" /> Reset Demo Data</Button>
          </div>
        </Card>
      </div>

      <Modal open={resetOpen} onClose={() => setResetOpen(false)} title="Reset All Local Demo Data" subtitle="This action removes all local changes and restores the default demonstration dataset.">
        <div className="space-y-4">
          <p className="text-sm text-foreground-secondary">Consider downloading a JSON backup first. Type <strong>RESET</strong> below to confirm.</p>
          <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetOpen(false)}>Cancel</Button>
            <Button variant="danger" onClick={handleReset} disabled={resetText.trim() !== 'RESET'}>Reset Database</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
