import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { seedDatabase } from '@/database/seed/seedData';
import { exportDatabaseBackup, restoreDatabaseBackup, validateBackupPayload } from '@/database/backup/backupService';
import { calculateBudgetSummary, calculatePayrollNetPay } from '@/domain/calculations/finance';
import { BRANDING } from '@/lib/branding';
import { useAppStore } from '@/stores/useAppStore';
import { downloadTextFile, formatCompactCurrency, formatDate } from '@/lib/utils';
import { BrandLogo, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';
import { toast } from 'sonner';
import { Check, Download, ExternalLink, RefreshCw, Upload, Trash2 } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';

export function EmployeesPage() {
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Employees Directory" subtitle="Salaried studio staff (separate from freelance crew & artist settlements)." />
      <SimpleDataTable
        rows={employees}
        exportTitle="Employees Register"
        exportFilename="poeage-employees"
        columns={[
          { key: 'ref', label: 'Emp ID', render: (e) => <span className="font-mono text-gold">{e.ref}</span>, exportValue: (e) => e.ref },
          { key: 'name', label: 'Name', render: (e) => <span className="font-semibold">{e.name}</span>, exportValue: (e) => e.name },
          { key: 'dept', label: 'Department', render: (e) => e.department, exportValue: (e) => e.department },
          { key: 'desig', label: 'Designation', render: (e) => e.designation, exportValue: (e) => e.designation },
          { key: 'net', label: 'Demo Net Pay', render: (e) => formatCompactCurrency(calculatePayrollNetPay(e.basicSalary, e.allowances, e.deductions).net), exportValue: (e) => calculatePayrollNetPay(e.basicSalary, e.allowances, e.deductions).net },
          { key: 'type', label: 'Type', render: (e) => <StatusBadge status={e.employmentType} />, exportValue: (e) => e.employmentType },
        ]}
      />
    </div>
  );
}

export function AttendancePage() {
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) || [];
  const leaves = useLiveQuery(() => db.leaveRequests.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Attendance & Leave Management" subtitle="Daily studio attendance records and employee leave requests." />
      <SimpleDataTable
        rows={attendance}
        columns={[
          { key: 'emp', label: 'Employee', render: (a) => employees.find((e) => e.id === a.employeeId)?.name || '—' },
          { key: 'date', label: 'Date', render: (a) => formatDate(a.date) },
          { key: 'hrs', label: 'Hours', render: (a) => `${a.hoursWorked}h` },
          { key: 'status', label: 'Status', render: (a) => <StatusBadge status={a.status} /> },
        ]}
      />
      <SimpleDataTable
        rows={leaves}
        columns={[
          { key: 'emp', label: 'Employee', render: (l) => employees.find((e) => e.id === l.employeeId)?.name || '—' },
          { key: 'type', label: 'Leave Type', render: (l) => l.type },
          { key: 'dates', label: 'Dates', render: (l) => `${formatDate(l.startDate)} – ${formatDate(l.endDate)}` },
          { key: 'status', label: 'Status', render: (l) => <StatusBadge status={l.status} /> },
        ]}
      />
    </div>
  );
}

export function PayrollPage() {
  const payroll = useLiveQuery(() => db.payroll.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Monthly Payroll" subtitle="Net Pay = Basic Salary + Approved Allowances − Demo Deductions." />
      <SimpleDataTable
        rows={payroll}
        exportTitle="Monthly Payroll"
        exportFilename="poeage-payroll"
        columns={[
          { key: 'emp', label: 'Employee', render: (p) => employees.find((e) => e.id === p.employeeId)?.name || '—', exportValue: (p) => employees.find((e) => e.id === p.employeeId)?.name || '' },
          { key: 'month', label: 'Month', render: (p) => p.month, exportValue: (p) => p.month },
          { key: 'basic', label: 'Basic', render: (p) => formatCompactCurrency(p.basicSalary), exportValue: (p) => p.basicSalary },
          { key: 'allow', label: 'Allowances', render: (p) => formatCompactCurrency(p.allowances), exportValue: (p) => p.allowances },
          { key: 'ded', label: 'Deductions', render: (p) => formatCompactCurrency(p.deductions), exportValue: (p) => p.deductions },
          { key: 'net', label: 'Net Pay', render: (p) => <span className="font-semibold text-gold">{formatCompactCurrency(p.netPay)}</span>, exportValue: (p) => p.netPay },
          { key: 'status', label: 'Status', render: (p) => <StatusBadge status={p.status} />, exportValue: (p) => p.status },
        ]}
      />
    </div>
  );
}

