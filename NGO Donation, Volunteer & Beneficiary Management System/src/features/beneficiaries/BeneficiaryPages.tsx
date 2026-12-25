import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Check, Plus, X } from 'lucide-react';
import { db } from '@/database/db';
import { BENEFICIARY_CATEGORIES, TN_DISTRICTS } from '@/constants/ngo';
import { formatINR } from '@/utils/currency';
import { formatDate, makeRef, uuid } from '@/utils/format';
import { logActivity } from '@/services/business.service';
import { DataTable } from '@/components/tables/DataTable';
import {
  Button,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from '@/components/common/ui';
import type { Beneficiary, BeneficiaryApplication, BeneficiaryCase } from '@/types/models';

export function BeneficiariesPage() {
  const beneficiaries = useLiveQuery(() => db.beneficiaries.filter((b) => !b.archived).toArray(), [], []);
  const programs = useLiveQuery(() => db.programs.toArray(), [], []);
  const progMap = useMemo(() => new Map(programs.map((p) => [p.id, p.name])), [programs]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Students' as Beneficiary['category'],
    ageGroup: '13-17' as Beneficiary['ageGroup'],
    district: 'Coimbatore',
    village: 'Annur',
    programId: 'prog-001',
    requestedAssistance: 'School Scholarship',
    dataConsent: true,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.dataConsent) {
      toast.error('Data collection consent is required.');
      return;
    }
    const now = new Date().toISOString();
    const num = beneficiaries.length + 1;
    const ben: Beneficiary = {
      id: uuid(),
      ref: makeRef('BEN', num, 4),
      anonymizedCode: `TN-B-${String(num).padStart(4, '0')}`,
      name: form.name.trim(),
      ageGroup: form.ageGroup,
      gender: 'Prefer not to say',
      category: form.category,
      occupation: 'Student',
      educationLevel: 'Secondary',
      village: form.village,
      town: form.district,
      district: form.district,
      state: 'Tamil Nadu',
      pinCode: '641001',
      requestedAssistance: form.requestedAssistance,
      programId: form.programId,
      referralSource: 'Field Officer',
      priority: 'Medium',
      applicationDate: now.slice(0, 10),
      caseManagerId: 'emp-010',
      branchId: 'br-001',
      dataConsent: true,
      contactConsent: true,
      publicationConsent: false,
      consentDate: now.slice(0, 10),
      status: 'Application Received',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    };
    await db.beneficiaries.put(ben);
    await logActivity('Beneficiaries', 'Registered', `Registered ${ben.anonymizedCode}`, ben.ref);
    toast.success(`Beneficiary ${ben.anonymizedCode} registered.`);
    setModalOpen(false);
    setForm({ ...form, name: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="All Beneficiaries"
        subtitle="Fictional, anonymized beneficiary registry with consent controls (no real Aadhaar/medical IDs)"
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" />Register Beneficiary</Button>}
      />
      <DataTable
        data={beneficiaries}
        searchPlaceholder="Search ID, name, anonymized code, district..."
        exportTitle="Beneficiaries"
        exportHeaders={['ID', 'Anon Code', 'Name', 'Category', 'District', 'Program', 'Status']}
        exportRow={(b) => [b.ref, b.anonymizedCode, b.name, b.category, b.district, progMap.get(b.programId) ?? '', b.status]}
        filters={[
          { id: 'category', label: 'Category', accessor: (b) => b.category, options: [...BENEFICIARY_CATEGORIES] },
          { id: 'district', label: 'District', accessor: (b) => b.district, options: [...TN_DISTRICTS] },
        ]}
        columns={[
          { accessorKey: 'ref', header: 'ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'anonymizedCode', header: 'Anon Ref', cell: ({ getValue }) => <span className="font-mono text-xs text-teal-700 dark:text-teal-300">{String(getValue())}</span> },
          { accessorKey: 'name', header: 'Name (Demo)' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'district', header: 'District' },
          { id: 'program', header: 'Program', accessorFn: (b) => progMap.get(b.programId) ?? 'Program', cell: ({ getValue }) => <span className="block max-w-[180px] truncate">{String(getValue())}</span> },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Register Beneficiary (Demo)">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label required>Fictional Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Beneficiary['category'] })}>
              {BENEFICIARY_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label>Age Group</Label>
            <Select value={form.ageGroup} onChange={(e) => setForm({ ...form, ageGroup: e.target.value as Beneficiary['ageGroup'] })}>
              {['0-5', '6-12', '13-17', '18-25', '26-40', '41-60', '60+'].map((g) => <option key={g} value={g}>{g}</option>)}
            </Select>
          </div>
          <div>
            <Label>District</Label>
            <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
              {TN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>Program</Label>
            <Select value={form.programId} onChange={(e) => setForm({ ...form, programId: e.target.value })}>
              {programs.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Requested Assistance</Label>
            <Input value={form.requestedAssistance} onChange={(e) => setForm({ ...form, requestedAssistance: e.target.value })} />
          </div>
          <div className="sm:col-span-2">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={form.dataConsent} onChange={(e) => setForm({ ...form, dataConsent: e.target.checked })} />
              Simulated data collection consent recorded (human review required before approval)
            </label>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Register</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function BeneficiaryApplicationsPage({ mode = 'all' }: { mode?: 'all' | 'eligibility' }) {
  const apps = useLiveQuery(() => db.beneficiaryApplications.filter((a) => !a.archived).toArray(), [], []);
  const bens = useLiveQuery(() => db.beneficiaries.toArray(), [], []);
  const benMap = useMemo(() => new Map(bens.map((b) => [b.id, b.anonymizedCode])), [bens]);

  const rows = mode === 'eligibility'
    ? apps.filter((a) => ['Document Review', 'Field Verification', 'Human Review'].includes(a.stage))
    : apps;

  const decide = async (app: BeneficiaryApplication, decision: 'Approved' | 'Rejected') => {
    const now = new Date().toISOString();
    await db.beneficiaryApplications.update(app.id, {
      stage: decision,
      decision,
      decisionReason: `Human review decision: ${decision} (demo)`,
      updatedAt: now,
    });
    await db.beneficiaries.update(app.beneficiaryId, {
      status: decision === 'Approved' ? 'Approved' : 'Rejected',
      updatedAt: now,
    });
    await logActivity('Beneficiaries', `Application ${decision}`, `${app.ref} marked ${decision}`, app.ref);
    toast.success(`${app.ref} ${decision}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'eligibility' ? 'Eligibility Review Queue' : 'Beneficiary Applications'}
        subtitle="Structured workflow requiring simulated human review — no automated rejections"
      />
      <DataTable
        data={rows}
        exportTitle="Beneficiary Applications"
        exportHeaders={['Ref', 'Beneficiary Ref', 'Assistance', 'Applied', 'Priority', 'Stage']}
        exportRow={(a) => [a.ref, benMap.get(a.beneficiaryId) ?? '', a.requestedAssistance, a.applicationDate, a.priority, a.stage]}
        columns={[
          { accessorKey: 'ref', header: 'App ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'ben', header: 'Beneficiary Ref', accessorFn: (a) => benMap.get(a.beneficiaryId) ?? 'TN-B' },
          { accessorKey: 'requestedAssistance', header: 'Requested Assistance' },
          { accessorKey: 'applicationDate', header: 'Applied', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'stage', header: 'Stage', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'review',
            header: 'Human Decision',
            enableSorting: false,
            cell: ({ row }) => {
              const a = row.original;
              if (a.stage === 'Approved' || a.stage === 'Rejected') return <span className="text-xs text-[var(--text-secondary)]">Decided</span>;
              return (
                <div className="flex gap-1">
                  <Button variant="outline" size="sm" onClick={() => decide(a, 'Approved')} title="Approve">
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => decide(a, 'Rejected')} title="Reject">
                    <X className="h-3.5 w-3.5 text-rose-500" />
                  </Button>
                </div>
              );
            },
          },
        ]}
      />
    </div>
  );
}

export function BeneficiaryCasesPage() {
  const cases = useLiveQuery(() => db.beneficiaryCases.filter((c) => !c.archived).toArray(), [], []);
  const bens = useLiveQuery(() => db.beneficiaries.toArray(), [], []);
  const benMap = useMemo(() => new Map(bens.map((b) => [b.id, b.anonymizedCode])), [bens]);

  return (
    <div className="space-y-4">
      <PageHeader title="Case Management" subtitle="Social welfare case plans, interventions, and follow-up tracking" />
      <DataTable<BeneficiaryCase>
        data={cases}
        exportTitle="Beneficiary Cases"
        exportHeaders={['Case ID', 'Beneficiary', 'Category', 'Priority', 'Review Date', 'Status']}
        exportRow={(c) => [c.ref, benMap.get(c.beneficiaryId) ?? '', c.category, c.priority, c.reviewDate, c.status]}
        columns={[
          { accessorKey: 'ref', header: 'Case ID', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'ben', header: 'Beneficiary Ref', accessorFn: (c) => benMap.get(c.beneficiaryId) ?? '' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          { accessorKey: 'reviewDate', header: 'Review Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function AssistanceRecordsPage() {
  const rows = useLiveQuery(() => db.assistanceRecords.filter((r) => !r.archived).toArray(), [], []);
  const bens = useLiveQuery(() => db.beneficiaries.toArray(), [], []);
  const benMap = useMemo(() => new Map(bens.map((b) => [b.id, b.anonymizedCode])), [bens]);

  return (
    <div className="space-y-4">
      <PageHeader title="Assistance Delivery Register" subtitle="Scholarships, kits, food relief, and welfare support delivered" />
      <DataTable
        data={rows}
        exportTitle="Assistance Records"
        exportHeaders={['Ref', 'Beneficiary Ref', 'Category', 'Qty', 'Approved', 'Actual', 'Date', 'Status']}
        exportRow={(r) => [r.ref, benMap.get(r.beneficiaryId) ?? '', r.category, r.quantity, formatINR(r.approvedAmountPaise), formatINR(r.actualAmountPaise), r.deliveryDate, r.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'ben', header: 'Beneficiary Ref', accessorFn: (r) => benMap.get(r.beneficiaryId) ?? '' },
          { accessorKey: 'category', header: 'Category' },
          { accessorKey: 'quantity', header: 'Qty' },
          { accessorKey: 'approvedAmountPaise', header: 'Approved', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'deliveryDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function HouseholdsPage() {
  const rows = useLiveQuery(() => db.households.filter((h) => !h.archived).toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader title="Family & Household Records" subtitle="Anonymized household units linked to beneficiary records" />
      <DataTable
        data={rows}
        exportTitle="Households"
        exportHeaders={['Ref', 'Head Name (Demo)', 'Members', 'Village', 'District', 'Primary Need']}
        exportRow={(h) => [h.ref, h.headName, h.memberCount, h.village, h.district, h.primaryNeed]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'headName', header: 'Household Head' },
          { accessorKey: 'memberCount', header: 'Members' },
          { accessorKey: 'village', header: 'Village' },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'primaryNeed', header: 'Primary Need' },
        ]}
      />
    </div>
  );
}

export function FollowUpVisitsPage() {
  const rows = useLiveQuery(
    () => db.fieldActivities.filter((f) => !f.archived && f.status === 'Follow-up Required').toArray(),
    [],
    []
  );
  return (
    <div className="space-y-4">
      <PageHeader title="Beneficiary Follow-up Visits" subtitle="Scheduled field check-ins and monitoring visits" />
      <DataTable
        data={rows}
        exportTitle="Follow-up Visits"
        exportHeaders={['Ref', 'Type', 'Village', 'District', 'Follow-up Date', 'Status']}
        exportRow={(f) => [f.ref, f.activityType, f.village, f.district, f.followUpDate ?? '', f.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { accessorKey: 'activityType', header: 'Activity' },
          { accessorKey: 'village', header: 'Village' },
          { accessorKey: 'district', header: 'District' },
          { accessorKey: 'followUpDate', header: 'Follow-up', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
