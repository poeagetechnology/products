import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore, usePermission } from '@/stores/useAppStore';
import { calculateVehicleProfitability } from '@/domain/costing/profitabilityEngine';
import { Card, GradeBadge, PageHeader, StatusBadge } from '@/components/ui/Primitives';
import { daysSince, formatCurrency } from '@/utils/format';

export function CommandCentrePage() {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const canViewCost = usePermission('viewAcquisitionCost');

  const vehicles = useLiveQuery(() => db.vehicles.toArray(), []) || [];
  const sellerEnquiries = useLiveQuery(() => db.sellerEnquiries.toArray(), []) || [];
  const jobs = useLiveQuery(() => db.workshopJobs.toArray(), []) || [];
  const buyerEnquiries = useLiveQuery(() => db.buyerEnquiries.toArray(), []) || [];
  const transfers = useLiveQuery(() => db.ownershipTransfers.toArray(), []) || [];

  const inBranch = <T extends { branchId?: string }>(arr: T[]) =>
    branchId === 'all' ? arr : arr.filter((x) => !x.branchId || x.branchId === branchId);

  const acqQueue = inBranch(sellerEnquiries).filter((e) => !['Acquired', 'Rejected', 'Closed'].includes(e.status)).slice(0, 8);
  const refurbQueue = inBranch(jobs).filter((j) => j.status !== 'Completed' && j.status !== 'Cancelled').slice(0, 8);
  const salesQueue = inBranch(buyerEnquiries).filter((b) => !['Sold', 'Lost'].includes(b.status)).slice(0, 8);
  const deliveryQueue = transfers.filter((t) => t.status !== 'Completed — Demo').slice(0, 8);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Trading Command Centre"
        description="Unified daily operations view across Acquisition, Refurbishment, Sales, and Delivery & Documentation queues."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Acquisition Queue */}
        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wide text-foreground">
              Acquisition Queue
            </h2>
            <span className="text-xs font-mono-id font-bold text-primary">{acqQueue.length}</span>
          </div>
          <div className="space-y-2.5">
            {acqQueue.map((e) => (
              <div
                key={e.id}
                onClick={() => navigate('/acquisition-pipeline')}
                className="rounded-lg border border-border bg-surface-secondary/30 hover:border-primary/40 p-2.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground truncate">{e.brand} {e.model}</span>
                  <span className="font-mono-id text-[10px] text-muted-foreground">{daysSince(e.enquiryDate)}d</span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate">{e.sellerName} • {e.reference}</div>
                <div className="flex items-center justify-between pt-1">
                  <StatusBadge status={e.status} />
                  {canViewCost && <span className="text-[11px] font-semibold tabular-nums">{formatCurrency(e.expectedPrice, true)}</span>}
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Refurbishment Queue */}
        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wide text-foreground">
              Refurbishment Queue
            </h2>
            <span className="text-xs font-mono-id font-bold text-[#B66F2E]">{refurbQueue.length}</span>
          </div>
          <div className="space-y-2.5">
            {refurbQueue.map((j) => (
              <div
                key={j.id}
                onClick={() => navigate('/workshop-jobs')}
                className="rounded-lg border border-border bg-surface-secondary/30 hover:border-primary/40 p-2.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground truncate">{j.vehicleLabel}</span>
                  <span className="font-mono-id text-[10px] text-muted-foreground">{j.stockRef}</span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate">{j.workshopName}</div>
                <div className="flex items-center justify-between pt-1">
                  <StatusBadge status={j.status} />
                  <span className="text-[11px] font-semibold tabular-nums">Est {formatCurrency(j.estimatedCost, true)}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        {/* Sales Pipeline Queue */}
        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wide text-foreground">
              Active Sales Queue
            </h2>
            <span className="text-xs font-mono-id font-bold text-[#3268A8]">{salesQueue.length}</span>
          </div>
          <div className="space-y-2.5">
            {salesQueue.map((b) => {
              const v = vehicles.find((x) => x.id === b.interestedVehicleId);
              const prof = v ? calculateVehicleProfitability(v) : null;
              return (
                <div
                  key={b.id}
                  onClick={() => navigate('/sales-pipeline')}
                  className="rounded-lg border border-border bg-surface-secondary/30 hover:border-primary/40 p-2.5 cursor-pointer transition-colors space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-foreground truncate">{b.buyerName}</span>
                    {v && <GradeBadge grade={v.conditionGrade} />}
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">
                    {b.preferredBrand} {b.preferredModel} • {b.assignedConsultantName}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <StatusBadge status={b.status} />
                    {canViewCost && prof && (
                      <span className="text-[11px] font-semibold text-[#16834D] tabular-nums">
                        +{formatCurrency(prof.grossProfit, true)}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* Delivery & Documentation Queue */}
        <Card className="p-3.5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-border pb-2">
            <h2 className="text-xs font-heading font-bold uppercase tracking-wide text-foreground">
              Docs &amp; Transfers
            </h2>
            <span className="text-xs font-mono-id font-bold text-[#8560B1]">{deliveryQueue.length}</span>
          </div>
          <div className="space-y-2.5">
            {deliveryQueue.map((t) => (
              <div
                key={t.id}
                onClick={() => navigate('/ownership-transfer')}
                className="rounded-lg border border-border bg-surface-secondary/30 hover:border-primary/40 p-2.5 cursor-pointer transition-colors space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground truncate">{t.vehicleLabel}</span>
                  <span className="font-mono-id text-[10px] text-muted-foreground">{t.stockRef}</span>
                </div>
                <div className="text-[11px] text-muted-foreground truncate">Buyer: {t.buyerName}</div>
                <div className="flex items-center justify-between pt-1">
                  <StatusBadge status={t.status} />
                  <span className="text-[10.5px] text-muted-foreground">{t.pendingItems.length} pending</span>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
