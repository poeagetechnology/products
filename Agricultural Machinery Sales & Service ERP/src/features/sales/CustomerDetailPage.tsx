import React, { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, MapPin, Phone, Mail } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/dates';
import { calculateInvoiceOutstandingPaise } from '@/domain/calculations';

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'overview' | 'farms' | 'machines' | 'orders' | 'service' | 'invoices'>('overview');

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const customer = await db.customers.get(id);
    if (!customer) return null;
    const [farms, assets, leads, quotes, orders, jobs, invoices, payments, amcs] = await Promise.all([
      db.farmProfiles.where('customerId').equals(id).toArray(),
      db.customerEquipment.where('customerId').equals(id).toArray(),
      db.leads.where('customerId').equals(id).toArray(),
      db.quotations.where('customerId').equals(id).toArray(),
      db.salesOrders.where('customerId').equals(id).toArray(),
      db.workshopJobCards.where('customerId').equals(id).toArray(),
      db.invoices.where('customerId').equals(id).toArray(),
      db.customerPayments.where('customerId').equals(id).toArray(),
      db.amcContracts.where('customerId').equals(id).toArray(),
    ]);
    return { customer, farms, assets, leads, quotes, orders, jobs, invoices, payments, amcs };
  }, [id]);

  if (!data) {
    return (
      <div className="space-y-4">
        <Link to="/customers" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <ArrowLeft className="h-4 w-4" /> Back to Customers
        </Link>
        <div className="rounded-[8px] border border-border bg-surface p-8 text-center text-text-secondary">
          Customer record not found or loading…
        </div>
      </div>
    );
  }

  const { customer, farms, assets, orders, jobs, invoices, payments, amcs } = data;
  const totalInvoiced = invoices.reduce((s, i) => s + i.totalPaise, 0);
  const totalPaid = payments.filter((p) => !p.reversed).reduce((s, p) => s + p.amountPaise, 0);
  const outstanding = invoices.reduce((s, i) => s + calculateInvoiceOutstandingPaise(i), 0);

  return (
    <div className="space-y-4">
      <Link to="/customers" className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Customers
      </Link>

      <PageHeader
        title={customer.name}
        subtitle={`${customer.customerCode} · ${customer.category}`}
        badge={customer.status}
      />

      {/* Financial Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-[8px] border border-border bg-surface p-3.5">
          <div className="text-[11px] text-text-muted uppercase font-semibold">Total Invoiced</div>
          <div className="font-heading text-xl font-bold tabular-nums mt-1">{formatINR(totalInvoiced)}</div>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-3.5">
          <div className="text-[11px] text-text-muted uppercase font-semibold">Recorded Payments</div>
          <div className="font-heading text-xl font-bold tabular-nums text-[#15803D] mt-1">{formatINR(totalPaid)}</div>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-3.5">
          <div className="text-[11px] text-text-muted uppercase font-semibold">Outstanding Balance</div>
          <div className="font-heading text-xl font-bold tabular-nums text-[#DC2626] mt-1">{formatINR(outstanding)}</div>
        </div>
        <div className="rounded-[8px] border border-border bg-surface p-3.5">
          <div className="text-[11px] text-text-muted uppercase font-semibold">Owned Machines / Farms</div>
          <div className="font-heading text-xl font-bold tabular-nums mt-1">{assets.length} / {farms.length}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-border overflow-x-auto">
        {[
          { key: 'overview', label: 'Overview' },
          { key: 'farms', label: `Farm Profiles (${farms.length})` },
          { key: 'machines', label: `Owned Machinery (${assets.length})` },
          { key: 'orders', label: `Sales Orders (${orders.length})` },
          { key: 'service', label: `Service History (${jobs.length})` },
          { key: 'invoices', label: `Invoices (${invoices.length})` },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setTab(t.key as typeof tab)}
            className={`px-3.5 py-2 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap ${
              tab === t.key ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="rounded-[8px] border border-border bg-surface p-4 shadow-subtle">
        {tab === 'overview' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
            <div className="space-y-2">
              <h3 className="font-heading font-bold text-base">Contact Information</h3>
              <div className="flex items-center gap-2 text-text-secondary"><Phone className="h-4 w-4" /> {customer.phone}</div>
              <div className="flex items-center gap-2 text-text-secondary"><Mail className="h-4 w-4" /> {customer.email}</div>
              <div className="flex items-center gap-2 text-text-secondary"><MapPin className="h-4 w-4" /> {customer.billingAddress}, {customer.state} - {customer.postalCode}</div>
            </div>
            <div className="space-y-2">
              <h3 className="font-heading font-bold text-base">Commercial Details</h3>
              <div><span className="text-text-muted">Payment Terms:</span> {customer.paymentTerms}</div>
              <div><span className="text-text-muted">Active AMC Contracts:</span> {amcs.filter((a) => a.status === 'Active' || a.status === 'Expiring Soon').length}</div>
              <div><span className="text-text-muted">Notes:</span> {customer.notes ?? '—'}</div>
            </div>
          </div>
        )}

        {tab === 'farms' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {farms.map((f) => (
              <div key={f.id} className="rounded-[6px] border border-border p-3 bg-background/50 text-[13px]">
                <div className="font-semibold text-foreground">{f.farmRef} — {f.farmName}</div>
                <div className="text-text-secondary mt-1">{f.village}, {f.district} · {f.landArea} {f.areaUnit}</div>
                <div className="text-[12px] text-text-muted mt-1">Crops: {f.crops.join(', ')} · Irrigation: {f.irrigationType}</div>
              </div>
            ))}
            {farms.length === 0 && <p className="text-text-muted text-sm">No farm profiles recorded.</p>}
          </div>
        )}

        {tab === 'machines' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase text-text-muted">
                <tr>
                  <th className="py-2 pr-3">Asset ID</th>
                  <th className="py-2 pr-3">Category / Model</th>
                  <th className="py-2 pr-3">Serial</th>
                  <th className="py-2 pr-3">Hours</th>
                  <th className="py-2 pr-3">Warranty Expiry</th>
                  <th className="py-2">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assets.map((a) => (
                  <tr key={a.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-primary">
                      <Link to={`/customer-equipment/${a.id}`} className="hover:underline">{a.assetCode}</Link>
                    </td>
                    <td className="py-2 pr-3">{a.category} — {a.model}</td>
                    <td className="py-2 pr-3 font-mono text-[12px]">{a.serialNumber}</td>
                    <td className="py-2 pr-3 tabular-nums">{a.recordedHours} hrs</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(a.warrantyExpiry)}</td>
                    <td className="py-2"><StatusBadge status={a.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'orders' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase text-text-muted">
                <tr><th className="py-2 pr-3">Order</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Total</th><th className="py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-primary">{o.orderCode}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(o.orderDate)}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatINR(o.totalPaise)}</td>
                    <td className="py-2"><StatusBadge status={o.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'service' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase text-text-muted">
                <tr><th className="py-2 pr-3">Job Card</th><th className="py-2 pr-3">Received</th><th className="py-2 pr-3">Complaint</th><th className="py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {jobs.map((j) => (
                  <tr key={j.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-primary">
                      <Link to={`/workshop-jobs/${j.id}`} className="hover:underline">{j.jobCode}</Link>
                    </td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(j.receivedDate)}</td>
                    <td className="py-2 pr-3">{j.reportedComplaint}</td>
                    <td className="py-2"><StatusBadge status={j.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'invoices' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className="border-b border-border text-[11px] uppercase text-text-muted">
                <tr><th className="py-2 pr-3">Invoice</th><th className="py-2 pr-3">Type</th><th className="py-2 pr-3">Date</th><th className="py-2 pr-3">Total</th><th className="py-2 pr-3">Outstanding</th><th className="py-2">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {invoices.map((i) => (
                  <tr key={i.id}>
                    <td className="py-2 pr-3 font-mono font-semibold text-primary">{i.invoiceCode}</td>
                    <td className="py-2 pr-3">{i.type}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatDate(i.invoiceDate)}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatINR(i.totalPaise)}</td>
                    <td className="py-2 pr-3 tabular-nums">{formatINR(calculateInvoiceOutstandingPaise(i))}</td>
                    <td className="py-2"><StatusBadge status={i.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
