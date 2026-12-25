import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { formatINR } from '@/utils/currency';
import { formatDate } from '@/utils/format';
import { DataTable } from '@/components/tables/DataTable';
import { Card, PageHeader, StatusBadge } from '@/components/common/ui';

export function CSRPartnersPage() {
  const rows = useLiveQuery(() => db.csrPartners.filter((p) => !p.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="CSR Partners" subtitle="Corporate social responsibility partnerships & pipeline (demo records)" />
      <DataTable
        data={rows}
        exportTitle="CSR Partners"
        exportHeaders={['Ref', 'Company', 'Industry', 'Contact', 'Commitment', 'Status']}
        exportRow={(p) => [p.ref, p.companyName, p.industry, p.contactPerson, formatINR(p.annualCommitmentPaise), p.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'companyName', header: 'Company Name' },
          { accessorKey: 'industry', header: 'Industry' },
          { accessorKey: 'contactPerson', header: 'Contact Person' },
          { accessorKey: 'annualCommitmentPaise', header: 'Annual Commitment', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function CSRProjectsPage() {
  const rows = useLiveQuery(() => db.csrProjects.filter((p) => !p.archived).toArray(), [], []);
  const partners = useLiveQuery(() => db.csrPartners.toArray(), [], []);
  const partnerMap = useMemo(() => new Map(partners.map((p) => [p.id, p.companyName])), [partners]);
  return (
    <div className="space-y-4">
      <PageHeader title="CSR Projects" subtitle="Milestone-based corporate funded community projects" />
      <DataTable
        data={rows}
        exportTitle="CSR Projects"
        exportHeaders={['Ref', 'Title', 'Partner', 'Approved', 'Received', 'Status']}
        exportRow={(p) => [p.ref, p.title, partnerMap.get(p.partnerId) ?? '', formatINR(p.approvedFundingPaise), formatINR(p.receivedFundingPaise), p.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Project Title' },
          { id: 'partner', header: 'Partner', accessorFn: (p) => partnerMap.get(p.partnerId) ?? '' },
          { accessorKey: 'approvedFundingPaise', header: 'Approved', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'receivedFundingPaise', header: 'Received', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'reportingSchedule', header: 'Reporting' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function GrantsPage({ mode = 'approved' }: { mode?: 'applications' | 'approved' | 'utilization' | 'reporting' }) {
  const grants = useLiveQuery(() => db.grants.filter((g) => !g.archived).toArray(), [], []);
  const rows =
    mode === 'applications'
      ? grants.filter((g) => ['Identified', 'Application Draft', 'Submitted Record', 'Under Review'].includes(g.status))
      : mode === 'reporting'
        ? grants.filter((g) => ['Active', 'Reporting Due', 'Completed'].includes(g.status))
        : grants;

  const titleMap = {
    applications: 'Grant Applications',
    approved: 'Approved Grants',
    utilization: 'Grant Utilization',
    reporting: 'Grant Reporting Deadlines',
  };

  if (mode === 'utilization') {
    return (
      <div className="space-y-4">
        <PageHeader title="Grant Utilization" subtitle="Tracking received vs approved grant funds & restriction adherence" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {grants.map((g) => {
            const pct = g.approvedAmountPaise > 0 ? Math.round((g.receivedAmountPaise / g.approvedAmountPaise) * 100) : 0;
            return (
              <Card key={g.id} className="p-4">
                <div className="flex justify-between gap-2">
                  <span className="font-mono text-xs text-[var(--text-secondary)]">{g.ref}</span>
                  <StatusBadge status={g.status} />
                </div>
                <h3 className="mt-2 font-heading text-sm font-bold">{g.title}</h3>
                <p className="text-xs text-[var(--text-secondary)]">{g.fundingOrg}</p>
                <div className="mt-3">
                  <div className="flex justify-between text-xs font-semibold tabular-nums">
                    <span>Received: {formatINR(g.receivedAmountPaise)}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-1 h-2 rounded-full bg-[var(--surface-elevated)]">
                    <div className="h-full rounded-full bg-[#115E59] dark:bg-teal-400" style={{ width: `${Math.min(100, pct)}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] text-[var(--text-secondary)] tabular-nums">
                    Approved: {formatINR(g.approvedAmountPaise)}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader title={titleMap[mode]} subtitle="Commitments are never counted as received funding until receipt is confirmed" />
      <DataTable
        data={rows}
        exportTitle={titleMap[mode]}
        exportHeaders={['Ref', 'Title', 'Funder', 'Requested', 'Approved', 'Received', 'Deadline', 'Status']}
        exportRow={(g) => [g.ref, g.title, g.fundingOrg, formatINR(g.requestedAmountPaise), formatINR(g.approvedAmountPaise), formatINR(g.receivedAmountPaise), g.reportingDeadline, g.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'title', header: 'Grant Title' },
          { accessorKey: 'fundingOrg', header: 'Funding Organization' },
          { accessorKey: 'approvedAmountPaise', header: 'Approved', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'receivedAmountPaise', header: 'Received', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'reportingDeadline', header: 'Reporting Due', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
