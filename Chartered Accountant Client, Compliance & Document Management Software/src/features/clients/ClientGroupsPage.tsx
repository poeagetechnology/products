import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { db } from '@/database/db';
import { generateId } from '@/utils/format';

export function ClientGroupsPage() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [primaryContactName, setPrimaryContactName] = useState('');
  const [description, setDescription] = useState('');

  const groups = useLiveQuery(() => db.clientGroups.filter((g) => !g.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const createGroup = async () => {
    if (!name.trim()) return toast.error('Group name is required');
    const now = new Date().toISOString();
    await db.clientGroups.add({
      id: generateId(),
      code: `GRP-${String(groups.length + 1).padStart(2, '0')}`,
      name: name.trim(),
      primaryContactName: primaryContactName.trim() || 'Primary Contact',
      description: description.trim(),
      branchId: branches[0]?.id || 'br-0001',
      partnerId: employees[0]?.id || 'emp-0001',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('Client group created');
    setOpen(false);
    setName('');
    setPrimaryContactName('');
    setDescription('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Client Groups"
        description="Manage family offices, business conglomerates, and associated entity groups."
        actions={
          <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Plus className="h-3.5 w-3.5" /> Add Group
          </button>
        }
      />
      <DataTable
        data={groups}
        exportTitle="Client Groups"
        exportFilename="poeage-ca-client-groups"
        columns={[
          { accessorKey: 'code', header: 'Code' },
          { accessorKey: 'name', header: 'Group Name' },
          { accessorKey: 'primaryContactName', header: 'Primary Contact' },
          { id: 'count', header: 'Entities', cell: ({ row }) => clients.filter((c) => c.groupId === row.original.id).length },
          { accessorKey: 'description', header: 'Description' },
        ]}
      />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Client Group" footer={
        <>
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={createGroup} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Create</button>
        </>
      }>
        <div className="space-y-3 text-xs">
          <div><label className="font-medium">Group Name *</label><input value={name} onChange={(e) => setName(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Primary Contact</label><input value={primaryContactName} onChange={(e) => setPrimaryContactName(e.target.value)} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Description</label><textarea value={description} onChange={(e) => setDescription(e.target.value)} className="mt-1 w-full rounded border border-input bg-background p-2.5" rows={3} /></div>
        </div>
      </Modal>
    </div>
  );
}
