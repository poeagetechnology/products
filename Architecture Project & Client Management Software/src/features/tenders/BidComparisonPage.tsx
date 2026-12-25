import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle } from 'lucide-react';
import { db } from '@/database/db';
import { Badge, Card, KPICard, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR, formatINRCompact } from '@/utils/format';

export const BidComparisonPage: React.FC = () => {
  const tenders = useLiveQuery(() => db.tenderPackages.toArray(), []) ?? [];
  const allBids = useLiveQuery(() => db.contractorBids.toArray(), []) ?? [];
  const [selectedTenderId, setSelectedTenderId] = useState<string>('');

  const tender = tenders.find((t) => t.id === selectedTenderId) ?? tenders[0];
  const bids = useMemo(
    () => (tender ? allBids.filter((b) => b.tenderId === tender.id) : []),
    [tender, allBids],
  );

  const lowestNormalized = bids.length > 0 ? Math.min(...bids.map((b) => b.normalizedAmount)) : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Contractor Bid Comparison"
        subtitle="Normalized commercial & technical evaluation. Incomplete bids are explicitly flagged — never silently treated as cheaper equivalent bids."
        badge="Tender Assistance"
        actions={
          <Select
            value={tender?.id ?? ''}
            onChange={(e) => setSelectedTenderId(e.target.value)}
            className="h-8 text-xs w-64"
          >
            {tenders.map((t) => (
              <option key={t.id} value={t.id}>
                {t.tenderRef} — {t.projectName}
              </option>
            ))}
          </Select>
        }
      />

      {tender && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <KPICard label="Estimated Package Value" value={formatINRCompact(tender.estimatedValue)} sublabel={tender.workCategory} accent="navy" />
          <KPICard label="Bids Received" value={bids.length} sublabel={`Of ${tender.invitedContractorsCount} invited`} accent="info" />
          <KPICard label="Lowest Normalized Bid" value={formatINRCompact(lowestNormalized)} sublabel="Adjusted for flagged exclusions" accent="success" />
          <KPICard label="Package Status" value={tender.status} sublabel={tender.recommendedContractor ?? 'Evaluation pending'} accent="terracotta" />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {bids.map((b) => {
          const isLowest = b.normalizedAmount === lowestNormalized;
          const combinedScore = Math.round(b.technicalScore * 0.5 + b.commercialScore * 0.5);
          return (
            <Card key={b.id} className={`p-4 space-y-3 ${isLowest ? 'border-[#36775e] border-2' : ''}`}>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <Badge variant="mono">{b.bidRef}</Badge>
                  <h3 className="text-sm font-semibold mt-1">{b.contractorName}</h3>
                </div>
                {isLowest && <Badge variant="accent">Lowest Norm.</Badge>}
              </div>

              <div className="space-y-1.5 text-xs border-t border-b border-[var(--border)] py-2.5">
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Quoted Amount</span><span className="font-mono-tech">{formatINR(b.quotedAmount)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Discount</span><span className="font-mono-tech">{formatINR(b.discount)}</span></div>
                <div className="flex justify-between font-semibold"><span>Normalized Amount</span><span className="font-mono-tech">{formatINR(b.normalizedAmount)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Proposed Duration</span><span>{b.proposedDurationMonths} months</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Technical Score</span><span className="font-mono-tech">{b.technicalScore}/100</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Commercial Score</span><span className="font-mono-tech">{b.commercialScore}/100</span></div>
                <div className="flex justify-between font-bold pt-1"><span>Weighted Evaluation</span><span className="font-mono-tech text-[#b85c38]">{combinedScore}/100</span></div>
              </div>

              {b.missingItemsCount > 0 ? (
                <div className="flex items-start gap-2 rounded bg-amber-500/10 border border-amber-500/30 p-2 text-[11px] text-amber-800 dark:text-amber-300">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                  <span>{b.missingItemsCount} missing BOQ item(s) flagged — normalization adjustment applied.</span>
                </div>
              ) : (
                <p className="text-[11px] text-[var(--text-secondary)]">{b.deviations}</p>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
};
