import { type ColumnDef } from '@tanstack/react-table';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Building2, CheckCircle2, MapPin, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CrudModulePage } from '../../components/common/CrudModulePage';
import { KpiCard } from '../../components/ui/KpiCard';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import type { ConstructionSite, SiteAssignment, SiteZone, StaffMember } from '../../types/models';
import { formatDate, formatINR, formatINRCompact, formatNumber } from '../../utils/format';

export function SitesListPage({ filterMode = 'all' }: { filterMode?: 'all' | 'active' | 'completed' }) {
  const navigate = useNavigate();
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];

  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? '—';
  const workerCount = (siteId: string) => workers.filter((w) => w.siteId === siteId).length;

  const columns = useMemo<ColumnDef<ConstructionSite, unknown>[]>(
    () => [
      {
        accessorKey: 'code',
        header: 'Code',
        cell: ({ getValue }) => <span className="font-mono-tech text-xs font-semibold text-primary">{String(getValue())}</span>,
      },
      {
        accessorKey: 'name',
        header: 'Construction Site',
        cell: ({ row }) => (
          <div>
            <p className="font-semibold text-text">{row.original.name}</p>
            <p className="text-[11px] text-text-secondary flex items-center gap-1">
              <MapPin className="h-3 w-3" /> {row.original.city}, {row.original.state}
            </p>
          </div>
        ),
      },
      { accessorKey: 'constructionType', header: 'Type' },
      {
        accessorKey: 'engineerId',
        header: 'Site Engineer',
        cell: ({ row }) => staffName(row.original.engineerId),
      },
      {
        id: 'workers',
        header: 'Labour',
        cell: ({ row }) => <span className="font-mono-tech font-medium">{workerCount(row.original.id)}</span>,
      },
      {
        accessorKey: 'approvedBudget',
        header: 'Budget',
        cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatINRCompact(Number(getValue()))}</span>,
      },
      {
        accessorKey: 'physicalProgress',
        header: 'Progress',
        cell: ({ getValue }) => {
          const pct = Number(getValue());
          return (
            <div className="flex items-center gap-2 min-w-[90px]">
              <div className="h-1.5 flex-1 rounded-full bg-surface-muted overflow-hidden">
                <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
              </div>
              <span className="font-mono-tech text-[11px] w-8 text-right">{pct}%</span>
            </div>
          );
        },
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ getValue }) => <StatusBadge status={String(getValue())} />,
      },
    ],
    [staff, workers],
  );

  return (
    <CrudModulePage<ConstructionSite>
      title={filterMode === 'active' ? 'Active Construction Sites' : filterMode === 'completed' ? 'Completed Construction Sites' : 'All Construction Sites'}
      description="Multi-site civil engineering portfolio with budgets, labour deployment, and physical progress."
      entityName="Site"
      refPrefix="SITE"
      table={db.sites}
      data={sites}
      columns={columns}
      hasSiteFilter={false}
      disableDelete
      filterFn={(row) =>
        filterMode === 'active'
          ? row.status === 'active' || row.status === 'mobilization'
          : filterMode === 'completed'
            ? row.status === 'completed' || row.status === 'handed_over'
            : true
      }
      onRowNavigate={(row) => navigate(`/sites/${row.id}`)}
      statusOptions={['planned', 'mobilization', 'active', 'on_hold', 'completed', 'handed_over', 'archived']}
      exportColumns={[
        { header: 'Site Code', key: 'code' },
        { header: 'Site Name', key: 'name' },
        { header: 'City', key: 'city' },
        { header: 'Type', key: 'constructionType' },
        { header: 'Stage', key: 'stage' },
        { header: 'Budget', key: 'approvedBudget' },
        { header: 'Progress %', key: 'physicalProgress' },
        { header: 'Status', key: 'status' },
      ]}
      getExportRow={(r) => ({
        code: r.code,
        name: r.name,
        city: r.city,
        constructionType: r.constructionType,
        stage: r.stage,
        approvedBudget: formatINR(r.approvedBudget),
        physicalProgress: `${r.physicalProgress}%`,
        status: r.status,
      })}
      fields={[
        { name: 'name', label: 'Site Name', type: 'text', required: true },
        { name: 'projectId', label: 'Project', type: 'select', required: true, options: projects.map((p) => ({ value: p.id, label: p.name })) },
        { name: 'clientId', label: 'Client', type: 'select', required: true, options: clients.map((c) => ({ value: c.id, label: c.name })) },
        {
          name: 'constructionType',
          label: 'Construction Type',
          type: 'select',
          required: true,
          options: [
            'Residential construction', 'Apartment construction', 'Commercial construction',
            'Industrial construction', 'Warehouse construction', 'Infrastructure work', 'Renovation',
          ].map((v) => ({ value: v, label: v })),
        },
        { name: 'city', label: 'City', type: 'text', required: true, defaultValue: 'Salem' },
        { name: 'location', label: 'Full Location', type: 'text', required: true, defaultValue: 'Salem, Tamil Nadu' },
        { name: 'stage', label: 'Construction Stage', type: 'text', required: true, defaultValue: 'Foundation & Plinth' },
        { name: 'engineerId', label: 'Site Engineer', type: 'select', options: staff.filter((s) => s.staffType === 'engineer').map((s) => ({ value: s.id, label: s.name })) },
        { name: 'supervisorId', label: 'Supervisor', type: 'select', options: staff.filter((s) => s.staffType === 'supervisor').map((s) => ({ value: s.id, label: s.name })) },
        { name: 'approvedBudget', label: 'Approved Budget (INR)', type: 'number', required: true, defaultValue: 10000000 },
        { name: 'physicalProgress', label: 'Physical Progress %', type: 'number', defaultValue: 0, min: 0 },
        { name: 'plannedStartDate', label: 'Planned Start', type: 'date' },
        { name: 'plannedCompletionDate', label: 'Planned Completion', type: 'date' },
        {
          name: 'status',
          label: 'Status',
          type: 'select',
          defaultValue: 'active',
          options: ['planned', 'mobilization', 'active', 'on_hold', 'completed'].map((v) => ({ value: v, label: v })),
        },
        { name: 'description', label: 'Description', type: 'textarea' },
      ]}
      beforeSave={(vals) => ({
        ...vals,
        branchId: 'br-salem',
        district: String(vals.city || 'Salem'),
        state: 'Tamil Nadu',
        pinCode: '636001',
        plotAreaSqFt: 5000,
        builtUpAreaSqFt: 10000,
        floors: 3,
        blocks: 1,
        structuralSystem: 'RCC Frame',
        storekeeperName: 'Ramesh Babu',
        labourBudget: Math.round(Number(vals.approvedBudget || 0) * 0.24),
        materialBudget: Math.round(Number(vals.approvedBudget || 0) * 0.48),
        equipmentBudget: Math.round(Number(vals.approvedBudget || 0) * 0.08),
        contractorBudget: Math.round(Number(vals.approvedBudget || 0) * 0.14),
        overheadBudget: Math.round(Number(vals.approvedBudget || 0) * 0.06),
      })}
    />
  );
}

