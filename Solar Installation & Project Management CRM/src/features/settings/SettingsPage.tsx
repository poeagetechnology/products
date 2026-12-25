import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RotateCcw, Save, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { downloadBackupJson, exportDatabaseBackup, restoreDatabaseBackup, validateBackupPayload } from '@/database/backup/backup';
import { resetAndReseedDatabase } from '@/database/seed/seedData';
import { useAppStore, type ThemeMode } from '@/stores/appStore';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { Modal } from '@/components/common/Modal';

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const saved = useLiveQuery(() => db.settings.get('default'), []);
  const [businessName, setBusinessName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [sunHours, setSunHours] = useState(4.5);
  const [perfFactor, setPerfFactor] = useState(0.78);
  const [demoTaxPct, setDemoTaxPct] = useState(12);
  const [resetModalOpen, setResetModalOpen] = useState(false);
  const [resetConfirmText, setResetConfirmText] = useState('');

  useEffect(() => {
    if (saved) {
      setBusinessName(saved.businessName);
      setContactEmail(saved.contactEmail);
      setSunHours(saved.defaultSunHoursPerDay);
      setPerfFactor(saved.defaultPerformanceFactor);
      setDemoTaxPct(saved.defaultDemoTaxPct);
    }
  }, [saved]);

  const handleSave = async () => {
    await db.settings.update('default', {
      businessName,
      contactEmail,
      defaultSunHoursPerDay: Number(sunHours),
      defaultPerformanceFactor: Number(perfFactor),
      defaultDemoTaxPct: Number(demoTaxPct),
      updatedAt: new Date().toISOString(),
    });
    toast.success('Application settings saved to local IndexedDB.');
  };

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadBackupJson(payload);
    toast.success('JSON backup exported.');
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const check = validateBackupPayload(parsed);
      if (!check.valid) {
        toast.error(check.error || 'Invalid backup file.');
        return;
      }
      await restoreDatabaseBackup(parsed);
      toast.success(`Backup restored (${check.totalRecords} records).`);
    } catch {
      toast.error('Failed to parse or restore backup JSON. Existing data preserved.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetConfirmText.trim() !== 'RESET') {
      toast.error('Type RESET in uppercase to confirm.');
      return;
    }
    await resetAndReseedDatabase();
    setResetModalOpen(false);
    setResetConfirmText('');
    toast.success('Demo database reset and freshly re-seeded.');
  };

  return (
    <div className="space-y-5">
      <DemoBanner message="Settings, backups, and resets operate entirely on local browser IndexedDB storage." />
      <PageHeader title="Settings" description="Configure business profile, solar estimation defaults, theme preferences, and data backup/restore." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Settings' }]} />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Business Profile &amp; Solar Defaults</CardTitle><CardDescription>Editable fictional assumptions used across documents and estimates.</CardDescription></CardHeader>
          <CardContent className="space-y-3">
            <div><Label>Business Name</Label><Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} /></div>
            <div><Label>Contact Email</Label><Input value={contactEmail} onChange={(e) => setContactEmail(e.target.value)} /></div>
            <div className="grid grid-cols-3 gap-3">
              <div><Label>Sun Hours/Day</Label><Input type="number" step="0.1" value={sunHours} onChange={(e) => setSunHours(Number(e.target.value))} /></div>
              <div><Label>Perf Factor</Label><Input type="number" step="0.01" value={perfFactor} onChange={(e) => setPerfFactor(Number(e.target.value))} /></div>
              <div><Label>Demo Tax %</Label><Input type="number" value={demoTaxPct} onChange={(e) => setDemoTaxPct(Number(e.target.value))} /></div>
            </div>
            <Button onClick={handleSave}><Save className="h-4 w-4" /> Save Settings</Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Appearance &amp; Data Management</CardTitle><CardDescription>Theme preference and versioned JSON backup/restore.</CardDescription></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label>Application Theme</Label>
              <SelectNative value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)} className="mt-1">
                <option value="light">Light Theme (Helios)</option>
                <option value="dark">Dark Theme (Deep Forest)</option>
                <option value="system">System Preference</option>
              </SelectNative>
            </div>
            <div className="flex flex-wrap gap-2 pt-2 border-t">
              <Button variant="outline" onClick={handleBackup}><Download className="h-4 w-4" /> Export JSON Backup</Button>
              <label className="inline-flex items-center justify-center gap-2 rounded-md border border-input bg-card px-3.5 h-9 text-sm font-medium cursor-pointer hover:bg-secondary transition-colors">
                <Upload className="h-4 w-4" /> Restore Backup
                <input type="file" accept="application/json" onChange={handleRestoreFile} className="sr-only" />
              </label>
            </div>
            <div className="pt-2 border-t">
              <Button variant="destructive" onClick={() => setResetModalOpen(true)}><RotateCcw className="h-4 w-4" /> Reset Demo Data</Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <Modal open={resetModalOpen} onClose={() => setResetModalOpen(false)} title="Confirm Demo Data Reset" description="This clears all local changes and restores the initial demonstration dataset." size="sm">
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Type <strong className="font-mono-tech text-foreground">RESET</strong> below to confirm.</p>
          <Input value={resetConfirmText} onChange={(e) => setResetConfirmText(e.target.value)} placeholder="RESET" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setResetModalOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleReset} disabled={resetConfirmText.trim() !== 'RESET'}>Reset Database</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
