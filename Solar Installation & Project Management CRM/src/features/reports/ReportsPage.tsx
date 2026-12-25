import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileDown, FileSpreadsheet } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { downloadCsv } from '@/utils/csv';
import { exportTableToExcel } from '@/utils/exportExcel';
import { exportBrandedPdf } from '@/utils/exportPdf';
import { formatCapacity, formatINR } from '@/utils/format';

export function ReportsPage() {
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];

  const branchSummary = branches.map((b) => {
    const bProj = projects.filter((p) => p.branchId === b.id);
    const bInv = invoices.filter((i) => i.branchId === b.id && i.status !== 'Voided');
    return {
      branch: b.name,
      city: b.city,
      projectsCount: bProj.length,
      plannedDc: Number(bProj.filter((p) => p.status !== 'Completed').reduce((s, p) => s + p.plannedDcKwp, 0).toFixed(1)),
      installedDc: Number(bProj.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.plannedDcKwp, 0).toFixed(1)),
      invoicedPaise: bInv.reduce((s, i) => s + i.totalPaise, 0),
      collectedPaise: bInv.reduce((s, i) => s + i.paidPaise, 0),
    };
  });

  const leadSourceSummary = Object.entries(
    leads.reduce<Record<string, number>>((acc, l) => {
      acc[l.source] = (acc[l.source] || 0) + 1;
      return acc;
    }, {})
  ).map(([source, count]) => ({ source, count }));

  const exportCsv = () => {
    downloadCsv(
      'poeage-solarflow-branch-report',
      ['Branch', 'Projects', 'Planned DC (kWp)', 'Installed DC (kWp)', 'Invoiced (INR)', 'Collected (INR)'],
      branchSummary.map((b) => [b.branch, b.projectsCount, b.plannedDc, b.installedDc, b.invoicedPaise / 100, b.collectedPaise / 100])
    );
  };

  const exportExcel = async () => {
    await exportTableToExcel(
      'poeage-solarflow-branch-report',
      ['Branch', 'Projects', 'Planned DC (kWp)', 'Installed DC (kWp)', 'Invoiced (INR)', 'Collected (INR)'],
      branchSummary.map((b) => [b.branch, b.projectsCount, b.plannedDc, b.installedDc, b.invoicedPaise / 100, b.collectedPaise / 100]),
      'Branch Report'
    );
  };

  const exportPdf = () => {
    exportBrandedPdf({
      title: 'Branch Operations & Capacity Report',
      subtitle: 'Generated from local IndexedDB records',
      columns: ['Branch', 'Projects', 'Planned DC', 'Installed DC', 'Invoiced', 'Collected'],
      rows: branchSummary.map((b) => [
        b.branch,
        b.projectsCount,
        formatCapacity(b.plannedDc, 'kWp', 1),
        formatCapacity(b.installedDc, 'kWp', 1),
        formatINR(b.invoicedPaise),
        formatINR(b.collectedPaise),
      ]),
      filename: 'poeage-solarflow-branch-report.pdf',
    });
  };

  return (
    <div className="space-y-5">
      <DemoBanner message="All analytics are dynamically aggregated from fictional local records." />
      <PageHeader
        title="Reports & Analytics"
        description="Exportable capacity, sales, project, and financial summaries derived from live IndexedDB data."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Reports & Analytics' }]}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={exportCsv}><Download className="h-3.5 w-3.5" /> CSV</Button>
            <Button variant="outline" size="sm" onClick={exportExcel}><FileSpreadsheet className="h-3.5 w-3.5" /> Excel</Button>
            <Button variant="default" size="sm" onClick={exportPdf}><FileDown className="h-3.5 w-3.5" /> PDF</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader><CardTitle>Capacity by Branch (kWp)</CardTitle><CardDescription>Planned vs Completed DC capacity</CardDescription></CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={branchSummary}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis dataKey="city" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} unit=" kWp" />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Bar dataKey="plannedDc" name="Planned DC" fill="#E9A82D" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="installedDc" name="Installed DC" fill="#1B5948" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Lead Source Performance</CardTitle><CardDescription>Count of solar enquiries by source channel</CardDescription></CardHeader>
          <CardContent>
            <div className="h-[260px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={leadSourceSummary} layout="vertical" margin={{ left: 30 }}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.25} />
                  <XAxis type="number" tick={{ fontSize: 11 }} />
                  <YAxis type="category" dataKey="source" tick={{ fontSize: 10 }} width={110} />
                  <Tooltip />
                  <Bar dataKey="count" name="Enquiries" fill="#709487" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader><CardTitle>Branch Financial &amp; Capacity Summary</CardTitle></CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2">Branch</th><th>Projects</th><th>Planned DC</th><th>Installed DC</th><th>Invoiced</th><th>Collected</th></tr></thead>
            <tbody className="divide-y">
              {branchSummary.map((b) => (
                <tr key={b.branch}>
                  <td className="py-2.5 font-medium">{b.branch}</td>
                  <td className="tabular-nums">{b.projectsCount}</td>
                  <td className="tabular-nums">{formatCapacity(b.plannedDc, 'kWp', 1)}</td>
                  <td className="tabular-nums font-medium text-[#15803D]">{formatCapacity(b.installedDc, 'kWp', 1)}</td>
                  <td className="tabular-nums">{formatINR(b.invoicedPaise)}</td>
                  <td className="tabular-nums">{formatINR(b.collectedPaise)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </div>
  );
}
