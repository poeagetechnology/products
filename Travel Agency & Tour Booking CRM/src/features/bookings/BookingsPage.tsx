import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, Printer } from 'lucide-react';
import { db } from '@/database/db';
import { calculateDepartureReadiness, calculateProfitability } from '@/domain/calculations/tourMath';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandLogo';
import { Button, Modal, PageHeader, StatusBadge, Tabs } from '@/components/ui/primitives';
import { formatDate, formatINR, formatPercent } from '@/utils/format';
import { exportTablePdf, exportToCsv, exportToExcel } from '@/utils/export';
import type { Booking } from '@/types/models';

export const BookingsPage: React.FC<{ title?: string }> = ({ title = 'All Bookings' }) => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [tab, setTab] = useState<'all' | 'confirmed' | 'pending' | 'completed' | 'cancelled'>('all');
  const [selected, setSelected] = useState<Booking | null>(null);
  const [wsTab, setWsTab] = useState<'overview' | 'travelers' | 'hotels' | 'transport' | 'payments' | 'profit' | 'readiness'>('overview');

  const bookings = useLiveQuery(() => db.bookings.toArray(), []) || [];
  const travelers = useLiveQuery(() => db.travelers.toArray(), []) || [];
  const hotelArrs = useLiveQuery(() => db.hotelArrangements.toArray(), []) || [];
  const transportArrs = useLiveQuery(() => db.transportArrangements.toArray(), []) || [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) || [];

  const scoped = useMemo(() => {
    const base = branchId === 'all' ? bookings : bookings.filter((b) => b.branchId === branchId);
    if (tab === 'confirmed') return base.filter((b) => ['Confirmed', 'Arrangements in Progress', 'Ready for Departure', 'Tour in Progress'].includes(b.status));
    if (tab === 'pending') return base.filter((b) => ['Draft', 'Pending Deposit', 'Tentative'].includes(b.status));
    if (tab === 'completed') return base.filter((b) => b.status === 'Completed');
    if (tab === 'cancelled') return base.filter((b) => b.status === 'Cancelled');
    return base;
  }, [bookings, branchId, tab]);

  const columns: ColumnDef<Booking>[] = [
    { accessorKey: 'referenceNumber', header: 'Booking Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'packageName', header: 'Package', cell: ({ getValue }) => <div className="max-w-[180px] truncate">{String(getValue())}</div> },
    { accessorKey: 'destinationName', header: 'Destination' },
    { accessorKey: 'departureDate', header: 'Departure', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'totalTravelers', header: 'Pax', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'totalBookingValue', header: 'Total Value', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => <span className="tabular-nums text-success">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'outstandingAmount', header: 'Outstanding', cell: ({ getValue }) => <span className="tabular-nums text-warning font-medium">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'supplierStatus', header: 'Suppliers', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const selTrvs = selected ? travelers.filter((t) => t.bookingId === selected.id) : [];
  const selHotels = selected ? hotelArrs.filter((h) => h.bookingId === selected.id) : [];
  const selTrans = selected ? transportArrs.filter((t) => t.bookingId === selected.id) : [];
  const selPmts = selected ? payments.filter((p) => p.bookingId === selected.id) : [];

  const readinessChecks = selected
    ? [
        { label: 'Traveler records added', ok: selTrvs.length >= selected.totalTravelers },
        { label: 'Deposit collected', ok: selected.amountPaid >= selected.depositRequired },
        { label: 'Hotel arrangement logged', ok: selHotels.length > 0 },
        { label: 'Transport record logged', ok: selTrans.length > 0 },
        { label: 'Tour coordinator assigned', ok: Boolean(selected.assignedCoordinatorId) },
      ]
    : [];
  const readinessPct = calculateDepartureReadiness(readinessChecks.map((c) => c.ok));

  const exportCols = [
    { key: 'referenceNumber', label: 'Booking Ref' },
    { key: 'customerName', label: 'Customer' },
    { key: 'packageName', label: 'Package' },
    { key: 'destinationName', label: 'Destination' },
    { key: 'departureDate', label: 'Departure' },
    { key: 'totalTravelers', label: 'Pax' },
    { key: 'totalBookingValue', label: 'Total Value' },
    { key: 'amountPaid', label: 'Paid' },
    { key: 'outstandingAmount', label: 'Outstanding' },
    { key: 'status', label: 'Status' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        subtitle="Manage confirmed reservations, traveler rosters, supplier arrangements, collections, and booking-wise profitability."
        actions={<Button onClick={() => navigate('/bookings/new')}><Plus className="h-4 w-4" /> New Booking</Button>}
      />

      <Tabs
        activeTab={tab}
        onChange={(t) => setTab(t as typeof tab)}
        tabs={[
          { id: 'all', label: 'All', count: bookings.length },
          { id: 'confirmed', label: 'Active / Confirmed', count: bookings.filter((b) => ['Confirmed', 'Arrangements in Progress', 'Ready for Departure', 'Tour in Progress'].includes(b.status)).length },
          { id: 'pending', label: 'Pending Deposit', count: bookings.filter((b) => ['Draft', 'Pending Deposit', 'Tentative'].includes(b.status)).length },
          { id: 'completed', label: 'Completed', count: bookings.filter((b) => b.status === 'Completed').length },
          { id: 'cancelled', label: 'Cancelled', count: bookings.filter((b) => b.status === 'Cancelled').length },
        ]}
      />

      <DataTable
        data={scoped}
        columns={columns}
        onRowClick={(b) => { setSelected(b); setWsTab('overview'); }}
        searchPlaceholder="Search booking ref, customer, destination..."
        onExportCsv={(rows) => exportToCsv('poeage-bookings', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportExcel={(rows) => exportToExcel('poeage-bookings', 'Bookings', rows as unknown as Record<string, unknown>[], exportCols)}
        onExportPdf={(rows) => exportTablePdf('poeage-bookings', 'Bookings Register', exportCols.map((c) => c.label), rows.map((r) => [r.referenceNumber, r.customerName, r.packageName, r.destinationName, r.departureDate, r.totalTravelers, r.totalBookingValue, r.amountPaid, r.outstandingAmount, r.status]))}
      />

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected ? `Booking Workspace — ${selected.referenceNumber}` : ''}
        subtitle={selected ? `${selected.customerName} · ${selected.packageName} (${selected.destinationName})` : ''}
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setSelected(null)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print Confirmation</Button>
          </>
        }
      >
        {selected && (
          <div className="space-y-4">
            <Tabs
              activeTab={wsTab}
              onChange={(t) => setWsTab(t as typeof wsTab)}
              tabs={[
                { id: 'overview', label: 'Overview' },
                { id: 'travelers', label: 'Travelers', count: selTrvs.length },
                { id: 'hotels', label: 'Hotels', count: selHotels.length },
                { id: 'transport', label: 'Transport', count: selTrans.length },
                { id: 'payments', label: 'Payments', count: selPmts.length },
                { id: 'profit', label: 'Profitability' },
                { id: 'readiness', label: `Readiness (${readinessPct}%)` },
              ]}
            />
            {wsTab === 'overview' && (
              <div className="print-document rounded-lg bg-white dark:bg-surface p-4 space-y-4">
                <PrintableDocumentHeader
                  title="Tour Booking Confirmation — Demo"
                  reference={selected.referenceNumber}
                  dateLabel={`Departure: ${formatDate(selected.departureDate)}`}
                />
                <div className="grid grid-cols-2 gap-3 text-xs sm:grid-cols-3">
                  <div><div className="text-muted-foreground">Customer</div><div className="font-semibold">{selected.customerName}</div></div>
                  <div><div className="text-muted-foreground">Destination</div><div className="font-semibold">{selected.destinationName}</div></div>
                  <div><div className="text-muted-foreground">Travel Dates</div><div className="font-semibold tabular-nums">{formatDate(selected.departureDate)} – {formatDate(selected.returnDate)}</div></div>
                  <div><div className="text-muted-foreground">Travelers</div><div className="font-semibold tabular-nums">{selected.adults}A + {selected.children}C</div></div>
                  <div><div className="text-muted-foreground">Total Value</div><div className="font-semibold tabular-nums">{formatINR(selected.totalBookingValue)}</div></div>
                  <div><div className="text-muted-foreground">Outstanding</div><div className="font-semibold text-warning tabular-nums">{formatINR(selected.outstandingAmount)}</div></div>
                </div>
                <div className="flex justify-end pt-2"><PoweredByPoeage /></div>
              </div>
            )}
            {wsTab === 'travelers' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selTrvs.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No travelers registered yet.</div> : selTrvs.map((t) => (
                  <div key={t.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{t.name} ({t.referenceNumber})</div><div className="text-muted-foreground">{t.category} · Age {t.age} · {t.roomGroupLabel} · {t.mealPreference}</div></div>
                    <StatusBadge status={t.documentStatus} />
                  </div>
                ))}
              </div>
            )}
            {wsTab === 'hotels' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selHotels.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No hotel arrangements logged.</div> : selHotels.map((h) => (
                  <div key={h.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{h.hotelName}</div><div className="text-muted-foreground">{h.roomsCount} room(s) · {h.nights} nights · {formatINR(h.totalSupplierCost)}</div></div>
                    <StatusBadge status={h.status} />
                  </div>
                ))}
              </div>
            )}
            {wsTab === 'transport' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selTrans.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No transport records logged.</div> : selTrans.map((tr) => (
                  <div key={tr.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{tr.mode} — {tr.operatorName} ({tr.transportCode})</div><div className="text-muted-foreground">{tr.fromLocation} → {tr.toLocation}</div></div>
                    <StatusBadge status={tr.status} />
                  </div>
                ))}
              </div>
            )}
            {wsTab === 'payments' && (
              <div className="divide-y divide-border rounded-lg border border-border">
                {selPmts.length === 0 ? <div className="p-4 text-sm text-muted-foreground">No payments recorded.</div> : selPmts.map((p) => (
                  <div key={p.id} className="flex items-center justify-between p-3 text-xs">
                    <div><div className="font-semibold">{p.referenceNumber} · {p.method}</div><div className="text-muted-foreground">{formatDate(p.paymentDate)} · {p.transactionRef}</div></div>
                    <span className="font-bold text-success tabular-nums">{formatINR(p.amount)}</span>
                  </div>
                ))}
              </div>
            )}
            {wsTab === 'profit' && (() => {
              const cost = selected.confirmedSupplierCost > 0 ? selected.confirmedSupplierCost : selected.estimatedSupplierCost;
              const p = calculateProfitability(selected.netSellingAmount, cost + selected.directExpenses);
              return (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
                  <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Net Selling</div><div className="font-heading text-base font-bold mt-1 tabular-nums">{formatINR(p.netSellingAmount)}</div></div>
                  <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Total Direct Cost</div><div className="font-heading text-base font-bold mt-1 tabular-nums">{formatINR(p.costAmount)}</div></div>
                  <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Gross Profit</div><div className="font-heading text-base font-bold mt-1 text-success tabular-nums">{formatINR(p.grossProfit)}</div></div>
                  <div className="rounded-lg border border-border p-3"><div className="text-muted-foreground">Gross Margin</div><div className="font-heading text-base font-bold mt-1 text-primary tabular-nums">{formatPercent(p.grossMarginPercent)}</div></div>
                </div>
              );
            })()}
            {wsTab === 'readiness' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Administrative Task Readiness</span>
                  <span className="text-primary tabular-nums">{readinessPct}%</span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-surface-secondary overflow-hidden">
                  <div className="h-full bg-primary transition-all" style={{ width: `${readinessPct}%` }} />
                </div>
                <div className="divide-y divide-border rounded-lg border border-border">
                  {readinessChecks.map((c) => (
                    <div key={c.label} className="flex items-center justify-between p-3 text-xs">
                      <span>{c.label}</span>
                      <StatusBadge status={c.ok ? 'Completed' : 'Pending'} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
};
