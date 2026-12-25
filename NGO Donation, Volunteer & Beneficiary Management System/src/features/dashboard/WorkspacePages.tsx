import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Bell, Calendar as CalIcon, CheckCheck, CheckSquare, Trash2 } from 'lucide-react';
import { db } from '@/database/db';
import { formatDate } from '@/utils/format';
import { Button, Card, EmptyState, PageHeader, StatusBadge } from '@/components/common/ui';
import { runAutomationEngine } from '@/services/automation.service';
import { toast } from 'sonner';

export function MyWorkspacePage() {
  const navigate = useNavigate();
  const tasks = useLiveQuery(
    () => db.tasks.filter((t) => !t.archived && t.status !== 'Completed').limit(8).toArray(),
    [],
    []
  );
  const apps = useLiveQuery(
    () => db.beneficiaryApplications.filter((a) => !a.archived && a.stage === 'Human Review').limit(6).toArray(),
    [],
    []
  );
  const followUps = useLiveQuery(
    () => db.donors.filter((d) => !d.archived && Boolean(d.followUpDate)).limit(6).toArray(),
    [],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Workspace"
        subtitle="Personal queue for active approvals, tasks, and donor follow-ups"
        actions={
          <Button onClick={() => navigate('/organization/tasks')}>
            <CheckSquare className="h-4 w-4" />
            Manage All Tasks
          </Button>
        }
      />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-sm font-bold">Open Tasks ({tasks.length})</h2>
          <div className="space-y-2">
            {tasks.map((t) => (
              <div key={t.id} className="rounded-lg border border-[var(--border)] p-2.5 text-xs">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{t.title}</span>
                  <StatusBadge status={t.priority} />
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">Due {formatDate(t.dueDate)} • {t.status}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-sm font-bold">Human Review Queue ({apps.length})</h2>
          <div className="space-y-2">
            {apps.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => navigate('/beneficiaries/applications')}
                className="w-full cursor-pointer rounded-lg border border-[var(--border)] p-2.5 text-left text-xs hover:bg-[var(--surface-elevated)]"
              >
                <div className="flex justify-between">
                  <span className="font-semibold">{a.ref}</span>
                  <StatusBadge status={a.stage} />
                </div>
                <div className="mt-1 text-[var(--text-secondary)]">{a.requestedAssistance}</div>
              </button>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <h2 className="mb-3 font-heading text-sm font-bold">Scheduled Donor Follow-ups ({followUps.length})</h2>
          <div className="space-y-2">
            {followUps.map((d) => (
              <div key={d.id} className="rounded-lg border border-[var(--border)] p-2.5 text-xs">
                <div className="font-semibold">{d.name}</div>
                <div className="mt-0.5 text-[var(--text-secondary)]">
                  Follow-up: {formatDate(d.followUpDate)} • {d.district}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function CalendarPage() {
  const events = useLiveQuery(
    () => db.events.filter((e) => !e.archived).toArray(),
    [],
    []
  );
  const meetings = useLiveQuery(
    () => db.meetings.filter((m) => !m.archived).toArray(),
    [],
    []
  );
  const compliance = useLiveQuery(
    () => db.complianceRecords.filter((c) => !c.archived && Boolean(c.dueDate)).limit(15).toArray(),
    [],
    []
  );

  const combined = [
    ...events.map((e) => ({ id: e.id, date: e.startDate, title: e.title, kind: 'Event', status: e.status, sub: e.district })),
    ...meetings.map((m) => ({ id: m.id, date: m.date, title: m.title, kind: 'Meeting', status: m.status, sub: m.location })),
    ...compliance.map((c) => ({ id: c.id, date: c.dueDate, title: c.category, kind: 'Compliance', status: c.status, sub: c.registrationRef })),
  ].sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Unified Calendar"
        subtitle="Events, board meetings, and configurable compliance dates across the organization"
      />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
        {combined.slice(0, 36).map((item) => (
          <Card key={`${item.kind}-${item.id}`} className="p-3.5">
            <div className="flex items-start justify-between gap-2">
              <span className="inline-flex items-center gap-1 rounded bg-[#166534]/10 px-2 py-0.5 text-[10px] font-semibold text-[#166534] dark:bg-emerald-500/20 dark:text-emerald-300">
                <CalIcon className="h-3 w-3" />
                {item.kind}
              </span>
              <StatusBadge status={item.status} />
            </div>
            <h3 className="mt-2 text-sm font-semibold text-[var(--text-primary)]">{item.title}</h3>
            <p className="mt-1 text-xs text-[var(--text-secondary)]">
              {formatDate(item.date)} • {item.sub}
            </p>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(
    () => db.notifications.orderBy('createdAt').reverse().toArray(),
    [],
    []
  );

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  const runNow = async () => {
    const count = await runAutomationEngine();
    toast.success(count > 0 ? `Generated ${count} new alerts.` : 'No new alerts detected.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notification Centre"
        subtitle="Automated frontend alerts generated from live IndexedDB operational checks"
        actions={
          <>
            <Button variant="outline" size="sm" onClick={runNow}>
              <Bell className="h-3.5 w-3.5" />
              Run Checks
            </Button>
            <Button size="sm" onClick={markAllRead}>
              <CheckCheck className="h-3.5 w-3.5" />
              Mark All Read
            </Button>
          </>
        }
      />
      {notifications.length === 0 ? (
        <EmptyState title="All caught up" description="No active alerts right now." />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n) => (
            <Card
              key={n.id}
              className={`flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between ${
                n.read ? 'opacity-70' : 'border-l-4 border-l-[#166534]'
              }`}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-[var(--surface-elevated)] px-2 py-0.5 text-[10px] font-semibold text-[var(--text-secondary)]">
                    {n.category}
                  </span>
                  <StatusBadge status={n.priority} />
                  <h3 className="text-sm font-semibold text-[var(--text-primary)]">{n.title}</h3>
                </div>
                <p className="mt-1 text-xs text-[var(--text-secondary)]">{n.description}</p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await db.notifications.update(n.id, { read: true });
                    navigate(n.route);
                  }}
                >
                  Open
                </Button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => db.notifications.delete(n.id)}
                  title="Dismiss"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
