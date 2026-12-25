import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { formatCompactCurrency, formatDate } from '@/lib/utils';
import { Card, CardContent } from '@/components/ui/primitives';
import { PageHeader, SimpleDataTable, StatusBadge } from '@/components/shared/Common';

export function LocationsPage() {
  const locations = useLiveQuery(() => db.locations.toArray(), []) || [];
  const reservations = useLiveQuery(() => db.locationReservations.toArray(), []) || [];

  return (
    <div className="space-y-6">
      <PageHeader title="Location Directory & Reservations" subtitle="Fictional shooting locations with daily rates and demonstration permission placeholders." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {locations.slice(0, 8).map((loc) => (
          <Card key={loc.id} className="overflow-hidden">
            <img src={loc.imageUrl} alt={loc.name} className="w-full h-28 object-cover border-b border-border" />
            <CardContent className="p-3 space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-mono text-gold">{loc.code}</span>
                <StatusBadge status={loc.availability} />
              </div>
              <div className="text-xs font-semibold truncate">{loc.name}</div>
              <div className="text-[11px] text-muted-foreground">{loc.city} • {formatCompactCurrency(loc.dailyCost)}/day</div>
            </CardContent>
          </Card>
        ))}
      </div>
      <SimpleDataTable
        rows={reservations}
        exportTitle="Location Reservations"
        exportFilename="poeage-location-reservations"
        columns={[
          { key: 'loc', label: 'Location', render: (r) => locations.find((l) => l.id === r.locationId)?.name || '—', exportValue: (r) => locations.find((l) => l.id === r.locationId)?.name || '' },
          { key: 'date', label: 'Date', render: (r) => formatDate(r.date), exportValue: (r) => r.date },
          { key: 'time', label: 'Window', render: (r) => `${r.startTime} – ${r.endTime}`, exportValue: (r) => `${r.startTime}-${r.endTime}` },
          { key: 'perm', label: 'Demo Permit Ref', render: (r) => <span className="font-mono text-gold">{r.permissionRef}</span>, exportValue: (r) => r.permissionRef },
          { key: 'cost', label: 'Rental', render: (r) => formatCompactCurrency(r.rentalCost), exportValue: (r) => r.rentalCost },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} />, exportValue: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function SetsPage() {
  const sets = useLiveQuery(() => db.sets.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Art Department & Set Management" subtitle="Set designs, estimated vs recorded build costs, and status tracking." />
      <SimpleDataTable
        rows={sets}
        columns={[
          { key: 'title', label: 'Set Title', render: (s) => <span className="font-semibold">{s.title}</span> },
          { key: 'dir', label: 'Art Director', render: (s) => s.artDirector },
          { key: 'est', label: 'Estimated', render: (s) => formatCompactCurrency(s.estimatedCost) },
          { key: 'act', label: 'Actual', render: (s) => formatCompactCurrency(s.actualCost) },
          { key: 'status', label: 'Status', render: (s) => <StatusBadge status={s.status} /> },
        ]}
      />
    </div>
  );
}

export function PropsPage() {
  const props = useLiveQuery(() => db.props.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Props Inventory" subtitle="Safe generic fictional prop catalog with quantities and rental rates." />
      <SimpleDataTable
        rows={props}
        exportTitle="Props Inventory"
        exportFilename="poeage-props"
        searchFn={(r, q) => `${r.code} ${r.name} ${r.category}`.toLowerCase().includes(q)}
        columns={[
          { key: 'code', label: 'Code', render: (p) => <span className="font-mono text-gold">{p.code}</span>, exportValue: (p) => p.code },
          { key: 'name', label: 'Prop Name', render: (p) => p.name, exportValue: (p) => p.name },
          { key: 'cat', label: 'Category', render: (p) => p.category, exportValue: (p) => p.category },
          { key: 'qty', label: 'Avail / Reserved', render: (p) => `${p.availableQty} / ${p.reservedQty}`, exportValue: (p) => `${p.availableQty}/${p.reservedQty}` },
          { key: 'rate', label: 'Daily Rate', render: (p) => formatCompactCurrency(p.dailyRentalCost), exportValue: (p) => p.dailyRentalCost },
          { key: 'cond', label: 'Condition', render: (p) => p.condition, exportValue: (p) => p.condition },
        ]}
      />
    </div>
  );
}

export function CostumesPage() {
  const costumes = useLiveQuery(() => db.costumes.toArray(), []) || [];
  const characters = useLiveQuery(() => db.characters.toArray(), []) || [];
  return (
    <div className="space-y-5">
      <PageHeader title="Costumes & Styling Records" subtitle="Wardrobe assignments, fitting statuses, and continuity looks." />
      <SimpleDataTable
        rows={costumes}
        exportTitle="Costume Inventory"
        exportFilename="poeage-costumes"
        columns={[
          { key: 'code', label: 'Code', render: (c) => <span className="font-mono text-gold">{c.code}</span>, exportValue: (c) => c.code },
          { key: 'char', label: 'Character', render: (c) => characters.find((ch) => ch.id === c.characterId)?.name || '—', exportValue: (c) => characters.find((ch) => ch.id === c.characterId)?.name || '' },
          { key: 'desc', label: 'Description', render: (c) => c.description, exportValue: (c) => c.description },
          { key: 'size', label: 'Size', render: (c) => c.sizeLabel, exportValue: (c) => c.sizeLabel },
          { key: 'cost', label: 'Cost', render: (c) => formatCompactCurrency(c.cost), exportValue: (c) => c.cost },
          { key: 'status', label: 'Status', render: (c) => <StatusBadge status={c.status} />, exportValue: (c) => c.status },
        ]}
      />
    </div>
  );
}

export function EquipmentPage() {
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const reservations = useLiveQuery(() => db.equipmentReservations.toArray(), []) || [];
  return (
    <div className="space-y-6">
      <PageHeader title="Equipment Inventory & Reservations" subtitle="Cinema cameras, lenses, lighting, audio gear, issue/return logs, and overdue alerts." />
      <SimpleDataTable
        rows={equipment}
        exportTitle="Equipment Inventory"
        exportFilename="poeage-equipment"
        searchFn={(r, q) => `${r.ref} ${r.name} ${r.category} ${r.manufacturer}`.toLowerCase().includes(q)}
        columns={[
          { key: 'ref', label: 'Asset ID', render: (e) => <span className="font-mono text-gold">{e.ref}</span>, exportValue: (e) => e.ref },
          { key: 'name', label: 'Equipment', render: (e) => <span className="font-medium">{e.name}</span>, exportValue: (e) => e.name },
          { key: 'cat', label: 'Category', render: (e) => e.category, exportValue: (e) => e.category },
          { key: 'own', label: 'Ownership', render: (e) => e.ownership, exportValue: (e) => e.ownership },
          { key: 'rate', label: 'Rental/Day', render: (e) => formatCompactCurrency(e.dailyRentalCost), exportValue: (e) => e.dailyRentalCost },
          { key: 'status', label: 'Status', render: (e) => <StatusBadge status={e.status} />, exportValue: (e) => e.status },
        ]}
      />
      <SimpleDataTable
        rows={reservations}
        exportTitle="Equipment Reservations"
        exportFilename="poeage-equipment-reservations"
        columns={[
          { key: 'eq', label: 'Equipment', render: (r) => equipment.find((e) => e.id === r.equipmentId)?.name || '—', exportValue: (r) => equipment.find((e) => e.id === r.equipmentId)?.name || '' },
          { key: 'to', label: 'Assigned To', render: (r) => r.assignedTo, exportValue: (r) => r.assignedTo },
          { key: 'dates', label: 'Window', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)}`, exportValue: (r) => `${r.startDate} to ${r.endDate}` },
          { key: 'status', label: 'Status', render: (r) => <StatusBadge status={r.status} />, exportValue: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function LogisticsPage({ type }: { type: 'transport' | 'catering' | 'accommodation' }) {
  const items = useLiveQuery(() => db.logistics.where('type').equals(type).toArray(), [type]) || [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) || [];
  const titles = {
    transport: 'Production Transportation',
    catering: 'Production Catering',
    accommodation: 'Production Accommodation',
  };
  return (
    <div className="space-y-5">
      <PageHeader title={titles[type]} subtitle="Administrative logistics records connected to fictional production vendors and budgets." />
      <SimpleDataTable
        rows={items}
        exportTitle={titles[type]}
        exportFilename={`poeage-${type}`}
        columns={[
          { key: 'title', label: 'Record', render: (l) => <span className="font-medium">{l.title}</span>, exportValue: (l) => l.title },
          { key: 'proj', label: 'Project', render: (l) => projects.find((p) => p.id === l.projectId)?.title || '—', exportValue: (l) => projects.find((p) => p.id === l.projectId)?.title || '' },
          { key: 'vendor', label: 'Vendor', render: (l) => l.vendorName, exportValue: (l) => l.vendorName },
          { key: 'date', label: 'Date', render: (l) => formatDate(l.date), exportValue: (l) => l.date },
          { key: 'head', label: 'Headcount', render: (l) => l.headcount, exportValue: (l) => l.headcount },
          { key: 'cost', label: 'Cost', render: (l) => formatCompactCurrency(l.cost), exportValue: (l) => l.cost },
          { key: 'status', label: 'Status', render: (l) => <StatusBadge status={l.status} />, exportValue: (l) => l.status },
        ]}
      />
    </div>
  );
}
