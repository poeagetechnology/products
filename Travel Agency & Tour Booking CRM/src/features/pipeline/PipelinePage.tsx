import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  DndContext,
  PointerSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import { CSS } from '@dnd-kit/utilities';
import { Calendar, MapPin, Users } from 'lucide-react';
import { db } from '@/database/db';
import { logActivity } from '@/domain/services/activityService';
import { LOST_LEAD_REASONS, PIPELINE_STAGES, type PipelineStage } from '@/config/constants';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Input, Label, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCompactINR, formatDate, formatINR } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { Lead } from '@/types/models';
import { toast } from 'sonner';

const LeadCardItem: React.FC<{
  lead: Lead;
  consultantName: string;
  onMoveStage: (lead: Lead, to: PipelineStage) => void;
}> = ({ lead, consultantName, onMoveStage }) => {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: lead.id,
    data: { lead },
  });
  const style = transform ? { transform: CSS.Translate.toString(transform) } : undefined;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`rounded-lg border border-border bg-surface p-3 shadow-sm transition-shadow ${
        isDragging ? 'opacity-70 shadow-elevated z-30' : 'hover:border-primary/40'
      }`}
    >
      <div {...listeners} {...attributes} className="cursor-grab active:cursor-grabbing">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-bold text-primary tabular-nums">{lead.referenceNumber}</span>
          <StatusBadge status={lead.priority} className="text-[10px] px-2 py-0" />
        </div>
        <div className="mt-1 text-sm font-semibold text-foreground truncate">{lead.customerName}</div>
        <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
          <MapPin className="h-3 w-3 shrink-0" />
          <span className="truncate">{lead.destinationInterest}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground tabular-nums">
          <span className="inline-flex items-center gap-1">
            <Users className="h-3 w-3" /> {lead.adults + lead.children} Pax
          </span>
          <span className="font-semibold text-foreground">{formatINR(lead.approxBudget)}</span>
        </div>
        <div className="mt-1.5 flex items-center justify-between text-[10px] text-subtle-foreground">
          <span className="truncate max-w-[115px]">{consultantName}</span>
          <span className="inline-flex items-center gap-0.5 tabular-nums">
            <Calendar className="h-2.5 w-2.5" /> {formatDate(lead.followUpDate, 'dd/MM')}
          </span>
        </div>
      </div>

      {/* Accessible dropdown alternative */}
      <div className="mt-2 pt-2 border-t border-border">
        <select
          aria-label={`Move ${lead.referenceNumber} stage`}
          value={lead.stage}
          onChange={(e) => onMoveStage(lead, e.target.value as PipelineStage)}
          className="h-7 w-full rounded border border-border bg-surface-secondary/50 px-2 text-[11px] text-foreground focus:outline-none focus:border-primary"
        >
          {PIPELINE_STAGES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
};

const PipelineColumn: React.FC<{
  stage: PipelineStage;
  leads: Lead[];
  empName: (id: string) => string;
  onMoveStage: (lead: Lead, to: PipelineStage) => void;
}> = ({ stage, leads, empName, onMoveStage }) => {
  const { setNodeRef, isOver } = useDroppable({ id: stage });
  const totalVal = leads.reduce((s, l) => s + l.approxBudget, 0);

  return (
    <div
      ref={setNodeRef}
      className={`flex w-[262px] shrink-0 flex-col rounded-card border transition-colors ${
        isOver ? 'border-primary bg-primary/5' : 'border-border bg-surface-secondary/40'
      }`}
    >
      <div className="border-b border-border px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="font-heading text-xs font-semibold text-foreground truncate" title={stage}>
            {stage}
          </span>
          <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] font-bold text-primary border border-border tabular-nums">
            {leads.length}
          </span>
        </div>
        <div className="mt-0.5 text-[11px] font-medium text-muted-foreground tabular-nums">
          {formatCompactINR(totalVal)}
        </div>
      </div>
      <div className="flex-1 space-y-2.5 p-2.5 min-h-[180px] max-h-[65vh] overflow-y-auto">
        {leads.map((lead) => (
          <LeadCardItem
            key={lead.id}
            lead={lead}
            consultantName={empName(lead.assignedConsultantId)}
            onMoveStage={onMoveStage}
          />
        ))}
      </div>
    </div>
  );
};