export function ReportsPage() {
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const budgetItems = useLiveQuery(() => db.budgetItems.toArray(), []) || [];
  const scenes = useLiveQuery(() => db.scenes.toArray(), []) || [];
  const sum = calculateBudgetSummary(budgetItems);

  const pieData = [
    { name: 'Feature Film', value: projects.filter((p) => p.type === 'Feature Film').length, color: '#D44B45' },
    { name: 'Web Series', value: projects.filter((p) => p.type === 'Web Series').length, color: '#C9A56A' },
    { name: 'Short Film', value: projects.filter((p) => p.type === 'Short Film').length, color: '#7CA7E8' },
    { name: 'Other', value: projects.filter((p) => !['Feature Film', 'Web Series', 'Short Film'].includes(p.type)).length, color: '#59C599' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Reports & Analytics" subtitle="Live metrics calculated directly from persisted IndexedDB demonstration records." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Production Mix by Format</CardTitle></CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" innerRadius={52} outerRadius={85} paddingAngle={3}>
                  {pieData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#191D23', border: '1px solid #323944', borderRadius: 8 }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Financial & Operational Snapshot</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">Total Productions</span><span className="font-bold">{projects.length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Scenes Tracked</span><span className="font-bold">{scenes.length}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Approved Budgets</span><span className="font-bold text-info">{formatCompactCurrency(sum.approved)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Actual Costs Recorded</span><span className="font-bold text-gold">{formatCompactCurrency(sum.actual)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Variance</span><span className="font-bold text-success">{formatCompactCurrency(sum.variance)}</span></div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const items = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications"
        subtitle="Local demonstration reminders across casting, scheduling, equipment, finance, and post-production."
        actions={
          <Button size="sm" variant="outline" onClick={async () => {
            await db.notifications.toCollection().modify({ read: true });
            toast.success('All notifications marked read.');
          }}>
            <Check className="h-3.5 w-3.5" /> Mark all read
          </Button>
        }
      />
      <div className="space-y-2">
        {items.map((n) => (
          <Card key={n.id} className={n.read ? 'opacity-70' : 'border-primary/40'}>
            <CardContent className="p-4 flex items-center justify-between gap-4">
              <div className="cursor-pointer flex-1" onClick={async () => {
                await db.notifications.update(n.id, { read: true });
                navigate(n.route);
              }}>
                <div className="text-[10px] font-semibold uppercase text-gold">{n.category}</div>
                <div className="text-sm font-semibold">{n.title}</div>
                <p className="text-xs text-muted-foreground">{n.message}</p>
              </div>
              <Button size="sm" variant="ghost" onClick={() => db.notifications.update(n.id, { dismissed: true })}>
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function ActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Activity History" subtitle="Demonstration audit log recorded in IndexedDB." />
      <SimpleDataTable
        rows={logs}
        searchFn={(r, q) => `${r.module} ${r.action} ${r.recordRef} ${r.description} ${r.userRole}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ts', label: 'Timestamp', render: (l) => formatDate(l.timestamp, 'dd/MM/yyyy HH:mm') },
          { key: 'mod', label: 'Module', render: (l) => <span className="text-gold font-medium">{l.module}</span> },
          { key: 'ref', label: 'Reference', render: (l) => <span className="font-mono">{l.recordRef}</span> },
          { key: 'desc', label: 'Description', render: (l) => l.description },
          { key: 'role', label: 'Role', render: (l) => l.userRole },
        ]}
      />
    </div>
  );
}

export function SettingsPage() {
  const { theme, setTheme } = useAppStore();
  const [resetConfirm, setResetConfirm] = useState('');

  const handleBackup = async () => {
    const payload = await exportDatabaseBackup();
    downloadTextFile(`poeage-film-erp-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json');
    toast.success('Downloaded JSON metadata backup.');
  };

  const handleRestore = async (e: React.ChangeEvent<HTMLInputElement>) => {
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
      const res = await restoreDatabaseBackup(parsed);
      toast.success(`Restored ${res.totalRecords} records across ${res.restoredTables} tables.`);
    } catch {
      toast.error('Failed to parse backup JSON.');
    }
    e.target.value = '';
  };

  const handleReset = async () => {
    if (resetConfirm.trim() !== 'RESET') {
      toast.error('Please type RESET in capital letters to confirm.');
      return;
    }
    await seedDatabase(true);
    setResetConfirm('');
    toast.success('Demonstration database recreated successfully.');
  };

  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="Settings & Data Management" subtitle="Appearance, regional defaults, JSON backup/restore, and database reset." />
      <Card>
        <CardHeader><CardTitle>Appearance</CardTitle></CardHeader>
        <CardContent className="flex gap-2">
          {(['dark', 'light', 'system'] as const).map((t) => (
            <Button key={t} size="sm" variant={theme === t ? 'default' : 'outline'} onClick={() => setTheme(t)} className="capitalize">
              {t} Theme
            </Button>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Backup & Restore (IndexedDB)</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">Browser data is stored locally and is not synced across devices. JSON backups contain metadata records only (excluding binary media blobs).</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={handleBackup}><Download className="h-3.5 w-3.5" /> Export JSON Backup</Button>
            <label className="cursor-pointer inline-flex items-center gap-2 rounded-lg border border-border px-3 h-8 text-xs font-medium hover:bg-accent">
              <Upload className="h-3.5 w-3.5" /> Restore JSON Backup
              <input type="file" accept="application/json" className="hidden" onChange={handleRestore} />
            </label>
          </div>
        </CardContent>
      </Card>

      <Card className="border-destructive/40">
        <CardHeader><CardTitle className="text-destructive">Reset Demonstration Data</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <p className="text-xs text-muted-foreground">Clears all local IndexedDB changes and regenerates fresh fictional records. Type <strong>RESET</strong> to confirm.</p>
          <div className="flex gap-2 items-end">
            <div className="w-48"><Label>Confirmation</Label><Input value={resetConfirm} onChange={(e) => setResetConfirm(e.target.value)} placeholder="Type RESET" /></div>
            <Button size="sm" variant="destructive" onClick={handleReset}><RefreshCw className="h-3.5 w-3.5" /> Reset Demo Data</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function HelpPage() {
  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader title="Help & User Guide" subtitle="Quick workflow reference for Poeage Film Production & Artist Management ERP." />
      <Card>
        <CardContent className="p-5 space-y-3 text-sm text-muted-foreground">
          <p><strong className="text-foreground">1. Global Search:</strong> Press <code>Ctrl+K</code> (or <code>Cmd+K</code>) anywhere to jump to projects, artists, scenes, crew, locations, equipment, or invoices.</p>
          <p><strong className="text-foreground">2. Role Switching:</strong> Use the header role switcher to simulate Producer, Director, Assistant Director, Casting Director, Accounts Manager, or read-only Demonstration Artist views.</p>
          <p><strong className="text-foreground">3. Stripboard & Casting Pipeline:</strong> Both support drag-and-drop plus accessible keyboard/button controls so workflows remain usable on every device.</p>
          <p><strong className="text-foreground">4. Branded PDFs & Exports:</strong> Tables export cleanly to CSV, Excel (.xlsx), and watermarked Poeage PDFs.</p>
        </CardContent>
      </Card>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-2xl">
      <PageHeader title="About Software" subtitle="Product identity, developer attribution, and demonstration disclosure." />
      <Card>
        <CardContent className="p-6 space-y-4">
          <div className="flex items-center gap-4">
            <BrandLogo size="lg" />
            <div>
              <h2 className="font-display text-xl font-bold">{BRANDING.productName}</h2>
              <p className="text-xs text-gold font-medium">{BRANDING.productTagline}</p>
            </div>
          </div>
          <div className="border-t border-border pt-4 space-y-2 text-xs text-muted-foreground">
            <p><strong className="text-foreground">Developed by:</strong> {BRANDING.companyName}</p>
            <p><strong className="text-foreground">Company Tagline:</strong> {BRANDING.companyTagline}</p>
            <p><strong className="text-foreground">Official Website:</strong>{' '}
              <a href={BRANDING.companyWebsite} target="_blank" rel="noopener noreferrer" className="text-gold hover:underline inline-flex items-center gap-1">
                {BRANDING.companyWebsite} <ExternalLink className="h-3 w-3" />
              </a>
            </p>
            <p><strong className="text-foreground">Version:</strong> {BRANDING.version}</p>
            <p className="pt-2">{BRANDING.demoNotice} All data is persisted locally inside your browser via IndexedDB (Dexie.js). No backend server, real financial transactions, or external casting submissions are performed.</p>
          </div>
          <div className="pt-2">
            <PoweredByPoeage />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
