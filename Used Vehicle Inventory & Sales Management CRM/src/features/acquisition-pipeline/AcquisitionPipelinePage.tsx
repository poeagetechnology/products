import { useLiveQuery } from 'dexie-react-hooks';
import { ChevronRight } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { Badge, Card, PageHeader } from '@/components/ui/Primitives';
import { formatCurrency } from '@/utils/format';
import type { SellerEnquiry, SellerEnquiryStatus } from '@/types/models';

const STAGES: SellerEnquiryStatus[] = [
  'New',
  'Contacted',
  'Inspection Scheduled',
  'Inspection Completed',
  'Valuation Prepared',
  'Offer Issued',
  'Negotiation',
  'Accepted',
];

export function AcquisitionPipelinePage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const enquiries = useLiveQuery(() => db.sellerEnquiries.toArray(), []) || [];
  const filtered = branchId === 'all' ? enquiries : enquiries.filter((e) => e.branchId === branchId);

  const advanceStage = async (enq: SellerEnquiry) => {
    const idx = STAGES.indexOf(enq.status);
    if (idx === -1 || idx >= STAGES.length - 1) return;
    const next = STAGES[idx + 1];
    await db.sellerEnquiries.update(enq.id, {
      status: next,
      stageHistory: [...enq.stageHistory, { stage: next, date: new Date().toISOString().slice(0, 10) }],
    });
    toast.success(`${enq.reference} moved to ${next}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Acquisition Pipeline"
        description="Interactive Kanban board tracking seller leads from initial enquiry through accepted purchase offer. Final acquisition requires approval inside Seller Enquiries."
      />

      <div className="flex gap-3 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const items = filtered.filter((e) => e.status === stage);
          return (
            <div
              key={stage}
              className="w-[260px] shrink-0 rounded-lg border border-border bg-surface-secondary/40 flex flex-col max-h-[72vh]"
            >
              <div className="px-3 py-2.5 border-b border-border flex items-center justify-between">
                <span className="text-xs font-heading font-bold text-foreground truncate">{stage}</span>
                <Badge className="bg-card border-border text-foreground">{items.length}</Badge>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {items.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground text-center py-4">Empty</p>
                ) : (
                  items.map((enq) => (
                    <Card key={enq.id} className="p-2.5 space-y-1.5 hover:border-primary/40 transition-colors">
                      <div className="flex items-start justify-between gap-2">
                        <div className="text-xs font-semibold text-foreground leading-snug">
                          {enq.brand} {enq.model} ({enq.manufacturingYear})
                        </div>
                        <span className="text-[10px] font-mono-id text-muted-foreground">{enq.reference}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground truncate">{enq.sellerName} • {enq.city}</div>
                      <div className="flex items-center justify-between pt-1 text-[11px]">
                        <span className="tabular-nums font-medium">{formatCurrency(enq.expectedPrice, true)}</span>
                        {stage !== 'Accepted' && (
                          <button
                            type="button"
                            onClick={() => advanceStage(enq)}
                            className="inline-flex items-center gap-0.5 text-primary hover:underline font-medium"
                          >
                            Next <ChevronRight className="h-3 w-3" />
                          </button>
                        )}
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
  );
}
