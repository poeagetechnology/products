import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Download, Upload, RotateCcw, Save } from 'lucide-react';
import { db, logActivity } from '@/database/db';
import { ensureDatabaseSeeded } from '@/database/seed';
import { ROLES, ALL_PERMISSIONS } from '@/config/roles';
import { useUIStore } from '@/stores/uiStore';
import { formatDateTime } from '@/utils/format';
import { exportToCSV } from '@/utils/export';
import type { Branch, StaffMember, ActivityLog } from '@/types';
import { PageHeader, Card, CardHeader, CardTitle, CardContent, Badge, Button, Input, Label, Select } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const BranchesPage: React.FC = () => {
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const columns = useMemo<ColumnDef<Branch>[]>(
    () => [
      { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Branch Name', accessorKey: 'name' },
      { header: 'City', accessorKey: 'city' },
      { header: 'Manager', accessorKey: 'managerName' },
      { header: 'Hours', accessorKey: 'businessHours' },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">INACTIVE</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Branch Management" subtitle="Multi-branch showroom configuration driving inventory, billing, and cash counters." />
      <DataTable data={branches} columns={columns} searchPlaceholder="Search branch…" />
    </div>
  );
};

export const StaffPage: React.FC = () => {
  const staff = useLiveQuery(() => db.staff.toArray(), [], []);
  const branches = useLiveQuery(() => db.branches.toArray(), [], []);
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.shortName])), [branches]);
  const columns = useMemo<ColumnDef<StaffMember>[]>(
    () => [
      { header: 'Emp ID', accessorKey: 'employeeCode', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Name', accessorKey: 'name' },
      { header: 'Designation', accessorKey: 'designation' },
      { header: 'Role', accessorKey: 'roleId', cell: ({ getValue }) => <Badge tone="gold">{getValue<string>().toUpperCase()}</Badge> },
      { header: 'Branch', cell: ({ row }) => bMap.get(row.original.branchId) ?? row.original.branchId },
      { header: 'Counter', accessorKey: 'counter', cell: ({ getValue }) => getValue<string>() ?? '—' },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">INACTIVE</Badge> },
    ],
    [bMap]
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Staff Management" subtitle="Fictional demonstration showroom staff directory." />
      <DataTable data={staff} columns={columns} searchPlaceholder="Search staff…" />
    </div>
  );
};

