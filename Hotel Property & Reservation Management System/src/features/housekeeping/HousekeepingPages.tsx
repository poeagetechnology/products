import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { logActivity } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, Badge } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';
import type { HousekeepingTask, HousekeepingTaskStatus, LaundryRecord, LinenItem, LostFoundRecord } from '@/types/models';
import { toast } from 'sonner';

const COLUMNS: Array<{ status: HousekeepingTaskStatus; title: string; next?: HousekeepingTaskStatus; nextLabel?: string }> = [
  { status: 'pending', title: 'Pending', next: 'assigned', nextLabel: 'Assign' },
  { status: 'assigned', title: 'Assigned', next: 'in_progress', nextLabel: 'Start' },
  { status: 'in_progress', title: 'Cleaning in Progress', next: 'inspection_pending', nextLabel: 'Inspect' },
  { status: 'inspection_pending', title: 'Inspection Pending', next: 'completed', nextLabel: 'Approve' },
  { status: 'completed', title: 'Completed' },
];

export function HousekeepingDashboardPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const tasks = useLiveQuery(async () => {
    const all = isAllProperties ? await db.housekeepingTasks.toArray() : await db.housekeepingTasks.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  const advanceTask = async (task: HousekeepingTask, nextStatus: HousekeepingTaskStatus) => {
    const now = new Date().toISOString();
    await db.housekeepingTasks.update(task.id, {
      status: nextStatus,
      completedAt: nextStatus === 'completed' ? now : undefined,
      updatedAt: now,
    });
    const hkMap: Record<HousekeepingTaskStatus, 'dirty' | 'cleaning_in_progress' | 'inspection_pending' | 'clean'> = {
      pending: 'dirty',
      assigned: 'dirty',
      in_progress: 'cleaning_in_progress',
      inspection_pending: 'inspection_pending',
      completed: 'clean',
    };
    await db.rooms.update(task.roomId, { housekeepingStatus: hkMap[nextStatus], updatedAt: now });
    await logActivity({
      propertyId: task.propertyId,
      businessDate,
      module: 'Housekeeping',
      action: `Task → ${nextStatus}`,
      reference: task.referenceNumber,
      description: `Room ${task.roomNumber} (${task.category}) moved to ${nextStatus.replace(/_/g, ' ')}.`,
      linkPath: '/housekeeping',
    });
    toast.success(`Room ${task.roomNumber} task moved to ${nextStatus.replace(/_/g, ' ')}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Housekeeping Task Board" description="Visual room cleaning workflow synced directly with Room Status Board readiness." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3">
        {COLUMNS.map((col) => {
          const items = tasks.filter((t) => t.status === col.status);
          return (
            <div key={col.status} className="rounded-[12px] border border-border bg-surface-secondary/50 p-2.5 flex flex-col gap-2 min-h-[260px]">
              <div className="flex items-center justify-between px-1 py-1">
                <h3 className="text-[12.5px] font-semibold text-foreground">{col.title}</h3>
                <Badge variant="outline" className="tabular-nums">{items.length}</Badge>
              </div>
              <div className="space-y-2 flex-1">
                {items.slice(0, 12).map((task) => (
                  <Card key={task.id} className="p-2.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-semibold text-[13px] tabular-nums">Room {task.roomNumber}</span>
                      <StatusBadge status={task.priority} className="text-[9.5px]" />
                    </div>
                    <div className="text-[11.5px] text-muted-foreground">{task.category}</div>
                    <div className="text-[10.5px] text-muted-foreground flex justify-between">
                      <span>Floor {task.floorNumber}</span>
                      <span className="tabular-nums">Due {task.dueTime}</span>
                    </div>
                    {task.assignedEmployeeName && (
                      <div className="text-[10.5px] text-primary font-medium truncate">{task.assignedEmployeeName}</div>
                    )}
                    {col.next && (
                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full h-7 text-[11px] mt-1"
                        onClick={() => advanceTask(task, col.next!)}
                      >
                        {col.next === 'completed' ? <CheckCircle2 className="h-3 w-3" /> : <ArrowRight className="h-3 w-3" />}
                        {col.nextLabel}
                      </Button>
                    )}
                  </Card>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function CleaningTasksPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.housekeepingTasks.toArray() : await db.housekeepingTasks.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<HousekeepingTask>[] = [
    { key: 'referenceNumber', header: 'Task Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'floorNumber', header: 'Floor', render: (t) => `Floor ${t.floorNumber}` },
    { key: 'category', header: 'Category' },
    { key: 'priority', header: 'Priority', render: (t) => <StatusBadge status={t.priority} /> },
    { key: 'assignedEmployeeName', header: 'Assigned To', render: (t) => t.assignedEmployeeName ?? 'Unassigned' },
    { key: 'dueTime', header: 'Due' },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="All Cleaning Tasks" description="Tabular register of departure turnovers, stayover services, and room inspections." />
      <DataTable data={rows} columns={cols} exportTitle="Housekeeping Tasks" exportFilename="poeage-housekeeping" />
    </div>
  );
}

export function LaundryLinenPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const linen = useLiveQuery(async () => isAllProperties ? db.linenItems.toArray() : db.linenItems.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const records = useLiveQuery(async () => isAllProperties ? db.laundryRecords.toArray() : db.laundryRecords.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];

  const linenCols: SimpleColumn<LinenItem>[] = [
    { key: 'name', header: 'Linen Item', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'totalStock', header: 'Total', align: 'right' },
    { key: 'cleanStock', header: 'Clean', align: 'right' },
    { key: 'inUseCount', header: 'In Use', align: 'right' },
    { key: 'inLaundryCount', header: 'In Laundry', align: 'right' },
    { key: 'damagedCount', header: 'Damaged', align: 'right' },
  ];
  const recCols: SimpleColumn<LaundryRecord>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'category', header: 'Item' },
    { key: 'sourceRef', header: 'Source' },
    { key: 'quantity', header: 'Qty', align: 'right' },
    { key: 'chargeAmount', header: 'Charge', align: 'right', render: (r) => formatINR(r.chargeAmount) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Laundry & Linen Management" description="Track clean linen stock levels, processing batches, and guest laundry orders." />
      <DataTable data={linen} columns={linenCols} exportTitle="Linen Stock" exportFilename="poeage-linen-stock" />
      <DataTable data={records} columns={recCols} exportTitle="Laundry Register" exportFilename="poeage-laundry" />
    </div>
  );
}

export function LostFoundPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.lostFound.toArray() : db.lostFound.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<LostFoundRecord>[] = [
    { key: 'referenceNumber', header: 'Ref No.', className: 'font-mono text-[12px]' },
    { key: 'description', header: 'Description', className: 'font-medium' },
    { key: 'foundLocation', header: 'Location' },
    { key: 'foundDate', header: 'Found Date', render: (r) => formatDate(r.foundDate) },
    { key: 'storageLocation', header: 'Storage' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Lost & Found Register" description="Log found guest belongings, storage locations, and fictional return acknowledgements." />
      <DataTable data={rows} columns={cols} exportTitle="Lost and Found" exportFilename="poeage-lost-found" />
    </div>
  );
}
