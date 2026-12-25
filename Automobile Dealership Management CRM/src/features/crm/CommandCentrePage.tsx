import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bell, CheckCheck, Compass, Trash2, Users } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { formatDate, formatINR } from '@/lib/utils';
import { PageHeader, KpiCard } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import type { SalesLead } from '@/types/models';
import { toast } from 'sonner';

export function CommandCentrePage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [view, setView] = useState<'table' | 'consultants'>('table');
  const leads = (useLiveQuery(() => db.leads.toArray(), []) ?? []).filter(
    (l) => branchId === 'all' || l.branchId === branchId
  );
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const bookings = (useLiveQuery(() => db.bookings.toArray(), []) ?? []).filter(
    (b) => branchId === 'all' || b.branchId === branchId
  );
  const targets = useLiveQuery(() => db.salesTargets.toArray(), []) ?? [];
  const models = useLiveQuery(() => db.models.toArray(), []) ?? [];

  const consultantStats = useMemo(() => {
    const consultants = staff.filter(
      (s) => s.role === 'sales_consultant' && (branchId === 'all' || s.branchId === branchId)
    );
    return consultants.map((c) => {
      const cLeads = leads.filter((l) => l.consultantId === c.id);
      const cBookings = bookings.filter((b) => b.consultantId === c.id && b.status !== 'Cancelled');
      const delivered = cLeads.filter((l) => l.stage === 'Vehicle Delivered').length;
      const target = targets.find((t) => t.consultantId === c.id)?.unitTarget ?? (c.monthlyUnitTarget || 6);
      const achievement = target > 0 ? Math.min(150, Math.round((cBookings.length / target) * 100)) : 0;
      return {
        id: c.id,
        name: c.name,
        leads: cLeads.length,
        hot: cLeads.filter((l) => l.priority === 'Hot').length,
        bookings: cBookings.length,
        delivered,
        target,
        achievement,
        pipelineValue: cLeads
          .filter((l) => l.stage !== 'Lost' && l.stage !== 'Vehicle Delivered')
          .reduce((s, l) => s + l.estimatedValuePaise, 0),
      };
    });
  }, [staff, leads, bookings, targets, branchId]);

  const hotLeads = leads.filter((l) => l.priority === 'Hot' && !['Lost', 'Vehicle Delivered'].includes(l.stage));
  const negotiating = leads.filter((l) => l.stage === 'Negotiation');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Command Centre"
        subtitle="Manager workspace for pipeline velocity, consultant distribution, and target tracking"
        actions={
          <div className="flex items-center rounded-md border border-border bg-card p-0.5">
            <button
              type="button"
              onClick={() => setView('table')}
              className={`px-3 py-1.5 rounded text-[12px] font-medium transition-colors ${view === 'table' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Priority Pipeline
            </button>
            <button
              type="button"
              onClick={() => setView('consultants')}
              className={`px-3 py-1.5 rounded text-[12px] font-medium transition-colors ${view === 'consultants' ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            >
              Consultant Load
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Active Pipeline" value={leads.filter((l) => !['Lost', 'Vehicle Delivered'].includes(l.stage)).length} icon={Compass} accent="primary" />
        <KpiCard label="Hot Opportunities" value={hotLeads.length} icon={Users} accent="danger" />
        <KpiCard label="In Negotiation" value={negotiating.length} icon={Compass} accent="warning" />
        <KpiCard
          label="Active Pipeline Value"
          value={formatINR(
            leads.filter((l) => !['Lost', 'Vehicle Delivered'].includes(l.stage)).reduce((s, l) => s + l.estimatedValuePaise, 0),
            { compact: true }
          )}
          icon={Compass}
          accent="success"
        />
      </div>

      {view === 'table' ? (
        <DataTable<SalesLead>
          data={leads.filter((l) => !['Lost', 'Vehicle Delivered'].includes(l.stage))}
          exportFilename="command-centre-pipeline"
          columns={[
            { key: 'leadRef', header: 'Lead Ref', render: (r) => <span className="font-code text-[12px] font-medium">{r.leadRef}</span> },
            { key: 'customerName', header: 'Customer' },
            { key: 'model', header: 'Interested Model', accessor: (r) => models.find((m) => m.id === r.modelId)?.name ?? '—' },
            { key: 'stage', header: 'Stage', render: (r) => <StatusBadge status={r.stage} /> },
            { key: 'priority', header: 'Priority', render: (r) => <StatusBadge status={r.priority} /> },
            { key: 'estimatedValuePaise', header: 'Est. Value', align: 'right', render: (r) => formatINR(r.estimatedValuePaise, { compact: true }) },
            { key: 'consultant', header: 'Consultant', accessor: (r) => staff.find((s) => s.id === r.consultantId)?.name ?? '—' },
            { key: 'nextFollowUpDate', header: 'Next Follow-up', render: (r) => formatDate(r.nextFollowUpDate) },
          ]}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {consultantStats.map((c) => (
            <div key={c.id} className="panel-card p-4 space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="font-display font-semibold text-[15px]">{c.name}</h3>
                  <p className="text-[12px] text-muted-foreground">{c.leads} active leads • {c.hot} hot</p>
                </div>
                <StatusBadge status={c.achievement >= 80 ? 'Active' : 'Warm'} />
              </div>
              <div className="grid grid-cols-3 gap-2 text-center bg-surface/60 rounded-lg p-2.5 text-[12px]">
                <div>
                  <div className="text-muted-foreground text-[10.5px]">Bookings</div>
                  <div className="font-semibold tabular-nums">{c.bookings}</div>
                </div>
                <div>
                  <div className="text-muted-foreground text-[10.5px]">Target</div>
                  <div className="font-semibold tabular-nums">{c.target}</div>
                </div>
                <div>
                  <div className="text-muted-foreground text-[10.5px]">Delivered</div>
                  <div className="font-semibold tabular-nums">{c.delivered}</div>
                </div>
              </div>
              <div>
                <div className="flex justify-between text-[11.5px] mb-1">
                  <span className="text-muted-foreground">Target Achievement</span>
                  <span className="font-semibold tabular-nums">{c.achievement}%</span>
                </div>
                <div className="h-2 rounded-full bg-surface overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, c.achievement)}%` }} />
                </div>
              </div>
              <div className="text-[12px] text-muted-foreground">
                Pipeline Value: <strong className="text-foreground">{formatINR(c.pipelineValue, { compact: true })}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const notifications = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];

  const markAllRead = async () => {
    await db.notifications.toCollection().modify({ read: true });
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications Centre"
        subtitle="Locally generated operational alerts across leads, stock, deliveries, and accounts"
        actions={
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-card hover:bg-surface text-[12.5px] font-medium"
          >
            <CheckCheck className="h-4 w-4" />
            Mark All Read
          </button>
        }
      />

      <div className="space-y-2.5">
        {notifications.length === 0 ? (
          <div className="panel-card p-10 text-center text-muted-foreground">
            <Bell className="h-8 w-8 mx-auto mb-2 opacity-40" />
            All caught up — no active notifications.
          </div>
        ) : (
          notifications.map((n) => (
            <div
              key={n.id}
              className={`panel-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${!n.read ? 'border-l-4 border-l-primary' : ''}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-[14px]">{n.title}</span>
                  <StatusBadge status={n.priority} />
                  <span className="text-[11px] text-muted-foreground px-2 py-0.5 rounded bg-surface">{n.category}</span>
                </div>
                <p className="text-[12.5px] text-muted-foreground mt-1">{n.message}</p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={async () => {
                    await db.notifications.update(n.id, { read: true });
                    navigate(n.linkTo);
                  }}
                  className="h-8 px-3 rounded-md bg-primary/10 text-primary hover:bg-primary/20 text-[12px] font-medium"
                >
                  Open Module
                </button>
                <button
                  type="button"
                  onClick={() => db.notifications.update(n.id, { dismissed: true })}
                  className="h-8 w-8 inline-flex items-center justify-center rounded-md border border-border hover:bg-surface text-muted-foreground"
                  aria-label="Dismiss notification"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function OperationalCalendarPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const testDrives = (useLiveQuery(() => db.testDrives.toArray(), []) ?? []).filter(
    (t) => branchId === 'all' || t.branchId === branchId
  );
  const deliveries = (useLiveQuery(() => db.deliveries.toArray(), []) ?? []).filter(
    (d) => branchId === 'all' || d.branchId === branchId
  );
  const followUps = (useLiveQuery(() => db.followUps.toArray(), []) ?? []).filter(
    (f) => branchId === 'all' || f.branchId === branchId
  );

  const events = useMemo(() => {
    const items = [
      ...testDrives.map((t) => ({ id: t.id, date: t.date, time: t.time, title: `Test Drive: ${t.customerName}`, ref: t.testDriveRef, type: 'Test Drive', status: t.status })),
      ...deliveries.map((d) => ({ id: d.id, date: d.scheduledDate, time: d.scheduledTime, title: `Delivery: ${d.customerName}`, ref: d.deliveryRef, type: 'Delivery', status: d.status })),
      ...followUps.slice(0, 40).map((f) => ({ id: f.id, date: f.date, time: f.time, title: `Follow-up: ${f.customerName}`, ref: f.type, type: 'Follow-up', status: f.status })),
    ];
    return items.sort((a, b) => a.date.localeCompare(b.date));
  }, [testDrives, deliveries, followUps]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Operational Calendar"
        subtitle="Unified schedule of test drives, vehicle deliveries, and customer follow-ups"
      />
      <DataTable
        data={events}
        searchPlaceholder="Search scheduled events…"
        exportFilename="operational-calendar"
        columns={[
          { key: 'date', header: 'Date', render: (r) => <span className="font-medium">{formatDate(r.date)}</span> },
          { key: 'time', header: 'Time', render: (r) => <span className="font-code text-[12px]">{r.time}</span> },
          { key: 'type', header: 'Event Type', render: (r) => <StatusBadge status={r.type} /> },
          { key: 'title', header: 'Details' },
          { key: 'ref', header: 'Reference', render: (r) => <span className="font-code text-[11.5px] text-muted-foreground">{r.ref}</span> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}
