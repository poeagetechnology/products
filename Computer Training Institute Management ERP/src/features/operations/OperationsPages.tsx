import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { calculatePlacementRate } from '@/services/business';
import { formatDate, formatINR } from '@/utils/format';
import type {
  CorporateClient,
  InternshipRecord,
  InventoryItem,
  JobOpportunity,
  MarketingCampaign,
  PlacementOffer,
  PurchaseOrder,
  Recruiter,
} from '@/types/models';

export function PlacementsPage() {
  const offers = useLiveQuery(() => db.placementOffers.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const eligibleCount = Math.max(1, students.filter((s) => s.academicStatus === 'Course Completed' || s.academicStatus === 'Alumni' || s.careerStatus !== 'Not Registered').length);
  const rate = calculatePlacementRate(offers, eligibleCount);

  const cols: ColumnDef<PlacementOffer>[] = [
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'companyName', header: 'Company (Fictional)' },
    { key: 'roleTitle', header: 'Role' },
    { key: 'offerDate', header: 'Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.offerDate)}</span> },
    { key: 'packageRef', header: 'Demo Ref' },
    { key: 'stage', header: 'Stage', render: (r) => <StatusBadge status={r.stage} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Placement Drives & Offers"
        subtitle={`Unique placed students rate: ${rate === null ? 'N/A' : `${rate}%`} of ${eligibleCount} eligible cohort (fictional demo records; no employment guarantees).`}
      />
      <DataTable data={offers} columns={cols} exportFilename="poeage-placements" />
    </div>
  );
}

export function RecruitersPage() {
  const [tab, setTab] = useState<'recruiters' | 'jobs'>('recruiters');
  const recruiters = useLiveQuery(() => db.recruiters.toArray(), []) ?? [];
  const jobs = useLiveQuery(() => db.jobs.toArray(), []) ?? [];

  const rCols: ColumnDef<Recruiter>[] = [
    { key: 'companyName', header: 'Company (Demo)' },
    { key: 'industry', header: 'Industry' },
    { key: 'contactPerson', header: 'Contact' },
    { key: 'location', header: 'Location' },
    { key: 'hiresCount', header: 'Recorded Hires', render: (r) => <span className="font-mono-num">{r.hiresCount}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  const jCols: ColumnDef<JobOpportunity>[] = [
    { key: 'roleTitle', header: 'Role' },
    { key: 'companyName', header: 'Company (Demo)' },
    { key: 'employmentType', header: 'Type' },
    { key: 'location', header: 'Location' },
    { key: 'openings', header: 'Openings', render: (r) => <span className="font-mono-num">{r.openings}</span> },
    { key: 'salaryRangeRef', header: 'Demo Range' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Recruiters & Fictional Job Opportunities" subtitle="All seeded companies and listings are fictional demonstration records." />
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab('recruiters')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'recruiters' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>Recruiters ({recruiters.length})</button>
        <button onClick={() => setTab('jobs')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'jobs' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>Jobs ({jobs.length})</button>
      </div>
      {tab === 'recruiters' ? <DataTable data={recruiters} columns={rCols} exportFilename="poeage-recruiters" /> : <DataTable data={jobs} columns={jCols} exportFilename="poeage-jobs" />}
    </div>
  );
}

export function InternshipsPage() {
  const rows = useLiveQuery(() => db.internships.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const cols: ColumnDef<InternshipRecord>[] = [
    { key: 'studentId', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.name ?? r.studentId },
    { key: 'companyName', header: 'Company' },
    { key: 'role', header: 'Role' },
    { key: 'mentorName', header: 'Faculty Mentor' },
    { key: 'startDate', header: 'Start', render: (r) => formatDate(r.startDate) },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Internship Management" subtitle="Track student internships, mentors, and completion evidence." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-internships" />
    </div>
  );
}

export function CorporatePage() {
  const rows = useLiveQuery(() => db.corporateClients.toArray(), []) ?? [];
  const cols: ColumnDef<CorporateClient>[] = [
    { key: 'clientCode', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.clientCode}</span> },
    { key: 'companyName', header: 'Client Company' },
    { key: 'industry', header: 'Industry' },
    { key: 'contactPerson', header: 'Contact' },
    { key: 'programCount', header: 'Programs', render: (r) => <span className="font-mono-num">{r.programCount}</span> },
    { key: 'agreedValuePaise', header: 'Agreed Value', render: (r) => <span className="font-mono-num font-semibold">{formatINR(r.agreedValuePaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Corporate Training Management" subtitle="B2B training clients, proposals, employee cohorts, and fee accounts." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-corporate" />
    </div>
  );
}

export function MarketingPage() {
  const rows = useLiveQuery(() => db.campaigns.toArray(), []) ?? [];
  const cols: ColumnDef<MarketingCampaign>[] = [
    { key: 'code', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.code}</span> },
    { key: 'name', header: 'Campaign' },
    { key: 'channel', header: 'Channel' },
    { key: 'spendPaise', header: 'Spend', render: (r) => <span className="font-mono-num">{formatINR(r.spendPaise)}</span> },
    { key: 'leadsCount', header: 'Leads', render: (r) => <span className="font-mono-num">{r.leadsCount}</span> },
    { key: 'admissionsCount', header: 'Admissions', render: (r) => <span className="font-mono-num">{r.admissionsCount}</span> },
    { key: 'cpl', header: 'CPL', render: (r) => <span className="font-mono-num">{r.leadsCount > 0 ? formatINR(Math.round(r.spendPaise / r.leadsCount)) : 'N/A'}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Marketing Campaigns & Growth" subtitle="Recorded campaign spend, leads, CPL, and attributed admissions." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-campaigns" />
    </div>
  );
}

export function InventoryPage() {
  const rows = useLiveQuery(() => db.inventoryItems.toArray(), []) ?? [];
  const cols: ColumnDef<InventoryItem>[] = [
    { key: 'sku', header: 'SKU', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.sku}</span> },
    { key: 'name', header: 'Item Name' },
    { key: 'category', header: 'Category' },
    { key: 'storageLocation', header: 'Location' },
    { key: 'quantity', header: 'Qty', render: (r) => <span className="font-mono-num font-bold">{r.quantity} {r.unit}</span> },
    { key: 'minStock', header: 'Min', render: (r) => <span className="font-mono-num">{r.minStock}</span> },
    { key: 'unitCostPaise', header: 'Unit Cost', render: (r) => <span className="font-mono-num">{formatINR(r.unitCostPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Hardware & Accessory Inventory" subtitle="Manage spare parts, peripherals, consumables, and printed study materials." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-inventory" />
    </div>
  );
}

export function ProcurementPage() {
  const rows = useLiveQuery(() => db.purchaseOrders.toArray(), []) ?? [];
  const cols: ColumnDef<PurchaseOrder>[] = [
    { key: 'poNo', header: 'PO Number', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.poNo}</span> },
    { key: 'vendorName', header: 'Vendor' },
    { key: 'itemsSummary', header: 'Items' },
    { key: 'orderDate', header: 'Order Date', render: (r) => formatDate(r.orderDate) },
    { key: 'totalPaise', header: 'Total', render: (r) => <span className="font-mono-num font-semibold">{formatINR(r.totalPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Vendor & Procurement Management" subtitle="Purchase requests, approvals, purchase orders, and goods receipt tracking." />
      <DataTable data={rows} columns={cols} exportFilename="poeage-purchase-orders" />
    </div>
  );
}
