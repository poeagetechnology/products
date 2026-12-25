import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import type { Task } from '@/types/models';
import { addDaysISO, formatDate, generateId, todayISO } from '@/utils/format';

export function TasksPage({ filterStatus, title = 'Tasks & Assignments' }: { filterStatus?: Task['status']; title?: string }) {
  const [view, setView] = useState<'list' | 'kanban'>('list');
  const [open, setOpen] = useState(false);

  const tasks = useLiveQuery(async () => {
    const all = await db.tasks.filter((t) => !t.isArchived).toArray();
    return filterStatus ? all.filter((t) => t.status === filterStatus) : all;
  }, [filterStatus]) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  const [form, setForm] = useState({
    title: '',
    clientId: '',
    assignedEmployeeId: '',
    priority: 'Medium' as Task['priority'],
    dueDate: addDaysISO(todayISO(), 5),
    estimatedHours: 4,
  });

  const createTask = async () => {
    if (!form.title.trim()) return toast.error('Task title is required');
    const now = new Date().toISOString();
    await db.tasks.add({
      id: generateId(),
      taskCode: `TSK-${String(tasks.length + 1).padStart(4, '0')}`,
      title: form.title.trim(),
      description: '',
      clientId: form.clientId || clients[0]?.id,
      module: 'Practice Operations',
      assignedEmployeeId: form.assignedEmployeeId || employees[0]?.id || 'emp-0001',
      priority: form.priority,
      startDate: todayISO(),
      dueDate: form.dueDate,
      estimatedHours: Number(form.estimatedHours) || 2,
      actualHours: 0,
      status: 'To Do',
      checklist: [],
      comments: [],
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0001',
      updatedBy: 'emp-0001',
      isArchived: false,
    });
    toast.success('Task assigned');
    setOpen(false);
    setForm({ ...form, title: '' });
  };

  const updateStatus = async (taskId: string, status: Task['status']) => {
    await db.tasks.update(taskId, { status, updatedAt: new Date().toISOString() });
    toast.success(`Task moved to ${status}`);
  };

  const kanbanCols: Task['status'][] = ['To Do', 'In Progress', 'Waiting for Documents', 'Under Review', 'Completed'];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Assign, review, and track practice work. Completing a preparation task does not automatically record a statutory return filing."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={() => setView(view === 'list' ? 'kanban' : 'list')} className="rounded-md border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
              {view === 'list' ? 'Kanban Board' : 'List View'}
            </button>
            <button type="button" onClick={() => setOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
              <Plus className="h-3.5 w-3.5" /> Assign Task
            </button>
          </div>
        }
      />

      {view === 'kanban' ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3 xl:grid-cols-5">
          {kanbanCols.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="rounded-lg border border-border bg-muted/30 p-2">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold truncate">{col}</span>
                  <span className="rounded-full bg-card px-1.5 py-0.5 text-[10px] font-bold border border-border">{colTasks.length}</span>
                </div>
                <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-0.5">
                  {colTasks.slice(0, 15).map((t) => (
                    <div key={t.id} className="rounded-md border border-border bg-card p-2.5 shadow-sm text-xs">
                      <div className="font-medium leading-snug">{t.title}</div>
                      <div className="mt-1 text-[11px] text-muted-foreground">{clientMap.get(t.clientId || '') || 'Internal'}</div>
                      <div className="mt-1.5 flex items-center justify-between">
                        <StatusBadge status={t.priority} />
                        <span className="text-[10px] text-muted-foreground tabular-nums">{formatDate(t.dueDate, 'dd MMM')}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <DataTable
          data={tasks}
          exportTitle={title}
          exportFilename="poeage-ca-tasks"
          columns={[
            { accessorKey: 'taskCode', header: 'ID' },
            { accessorKey: 'title', header: 'Task' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId || '') || 'Internal' },
            { id: 'emp', header: 'Assigned To', cell: ({ row }) => empMap.get(row.original.assignedEmployeeId) || '—' },
            { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
            { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} /> },
            {
              accessorKey: 'status',
              header: 'Status',
              cell: ({ row }) => (
                <select value={row.original.status} onChange={(e) => updateStatus(row.original.id, e.target.value as Task['status'])} className="h-7 rounded border border-input bg-background px-1.5 text-[11px]">
                  {['To Do', 'In Progress', 'Waiting for Client', 'Waiting for Documents', 'Blocked', 'Under Review', 'Corrections Required', 'Approved', 'Completed', 'Cancelled'].map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
              ),
            },
          ]}
        />
      )}

      <Modal open={open} onClose={() => setOpen(false)} title="Assign New Task" footer={
        <>
          <button type="button" onClick={() => setOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={createTask} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Create Task</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div className="sm:col-span-2"><label className="font-medium">Task Title *</label><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Client</label><select value={form.clientId} onChange={(e) => setForm({ ...form, clientId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{clients.map((c) => <option key={c.id} value={c.id}>{c.legalBusinessName}</option>)}</select></div>
          <div><label className="font-medium">Assigned Employee</label><select value={form.assignedEmployeeId} onChange={(e) => setForm({ ...form, assignedEmployeeId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{employees.map((e) => <option key={e.id} value={e.id}>{e.fullName}</option>)}</select></div>
          <div><label className="font-medium">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div><label className="font-medium">Priority</label><select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Task['priority'] })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{['Low', 'Medium', 'High', 'Critical'].map((p) => <option key={p}>{p}</option>)}</select></div>
        </div>
      </Modal>
    </div>
  );
}
