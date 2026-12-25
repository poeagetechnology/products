import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, FileText, Layers, PenTool } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { canViewProfitability } from '@/config/permissions';
import { exportDocumentPDF } from '@/services/export/exportService';
import { Badge, Button, Card, KPICard, PageHeader } from '@/components/ui/primitives';
import { formatDate, formatINR, formatINRCompact, formatNumber } from '@/utils/format';

export const ProjectDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const activeRole = useAppStore((s) => s.activeRole);
  const showProfit = canViewProfitability(activeRole);
  const [tab, setTab] = useState<'overview' | 'stages' | 'drawings' | 'consultants' | 'approvals' | 'construction' | 'finance'>('overview');

  const project = useLiveQuery(() => (id ? db.projects.get(id) : undefined), [id]);
  const stages = useLiveQuery(() => (id ? db.designStages.where('projectId').equals(id).sortBy('sequence') : []), [id]) ?? [];
  const drawings = useLiveQuery(() => (id ? db.drawings.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const consultants = useLiveQuery(() => (id ? db.consultantAppointments.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const approvals = useLiveQuery(() => (id ? db.statutoryApplications.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const rfis = useLiveQuery(() => (id ? db.rfis.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const deliverables = useLiveQuery(() => (id ? db.deliverables.where('projectId').equals(id).toArray() : []), [id]) ?? [];

  if (!project) {
    return (
      <Card className="p-8 text-center space-y-3">
        <h2 className="text-lg font-semibold">Project Not Found</h2>
        <p className="text-sm text-[var(--text-secondary)]">The requested project ID could not be located in the local database.</p>
        <Button variant="primary" onClick={() => navigate('/projects')}>Back to Projects</Button>
      </Card>
    );
  }

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'stages', label: `Design Stages (${stages.length})` },
    { id: 'drawings', label: `Drawings (${drawings.length})` },
    { id: 'consultants', label: `Consultants (${consultants.length})` },
    { id: 'approvals', label: `Approvals (${approvals.length})` },
    { id: 'construction', label: `RFIs (${rfis.length})` },
    ...(showProfit ? [{ id: 'finance', label: `Finance (${invoices.length})` }] : []),
  ] as const;

  const totalInvoiced = invoices.reduce((a, b) => a + b.totalAmount, 0);
  const totalPaid = invoices.reduce((a, b) => a + b.paidAmount, 0);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => navigate('/projects')}>
          <ArrowLeft className="h-4 w-4" /> All Projects
        </Button>
      </div>

      <PageHeader
        title={`${project.projectCode} — ${project.name}`}
        subtitle={`${project.clientName} · ${project.buildingType} · ${project.location}`}
        badge={project.currentStage}
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                exportDocumentPDF({
                  filename: `project-summary-${project.projectCode}`,
                  docType: 'Architectural Project Summary',
                  reference: project.projectCode,
                  title: project.name,
                  meta: [
                    { label: 'Client', value: project.clientName },
                    { label: 'Location', value: project.location },
                    { label: 'Building Type', value: project.buildingType },
                    { label: 'Current Stage', value: project.currentStage },
                    { label: 'Plot Area', value: `${formatNumber(project.plotArea)} ${project.areaUnit}` },
                    { label: 'Proposed Built-up', value: `${formatNumber(project.proposedBuiltUpArea)} ${project.areaUnit}` },
                    { label: 'Principal Architect', value: project.principalArchitectName },
                    { label: 'Project Architect', value: project.projectArchitectName },
                  ],
                  sections: [
                    { heading: 'Project Scope', content: project.description },
                    {
                      heading: 'Status Snapshot',
                      content: `Design Progress: ${project.designProgress}% | Active Drawings: ${drawings.length} | Appointed Consultants: ${consultants.length} | Statutory Applications: ${approvals.length}`,
                    },
                  ],
                })
              }
            >
              <FileText className="h-3.5 w-3.5" /> Summary PDF
            </Button>
            <Button variant="primary" size="sm" onClick={() => navigate('/drawings')}>
              <Layers className="h-3.5 w-3.5" /> Drawing Register
            </Button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex items-center gap-1 border-b border-[var(--border)] overflow-x-auto pb-0.5">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer ${
              tab === t.id
                ? 'border-[#b85c38] text-[var(--text-primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KPICard label="Design Progress" value={`${project.designProgress}%`} sublabel={`Target: ${formatDate(project.targetCompletionDate)}`} accent="terracotta" />
            <KPICard label="Plot / Built-up Area" value={`${formatNumber(project.proposedBuiltUpArea)} sf`} sublabel={`Plot: ${formatNumber(project.plotArea)} sf · ${project.floors} floors`} accent="navy" />
            <KPICard label="Deliverables" value={deliverables.length} sublabel={`${drawings.length} drawing sheets`} accent="info" />
            {showProfit && (
              <KPICard label="Contracted Fee" value={formatINRCompact(project.contractedProfessionalFee + project.approvedAdditionalServices)} sublabel={`Const. Budget Ref: ${formatINRCompact(project.constructionBudgetRef)}`} accent="success" />
            )}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card className="overflow-hidden">
              <img src={project.coverImage} alt={project.name} className="w-full h-48 object-cover" />
              <div className="p-4 space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Principal Architect</span><span className="font-medium">{project.principalArchitectName}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Project Architect</span><span className="font-medium">{project.projectArchitectName}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Start Date</span><span>{formatDate(project.startDate)}</span></div>
                <div className="flex justify-between"><span className="text-[var(--text-secondary)]">Status</span><Badge variant="status">{project.status}</Badge></div>
              </div>
            </Card>
            <Card className="p-4 lg:col-span-2 space-y-3">
              <h3 className="text-sm font-semibold">Project Description & Scope</h3>
              <p className="text-xs text-[var(--text-secondary)] leading-relaxed">{project.description}</p>
              <div className="pt-3 border-t border-[var(--border)] flex gap-2 flex-wrap">
                <Button variant="outline" size="sm" onClick={() => navigate('/design/presentations')}>
                  <PenTool className="h-3.5 w-3.5" /> Presentation Boards
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/site/development-parameters')}>
                  Development Calculator
                </Button>
                <Button variant="outline" size="sm" onClick={() => navigate('/transmittals')}>
                  Transmittals
                </Button>
              </div>
            </Card>
          </div>
        </div>
      )}

      {tab === 'stages' && (
        <Card className="divide-y divide-[var(--border)]">
          {stages.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">No stage records generated for this project yet.</div>
          ) : (
            stages.map((s) => (
              <div key={s.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="mono">{s.stageCode}</Badge>
                    <span className="text-xs font-semibold">{s.name}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    Weight {s.weight}% · Planned {formatDate(s.plannedStart, 'dd MMM')} – {formatDate(s.plannedCompletion, 'dd MMM yyyy')}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-28 h-1.5 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                    <div className="h-full bg-[#243b53] dark:bg-[#a9c5de]" style={{ width: `${s.progress}%` }} />
                  </div>
                  <span className="font-mono-tech text-xs w-9 text-right">{s.progress}%</span>
                  <Badge variant="status">{s.status}</Badge>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'drawings' && (
        <Card className="divide-y divide-[var(--border)]">
          {drawings.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">No drawings registered for this project yet.</div>
          ) : (
            drawings.map((d) => (
              <div
                key={d.id}
                onClick={() => navigate(`/drawings/${d.id}/markup`)}
                className="p-3 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--surface-alt)]/60"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="mono">{d.drawingNumber}</Badge>
                    <Badge variant="accent">{d.currentRevision}</Badge>
                    <span className="text-xs font-medium">{d.title}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                    {d.discipline} · {d.sheetSize} · Scale {d.scaleRef} · {d.issuePurpose}
                  </div>
                </div>
                <Badge variant="status">{d.status}</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'consultants' && (
        <Card className="divide-y divide-[var(--border)]">
          {consultants.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">No consultants appointed yet.</div>
          ) : (
            consultants.map((c) => (
              <div key={c.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold">{c.consultantName} — {c.discipline}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{c.arrangement} · {c.appointmentNumber}</div>
                </div>
                <div className="flex items-center gap-2">
                  {showProfit && <span className="font-mono-tech text-xs">{formatINR(c.agreedFee)}</span>}
                  <Badge variant="status">{c.status}</Badge>
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'approvals' && (
        <Card className="divide-y divide-[var(--border)]">
          {approvals.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">No statutory approval applications tracked.</div>
          ) : (
            approvals.map((a) => (
              <div key={a.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold">{a.category} — {a.authorityName}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{a.approvalRef} · App Ref: {a.applicationRef}</div>
                </div>
                <Badge variant="status">{a.status}</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'construction' && (
        <Card className="divide-y divide-[var(--border)]">
          {rfis.length === 0 ? (
            <div className="p-6 text-center text-xs text-[var(--text-secondary)]">No RFIs logged for this project.</div>
          ) : (
            rfis.map((r) => (
              <div key={r.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="mono">{r.rfiNumber}</Badge>
                    <span className="text-xs font-medium">{r.subject}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">{r.organization} · Due {formatDate(r.responseDueDate)}</div>
                </div>
                <Badge variant="status">{r.status}</Badge>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'finance' && showProfit && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KPICard label="Revised Contracted Fee" value={formatINR(project.contractedProfessionalFee + project.approvedAdditionalServices)} accent="navy" />
            <KPICard label="Total Invoiced (incl. GST)" value={formatINR(totalInvoiced)} accent="info" />
            <KPICard label="Collected / Outstanding" value={`${formatINRCompact(totalPaid)} / ${formatINRCompact(totalInvoiced - totalPaid)}`} accent="success" />
          </div>
          <Card className="divide-y divide-[var(--border)]">
            {invoices.map((i) => (
              <div key={i.id} className="p-3 flex items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="mono">{i.invoiceNumber}</Badge>
                    <span className="text-xs font-medium">{i.invoiceType}</span>
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">Due {formatDate(i.dueDate)}</div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono-tech text-xs font-semibold">{formatINR(i.totalAmount)}</span>
                  <Badge variant="status">{i.status}</Badge>
                </div>
              </div>
            ))}
          </Card>
        </div>
      )}
    </div>
  );
};
