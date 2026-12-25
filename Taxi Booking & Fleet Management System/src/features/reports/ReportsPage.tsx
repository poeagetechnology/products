import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { Download } from 'lucide-react';
import { db } from '@/database/db';
import { exportDocumentToPdf, exportRowsToCsv, exportRowsToExcel } from '@/database/backup/backupService';
import { formatINR } from '@/utils/format';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';

export function ReportsPage() {
  const [category, setCategory] = useState<'bookings' | 'revenue' | 'fleet' | 'drivers' | 'vendors'>('bookings');

  const data = useLiveQuery(async () => {
    const [bookings, invoices, payments, vehicles, drivers, vendors, fuel] = await Promise.all([
      db.bookings.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.vehicles.toArray(),
      db.drivers.toArray(),
      db.vendors.toArray(),
      db.fuelRecords.toArray(),
    ]);
    return { bookings, invoices, payments, vehicles, drivers, vendors, fuel };
  }, []);

  const reportData = useMemo(() => {
    if (!data) return { rows: [], chart: [] as Array<{ name: string; value: number }>, title: '' };
    if (category === 'bookings') {
      const byService = new Map<string, number>();
      data.bookings.forEach((b) => byService.set(b.serviceTypeName, (byService.get(b.serviceTypeName) ?? 0) + 1));
      const chart = Array.from(byService.entries()).map(([name, value]) => ({ name, value }));
      return {
        title: 'Booking Distribution by Service Type',
        chart,
        rows: chart.map((c) => ({ ServiceType: c.name, BookingCount: c.value })),
      };
    }
    if (category === 'revenue') {
      const billed = data.invoices.reduce((s, i) => s + i.totalPaise, 0);
      const collected = data.payments.reduce((s, p) => s + p.amountPaise, 0);
      const outstanding = data.invoices.reduce((s, i) => s + i.outstandingPaise, 0);
      const chart = [
        { name: 'Billed', value: Math.round(billed / 100) },
        { name: 'Collected', value: Math.round(collected / 100) },
        { name: 'Outstanding', value: Math.round(outstanding / 100) },
      ];
      return {
        title: 'Revenue vs Collections (INR)',
        chart,
        rows: [
          { Metric: 'Total Billed Invoices', AmountINR: billed / 100 },
          { Metric: 'Total Collected Payments', AmountINR: collected / 100 },
          { Metric: 'Outstanding Balance', AmountINR: outstanding / 100 },
        ],
      };
    }
    if (category === 'fleet') {
      const byStatus = new Map<string, number>();
      data.vehicles.forEach((v) => byStatus.set(v.status, (byStatus.get(v.status) ?? 0) + 1));
      const chart = Array.from(byStatus.entries()).map(([name, value]) => ({ name, value }));
      return { title: 'Fleet Status Breakdown', chart, rows: chart.map((c) => ({ Status: c.name, VehicleCount: c.value })) };
    }
    if (category === 'drivers') {
      const byStatus = new Map<string, number>();
      data.drivers.forEach((d) => byStatus.set(d.status, (byStatus.get(d.status) ?? 0) + 1));
      const chart = Array.from(byStatus.entries()).map(([name, value]) => ({ name, value }));
      return { title: 'Driver Status Breakdown', chart, rows: chart.map((c) => ({ Status: c.name, DriverCount: c.value })) };
    }
    const vCount = data.vendors.map((v) => ({
      name: v.companyName.split(' — ')[0].slice(0, 14),
      value: data.vehicles.filter((veh) => veh.vendorId === v.id).length,
    }));
    return { title: 'Vendor Attached Vehicles', chart: vCount.slice(0, 10), rows: data.vendors.map((v) => ({ Vendor: v.companyName, City: v.city, CommissionPct: v.commissionPercent, Status: v.status })) };
  }, [data, category]);

  const handlePdf = () => {
    if (reportData.rows.length === 0) return;
    const cols = Object.keys(reportData.rows[0]);
    exportDocumentToPdf({
      title: reportData.title,
      columns: cols,
      rows: reportData.rows.map((r) => cols.map((c) => String((r as any)[c] ?? ''))),
      filename: `poeage-report-${category}.pdf`,
    });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Business Intelligence"
        subtitle="Dynamic analytical reports derived directly from persisted IndexedDB records with CSV, Excel, and PDF export."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportRowsToCsv(reportData.rows, `poeage-report-${category}.csv`)}><Download className="h-3.5 w-3.5" /> CSV</Button>
            <Button variant="outline" size="sm" onClick={() => exportRowsToExcel(reportData.rows, 'Report', `poeage-report-${category}.xlsx`)}><Download className="h-3.5 w-3.5" /> Excel</Button>
            <Button size="sm" onClick={handlePdf}><Download className="h-3.5 w-3.5" /> PDF</Button>
          </>
        }
      />

      <div className="flex flex-wrap gap-2">
        {([
          ['bookings', 'Booking Reports'],
          ['revenue', 'Financial Reports'],
          ['fleet', 'Fleet Reports'],
          ['drivers', 'Driver Reports'],
          ['vendors', 'Vendor Reports'],
        ] as const).map(([key, label]) => (
          <Button key={key} variant={category === key ? 'primary' : 'outline'} size="sm" onClick={() => setCategory(key)}>
            {label}
          </Button>
        ))}
      </div>

      <Card className="p-5">
        <h2 className="font-heading text-[18px] font-bold mb-4">{reportData.title}</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={reportData.chart}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.2)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
              <YAxis tick={{ fontSize: 11, fill: '#64748B' }} />
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
              <Bar dataKey="value" fill="#D97706" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="p-4 overflow-x-auto">
        {reportData.rows.length > 0 && (
          <table className="w-full text-left border-collapse text-[13px]">
            <thead className="border-b border-border text-[11px] uppercase text-muted-foreground">
              <tr>
                {Object.keys(reportData.rows[0]).map((k) => <th key={k} className="py-2 pr-4">{k}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {reportData.rows.map((r, i) => (
                <tr key={i} className="hover:bg-muted/40">
                  {Object.entries(r).map(([k, v]) => (
                    <td key={k} className="py-2 pr-4 tabular-nums">
                      {k === 'AmountINR' ? formatINR(Number(v) * 100) : String(v)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  );
}
