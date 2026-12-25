import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/dates';
import type { ExchangeEnquiry, FinancingRecord, SubsidyRecord } from '@/types/erp';

export function ExchangeEnquiriesPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.exchangeEnquiries.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const columns: ColumnDef<ExchangeEnquiry, any>[] = [
    { accessorKey: 'exchangeCode', header: 'Exchange #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'equipmentType', header: 'Equipment Type' },
    { accessorKey: 'reportedBrand', header: 'Reported Brand' },
    { accessorKey: 'year', header: 'Year', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'recordedHours', header: 'Hours', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'proposedAllowancePaise', header: 'Proposed', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'approvedAllowancePaise', header: 'Approved', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Exchange Enquiries" subtitle="Manual fictional used-equipment exchange tracking. Not a verified valuation." badge="Simulated Values" />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search exchange ID, customer…" exportFilename="poeage-agromach-exchanges" exportTitle="Equipment Exchanges" />
    </div>
  );
}

export function FinancingRecordsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.financingRecords.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const columns: ColumnDef<FinancingRecord, any>[] = [
    { accessorKey: 'financingCode', header: 'Ref #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'machineryReference', header: 'Order Ref', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'lenderName', header: 'Lender (Fictional)' },
    { accessorKey: 'requestedAmountPaise', header: 'Requested Amt', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'customerContributionPaise', header: 'Customer Share', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'nextFollowUp', header: 'Follow-up', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue() as string)}</span> },
    { accessorKey: 'status', header: 'Recorded Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Financing Documentation" subtitle="Manual administrative tracking for fictional equipment finance applications. No lender integration." badge="Demo Records Only" />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search ref, customer, lender…" exportFilename="poeage-agromach-financing" exportTitle="Financing Documentation" />
    </div>
  );
}

export function SubsidyRecordsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.subsidyRecords.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const columns: ColumnDef<SubsidyRecord, any>[] = [
    { accessorKey: 'subsidyCode', header: 'Ref #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'schemeName', header: 'Scheme (Fictional)' },
    { accessorKey: 'machineryReference', header: 'Order Ref', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'hypotheticalAmountPaise', header: 'Hypothetical Amt', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(getValue() as string)}</span> },
    { accessorKey: 'status', header: 'Recorded Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Subsidy Documentation" subtitle="Configurable fictional subsidy tracking. Expected subsidies do not reduce customer receivables automatically." badge="Fictional Schemes" />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search ref, customer, scheme…" exportFilename="poeage-agromach-subsidies" exportTitle="Subsidy Documentation" />
    </div>
  );
}
