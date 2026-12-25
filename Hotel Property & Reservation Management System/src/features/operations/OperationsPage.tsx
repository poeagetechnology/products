import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { LogIn, LogOut, ClipboardList, Wrench, ConciergeBell, Users } from 'lucide-react';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { PageHeader, KpiCard } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { Button, Card, CardContent, CardHeader, CardTitle } from '@/components/ui/primitives';
import { formatDate, formatINR } from '@/utils/format';

export function OperationsPage() {
  const navigate = useNavigate();
  const { propertyId, businessDate, propertyName, isAllProperties } = usePropertyScope();

  const data = useLiveQuery(async () => {
    const scope = <T extends { propertyId: string }>(a: T[]) => isAllProperties ? a : a.filter((x) => x.propertyId === propertyId);
    const [res, stays, hk, mnt, reqs, folios] = await Promise.all([
      db.reservations.toArray(),
      db.stays.toArray(),
      db.housekeepingTasks.toArray(),
      db.maintenanceTickets.toArray(),
      db.guestRequests.toArray(),
      db.folios.toArray(),
    ]);
    return {
      arrivals: scope(res).filter((r) => r.checkInDate === businessDate && ['confirmed', 'room_assigned', 'tentative'].includes(r.status)),
      inHouse: scope(stays).filter((s) => s.status === 'active'),
      departures: scope(stays).filter((s) => s.status === 'active' && s.expectedCheckOutDate <= businessDate),
      hkPending: scope(hk).filter((h) => h.status !== 'completed'),
      openMnt: scope(mnt).filter((m) => m.status === 'open' || m.status === 'in_progress'),
      openReqs: scope(reqs).filter((r) => r.status === 'open' || r.status === 'in_progress'),
      outstandingFolios: scope(folios).filter((f) => f.balance > 0),
    };
  }, [propertyId, businessDate, isAllProperties]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hotel Operations Control Centre"
        description={`${propertyName} • Daily operational queue for ${formatDate(businessDate)}`}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <KpiCard label="Expected Arrivals" value={data?.arrivals.length ?? 0} icon={LogIn} tone="champagne" onClick={() => navigate('/arrivals')} />
        <KpiCard label="In-house Stays" value={data?.inHouse.length ?? 0} icon={Users} tone="info" onClick={() => navigate('/in-house')} />
        <KpiCard label="Due Departures" value={data?.departures.length ?? 0} icon={LogOut} tone="warning" onClick={() => navigate('/departures')} />
        <KpiCard label="HK Open Tasks" value={data?.hkPending.length ?? 0} icon={ClipboardList} tone="warning" onClick={() => navigate('/housekeeping')} />
        <KpiCard label="Open Maintenance" value={data?.openMnt.length ?? 0} icon={Wrench} tone="danger" onClick={() => navigate('/maintenance')} />
        <KpiCard label="Guest Requests" value={data?.openReqs.length ?? 0} icon={ConciergeBell} tone="info" onClick={() => navigate('/guest-requests')} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Pending Housekeeping Queue</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/housekeeping')}>Open Board</Button>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {(data?.hkPending ?? []).slice(0, 6).map((t) => (
              <div key={t.id} className="flex items-center justify-between py-2.5 text-[13px]">
                <div>
                  <div className="font-medium">Room {t.roomNumber} — {t.category}</div>
                  <div className="text-[11.5px] text-muted-foreground">{t.referenceNumber} • Due {t.dueTime}</div>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <CardTitle>Outstanding Guest Folios</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/folios')}>View Folios</Button>
          </CardHeader>
          <CardContent className="divide-y divide-border">
            {(data?.outstandingFolios ?? []).slice(0, 6).map((f) => (
              <div key={f.id} className="flex items-center justify-between py-2.5 text-[13px]">
                <div>
                  <div className="font-medium">{f.guestName} {f.roomNumber ? `(Rm ${f.roomNumber})` : ''}</div>
                  <div className="text-[11.5px] text-muted-foreground">{f.referenceNumber}</div>
                </div>
                <span className="font-semibold tabular-nums text-warning">{formatINR(f.balance)}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TodayActivityPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('createdAt').reverse().limit(40).toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Today's Activity Stream" description="Chronological feed of front office, housekeeping, finance, and system events." />
      <Card>
        <CardContent className="divide-y divide-border p-0">
          {logs.map((l) => (
            <div key={l.id} className="flex items-start justify-between gap-4 px-4 py-3 text-[13px]">
              <div className="min-w-0">
                <div className="font-medium text-foreground">{l.action} <span className="font-mono text-[11.5px] text-muted-foreground">• {l.reference}</span></div>
                <div className="text-[12px] text-muted-foreground mt-0.5">{l.description}</div>
              </div>
              <div className="text-right shrink-0 text-[11px] text-muted-foreground">
                <div>{l.module}</div>
                <div>{l.demoUser}</div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
