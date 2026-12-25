import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { BreakdownRecord, CalibrationRecord, MaintenancePlan, MaintenanceWorkOrder, ToolAsset } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge, PriorityBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';

export function MaintenancePlansPage() {
  const plans = useLiveQuery(() => db.maintenancePlans.toArray(), []) ?? [];
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const mMap = new Map(machines.map((m) => [m.id, m.name]));

  const columns: ColumnDef<MaintenancePlan, unknown>[] = [
    { accessorKey: 'planCode', header: 'Plan #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'machine', header: 'Machine', accessorFn: (r) => mMap.get(r.machineId) ?? '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'lastServiceDate', header: 'Last Service', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'intervalDays', header: 'Interval (d)', cell: ({ getValue }) => <span className="font-tabular">{String(getValue())}</span> },
    { accessorKey: 'nextReviewDate', header: 'Next Review', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'assignedTechnician', header: 'Technician' },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Machine Maintenance & Preventive Plans" subtitle="Configurable demonstration maintenance schedules — not certified machinery safety recommendations." />
      <DataTable data={plans as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-maintenance-plans" exportTitle="Maintenance Plans" />
    </div>
  );
}

export function BreakdownsPage() {
  const rows = useLiveQuery(() => db.breakdowns.toArray(), []) ?? [];
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const mMap = new Map(machines.map((m) => [m.id, m.name]));

  const columns: ColumnDef<BreakdownRecord, unknown>[] = [
    { accessorKey: 'breakdownNumber', header: 'BRK #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'machine', header: 'Machine', accessorFn: (r) => mMap.get(r.machineId) ?? '—' },
    { accessorKey: 'concernSummary', header: 'Reported Concern' },
    { accessorKey: 'downtimeHours', header: 'Downtime (h)', cell: ({ getValue }) => <span className="font-tabular font-semibold">{String(getValue())}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <PriorityBadge priority={String(getValue())} /> },
    { accessorKey: 'assignedTechnician', header: 'Technician' },
    { accessorKey: 'estimatedRestoreDate', header: 'Est. Restore', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Breakdown Records" subtitle="Manually logged breakdown alerts automatically deduct hours from capacity planning." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-breakdowns" exportTitle="Breakdown Records" />
    </div>
  );
}

export function MaintenanceWorkOrdersPage() {
  const rows = useLiveQuery(() => db.maintenanceWorkOrders.toArray(), []) ?? [];
  const machines = useLiveQuery(() => db.machines.toArray(), []) ?? [];
  const mMap = new Map(machines.map((m) => [m.id, m.name]));

  const columns: ColumnDef<MaintenanceWorkOrder, unknown>[] = [
    { accessorKey: 'mwoNumber', header: 'MWO #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { id: 'machine', header: 'Machine', accessorFn: (r) => mMap.get(r.machineId) ?? '—' },
    { accessorKey: 'workScope', header: 'Work Scope' },
    { accessorKey: 'assignedTechnician', header: 'Technician' },
    { accessorKey: 'maintenanceCostPaise', header: 'Cost', cell: ({ getValue }) => <span className="font-tabular">{formatINR(getValue() as number)}</span> },
    { accessorKey: 'scheduledFinish', header: 'Target Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Maintenance Work Orders" subtitle="Linked maintenance tasks and recorded costs (not equipment safety certifications)." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-maintenance-wo" exportTitle="Maintenance Work Orders" />
    </div>
  );
}

export function ToolsPage() {
  const rows = useLiveQuery(() => db.tools.toArray(), []) ?? [];
  const columns: ColumnDef<ToolAsset, unknown>[] = [
    { accessorKey: 'toolCode', header: 'Tool ID', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Tool / Fixture' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'serialRef', header: 'Serial Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue())}</span> },
    { accessorKey: 'condition', header: 'Condition', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'reviewDueDate', header: 'Review Due', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Tool & Die Management" subtitle="Workshop tools, jigs, fixtures, dies, and inspection instruments inventory." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-tools" exportTitle="Tool & Die Registry" />
    </div>
  );
}

export function CalibrationPage() {
  const rows = useLiveQuery(() => db.calibrations.toArray(), []) ?? [];
  const columns: ColumnDef<CalibrationRecord, unknown>[] = [
    { accessorKey: 'calNumber', header: 'CAL #', cell: ({ getValue }) => <span className="font-mono font-medium">{String(getValue())}</span> },
    { accessorKey: 'instrumentName', header: 'Instrument' },
    { accessorKey: 'calibrationDate', header: 'Cal. Date', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'nextReviewDate', header: 'Next Review', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'externalProvider', header: 'Provider (Fictional)' },
    { accessorKey: 'recordedResult', header: 'Recorded Result' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Calibration Records" subtitle="Simulated calibration review tracking — does not generate real calibration certificates." />
      <DataTable data={rows as unknown as Record<string, unknown>[]} columns={columns as unknown as ColumnDef<Record<string, unknown>, unknown>[]} exportFilename="poeage-calibration" exportTitle="Calibration Records" />
    </div>
  );
}
