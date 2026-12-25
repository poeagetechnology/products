import type { ContentCalendarEntry, CreativeDeliverable, MonthlyDeliverablePeriod } from '@/types/entities';

export interface DeliverableCounts {
  originalPostersCount: number;
  originalReelsCount: number;
  originalCopyCount: number;
  extraChargeableCount: number;
  platformPlacementsCount: number;
}

/**
 * Counts original creative deliverables strictly separately from platform
 * placements (e.g., 1 poster scheduled on Instagram + Facebook = 1 original
 * poster deliverable, 2 platform placements).
 */
export function countOriginalVsPlacements(
  deliverables: CreativeDeliverable[],
  calendarEntries: ContentCalendarEntry[],
): DeliverableCounts {
  let originalPostersCount = 0;
  let originalReelsCount = 0;
  let originalCopyCount = 0;
  let extraChargeableCount = 0;

  for (const d of deliverables) {
    if (d.isChargeableExtra) extraChargeableCount++;
    if (!d.isOriginalDeliverable) continue;
    if (d.kind === 'Reel' || d.kind === 'Short Video') {
      originalReelsCount++;
    } else if (d.kind === 'Copy') {
      originalCopyCount++;
    } else {
      originalPostersCount++;
    }
  }

  const platformPlacementsCount = calendarEntries.filter(
    (e) => e.publishingStatus !== 'Cancelled',
  ).length;

  return {
    originalPostersCount,
    originalReelsCount,
    originalCopyCount,
    extraChargeableCount,
    platformPlacementsCount,
  };
}

export function calculateRemainingAllowance(period: MonthlyDeliverablePeriod) {
  return {
    postersRemaining: Math.max(0, period.contractedPosters - period.completedPosters),
    reelsRemaining: Math.max(0, period.contractedReels - period.completedReels),
    captionsRemaining: Math.max(0, period.contractedCaptions - period.completedCaptions),
    revisionsRemaining: Math.max(0, period.revisionAllowance - period.revisionsUsed),
    totalContracted:
      period.contractedPosters + period.contractedReels + period.contractedCaptions,
    totalCompleted:
      period.completedPosters + period.completedReels + period.completedCaptions,
    utilizationPercent:
      period.contractedPosters + period.contractedReels + period.contractedCaptions > 0
        ? Math.round(
            ((period.completedPosters + period.completedReels + period.completedCaptions) /
              (period.contractedPosters + period.contractedReels + period.contractedCaptions)) *
              100,
          )
        : 0,
  };
}

export function buildDeliverablePeriodKey(agreementId: string, periodYYYYMM: string): string {
  return `${agreementId}|${periodYYYYMM}`;
}