export const PermissionsPage: React.FC = () => {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Roles & Permissions Matrix"
        subtitle="Simulated frontend workflow permissions (not production security isolation)."
      />
      <Card className="overflow-x-auto">
        <table className="w-full text-xs border-collapse">
          <thead className="bg-secondary/50 border-b border-border">
            <tr>
              <th className="py-2.5 px-4 text-left font-semibold">Permission</th>
              {ROLES.map((r) => (
                <th key={r.id} className="py-2.5 px-2 text-center font-semibold whitespace-nowrap">{r.shortName}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {ALL_PERMISSIONS.map((perm) => (
              <tr key={perm.key} className="hover:bg-champagne/40">
                <td className="py-2 px-4">
                  <div className="font-medium">{perm.label}</div>
                  <div className="text-[10px] text-muted-foreground">{perm.group}</div>
                </td>
                {ROLES.map((r) => (
                  <td key={r.id} className="py-2 px-2 text-center">
                    {r.defaultPermissions.includes(perm.key) ? (
                      <Badge tone="success">Yes</Badge>
                    ) : (
                      <span className="text-muted-foreground/40">—</span>
                    )}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.toArray(), [], []);
  const sorted = useMemo(() => [...logs].sort((a, b) => b.timestamp.localeCompare(a.timestamp)), [logs]);
  const columns = useMemo<ColumnDef<ActivityLog>[]>(
    () => [
      { header: 'Timestamp', accessorKey: 'timestamp', cell: ({ getValue }) => formatDateTime(getValue<string>()) },
      { header: 'User', accessorKey: 'userName' },
      { header: 'Role', accessorKey: 'roleId', cell: ({ getValue }) => <Badge tone="default">{getValue<string>().toUpperCase()}</Badge> },
      { header: 'Module', accessorKey: 'module' },
      { header: 'Action', accessorKey: 'action', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Entity Ref', accessorKey: 'entityRef' },
      { header: 'Details', accessorKey: 'updatedSummary', cell: ({ getValue }) => getValue<string>() ?? '—' },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History & Audit Trail" subtitle="Read-only local demonstration audit log of system actions." />
      <DataTable data={sorted} columns={columns} searchPlaceholder="Search activity logs…" />
    </div>
  );
};

export const SettingsPage: React.FC = () => {
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const { theme, setTheme, tableDensity, setTableDensity, activeUserName, activeRoleId } = useUIStore();
  const [businessName, setBusinessName] = useState('');
  const [taxRate, setTaxRate] = useState('');
  const [discountLimit, setDiscountLimit] = useState('');
  const [savingsEnabled, setSavingsEnabled] = useState(true);

  React.useEffect(() => {
    if (settings) {
      setBusinessName(settings.businessName);
      setTaxRate(String(settings.taxRatePercent));
      setDiscountLimit(String(settings.discountApprovalThresholdPercent));
      setSavingsEnabled(settings.enableSavingsPlanModule);
    }
  }, [settings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    await db.settings.put({
      ...settings,
      businessName: businessName || settings.businessName,
      taxRatePercent: Number(taxRate) || 3,
      discountApprovalThresholdPercent: Number(discountLimit) || 5,
      enableSavingsPlanModule: savingsEnabled,
      updatedAt: new Date().toISOString(),
    });
    await logActivity({
      userName: activeUserName,
      roleId: activeRoleId,
      action: 'UPDATE_SETTINGS',
      module: 'Settings',
      entityRef: 'default',
      branchId: 'ALL',
      updatedSummary: `Updated settings (Tax: ${taxRate}%, Discount Limit: ${discountLimit}%)`,
    });
    toast.success('Application settings saved locally.');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Settings" subtitle="Configure showroom profile, billing defaults, appearance, and demonstration modules." />
      <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm">Business &amp; Tax Defaults (Demo)</CardTitle></CardHeader>
          <CardContent className="space-y-3.5">
            <div><Label>Showroom Display Name</Label><Input value={businessName} onChange={(e) => setBusinessName(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-3">
              <div><Label>Demo Tax Rate (%)</Label><Input type="number" step="0.1" value={taxRate} onChange={(e) => setTaxRate(e.target.value)} /></div>
              <div><Label>Discount Approval Limit (%)</Label><Input type="number" step="0.5" value={discountLimit} onChange={(e) => setDiscountLimit(e.target.value)} /></div>
            </div>
            <label className="flex items-center gap-2 text-xs">
              <input type="checkbox" checked={savingsEnabled} onChange={(e) => setSavingsEnabled(e.target.checked)} />
              Enable Customer Savings Plans (Demo) module in sidebar
            </label>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="py-3"><CardTitle className="text-sm">Appearance &amp; Workspace</CardTitle></CardHeader>
          <CardContent className="space-y-3.5">
            <div>
              <Label>Theme</Label>
              <Select value={theme} onChange={(e) => setTheme(e.target.value as any)}>
                <option value="light">Light (Aurum Ledger)</option>
                <option value="dark">Dark (Midnight Plum)</option>
                <option value="system">System Preference</option>
              </Select>
            </div>
            <div>
              <Label>Table Density</Label>
              <Select value={tableDensity} onChange={(e) => setTableDensity(e.target.value as any)}>
                <option value="comfortable">Comfortable</option>
                <option value="compact">Compact (High Density)</option>
              </Select>
            </div>
            <Button type="submit" size="sm" className="mt-2"><Save className="h-3.5 w-3.5" /> Save Settings</Button>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};

export const ImportExportPage: React.FC = () => {
  const handleDownloadInventory = async () => {
    const items = await db.jewelleryItems.toArray();
    exportToCSV(
      'poeage-inventory-export',
      ['SKU', 'Barcode', 'Name', 'Metal', 'Purity', 'Gross_g', 'Net_g', 'Status'],
      items.map((i) => [i.sku, i.barcode, i.name, i.metal, i.purityLabel, (i.grossWeightMg / 1000).toFixed(3), (i.netWeightMg / 1000).toFixed(3), i.status])
    );
    toast.success(`Exported ${items.length} jewellery records.`);
  };

  const handleDownloadCustomers = async () => {
    const customers = await db.customers.toArray();
    exportToCSV(
      'poeage-customers-export',
      ['Code', 'Name', 'City', 'Category', 'Phone'],
      customers.map((c) => [c.customerCode, c.name, c.city, c.category, c.phone])
    );
    toast.success(`Exported ${customers.length} customers.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Data Import & Export" subtitle="Export validated CSV datasets with formula-injection protection." />
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="font-heading font-bold text-sm">Export Jewellery Inventory</div>
          <p className="text-xs text-muted-foreground">Downloads all local tagged and bulk inventory records with gram-level weights.</p>
          <Button size="sm" onClick={handleDownloadInventory}><Download className="h-3.5 w-3.5" /> Download Inventory CSV</Button>
        </Card>
        <Card className="p-5 space-y-3">
          <div className="font-heading font-bold text-sm">Export Customer Directory</div>
          <p className="text-xs text-muted-foreground">Downloads fictional customer records stored in local IndexedDB.</p>
          <Button size="sm" variant="outline" onClick={handleDownloadCustomers}><Download className="h-3.5 w-3.5" /> Download Customers CSV</Button>
        </Card>
      </div>
    </div>
  );
};

export const BackupRestorePage: React.FC = () => {
  const [resetText, setResetText] = useState('');
  const [busy, setBusy] = useState(false);

  const handleExportBackup = async () => {
    setBusy(true);
    try {
      const payload: Record<string, any> = {
        schemaVersion: 1,
        exportedAt: new Date().toISOString(),
        tables: {},
      };
      for (const table of db.tables) {
        payload.tables[table.name] = await table.toArray();
      }
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `poeage-jewellery-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success('Full local JSON backup downloaded.');
    } finally {
      setBusy(false);
    }
  };

  const handleRestoreFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed || typeof parsed !== 'object' || !parsed.tables) {
        throw new Error('Invalid backup file format.');
      }
      await db.transaction('rw', db.tables, async () => {
        for (const table of db.tables) {
          const rows = parsed.tables[table.name];
          if (Array.isArray(rows)) {
            await table.clear();
            if (rows.length > 0) await table.bulkPut(rows);
          }
        }
      });
      toast.success('Backup validated and restored atomically.');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Backup restore failed.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  const handleResetDemo = async () => {
    if (resetText.trim() !== 'RESET') {
      toast.error('Please type RESET in capital letters to confirm.');
      return;
    }
    setBusy(true);
    try {
      await ensureDatabaseSeeded(true);
      setResetText('');
      toast.success('Demonstration dataset restored to initial state.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Backup & Restore" subtitle="Versioned local JSON backup, transactional restoration, and demonstration data reset." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-5 space-y-3">
          <div className="font-heading font-bold text-sm">Export &amp; Restore Backup</div>
          <p className="text-xs text-muted-foreground">Export all IndexedDB tables as a versioned JSON snapshot, or restore from a previous backup.</p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <Button size="sm" onClick={handleExportBackup} loading={busy}>
              <Download className="h-3.5 w-3.5" /> Export JSON Backup
            </Button>
            <label className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border border-border bg-card px-3 text-xs font-medium hover:bg-secondary/70">
              <Upload className="h-3.5 w-3.5" /> Restore JSON
              <input type="file" accept="application/json" onChange={handleRestoreFile} className="hidden" />
            </label>
          </div>
        </Card>

        <Card className="p-5 space-y-3 border-[var(--poeage-danger)]/40">
          <div className="font-heading font-bold text-sm text-[var(--poeage-danger)]">Reset Demonstration Data</div>
          <p className="text-xs text-muted-foreground">
            Removes all local edits and recreates the original coherent Poeage Jewellery demonstration dataset. Type <strong>RESET</strong> to confirm.
          </p>
          <div className="flex items-center gap-2">
            <Input value={resetText} onChange={(e) => setResetText(e.target.value)} placeholder="Type RESET" className="max-w-[160px] h-8 text-xs font-mono" />
            <Button size="sm" variant="danger" onClick={handleResetDemo} disabled={resetText.trim() !== 'RESET' || busy}>
              <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
};
