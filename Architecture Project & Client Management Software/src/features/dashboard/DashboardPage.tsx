import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  FileSignature,
  IndianRupee,
  Layers,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { canViewProfitability } from '@/config/permissions';
import { Badge, Button, Card, KPICard, PageHeader } from '@/components/ui/primitives';
import { formatDate, formatINRCompact, formatPercent, safeDiv } from '@/utils/format';

const CHART_COLORS = ['#243b53', '#b85c38', '#36775e', '#607d8b', '#3675a9', '#b7812c', '#7c6551'];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const activeRole = useAppStore((s) => s.activeRole);
  const activeBranchId = useAppStore((s) => s.activeBranchId);
  const activeProjectId = useAppStore((s) => s.activeProjectId);
  const showFinancials = canViewProfitability(activeRole);

  const projectsAll = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const enquiriesAll = useLiveQuery(() => db.enquiries.toArray(), []) ?? [];
  const proposalsAll = useLiveQuery(() => db.proposals.toArray(), []) ?? [];
  const invoicesAll = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const paymentsAll = useLiveQuery(() => db.clientPayments.toArray(), []) ?? [];
  const deliverablesAll = useLiveQuery(() => db.deliverables.toArray(), []) ?? [];
  const drawingsAll = useLiveQuery(() => db.drawings.toArray(), []) ?? [];
  const approvalsAll = useLiveQuery(() => db.statutoryApplications.toArray(), []) ?? [];
  const clientApprovalsAll = useLiveQuery(() => db.approvalRequests.toArray(), []) ?? [];
  const rfisAll = useLiveQuery(() => db.rfis.toArray(), []) ?? [];
  const coordIssuesAll = useLiveQuery(() => db.coordinationIssues.toArray(), []) ?? [];
  const consultationsAll = useLiveQuery(() => db.consultations.toArray(), []) ?? [];
  const siteVisitsAll = useLiveQuery(() => db.siteVisits.toArray(), []) ?? [];
  const activitiesAll = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(8).toArray(), []) ?? [];

  const projects = useMemo(
    () =>
      projectsAll.filter(
        (p) =>
          (activeBranchId === 'all' || p.branchId === activeBranchId) &&
          (activeProjectId === 'all' || p.id === activeProjectId),
      ),
    [projectsAll, activeBranchId, activeProjectId],
  );

  const enquiries = useMemo(
    () => enquiriesAll.filter((e) => activeBranchId === 'all' || e.branchId === activeBranchId),
    [enquiriesAll, activeBranchId],
  );

  const activeProjects = projects.filter((p) => !['Completed', 'Cancelled', 'Archived'].includes(p.status));
  const contractedFees = projects.reduce((acc, p) => acc + p.contractedProfessionalFee + p.approvedAdditionalServices, 0);
  const potentialFees = enquiries
    .filter((e) => !['Appointed', 'Lost'].includes(e.status))
    .reduce((acc, e) => acc + e.estimatedProfessionalFee, 0);
  const proposalsPending = proposalsAll.filter((p) => ['Issued locally', 'Negotiation', 'Internal review'].includes(p.status));
  const totalInvoiced = invoicesAll.reduce((acc, i) => acc + i.totalAmount, 0);
  const totalCollected = paymentsAll.filter((p) => p.status === 'Confirmed').reduce((acc, p) => acc + p.amount, 0);
  const outstandingFees = invoicesAll.reduce((acc, i) => acc + i.outstandingAmount, 0);
  const overdueInvoices = invoicesAll.filter((i) => i.status === 'Overdue');
  const openRfis = rfisAll.filter((r) => ['Open', 'Assigned'].includes(r.status));
  const pendingDrawings = drawingsAll.filter((d) => ['Internal review', 'Client review', 'Consultant review'].includes(d.status));
  const pendingStatApprovals = approvalsAll.filter((a) => !['Approved - recorded from document', 'Not applicable', 'Rejected'].includes(a.status));
  const pendingClientApprovals = clientApprovalsAll.filter((a) => ['Requested', 'Under review'].includes(a.status));
  const overdueDeliverables = deliverablesAll.filter((d) => d.status === 'Overdue');
  const openIssues = coordIssuesAll.filter((i) => !['Closed', 'Resolved', 'Verified'].includes(i.status));
  const leadConversionPct = safeDiv(
    enquiries.filter((e) => e.status === 'Appointed').length,
    enquiries.length,
    0,
  ) * 100;
  const proposalAcceptPct = safeDiv(
    proposalsAll.filter((p) => p.status === 'Accepted').length,
    proposalsAll.length,
    0,
  ) * 100;

  // Chart 1: Portfolio by Stage
  const stageChartData = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((p) => {
      map.set(p.currentStage, (map.get(p.currentStage) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, count]) => ({
      name: name.length > 14 ? name.slice(0, 14) + '…' : name,
      count,
    }));
  }, [projects]);

  // Chart 2: Building Types
  const buildingTypeData = useMemo(() => {
    const map = new Map<string, number>();
    projects.forEach((p) => {
      map.set(p.buildingType, (map.get(p.buildingType) ?? 0) + 1);
    });
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [projects]);

  // Chart 3: Fee vs Collections by Project
  const feeChartData = useMemo(
    () =>
      projects.slice(0, 8).map((p) => {
        const inv = invoicesAll.filter((i) => i.projectId === p.id).reduce((a, b) => a + b.professionalFeeAmount, 0);
        const col = paymentsAll.filter((i) => i.projectId === p.id && i.status === 'Confirmed').reduce((a, b) => a + b.amount, 0);
        return {
          code: p.projectCode,
          Contracted: Math.round(p.contractedProfessionalFee / 100000),
          Invoiced: Math.round(inv / 100000),
          Collected: Math.round(col / 100000),
        };
      }),
    [projects, invoicesAll, paymentsAll],
  );

  // Chart 4: Coordination Issues by Discipline
  const issueDiscData = useMemo(() => {
    const map = new Map<string, number>();
    coordIssuesAll.forEach((c) => {
      map.set(c.primaryDiscipline, (map.get(c.primaryDiscipline) ?? 0) + 1);
    });
    return Array.from(map.entries()).map(([name, value]) => ({ name, value }));
  }, [coordIssuesAll]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Architectural Practice Dashboard"
        subtitle="Live operational metrics derived from local IndexedDB business records."
        badge="Poeage ArchStudio"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => navigate('/fee-estimator')}>
              Fee Estimator
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate('/projects/portfolio')}>
              Portfolio View
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/enquiries')}>
              New Enquiry
            </Button>
          </>
        }
      />

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-3">
        <KPICard
          label="Active Projects"
          value={activeProjects.length}
          sublabel={`${projects.length} total in portfolio`}
          icon={<Building2 className="h-4 w-4" />}
          accent="navy"
          onClick={() => navigate('/projects/active')}
        />
        <KPICard
          label="Enquiries"
          value={enquiries.length}
          sublabel={`${formatPercent(leadConversionPct)} conversion`}
          icon={<Users className="h-4 w-4" />}
          accent="info"
          onClick={() => navigate('/enquiries')}
        />
        <KPICard
          label="Proposals Pending"
          value={proposalsPending.length}
          sublabel={`${formatPercent(proposalAcceptPct)} acceptance`}
          icon={<FileSignature className="h-4 w-4" />}
          accent="warning"
          onClick={() => navigate('/proposals')}
        />
        <KPICard
          label="Drawings In Review"
          value={pendingDrawings.length}
          sublabel={`${drawingsAll.length} total sheets`}
          icon={<Layers className="h-4 w-4" />}
          accent="terracotta"
          onClick={() => navigate('/drawings')}
        />
        <KPICard
          label="Statutory Pending"
          value={pendingStatApprovals.length}
          sublabel={`${approvalsAll.length} tracked applications`}
          icon={<ShieldCheck className="h-4 w-4" />}
          accent="warning"
          onClick={() => navigate('/approvals/applications')}
        />
        <KPICard
          label="Open RFIs & Issues"
          value={`${openRfis.length} / ${openIssues.length}`}
          sublabel={`${overdueDeliverables.length} deliverables overdue`}
          icon={<AlertCircle className="h-4 w-4" />}
          accent="danger"
          onClick={() => navigate('/construction/rfis')}
        />
      </div>

      {/* Financial KPI Row (hidden for external viewers) */}
      {showFinancials && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <KPICard
            label="Potential Pipeline Fees"
            value={formatINRCompact(potentialFees)}
            sublabel="Not contracted revenue"
            icon={<Compass className="h-4 w-4" />}
            accent="info"
            onClick={() => navigate('/leads/pipeline')}
          />
          <KPICard
            label="Contracted Prof. Fees"
            value={formatINRCompact(contractedFees)}
            sublabel="Excl. client construction budgets"
            icon={<IndianRupee className="h-4 w-4" />}
            accent="navy"
            onClick={() => navigate('/finance')}
          />
          <KPICard
            label="Invoiced / Collected"
            value={`${formatINRCompact(totalInvoiced)} / ${formatINRCompact(totalCollected)}`}
            sublabel={`${formatPercent(safeDiv(totalCollected, totalInvoiced, 0) * 100)} collection ratio`}
            icon={<CheckCircle2 className="h-4 w-4" />}
            accent="success"
            onClick={() => navigate('/finance/payments')}
          />
          <KPICard
            label="Outstanding Receivables"
            value={formatINRCompact(outstandingFees)}
            sublabel={`${overdueInvoices.length} overdue invoice(s)`}
            icon={<AlertCircle className="h-4 w-4" />}
            accent="danger"
            onClick={() => navigate('/finance/receivables')}
          />
        </div>
      )}

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                Projects by Architectural Design Stage
              </h3>
              <p className="text-[11px] text-[var(--text-secondary)]">
                Distribution of active and completed studio appointments
              </p>
            </div>
            <Button variant="ghost" size="sm" onClick={() => navigate('/design/stages')}>
              View Stages <ArrowRight className="h-3.5 w-3.5" />
            </Button>
          </div>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData} margin={{ top: 6, right: 8, left: -16, bottom: 28 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,113,125,0.18)" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64717d' }} angle={-22} textAnchor="end" interval={0} />
                <YAxis tick={{ fontSize: 11, fill: '#64717d' }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" name="Projects" fill="#243b53" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
            Portfolio by Building Type
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] mb-2">
            Top typologies across current appointments
          </p>
          <div className="h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={buildingTypeData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="48%"
                  innerRadius={48}
                  outerRadius={80}
                  paddingAngle={2}
                >
                  {buildingTypeData.map((_, i) => (
                    <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Charts Row 2 */}
      {showFinancials && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 lg:col-span-2">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                  Professional Fees: Contracted vs Invoiced vs Collected (₹ Lakhs)
                </h3>
                <p className="text-[11px] text-[var(--text-secondary)]">
                  Strictly architectural service fees — excludes client construction budgets
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => navigate('/finance/profitability')}>
                Profitability <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            </div>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={feeChartData} margin={{ top: 6, right: 8, left: -10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,113,125,0.18)" />
                  <XAxis dataKey="code" tick={{ fontSize: 11, fill: '#64717d' }} />
                  <YAxis tick={{ fontSize: 11, fill: '#64717d' }} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="Contracted" fill="#243b53" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Invoiced" fill="#607d8b" radius={[3, 3, 0, 0]} />
                  <Bar dataKey="Collected" fill="#36775e" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="text-sm font-semibold text-[var(--text-primary)] mb-1">
              Coordination Issues by Discipline
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] mb-2">
              Open and tracked BIM / drawing discrepancies
            </p>
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={issueDiscData} layout="vertical" margin={{ top: 4, right: 16, left: 10, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,113,125,0.18)" />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#64717d' }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tick={{ fontSize: 11, fill: '#64717d' }} width={80} />
                  <Tooltip contentStyle={{ borderRadius: 8, fontSize: 12 }} />
                  <Bar dataKey="value" name="Issues" fill="#b85c38" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>
      )}

      {/* Active Architectural Projects Cover Strip */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h3 className="text-sm font-semibold text-[var(--text-primary)]">
            Active Architectural Projects
          </h3>
          <Button variant="ghost" size="sm" onClick={() => navigate('/projects/portfolio')}>
            Open Portfolio <ArrowRight className="h-3.5 w-3.5" />
          </Button>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {activeProjects.slice(0, 4).map((p) => (
            <Card
              key={p.id}
              onClick={() => navigate(`/projects/${p.id}`)}
              className="overflow-hidden cursor-pointer hover:shadow-md transition-shadow group"
            >
              <div className="relative h-32 overflow-hidden bg-[#172b3d]">
                <img
                  src={p.coverImage}
                  alt={p.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-2 left-2">
                  <Badge variant="navy">{p.projectCode}</Badge>
                </div>
                <div className="absolute top-2 right-2">
                  <Badge variant="status">{p.currentStage}</Badge>
                </div>
              </div>
              <div className="p-3 space-y-1.5">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {p.name}
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] truncate">
                  {p.clientName} · {p.city}
                </div>
                <div className="pt-1">
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="text-[var(--text-secondary)]">Design Progress</span>
                    <span className="font-mono-tech font-medium">{p.designProgress}%</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div
                      className="h-full bg-[#b85c38] rounded-full"
                      style={{ width: `${p.designProgress}%` }}
                    />
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Bottom Operational Widgets */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-sm font-semibold">Pending Client Approvals</h3>
            <Badge variant="accent">{pendingClientApprovals.length}</Badge>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {pendingClientApprovals.slice(0, 5).map((apr) => (
              <div
                key={apr.id}
                onClick={() => navigate('/design/approvals')}
                className="py-2 cursor-pointer hover:bg-[var(--surface-alt)]/50 px-1 rounded"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate">{apr.projectName}</span>
                  <Badge variant="mono">{apr.revision}</Badge>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 flex items-center justify-between">
                  <span>{apr.approvalType}</span>
                  <span>Due {formatDate(apr.dueDate, 'dd MMM')}</span>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-sm font-semibold">Upcoming Visits & Meetings</h3>
            <Badge>{consultationsAll.length + siteVisitsAll.length}</Badge>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {siteVisitsAll.slice(0, 3).map((v) => (
              <div key={v.id} onClick={() => navigate('/construction/site-visits')} className="py-2 cursor-pointer hover:bg-[var(--surface-alt)]/50 px-1 rounded">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate">Site: {v.projectName}</span>
                  <Badge variant="status">{v.status}</Badge>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {v.purpose} · {formatDate(v.scheduledDate, 'dd MMM')} at {v.startTime}
                </div>
              </div>
            ))}
            {consultationsAll.slice(0, 2).map((c) => (
              <div key={c.id} onClick={() => navigate('/consultations')} className="py-2 cursor-pointer hover:bg-[var(--surface-alt)]/50 px-1 rounded">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate">{c.clientName}</span>
                  <Badge variant="status">{c.status}</Badge>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                  {c.consultationType} · {formatDate(c.date, 'dd MMM')} at {c.startTime}
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-2.5">
            <h3 className="text-sm font-semibold">Recent Practice Activity</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/activity')}>
              All
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {activitiesAll.slice(0, 5).map((act) => (
              <div key={act.id} className="py-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[var(--text-primary)]">{act.action}</span>
                  <Badge variant="mono">{act.entityRef}</Badge>
                </div>
                <div className="text-[11px] text-[var(--text-secondary)] mt-0.5 truncate">
                  {act.userName} · {act.description}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
