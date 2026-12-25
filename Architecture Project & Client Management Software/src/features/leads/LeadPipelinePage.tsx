import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PIPELINE_STAGES } from '@/config/constants';
import { calculateWeightedOpportunity } from '@/services/calculations/architecture';
import { logActivity } from '@/services/activity';
import { Badge, Card, KPICard, PageHeader, Select } from '@/components/ui/primitives';
import { formatINRCompact, formatDate } from '@/utils/format';

export const LeadPipelinePage: React.FC = () => {
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const sources = useMemo(
    () => Array.from(new Set(enquiries.map((e) => e.leadSource))),
    [enquiries],
  );

  const filtered = useMemo(
    () =>
      enquiries.filter((e) => sourceFilter === 'ALL' || e.leadSource === sourceFilter),
    [enquiries, sourceFilter],
  );

  const activeLeads = filtered.filter((e) => e.status !== 'Lost' && e.status !== 'Appointed');
  const totalPotential = activeLeads.reduce((a, b) => a + b.estimatedProfessionalFee, 0);
  const weightedForecast = activeLeads.reduce(
    (a, b) => a + calculateWeightedOpportunity(b.estimatedProfessionalFee, b.probability),
    0,
  );
  const wonFees = filtered
    .filter((e) => e.status === 'Appointed')
    .reduce((a, b) => a + b.estimatedProfessionalFee, 0);

  async function moveStage(enquiryId: string, newStageId: string) {
    const enq = enquiries.find((e) => e.id === enquiryId);
    const stageObj = PIPELINE_STAGES.find((s) => s.id === newStageId);
    if (!enq || !stageObj || enq.status === newStageId) return;

    await db.enquiries.update(enquiryId, {
      status: stageObj.id as any,
      probability: stageObj.prob,
      daysInStage: 0,
      updatedAt: new Date().toISOString(),
    });
    await logActivity({
      action: 'Pipeline Moved',
      entityType: 'Enquiry',
      entityId: enquiryId,
      entityRef: enq.enquiryNumber,
      description: `Moved from ${enq.status} to ${stageObj.label} (${stageObj.prob}% probability).`,
    });
    toast.success(`${enq.enquiryNumber} moved to ${stageObj.label}`);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Architectural Lead Pipeline"
        subtitle="Drag cards across stages or use the stage menu. Potential fees are strictly separated from contracted revenue."
        badge="BD Kanban"
        actions={
          <Select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="h-8 text-xs w-44"
          >
            <option value="ALL">All Lead Sources</option>
            {sources.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Active Opportunities" value={activeLeads.length} sublabel="In open pipeline stages" accent="navy" />
        <KPICard label="Potential Fee Value" value={formatINRCompact(totalPotential)} sublabel="Unweighted estimate" accent="info" />
        <KPICard label="Weighted Fee Forecast" value={formatINRCompact(weightedForecast)} sublabel="Fee × stage probability" accent="terracotta" />
        <KPICard label="Appointed Fee Value" value={formatINRCompact(wonFees)} sublabel="Converted appointments" accent="success" />
      </div>

      <div className="overflow-x-auto pb-3">
        <div className="flex gap-3 min-w-max">
          {PIPELINE_STAGES.slice(0, 8).map((stage) => {
            const stageItems = filtered.filter((e) => e.status === stage.id);
            const stageSum = stageItems.reduce((a, b) => a + b.estimatedProfessionalFee, 0);
            return (
              <div
                key={stage.id}
                onDragOver={(e) => e.preventDefault()}
                onDrop={() => {
                  if (draggingId) {
                    moveStage(draggingId, stage.id);
                    setDraggingId(null);
                  }
                }}
                className="w-[260px] shrink-0 rounded-lg border border-[var(--border)] bg-[var(--surface-alt)]/70 flex flex-col max-h-[68vh]"
              >
                <div className="p-2.5 border-b border-[var(--border)] bg-[var(--surface)] rounded-t-lg">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold truncate">{stage.label}</span>
                    <Badge>{stageItems.length}</Badge>
                  </div>
                  <div className="flex items-center justify-between mt-1 text-[10px] text-[var(--text-secondary)]">
                    <span>{formatINRCompact(stageSum)}</span>
                    <span className="font-mono-tech">{stage.prob}% prob</span>
                  </div>
                </div>
                <div className="p-2 space-y-2 overflow-y-auto flex-1">
                  {stageItems.length === 0 ? (
                    <div className="text-center py-6 text-[11px] text-[var(--text-secondary)]">
                      Drop lead here
                    </div>
                  ) : (
                    stageItems.map((lead) => (
                      <Card
                        key={lead.id}
                        draggable
                        onDragStart={() => setDraggingId(lead.id)}
                        className="p-2.5 cursor-grab active:cursor-grabbing hover:border-[#b85c38]/60 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-1.5">
                          <Badge variant="mono">{lead.enquiryNumber}</Badge>
                          <Badge variant="status">{lead.priority}</Badge>
                        </div>
                        <div className="text-xs font-semibold mt-1.5 truncate">{lead.clientName}</div>
                        <div className="text-[11px] text-[var(--text-secondary)] truncate">
                          {lead.buildingType} · {lead.location.split(',')[0]}
                        </div>
                        <div className="mt-2 pt-2 border-t border-[var(--border)] flex items-center justify-between text-[11px]">
                          <span className="font-mono-tech font-semibold text-[#243b53] dark:text-[#a9c5de]">
                            {formatINRCompact(lead.estimatedProfessionalFee)}
                          </span>
                          <span className="text-[var(--text-secondary)]">{lead.daysInStage}d in stage</span>
                        </div>
                        <div className="mt-1.5 flex items-center justify-between gap-1">
                          <span className="text-[10px] text-[var(--text-secondary)] truncate">
                            Next: {formatDate(lead.nextFollowUpDate, 'dd MMM')}
                          </span>
                          <select
                            aria-label={`Move ${lead.enquiryNumber} stage`}
                            value={lead.status}
                            onChange={(e) => moveStage(lead.id, e.target.value)}
                            className="text-[10px] rounded border border-[var(--border)] bg-[var(--surface)] px-1 py-0.5 max-w-[100px]"
                          >
                            {PIPELINE_STAGES.map((ps) => (
                              <option key={ps.id} value={ps.id}>
                                {ps.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </Card>
                    ))
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
