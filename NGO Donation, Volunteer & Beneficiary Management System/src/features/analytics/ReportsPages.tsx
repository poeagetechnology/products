import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { FileSpreadsheet, FileText } from 'lucide-react';
import { db } from '@/database/db';
import { exportTablePdf, exportToExcel } from '@/services/export.service';
import { formatINR } from '@/utils/currency';
import { Button, Card, PageHeader } from '@/components/common/ui';

export function ReportsCentrePage() {
  const handleRun = async (report: string, format: 'pdf' | 'xlsx') => {
    if (report === 'donations') {
      const rows = await db.donations.toArray();
      const data = rows.map((d) => [d.ref, d.donationDate, d.purpose, formatINR(d.amountPaise), d.paymentMethod, d.status]);
      const headers = ['Ref', 'Date', 'Purpose', 'Amount', 'Method', 'Status'];
      if (format === 'pdf') exportTablePdf('Donations Report', `${data.length} records`, headers, data, 'donations-report.pdf');
      else exportToExcel('donations-report', 'Donations', headers, data);
    } else if (report === 'beneficiaries') {
      const rows = await db.beneficiaries.toArray();
      const data = rows.map((b) => [b.anonymizedCode, b.category, b.district, b.requestedAssistance, b.status]);
      const headers = ['Anon Ref', 'Category', 'District', 'Assistance', 'Status'];
      if (format === 'pdf') exportTablePdf('Beneficiary Reach Report', `${data.length} records`, headers, data, 'beneficiaries-report.pdf');
      else exportToExcel('beneficiaries-report', 'Beneficiaries', headers, data);
    } else if (report === 'volunteers') {
      const rows = await db.volunteers.toArray();
      const data = rows.map((v) => [v.ref, v.fullName, v.category, v.district, v.status]);
      const headers = ['Ref', 'Name', 'Category', 'District', 'Status'];
      if (format === 'pdf') exportTablePdf('Volunteer Directory Report', `${data.length} records`, headers, data, 'volunteers-report.pdf');
      else exportToExcel('volunteers-report', 'Volunteers', headers, data);
    } else if (report === 'expenses') {
      const rows = await db.expenses.toArray();
      const data = rows.map((e) => [e.ref, e.date, e.category, formatINR(e.amountPaise), e.status]);
      const headers = ['Ref', 'Date', 'Category', 'Amount', 'Status'];
      if (format === 'pdf') exportTablePdf('Expenditure Summary Report', `${data.length} records`, headers, data, 'expenses-report.pdf');
      else exportToExcel('expenses-report', 'Expenses', headers, data);
    } else if (report === 'inventory') {
      const rows = await db.inventoryItems.toArray();
      const data = rows.map((i) => [i.itemCode, i.name, i.category, i.availableStock, i.minimumStock]);
      const headers = ['SKU', 'Item', 'Category', 'Available', 'Minimum'];
      if (format === 'pdf') exportTablePdf('Current Stock Report', `${data.length} items`, headers, data, 'stock-report.pdf');
      else exportToExcel('stock-report', 'Stock', headers, data);
    } else {
      const rows = await db.impactIndicators.toArray();
      const data = rows.map((i) => [i.ref, i.name, i.currentValue, i.targetValue, i.unit, i.status]);
      const headers = ['Ref', 'Indicator', 'Measured', 'Target', 'Unit', 'Status'];
      if (format === 'pdf') exportTablePdf('Annual Impact Report (Demo)', `${data.length} indicators`, headers, data, 'impact-report.pdf');
      else exportToExcel('impact-report', 'Impact', headers, data);
    }
  };

  const catalog = [
    { key: 'donations', title: 'Donation & Fundraising Report', desc: 'Confirmed, pending, cancelled, and refunded donations with payment methods.' },
    { key: 'beneficiaries', title: 'Anonymized Beneficiary Reach Report', desc: 'District-wise and category-wise beneficiary reach preserving privacy.' },
    { key: 'volunteers', title: 'Volunteer Roster & Skills Report', desc: 'Active volunteer pool segmented by Tamil Nadu district and skills.' },
    { key: 'expenses', title: 'Financial Expenditure Summary', desc: 'Category-wise posted and approved expenses for review.' },
    { key: 'inventory', title: 'Current Stock & Low-Stock Report', desc: 'Warehouse inventory quantities against minimum replenishment levels.' },
    { key: 'impact', title: 'Annual Impact Indicator Report', desc: 'Measured outputs and outcomes versus configured targets.' },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Reports Centre" subtitle="All exports compute live data from IndexedDB with DEMO footers" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {catalog.map((c) => (
          <Card key={c.key} className="flex flex-col justify-between p-4">
            <div>
              <h3 className="font-heading text-base font-bold text-[var(--text-primary)]">{c.title}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.desc}</p>
            </div>
            <div className="mt-4 flex gap-2">
              <Button variant="outline" size="sm" onClick={() => handleRun(c.key, 'pdf')}>
                <FileText className="h-3.5 w-3.5 text-rose-600" />
                Export PDF
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleRun(c.key, 'xlsx')}>
                <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                Export Excel
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsViewPage({ focus }: { focus: string }) {
  const donations = useLiveQuery(() => db.donations.filter((d) => !d.archived && d.status === 'Confirmed').toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.filter((d) => !d.archived).toArray(), [], []);
  const expenses = useLiveQuery(() => db.expenses.filter((e) => !e.archived).toArray(), [], []);

  const byCategory = (() => {
    const map = new Map<string, number>();
    if (focus === 'Financial') {
      for (const e of expenses) {
        map.set(e.category, (map.get(e.category) ?? 0) + Math.round(e.amountPaise / 100));
      }
    } else if (focus === 'Donors') {
      for (const d of donors) {
        map.set(d.category, (map.get(d.category) ?? 0) + 1);
      }
    } else {
      for (const d of donations) {
        map.set(d.paymentMethod, (map.get(d.paymentMethod) ?? 0) + Math.round(d.amountPaise / 100));
      }
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name: name.length > 14 ? name.slice(0, 13) + '…' : name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);
  })();

  return (
    <div className="space-y-4">
      <PageHeader title={`${focus} Analytics`} subtitle="Interactive visualization powered by live IndexedDB records" />
      <Card className="p-5">
        <div className="h-[340px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={byCategory}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <Tooltip contentStyle={{ backgroundColor: 'var(--surface)', borderColor: 'var(--border)', borderRadius: '8px', fontSize: '12px' }} />
              <Bar dataKey="value" fill="#166534" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}
