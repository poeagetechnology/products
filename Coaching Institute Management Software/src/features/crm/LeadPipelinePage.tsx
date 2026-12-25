import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { DndContext, type DragEndEvent, useDraggable, useDroppable } from '@dnd-kit/core';
import { toast } from 'sonner';
import { ArrowRight, Kanban, Table as TableIcon } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { calculateLeadConversionRate } from '@/services/business.service';
import { formatPercent } from '@/utils/format';
import { makeId } from '@/utils/id';
import type { Enquiry, PipelineStage } from '@/types/entities';

const PIPELINE_STAGES: PipelineStage[] = [
  'New Enquiry',
  'Contacted',
  'Counselling Scheduled',
  'Demo Class Scheduled',
  'Interested',
  'Fee Discussion',
  'Registration Pending',
  'Admission Confirmed',
  'Lost',
];

function LeadCard({ enq, courseName, onAdmit }: { enq: Enquiry; courseName: string; onAdmit: () => void }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: enq.id });
  const style = transform ? { transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`, zIndex: 40 } : undefined;
  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`cursor-grab rounded-lg border border-[var(--border-color)] bg-[var(--surface)] p-2.5 shadow-sm active:cursor-grabbing ${isDragging ? 'opacity-75 ring-2 ring-[var(--primary)]' : ''}`}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="font-num text-[10px] font-semibold text-[var(--primary)]">{enq.enquiryNo}</span>
        <StatusBadge status={enq.priority} />
      </div>
      <div className="mt-1 text-xs font-semibold text-[var(--text-primary)]">{enq.studentName}</div>
      <div className="mt-0.5 truncate text-[11px] text-[var(--text-secondary)]">{courseName}</div>
      <div className="mt-2 flex items-center justify-between text-[10px] text-[var(--text-secondary)]">
        <span>{enq.assignedCounsellor.split(' ')[0]}</span>
        {enq.stage === 'Registration Pending' && (
          <button
            type="button"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onAdmit();
            }}
            className="inline-flex cursor-pointer items-center gap-0.5 font-semibold text-emerald-600 hover:underline"
          >
            Admit <ArrowRight className="h-2.5 w-2.5" />
          </button>
        )}
      </div>
    </div>
  );
}

function StageColumn({ stage, children, count }: { stage: PipelineStage; children: React.ReactNode; count: number }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  return (
    <div
      ref={setNodeRef}
      className={`flex w-64 shrink-0 flex-col rounded-xl border bg-[var(--bg)]/60 p-2.5 transition-colors ${
        isOver ? 'border-[var(--primary)] bg-[var(--primary)]/5' : 'border-[var(--border-color)]'
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between px-1">
        <span className="truncate text-xs font-bold text-[var(--text-primary)]">{stage}</span>
        <span className="font-num rounded-full bg-[var(--surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
          {count}
        </span>
      </div>
      <div className="flex flex-1 flex-col gap-2 overflow-y-auto max-h-[60vh]">{children}</div>
    </div>
  );
}

export function LeadPipelinePage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const navigate = useNavigate();
  const [view, setView] = useState<'kanban' | 'table'>('kanban');

  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const courses = useLiveQuery(() => db.courses.toArray(), []) ?? [];

  const scoped = useMemo(
    () => enquiries.filter((e) => branchId === 'all' || e.branchId === branchId),
    [enquiries, branchId]
  );

  const confirmed = scoped.filter((e) => e.stage === 'Admission Confirmed').length;
  const conversionRate = calculateLeadConversionRate(confirmed, scoped.length);

  const onDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;
    const enqId = String(active.id);
    const targetStage = String(over.id) as PipelineStage;
    const enq = enquiries.find((e) => e.id === enqId);
    if (!enq || enq.stage === targetStage) return;

    if (targetStage === 'Admission Confirmed') {
      toast.info('Complete student admission form to confirm this lead.');
      navigate(`/students/new?enquiryId=${enq.id}`);
      return;
    }

    const now = new Date().toISOString();
    await db.enquiries.update(enq.id, {
      stage: targetStage,
      status: targetStage === 'Lost' ? 'Lost' : 'Open',
      updatedAt: now,
    });
    await db.leadStageHistory.put({
      id: makeId('lsh'),
      createdAt: now,
      updatedAt: now,
      createdBy: 'demo-admin',
      updatedBy: 'demo-admin',
      enquiryId: enq.id,
      fromStage: enq.stage,
      toStage: targetStage,
      changedBy: 'Demo User',
    });
    toast.success(`Moved ${enq.studentName} to ${targetStage}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Lead Pipeline CRM"
        description={`Cohort Conversion Rate: ${formatPercent(conversionRate)} (${confirmed} confirmed / ${scoped.length} leads). Drag cards between stages.`}
        actions={
          <div className="flex gap-1.5">
            <Button variant={view === 'kanban' ? 'primary' : 'outline'} size="sm" onClick={() => setView('kanban')}>
              <Kanban className="h-3.5 w-3.5" /> Kanban
            </Button>
            <Button variant={view === 'table' ? 'primary' : 'outline'} size="sm" onClick={() => setView('table')}>
              <TableIcon className="h-3.5 w-3.5" /> Table
            </Button>
          </div>
        }
      />

      {view === 'kanban' ? (
        <DndContext onDragEnd={onDragEnd}>
          <div className="flex gap-3 overflow-x-auto pb-4">
            {PIPELINE_STAGES.map((stage) => {
              const items = scoped.filter((e) => e.stage === stage);
              return (
                <StageColumn key={stage} stage={stage} count={items.length}>
                  {items.slice(0, 20).map((enq) => (
                    <LeadCard
                      key={enq.id}
                      enq={enq}
                      courseName={courses.find((c) => c.id === enq.courseId)?.name ?? '—'}
                      onAdmit={() => navigate(`/students/new?enquiryId=${enq.id}`)}
                    />
                  ))}
                </StageColumn>
              );
            })}
          </div>
        </DndContext>
      ) : (
        <div className="card-surface overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/70">
              <tr>
                <th className="px-3.5 py-2.5">Enquiry</th>
                <th className="px-3.5 py-2.5">Student</th>
                <th className="px-3.5 py-2.5">Course</th>
                <th className="px-3.5 py-2.5">Counsellor</th>
                <th className="px-3.5 py-2.5">Probability</th>
                <th className="px-3.5 py-2.5">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-color)]">
              {scoped.map((e) => (
                <tr key={e.id} className="hover:bg-[var(--bg)]/50">
                  <td className="font-num px-3.5 py-2.5 font-semibold text-[var(--primary)]">{e.enquiryNo}</td>
                  <td className="px-3.5 py-2.5 font-medium">{e.studentName}</td>
                  <td className="px-3.5 py-2.5">{courses.find((c) => c.id === e.courseId)?.name ?? '—'}</td>
                  <td className="px-3.5 py-2.5">{e.assignedCounsellor}</td>
                  <td className="font-num px-3.5 py-2.5">{e.probability}%</td>
                  <td className="px-3.5 py-2.5"><StatusBadge status={e.stage} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
