import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Input, Label, SelectNative, Textarea } from '@/components/ui/primitives';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { formatDate, formatINR } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { Equipment, MaintenanceTicket, RoomBlock } from '@/types/models';
import { toast } from 'sonner';

export function MaintenancePage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<MaintenanceTicket['category']>('Air Conditioning');
  const [roomNumber, setRoomNumber] = useState('101');
  const [priority, setPriority] = useState<MaintenanceTicket['priority']>('high');

  const tickets = useLiveQuery(async () => isAllProperties ? db.maintenanceTickets.toArray() : db.maintenanceTickets.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const blocks = useLiveQuery(async () => isAllProperties ? db.roomBlocks.toArray() : db.roomBlocks.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const rooms = useLiveQuery(() => db.rooms.toArray(), []) ?? [];

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const ref = await nextReference('MNT', Number(businessDate.slice(0, 4)));
    const now = new Date().toISOString();
    const activeProp = isAllProperties ? 'prop-poeage-erode' : propertyId;
    const room = rooms.find((r) => r.propertyId === activeProp && r.roomNumber === roomNumber);
    await db.maintenanceTickets.add({
      id: generateId(),
      referenceNumber: ref,
      propertyId: activeProp,
      roomId: room?.id,
      roomNumber,
      title,
      category,
      description: title,
      priority,
      requestedDate: businessDate,
      estimatedCost: 1500,
      createBlock: false,
      status: 'open',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Maintenance ticket ${ref} created`);
    setOpen(false);
    setTitle('');
  };

  const tCols: SimpleColumn<MaintenanceTicket>[] = [
    { key: 'referenceNumber', header: 'Ticket Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'tabular-nums font-semibold' },
    { key: 'title', header: 'Issue' },
    { key: 'category', header: 'Category' },
    { key: 'priority', header: 'Priority', render: (t) => <StatusBadge status={t.priority} /> },
    { key: 'estimatedCost', header: 'Est. Cost', align: 'right', render: (t) => formatINR(t.estimatedCost) },
    { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} /> },
    {
      key: 'actions',
      header: 'Action',
      render: (t) => t.status !== 'completed' ? (
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={async () => {
          await db.maintenanceTickets.update(t.id, { status: 'completed', updatedAt: new Date().toISOString() });
          toast.success(`Resolved ${t.referenceNumber}`);
        }}>Resolve</Button>
      ) : null,
    },
  ];

  const bCols: SimpleColumn<RoomBlock>[] = [
    { key: 'referenceNumber', header: 'Block Ref', className: 'font-mono text-[12px]' },
    { key: 'roomId', header: 'Room', render: (b) => rooms.find((r) => r.id === b.roomId)?.roomNumber ?? '—' },
    { key: 'blockType', header: 'Type', render: (b) => <StatusBadge status={b.blockType} /> },
    { key: 'startDate', header: 'Start', render: (b) => formatDate(b.startDate) },
    { key: 'endDate', header: 'End', render: (b) => formatDate(b.endDate) },
    { key: 'reason', header: 'Reason' },
    { key: 'status', header: 'Status', render: (b) => <StatusBadge status={b.status} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Maintenance & Room Blocks"
        description="Track repair tickets, out-of-order room blocks, and availability conflicts."
        actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> New Ticket</Button>}
      />
      <DataTable data={blocks} columns={bCols} exportTitle="Active Room Blocks" exportFilename="poeage-room-blocks" />
      <DataTable data={tickets} columns={tCols} exportTitle="Maintenance Tickets" exportFilename="poeage-maintenance" />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Maintenance Ticket</DialogTitle></DialogHeader>
          <form onSubmit={handleCreate} className="space-y-3">
            <div className="space-y-1"><Label>Issue Title</Label><Input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., AC thermostat unresponsive" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1"><Label>Room Number</Label><Input value={roomNumber} onChange={(e) => setRoomNumber(e.target.value)} /></div>
              <div className="space-y-1">
                <Label>Priority</Label>
                <SelectNative value={priority} onChange={(e) => setPriority(e.target.value as MaintenanceTicket['priority'])}>
                  <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option>
                </SelectNative>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Category</Label>
              <SelectNative value={category} onChange={(e) => setCategory(e.target.value as MaintenanceTicket['category'])}>
                {['Electrical', 'Plumbing', 'Air Conditioning', 'Furniture', 'Internet', 'Lighting', 'Room Fixtures', 'General Maintenance'].map((c) => <option key={c}>{c}</option>)}
              </SelectNative>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
              <Button type="submit">Create Ticket</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function EquipmentPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.equipment.toArray() : db.equipment.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<Equipment>[] = [
    { key: 'code', header: 'Code', className: 'font-mono font-semibold' },
    { key: 'name', header: 'Equipment' },
    { key: 'category', header: 'Category' },
    { key: 'location', header: 'Location' },
    { key: 'lastServiceDate', header: 'Last Service', render: (e) => formatDate(e.lastServiceDate) },
    { key: 'nextServiceDate', header: 'Next Service', render: (e) => formatDate(e.nextServiceDate) },
    { key: 'status', header: 'Status', render: (e) => <StatusBadge status={e.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Maintenance Register" description="Preventive service schedules for hotel HVAC, power backup, lifts, and utilities." />
      <DataTable data={rows} columns={cols} exportTitle="Equipment Register" exportFilename="poeage-equipment" />
    </div>
  );
}
