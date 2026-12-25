import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { PLANNING_PHASES } from '@/domain/calculations/operations';
import { formatDate, uuid } from '@/utils/format';
import type { EventTask, TaskStatus } from '@/types/erp';

export function TasksPage() {
  const { activeUserId, activeUserName } = useAppStore();
  const tasks = useLiveQuery(() => db.eventTasks.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const users = useLiveQuery(() => db.demoUsers.toArray(), []) ?? [];
  const [view, setView] = useState<'table' | 'kanban'>('table');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    eventId: 'evt-01',
    phase: PLANNING_PHASES[4] as string,
    priority: 'Medium' as EventTask['priority'],
    dueDate: new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    estimatedHours: 3,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    const refNumber = await nextRef('TSK', false);
    const now = new Date().toISOString();
    await db.eventTasks.add({
      id: uuid(),
      refNumber,
      eventId: form.eventId,
      title: form.title,
      phase: form.phase,
      category: 'Operations',
      assignedToId: activeUserId,
      supportingIds: [],
      startDate: now,
      dueDate: new Date(form.dueDate + 'T17:00:00').toISOString(),
      estimatedHours: Number(form.estimatedHours) || 2,
      priority: form.priority,
      progress: 0,
      dependencyIds: [],
      subtasks: [],
      status: 'To Do',
      createdAt: now,
      updatedAt: now,
      createdBy: activeUserName,
      updatedBy: activeUserName,
    });
    toast.success(`Task ${refNumber} added`);
    setOpen(false);
    setForm((f) => ({ ...f, title: '' }));
  };

  const markDone = async (id: string) => {
    await db.eventTasks.update(id, { status: 'Completed', progress: 100, completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    toast.success('Task completed');
  };

  const columns = useMemo<ColumnDef<EventTask, any>[]>(
    () => [
      { accessorKey: 'refNumber', header: 'ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.refNumber}</span> },
      { accessorKey: 'title', header: 'Task Title', cell: ({ row }) => <span className="font-medium max-w-[240px] truncate block">{row.original.title}</span> },
      { accessorKey: 'eventId', header: 'Event', cell: ({ row }) => <span className="max-w-[160px] truncate block">{events.find((e) => e.id === row.original.eventId)?.name || '—'}</span> },
      { accessorKey: 'assignedToId', header: 'Owner', cell: ({ row }) => users.find((u) => u.id === row.original.assignedToId)?.name.split(' ')[0] || '—' },
      { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
      { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={row.original.priority} showIcon={false} /> },
      { accessorKey: 'progress', header: 'Progress', cell: ({ row }) => <span className="tabular-nums">{row.original.progress}%</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
      {
        id: 'action',
        header: 'Done',
        enableSorting: false,
        cell: ({ row }) =>
          row.original.status !== 'Completed' ? (
            <button type="button" onClick={() => markDone(row.original.id)} className="inline-flex items-center gap-1 rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[11px] text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3 w-3" /> Complete
            </button>
          ) : null,
      },
    ],
    [events, users],
  );

  const kanbanCols: TaskStatus[] = ['To Do', 'In Progress', 'Blocked', 'Completed'];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Tasks & Checklists"
        description="Operational event task board across planning phases."
        actions={
          <>
            <div className="inline-flex rounded-btn border border-border bg-card p-0.5">
              {(['table', 'kanban'] as const).map((v) => (
                <button key={v} type="button" onClick={() => setView(v)} className={`rounded px-3 py-1 text-xs font-medium capitalize ${view === v ? 'bg-primary text-primary-foreground' : 'text-muted-foreground'}`}>{v}</button>
              ))}
            </div>
            <button type="button" onClick={() => setOpen(true)} className={btnPrimary}><Plus className="h-4 w-4" /> New Task</button>
          </>
        }
      />

      {view === 'table' ? (
        <DataTable
          data={tasks}
          columns={columns}
          searchPlaceholder="Search task title, ID…"
          exportTitle="Event Tasks"
          exportHeaders={['ID', 'Title', 'Due Date', 'Priority', 'Progress', 'Status']}
          exportRow={(t) => [t.refNumber, t.title, formatDate(t.dueDate), t.priority, `${t.progress}%`, t.status]}
          filters={[
            { key: 'status', label: 'Status', options: ['To Do', 'In Progress', 'Waiting for Approval', 'Blocked', 'Completed'].map((s) => ({ label: s, value: s })) },
            { key: 'priority', label: 'Priority', options: ['Low', 'Medium', 'High', 'Urgent'].map((p) => ({ label: p, value: p })) },
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
          {kanbanCols.map((col) => {
            const list = tasks.filter((t) => t.status === col).slice(0, 20);
            return (
              <div key={col} className="rounded-card border border-border bg-secondary/40 p-2.5">
                <div className="mb-2 flex items-center justify-between px-1">
                  <span className="text-xs font-semibold">{col}</span>
                  <span className="rounded-full bg-card border border-border px-2 py-0.5 text-[10px] font-bold">{tasks.filter((t) => t.status === col).length}</span>
                </div>
                <div className="space-y-2 max-h-[60vh] overflow-y-auto">
                  {list.map((t) => (
                    <div key={t.id} className="rounded-lg border border-border bg-card p-2.5 text-xs shadow-sm">
                      <div className="flex justify-between gap-1 mb-1">
                        <span className="font-mono text-[10px] text-muted-foreground">{t.refNumber}</span>
                        <StatusBadge status={t.priority} showIcon={false} />
                      </div>
                      <p className="font-medium text-foreground">{t.title}</p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>Due {formatDate(t.dueDate)}</span>
                        {col !== 'Completed' && (
                          <button type="button" onClick={() => markDone(t.id)} className="text-primary font-medium hover:underline">Mark Done</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Create Task"
        footer={
          <>
            <button type="button" onClick={() => setOpen(false)} className={btnSecondary}>Cancel</button>
            <button type="submit" form="task-form" className={btnPrimary}>Save Task</button>
          </>
        }
      >
        <form id="task-form" onSubmit={handleCreate} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField label="Task Title" required className="sm:col-span-2">
            <input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} required />
          </FormField>
          <FormField label="Event">
            <select className={inputCls} value={form.eventId} onChange={(e) => setForm({ ...form, eventId: e.target.value })}>
              {events.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
            </select>
          </FormField>
          <FormField label="Phase">
            <select className={inputCls} value={form.phase} onChange={(e) => setForm({ ...form, phase: e.target.value })}>
              {PLANNING_PHASES.map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </FormField>
          <FormField label="Due Date">
            <input type="date" className={inputCls} value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
          </FormField>
          <FormField label="Priority">
            <select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as EventTask['priority'] })}>
              {['Low', 'Medium', 'High', 'Urgent'].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
          </FormField>
        </form>
      </Modal>
    </div>
  );
}
