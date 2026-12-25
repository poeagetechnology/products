import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { CheckCircle2, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { FOLLOW_UP_CATEGORIES, PRIORITIES, type Priority } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { DataTable } from '@/components/data-table/DataTable';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/components/ui/primitives';
import { formatDate, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { FollowUp } from '@/types/models';
import { toast } from 'sonner';

export const FollowUpsPage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [tab, setTab] = useState<'all' | 'due' | 'overdue' | 'completed'>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const followUps = useLiveQuery(() => db.followUps.toArray(), []) || [];
  const leads = useLiveQuery(() => db.leads.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];

  const [form, setForm] = useState({
    leadId: 'lead-1',
    followUpDate: toISODate(),
    followUpTime: '11:00',
    category: FOLLOW_UP_CATEGORIES[0] as string,
    priority: 'Normal' as Priority,
    discussionNotes: '',
    nextAction: '',
  });

  const scoped = useMemo(() => {
    const base = branchId === 'all' ? followUps : followUps.filter((f) => f.branchId === branchId);
    if (tab === 'due') return base.filter((f) => f.status === 'Due');
    if (tab === 'overdue') return base.filter((f) => f.status === 'Overdue');
    if (tab === 'completed') return base.filter((f) => f.status === 'Completed');
    return base;
  }, [followUps, branchId, tab]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const lead = leads.find((l) => l.id === form.leadId);
    if (!lead) return toast.error('Select a valid lead.');
    const ref = await nextReference('followUp');
    const now = new Date().toISOString();
    await db.followUps.add({
      id: uid('fup'),
      referenceNumber: ref,
      branchId: lead.branchId,
      entityType: 'Lead',
      entityId: lead.id,
      customerId: lead.customerId,
      customerName: lead.customerName,
      relatedRef: lead.referenceNumber,
      assignedEmployeeId: lead.assignedConsultantId,
      followUpDate: form.followUpDate,
      followUpTime: form.followUpTime,
      category: form.category,
      discussionNotes: form.discussionNotes || 'Local simulated follow-up note.',
      nextAction: form.nextAction || 'Review quotation with customer',
      priority: form.priority,
      status: form.followUpDate === toISODate() ? 'Due' : 'Scheduled',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Follow-up ${ref} scheduled (local demo record).`);
    setModalOpen(false);
  };

  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const columns: ColumnDef<FollowUp>[] = [
    { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Customer', cell: ({ getValue }) => <span className="font-medium">{String(getValue())}</span> },
    { accessorKey: 'relatedRef', header: 'Related', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    {
      id: 'when',
      header: 'Scheduled',
      cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.followUpDate)} {row.original.followUpTime}</span>,
    },
    { accessorKey: 'assignedEmployeeId', header: 'Assigned To', cell: ({ row }) => empName(row.original.assignedEmployeeId) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      enableSorting: false,
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button
            size="sm"
            variant="outline"
            onClick={async (e) => {
              e.stopPropagation();
              await db.followUps.update(row.original.id, { status: 'Completed', updatedAt: new Date().toISOString() });
              toast.success('Simulated follow-up marked completed.');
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
        title="Follow-ups & Communication Activity"
        subtitle="Record simulated phone, WhatsApp, email, and office visit notes. No external messages are sent."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" /> Schedule Follow-up
          </Button>
        }
      />

      <Tabs
        activeTab={tab}
        onChange={(id) => setTab(id as typeof tab)}
        tabs={[
          { id: 'all', label: 'All', count: followUps.length },
          { id: 'due', label: 'Due Today', count: followUps.filter((f) => f.status === 'Due').length },
          { id: 'overdue', label: 'Overdue', count: followUps.filter((f) => f.status === 'Overdue').length },
          { id: 'completed', label: 'Completed', count: followUps.filter((f) => f.status === 'Completed').length },
        ]}
      />

      <DataTable data={scoped} columns={columns} searchPlaceholder="Search follow-ups..." />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Schedule Simulated Follow-up">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <Label>Lead *</Label>
            <Select value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })}>
              {leads.slice(0, 60).map((l) => (
                <option key={l.id} value={l.id}>{l.referenceNumber} — {l.customerName} ({l.destinationInterest})</option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Date</Label>
              <Input type="date" value={form.followUpDate} onChange={(e) => setForm({ ...form, followUpDate: e.target.value })} />
            </div>
            <div>
              <Label>Time</Label>
              <Input type="time" value={form.followUpTime} onChange={(e) => setForm({ ...form, followUpTime: e.target.value })} />
            </div>
            <div>
              <Label>Contact Category</Label>
              <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {FOLLOW_UP_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Priority</Label>
              <Select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
                {PRIORITIES.map((p) => (
                  <option key={p} value={p}>{p}</option>
                ))}
              </Select>
            </div>
          </div>
          <div>
            <Label>Discussion Notes</Label>
            <Textarea rows={2} value={form.discussionNotes} onChange={(e) => setForm({ ...form, discussionNotes: e.target.value })} />
          </div>
          <div>
            <Label>Next Action</Label>
            <Input value={form.nextAction} onChange={(e) => setForm({ ...form, nextAction: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Follow-up</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
