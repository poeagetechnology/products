import { useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { ArrowLeft } from 'lucide-react';
import { db } from '@/database/db';
import { aggregatePerformance, calculateBudgetPacing } from '@/domain/campaignAnalytics';
import type { Campaign, PerformanceSnapshot } from '@/types/entities';
import { formatCompactNumber, formatDate, formatINRFromPaise, formatPercent, formatRatio } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { EmptyState } from '@/components/common/EmptyState';

export function CampaignsPage({ title = 'Campaigns' }: { title?: string }) {
  const navigate = useNavigate();
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const snapshots = useLiveQuery(() => db.performanceSnapshots.where('reportingLevel').equals('campaign').toArray(), []) ?? [];

  const spendByCamp = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of snapshots) {
      map.set(s.campaignId, (map.get(s.campaignId) ?? 0) + s.spendPaise);
    }
    return map;
  }, [snapshots]);

  const columns: ColumnDef<Campaign, unknown>[] = [
    { accessorKey: 'ref', header: 'Campaign ID', cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span> },
    {
      accessorKey: 'name',
      header: 'Campaign',
      cell: ({ row }) => (
        <div>
          <div className="font-semibold">{row.original.name}</div>
          <div className="text-[11px] text-muted-foreground">{clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—'}</div>
        </div>
      ),
    },
    { accessorKey: 'objective', header: 'Objective' },
    { accessorKey: 'channel', header: 'Channel' },
    { accessorKey: 'approvedBudgetPaise', header: 'Approved Budget', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.approvedBudgetPaise)}</span> },
    {
      id: 'recordedSpend',
      header: 'Recorded Spend',
      cell: ({ row }) => <span className="font-metric text-[#EB6C72]">{formatINRFromPaise(spendByCamp.get(row.original.id) ?? 0)}</span>,
    },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Simulated campaign portfolio records — no real advertising accounts are connected and no ads are launched."
        badge={`${campaigns.length} Campaigns`}
      />
      <DataTable
        data={campaigns}
        columns={columns}
        searchPlaceholder="Search campaigns..."
        exportFilename="poeage-campaigns"
        onRowClick={(c) => navigate(`/campaigns/${c.id}`)}
      />
    </div>
  );
}

