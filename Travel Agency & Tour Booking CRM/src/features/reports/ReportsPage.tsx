import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, CardContent, CardHeader, CardTitle, PageHeader, Tabs } from '@/components/ui/primitives';
import { formatINR } from '@/utils/format';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/utils/export';

export const ReportsPage: React.FC = () => {
  const [tab, setTab] = useState<'sales' | 'bookings' | 'finance' | 'operations'>('sales');
  const data = useLiveQuery(async () => {
    const [leads, bookings, invoices, payments, supplierBills, departures, expenses] = await Promise.all([
      db.leads.toArray(),
      db.bookings.toArray(),
      db.invoices.toArray(),
      db.payments.toArray(),
      db.supplierBills.toArray(),
      db.departures.toArray(),
      db.expenses.toArray(),
    ]);
    return { leads, bookings, invoices, payments, supplierBills, departures, expenses };
  }, []);

  const summaries = useMemo(() => {
    if (!data) return null;
    const activeBks = data.bookings.filter((b) => b.status !== 'Cancelled');
    const stageMap = new Map<string, number>();
    data.leads.forEach((l) => stageMap.set(l.stage, (stageMap.get(l.stage) || 0) + 1));

    const destMap = new Map<string, { name: string; count: number; revenue: number }>();
    activeBks.forEach((b) => {
      const d = destMap.get(b.destinationName) || { name: b.destinationName, count: 0, revenue: 0 };
      d.count += 1;
      d.revenue += b.totalBookingValue;
      destMap.set(b.destinationName, d);
    });

    return {
      leadByStage: Array.from(stageMap.entries()).map(([name, value]) => ({ name, value })),
      destPerf: Array.from(destMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 10),
      totalBooked: activeBks.reduce((s, b) => s + b.totalBookingValue, 0),
      totalInvoiced: data.invoices.filter((i) => i.status !== 'Cancelled').reduce((s, i) => s + i.totalAmount, 0),
      totalCollected: data.payments.filter((p) => p.status !== 'Reversed').reduce((s, p) => s + p.amount, 0),
      totalExpenses: data.expenses.reduce((s, e) => s + e.amount, 0),
      totalPayable: data.supplierBills.reduce((s, b) => s + b.outstandingAmount, 0),
    };
  }, [data]);

  if (!data || !summaries) return null;

  const exportBookings = (type: 'csv' | 'excel' | 'pdf') => {
    const cols = [
      { key: 'referenceNumber', label: 'Booking Ref' },
      { key: 'customerName', label: 'Customer' },
      { key: 'destinationName', label: 'Destination' },
      { key: 'departureDate', label: 'Departure' },
      { key: 'totalBookingValue', label: 'Total (INR)' },
      { key: 'amountPaid', label: 'Paid (INR)' },
      { key: 'status', label: 'Status' },
    ];
    if (type === 'csv') exportToCsv('poeage-booking-report', data.bookings as unknown as Record<string, unknown>[], cols);
    if (type === 'excel') void exportToExcel('poeage-booking-report', 'Bookings', data.bookings as unknown as Record<string, unknown>[], cols);
    if (type === 'pdf') {
      void exportTablePdf(
        'poeage-booking-report',
        'Travel Business Booking Report',
        cols.map((c) => c.label),
        data.bookings.map((b) => [b.referenceNumber, b.customerName, b.destinationName, b.departureDate, b.totalBookingValue, b.amountPaid, b.status]),
      );
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Reports & Analytics"
        subtitle="Dynamically calculated from stored demonstration records with CSV, Excel, and PDF export."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => exportBookings('csv')}><Download className="h-3.5 w-3.5" /> CSV</Button>
            <Button variant="outline" size="sm" onClick={() => exportBookings('excel')}><Download className="h-3.5 w-3.5" /> Excel</Button>
            <Button size="sm" onClick={() => exportBookings('pdf')}><Download className="h-3.5 w-3.5" /> PDF Report</Button>
          </>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'sales', label: 'Lead & Sales Reports' },
          { id: 'bookings', label: 'Destination & Bookings' },
          { id: 'finance', label: 'Financial Summary' },
          { id: 'operations', label: 'Departure Operations' },
        ]}
      />

      {tab === 'sales' && (
        <Card>
          <CardHeader><CardTitle>Lead Stage Distribution</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaries.leadByStage}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                  <XAxis dataKey="name" tick={{ fontSize: 10, fill: 'var(--text-secondary)' }} interval={0} angle={-20} textAnchor="end" height={60} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip />
                  <Bar dataKey="value" name="Leads" fill="#185A9D" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'bookings' && (
        <Card>
          <CardHeader><CardTitle>Top Destinations by Booking Value</CardTitle></CardHeader>
          <CardContent>
            <div className="h-[320px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summaries.destPerf}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-chart-grid)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <YAxis tickFormatter={(v) => `₹${Math.round(v / 1000)}k`} tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                  <Tooltip formatter={(v: number) => formatINR(v)} />
                  <Bar dataKey="revenue" name="Booking Value" fill="#E68152" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      )}

      {tab === 'finance' && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { label: 'Confirmed Booking Value', val: summaries.totalBooked },
            { label: 'Total Invoiced Amount', val: summaries.totalInvoiced },
            { label: 'Total Collected Cash (Demo)', val: summaries.totalCollected },
            { label: 'Supplier Payables Open', val: summaries.totalPayable },
            { label: 'Recorded Operating Expenses', val: summaries.totalExpenses },
          ].map((item) => (
            <Card key={item.label}>
              <CardContent className="p-5">
                <div className="text-xs font-medium text-muted-foreground">{item.label}</div>
                <div className="mt-2 font-heading text-2xl font-bold text-foreground tabular-nums">
                  {formatINR(item.val)}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {tab === 'operations' && (
        <Card>
          <CardHeader><CardTitle>Departure Capacity Snapshot</CardTitle></CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-surface-secondary/60 uppercase text-muted-foreground border-b border-border">
                <tr><th className="px-4 py-2.5">Ref</th><th className="px-4 py-2.5">Package</th><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5 text-right">Confirmed</th><th className="px-4 py-2.5 text-right">Capacity</th><th className="px-4 py-2.5 text-right">Open</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {data.departures.map((d) => (
                  <tr key={d.id}><td className="px-4 py-2.5 font-semibold text-primary tabular-nums">{d.referenceNumber}</td><td className="px-4 py-2.5">{d.packageName}</td><td className="px-4 py-2.5 tabular-nums">{d.departureDate}</td><td className="px-4 py-2.5 text-right tabular-nums">{d.confirmedTravelers}</td><td className="px-4 py-2.5 text-right tabular-nums">{d.totalCapacity}</td><td className="px-4 py-2.5 text-right tabular-nums font-semibold">{d.availableCapacity}</td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}
    </div>
  );
};
