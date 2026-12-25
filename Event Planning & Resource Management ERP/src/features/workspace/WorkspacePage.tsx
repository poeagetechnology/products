import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { CheckCircle2, Clock, Calendar, AlertTriangle, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DEMO_ROLES } from '@/config/roles';
import { PageHeader, KpiCard, SectionCard } from '@/components/ui/primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { daysUntil, formatDate } from '@/utils/format';

export function WorkspacePage() {
  const navigate = useNavigate();
  const { activeRoleId, activeUserName, activeUserId } = useAppStore();
  const role = DEMO_ROLES[activeRoleId];

  const events = useLiveQuery(() => db.events.toArray(), []) ?? [];
  const tasks = useLiveQuery(() => db.eventTasks.toArray(), []) ?? [];
  const notifications = useLiveQuery(() => db.notifications.filter((n) => !n.isRead).toArray(), []) ?? [];

  const myTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled').slice(0, 12);
  const overdueTasks = tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Cancelled' && daysUntil(t.dueDate) < 0);
  const assignedEvents = events.filter((e) => !['Archived', 'Cancelled'].includes(e.status)).slice(0, 6);

  const completeTask = async (id: string) => {
    await db.eventTasks.update(id, { status: 'Completed', progress: 100, completedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
    toast.success('Task marked complete');
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={`Welcome, ${activeUserName}`}
        description={`Personalized workspace for demo role: ${role.label} — ${role.description}`}
        badge={<StatusBadge status="Active" showIcon={false} />}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Open Tasks" value={myTasks.length} icon={CheckCircle2} tone="indigo" onClick={() => navigate('/tasks')} />
        <KpiCard label="Overdue Tasks" value={overdueTasks.length} icon={AlertTriangle} tone={overdueTasks.length > 0 ? 'error' : 'success'} onClick={() => navigate('/tasks')} />
        <KpiCard label="Active Events" value={assignedEvents.length} icon={Calendar} tone="violet" onClick={() => navigate('/events')} />
        <KpiCard label="Unread Alerts" value={notifications.length} icon={Clock} tone="warning" onClick={() => navigate('/notifications')} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <SectionCard title="My Priority Tasks" subtitle="Mark items complete directly from your workspace.">
          <div className="divide-y divide-border">
            {myTasks.map((t) => {
              const evt = events.find((e) => e.id === t.eventId);
              return (
                <div key={t.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-foreground">{t.title}</p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {evt?.name || 'Event'} · Due {formatDate(t.dueDate)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge status={t.priority} showIcon={false} />
                    <button
                      type="button"
                      onClick={() => completeTask(t.id)}
                      className="rounded border border-emerald-300 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-100 dark:bg-emerald-950/50 dark:text-emerald-300"
                    >
                      Done
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </SectionCard>

        <SectionCard title="Assigned Events" subtitle="Jump straight into your event workspaces.">
          <div className="space-y-2.5">
            {assignedEvents.map((e) => (
              <button
                key={e.id}
                type="button"
                onClick={() => navigate(`/events/${e.id}`)}
                className="flex w-full items-center justify-between gap-3 rounded-lg border border-border p-3 text-left hover:bg-secondary/60"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-[10px] text-muted-foreground">{e.refNumber}</span>
                    <StatusBadge status={e.status} />
                  </div>
                  <p className="mt-1 truncate text-xs font-semibold text-foreground">{e.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatDate(e.startDate)} · {e.city}</p>
                </div>
                <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
              </button>
            ))}
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
