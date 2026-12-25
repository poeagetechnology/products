import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import type { Lead } from '@/types/entities';
import { formatINRFromPaise, formatShortDate } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';

const STAGES: Lead['stage'][] = [
  'New Opportunity',
  'Discovery',
  'Marketing Requirements Recorded',
  'Proposal Preparation',
  'Proposal Issued',
  'Negotiation',
  'Won',
  'Lost',
];

export function SalesPipelinePage() {
  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];

  const openLeads = leads.filter((l) => l.stage !== 'Won' && l.stage !== 'Lost');
  const openValuePaise = openLeads.reduce((s, l) => s + l.proposedMonthlyBudgetPaise, 0);
  const wonCount = leads.filter((l) => l.stage === 'Won').length;
  const closedCount = wonCount + leads.filter((l) => l.stage === 'Lost').length;
  const winRate = closedCount > 0 ? Math.round((wonCount / closedCount) * 100) : 0;

  const moveStage = async (lead: Lead, newStage: Lead['stage']) => {
    const newStatus: Lead['status'] =
      newStage === 'Won' ? 'Won' : newStage === 'Lost' ? 'Lost' : lead.status;
    await db.leads.update(lead.id, {
      stage: newStage,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    });
    await logActivity({
      module: 'Sales Pipeline',
      recordRef: lead.ref,
      action: 'Stage Changed',
      description: `Moved ${lead.businessName} to "${newStage}".`,
    });
    toast.success(`${lead.businessName} moved to ${newStage}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Sales Pipeline"
        description="Track prospective monthly retainers by stage. Pipeline estimates are strictly separate from signed agreements and invoiced agency revenue."
        badge="Pipeline Estimate"
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-[11.5px] font-semibold text-muted-foreground">Open Opportunities</div>
          <div className="font-metric text-2xl font-bold mt-1">{openLeads.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-[11.5px] font-semibold text-muted-foreground">Est. Monthly Pipeline Value</div>
          <div className="font-metric text-2xl font-bold mt-1 text-primary">{formatINRFromPaise(openValuePaise)}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-4">
          <div className="text-[11.5px] font-semibold text-muted-foreground">Recorded Win Rate</div>
          <div className="font-metric text-2xl font-bold mt-1 text-emerald-600">{winRate}%</div>
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-3">
        {STAGES.map((stage) => {
          const items = leads.filter((l) => l.stage === stage);
          const sum = items.reduce((s, l) => s + l.proposedMonthlyBudgetPaise, 0);
          return (
            <div
              key={stage}
              className="w-[265px] flex-shrink-0 rounded-xl border border-border bg-secondary/40 flex flex-col max-h-[68vh]"
            >
              <div className="border-b border-border px-3 py-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-bold text-foreground truncate">{stage}</span>
                  <span className="rounded-full bg-card px-1.5 py-0.5 text-[10px] font-semibold tabular-nums border border-border">
                    {items.length}
                  </span>
                </div>
                <div className="text-[11px] font-metric text-muted-foreground mt-0.5">
                  {formatINRFromPaise(sum)}/mo
                </div>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {items.map((lead) => (
                  <div key={lead.id} className="rounded-lg border border-border bg-card p-2.5 shadow-sm space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10.5px] text-primary font-semibold">{lead.ref}</span>
                      <span className="text-[10.5px] text-muted-foreground">{lead.probability}%</span>
                    </div>
                    <div className="text-[12.5px] font-semibold text-foreground">{lead.businessName}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{lead.requiredService}</div>
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-metric font-semibold text-foreground">{formatINRFromPaise(lead.proposedMonthlyBudgetPaise)}</span>
                      <span className="text-muted-foreground">{formatShortDate(lead.nextFollowUpDate)}</span>
                    </div>
                    <select
                      aria-label={`Move ${lead.businessName} stage`}
                      value={lead.stage}
                      onChange={(e) => void moveStage(lead, e.target.value as Lead['stage'])}
                      className="mt-1 h-7 w-full rounded border border-input bg-background px-1.5 text-[11px]"
                    >
                      {STAGES.map((st) => (
                        <option key={st} value={st}>{st}</option>
                      ))}
                    </select>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
