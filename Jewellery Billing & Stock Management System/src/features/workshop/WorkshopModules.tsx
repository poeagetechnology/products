import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate, formatGrams } from '@/utils/format';
import type { RepairOrder, Goldsmith, JobWorkOrder, WorkshopMetalMovement } from '@/types';
import { PageHeader, Badge, statusToBadgeTone } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const RepairsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const repairs = useLiveQuery(() => db.repairOrders.toArray(), [], []);
  const scoped = useMemo(() => repairs.filter((r) => branchId === 'ALL' || r.branchId === branchId), [repairs, branchId]);
  const columns = useMemo<ColumnDef<RepairOrder>[]>(
    () => [
      { header: 'Repair #', accessorKey: 'repairNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Article', accessorKey: 'description' },
      { header: 'Service', accessorKey: 'serviceRequired' },
      { header: 'Gross Wt', accessorKey: 'receivedGrossWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Est. Charge', accessorKey: 'estimatedChargePaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Due Date', accessorKey: 'expectedDeliveryDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace(/_/g, ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Repairs & Alterations" subtitle="Customer-owned jewellery kept strictly separate from business-owned saleable inventory." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search repair # or customer…" />
    </div>
  );
};

export const GoldsmithsPage: React.FC = () => {
  const goldsmiths = useLiveQuery(() => db.goldsmiths.toArray(), [], []);
  const columns = useMemo<ColumnDef<Goldsmith>[]>(
    () => [
      { header: 'Code', accessorKey: 'goldsmithCode', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Name', accessorKey: 'name' },
      { header: 'Workshop', accessorKey: 'workshopName' },
      { header: 'Specialisation', accessorKey: 'specialisation' },
      { header: 'City', accessorKey: 'city' },
      { header: 'Agreement', accessorKey: 'makingAgreement' },
      { header: 'Payable Charges', accessorKey: 'payableChargesPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">INACTIVE</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Goldsmith Management" subtitle="Workshop artisans, specialisations, turnaround expectations, and making-charge agreements." />
      <DataTable data={goldsmiths} columns={columns} searchPlaceholder="Search goldsmith…" />
    </div>
  );
};

export const JobWorkPage: React.FC<{ wipOnly?: boolean }> = ({ wipOnly = false }) => {
  const jobs = useLiveQuery(() => db.jobWorkOrders.toArray(), [], []);
  const filtered = useMemo(
    () => (wipOnly ? jobs.filter((j) => j.status === 'ISSUED' || j.status === 'IN_PROGRESS') : jobs),
    [jobs, wipOnly]
  );
  const columns = useMemo<ColumnDef<JobWorkOrder>[]>(
    () => [
      { header: 'Job #', accessorKey: 'jobNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Order #', accessorKey: 'customOrderNumber', cell: ({ getValue }) => getValue<string>() ?? '—' },
      { header: 'Goldsmith', accessorKey: 'goldsmithName' },
      { header: 'Purity', accessorKey: 'purityLabel' },
      { header: 'Issued Fine', accessorKey: 'issuedFineWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Finished Wt', accessorKey: 'actualFinishedWeightMg', cell: ({ getValue }) => getValue<number | undefined>() !== undefined ? <span className="tabular-nums">{formatGrams(getValue<number>()!)}</span> : '—' },
      {
        header: 'Variance (Fine)',
        accessorKey: 'unexplainedVarianceMg',
        cell: ({ getValue }) => {
          const v = getValue<number | undefined>();
          if (v === undefined) return '—';
          return <span className={`tabular-nums font-medium ${Math.abs(v) <= 250 ? 'text-[var(--poeage-success)]' : 'text-[var(--poeage-danger)]'}`}>{formatGrams(v)}</span>;
        },
      },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader
        title={wipOnly ? 'Work-in-Progress (WIP)' : 'Job Work Orders'}
        subtitle="Fine-metal issue, finished receipt, scrap recovery, and variance reconciliation."
      />
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search job # or goldsmith…" />
    </div>
  );
};

export const WorkshopLedgerPage: React.FC = () => {
  const movements = useLiveQuery(() => db.workshopMovements.toArray(), [], []);
  const columns = useMemo<ColumnDef<WorkshopMetalMovement>[]>(
    () => [
      { header: 'Date', accessorKey: 'movementDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Job #', accessorKey: 'jobNumber', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Goldsmith', accessorKey: 'goldsmithName' },
      { header: 'Type', accessorKey: 'movementType', cell: ({ getValue }) => <Badge tone="gold">{getValue<string>().replace('_', ' ')}</Badge> },
      { header: 'Purity', accessorKey: 'purityLabel' },
      { header: 'Net Wt', accessorKey: 'netWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Fine Wt', accessorKey: 'fineWeightMg', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatGrams(getValue<number>())}</span> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Workshop Metal Ledger" subtitle="Fine-metal accounting preventing double counting of scrap and returned metal." />
      <DataTable data={movements} columns={columns} searchPlaceholder="Search job # or goldsmith…" />
    </div>
  );
};
