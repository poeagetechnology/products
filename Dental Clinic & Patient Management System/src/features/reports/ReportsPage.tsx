import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { formatINR } from '@/utils/money';
import { exportToCSV, exportToExcel } from '@/utils/csv';
import { generateDocumentPDF } from '@/utils/pdf';
import { Button, Card, CardContent, CardHeader, CardTitle, PageHeader, StatCard } from '@/components/ui/primitives';
import { toast } from 'sonner';

type ReportCategory = 'finance' | 'appointments' | 'patients' | 'inventory' | 'lab' | 'hr';

export const ReportsPage: React.FC = () => {
  const [cat, setCat] = useState<ReportCategory>('finance');

  const data = useLiveQuery(async () => {
    const [patients, appointments, invoices, payments, expenses, inventory, labCases, employees] = await Promise.all([
      db.patients.toArray(),
      db.appointments.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.expenses.toArray(),
      db.inventoryItems.toArray(),
      db.labCases.toArray(),
      db.employees.toArray(),
    ]);
    return { patients, appointments, invoices, payments, expenses, inventory, labCases, employees };
  }, []);

  const metrics = useMemo(() => {
    if (!data) return null;
    const activeInv = data.invoices.filter((i) => i.status !== 'Cancelled' && i.status !== 'Draft');
    const billed = activeInv.reduce((s, i) => s + i.totalPaise, 0);
    const collected = data.payments.filter((p) => p.status !== 'Cancelled').reduce((s, p) => s + p.amountPaise, 0);
    const expPaid = data.expenses.filter((e) => e.status === 'Paid').reduce((s, e) => s + e.amountPaise, 0);
    const outstanding = activeInv.reduce((s, i) => s + i.outstandingPaise, 0);

    const byPaymentMethod = new Map<string, number>();
    data.payments.forEach((p) => byPaymentMethod.set(p.method, (byPaymentMethod.get(p.method) || 0) + Math.round(p.amountPaise / 100)));
    const methodChart = Array.from(byPaymentMethod.entries()).map(([name, value]) => ({ name, value }));

    const byApptStatus = new Map<string, number>();
    data.appointments.forEach((a) => byApptStatus.set(a.status, (byApptStatus.get(a.status) || 0) + 1));
    const apptChart = Array.from(byApptStatus.entries()).map(([name, value]) => ({ name, value }));

    const byInvCat = new Map<string, number>();
    data.inventory.forEach((i) => byInvCat.set(i.category, (byInvCat.get(i.category) || 0) + i.availableQuantity));
    const invChart = Array.from(byInvCat.entries()).map(([name, value]) => ({ name, value }));

    return { billed, collected, expPaid, outstanding, methodChart, apptChart, invChart };
  }, [data]);

  const handleExport = async (type: 'csv' | 'excel' | 'pdf') => {
    if (!metrics) return;
    const rows =
      cat === 'finance'
        ? metrics.methodChart
        : cat === 'appointments'
        ? metrics.apptChart
        : metrics.invChart;
    const cols = [
      { key: 'name', label: 'Category' },
      { key: 'value', label: cat === 'finance' ? 'Amount (INR)' : 'Count' },
    ];
    const title = `Poeage Dental Report — ${cat.toUpperCase()}`;
    if (type === 'csv') exportToCSV(`poeage-report-${cat}`, cols, rows);
    else if (type === 'excel') await exportToExcel(`poeage-report-${cat}`, cat, cols, rows, { title });
    else await generateDocumentPDF({ title, columns: cols.map((c) => ({ header: c.label, dataKey: c.key })), rows }, `poeage-report-${cat}`);
    toast.success(`Exported ${cat} report as ${type.toUpperCase()}.`);
  };

  if (!data || !metrics) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics Centre"
        description="Filter-aware reports calculated dynamically from persisted local demonstration records."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => handleExport('csv')}><Download className="h-3.5 w-3.5" /> CSV</Button>
            <Button variant="outline" size="sm" onClick={() => handleExport('excel')}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
            <Button size="sm" onClick={() => handleExport('pdf')}><FileText className="h-3.5 w-3.5" /> PDF Report</Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-1.5 rounded-card border border-border bg-surface p-1.5">
        {(['finance', 'appointments', 'patients', 'inventory', 'lab', 'hr'] as ReportCategory[]).map((c) => (
          <button key={c} onClick={() => setCat(c)} className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize ${cat === c ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-secondary'}`}>{c}</button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Billed Revenue" value={formatINR(metrics.billed, { compact: true })} tone="secondary" />
        <StatCard label="Collected Payments" value={formatINR(metrics.collected, { compact: true })} tone="success" />
        <StatCard label="Outstanding Balance" value={formatINR(metrics.outstanding, { compact: true })} tone="warning" />
        <StatCard label="Recorded Expenses" value={formatINR(metrics.expPaid, { compact: true })} tone="danger" />
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="capitalize">{cat} Summary Chart</CardTitle>
        </CardHeader>
        <CardContent className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={cat === 'finance' ? metrics.methodChart : cat === 'appointments' ? metrics.apptChart : metrics.invChart}
              margin={{ top: 10, right: 20, left: 0, bottom: 20 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-muted)' }} axisLine={false} tickLine={false} />
              <Tooltip contentStyle={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)', borderRadius: 10, fontSize: 12 }} />
              <Bar dataKey="value" fill="#197C83" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>
    </div>
  );
};
