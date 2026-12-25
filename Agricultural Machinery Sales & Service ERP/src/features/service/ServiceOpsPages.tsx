import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { createId } from '@/database/numbering';
import { validateOperatingHourReading, calculateAMCEntitlement } from '@/domain/calculations';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Modal } from '@/components/common/Modal';
import { formatINR } from '@/utils/currency';
import { formatDate, todayISO } from '@/utils/dates';
import type {
  AMCContract,
  FieldServiceWorkOrder,
  MaintenanceSchedule,
  OperatingHourRecord,
  RMARequest,
  ServicePackage,
  ServiceRequest,
  WarrantyClaim,
} from '@/types/erp';

export function ServiceRequestsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers, assets] = await Promise.all([db.serviceRequests.toArray(), db.customers.toArray(), db.customerEquipment.toArray()]);
    return { rows, customers, assets };
  }, [], { rows: [], customers: [], assets: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const assetMap = useMemo(() => new Map(data.assets.map((a) => [a.id, a.assetCode])), [data.assets]);
  const columns: ColumnDef<ServiceRequest, any>[] = [
    { accessorKey: 'ticketCode', header: 'Ticket #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'assetId', header: 'Asset', cell: ({ getValue }) => <span className="font-mono text-[12px]">{assetMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'category', header: 'Reported Category' },
    { accessorKey: 'mode', header: 'Mode' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Service Requests" subtitle="Customer-reported complaints and service intake tickets (not automatic diagnoses)." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search ticket, customer, category…" exportFilename="poeage-agromach-service-requests" exportTitle="Service Requests" />
    </div>
  );
}

export function FieldServicePage() {
  const data = useLiveQuery(async () => {
    const [rows, customers, emps] = await Promise.all([db.fieldServiceOrders.toArray(), db.customers.toArray(), db.employees.toArray()]);
    return { rows, customers, emps };
  }, [], { rows: [], customers: [], emps: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const empMap = useMemo(() => new Map(data.emps.map((e) => [e.id, e.name])), [data.emps]);
  const columns: ColumnDef<FieldServiceWorkOrder, any>[] = [
    { accessorKey: 'fwoCode', header: 'Work Order', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'locality', header: 'Locality' },
    { accessorKey: 'technicianId', header: 'Technician', cell: ({ getValue }) => empMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'scheduledDate', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { id: 'window', header: 'Window', accessorFn: (r) => `${r.windowStart}–${r.windowEnd}` },
    { accessorKey: 'travelExpensePaise', header: 'Travel Exp.', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Field Service" subtitle="Approved on-site service appointments by locality (no live GPS or route tracking)." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search work order, locality, technician…" exportFilename="poeage-agromach-field-service" exportTitle="Field Service Work Orders" />
    </div>
  );
}

export function ServiceCalendarPage({ title = 'Service Calendar' }: { title?: string }) {
  const data = useLiveQuery(async () => {
    const [demos, fieldOrders, maint] = await Promise.all([
      db.demonstrations.toArray(),
      db.fieldServiceOrders.toArray(),
      db.maintenanceSchedules.toArray(),
    ]);
    return { demos, fieldOrders, maint };
  }, [], { demos: [], fieldOrders: [], maint: [] });

  const events = useMemo(() => {
    return [
      ...data.demos.map((d) => ({ id: d.id, date: d.demoDate, type: 'Equipment Demo', code: d.demoCode, detail: d.location, status: d.status })),
      ...data.fieldOrders.map((f) => ({ id: f.id, date: f.scheduledDate, type: 'Field Service', code: f.fwoCode, detail: f.locality, status: f.status })),
      ...data.maint.map((m) => ({ id: m.id, date: m.nextReviewDate, type: 'Maintenance Review', code: m.planCode, detail: m.planName, status: m.status })),
    ].sort((a, b) => a.date.localeCompare(b.date));
  }, [data]);

  const columns: ColumnDef<typeof events[number], any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'type', header: 'Appointment Type' },
    { accessorKey: 'code', header: 'Reference', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'detail', header: 'Location / Plan' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={title} subtitle="Unified schedule across equipment demonstrations, field service appointments, and preventive maintenance reviews." />
      <DataTable data={events} columns={columns} searchPlaceholder="Search date, type, reference…" exportFilename="poeage-agromach-calendar" exportTitle={title} />
    </div>
  );
}

export function OperatingHoursPage() {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ assetId: '', hours: 0, isCorrection: false, source: 'Recorded Workshop Reading' as OperatingHourRecord['sourceLabel'], notes: '' });

  const data = useLiveQuery(async () => {
    const [records, assets] = await Promise.all([db.operatingHours.toArray(), db.customerEquipment.toArray()]);
    return { records: records.sort((a, b) => b.readingDate.localeCompare(a.readingDate)), assets };
  }, [], { records: [], assets: [] });

  const assetMap = useMemo(() => new Map(data.assets.map((a) => [a.id, a])), [data.assets]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const asset = assetMap.get(form.assetId || data.assets[0]?.id || '');
    if (!asset) return;
    const validation = validateOperatingHourReading(asset.recordedHours, Number(form.hours), form.isCorrection);
    if (!validation.valid) {
      toast.error(validation.reason);
      return;
    }
    const now = new Date().toISOString();
    await db.transaction('rw', db.operatingHours, db.customerEquipment, async () => {
      await db.operatingHours.add({
        id: createId(),
        assetId: asset.id,
        recordedHours: Number(form.hours),
        previousHours: asset.recordedHours,
        readingDate: todayISO(),
        sourceLabel: form.source,
        recordedBy: 'Demo Service Desk',
        isCorrection: form.isCorrection,
        correctionApproved: form.isCorrection,
        notes: form.notes || undefined,
        createdAt: now,
        updatedAt: now,
      });
      await db.customerEquipment.update(asset.id, { recordedHours: Number(form.hours), updatedAt: now });
    });
    toast.success(`Updated ${asset.assetCode} reading to ${form.hours} hrs`);
    setOpen(false);
  };

  const columns: ColumnDef<OperatingHourRecord, any>[] = [
    { accessorKey: 'assetId', header: 'Asset', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{assetMap.get(String(getValue()))?.assetCode ?? '—'}</span> },
    { accessorKey: 'readingDate', header: 'Reading Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'previousHours', header: 'Previous', cell: ({ getValue }) => <span className="tabular-nums text-text-secondary">{String(getValue())} hrs</span> },
    { accessorKey: 'recordedHours', header: 'Recorded Hours', cell: ({ getValue }) => <span className="tabular-nums font-bold">{String(getValue())} hrs</span> },
    { accessorKey: 'sourceLabel', header: 'Source Label' },
    { accessorKey: 'isCorrection', header: 'Type', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Review Required' : 'Recorded Complete'} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operating-Hour Records"
        subtitle="Manually entered equipment hour-meter history (no live machinery telematics)."
        badge="Manual Entry Only"
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 rounded-[6px] bg-primary px-3 py-1.5 text-[13px] font-semibold text-primary-foreground">
            <Plus className="h-4 w-4" /> Log Reading
          </button>
        }
      />
      <DataTable data={data.records} columns={columns} searchPlaceholder="Search asset, source…" exportFilename="poeage-agromach-hours" exportTitle="Operating Hour Records" />
      <Modal open={open} onOpenChange={setOpen} title="Log Operating-Hour Reading" size="sm">
        <form onSubmit={handleAdd} className="space-y-3 text-[13px]">
          <div>
            <label className="block font-medium mb-1">Equipment Asset</label>
            <select value={form.assetId || data.assets[0]?.id || ''} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              {data.assets.map((a) => <option key={a.id} value={a.id}>{a.assetCode} — {a.recordedHours} hrs</option>)}
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">New Recorded Hours</label>
            <input type="number" min={0} required value={form.hours} onChange={(e) => setForm({ ...form, hours: Number(e.target.value) })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5 tabular-nums" />
          </div>
          <div>
            <label className="block font-medium mb-1">Source Label</label>
            <select value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value as OperatingHourRecord['sourceLabel'] })} className="w-full rounded-[6px] border border-border bg-background px-3 py-1.5">
              <option>Recorded Workshop Reading</option>
              <option>Fictional Customer Report</option>
              <option>Manually Entered Demonstration Data</option>
            </select>
          </div>
          <label className="inline-flex items-center gap-2 cursor-pointer">
            <input type="checkbox" checked={form.isCorrection} onChange={(e) => setForm({ ...form, isCorrection: e.target.checked })} className="accent-primary" />
            <span>Mark as explicit hour-meter correction</span>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="rounded-[6px] border border-border px-3 py-1.5">Cancel</button>
            <button type="submit" className="rounded-[6px] bg-primary px-4 py-1.5 font-semibold text-primary-foreground">Save Reading</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function MaintenancePage() {
  const data = useLiveQuery(async () => {
    const [rows, assets] = await Promise.all([db.maintenanceSchedules.toArray(), db.customerEquipment.toArray()]);
    return { rows, assets };
  }, [], { rows: [], assets: [] });
  const assetMap = useMemo(() => new Map(data.assets.map((a) => [a.id, a.assetCode])), [data.assets]);
  const columns: ColumnDef<MaintenanceSchedule, any>[] = [
    { accessorKey: 'planCode', header: 'Plan Ref', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'assetId', header: 'Asset', cell: ({ getValue }) => <span className="font-mono text-[12px]">{assetMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'planName', header: 'Plan Name' },
    { accessorKey: 'nextReviewDate', header: 'Next Review Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'nextReviewHours', header: 'Hour Threshold', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} hrs</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Preventive Maintenance" subtitle="Administrative maintenance reminders based on configured dates and manually entered operating hours." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search plan, asset…" exportFilename="poeage-agromach-maintenance" exportTitle="Preventive Maintenance" />
    </div>
  );
}

export function ServicePackagesPage() {
  const rows = useLiveQuery(() => db.servicePackages.toArray(), [], []);
  const columns: ColumnDef<ServicePackage, any>[] = [
    { accessorKey: 'packageCode', header: 'Code', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Package Name' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'includedLabour', header: 'Included Labour' },
    { accessorKey: 'coveredParts', header: 'Covered Parts' },
    { accessorKey: 'pricePaise', header: 'Sample Price', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Inactive'} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Service Packages" subtitle="Configurable demonstration workshop and field service packages." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search package name…" exportFilename="poeage-agromach-service-packages" exportTitle="Service Packages" />
    </div>
  );
}

export function AMCContractsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.amcContracts.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const columns: ColumnDef<AMCContract, any>[] = [
    { accessorKey: 'amcCode', header: 'AMC #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'planName', header: 'Plan' },
    { id: 'visits', header: 'Visits Left', accessorFn: (r) => `${calculateAMCEntitlement(r).remainingVisits}/${r.includedVisits}`, cell: ({ getValue }) => <span className="tabular-nums font-medium">{String(getValue())}</span> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'contractAmountPaise', header: 'Annual Price', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="AMC Contracts" subtitle="Annual Maintenance Contracts with visit allowance and expiry tracking." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search AMC #, customer, plan…" exportFilename="poeage-agromach-amc" exportTitle="AMC Contracts" />
    </div>
  );
}

export function WarrantyClaimsPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers, assets] = await Promise.all([db.warrantyClaims.toArray(), db.customers.toArray(), db.customerEquipment.toArray()]);
    return { rows, customers, assets };
  }, [], { rows: [], customers: [], assets: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const assetMap = useMemo(() => new Map(data.assets.map((a) => [a.id, a.assetCode])), [data.assets]);
  const columns: ColumnDef<WarrantyClaim, any>[] = [
    { accessorKey: 'claimCode', header: 'Claim #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'assetId', header: 'Asset', cell: ({ getValue }) => <span className="font-mono text-[12px]">{assetMap.get(String(getValue())) ?? '—'}</span> },
    { accessorKey: 'warrantyCategory', header: 'Category' },
    { accessorKey: 'claimDate', header: 'Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Warranty Claims" subtitle="Indicative demo warranty tracking. Local checks do not constitute manufacturer approval." badge="Indicative Only" />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search claim #, customer…" exportFilename="poeage-agromach-warranty" exportTitle="Warranty Claims" />
    </div>
  );
}

export function RMAPage() {
  const data = useLiveQuery(async () => {
    const [rows, customers] = await Promise.all([db.rmaRequests.toArray(), db.customers.toArray()]);
    return { rows, customers };
  }, [], { rows: [], customers: [] });
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const columns: ColumnDef<RMARequest, any>[] = [
    { accessorKey: 'rmaCode', header: 'RMA #', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => custMap.get(String(getValue())) ?? '—' },
    { accessorKey: 'originalItem', header: 'Original Item' },
    { accessorKey: 'originalSerial', header: 'Original Serial', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? '—')}</span> },
    { accessorKey: 'replacementSerial', header: 'Replacement Serial', cell: ({ getValue }) => <span className="font-mono text-[11px]">{String(getValue() ?? 'Pending')}</span> },
    { accessorKey: 'returnDate', header: 'Return Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Replacement & RMA" subtitle="Track component returns and replacements while preserving original serial history." />
      <DataTable data={data.rows} columns={columns} searchPlaceholder="Search RMA #, item, serial…" exportFilename="poeage-agromach-rma" exportTitle="Replacement & RMA" />
    </div>
  );
}
