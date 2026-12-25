import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, CheckCircle2 } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { logActivity } from '@/domain/services/activityService';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatDate, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { OperationsTask } from '@/types/models';
import { toast } from 'sonner';

export const TasksPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    dueDate: toISODate(),
    priority: 'Normal' as OperationsTask['priority'],
    category: 'Departure Ops',
    assignedEmployeeId: 'emp-17',
    relatedRef: '',
  });

  const tasks = useLiveQuery(async () => {
    const all = await db.tasks.toArray();
    return branchId === 'all' ? all : all.filter((t) => t.branchId === branchId);
  }, [branchId]) || [];

  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) {
      toast.error('Task title is required.');
      return;
    }
    const ref = await nextReference('task');
    const now = new Date().toISOString();
    await db.tasks.add({
      id: uid('tsk'),
      referenceNumber: ref,
      branchId: branchId === 'all' ? 'br-erode' : branchId,
      title: form.title.trim(),
      description: form.description,
      assignedEmployeeId: form.assignedEmployeeId,
      dueDate: form.dueDate,
      priority: form.priority,
      relatedRef: form.relatedRef,
      category: form.category,
      notes: '',
      status: 'Pending',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    await logActivity({ module: 'Tasks', action: 'Task Created', relatedRef: ref, description: form.title });
    toast.success(`Task ${ref} created.`);
    setModalOpen(false);
    setForm({ ...form, title: '', description: '', relatedRef: '' });
  };

  const columns: ColumnDef<OperationsTask>[] = [
    { accessorKey: 'referenceNumber', header: 'Task ID', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'title', header: 'Task', cell: ({ row }) => <div className="max-w-[260px] truncate font-medium">{row.original.title}</div> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'relatedRef', header: 'Related Ref', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue() || '—')}</span> },
    { accessorKey: 'assignedEmployeeId', header: 'Assigned To', cell: ({ row }) => empName(row.original.assignedEmployeeId) },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async (e) => {
              e.stopPropagation();
              await db.tasks.update(row.original.id, { status: 'Completed', updatedAt: new Date().toISOString() });
              toast.success('Task completed');
            }}
          >
            <CheckCircle2 className="h-3.5 w-3.5" /> Complete
          </Button>
        ) : (
          <span className="text-xs text-subtle-foreground">Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Tasks"
        subtitle="Operational preparation, follow-up, and booking administration tasks linked to live records."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Add Task
          </Button>
        }
      />

      <DataTable data={tasks} columns={columns} searchPlaceholder="Search tasks..." />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Operational Task">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <Label>Task Title *</Label>
            <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g., Confirm hotel rooming list for BK-2026-00012" />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <Label>Due Date</Label>
              <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as OperationsTask['priority'] })}>
                <option value="Low">Low</option>
                <option value="Normal">Normal</option>
                <option value="High">High</option>
              </Select>
            </div>
            <div>
              <Label>Assigned Employee</Label>
              <Select value={form.assignedEmployeeId} onChange={(e) => setForm({ ...form, assignedEmployeeId: e.target.value })}>
                {employees.map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Related Reference</Label>
              <Input value={form.relatedRef} onChange={(e) => setForm({ ...form, relatedRef: e.target.value })} placeholder="e.g., BK-2026-00001" />
            </div>
          </div>
          <div>
            <Label>Description</Label>
            <Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Task</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
