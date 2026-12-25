import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { AlertTriangle, Package, Truck, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, KpiCard, SectionCard } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { Equipment, ResourceReservation, EquipmentDispatch, MaintenanceRecord, TransportTrip } from '@/types/erp';

export function ResourcesPage({
  mode,
}: {
  mode: 'planner' | 'inventory' | 'reservations' | 'dispatch' | 'transportation' | 'maintenance';
}) {
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) ?? [];
  const reservations = useLiveQuery(() => db.resourceReservations.toArray(), []) ?? [];
  const dispatches = useLiveQuery(() => db.dispatches.toArray(), []) ?? [];
  const maintenance = useLiveQuery(() => db.maintenanceRecords.toArray(), []) ?? [];
  const trips = useLiveQuery(() => db.transportTrips.toArray(), []) ?? [];
  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const warehouses = useLiveQuery(() => db.warehouses.toArray(), []) ?? [];

  const eqCols = useMemo<ColumnDef<Equipment, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'name', header: 'Equipment Name', cell: ({ row }) => <div><div className="font-medium text-foreground">{row.original.name}</div><div className="text-[11px] text-muted-foreground">{row.original.brand} · {row.original.model}</div></div> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'trackingType', header: 'Tracking' },
      { accessorKey: 'totalQuantity', header: 'Total', cell: ({ row }) => <span className="tabular-nums">{row.original.totalQuantity}</span> },
      { accessorKey: 'serviceableQuantity', header: 'Serviceable', cell: ({ row }) => <span className="tabular-nums font-medium text-status-success">{row.original.serviceableQuantity}</span> },
      { accessorKey: 'maintenanceQuantity', header: 'Maint.', cell: ({ row }) => <span className="tabular-nums text-status-warning">{row.original.maintenanceQuantity}</span> },
      { accessorKey: 'warehouseId', header: 'Warehouse', cell: ({ row }) => warehouses.find((w) => w.id === row.original.warehouseId)?.code || '—' },
      { accessorKey: 'externalRentalRatePaise', header: 'Rental Rate', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.externalRentalRatePaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [warehouses],
  );

  const resCols = useMemo<ColumnDef<ResourceReservation, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Res #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[170px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'equipmentId', header: 'Equipment', cell: ({ row }) => equipment.find((e) => e.id === row.original.equipmentId)?.name || '—' },
      { accessorKey: 'requestedQty', header: 'Req.', cell: ({ row }) => <span className="tabular-nums">{row.original.requestedQty}</span> },
      { accessorKey: 'allocatedQty', header: 'Alloc.', cell: ({ row }) => <span className="tabular-nums font-semibold">{row.original.allocatedQty}</span> },
      { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => formatDate(row.original.startDate) },
      { accessorKey: 'endDate', header: 'End', cell: ({ row }) => formatDate(row.original.endDate) },
      {
        accessorKey: 'hasConflict',
        header: 'Conflict',
        cell: ({ row }) =>
          row.original.hasConflict ? (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-status-error">
              <AlertTriangle className="h-3.5 w-3.5" /> Shortage
            </span>
          ) : (
            <span className="text-xs text-status-success">Clear</span>
          ),
      },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [events, equipment],
  );

  const dspCols = useMemo<ColumnDef<EquipmentDispatch, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Dispatch #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => events.find((e) => e.id === row.original.eventId)?.name || '—' },
      { accessorKey: 'dispatchDate', header: 'Dispatched', cell: ({ row }) => formatDate(row.original.dispatchDate) },
      { accessorKey: 'expectedReturnDate', header: 'Exp. Return', cell: ({ row }) => formatDate(row.original.expectedReturnDate) },
      { accessorKey: 'driverName', header: 'Driver' },
      { id: 'items', header: 'Items', cell: ({ row }) => row.original.items.map((i) => `${i.equipmentName} (${i.dispatchedQty})`).join(', ') },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'act',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Returned' ? (
            <button
              type="button"
              onClick={async () => {
                await db.dispatches.update(row.original.id, { status: 'Returned' });
                toast.success(`${row.original.refNumber} marked returned`);
              }}
              className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100"
            >
              Receive Return
            </button>
          ) : null,
      },
    ],
    [events],
  );

  const mntCols = useMemo<ColumnDef<MaintenanceRecord, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'equipmentId', header: 'Equipment', cell: ({ row }) => equipment.find((e) => e.id === row.original.equipmentId)?.name || '—' },
      { accessorKey: 'maintenanceType', header: 'Type' },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} showIcon={false} /> },
      { accessorKey: 'scheduledStart', header: 'Scheduled', cell: ({ row }) => formatDate(row.original.scheduledStart) },
      { accessorKey: 'technicianName', header: 'Technician' },
      { accessorKey: 'estimatedCostPaise', header: 'Est. Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.estimatedCostPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [equipment],
  );

  const trpCols = useMemo<ColumnDef<TransportTrip, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'Trip #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => events.find((e) => e.id === row.original.eventId)?.name || '—' },
      { accessorKey: 'purpose', header: 'Purpose' },
      { accessorKey: 'vehicleId', header: 'Vehicle', cell: ({ row }) => vehicles.find((v) => v.id === row.original.vehicleId)?.name || '—' },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'deliveryLocation', header: 'Destination', cell: ({ row }) => <span className="max-w-[160px] truncate block">{row.original.deliveryLocation}</span> },
      { accessorKey: 'estimatedCostPaise', header: 'Est. Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.estimatedCostPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ],
    [events, vehicles],
  );

  const conflicts = reservations.filter((r) => r.hasConflict && r.status !== 'Cancelled');

  if (mode === 'planner') {
    return (
      <div className="space-y-5">
        <PageHeader
          title="Resource Planner"
          description="Master equipment scheduling matrix, utilization overview and conflict centre."
        />
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <KpiCard label="Total Equipment SKUs" value={equipment.length} icon={Package} tone="indigo" />
          <KpiCard label="Active Reservations" value={reservations.filter((r) => r.status !== 'Cancelled').length} icon={Truck} tone="violet" />
          <KpiCard label="Reservation Conflicts" value={conflicts.length} icon={AlertTriangle} tone={conflicts.length > 0 ? 'error' : 'success'} />
          <KpiCard label="Under Maintenance" value={maintenance.filter((m) => m.status !== 'Completed').length} icon={Wrench} tone="warning" />
        </div>
        {conflicts.length > 0 && (
          <SectionCard title="Conflict Centre — Action Required" subtitle="Pending reservation requests exceeding serviceable stock.">
            <div className="space-y-2">
              {conflicts.map((c) => (
                <div key={c.id} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/60 dark:border-red-900/50 dark:bg-red-950/20 p-3 text-xs">
                  <div>
                    <span className="font-mono font-semibold text-status-error">{c.refNumber}</span> ·{' '}
                    <strong>{equipment.find((e) => e.id === c.equipmentId)?.name}</strong> requested {c.requestedQty} units for{' '}
                    {events.find((e) => e.id === c.eventId)?.name}
                    <div className="text-muted-foreground mt-0.5">{c.conflictNote}</div>
                  </div>
                  <StatusBadge status="Conflict" />
                </div>
              ))}
            </div>
          </SectionCard>
        )}
        <DataTable data={reservations} columns={resCols} searchPlaceholder="Search reservations…" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title={
          mode === 'inventory' ? 'Equipment Inventory'
            : mode === 'reservations' ? 'Resource Reservations'
              : mode === 'dispatch' ? 'Equipment Dispatch & Return'
                : mode === 'transportation' ? 'Transportation & Logistics'
                  : 'Equipment Maintenance'
        }
        description="Operational tracking backed by live IndexedDB inventory and movement records."
      />
      {mode === 'inventory' && <DataTable data={equipment} columns={eqCols} searchPlaceholder="Search equipment, brand, ID…" exportTitle="Equipment Inventory" exportHeaders={['ID', 'Name', 'Category', 'Total', 'Serviceable', 'Rate', 'Status']} exportRow={(e) => [e.refNumber, e.name, e.category, e.totalQuantity, e.serviceableQuantity, e.externalRentalRatePaise / 100, e.status]} />}
      {mode === 'reservations' && <DataTable data={reservations} columns={resCols} searchPlaceholder="Search reservations…" />}
      {mode === 'dispatch' && <DataTable data={dispatches} columns={dspCols} searchPlaceholder="Search dispatch #, driver…" />}
      {mode === 'transportation' && <DataTable data={trips} columns={trpCols} searchPlaceholder="Search trip #, driver, destination…" />}
      {mode === 'maintenance' && <DataTable data={maintenance} columns={mntCols} searchPlaceholder="Search maintenance ID, technician…" />}
    </div>
  );
}
