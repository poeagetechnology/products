import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Circle, FileDown } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import { calculateBomShortage, calculateMilestoneProgress, canTransitionProjectStatus, PROJECT_WORKFLOW_STAGES } from '@/domain/projects/calculations';
import type { ProjectStatus } from '@/types/entities';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/common/StatusBadge';
import { exportBrandedPdf } from '@/utils/exportPdf';
import { formatCapacity, formatDate, formatINR, todayISO } from '@/utils/format';

const TABS = ['Overview', 'Milestones & Tasks', 'Bill of Materials', 'Engineering Docs', 'Utility & Subsidy', 'Billing'] as const;

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { currentRole } = useAppStore();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const project = useLiveQuery(() => (id ? db.installationProjects.get(id) : undefined), [id]);
  const customer = useLiveQuery(() => (project ? db.customers.get(project.customerId) : undefined), [project?.customerId]);
  const bom = useLiveQuery(() => (id ? db.bomItems.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const tasks = useLiveQuery(() => (id ? db.projectTasks.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const edocs = useLiveQuery(() => (id ? db.engineeringDocuments.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const utilityApps = useLiveQuery(() => (id ? db.utilityApplications.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const subsidyApps = useLiveQuery(() => (id ? db.subsidyApplications.where('projectId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('projectId').equals(id).toArray() : []), [id]) ?? [];

  if (!project) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Project not found. <Link to="/projects" className="text-primary underline">Back to Projects</Link>
      </div>
    );
  }

  const toggleMilestone = async (msId: string) => {
    const updated = project.milestones.map((m) =>
      m.id === msId
        ? { ...m, status: (m.status === 'Completed' ? 'Pending' : 'Completed') as 'Completed' | 'Pending', completedDate: m.status === 'Completed' ? undefined : todayISO() }
        : m
    );
    const progressPct = calculateMilestoneProgress(updated);
    await db.installationProjects.update(project.id, { milestones: updated, progressPct, updatedAt: new Date().toISOString() });
    toast.success(`Progress updated to ${progressPct}%.`);
  };

  const handleStatusChange = async (next: ProjectStatus) => {
    const check = canTransitionProjectStatus(next, {
      hasTeam: Boolean(project.assignedTeamId),
      hasScheduledDate: Boolean(project.scheduledInstallDate),
      materialReadiness: project.materialReadiness,
      documentationReadiness: project.documentationReadiness,
      progressPct: project.progressPct,
    });
    if (!check.allowed) {
      toast.error(check.reason || 'Prerequisites not met for this status transition.');
      return;
    }
    await db.installationProjects.update(project.id, { status: next, updatedAt: new Date().toISOString() });
    await logActivity({ role: currentRole, module: 'Projects', action: 'Status Changed', recordRef: project.refNumber, description: `${project.name} moved to ${next}.`, linkPath: `/projects/${project.id}` });
    toast.success(`Project status updated to ${next}.`);
  };

  const exportSummaryPdf = () => {
    exportBrandedPdf({
      title: 'Project Progress Report (Demo)',
      subtitle: project.name,
      refNumber: project.refNumber,
      meta: [
        { label: 'Customer', value: customer?.name || '—' },
        { label: 'Status', value: project.status },
        { label: 'DC / AC Capacity', value: `${project.plannedDcKwp} kWp / ${project.plannedAcKw} kW` },
        { label: 'Progress', value: `${project.progressPct}%` },
      ],
      columns: ['Milestone', 'Weight %', 'Due Date', 'Status'],
      rows: project.milestones.map((m) => [m.name, `${m.weight}%`, formatDate(m.dueDate), m.status]),
      summaryLines: [{ label: 'Contract Value', value: formatINR(project.contractValuePaise) }],
      filename: `${project.refNumber}-progress.pdf`,
    });
  };

  return (
    <div className="space-y-4">
      <DemoBanner message="Demonstration Project Record — Statuses and utility/subsidy notes are manually simulated." />
      <PageHeader
        title={project.name}
        description={`${project.refNumber} • ${customer?.name || 'Customer'} • ${formatCapacity(project.plannedDcKwp, 'kWp')} DC / ${formatCapacity(project.plannedAcKw, 'kW')} AC`}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Projects', to: '/projects' }, { label: project.refNumber }]}
        badge={<StatusBadge status={project.status} />}
        actions={
          <>
            <select
              aria-label="Update project stage"
              value={project.status}
              onChange={(e) => handleStatusChange(e.target.value as ProjectStatus)}
              className="h-9 rounded-md border border-input bg-card px-2.5 text-xs font-medium"
            >
              {PROJECT_WORKFLOW_STAGES.map((st) => (
                <option key={st} value={st}>{st}</option>
              ))}
              <option value="On Hold">On Hold</option>
              <option value="Cancelled">Cancelled</option>
            </select>
            <Button variant="outline" size="sm" onClick={exportSummaryPdf}><FileDown className="h-3.5 w-3.5" /> Report PDF</Button>
          </>
        }
      />

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto border-b pb-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="md:col-span-2">
            <CardHeader><CardTitle>Project Summary</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-[11px] text-muted-foreground">Contract Value</div><div className="font-heading font-semibold tabular-nums">{formatINR(project.contractValuePaise)}</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-[11px] text-muted-foreground">Planned DC</div><div className="font-heading font-semibold tabular-nums">{formatCapacity(project.plannedDcKwp, 'kWp', 1)}</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-[11px] text-muted-foreground">Progress</div><div className="font-heading font-semibold tabular-nums">{project.progressPct}%</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-[11px] text-muted-foreground">Target Date</div><div className="font-heading text-sm font-semibold">{formatDate(project.targetCompletionDate)}</div></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Readiness</CardTitle></CardHeader>
            <CardContent className="space-y-3 text-sm">
              <div className="flex justify-between items-center"><span className="text-muted-foreground">Materials</span><StatusBadge status={project.materialReadiness} /></div>
              <div className="flex justify-between items-center"><span className="text-muted-foreground">Documentation</span><StatusBadge status={project.documentationReadiness} /></div>
              <div className="flex justify-between items-center"><span className="text-muted-foreground">Category</span><span className="text-xs font-medium">{project.systemCategory}</span></div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'Milestones & Tasks' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Milestones (Click to toggle)</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {project.milestones.map((m) => (
                <button
                  key={m.id}
                  onClick={() => toggleMilestone(m.id)}
                  className="w-full flex items-center justify-between gap-3 p-3 rounded-md border hover:bg-secondary/50 text-left text-sm transition-colors"
                >
                  <div className="flex items-center gap-2.5">
                    {m.status === 'Completed' ? <CheckCircle2 className="h-4 w-4 text-[#15803D] shrink-0" /> : <Circle className="h-4 w-4 text-muted-foreground shrink-0" />}
                    <div>
                      <div className="font-medium text-foreground">{m.name}</div>
                      <div className="text-[11px] text-muted-foreground">Weight {m.weight}% • Due {formatDate(m.dueDate)}</div>
                    </div>
                  </div>
                  <StatusBadge status={m.status} />
                </button>
              ))}
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Assigned Tasks ({tasks.length})</CardTitle></CardHeader>
            <CardContent className="space-y-2">
              {tasks.map((t) => (
                <div key={t.id} className="p-3 rounded-md border flex justify-between items-center text-sm">
                  <div>
                    <div className="font-medium">{t.title}</div>
                    <div className="text-[11px] text-muted-foreground">Due {formatDate(t.dueDate)} • {t.priority}</div>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'Bill of Materials' && (
        <Card>
          <CardHeader><CardTitle>Project Bill of Materials</CardTitle></CardHeader>
          <CardContent className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead><tr className="border-b text-xs text-muted-foreground"><th className="py-2">Product</th><th>SKU</th><th>Required</th><th>Reserved</th><th>Issued</th><th>Shortage</th><th>Est. Cost</th></tr></thead>
              <tbody className="divide-y">
                {bom.map((b) => (
                  <tr key={b.id}>
                    <td className="py-2.5 font-medium">{b.productName}</td>
                    <td className="font-mono-tech text-xs">{b.sku}</td>
                    <td className="tabular-nums">{b.requiredQty}</td>
                    <td className="tabular-nums">{b.reservedQty}</td>
                    <td className="tabular-nums">{b.issuedQty}</td>
                    <td className="tabular-nums font-semibold text-[#DC2626]">{calculateBomShortage(b)}</td>
                    <td className="tabular-nums">{formatINR(b.requiredQty * b.unitCostPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'Engineering Docs' && (
        <div className="space-y-2.5">
          {edocs.map((d) => (
            <Card key={d.id}><CardContent className="p-4 flex justify-between items-center text-sm">
              <div><div className="font-medium">{d.title}</div><div className="text-xs text-muted-foreground">{d.category} • {d.revision} • Prepared by {d.preparedBy}</div></div>
              <StatusBadge status={d.status} />
            </CardContent></Card>
          ))}
        </div>
      )}

      {tab === 'Utility & Subsidy' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card><CardHeader><CardTitle>Utility Applications (Demo)</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
            {utilityApps.map((u) => (
              <div key={u.id} className="p-3 rounded-md border flex justify-between items-center">
                <div><div className="font-mono-tech text-xs font-semibold">{u.refNumber}</div><div className="text-xs text-muted-foreground">{u.applicationType}</div></div>
                <StatusBadge status={u.status} />
              </div>
            ))}
          </CardContent></Card>
          <Card><CardHeader><CardTitle>Subsidy Tracking (Fictional)</CardTitle></CardHeader><CardContent className="space-y-2 text-sm">
            {subsidyApps.length === 0 ? <p className="text-xs text-muted-foreground">Not applicable for this project.</p> : subsidyApps.map((s) => (
              <div key={s.id} className="p-3 rounded-md border flex justify-between items-center">
                <div><div className="font-mono-tech text-xs font-semibold">{s.refNumber}</div><div className="text-xs text-muted-foreground">{s.schemeName}</div></div>
                <StatusBadge status={s.status} />
              </div>
            ))}
          </CardContent></Card>
        </div>
      )}

      {tab === 'Billing' && (
        <div className="space-y-2.5">
          {invoices.map((inv) => (
            <Card key={inv.id}><CardContent className="p-4 flex justify-between items-center text-sm">
              <div><div className="font-mono-tech font-semibold">{inv.refNumber}</div><div className="text-xs text-muted-foreground">Due {formatDate(inv.dueDate)} • Paid {formatINR(inv.paidPaise)}</div></div>
              <div className="flex items-center gap-3"><span className="tabular-nums font-medium">{formatINR(inv.totalPaise)}</span><StatusBadge status={inv.status} /></div>
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
