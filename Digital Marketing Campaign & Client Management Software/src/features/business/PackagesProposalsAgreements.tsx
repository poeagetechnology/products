import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { FileDown, CalendarPlus, Check } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity } from '@/database/db';
import type { ClientContact, Proposal, ServiceAgreement, ServicePackage } from '@/types/entities';
import { formatDate, formatINRFromPaise, monthKeyFromISO, todayISO } from '@/utils/format';
import { buildDeliverablePeriodKey } from '@/domain/deliverables';
import { exportTableToPDF } from '@/utils/export';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';

export function ClientContactsPage() {
  const contacts = useLiveQuery(() => db.clientContacts.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const columns: ColumnDef<ClientContact, unknown>[] = [
    { accessorKey: 'name', header: 'Contact Name', cell: ({ row }) => <span className="font-semibold">{row.original.name}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'role', header: 'Approval Role', cell: ({ row }) => <StatusBadge status={row.original.role} /> },
    { accessorKey: 'email', header: 'Email' },
    { accessorKey: 'preferredMethod', header: 'Method' },
    {
      accessorKey: 'isPrimary',
      header: 'Primary',
      cell: ({ row }) => (row.original.isPrimary ? <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold text-[12px]"><Check className="h-3.5 w-3.5" />Yes</span> : 'No'),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Client Contacts" description="Authorized client contacts responsible for creative approvals, ad coordination and billing." badge={`${contacts.length} Contacts`} />
      <DataTable data={contacts} columns={columns} searchPlaceholder="Search contacts..." exportFilename="poeage-client-contacts" />
    </div>
  );
}

export function ServicePackagesPage() {
  const packages = useLiveQuery(() => db.servicePackages.toArray(), []) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Packages"
        description="Editable agency commercial packages. Agency service fees are always kept separate from client-funded advertising budgets."
        badge="Illustrative Catalogue"
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {packages.map((pkg: ServicePackage) => (
          <div key={pkg.id} className="rounded-xl border border-border bg-card p-5 shadow-sm flex flex-col justify-between gap-4">
            <div>
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-heading text-lg font-bold text-foreground">{pkg.name}</h3>
                <StatusBadge status={pkg.active ? 'Active' : 'Inactive'} />
              </div>
              <p className="text-[12px] text-muted-foreground mt-0.5">{pkg.serviceCategory} • {pkg.durationMonths} mo duration</p>
              <div className="mt-3 flex items-baseline gap-1">
                <span className="font-metric text-2xl font-bold text-primary">{formatINRFromPaise(pkg.monthlyFeePaise)}</span>
                <span className="text-[12px] text-muted-foreground">/ month (Agency Fee)</span>
              </div>
              <ul className="mt-3 space-y-1.5 text-[12.5px] text-foreground">
                <li>• <strong>{pkg.monthlyPosterAllowance}</strong> original posters / month</li>
                <li>• <strong>{pkg.monthlyReelAllowance}</strong> reels / short videos / month</li>
                <li>• <strong>{pkg.monthlyCaptionAllowance}</strong> captions &amp; copy items</li>
                <li>• <strong>{pkg.revisionAllowance}</strong> revision rounds per deliverable</li>
                <li>• Ad management: <strong>{pkg.adManagementIncluded ? 'Included (spend separate)' : 'Not included'}</strong></li>
              </ul>
              <div className="mt-3 flex flex-wrap gap-1">
                {pkg.supportedPlatforms.map((pl) => (
                  <span key={pl} className="rounded bg-secondary px-2 py-0.5 text-[10.5px] font-medium">{pl}</span>
                ))}
              </div>
            </div>
            <p className="text-[11px] text-muted-foreground border-t border-border pt-2.5">
              Exclusions: {pkg.exclusions}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProposalsPage() {
  const proposals = useLiveQuery(() => db.proposals.toArray(), []) ?? [];

  const handleExportPDF = (p: Proposal) => {
    exportTableToPDF({
      title: `Proposal ${p.ref} — ${p.prospectName}`,
      subtitle: 'Illustrative marketing proposal — outcomes are not guaranteed. Powered by Poeage.',
      headers: ['Field', 'Value'],
      rows: [
        ['Reference', p.ref],
        ['Title', p.title],
        ['Service Scope', p.serviceScope],
        ['Duration', `${p.durationMonths} months`],
        ['Monthly Agency Fee', formatINRFromPaise(p.monthlyAgencyFeePaise)],
        ['Proposed Ad Budget (Separate)', formatINRFromPaise(p.proposedAdBudgetPaise)],
        ['Revision Policy', p.revisionPolicy],
        ['Payment Terms', p.paymentTerms],
        ['Valid Until', formatDate(p.validUntil)],
        ['Status', p.status],
      ],
      filename: `proposal-${p.ref}`,
    });
    toast.success(`Downloaded PDF for ${p.ref}`);
  };

  const columns: ColumnDef<Proposal, unknown>[] = [
    { accessorKey: 'ref', header: 'Ref', cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span> },
    { accessorKey: 'title', header: 'Proposal Title', cell: ({ row }) => <span className="font-semibold">{row.original.title}</span> },
    { accessorKey: 'durationMonths', header: 'Duration', cell: ({ row }) => `${row.original.durationMonths} mo` },
    { accessorKey: 'monthlyAgencyFeePaise', header: 'Agency Fee/mo', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.monthlyAgencyFeePaise)}</span> },
    { accessorKey: 'proposedAdBudgetPaise', header: 'Est. Ad Budget', cell: ({ row }) => <span className="font-metric text-[#0E998B]">{formatINRFromPaise(row.original.proposedAdBudgetPaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'pdf',
      header: 'Document',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleExportPDF(row.original);
          }}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] font-medium hover:bg-secondary"
        >
          <FileDown className="h-3.5 w-3.5 text-primary" />
          PDF
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Proposals & Quotations"
        description="Build and export client proposals. Agency fees and proposed advertising budgets are clearly separated with no guaranteed outcomes."
        badge={`${proposals.length} Proposals`}
      />
      <DataTable data={proposals} columns={columns} searchPlaceholder="Search proposals..." exportFilename="poeage-proposals" />
    </div>
  );
}

export function AgreementsPage() {
  const agreements = useLiveQuery(() => db.serviceAgreements.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const handleGeneratePeriod = async (agr: ServiceAgreement) => {
    const period = monthKeyFromISO(todayISO());
    const periodKey = buildDeliverablePeriodKey(agr.id, period);
    const exists = await db.monthlyDeliverablePeriods.where('periodKey').equals(periodKey).first();
    if (exists) {
      toast.info(`Allowance period for ${period} already exists for ${agr.ref}.`);
      return;
    }
    const now = new Date().toISOString();
    await db.monthlyDeliverablePeriods.add({
      id: crypto.randomUUID(),
      periodKey,
      clientId: agr.clientId,
      agreementId: agr.id,
      period,
      contractedPosters: agr.packageSnapshot.monthlyPosterAllowance,
      contractedReels: agr.packageSnapshot.monthlyReelAllowance,
      contractedCaptions: agr.packageSnapshot.monthlyCaptionAllowance,
      completedPosters: 0,
      completedReels: 0,
      completedCaptions: 0,
      platformPlacements: 0,
      additionalApproved: 0,
      revisionsUsed: 0,
      revisionAllowance: agr.packageSnapshot.revisionAllowance,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      module: 'Agreements',
      recordRef: agr.ref,
      action: 'Period Generated',
      description: `Generated monthly deliverable period ${period}.`,
    });
    toast.success(`Generated ${period} allowance period`);
  };

  const columns: ColumnDef<ServiceAgreement, unknown>[] = [
    { accessorKey: 'ref', header: 'Agreement', cell: ({ row }) => <span className="font-mono text-[12px] font-semibold text-primary">{row.original.ref}</span> },
    { accessorKey: 'clientId', header: 'Client', cell: ({ row }) => clients.find((c) => c.id === row.original.clientId)?.businessName ?? '—' },
    { accessorKey: 'packageSnapshot', header: 'Package Snapshot', cell: ({ row }) => row.original.packageSnapshot.name },
    { accessorKey: 'agencyFeePaise', header: 'Agency Fee', cell: ({ row }) => <span className="font-metric">{formatINRFromPaise(row.original.agencyFeePaise)}/mo</span> },
    { accessorKey: 'endDate', header: 'Ends', cell: ({ row }) => formatDate(row.original.endDate) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'gen',
      header: 'Allowance',
      enableSorting: false,
      cell: ({ row }) => (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            void handleGeneratePeriod(row.original);
          }}
          className="inline-flex h-7 items-center gap-1 rounded-md border border-border px-2 text-[11.5px] font-medium hover:bg-secondary"
        >
          <CalendarPlus className="h-3.5 w-3.5 text-[#0E998B]" />
          Generate Period
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Agreements"
        description="Preserved package snapshots, billing frequencies, and renewal dates. Generate monthly deliverable allowance periods without duplication."
        badge={`${agreements.length} Agreements`}
      />
      <DataTable data={agreements} columns={columns} searchPlaceholder="Search agreements..." exportFilename="poeage-agreements" />
    </div>
  );
}
