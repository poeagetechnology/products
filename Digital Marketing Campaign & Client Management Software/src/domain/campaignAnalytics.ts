import type { PerformanceSnapshot } from '@/types/entities';

export interface AggregatedMetrics {
  impressions: number;
  clicks: number;
  linkClicks: number;
  videoViews: number;
  engagements: number;
  leads: number;
  conversions: number;
  attributedValuePaise: number;
  spendPaise: number;
  /** CTR (%) = clicks / impressions * 100 */
  ctr: number | null;
  /** CPC (paise) = spend / clicks */
  cpcPaise: number | null;
  /** CPM (paise) = spend / impressions * 1000 */
  cpmPaise: number | null;
  /** CPL (paise) = spend / leads */
  cplPaise: number | null;
  /** CPA (paise) = spend / conversions */
  cpaPaise: number | null;
  /** Conversion Rate (%) = conversions / clicks * 100 */
  clickConversionRate: number | null;
  /** Lead-to-Conversion Rate (%) = conversions / leads * 100 */
  leadConversionRate: number | null;
  /** ROAS = attributedValue / spend */
  roas: number | null;
  /**
   * Reach is intentionally NOT summed across different channels/campaigns
   * without deduplication. Returned only when a single scope is provided.
   */
  reach: number | null;
  frequency: number | null;
  reportingLevel: 'campaign' | 'ad_group' | 'advertisement';
  recordCount: number;
}

export function safeDivide(numerator: number, denominator: number): number | null {
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || denominator <= 0) {
    return null;
  }
  return numerator / denominator;
}

/**
 * Filter strictly to ONE reporting level so campaign totals are never
 * double-counted with overlapping ad_group or advertisement rows.
 */
export function filterByReportingLevel(
  snapshots: PerformanceSnapshot[],
  level: 'campaign' | 'ad_group' | 'advertisement' = 'campaign',
): PerformanceSnapshot[] {
  return snapshots.filter((s) => s.reportingLevel === level);
}

/**
 * Aggregate metrics from raw numerators and denominators (weighted rates,
 * never averages of individual percentages).
 */
export function aggregatePerformance(
  snapshots: PerformanceSnapshot[],
  level: 'campaign' | 'ad_group' | 'advertisement' = 'campaign',
): AggregatedMetrics {
  const scoped = filterByReportingLevel(snapshots, level);

  let impressions = 0;
  let clicks = 0;
  let linkClicks = 0;
  let videoViews = 0;
  let engagements = 0;
  let leads = 0;
  let conversions = 0;
  let attributedValuePaise = 0;
  let spendPaise = 0;

  const uniqueCampaignChannel = new Set<string>();
  let singleScopeReach = 0;

  for (const s of scoped) {
    impressions += Math.max(0, s.impressions);
    clicks += Math.max(0, s.clicks);
    linkClicks += Math.max(0, s.linkClicks);
    videoViews += Math.max(0, s.videoViews);
    engagements += Math.max(0, s.engagements);
    leads += Math.max(0, s.leads);
    conversions += Math.max(0, s.conversions);
    attributedValuePaise += Math.max(0, s.attributedValuePaise);
    spendPaise += Math.max(0, s.spendPaise);
    uniqueCampaignChannel.add(`${s.campaignId}|${s.channel}`);
    singleScopeReach += Math.max(0, s.reach);
  }

  // Reach & frequency are only meaningful for a single campaign+channel scope
  const hasSingleReachScope = uniqueCampaignChannel.size === 1 && scoped.length === 1;
  const reach = hasSingleReachScope ? singleScopeReach : null;
  const frequency = hasSingleReachScope && reach && reach > 0 ? safeDivide(impressions, reach) : null;

  const ctrRaw = safeDivide(clicks, impressions);
  const ctr = ctrRaw !== null ? ctrRaw * 100 : null;

  const cpcPaise = safeDivide(spendPaise, clicks);
  const cpmRaw = safeDivide(spendPaise, impressions);
  const cpmPaise = cpmRaw !== null ? cpmRaw * 1000 : null;
  const cplPaise = safeDivide(spendPaise, leads);
  const cpaPaise = safeDivide(spendPaise, conversions);

  const clickConvRaw = safeDivide(conversions, clicks);
  const clickConversionRate = clickConvRaw !== null ? clickConvRaw * 100 : null;

  const leadConvRaw = safeDivide(conversions, leads);
  const leadConversionRate = leadConvRaw !== null ? leadConvRaw * 100 : null;

  const roas = safeDivide(attributedValuePaise, spendPaise);

  return {
    impressions,
    clicks,
    linkClicks,
    videoViews,
    engagements,
    leads,
    conversions,
    attributedValuePaise,
    spendPaise,
    ctr,
    cpcPaise,
    cpmPaise,
    cplPaise,
    cpaPaise,
    clickConversionRate,
    leadConversionRate,
    roas,
    reach,
    frequency,
    reportingLevel: level,
    recordCount: scoped.length,
  };
}