export function CampaignDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const [campaign, snaps, adGroups, ads, deliverables, campLeads] = await Promise.all([
      db.campaigns.get(id),
      db.performanceSnapshots.where('campaignId').equals(id).toArray(),
      db.adGroups.where('campaignId').equals(id).toArray(),
      db.advertisements.where('campaignId').equals(id).toArray(),
      db.creativeDeliverables.where('campaignId').equals(id).toArray(),
      db.campaignLeadRecords.where('campaignId').equals(id).toArray(),
    ]);
    const client = campaign ? await db.clients.get(campaign.clientId) : undefined;
    return { campaign, client, snaps, adGroups, ads, deliverables, campLeads };
  }, [id]);

  if (bundle === undefined) return <div className="h-40 rounded-xl bg-card animate-pulse" />;
  if (!bundle || !bundle.campaign) {
    return (
      <EmptyState
        title="Campaign not found"
        action={<button type="button" onClick={() => navigate('/campaigns')} className="h-9 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground">Back to Campaigns</button>}
      />
    );
  }

  const { campaign, client, snaps, adGroups, ads, deliverables, campLeads } = bundle;
  const perf = aggregatePerformance(snaps, 'campaign');
  const pacing = calculateBudgetPacing(campaign.approvedBudgetPaise, perf.spendPaise, campaign.startDate, campaign.endDate);

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => navigate('/campaigns')} className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to Campaigns
      </button>

      <PageHeader
        title={campaign.name}
        description={`${campaign.ref} • ${client?.businessName ?? ''} • ${campaign.channel} • ${campaign.objective} • ${formatDate(campaign.startDate)} → ${formatDate(campaign.endDate)}`}
        badge={campaign.status}
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'Impressions', val: formatCompactNumber(perf.impressions) },
          { label: 'Clicks', val: formatCompactNumber(perf.clicks) },
          { label: 'CTR', val: formatPercent(perf.ctr) },
          { label: 'CPC', val: perf.cpcPaise !== null ? formatINRFromPaise(perf.cpcPaise, true) : 'N/A' },
          { label: 'CPM', val: perf.cpmPaise !== null ? formatINRFromPaise(perf.cpmPaise, true) : 'N/A' },
          { label: 'Leads', val: String(perf.leads) },
          { label: 'CPL', val: perf.cplPaise !== null ? formatINRFromPaise(perf.cplPaise) : 'N/A' },
          { label: 'ROAS', val: formatRatio(perf.roas) },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10.5px] font-semibold text-muted-foreground">{m.label}</div>
            <div className="font-metric text-base font-bold mt-0.5">{m.val}</div>
          </div>
        ))}
      </div>

      {/* Budget Pacing Strip */}
      <div className="rounded-xl border border-border bg-card p-4 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-heading font-bold">Budget Pacing ({pacing.utilizationPercent.toFixed(1)}% utilized)</div>
          <StatusBadge status={pacing.status} />
        </div>
        <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${Math.min(100, pacing.utilizationPercent)}%`,
              backgroundColor: pacing.utilizationPercent > 100 ? '#DC2626' : '#6944B3',
            }}
          />
        </div>
        <div className="flex flex-wrap justify-between text-[12px] text-muted-foreground font-metric">
          <span>Recorded: {formatINRFromPaise(pacing.recordedSpendPaise)}</span>
          <span>Planned to date: {formatINRFromPaise(pacing.plannedSpendToDatePaise)}</span>
          <span>Approved Budget: {formatINRFromPaise(pacing.approvedBudgetPaise)}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h3 className="font-heading font-bold">Ad Groups ({adGroups.length}) &amp; Ads ({ads.length})</h3>
          {adGroups.length === 0 ? (
            <p className="text-[13px] text-muted-foreground">No ad groups configured for this campaign.</p>
          ) : (
            adGroups.map((g) => (
              <div key={g.id} className="rounded-lg border border-border p-3 text-[12.5px]">
                <div className="flex justify-between items-center">
                  <span className="font-semibold">{g.name}</span>
                  <StatusBadge status={g.status} />
                </div>
                <div className="text-muted-foreground mt-0.5">
                  Allocated: <span className="font-metric">{formatINRFromPaise(g.budgetPaise)}</span> • Placements: {g.placements.join(', ')}
                </div>
              </div>
            ))
          )}
        </div>
        <div className="rounded-xl border border-border bg-card p-4 space-y-2">
          <h3 className="font-heading font-bold">Linked Creatives ({deliverables.length}) &amp; Leads ({campLeads.length})</h3>
          {deliverables.slice(0, 5).map((d) => (
            <div key={d.id} className="flex items-center justify-between rounded-lg border border-border p-2.5 text-[12.5px]">
              <span className="truncate font-medium">{d.title}</span>
              <StatusBadge status={d.status} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function PerformancePage() {
  const [level, setLevel] = useState<'campaign' | 'ad_group' | 'advertisement'>('campaign');
  const snapshots = useLiveQuery(() => db.performanceSnapshots.toArray(), []) ?? [];
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const scoped = useMemo(() => snapshots.filter((s) => s.reportingLevel === level), [snapshots, level]);
  const agg = useMemo(() => aggregatePerformance(snapshots, level), [snapshots, level]);

  const columns: ColumnDef<PerformanceSnapshot, unknown>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
    { accessorKey: 'campaignId', header: 'Campaign', cell: ({ row }) => campaigns.find((c) => c.id === row.original.campaignId)?.name ?? '—' },
    { accessorKey: 'channel', header: 'Channel' },
    { accessorKey: 'impressions', header: 'Impr.', cell: ({ row }) => <span className="font-metric">{formatCompactNumber(row.original.impressions)}</span> },
    { accessorKey: 'clicks', header: 'Clicks', cell: ({ row }) => <span className="font-metric">{row.original.clicks}</span> },
    { accessorKey: 'leads', header: 'Leads', cell: ({ row }) => <span className="font-metric">{row.original.leads}</span> },
    { accessorKey: 'conversions', header: 'Conv.', cell: ({ row }) => <span className="font-metric">{row.original.conversions}</span> },
    { accessorKey: 'spendPaise', header: 'Spend', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.spendPaise)}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Advertisement Performance"
        description="Transparent campaign performance records. Strictly scoped to one reporting level so overlapping rows are never double-counted. Zero denominators render as N/A."
        badge="Simulated Dataset"
        actions={
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value as 'campaign' | 'ad_group' | 'advertisement')}
            className="h-8 rounded-md border border-input bg-card px-2.5 text-[12px]"
          >
            <option value="campaign">Level: Campaign</option>
            <option value="ad_group">Level: Ad Group</option>
            <option value="advertisement">Level: Advertisement</option>
          </select>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'Impressions', val: formatCompactNumber(agg.impressions) },
          { label: 'Clicks', val: formatCompactNumber(agg.clicks) },
          { label: 'CTR (weighted)', val: formatPercent(agg.ctr) },
          { label: 'CPC', val: agg.cpcPaise !== null ? formatINRFromPaise(agg.cpcPaise, true) : 'N/A' },
          { label: 'CPM', val: agg.cpmPaise !== null ? formatINRFromPaise(agg.cpmPaise, true) : 'N/A' },
          { label: 'CPL', val: agg.cplPaise !== null ? formatINRFromPaise(agg.cplPaise) : 'N/A' },
          { label: 'CPA', val: agg.cpaPaise !== null ? formatINRFromPaise(agg.cpaPaise) : 'N/A' },
          { label: 'ROAS', val: formatRatio(agg.roas) },
        ].map((m) => (
          <div key={m.label} className="rounded-xl border border-border bg-card p-3">
            <div className="text-[10.5px] font-semibold text-muted-foreground">{m.label}</div>
            <div className="font-metric text-base font-bold mt-0.5">{m.val}</div>
          </div>
        ))}
      </div>

      <DataTable data={scoped} columns={columns} searchPlaceholder="Search performance snapshots..." exportFilename="poeage-ad-performance" />
    </div>
  );
}

export function BudgetPacingPage() {
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const snapshots = useLiveQuery(() => db.performanceSnapshots.where('reportingLevel').equals('campaign').toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const rows = useMemo(() => {
    return campaigns.map((c) => {
      const spendPaise = snapshots.filter((s) => s.campaignId === c.id).reduce((s, r) => s + r.spendPaise, 0);
      const pacing = calculateBudgetPacing(c.approvedBudgetPaise, spendPaise, c.startDate, c.endDate);
      return { campaign: c, clientName: clients.find((cl) => cl.id === c.clientId)?.businessName ?? '—', pacing };
    });
  }, [campaigns, snapshots, clients]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Budget Pacing"
        description="Compare approved media budgets against planned spend to date and recorded actual spend. Projected spend is an illustrative linear estimate."
        badge="No Live Ad Spend"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        {rows.map(({ campaign, clientName, pacing }) => (
          <div key={campaign.id} className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="font-semibold text-foreground truncate">{campaign.name}</div>
                <div className="text-[11.5px] text-muted-foreground">{clientName} • {campaign.channel}</div>
              </div>
              <StatusBadge status={pacing.status} />
            </div>
            <div className="h-2.5 w-full rounded-full bg-secondary overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{
                  width: `${Math.min(100, pacing.utilizationPercent)}%`,
                  backgroundColor: pacing.utilizationPercent > 100 ? '#DC2626' : pacing.utilizationPercent > 80 ? '#B45309' : '#0E998B',
                }}
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-[11.5px] font-metric">
              <div><span className="block text-[10px] font-sans text-muted-foreground">Approved</span>{formatINRFromPaise(pacing.approvedBudgetPaise)}</div>
              <div><span className="block text-[10px] font-sans text-muted-foreground">Recorded</span>{formatINRFromPaise(pacing.recordedSpendPaise)}</div>
              <div><span className="block text-[10px] font-sans text-muted-foreground">Utilization</span>{pacing.utilizationPercent.toFixed(1)}%</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
