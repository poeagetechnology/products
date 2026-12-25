import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { calculateCostPerAdmission, calculateCostPerLead } from '@/services/business.service';
import { formatINR } from '@/utils/format';
import type { MarketingCampaign } from '@/types/entities';

export function MarketingPage() {
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const enquiries = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];

  const rows = useMemo(() => {
    return campaigns.map((c) => {
      const leads = enquiries.filter((e) => e.campaignId === c.id);
      const admitted = leads.filter((e) => e.stage === 'Admission Confirmed').length;
      const cpl = calculateCostPerLead(c.actualSpendPaise, leads.length);
      const cpa = calculateCostPerAdmission(c.actualSpendPaise, admitted);
      return { ...c, leadCount: leads.length, admitted, cpl, cpa };
    });
  }, [campaigns, enquiries]);

  const columns = useMemo<ColumnDef<any, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Campaign' },
      { accessorKey: 'channel', header: 'Channel' },
      { accessorKey: 'actualSpendPaise', header: 'Actual Spend', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { accessorKey: 'leadCount', header: 'Leads' },
      { accessorKey: 'admitted', header: 'Admissions' },
      { accessorKey: 'cpl', header: 'Cost/Lead', cell: ({ getValue }) => <span className="font-num">{getValue() !== null ? formatINR(getValue()) : 'N/A'}</span> },
      { accessorKey: 'cpa', header: 'Cost/Admit', cell: ({ getValue }) => <span className="font-num">{getValue() !== null ? formatINR(getValue()) : 'N/A'}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    ],
    []
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Marketing Campaigns & ROI" description="Campaign spend attribution, cost per lead (CPL), and cost per admission (CPA). No live ad-account integration." />
      <DataTable data={rows} columns={columns} exportTitle="Marketing ROI Report" exportFilename="poeage-marketing" />
    </div>
  );
}
