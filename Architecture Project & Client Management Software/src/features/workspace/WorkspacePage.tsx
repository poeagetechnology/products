import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { getRoleById, ROLES, type RoleId } from '@/config/permissions';
import { Badge, Button, Card, KPICard, PageHeader } from '@/components/ui/primitives';
import { formatDate, formatINRCompact } from '@/utils/format';

export const WorkspacePage: React.FC = () => {
  const navigate = useNavigate();
  const { activeRole, activeUserName, setActiveRole } = useAppStore();
  const role = getRoleById(activeRole);

  const projects = useLiveQuery(() => db.projects.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const drawings = useLiveQuery(() => db.drawings.toArray(), []) ?? [];
  const approvals = useLiveQuery(() => db.approvalRequests.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const rfis = useLiveQuery(() => db.rfis.toArray(), []) ?? [];

  const pendingApprovals = approvals.filter((a) => ['Requested', 'Under review'].includes(a.status));
  const pendingDrawings = drawings.filter((d) => ['Internal review', 'Client review', 'Work in progress'].includes(d.status));
  const openRfis = rfis.filter((r) => ['Open', 'Assigned'].includes(r.status));
  const overdueInvoices = invoices.filter((i) => i.status === 'Overdue');
  const openTasks = tasks.filter((t) => !['Completed', 'Cancelled'].includes(t.status));

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${role.name} Workspace`}
        subtitle={`${activeUserName} — ${role.workspaceFocus}`}
        badge="Personalized View"
        actions={
          <div className="flex items-center gap-2 flex-wrap">
            {(['principal_architect', 'project_architect', 'document_controller', 'bim_coordinator', 'accountant', 'client_viewer'] as RoleId[]).map(
              (rid) => {
                const r = ROLES.find((x) => x.id === rid)!;
                return (
                  <Button
                    key={rid}
                    variant={activeRole === rid ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setActiveRole(rid)}
                  >
                    {r.shortLabel}
                  </Button>
                );
              },
            )}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Assigned Portfolio"
          value={projects.length}
          sublabel="Projects accessible in current role"
          accent="navy"
          onClick={() => navigate('/projects')}
        />
        <KPICard
          label="Active Tasks"
          value={openTasks.length}
          sublabel="Open studio action items"
          accent="info"
          onClick={() => navigate('/planning/tasks')}
        />
        <KPICard
          label="Pending Approvals"
          value={pendingApprovals.length}
          sublabel="Awaiting review or client sign-off"
          accent="warning"
          onClick={() => navigate('/design/approvals')}
        />
        <KPICard
          label={activeRole === 'accountant' ? 'Overdue Invoices' : 'Open RFIs'}
          value={activeRole === 'accountant' ? overdueInvoices.length : openRfis.length}
          sublabel={
            activeRole === 'accountant'
              ? formatINRCompact(overdueInvoices.reduce((a, b) => a + b.outstandingAmount, 0))
              : 'Construction clarifications'
          }
          accent="danger"
          onClick={() => navigate(activeRole === 'accountant' ? '/finance/receivables' : '/construction/rfis')}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Priority Queue — Drawings & Reviews</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/drawings')}>
              Open Register
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {pendingDrawings.slice(0, 6).map((d) => (
              <div
                key={d.id}
                onClick={() => navigate(`/drawings/${d.id}/markup`)}
                className="py-2 flex items-center justify-between gap-2 cursor-pointer hover:bg-[var(--surface-alt)]/50 px-1 rounded"
              >
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">
                    <span className="font-mono-tech mr-1.5">{d.drawingNumber}</span>
                    {d.title}
                  </div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {d.projectName} · Rev {d.currentRevision}
                  </div>
                </div>
                <Badge variant="status">{d.status}</Badge>
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Active Production Tasks</h3>
            <Button variant="ghost" size="sm" onClick={() => navigate('/planning/tasks')}>
              Task Board
            </Button>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {openTasks.slice(0, 6).map((t) => (
              <div key={t.id} className="py-2 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{t.title}</div>
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {t.projectName} · Due {formatDate(t.dueDate, 'dd MMM')} · {t.assignedTo}
                  </div>
                </div>
                <Badge variant="status">{t.status}</Badge>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};
