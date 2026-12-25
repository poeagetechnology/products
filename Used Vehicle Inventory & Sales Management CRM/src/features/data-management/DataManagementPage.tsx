import { useRef, useState } from 'react';
import { Download, RotateCcw, Upload, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { seedDatabaseIfEmpty } from '@/database/seed/seedData';
import { Button, Card, DemoNotice, Input, PageHeader } from '@/components/ui/Primitives';

export function DataManagementPage() {
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleBackup = async () => {
    setBusy(true);
    try {
      const data: Record<string, unknown[]> = {};
      for (const table of db.tables) {
        data[table.name] = await table.toArray();
      }
      const payload = {
        app: 'Poeage AutoVault CRM',
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        data,
      };
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `poeage-autovault-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Full JSON backup downloaded.');
    } catch {
      toast.error('Backup export failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (parsed?.app !== 'Poeage AutoVault CRM' || !parsed?.data || typeof parsed.data !== 'object') {
        throw new Error('Invalid backup format. Existing data was not modified.');
      }
      await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
          const rows = parsed.data[table.name];
          if (Array.isArray(rows)) {
            await table.clear();
            if (rows.length > 0) await table.bulkPut(rows);
          }
        }
      });
      toast.success('Backup restored successfully.');
    } catch (err: any) {
      toast.error(err?.message || 'Backup validation failed.');
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleReset = async () => {
    if (confirmText.trim() !== 'RESET') {
      toast.error('Type RESET exactly to confirm.');
      return;
    }
    setBusy(true);
    try {
      await seedDatabaseIfEmpty(true);
      setConfirmText('');
      toast.success('Demonstration dataset reset cleanly.');
    } catch {
      toast.error('Failed to reset data.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Data Management, Backup & Restore"
        description="Manage browser-local IndexedDB persistence with validated JSON backups and controlled demo-data reset."
      />

      <DemoNotice text="All records are stored locally in your browser's IndexedDB. Data is not automatically shared across devices or users." />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-heading font-bold">Export Full JSON Backup</h2>
          <p className="text-xs text-muted-foreground">
            Creates a versioned snapshot of all masters, vehicles, inspections, valuations, invoices, payments, and activity logs.
          </p>
          <Button size="sm" onClick={handleBackup} disabled={busy}>
            <Download className="h-3.5 w-3.5" /> Download Backup (.json)
          </Button>
        </Card>

        <Card className="p-5 space-y-3">
          <h2 className="text-sm font-heading font-bold">Restore Validated Backup</h2>
          <p className="text-xs text-muted-foreground">
            Validates schema header and restores inside an atomic IndexedDB transaction. Invalid files will never overwrite local data.
          </p>
          <input ref={fileRef} type="file" accept="application/json" onChange={handleRestore} className="hidden" />
          <Button size="sm" variant="outline" onClick={() => fileRef.current?.click()} disabled={busy}>
            <Upload className="h-3.5 w-3.5" /> Select Backup File
          </Button>
        </Card>
      </div>

      <Card className="p-5 border-[#C84242]/35 space-y-3">
        <div className="flex items-center gap-2 text-[#C84242]">
          <ShieldAlert className="h-4 w-4" />
          <h2 className="text-sm font-heading font-bold">Reset Demonstration Data</h2>
        </div>
        <p className="text-xs text-muted-foreground">
          This permanently clears all local changes and restores the initial interconnected demonstration dataset. We recommend downloading a backup first. Type <strong>RESET</strong> to confirm.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            placeholder="Type RESET to confirm"
            className="w-56 h-9 text-xs font-mono-id"
          />
          <Button variant="danger" size="sm" onClick={handleReset} disabled={busy || confirmText.trim() !== 'RESET'}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
          </Button>
        </div>
      </Card>
    </div>
  );
}
