import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, FileSpreadsheet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/database/db';
import { Badge, Button, Card, PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate, formatINR } from '@/utils/format';
import { exportTableExcel, exportTablePDF } from '@/utils/pdfExport';

export const RetentionLoyaltyPage: React.FC = () => {
  const ledger = useLiveQuery(() => db.loyaltyLedger.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  return (
    <div className="space-y-5">
      <PageHeader title="Loyalty Rewards Ledger" description="Points earned and redeemed on eligible POS invoices." />
      <DataTable
        data={ledger}
        columns={[
          { key: 'date', header: 'Date', render: (l) => formatDate(l.date) },
          { key: 'cust', header: 'Customer', render: (l) => custMap.get(l.customerId)?.name ?? 'Customer' },
          { key: 'type', header: 'Type', render: (l) => <Badge tone={l.points >= 0 ? 'success' : 'warning'}>{l.transactionType}</Badge> },
          { key: 'pts', header: 'Points', render: (l) => <span className={`font-bold tabular-nums ${l.points >= 0 ? 'text-success' : 'text-error'}`}>{l.points >= 0 ? '+' : ''}{l.points}</span> },
          { key: 'ref', header: 'Source Ref', render: (l) => <span className="font-mono text-xs">{l.sourceRef}</span> },
        ]}
      />
    </div>
  );
};

export const RetentionRenewalsPage: React.FC = () => {
  const members = useLiveQuery(() => db.customerMemberships.where('status').anyOf(['Expiring Soon', 'Expired']).toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const custMap = useMemo(() => new Map(customers.map((c) => [c.id, c])), [customers]);
  return (
    <div className="space-y-5">
      <PageHeader title="Membership Renewal Opportunities" description="Members nearing expiry or recently expired." />
      <DataTable
        data={members}
        columns={[
          { key: 'ref', header: 'Ref', render: (m) => <span className="font-mono text-xs font-semibold text-primary">{m.ref}</span> },
          { key: 'cust', header: 'Customer', render: (m) => custMap.get(m.customerId)?.name ?? 'Customer' },
          { key: 'plan', header: 'Plan', render: (m) => m.planName },
          { key: 'exp', header: 'Expiry', render: (m) => formatDate(m.expiryDate) },
          { key: 'status', header: 'Status', render: (m) => <Badge>{m.status}</Badge> },
        ]}
      />
    </div>
  );
};

export const RetentionCampaignsPage: React.FC = () => {
  const campaigns = [
    { id: 'c1', name: 'Festive Bridal Preview Invite', audience: 'Bridal Enquiries & VIPs', template: 'Namaste! Book a complimentary bridal consultation draft note (local demo only).' },
    { id: 'c2', name: 'Monthly Facial Revisit Nudge', audience: 'Inactive > 45 Days', template: 'We miss you at Poeage Beauty Studio! Explore our Monthly Glow Package.' },
    { id: 'c3', name: 'Membership Renewal Reminder', audience: 'Expiring within 20 Days', template: 'Your Poeage Beauty membership is renewing soon. Enjoy member savings!' },
  ];
  return (
    <div className="space-y-5">
      <PageHeader title="Retention Campaigns (Local Drafts)" description="Draft message templates for manual outreach — never sends real SMS/WhatsApp/Email." />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {campaigns.map((c) => (
          <Card key={c.id} className="p-4 space-y-2">
            <Badge tone="lavender">{c.audience}</Badge>
            <h3 className="text-base font-bold text-text">{c.name}</h3>
            <p className="text-xs text-text-secondary bg-surface/60 rounded-lg p-3">{c.template}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};

export const ReportsPage: React.FC<{ domain: 'appointments' | 'services' | 'staff' | 'products' | 'customers' | 'financial' }> = ({ domain }) => {
  const appointments = useLiveQuery(() => db.appointments.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const commissions = useLiveQuery(() => db.commissionEntries.toArray(), []) ?? [];

  const titleMap = {
    appointments: 'Appointment Reports & Analytics',
    services: 'Beauty Service Revenue & Popularity',
    staff: 'Staff Performance & Commissions',
    products: 'Product Inventory & Valuation',
    customers: 'Customer Retention & Revenue',
    financial: 'Financial Performance Reports',
  };

  const chartData = useMemo(() => {
    if (domain === 'staff') {
      return employees.slice(0, 8).map((e) => ({
        name: e.name.split(' ')[0],
        value: Math.round(commissions.filter((c) => c.employeeId === e.id).reduce((s, c) => s + c.commissionPaise, 0) / 100),
      }));
    }
    if (domain === 'products') {
      return products.slice(0, 8).map((p) => ({ name: p.sku, value: p.currentStock }));
    }
    const statusMap = new Map<string, number>();
    appointments.forEach((a) => statusMap.set(a.status, (statusMap.get(a.status) ?? 0) + 1));
    return Array.from(statusMap.entries()).map(([name, value]) => ({ name, value }));
  }, [domain, employees, commissions, products, appointments]);

  const exportPDF = () => {
    exportTablePDF(
      titleMap[domain],
      ['Metric', 'Value'],
      [
        ['Total Appointments', appointments.length],
        ['Total Invoices', invoices.length],
        ['Total Customers', customers.length],
        ['Total Products', products.length],
        ['Total Invoiced (Rs.)', (invoices.reduce((s, i) => s + i.grandTotalPaise, 0) / 100).toFixed(2)],
      ],
      `poeage-report-${domain}.pdf`,
    );
  };

  const exportExcel = () => {
    exportTableExcel(
      titleMap[domain],
      ['Metric', 'Value'],
      [
        ['Total Appointments', appointments.length],
        ['Total Invoices', invoices.length],
        ['Total Customers', customers.length],
        ['Total Products', products.length],
        ['Total Invoiced (Rs.)', (invoices.reduce((s, i) => s + i.grandTotalPaise, 0) / 100).toFixed(2)],
      ],
      `poeage-report-${domain}.xlsx`,
    );
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title={titleMap[domain]}
        description="Live operational analytics powered directly by persistent local records."
        actions={
          <>
            <Button variant="outline" onClick={exportExcel}><FileSpreadsheet className="h-4 w-4" /> Excel</Button>
            <Button onClick={exportPDF}><Download className="h-4 w-4" /> PDF Report</Button>
          </>
        }
      />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Card className="p-4"><p className="text-xs text-text-muted">Appointments</p><p className="text-2xl font-bold tabular-nums mt-1">{appointments.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-text-muted">Invoices</p><p className="text-2xl font-bold tabular-nums mt-1">{invoices.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-text-muted">Customers</p><p className="text-2xl font-bold tabular-nums mt-1">{customers.length}</p></Card>
        <Card className="p-4"><p className="text-xs text-text-muted">Gross Invoiced</p><p className="text-2xl font-bold tabular-nums mt-1 text-primary">{formatINR(invoices.reduce((s, i) => s + i.grandTotalPaise, 0))}</p></Card>
      </div>
      <Card className="p-5">
        <h2 className="text-sm font-bold mb-4">Visual Summary</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--theme-border)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--theme-text-muted)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--theme-text-muted)' }} />
              <Tooltip />
              <Bar dataKey="value" fill="#A44968" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
};
