import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { formatDate, formatINR, formatTime12h } from '@/utils/format'
import { PageHeader, Card, CardContent, CardHeader, CardTitle, StatusBadge, Button } from '@/components/ui/primitives'
import { DataTable, type Column } from '@/components/tables/DataTable'
import type { Equipment, ResourceAllocation, CleaningTask, MaintenanceRecord } from '@/types/models'

export function StudiosPage() {
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? []
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  return (
    <div className="space-y-5">
      <PageHeader title="Yoga Studios & Branches" description="Multi-branch studio locations and configured operational capacities (fictional data)." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {branches.map((b) => {
          const branchStudios = studios.filter((s) => s.branchId === b.id)
          return (
            <Card key={b.id}>
              <CardHeader>
                <div>
                  <CardTitle>{b.name}</CardTitle>
                  <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">{b.ref} • {b.city}</p>
                </div>
                <StatusBadge status={b.status} />
              </CardHeader>
              <CardContent className="text-xs space-y-2 text-[var(--text-secondary)]">
                <p>{b.address}</p>
                <p><strong>Manager:</strong> {b.managerName} • <strong>Hours:</strong> {b.openingHours}</p>
                <div className="pt-2 border-t border-[var(--border-color)] space-y-1">
                  {branchStudios.map((s) => (
                    <div key={s.id} className="flex justify-between">
                      <span>{s.name} ({s.type})</span>
                      <span className="font-semibold text-[var(--text-primary)]">Cap {s.capacity}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

export function EquipmentPage() {
  const data = useLiveQuery(() => db.equipment.toArray(), []) ?? []
  const columns: Column<Equipment>[] = [
    { key: 'ref', header: 'ID', accessor: (r) => r.ref, mono: true },
    { key: 'name', header: 'Equipment', accessor: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
    { key: 'cat', header: 'Category', accessor: (r) => r.category },
    { key: 'total', header: 'Total', accessor: (r) => r.totalQty },
    { key: 'serv', header: 'Serviceable', accessor: (r) => r.serviceableQty },
    { key: 'res', header: 'Reserved', accessor: (r) => r.reservedQty },
    { key: 'cln', header: 'Cleaning', accessor: (r) => r.cleaningQty },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Yoga Mats & Equipment Inventory" description="Studio assets tracked separately from consumable retail inventory." />
      <DataTable title="Equipment Inventory" data={data} columns={columns} exportFilename="poeage-yoga-equipment" />
    </div>
  )
}

export function ResourceAllocationPage() {
  const data = useLiveQuery(() => db.resourceAllocations.toArray(), []) ?? []
  const columns: Column<ResourceAllocation>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'cls', header: 'Class', accessor: (r) => r.className },
    { key: 'eq', header: 'Equipment', accessor: (r) => r.equipmentName },
    { key: 'qty', header: 'Qty', accessor: (r) => r.quantity },
    { key: 'date', header: 'Date & Time', accessor: (r) => r.date, render: (r) => `${formatDate(r.date)} ${formatTime12h(r.startTime)}` },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Equipment Allocation" description="Validate concurrent mat and prop reservations against serviceable stock." />
      <DataTable title="Equipment Allocations" data={data} columns={columns} exportFilename="poeage-yoga-allocations" />
    </div>
  )
}

export function StudioCapacityPage() {
  const studios = useLiveQuery(() => db.studios.toArray(), []) ?? []
  const totalCap = studios.reduce((s, x) => s + x.capacity, 0)
  return (
    <div className="space-y-5">
      <PageHeader title="Studio Capacity Overview" description={`Total configured demonstration capacity across ${studios.length} practice spaces: ${totalCap} mats.`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {studios.map((s) => (
          <Card key={s.id} className="p-4">
            <div className="flex justify-between items-start">
              <div>
                <p className="font-semibold text-sm">{s.name}</p>
                <p className="text-xs text-[var(--text-secondary)]">{s.type}</p>
              </div>
              <StatusBadge status={s.status} />
            </div>
            <p className="text-2xl font-bold tabular-nums text-[var(--primary)] mt-3">{s.capacity} mats</p>
            <p className="text-xs text-[var(--text-muted)] mt-1">{s.accessibility.join(' • ')}</p>
          </Card>
        ))}
      </div>
    </div>
  )
}

export function CleaningTasksPage() {
  const data = useLiveQuery(() => db.cleaningTasks.toArray(), []) ?? []
  const complete = async (t: CleaningTask) => {
    await db.cleaningTasks.update(t.id, { status: 'Completed', updatedAt: new Date().toISOString() })
    toast.success(`Task ${t.ref} marked Completed.`)
  }
  const columns: Column<CleaningTask>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'studio', header: 'Studio', accessor: (r) => r.studioName },
    { key: 'cat', header: 'Task', accessor: (r) => r.category },
    { key: 'date', header: 'Date', accessor: (r) => r.scheduledDate, render: (r) => formatDate(r.scheduledDate) },
    { key: 'due', header: 'Due Time', accessor: (r) => formatTime12h(r.dueTime), mono: true },
    { key: 'assigned', header: 'Assigned', accessor: (r) => r.assignedTo },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
    {
      key: 'act',
      header: 'Action',
      sortable: false,
      accessor: () => '',
      render: (r) => r.status !== 'Completed' ? <Button size="sm" variant="outline" onClick={() => complete(r)}>Done</Button> : null,
    },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Cleaning & Turnover Tasks" description="Operational checklist records only — not represented as health or hygiene certification." />
      <DataTable title="Cleaning Tasks" data={data} columns={columns} exportFilename="poeage-yoga-cleaning" />
    </div>
  )
}

export function MaintenancePage() {
  const data = useLiveQuery(() => db.maintenanceRecords.toArray(), []) ?? []
  const columns: Column<MaintenanceRecord>[] = [
    { key: 'ref', header: 'Ref', accessor: (r) => r.ref, mono: true },
    { key: 'asset', header: 'Asset', accessor: (r) => r.assetName, render: (r) => <span className="font-medium">{r.assetName}</span> },
    { key: 'date', header: 'Scheduled', accessor: (r) => r.scheduledDate, render: (r) => formatDate(r.scheduledDate) },
    { key: 'cost', header: 'Est. Cost', accessor: (r) => r.estimatedCostPaise, render: (r) => formatINR(r.estimatedCostPaise) },
    { key: 'vendor', header: 'Vendor', accessor: (r) => r.vendorName },
    { key: 'prio', header: 'Priority', accessor: (r) => r.priority, render: (r) => <StatusBadge status={r.priority} /> },
    { key: 'status', header: 'Status', accessor: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
  ]
  return (
    <div className="space-y-5">
      <PageHeader title="Studio Maintenance" description="Track facility and equipment servicing requests." />
      <DataTable title="Maintenance Records" data={data} columns={columns} exportFilename="poeage-yoga-maintenance" />
    </div>
  )
}
