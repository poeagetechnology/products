import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { DataTable } from '@/components/data-table/DataTable';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import type { ActivityLog, AppNotification } from '@/types/models';
import { formatCurrency, formatDateTime, roundMoney } from '@/utils/format';

export const ReportsPage: React.FC = () => {
  const [params, setParams] = useSearchParams();
  const activeTab = params.get('tab') ?? 'sales';

  const sales = useLiveQuery(() => db.sales.toArray(), []) ?? [];
  const batches = useLiveQuery(() => db.productionBatches.toArray(), []) ?? [];
  const ingredients = useLiveQuery(() => db.ingredients.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];

  const tabs = [
    { key: 'sales', label: 'Sales Reports' },
    { key: 'production', label: 'Production Reports' },
    { key: 'inventory', label: 'Inventory Valuation' },
    { key: 'financial', label: 'Financial Summary' },
  ];

  const totalSales = sales.reduce((a, b) => a + b.totalAmount, 0);
  const totalIngVal = ingredients.reduce((a, b) => a + b.availableQty * b.unitCost, 0);
  const totalOutstanding = invoices.reduce((a, b) => a + b.outstandingBalance, 0);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports & Business Analytics"
        description="Dynamic, filterable operational reports with one-click CSV, Excel, and PDF exports."
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Total Recorded Sales" value={formatCurrency(totalSales)} tone="success" />
        <KpiCard label="Raw Material Valuation" value={formatCurrency(totalIngVal)} tone="caramel" />
        <KpiCard label="Customer Receivables" value={formatCurrency(totalOutstanding)} tone="warning" />
      </div>

      <div className="flex gap-1.5 border-b border-app overflow-x-auto pb-0.5">
        {tabs.map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setParams({ tab: t.key })}
            className={`px-4 py-2 text-xs font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === t.key
                ? 'border-[var(--color-primary)] text-primary-bakery'
                : 'border-transparent text-app-secondary hover:text-app'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {activeTab === 'sales' && (
        <DataTable
          data={sales}
          columns={[
            { accessorKey: 'saleNumber', header: 'Sale #' },
            { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDateTime(getValue()) },
            { accessorKey: 'customerName', header: 'Customer' },
            { accessorKey: 'saleType', header: 'Channel' },
            { accessorKey: 'totalAmount', header: 'Amount', cell: ({ getValue }) => formatCurrency(getValue()) },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          ]}
          exportTitle="Sales Report"
          exportColumns={[
            { header: 'Sale #', accessor: (r) => r.saleNumber },
            { header: 'Date', accessor: (r) => formatDateTime(r.date) },
            { header: 'Customer', accessor: (r) => r.customerName },
            { header: 'Channel', accessor: (r) => r.saleType },
            { header: 'Amount', accessor: (r) => r.totalAmount },
            { header: 'Status', accessor: (r) => r.status },
          ]}
        />
      )}

      {activeTab === 'production' && (
        <DataTable
          data={batches}
          columns={[
            { accessorKey: 'batchNumber', header: 'Batch #' },
            { accessorKey: 'productName', header: 'Product' },
            { accessorKey: 'plannedQty', header: 'Planned' },
            { accessorKey: 'acceptableOutput', header: 'Acceptable' },
            { accessorKey: 'yieldPercent', header: 'Yield %', cell: ({ getValue }) => `${getValue()}%` },
            { accessorKey: 'totalCost', header: 'Batch Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          ]}
          exportTitle="Production Report"
        />
      )}

      {activeTab === 'inventory' && (
        <DataTable
          data={ingredients}
          columns={[
            { accessorKey: 'code', header: 'Code' },
            { accessorKey: 'name', header: 'Ingredient' },
            { accessorKey: 'category', header: 'Category' },
            { accessorKey: 'availableQty', header: 'Qty', cell: ({ row }) => `${row.original.availableQty} ${row.original.baseUnit}` },
            { accessorKey: 'unitCost', header: 'Unit Cost', cell: ({ getValue }) => formatCurrency(getValue()) },
            { id: 'val', header: 'Valuation', accessorFn: (r) => roundMoney(r.availableQty * r.unitCost), cell: ({ getValue }) => formatCurrency(getValue()) },
          ]}
          exportTitle="Inventory Valuation Report"
        />
      )}

      {activeTab === 'financial' && (
        <DataTable
          data={invoices}
          columns={[
            { accessorKey: 'invoiceNumber', header: 'Invoice #' },
            { accessorKey: 'customerName', header: 'Customer' },
            { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => formatCurrency(getValue()) },
            { accessorKey: 'amountPaid', header: 'Paid', cell: ({ getValue }) => formatCurrency(getValue()) },
            { accessorKey: 'outstandingBalance', header: 'Outstanding', cell: ({ getValue }) => formatCurrency(getValue()) },
            { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
          ]}
          exportTitle="Financial Summary Report"
        />
      )}
    </div>
  );
};

export const NotificationsPage: React.FC = () => {
  const notifs = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  const dismissOne = async (id: string) => {
    await db.notifications.update(id, { dismissed: true });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        description="Local alerts for low stock, expiry reminders, upcoming custom cakes, pending approvals, and equipment checks."
        actions={
          <button type="button" onClick={markAllRead} className="inline-flex items-center gap-1.5 rounded-lg border border-app bg-surface px-3 py-2 text-xs font-semibold text-app hover:bg-surface-secondary cursor-pointer">
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />
      <div className="space-y-2.5">
        {notifs.map((n: AppNotification) => (
          <div key={n.id} className={`bakery-card p-4 flex items-start justify-between gap-3 ${!n.read ? 'border-l-4 border-l-[var(--color-primary)]' : ''}`}>
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <StatusBadge status={n.category} tone={n.severity === 'danger' ? 'danger' : n.severity === 'warning' ? 'warning' : 'info'} />
                <span className="font-heading text-sm font-bold text-app">{n.title}</span>
              </div>
              <p className="text-xs text-app-secondary">{n.message}</p>
            </div>
            <button type="button" onClick={() => dismissOne(n.id)} className="rounded p-1 text-app-muted hover:text-[#c24148] cursor-pointer" title="Dismiss">
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};

export const ActivityHistoryPage: React.FC = () => {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().toArray(), []) ?? [];
  const columns: ColumnDef<ActivityLog, any>[] = [
    { accessorKey: 'timestamp', header: 'Timestamp', cell: ({ getValue }) => formatDateTime(getValue()) },
    { accessorKey: 'module', header: 'Module' },
    { accessorKey: 'action', header: 'Action' },
    { accessorKey: 'recordRef', header: 'Record Ref' },
    { accessorKey: 'userName', header: 'Demo User' },
    { accessorKey: 'description', header: 'Description' },
  ];
  return (
    <div>
      <PageHeader title="Activity History" description="Local browser demonstration audit log (not tamper-proof or legally binding)." />
      <DataTable data={logs} columns={columns} exportTitle="Activity History" />
    </div>
  );
};
