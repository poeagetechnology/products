import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight, ChevronLeft, TrendingUp, Target, Percent, IndianRupee } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, KpiCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { calculatePipelineForecast } from '@/domain/calculations/finance';
import { formatDate, formatINR, formatINRCompact } from '@/utils/format';
import type { PipelineStage } from '@/types/erp';

const STAGES: PipelineStage[] = [
  'New',
  'Requirement Discussion',
  'Proposal Preparation',
  'Quotation Sent',
  'Negotiation',
  'Approved',
  'Won',
];

const DEFAULT_PROBS: Record<PipelineStage, number> = {
  New: 10,
  'Requirement Discussion': 25,
  'Proposal Preparation': 40,
  'Quotation Sent': 55,
  Negotiation: 75,
  Approved: 90,
  Won: 100,
};

export function SalesPipelinePage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const settings = useLiveQuery(() => db.settings.get('default'), []);
  const probs = settings?.stageProbabilities ?? DEFAULT_PROBS;

  const forecast = useMemo(() => calculatePipelineForecast(leads, probs), [leads, probs]);

  const moveStage = async (leadId: string, nextStage: PipelineStage) => {
    const newStatus = nextStage === 'Won' ? 'Converted' : nextStage === 'Approved' ? 'Client Approved' : nextStage === 'Quotation Sent' ? 'Quotation Sent' : nextStage === 'Negotiation' ? 'Negotiation' : 'Requirement Collected';
    await db.leads.update(leadId, { pipelineStage: nextStage, status: newStatus, updatedAt: new Date().toISOString() });
    toast.success(`Moved opportunity to ${nextStage}`);
  };

  const activeLeads = leads.filter((l) => !['Lost', 'Archived'].includes(l.status));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Pipeline"
        description="Weighted opportunity board. Pipeline value is forecast only and never treated as actual revenue."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Total Pipeline Value" value={formatINRCompact(forecast.totalPipelinePaise)} icon={IndianRupee} tone="indigo" />
        <KpiCard label="Weighted Forecast" value={formatINRCompact(forecast.weightedForecastPaise)} icon={TrendingUp} tone="violet" />
        <KpiCard label="Conversion Rate" value={`${forecast.conversionRate}%`} icon={Percent} tone="success" />
        <KpiCard label="Avg Opportunity Value" value={formatINRCompact(forecast.avgOpportunityPaise)} icon={Target} tone="warning" />
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((stage, stageIdx) => {
          const cards = activeLeads.filter((l) => l.pipelineStage === stage);
          const stageSum = cards.reduce((s, c) => s + c.estimatedValuePaise, 0);
          return (
            <div key={stage} className="flex w-[275px] shrink-0 flex-col rounded-card border border-border bg-secondary/40">
              <div className="border-b border-border px-3 py-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{stage}</span>
                  <span className="rounded-full bg-card px-2 py-0.5 text-[10px] font-bold text-muted-foreground border border-border">
                    {cards.length} · {probs[stage]}%
                  </span>
                </div>
                <div className="mt-1 text-[11px] font-medium tabular-nums text-primary">{formatINRCompact(stageSum)}</div>
              </div>

              <div className="flex-1 space-y-2 p-2 max-h-[60vh] overflow-y-auto">
                {cards.length === 0 ? (
                  <p className="py-6 text-center text-[11px] text-muted-foreground">No opportunities</p>
                ) : (
                  cards.map((card) => (
                    <div key={card.id} className="rounded-lg border border-border bg-card p-3 shadow-sm">
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono text-[10px] text-muted-foreground">{card.refNumber}</span>
                        <StatusBadge status={card.priority} showIcon={false} />
                      </div>
                      <h4 className="mt-1 text-xs font-semibold text-foreground line-clamp-1">{card.organization}</h4>
                      <p className="text-[11px] text-muted-foreground line-clamp-1">{card.eventType} · {formatDate(card.preferredDate)}</p>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs font-bold tabular-nums text-foreground">{formatINR(card.estimatedValuePaise)}</span>
                        <div className="flex items-center gap-1">
                          {stageIdx > 0 && (
                            <button
                              type="button"
                              onClick={() => moveStage(card.id, STAGES[stageIdx - 1])}
                              title={`Move back to ${STAGES[stageIdx - 1]}`}
                              aria-label={`Move back to ${STAGES[stageIdx - 1]}`}
                              className="rounded border border-border p-1 hover:bg-secondary"
                            >
                              <ChevronLeft className="h-3 w-3" />
                            </button>
                          )}
                          {stageIdx < STAGES.length - 1 && (
                            <button
                              type="button"
                              onClick={() => moveStage(card.id, STAGES[stageIdx + 1])}
                              title={`Advance to ${STAGES[stageIdx + 1]}`}
                              aria-label={`Advance to ${STAGES[stageIdx + 1]}`}
                              className="rounded border border-primary/40 bg-primary/10 p-1 text-primary hover:bg-primary/20"
                            >
                              <ChevronRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
