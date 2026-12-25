import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { getRemainingVisits } from '@/domain/maintenance/calculations';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCapacity, formatDate, formatEnergy, formatINR } from '@/utils/format';

export function InstalledSystemsPage() {
  const systems = useLiveQuery(() => db.installedSolarSystems.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = systems.map((s) => ({ ...s, customerName: cMap.get(s.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'System ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'systemCategory', header: 'Category' },
    { accessorKey: 'installedDcKwp', header: 'DC Capacity', cell: ({ row }) => <span className="tabular-nums font-medium">{formatCapacity(row.original.installedDcKwp)}</span> },
    { accessorKey: 'installedAcKw', header: 'AC Inverter', cell: ({ row }) => <span className="tabular-nums">{formatCapacity(row.original.installedAcKw, 'kW')}</span> },
    { accessorKey: 'moduleCount', header: 'Modules', cell: ({ row }) => <span className="tabular-nums">{row.original.moduleCount}</span> },
    { accessorKey: 'handoverDate', header: 'Handover', cell: ({ row }) => formatDate(row.original.handoverDate) },
    { accessorKey: 'amcStatus', header: 'AMC', cell: ({ row }) => <StatusBadge status={row.original.amcStatus} /> },
    { accessorKey: 'recordedCondition', header: 'Condition', cell: ({ row }) => <StatusBadge status={row.original.recordedCondition} /> },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="No live inverter monitoring is connected. System condition records are manually maintained." />
      <PageHeader title="Installed Solar Systems" description="Registry of completed solar installations linked to equipment assets, AMC contracts, and warranties." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Installed Solar Systems' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search system ID, customer..." />
    </div>
  );
}

export function EquipmentAssetsPage() {
  const assets = useLiveQuery(() => db.equipmentAssets.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = assets.map((a) => ({ ...a, customerName: cMap.get(a.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Asset ID', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'assetType', header: 'Type' },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.serialNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'ratedLabel', header: 'Rated' },
    { accessorKey: 'warrantyExpiry', header: 'Warranty Expiry', cell: ({ row }) => formatDate(row.original.warrantyExpiry) },
    { accessorKey: 'state', header: 'State', cell: ({ row }) => <StatusBadge status={row.original.state} /> },
  ];
  return (
    <div>
      <PageHeader title="Equipment Assets" description="Installed asset records with serial numbers and warranty dates." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Equipment Assets' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search asset ID, serial, customer..." />
    </div>
  );
}

export function EnergyRecordsPage() {
  const records = useLiveQuery(() => db.energyPerformanceRecords.toArray(), []) ?? [];
  const systems = useLiveQuery(() => db.installedSolarSystems.toArray(), []) ?? [];
  const sMap = new Map(systems.map((s) => [s.id, s.refNumber]));
  const rows = records.map((r) => ({ ...r, systemRef: sMap.get(r.installedSystemId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Record #', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.refNumber}</span> },
    { accessorKey: 'systemRef', header: 'System', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.systemRef}</span> },
    { accessorKey: 'month', header: 'Month' },
    { accessorKey: 'recordedKwh', header: 'Recorded Gen', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatEnergy(row.original.recordedKwh)}</span> },
    { accessorKey: 'sourceLabel', header: 'Data Source Label', cell: ({ row }) => <StatusBadge status={row.original.sourceLabel} tone="review" /> },
    { accessorKey: 'enteredBy', header: 'Entered By' },
  ];
  return (
    <div className="space-y-4">
      <DemoBanner message="Manually Entered Demonstration Data Only — No live inverter telemetry or real meter retrieval." />
      <PageHeader title="Energy Performance Records" description="Optional manually entered monthly generation records clearly distinguished from illustrative estimates." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Energy Performance Records' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search system, month, source..." />
    </div>
  );
}

export function ServiceRequestsPage() {
  const reqs = useLiveQuery(() => db.serviceRequests.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = reqs.map((r) => ({ ...r, customerName: cMap.get(r.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Ticket #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'category', header: 'Reported Category' },
    { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
    { accessorKey: 'receivedDate', header: 'Received', cell: ({ row }) => formatDate(row.original.receivedDate) },
    { accessorKey: 'amcCovered', header: 'AMC', cell: ({ row }) => row.original.amcCovered ? 'Covered' : '—' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Service Requests" description="Customer-reported solar concerns, warranty checks, and maintenance enquiries." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Service Requests' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search ticket #, customer, category..." />
    </div>
  );
}

export function WorkOrdersPage() {
  const wos = useLiveQuery(() => db.workOrders.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = wos.map((w) => ({ ...w, customerName: cMap.get(w.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'WO #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'type', header: 'Type' },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ row }) => formatDate(row.original.scheduledDate) },
    { accessorKey: 'plannedHours', header: 'Hours', cell: ({ row }) => `${row.original.plannedHours}h` },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Work Orders" description="Field service and maintenance execution records." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Work Orders' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search WO #, customer..." />
    </div>
  );
}

export function MaintenanceCalendarPage() {
  const occs = useLiveQuery(() => db.maintenanceOccurrences.orderBy('scheduledDate').toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = occs.map((o) => ({ ...o, customerName: cMap.get(o.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'frequency', header: 'Frequency' },
    { accessorKey: 'scheduledDate', header: 'Scheduled Date', cell: ({ row }) => formatDate(row.original.scheduledDate) },
    { accessorKey: 'notes', header: 'Notes' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Maintenance Calendar" description="Preventive maintenance occurrences linked to AMC contracts." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Maintenance Calendar' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search customer, frequency..." />
    </div>
  );
}

export function AMCContractsPage() {
  const amcs = useLiveQuery(() => db.amcContracts.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = amcs.map((a) => ({ ...a, customerName: cMap.get(a.customerId) || '—', remaining: getRemainingVisits(a.includedVisits, a.completedVisits) }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'AMC #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ row }) => <span className="font-medium">{row.original.customerName}</span> },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'contractValuePaise', header: 'Value (Demo)', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.contractValuePaise)}</span> },
    { id: 'visits', header: 'Visits (Done/Left)', cell: ({ row }) => <span className="tabular-nums">{row.original.completedVisits} / {row.original.remaining} left</span> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => formatDate(row.original.expiryDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="AMC Contracts" description="Annual Maintenance Contracts with visit tracking, coverage terms, and renewal alerts." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'AMC Contracts' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search AMC #, customer, plan..." />
    </div>
  );
}

export function WarrantiesPage() {
  const wars = useLiveQuery(() => db.warrantyRecords.toArray(), []) ?? [];
  const cols: ColumnDef<(typeof wars)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Warranty #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.serialNumber}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => formatDate(row.original.startDate) },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => formatDate(row.original.expiryDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Warranty Management" description="Date-based recorded equipment warranty terms (distinct from manufacturer claim approvals)." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Warranty Management' }]} />
      <DataTable data={wars} columns={cols} searchPlaceholder="Search warranty #, serial, product..." />
    </div>
  );
}

export function RMAPage() {
  const rmas = useLiveQuery(() => db.rmaRequests.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cMap = new Map(customers.map((c) => [c.id, c.name]));
  const rows = rmas.map((r) => ({ ...r, customerName: cMap.get(r.customerId) || '—' }));
  const cols: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'RMA #', cell: ({ row }) => <span className="font-mono-tech font-medium text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'productName', header: 'Product' },
    { accessorKey: 'originalSerial', header: 'Original Serial', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.originalSerial}</span> },
    { accessorKey: 'replacementSerial', header: 'Replacement Serial', cell: ({ row }) => <span className="font-mono-tech text-xs">{row.original.replacementSerial || '—'}</span> },
    { accessorKey: 'requestDate', header: 'Date', cell: ({ row }) => formatDate(row.original.requestDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div>
      <PageHeader title="Replacement & RMA" description="Equipment return and replacement tracking preserving original serial histories." breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Replacement & RMA' }]} />
      <DataTable data={rows} columns={cols} searchPlaceholder="Search RMA #, serial..." />
    </div>
  );
}
