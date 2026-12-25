import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, Trash2, Calendar as CalendarIcon, Gauge, PhoneCall, Truck, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate } from '@/lib/utils';

export function OperationalCalendarPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [filter, setFilter] = useState<'all' | 'test_drive' | 'delivery' | 'follow_up' | 'service'>('all');

  const testDrives = useLiveQuery(() => db.testDrives.toArray(), []) ?? [];
  const deliveries = useLiveQuery(() => db.deliveries.toArray(), []) ?? [];
  const followUps = useLiveQuery(() => db.followUps.toArray(), []) ?? [];
  const services = useLiveQuery(() => db.serviceAppointments.toArray(), []) ?? [];

  const events = useMemo(() => {
    const list: Array<{ id: string; date: string; time: string; type: string; kind: string; title: string; status: string }> = [];
    const ok = (b: string) => branchId === 'all' || b === branchId;
    testDrives.filter((t) => ok(t.branchId)).forEach((t) => list.push({ id: t.id, date: t.date, time: t.time, type: 'Test Drive', kind: 'test_drive', title: `${t.customerName} (${t.testDriveRef})`, status: t.status }));
    deliveries.filter((d) => ok(d.branchId)).forEach((d) => list.push({ id: d.id, date: d.scheduledDate, time: d.scheduledTime, type: 'Delivery', kind: 'delivery', title: `${d.customerName} (${d.deliveryRef})`, status: d.status }));
    followUps.filter((f) => ok(f.branchId) && f.status !== 'Completed').slice(0, 60).forEach((f) => list.push({ id: f.id, date: f.date, time: f.time, type: 'Follow-up', kind: 'follow_up', title: `${f.customerName} — ${f.type}`, status: f.status }));
    services.filter((s) => ok(s.branchId)).forEach((s) => list.push({ id: s.id, date: s.date, time: s.time, type: 'Service', kind: 'service', title: `${s.customerName} (${s.appointmentRef})`, status: s.status }));
    return list
      .filter((e) => filter === 'all' || e.kind === filter)
      .sort((a, b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  }, [testDrives, deliveries, followUps, services, branchId, filter]);

  const iconFor = (k: string) =>
    k === 'test_drive' ? <Gauge className="h-4 w-4 text-indigo-600" />
    : k === 'delivery' ? <Truck className="h-4 w-4 text-emerald-600" />
    : k === 'service' ? <Wrench className="h-4 w-4 text-amber-600" />
    : <PhoneCall className="h-4 w-4 text-primary" />;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Operational Calendar"
        subtitle="Unified dealership schedule across test drives, deliveries, follow-ups, and service bays"
        actions={
          <div className="flex gap-1.5 flex-wrap">
            {([
              ['all', 'All'],
              ['test_drive', 'Test Drives'],
              ['delivery', 'Deliveries'],
              ['follow_up', 'Follow-ups'],
              ['service', 'Service'],
            ] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-3 h-8 rounded-md text-[12px] font-medium border transition-colors ${
                  filter === id ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:bg-surface'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        }
      />

      <div className="panel-card divide-y divide-border">
        {events.slice(0, 80).map((ev) => (
          <div key={ev.id} className="p-3.5 flex items-center justify-between gap-3 hover:bg-surface/40">
            <div className="flex items-center gap-3 min-w-0">
              <div className="h-9 w-9 rounded-lg bg-surface flex items-center justify-center shrink-0">
                {iconFor(ev.kind)}
              </div>
              <div className="min-w-0">
                <div className="text-[13px] font-medium truncate">{ev.title}</div>
                <div className="text-[11.5px] text-muted-foreground flex items-center gap-2">
                  <CalendarIcon className="h-3 w-3" /> {formatDate(ev.date)} • {ev.time} • {ev.type}
                </div>
              </div>
            </div>
            <StatusBadge status={ev.status} />
          </div>
        ))}
      </div>
    </div>
  );
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const [cat, setCat] = useState('All');
  const notifications = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];
  const filtered = cat === 'All' ? notifications : notifications.filter((n) => n.category === cat);
  const categories = ['All', ...new Set(notifications.map((n) => n.category))];

  const markAllRead = async () => {
    for (const n of notifications) {
      if (!n.read) await db.notifications.update(n.id, { read: true });
    }
    toast.success('All notifications marked as read');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Notifications Centre"
        subtitle="Locally generated operational alerts across CRM, stock, finance, delivery, and after-sales"
        actions={
          <button
            type="button"
            onClick={markAllRead}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-md border border-border bg-card hover:bg-surface text-[12.5px] font-medium"
          >
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </button>
        }
      />

      <div className="flex gap-1.5 flex-wrap">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCat(c)}
            className={`px-3 h-8 rounded-md text-[12px] font-medium border ${
              cat === c ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-border hover:bg-surface'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="space-y-2.5">
        {filtered.length === 0 && (
          <div className="panel-card p-10 text-center text-muted-foreground text-[13px]">
            No active notifications in this category.
          </div>
        )}
        {filtered.map((n) => (
          <div
            key={n.id}
            className={`panel-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              !n.read ? 'border-l-4 border-l-primary' : ''
            }`}
          >
            <div className="flex items-start gap-3 min-w-0">
              <Bell className={`h-4 w-4 mt-0.5 shrink-0 ${!n.read ? 'text-primary' : 'text-muted-foreground'}`} />
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-[13.5px]">{n.title}</span>
                  <StatusBadge status={n.priority} />
                  <span className="text-[11px] text-muted-foreground">{n.category}</span>
                </div>
                <p className="text-[12.5px] text-muted-foreground mt-0.5">{n.message}</p>
              </div>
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
                onClick={async () => {
                  await db.notifications.update(n.id, { dismissed: true });
                  toast.success('Notification dismissed');
                }}
                className="h-8 w-8 rounded-md border border-border inline-flex items-center justify-center text-muted-foreground hover:bg-surface"
                aria-label="Dismiss notification"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
