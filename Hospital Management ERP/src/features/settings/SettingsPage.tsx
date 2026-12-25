import React, { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, RefreshCw, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import {
  exportDatabaseBackup,
  resetDemoDatabase,
  restoreValidatedBackup,
  validateBackupJson,
  type BackupValidationResult,
} from '@/database/backup/backupService';
import { registerPatient } from '@/domain/services/patientService';
import { useAppContext } from '@/hooks/useAppContext';
import { useUIStore, type ThemeMode } from '@/stores/uiStore';
import { ROLE_LABELS, type Capability, type ModuleKey, type RoleCode } from '@/types/permissions';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select } from '@/components/ui/FormControls';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

type SettingsTab =
  | 'hospital'
  | 'branches'
  | 'rbac'
  | 'policies'
  | 'appearance'
  | 'data';

const MATRIX_MODULES: ModuleKey[] = [
  'patients',
  'appointments',
  'opd',
  'admissions',
  'beds',
  'laboratory',
  'pharmacy',
  'billing',
  'payments',
  'payroll',
  'reports',
  'settings',
];

const ALL_CAPS: Capability[] = ['view', 'create', 'edit', 'archive', 'approve', 'export', 'manage_settings'];

export const SettingsPage: React.FC = () => {
  const { settings, hospitalProfile, branches, actor } = useAppContext();
  const theme = useUIStore((s) => s.theme);
  const setTheme = useUIStore((s) => s.setTheme);
  const compactTables = useUIStore((s) => s.compactTables);
  const setCompactTables = useUIStore((s) => s.setCompactTables);
  const sidebarCollapsed = useUIStore((s) => s.sidebarCollapsed);
  const setSidebarCollapsed = useUIStore((s) => s.setSidebarCollapsed);

  const [tab, setTab] = useState<SettingsTab>('hospital');

  // Hospital Profile form state
  const [hpName, setHpName] = useState(hospitalProfile.name);
  const [hpAddress, setHpAddress] = useState(hospitalProfile.address);
  const [hpCity, setHpCity] = useState(hospitalProfile.city);
  const [hpState, setHpState] = useState(hospitalProfile.state);
  const [hpPhone, setHpPhone] = useState(hospitalProfile.contactNumber);
  const [hpEmail, setHpEmail] = useState(hospitalProfile.email);
  const [hpInvoiceName, setHpInvoiceName] = useState(hospitalProfile.invoiceDisplayName);

  // Policies form state
  const [roomPolicy, setRoomPolicy] = useState(settings.admissions.roomChargePolicy);
  const [autoClean, setAutoClean] = useState(settings.admissions.autoCreateCleaningOnDischarge);
  const [taxRate, setTaxRate] = useState(settings.billing.defaultTaxRatePercent);
  const [rounding, setRounding] = useState(settings.billing.roundingPolicy);
  const [reorderDefault, setReorderDefault] = useState(settings.inventory.defaultReorderThreshold);
  const [expiryDays, setExpiryDays] = useState(settings.inventory.expiryReminderDays);
  const [dateFmt, setDateFmt] = useState(settings.regional.dateFormat);
  const [timeFmt, setTimeFmt] = useState(settings.regional.timeFormat);

  // RBAC editor state
  const [selectedRole, setSelectedRole] = useState<RoleCode>('receptionist');

  // Data Management state
  const [backupValidation, setBackupValidation] = useState<BackupValidationResult | null>(null);
  const [resetInput, setResetInput] = useState('');
  const [storageInfo, setStorageInfo] = useState<string>('Checking...');
  const [csvImportStatus, setCsvImportStatus] = useState<string>('');

  const users = useLiveQuery(() => db.users.toArray(), [], []);

  useEffect(() => {
    setHpName(hospitalProfile.name);
    setHpAddress(hospitalProfile.address);
    setHpCity(hospitalProfile.city);
    setHpState(hospitalProfile.state);
    setHpPhone(hospitalProfile.contactNumber);
    setHpEmail(hospitalProfile.email);
    setHpInvoiceName(hospitalProfile.invoiceDisplayName);
  }, [hospitalProfile]);

  useEffect(() => {
    setRoomPolicy(settings.admissions.roomChargePolicy);
    setAutoClean(settings.admissions.autoCreateCleaningOnDischarge);
    setTaxRate(settings.billing.defaultTaxRatePercent);
    setRounding(settings.billing.roundingPolicy);
    setReorderDefault(settings.inventory.defaultReorderThreshold);
    setExpiryDays(settings.inventory.expiryReminderDays);
    setDateFmt(settings.regional.dateFormat);
    setTimeFmt(settings.regional.timeFormat);
  }, [settings]);

  useEffect(() => {
    if (navigator.storage?.estimate) {
      navigator.storage.estimate().then((est) => {
        const usedMb = ((est.usage ?? 0) / (1024 * 1024)).toFixed(2);
        const quotaMb = ((est.quota ?? 0) / (1024 * 1024)).toFixed(0);
        setStorageInfo(`${usedMb} MB used (approx. ${quotaMb} MB browser quota)`);
      });
    } else {
      setStorageInfo('Browser storage API estimate unavailable');
    }
  }, [tab]);

  if (!users) return <LoadingSkeleton rows={5} />;

  const saveHospitalProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await db.hospitalProfiles.put({
      ...hospitalProfile,
      name: hpName,
      address: hpAddress,
      city: hpCity,
      state: hpState,
      contactNumber: hpPhone,
      email: hpEmail,
      invoiceDisplayName: hpInvoiceName,
      updatedAt: new Date().toISOString(),
    });
    toast.success('Updated fictional hospital profile. Printable documents updated.');
  };

  const savePolicies = async () => {
    await db.appSettings.put({
      ...settings,
      admissions: { ...settings.admissions, roomChargePolicy: roomPolicy, autoCreateCleaningOnDischarge: autoClean },
      billing: { ...settings.billing, defaultTaxRatePercent: taxRate, roundingPolicy: rounding },
      inventory: { ...settings.inventory, defaultReorderThreshold: reorderDefault, expiryReminderDays: expiryDays },
      regional: { ...settings.regional, dateFormat: dateFmt, timeFormat: timeFmt },
      updatedAt: new Date().toISOString(),
    });
    toast.success('Saved ERP policy & regional settings.');
  };

  const togglePermission = async (mod: ModuleKey, cap: Capability) => {
    const matrix = structuredClone(settings.permissionsMatrix);
    const current = matrix[selectedRole][mod] ?? [];
    matrix[selectedRole][mod] = current.includes(cap)
      ? current.filter((c) => c !== cap)
      : [...current, cap];
    await db.appSettings.put({ ...settings, permissionsMatrix: matrix, updatedAt: new Date().toISOString() });
  };

  const handleExportBackup = async () => {
    const payload = await exportDatabaseBackup();
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `poeage-hospital-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Exported full IndexedDB JSON backup.');
  };

  const handleSelectBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const res = validateBackupJson(text);
    setBackupValidation(res);
  };

  const handleDownloadPatientTemplate = () => {
    const csv = 'firstName,lastName,dateOfBirth,gender,bloodGroup,city,district,pinCode\nDemo,Patient,1992-05-14,Male,O+,Erode,Erode,638001';
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'poeage-patient-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportPatientCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text.split(/\r?\n/).filter((l) => l.trim());
    if (lines.length < 2) {
      setCsvImportStatus('CSV has no data rows.');
      return;
    }
    let imported = 0;
    let errors = 0;
    for (let i = 1; i < lines.length; i++) {
      const cols = lines[i].split(',').map((c) => c.trim());
      if (cols.length < 6 || !cols[0] || !cols[1] || !cols[2]) {
        errors++;
        continue;
      }
      await registerPatient(
        {
          firstName: cols[0],
          lastName: cols[1],
          dateOfBirth: cols[2],
          gender: (cols[3] as 'Male' | 'Female' | 'Other') || 'Other',
          bloodGroup: (cols[4] as 'Unknown') || 'Unknown',
          mobile: '+91 98XXX XX900',
          street: 'Imported Demo Address',
          city: cols[5] || 'Erode',
          district: cols[6] || 'Erode',
          state: 'Tamil Nadu',
          pinCode: cols[7] || '638001',
          emergencyContactName: 'Demo Contact',
          emergencyContactRelation: 'Relative',
          emergencyContactMobile: '+91 97XXX XX900',
          branchId: branches[0]?.id ?? 'br-erode',
        },
        actor
      );
      imported++;
    }
    setCsvImportStatus(`Imported ${imported} fictional patient row(s). Skipped ${errors} invalid row(s).`);
    toast.success(`Imported ${imported} demo patient(s).`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="System Settings & Data Management"
        description="Configure fictional hospital metadata, branches, simulated role permissions, policies, theme, backups, and reset controls."
      />

      <div className="flex flex-wrap gap-1 border-b border-border pb-1">
        {(
          [
            ['hospital', 'Hospital Profile'],
            ['branches', 'Branches & Users'],
            ['rbac', 'Roles & Permissions'],
            ['policies', 'Operational Policies'],
            ['appearance', 'Appearance & Regional'],
            ['data', 'Backup, Import & Reset'],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'hospital' && (
        <Card>
          <CardHeader><CardTitle>Fictional Hospital Profile (Updates Printable Documents)</CardTitle></CardHeader>
          <CardContent>
            <form onSubmit={saveHospitalProfile} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-3xl">
              <div><Label required>Fictional Hospital Name</Label><Input value={hpName} onChange={(e) => setHpName(e.target.value)} required /></div>
              <div><Label required>Invoice Display Name</Label><Input value={hpInvoiceName} onChange={(e) => setHpInvoiceName(e.target.value)} required /></div>
              <div className="sm:col-span-2"><Label>Address</Label><Input value={hpAddress} onChange={(e) => setHpAddress(e.target.value)} /></div>
              <div><Label>City</Label><Input value={hpCity} onChange={(e) => setHpCity(e.target.value)} /></div>
              <div><Label>State</Label><Input value={hpState} onChange={(e) => setHpState(e.target.value)} /></div>
              <div><Label>Demo Contact</Label><Input value={hpPhone} onChange={(e) => setHpPhone(e.target.value)} /></div>
              <div><Label>Demo Email</Label><Input value={hpEmail} onChange={(e) => setHpEmail(e.target.value)} /></div>
              <div className="sm:col-span-2">
                <Button type="submit" size="sm">Save Hospital Profile</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {tab === 'branches' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Configured Branches ({branches.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              {branches.map((b) => (
                <div key={b.id} className="rounded-lg border border-border p-3">
                  <p className="font-semibold">{b.name} ({b.code}) {b.isPrimary && '• Primary'}</p>
                  <p className="text-muted-foreground">{b.address}</p>
                  <p className="text-muted-foreground">{b.workingHours}</p>
                </div>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Demonstration User Accounts ({users.length})</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-xs max-h-80 overflow-y-auto">
              {users.map((u) => (
                <div key={u.id} className="flex justify-between border-b border-border/50 pb-1">
                  <span className="font-medium">{u.displayName}</span>
                  <span className="text-muted-foreground">{ROLE_LABELS[u.role]}</span>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'rbac' && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <CardTitle>Simulated Role Permission Matrix</CardTitle>
              <p className="text-xs text-muted-foreground">
                Frontend role permissions are simulated for demonstration and are not production-grade security.
              </p>
            </div>
            <Select value={selectedRole} onChange={(e) => setSelectedRole(e.target.value as RoleCode)} className="w-56 text-xs">
              {(Object.keys(ROLE_LABELS) as RoleCode[]).map((r) => (
                <option key={r} value={r}>{ROLE_LABELS[r]}</option>
              ))}
            </Select>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">Module</th>
                  {ALL_CAPS.map((c) => <th key={c} className="py-2 text-center capitalize">{c.replace('_', ' ')}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {MATRIX_MODULES.map((mod) => {
                  const caps = settings.permissionsMatrix[selectedRole]?.[mod] ?? [];
                  return (
                    <tr key={mod}>
                      <td className="py-2 font-medium capitalize">{mod.replace('_', ' ')}</td>
                      {ALL_CAPS.map((cap) => (
                        <td key={cap} className="py-2 text-center">
                          <input
                            type="checkbox"
                            disabled={selectedRole === 'super_admin'}
                            checked={selectedRole === 'super_admin' || caps.includes(cap)}
                            onChange={() => togglePermission(mod, cap)}
                          />
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'policies' && (
        <Card>
          <CardHeader><CardTitle>Admission, Billing & Inventory Policies</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-3xl text-xs">
            <div>
              <Label>Room Charge Policy</Label>
              <Select value={roomPolicy} onChange={(e) => setRoomPolicy(e.target.value as 'calendar_day' | '24_hour_block')}>
                <option value="calendar_day">Calendar Day Count</option>
                <option value="24_hour_block">24-Hour Block Count</option>
              </Select>
            </div>
            <div className="flex items-center gap-2 pt-5">
              <input type="checkbox" checked={autoClean} onChange={(e) => setAutoClean(e.target.checked)} />
              <span>Auto-create Housekeeping cleaning task on discharge</span>
            </div>
            <div><Label>Default Demo Tax Rate (%)</Label><Input type="number" min={0} max={28} value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} /></div>
            <div>
              <Label>Invoice Rounding Policy</Label>
              <Select value={rounding} onChange={(e) => setRounding(e.target.value as typeof rounding)}>
                <option value="exact_paise">Exact Paise</option>
                <option value="nearest_rupee">Nearest Rupee</option>
                <option value="round_up_rupee">Round Up Rupee</option>
              </Select>
            </div>
            <div><Label>Default Reorder Threshold</Label><Input type="number" min={1} value={reorderDefault} onChange={(e) => setReorderDefault(Number(e.target.value))} /></div>
            <div><Label>Expiry Reminder Window (Days)</Label><Input type="number" min={7} value={expiryDays} onChange={(e) => setExpiryDays(Number(e.target.value))} /></div>
            <div className="sm:col-span-2">
              <Button size="sm" onClick={savePolicies}>Save Policies</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'appearance' && (
        <Card>
          <CardHeader><CardTitle>Appearance & Regional Display</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 max-w-2xl text-xs">
            <div>
              <Label>Theme Mode</Label>
              <Select value={theme} onChange={(e) => setTheme(e.target.value as ThemeMode)}>
                <option value="light">Light Theme (Clinical Operations)</option>
                <option value="dark">Dark Theme</option>
                <option value="system">System Preference</option>
              </Select>
            </div>
            <div>
              <Label>Date Display Format</Label>
              <Select value={dateFmt} onChange={(e) => setDateFmt(e.target.value as typeof dateFmt)}>
                <option value="dd-MMM-yyyy">dd-MMM-yyyy (21-Dec-2026)</option>
                <option value="dd/MM/yyyy">dd/MM/yyyy (21/12/2026)</option>
                <option value="yyyy-MM-dd">yyyy-MM-dd (2026-12-21)</option>
              </Select>
            </div>
            <div>
              <Label>Time Display Format</Label>
              <Select value={timeFmt} onChange={(e) => setTimeFmt(e.target.value as typeof timeFmt)}>
                <option value="12h">12-Hour (AM/PM)</option>
                <option value="24h">24-Hour</option>
              </Select>
            </div>
            <div className="space-y-2 pt-4">
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={compactTables} onChange={(e) => setCompactTables(e.target.checked)} />
                <span>Compact Table Density</span>
              </label>
              <label className="flex items-center gap-2">
                <input type="checkbox" checked={sidebarCollapsed} onChange={(e) => setSidebarCollapsed(e.target.checked)} />
                <span>Collapsed Desktop Sidebar</span>
              </label>
            </div>
            <div className="sm:col-span-2">
              <Button size="sm" onClick={savePolicies}>Save Regional Preferences</Button>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'data' && (
        <div className="space-y-4">
          <div className="rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs">
            <strong>Browser Storage Notice:</strong> Demonstration records are stored in local IndexedDB ({storageInfo}). Clearing browser site data or storage eviction removes locally created changes.
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader><CardTitle>Export & Restore JSON Backup</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <Button size="sm" onClick={handleExportBackup}>
                  <Download className="h-3.5 w-3.5" /> Export Full JSON Backup
                </Button>
                <div className="border-t pt-3 space-y-2">
                  <Label>Restore Backup JSON File</Label>
                  <input type="file" accept=".json,application/json" onChange={handleSelectBackupFile} className="block w-full text-xs" />
                  {backupValidation && (
                    <div className={`rounded p-2.5 border ${backupValidation.valid ? 'border-success/40 bg-success/5' : 'border-danger/40 bg-danger/5'}`}>
                      {backupValidation.valid ? (
                        <div className="space-y-2">
                          <p className="font-semibold text-success">Valid backup file verified.</p>
                          <p className="text-muted-foreground">
                            Patients: {backupValidation.counts.patients ?? 0} • Appointments: {backupValidation.counts.appointments ?? 0} • Invoices: {backupValidation.counts.invoices ?? 0}
                          </p>
                          <Button
                            size="sm"
                            onClick={async () => {
                              if (!backupValidation.payload) return;
                              await restoreValidatedBackup(backupValidation.payload);
                              toast.success('Backup restored transactionally.');
                              setBackupValidation(null);
                            }}
                          >
                            <Upload className="h-3.5 w-3.5" /> Confirm & Restore Backup
                          </Button>
                        </div>
                      ) : (
                        <div className="text-danger space-y-1">
                          <p className="font-semibold">Validation failed (existing data preserved):</p>
                          {backupValidation.errors.map((e) => <p key={e}>• {e}</p>)}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle>CSV Import (Fictional Patients) & Reset Demo</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="space-y-2">
                  <p className="text-muted-foreground">Import fictional administrative records using the template format (never import real patient data).</p>
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" size="sm" onClick={handleDownloadPatientTemplate}>
                      Download CSV Template
                    </Button>
                    <label className="inline-flex items-center gap-1.5 rounded-[8px] border border-border bg-card px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-surface">
                      <Upload className="h-3.5 w-3.5" /> Import CSV
                      <input type="file" accept=".csv,text/csv" onChange={handleImportPatientCsv} className="hidden" />
                    </label>
                  </div>
                  {csvImportStatus && <p className="text-info">{csvImportStatus}</p>}
                </div>

                <div className="border-t pt-3 space-y-2">
                  <p className="font-semibold text-danger">Reset Demonstration Data</p>
                  <p className="text-muted-foreground">
                    Removes all locally created changes and restores the original seeded hospital dataset. Type <strong>RESET</strong> to confirm.
                  </p>
                  <div className="flex gap-2">
                    <Input
                      value={resetInput}
                      onChange={(e) => setResetInput(e.target.value)}
                      placeholder="Type RESET"
                      className="w-36"
                    />
                    <Button
                      variant="danger"
                      size="sm"
                      disabled={resetInput !== 'RESET'}
                      onClick={async () => {
                        await resetDemoDatabase();
                        setResetInput('');
                        toast.success('Demo database reset to initial fictional dataset.');
                      }}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Reset Demo Data
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </div>
  );
};