export function buildPerformanceScopeKey(
  level: 'campaign' | 'ad_group' | 'advertisement',
  entityId: string,
  date: string,
  channel: string,
): string {
  return `${level}|${entityId}|${date}|${channel.toLowerCase().trim()}`;
}

export interface BudgetPacingResult {
  approvedBudgetPaise: number;
  recordedSpendPaise: number;
  plannedSpendToDatePaise: number;
  remainingBudgetPaise: number;
  variancePaise: number; // positive = over plan, negative = under plan
  utilizationPercent: number;
  totalDays: number;
  elapsedDays: number;
  remainingDays: number;
  avgDailySpendPaise: number;
  illustrativeProjectedFinalPaise: number;
  status: 'On Track' | 'Over Pacing' | 'Under Pacing' | 'Over Budget' | 'Completed';
}

export function calculateBudgetPacing(
  approvedBudgetPaise: number,
  recordedSpendPaise: number,
  startDateISO: string,
  endDateISO: string,
  asOfDateISO: string = new Date().toISOString().slice(0, 10),
): BudgetPacingResult {
  const start = new Date(startDateISO).getTime();
  const end = new Date(endDateISO).getTime();
  const asOf = new Date(asOfDateISO).getTime();
  const msPerDay = 86_400_000;

  const totalDays = Math.max(1, Math.round((end - start) / msPerDay) + 1);
  const rawElapsed = Math.round((asOf - start) / msPerDay) + 1;
  const elapsedDays = Math.max(0, Math.min(totalDays, rawElapsed));
  const remainingDays = Math.max(0, totalDays - elapsedDays);

  const plannedSpendToDatePaise = Math.round((approvedBudgetPaise * elapsedDays) / totalDays);
  const remainingBudgetPaise = approvedBudgetPaise - recordedSpendPaise;
  const variancePaise = recordedSpendPaise - plannedSpendToDatePaise;
  const utilizationPercent =
    approvedBudgetPaise > 0 ? (recordedSpendPaise / approvedBudgetPaise) * 100 : 0;

  const avgDailySpendPaise = elapsedDays > 0 ? Math.round(recordedSpendPaise / elapsedDays) : 0;
  const illustrativeProjectedFinalPaise =
    elapsedDays > 0 ? Math.round((recordedSpendPaise / elapsedDays) * totalDays) : 0;

  let status: BudgetPacingResult['status'] = 'On Track';
  if (recordedSpendPaise > approvedBudgetPaise) {
    status = 'Over Budget';
  } else if (remainingDays === 0) {
    status = 'Completed';
  } else if (plannedSpendToDatePaise > 0 && variancePaise > plannedSpendToDatePaise * 0.12) {
    status = 'Over Pacing';
  } else if (plannedSpendToDatePaise > 0 && variancePaise < -plannedSpendToDatePaise * 0.2) {
    status = 'Under Pacing';
  }

  return {
    approvedBudgetPaise,
    recordedSpendPaise,
    plannedSpendToDatePaise,
    remainingBudgetPaise,
    variancePaise,
    utilizationPercent,
    totalDays,
    elapsedDays,
    remainingDays,
    avgDailySpendPaise,
    illustrativeProjectedFinalPaise,
    status,
  };
}

export function validateAdGroupBudget(
  parentCampaignBudgetPaise: number,
  existingGroupsBudgetPaise: number,
  newGroupBudgetPaise: number,
): { valid: boolean; remainingPaise: number; message?: string } {
  const remainingPaise = parentCampaignBudgetPaise - existingGroupsBudgetPaise;
  if (newGroupBudgetPaise < 0) {
    return { valid: false, remainingPaise, message: 'Ad group budget cannot be negative.' };
  }
  if (existingGroupsBudgetPaise + newGroupBudgetPaise > parentCampaignBudgetPaise) {
    return {
      valid: false,
      remainingPaise,
      message: 'Combined ad group allocations exceed the approved parent campaign budget.',
    };
  }
  return { valid: true, remainingPaise: remainingPaise - newGroupBudgetPaise };
}
