import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CopyCheck, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { db, nextRef } from '@/database/db';
import { PageHeader } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Modal, FormField, inputCls, btnPrimary, btnSecondary } from '@/components/ui/Modal';
import { uuid } from '@/utils/format';
import type { EventTemplate } from '@/types/erp';

export function EventTemplatesPage() {
  const templates = useLiveQuery(() => db.eventTemplates.toArray(), []) ?? [];
  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const [selected, setSelected] = useState<EventTemplate | null>(null);
  const [targetEventId, setTargetEventId] = useState('');

  const applyTemplate = async () => {
    if (!selected || !targetEventId) return;
    const evt = events.find((e) => e.id === targetEventId);
    if (!evt) return;
    const evtDate = new Date(evt.startDate).getTime();
    const now = new Date().toISOString();

    for (const t of selected.defaultTasks) {
      const refNumber = await nextRef('TSK', false);
      const due = new Date(evtDate - t.daysBeforeEvent * 86400000).toISOString();
      await db.eventTasks.add({
        id: uuid(),
        refNumber,
        eventId: evt.id,
        title: t.title,
        phase: t.phase,
        category: t.category,
        assignedToId: evt.eventManagerId,
        supportingIds: [],
        startDate: now,
        dueDate: due,
        estimatedHours: t.estimatedHours,
        priority: t.priority,
        progress: 0,
        dependencyIds: [],
        subtasks: [],
        status: 'To Do',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Template Engine',
        updatedBy: 'Template Engine',
        branchId: evt.branchId,
      });
    }

    for (const m of selected.defaultMilestones) {
      const due = new Date(evtDate - m.daysBeforeEvent * 86400000).toISOString();
      await db.eventMilestones.add({
        id: uuid(),
        eventId: evt.id,
        title: m.title,
        phase: 'Detailed Planning',
        startDate: now,
        dueDate: due,
        ownerId: evt.eventManagerId,
        priority: m.priority,
        dependencyIds: [],
        status: 'Not Started',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Template Engine',
        updatedBy: 'Template Engine',
        branchId: evt.branchId,
      });
    }

    toast.success(`Applied "${selected.name}" — generated ${selected.defaultTasks.length} tasks and ${selected.defaultMilestones.length} milestones.`);
    setSelected(null);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Event Templates"
        description="Reusable planning blueprints. Applying a template generates independent tasks & milestones anchored to the selected event date."
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
        {templates.map((tpl) => (
          <div key={tpl.id} className="flex flex-col justify-between rounded-card border border-border bg-card p-4 shadow-card">
            <div>
              <div className="flex items-start justify-between gap-2">
                <CopyCheck className="h-5 w-5 text-primary" />
                <StatusBadge status={tpl.status} />
              </div>
              <h3 className="mt-2 font-heading text-base font-semibold text-foreground">{tpl.name}</h3>
              <p className="text-[11px] font-medium text-primary">{tpl.category}</p>
              <p className="mt-1.5 text-xs text-muted-foreground">{tpl.description}</p>
              <div className="mt-3 flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
                <span className="rounded bg-secondary px-2 py-0.5">{tpl.defaultTasks.length} Tasks</span>
                <span className="rounded bg-secondary px-2 py-0.5">{tpl.defaultMilestones.length} Milestones</span>
                <span className="rounded bg-secondary px-2 py-0.5">{tpl.crewRoles.length} Crew Roles</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelected(tpl);
                setTargetEventId(events[0]?.id || '');
              }}
              className={`mt-4 w-full ${btnSecondary}`}
            >
              <Sparkles className="h-3.5 w-3.5 text-primary" /> Apply to Event
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={`Apply Template: ${selected?.name ?? ''}`}
        description="Creates independent task and milestone records calculated from the target event date."
        footer={
          <>
            <button type="button" onClick={() => setSelected(null)} className={btnSecondary}>Cancel</button>
            <button type="button" onClick={applyTemplate} className={btnPrimary}>Generate Tasks & Milestones</button>
          </>
        }
      >
        <FormField label="Target Event" required>
          <select className={inputCls} value={targetEventId} onChange={(e) => setTargetEventId(e.target.value)}>
            {events.map((e) => <option key={e.id} value={e.id}>{e.refNumber} — {e.name}</option>)}
          </select>
        </FormField>
      </Modal>
    </div>
  );
}