export const PipelinePage: React.FC = () => {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [search, setSearch] = useState('');
  const [consultantFilter, setConsultantFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [lostTarget, setLostTarget] = useState<Lead | null>(null);
  const [lostReason, setLostReason] = useState<string>(LOST_LEAD_REASONS[0]);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const allLeads = useLiveQuery(() => db.leads.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];
  const consultants = employees.filter((e) => e.department === 'Sales');
  const empName = (id: string) => employees.find((e) => e.id === id)?.name || 'Unassigned';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allLeads.filter((l) => {
      if (l.status === 'Archived') return false;
      if (branchId !== 'all' && l.branchId !== branchId) return false;
      if (consultantFilter !== 'all' && l.assignedConsultantId !== consultantFilter) return false;
      if (priorityFilter !== 'all' && l.priority !== priorityFilter) return false;
      if (q && !`${l.referenceNumber} ${l.customerName} ${l.destinationInterest}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [allLeads, branchId, consultantFilter, priorityFilter, search]);

  const executeMove = async (lead: Lead, toStage: PipelineStage, reason?: string) => {
    if (lead.stage === toStage) return;
    if (toStage === 'Lost' && !reason) {
      setLostTarget(lead);
      return;
    }
    const now = new Date().toISOString();
    await db.leads.update(lead.id, {
      stage: toStage,
      lostReason: toStage === 'Lost' ? reason : lead.lostReason,
      status: toStage === 'Lost' ? 'Lost' : toStage === 'Booking Confirmed' ? 'Converted' : 'Active',
      updatedAt: now,
    });
    await db.leadActivities.add({
      id: uid('la'),
      leadId: lead.id,
      type: 'Stage Change',
      description: `Moved from "${lead.stage}" to "${toStage}" (local demo activity).`,
      fromStage: lead.stage,
      toStage,
      performedBy: 'System',
      timestamp: now,
    });
    await logActivity({
      module: 'Pipeline',
      action: 'Stage Moved',
      relatedRef: lead.referenceNumber,
      description: `${lead.referenceNumber}: ${lead.stage} → ${toStage}.`,
      branchId: lead.branchId,
    });
    toast.success(`${lead.referenceNumber} moved to "${toStage}"`);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const leadId = String(event.active.id);
    const overId = event.over?.id as PipelineStage | undefined;
    if (!overId || !PIPELINE_STAGES.includes(overId)) return;
    const lead = allLeads.find((l) => l.id === leadId);
    if (lead) {
      void executeMove(lead, overId);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Sales Pipeline"
        subtitle="Drag & drop leads between stages or use the accessible dropdown selector on each card. Local demonstration state only."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search lead / destination..."
              className="w-48"
            />
            <Select value={consultantFilter} onChange={(e) => setConsultantFilter(e.target.value)} className="w-44">
              <option value="all">All Consultants</option>
              {consultants.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </Select>
            <Select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value)} className="w-32">
              <option value="all">All Priorities</option>
              <option value="High">High</option>
              <option value="Normal">Normal</option>
              <option value="Low">Low</option>
            </Select>
          </div>
        }
      />

      <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
        <div className="flex gap-3 overflow-x-auto pb-4">
          {PIPELINE_STAGES.map((stage) => (
            <PipelineColumn
              key={stage}
              stage={stage}
              leads={filtered.filter((l) => l.stage === stage)}
              empName={empName}
              onMoveStage={(l, to) => void executeMove(l, to)}
            />
          ))}
        </div>
      </DndContext>

      <Modal
        open={Boolean(lostTarget)}
        onClose={() => setLostTarget(null)}
        title={`Reason for marking ${lostTarget?.referenceNumber || ''} Lost`}
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setLostTarget(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={async () => {
                if (lostTarget) {
                  await executeMove(lostTarget, 'Lost', lostReason);
                  setLostTarget(null);
                }
              }}
            >
              Confirm Lost
            </Button>
          </>
        }
      >
        <Label>Lost-Lead Reason</Label>
        <Select value={lostReason} onChange={(e) => setLostReason(e.target.value)}>
          {LOST_LEAD_REASONS.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </Select>
      </Modal>
    </div>
  );
};