export function SiteDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<'overview' | 'zones' | 'activities' | 'labour' | 'expenses'>('overview');

  const site = useLiveQuery(() => (id ? db.sites.get(id) : undefined), [id]);
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const zones = useLiveQuery(() => db.siteZones.where('siteId').equals(id ?? '').toArray(), [id]) ?? [];
  const activities = useLiveQuery(() => db.workActivities.where('siteId').equals(id ?? '').toArray(), [id]) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.where('siteId').equals(id ?? '').toArray(), [id]) ?? [];
  const expenses = useLiveQuery(() => db.siteExpenses.where('siteId').equals(id ?? '').toArray(), [id]) ?? [];

  if (!site) {
    return (
      <div className="rounded-lg border border-border bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">Construction site not found.</p>
        <Link to="/sites" className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to all sites
        </Link>
      </div>
    );
  }

  const engineer = staff.find((s) => s.id === site.engineerId);
  const supervisor = staff.find((s) => s.id === site.supervisorId);
  const totalExp = expenses.reduce((s, e) => s + e.totalAmount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-xs text-text-secondary">
        <Link to="/sites" className="inline-flex items-center gap-1 hover:text-primary">
          <ArrowLeft className="h-3.5 w-3.5" /> Construction Sites
        </Link>
        <span>/</span>
        <span className="text-text font-medium">{site.code}</span>
      </div>

      <PageHeader
        title={site.name}
        description={`${site.constructionType} · ${site.location} · Stage: ${site.stage}`}
        badge={site.code}
        actions={<StatusBadge status={site.status} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Physical Progress" value={`${site.physicalProgress}%`} sublabel={site.stage} icon={TrendingUp} tone="teal" />
        <KpiCard label="Approved Budget" value={formatINRCompact(site.approvedBudget)} sublabel={`Material: ${formatINRCompact(site.materialBudget)}`} icon={Building2} tone="sky" />
        <KpiCard label="Assigned Labour" value={workers.length} sublabel={`${zones.length} work zones`} icon={CheckCircle2} tone="orange" />
        <KpiCard label="Recorded Expenses" value={formatINRCompact(totalExp)} sublabel={`${expenses.length} vouchers`} icon={MapPin} tone="emerald" />
      </div>

      <div className="flex gap-1 border-b border-border overflow-x-auto">
        {(['overview', 'zones', 'activities', 'labour', 'expenses'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3.5 py-2 text-xs font-semibold border-b-2 transition-colors capitalize whitespace-nowrap ${
              tab === t ? 'border-primary text-primary' : 'border-transparent text-text-secondary hover:text-text'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface p-4 text-xs">
        {tab === 'overview' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div><p className="text-text-secondary">Site Engineer</p><p className="font-semibold text-text mt-0.5">{engineer?.name ?? '—'}</p></div>
            <div><p className="text-text-secondary">Site Supervisor</p><p className="font-semibold text-text mt-0.5">{supervisor?.name ?? '—'}</p></div>
            <div><p className="text-text-secondary">Storekeeper</p><p className="font-semibold text-text mt-0.5">{site.storekeeperName}</p></div>
            <div><p className="text-text-secondary">Plot Area</p><p className="font-mono-tech font-semibold text-text mt-0.5">{formatNumber(site.plotAreaSqFt)} sq.ft</p></div>
            <div><p className="text-text-secondary">Built-up Area</p><p className="font-mono-tech font-semibold text-text mt-0.5">{formatNumber(site.builtUpAreaSqFt)} sq.ft</p></div>
            <div><p className="text-text-secondary">Schedule</p><p className="font-semibold text-text mt-0.5">{formatDate(site.plannedStartDate)} → {formatDate(site.plannedCompletionDate)}</p></div>
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="text-text-secondary">Description</p>
              <p className="text-text mt-0.5">{site.description}</p>
            </div>
          </div>
        )}
        {tab === 'zones' && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {zones.map((z) => (
              <div key={z.id} className="rounded-md border border-border p-3 bg-surface-muted/30">
                <div className="flex justify-between items-start"><span className="font-mono-tech text-[10px] text-primary">{z.code}</span><StatusBadge status={z.status} /></div>
                <p className="font-semibold text-text mt-1">{z.name}</p>
                <p className="text-[11px] text-text-secondary">{z.floor} · {formatNumber(z.areaSqFt)} sq.ft · {z.progress}%</p>
              </div>
            ))}
          </div>
        )}
        {tab === 'activities' && (
          <ul className="divide-y divide-border/70">
            {activities.map((a) => (
              <li key={a.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-text">{a.name}</p>
                  <p className="text-[11px] text-text-secondary">{a.code} · {a.completedQty}/{a.plannedQty} {a.unit}</p>
                </div>
                <StatusBadge status={a.status} />
              </li>
            ))}
          </ul>
        )}
        {tab === 'labour' && (
          <ul className="divide-y divide-border/70">
            {workers.slice(0, 20).map((w) => (
              <li key={w.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-text">{w.name}</p>
                  <p className="text-[11px] text-text-secondary">{w.code} · {w.category} · {formatINR(w.wageRate)}/{w.wageType}</p>
                </div>
                <StatusBadge status={w.status} />
              </li>
            ))}
          </ul>
        )}
        {tab === 'expenses' && (
          <ul className="divide-y divide-border/70">
            {expenses.map((e) => (
              <li key={e.id} className="py-2 flex items-center justify-between gap-2">
                <div>
                  <p className="font-semibold text-text">{e.description}</p>
                  <p className="text-[11px] text-text-secondary">{e.code} · {formatDate(e.expenseDate)} · {e.category}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold tabular-nums">{formatINR(e.totalAmount)}</span>
                  <StatusBadge status={e.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export function SiteZonesPage() {
  const zones = useLiveQuery(() => db.siteZones.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<SiteZone, unknown>[] = [
    { accessorKey: 'code', header: 'Zone Code', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'siteId', header: 'Site', cell: ({ row }) => siteName(row.original.siteId) },
    { accessorKey: 'block', header: 'Block' },
    { accessorKey: 'floor', header: 'Floor' },
    { accessorKey: 'name', header: 'Zone Name' },
    { accessorKey: 'areaSqFt', header: 'Area (sq.ft)', cell: ({ getValue }) => <span className="font-mono-tech">{formatNumber(Number(getValue()))}</span> },
    { accessorKey: 'progress', header: 'Progress', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}%</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<SiteZone>
      title="Site Zones, Blocks & Floors"
      description="Logical hierarchy of site blocks, floors, and active work zones used across labour, materials, and measurements."
      entityName="Site Zone"
      refPrefix="ZONE"
      table={db.siteZones}
      data={zones}
      columns={columns}
      sites={sites}
      statusOptions={['planned', 'in_progress', 'completed', 'on_hold']}
      exportColumns={[{ header: 'Code', key: 'code' }, { header: 'Block', key: 'block' }, { header: 'Floor', key: 'floor' }, { header: 'Name', key: 'name' }, { header: 'Progress', key: 'progress' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, block: r.block, floor: r.floor, name: r.name, progress: `${r.progress}%`, status: r.status })}
      fields={[
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'block', label: 'Block', type: 'text', required: true, defaultValue: 'Block A' },
        { name: 'floor', label: 'Floor', type: 'text', required: true, defaultValue: 'Ground Floor' },
        { name: 'name', label: 'Zone Name', type: 'text', required: true },
        { name: 'locationType', label: 'Location Type', type: 'select', defaultValue: 'zone', options: ['block', 'floor', 'zone', 'room', 'external'].map((v) => ({ value: v, label: v })) },
        { name: 'areaSqFt', label: 'Area (sq.ft)', type: 'number', defaultValue: 2500 },
        { name: 'progress', label: 'Progress %', type: 'number', defaultValue: 0 },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'planned', options: ['planned', 'in_progress', 'completed', 'on_hold'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({ ...v, supervisorId: 'sup-1' })}
    />
  );
}

export function StaffPage({ staffType }: { staffType: 'engineer' | 'supervisor' }) {
  const staff = useLiveQuery(() => db.staff.where('staffType').equals(staffType).toArray(), [staffType]) ?? [];
  const columns: ColumnDef<StaffMember, unknown>[] = [
    { accessorKey: 'code', header: 'ID', cell: ({ getValue }) => <span className="font-mono-tech text-xs text-primary font-semibold">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Name' },
    { accessorKey: 'designation', header: 'Designation' },
    { accessorKey: 'qualification', header: 'Qualification' },
    { accessorKey: 'experienceYears', header: 'Exp (Yrs)', cell: ({ getValue }) => <span className="font-mono-tech">{String(getValue())}</span> },
    { accessorKey: 'mobile', header: 'Mobile' },
    { accessorKey: 'monthlySalary', header: 'Salary', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<StaffMember>
      title={staffType === 'engineer' ? 'Civil Engineers' : 'Site Supervisors'}
      description={`Manage ${staffType === 'engineer' ? 'civil, site, planning, QA/QC, and safety engineers' : 'site supervisors and general foremen'}.`}
      entityName={staffType === 'engineer' ? 'Engineer' : 'Supervisor'}
      refPrefix={staffType === 'engineer' ? 'ENG' : 'SUPV'}
      table={db.staff}
      data={staff}
      columns={columns}
      hasSiteFilter={false}
      statusOptions={['active', 'on_leave', 'inactive']}
      exportColumns={[{ header: 'ID', key: 'code' }, { header: 'Name', key: 'name' }, { header: 'Designation', key: 'designation' }, { header: 'Mobile', key: 'mobile' }, { header: 'Salary', key: 'monthlySalary' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ code: r.code, name: r.name, designation: r.designation, mobile: r.mobile, monthlySalary: formatINR(r.monthlySalary), status: r.status })}
      fields={[
        { name: 'name', label: 'Full Name', type: 'text', required: true },
        { name: 'designation', label: 'Designation', type: 'text', required: true, defaultValue: staffType === 'engineer' ? 'Site Engineer' : 'Site Supervisor' },
        { name: 'qualification', label: 'Qualification', type: 'text', defaultValue: staffType === 'engineer' ? 'B.E. Civil' : 'Diploma Civil' },
        { name: 'experienceYears', label: 'Experience (Years)', type: 'number', defaultValue: 5 },
        { name: 'mobile', label: 'Mobile', type: 'text', required: true },
        { name: 'email', label: 'Email', type: 'text' },
        { name: 'monthlySalary', label: 'Monthly Salary (INR)', type: 'number', defaultValue: 35000 },
        { name: 'joiningDate', label: 'Joining Date', type: 'date' },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: ['active', 'on_leave', 'inactive'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({ ...v, staffType, branchId: 'br-salem', assignedSiteIds: ['site-1'] })}
    />
  );
}

export function SiteAssignmentsPage() {
  const assignments = useLiveQuery(() => db.siteAssignments.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const siteName = (id: string) => sites.find((s) => s.id === id)?.name ?? '—';

  const columns: ColumnDef<SiteAssignment, unknown>[] = [
    { accessorKey: 'staffName', header: 'Engineer / Supervisor' },
    { accessorKey: 'siteId', header: 'Assigned Site', cell: ({ row }) => siteName(row.original.siteId) },
    { accessorKey: 'role', header: 'Site Role' },
    { accessorKey: 'startDate', header: 'Start Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'responsibility', header: 'Responsibility' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <CrudModulePage<SiteAssignment>
      title="Site Assignments"
      description="Track civil engineer and supervisor assignments across active construction sites."
      entityName="Assignment"
      refPrefix="ASGN"
      table={db.siteAssignments}
      data={assignments}
      columns={columns}
      sites={sites}
      statusOptions={['active', 'completed', 'cancelled']}
      exportColumns={[{ header: 'Staff', key: 'staffName' }, { header: 'Site', key: 'site' }, { header: 'Role', key: 'role' }, { header: 'Start Date', key: 'startDate' }, { header: 'Status', key: 'status' }]}
      getExportRow={(r) => ({ staffName: r.staffName, site: siteName(r.siteId), role: r.role, startDate: r.startDate, status: r.status })}
      fields={[
        { name: 'staffId', label: 'Staff Member', type: 'select', required: true, options: staff.map((s) => ({ value: s.id, label: `${s.name} (${s.designation})` })) },
        { name: 'siteId', label: 'Site', type: 'select', required: true },
        { name: 'role', label: 'Role', type: 'text', required: true, defaultValue: 'Site Engineer' },
        { name: 'startDate', label: 'Start Date', type: 'date', required: true },
        { name: 'responsibility', label: 'Responsibility', type: 'text', defaultValue: 'Daily execution & reporting' },
        { name: 'status', label: 'Status', type: 'select', defaultValue: 'active', options: ['active', 'completed', 'cancelled'].map((v) => ({ value: v, label: v })) },
      ]}
      beforeSave={(v) => ({
        ...v,
        staffName: staff.find((s) => s.id === v.staffId)?.name ?? 'Staff',
        isPrimary: true,
      })}
    />
  );
}
