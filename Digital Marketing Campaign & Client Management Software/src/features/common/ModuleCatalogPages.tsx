import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { formatDate, formatDurationMinutes, formatINRFromPaise } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';

export function BrandProfilesPage() {
  const profiles = useLiveQuery(() => db.brandProfiles.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Client Brand Profiles" description="Dedicated visual brand kits kept independent of the permanent Poeage product identity." badge={`${profiles.length} Brand Kits`} />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {profiles.map((bp) => (
          <div key={bp.id} className="rounded-xl border border-border bg-card overflow-hidden shadow-sm">
            <div className="h-14 flex items-center justify-between px-4 text-white font-heading font-bold" style={{ backgroundColor: bp.primaryColor }}>
              <span className="truncate">{bp.displayName}</span>
              <span className="h-5 w-5 rounded-full border-2 border-white" style={{ backgroundColor: bp.secondaryColor }} />
            </div>
            <div className="p-4 space-y-1.5 text-[12.5px]">
              <div className="font-medium">{bp.industry} • {bp.brandTone}</div>
              <div className="text-muted-foreground">{bp.typography} • {bp.preferredLanguage}</div>
              <div className="text-[11.5px] text-primary font-semibold">CTA: "{bp.ctaWording}"</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function MonthlyDeliverablesPage() {
  const periods = useLiveQuery(() => db.monthlyDeliverablePeriods.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const columns: ColumnDef<(typeof periods)[number], unknown>[] = [
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => <span className="font-semibold">{clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—'}</span> },
    { accessorKey: 'period', header: 'Period' },
    { id: 'posters', header: 'Original Posters', cell: ({ row }) => <span className="font-metric">{row.original.completedPosters} / {row.original.contractedPosters}</span> },
    { id: 'reels', header: 'Original Reels', cell: ({ row }) => <span className="font-metric">{row.original.completedReels} / {row.original.contractedReels}</span> },
    { id: 'captions', header: 'Captions', cell: ({ row }) => <span className="font-metric">{row.original.completedCaptions} / {row.original.contractedCaptions}</span> },
    { accessorKey: 'platformPlacements', header: 'Placements', cell: ({ row }) => <span className="font-metric text-[#0E998B]">{row.original.platformPlacements}</span> },
    { id: 'revs', header: 'Revisions', cell: ({ row }) => <span className="font-metric">{row.original.revisionsUsed} / {row.original.revisionAllowance}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Monthly Deliverables" description="Tracks original creative deliverables strictly separately from multi-platform publishing placements." badge="Anti-Double-Count" />
      <DataTable data={periods} columns={columns} searchPlaceholder="Search deliverable periods..." exportFilename="poeage-monthly-deliverables" />
    </div>
  );
}

export function MarketingBriefsPage() {
  const rows = useLiveQuery(() => db.marketingBriefs.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const columns: ColumnDef<(typeof rows)[number], unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-[12px] text-primary font-semibold">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Brief Title', cell: ({ row }) => <span className="font-semibold">{row.original.title}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—' },
    { accessorKey: 'objective', header: 'Objective' },
    { accessorKey: 'budgetPaise', header: 'Budget', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.budgetPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Marketing Briefs" description="Structured campaign discovery briefs preserving approved version history." />
      <DataTable data={rows} columns={columns} exportFilename="poeage-marketing-briefs" />
    </div>
  );
}

export function StrategyPage() {
  const rows = useLiveQuery(() => db.marketingStrategies.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Marketing Strategy" description="Configurable client strategy documentation. Targets are planning assumptions, not guaranteed outcomes." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {rows.map((s) => (
          <div key={s.id} className="rounded-xl border border-border bg-card p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-heading font-bold">{s.title}</h3>
              <StatusBadge status={s.status} />
            </div>
            <div className="text-[12px] text-muted-foreground">{clients.find((c) => c.id === s.clientId)?.businessName ?? '—'}</div>
            <p className="text-[12.5px]"><strong>Objectives:</strong> {s.businessObjectives}</p>
            <p className="text-[12.5px]"><strong>Journey:</strong> {s.customerJourney}</p>
            <p className="text-[11.5px] text-muted-foreground">{s.risksAndAssumptions}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function GenericTableModule({
  title,
  description,
  badge,
  tableKey,
}: {
  title: string;
  description: string;
  badge?: string;
  tableKey:
    | 'audiencePlans'
    | 'contentIdeas'
    | 'creativeBriefs'
    | 'revisions'
    | 'adGroups'
    | 'advertisements'
    | 'campaignExperiments'
    | 'campaignLeadRecords'
    | 'conversionEvents'
    | 'organicSocial'
    | 'seoProjects'
    | 'keywords'
    | 'websiteAnalytics'
    | 'emailPlans'
    | 'influencers'
    | 'tasks'
    | 'employees'
    | 'resourceAllocations'
    | 'timesheets'
    | 'attendance'
    | 'clientReports'
    | 'clientSupportRequests'
    | 'adSpendLedger'
    | 'agencyExpenses'
    | 'vendors'
    | 'vendorPayments';
}) {
  const rows = useLiveQuery(
    async () => (await db.table(tableKey).toArray()) as Record<string, unknown>[],
    [tableKey],
  ) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];

  const sample = rows[0] ?? {};
  const keys = Object.keys(sample)
    .filter((k) => !['id', 'createdAt', 'updatedAt', 'description', 'notes', 'bodyDraft', 'scriptText', 'caption', 'hashtags', 'eventKey', 'scopeKey', 'billingPeriodKey', 'periodKey', 'previewColor', 'avatarColor'].includes(k))
    .slice(0, 7);

  const columns: ColumnDef<Record<string, unknown>, unknown>[] = keys.map((k) => ({
    accessorKey: k,
    header: k.replace(/Paise$/, '').replace(/Id$/, '').replace(/([A-Z])/g, ' $1').trim(),
    cell: ({ row }) => {
      const val = row.original[k];
      if (val === null || val === undefined) return <span className="text-muted-foreground">Not Recorded</span>;
      if (k === 'clientId') return clients.find((c) => c.id === val)?.businessName ?? '—';
      if (k.endsWith('ToId') || k === 'employeeId' || k === 'ownerId' || k === 'assignedExecutiveId' || k === 'assignedManagerId' || k === 'assignedCreatorId' || k === 'assignedWriterId') {
        return employees.find((e) => e.id === val)?.name ?? '—';
      }
      if (k.endsWith('Paise') && typeof val === 'number') return <span className="font-metric">{formatINRFromPaise(val)}</span>;
      if (k.endsWith('Minutes') && typeof val === 'number') return <span className="font-metric">{formatDurationMinutes(val)}</span>;
      if (k === 'status' || k === 'publishingStatus') return <StatusBadge status={String(val)} />;
      if (k.includes('Date') && typeof val === 'string') return <span className="tabular-nums text-[12px]">{formatDate(val)}</span>;
      if (k === 'ref') return <span className="font-mono text-[12px] font-semibold text-primary">{String(val)}</span>;
      if (Array.isArray(val)) return val.slice(0, 3).join(', ');
      if (typeof val === 'boolean') return val ? 'Yes' : 'No';
      return <span className="truncate max-w-[220px] inline-block align-bottom">{String(val)}</span>;
    },
  }));

  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} badge={badge ?? `${rows.length} Records`} />
      <DataTable data={rows} columns={columns} searchPlaceholder={`Search ${title.toLowerCase()}...`} exportFilename={`poeage-${tableKey}`} />
    </div>
  );
}
