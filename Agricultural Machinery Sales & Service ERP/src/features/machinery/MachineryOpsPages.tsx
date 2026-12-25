import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/dates';
import type { CustomerEquipmentAsset, DeliveryRecord, EquipmentReservation, InspectionRecord } from '@/types/erp';

export function ReservationsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers, units] = await Promise.all([
      db.reservations.toArray(),
      db.customers.toArray(),
      db.machineryStockUnits.toArray(),
    ]);
    return { rows, customers, units };
  }, [], { rows: [], customers: [], units: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const unitMap = useMemo(() => new Map(data.units.map((u) => [u.id, u.unitCode])), [data.units]);

  const handleRelease = async (res: EquipmentReservation) => {
    await db.transaction('rw', db.reservations, db.machineryStockUnits, async () => {
      await db.reservations.update(res.id, { status: 'Released', updatedAt: new Date().toISOString() });
      await db.machineryStockUnits.update(res.machineryUnitId, { status: 'Available', reservationId: undefined, updatedAt: new Date().toISOString() });
    });
    toast.success(`Reservation ${res.reservationCode} released — unit is now Available`);
  };

  const columns: ColumnDef<EquipmentReservation, any>[] = [
    { accessorKey: 'reservationCode', header: 'Reservation #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'machineryUnitId', header: 'Machinery Unit', cell: ({ getValue }) => <span className="font-mono text-[12px]">{unitMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'reservationDate', header: 'Reserved On', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'expiryDate', header: 'Expires', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'bookingAmountPaise', header: 'Booking Ref', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      enableHiding: false,
      cell: ({ row }) =>
        row.original.status === 'Active' || row.original.status === 'Expiring Soon' ? (
          <button type="button" onClick={() => handleRelease(row.original)} className="rounded-[6px] border border-border px-2 py-1 text-[11px] font-medium hover:bg-surface-secondary">
            Release Unit
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Reservations" subtitle="Manage serialized machinery unit reservations. Reservations do not count as revenue or deliveries." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search reservation #, customer…" exportFilename="poeage-agromach-reservations" exportTitle="Equipment Reservations" />
    </div>
  );
}

export function InspectionsPage() {
  const data = useLiveQuery(async () => {
    const [rows, units, orders] = await Promise.all([
      db.inspectionRecords.toArray(),
      db.machineryStockUnits.toArray(),
      db.salesOrders.toArray(),
    ]);
    return { rows, units, orders };
  }, [], { rows: [], units: [], orders: [] });
  const unitMap = useMemo(() => new Map(data.units.map((u) => [u.id, u])), [data.units]);
  const orderMap = useMemo(() => new Map(data.orders.map((o) => [o.id, o.orderCode])), [data.orders]);

  const markComplete = async (pdi: InspectionRecord) => {
    await db.inspectionRecords.update(pdi.id, {
      status: 'Recorded Complete',
      checklist: pdi.checklist.map((c) => ({ ...c, checked: true })),
      updatedAt: new Date().toISOString(),
    });
    toast.success(`${pdi.pdiCode} marked Recorded Complete (administrative record only)`);
  };

  const columns: ColumnDef<InspectionRecord, any>[] = [
    { accessorKey: 'pdiCode', header: 'PDI Ref', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'salesOrderId', header: 'Sales Order', cell: ({ getValue }) => <span className="font-mono text-[12px]">{orderMap.get(String(getValue())) ?? '—'}</span> },
    { id: 'unit', header: 'Unit / Serial', accessorFn: (r) => `${unitMap.get(r.machineryUnitId)?.unitCode ?? '—'} · ${unitMap.get(r.machineryUnitId)?.serialNumber ?? ''}` },
    { accessorKey: 'inspectionDate', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { id: 'progress', header: 'Checklist', accessorFn: (r) => `${r.checklist.filter((c) => c.checked).length}/${r.checklist.length}`, cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      enableHiding: false,
      cell: ({ row }) =>
        row.original.status !== 'Recorded Complete' ? (
          <button type="button" onClick={() => markComplete(row.original)} className="inline-flex items-center gap-1 rounded-[6px] bg-[#15803D]/10 px-2 py-1 text-[11px] font-semibold text-[#15803D] hover:bg-[#15803D]/20">
            <CheckCircle2 className="h-3 w-3" /> Complete
          </button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Pre-Delivery Inspection" subtitle="Administrative PDI documentation records. Recorded completion is not an independent certification of machinery safety." badge="Administrative Record" />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search PDI ref, serial…" exportFilename="poeage-agromach-pdi" exportTitle="Pre-Delivery Inspection Records" />
    </div>
  );
}

export function DeliveriesPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers, units] = await Promise.all([
      db.deliveries.toArray(),
      db.customers.toArray(),
      db.machineryStockUnits.toArray(),
    ]);
    return { rows, customers, units };
  }, [], { rows: [], customers: [], units: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const unitMap = useMemo(() => new Map(data.units.map((u) => [u.id, u.serialNumber])), [data.units]);

  const columns: ColumnDef<DeliveryRecord, any>[] = [
    { accessorKey: 'deliveryCode', header: 'Delivery #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'machineryUnitId', header: 'Serial #', cell: ({ getValue }) => <span className="font-mono text-[12px]">{unitMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'deliveryDate', header: 'Delivery Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'transportRef', header: 'Transport Ref', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'warrantyMonths', header: 'Warranty', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} mo</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Delivery & Handover" subtitle="Completed machinery deliveries, handover documentation, and linked warranty registration." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search delivery #, customer, serial…" exportFilename="poeage-agromach-deliveries" exportTitle="Delivery & Handover" />
    </div>
  );
}

export function CustomerEquipmentPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.customerEquipment.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const columns: ColumnDef<CustomerEquipmentAsset, any>[] = [
    { accessorKey: 'assetCode', header: 'Asset ID', cell: ({ getValue, row }) => <Link to={`/customer-equipment/${row.original.id}`} className="font-mono text-[12px] font-semibold text-primary hover:underline">{String(getValue())}</Link> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'model', header: 'Model', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'recordedHours', header: 'Hours (Manual)', cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())} hrs</span> },
    { accessorKey: 'warrantyExpiry', header: 'Warranty Expiry', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Customer Equipment Registry" subtitle="Delivered serialized machinery lifecycle records with manually entered operating hours (no live telematics)." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search asset ID, serial, customer…" exportFilename="poeage-agromach-assets" exportTitle="Customer Equipment Registry" />
    </div>
  );
}
