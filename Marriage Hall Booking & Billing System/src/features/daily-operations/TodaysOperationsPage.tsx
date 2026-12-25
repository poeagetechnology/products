import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Activity, BedDouble, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import { db } from '@/database/db';
import { Button, Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatDate, formatINR, todayISO } from '@/utils/format';

export const TodaysOperationsPage: React.FC = () => {
  const navigate = useNavigate();
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [bookings, halls, hkTasks, roomRes, checklists] = await Promise.all([
      db.bookings.toArray(),
      db.halls.toArray(),
      db.housekeepingTasks.toArray(),
      db.roomReservations.toArray(),
      db.functionChecklists.toArray(),
    ]);
    return { bookings, halls, hkTasks, roomRes, checklists };
  }, []);

  if (!data) return null;

  const todaysBookings = data.bookings.filter((b) => b.functionDate === today && b.status !== 'Cancelled');
  const todayTasks = data.hkTasks.filter((t) => t.scheduledDate === today || t.status === 'In Progress');
  const activeRooms = data.roomRes.filter((r) => r.status === 'Checked In' || r.status === 'Reserved').slice(0, 12);
  const pendingChecklists = data.checklists.filter((c) => c.dueDate === today && c.status !== 'Completed');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Operations Control"
        description={`Live event-day command centre for ${formatDate(today)}.`}
        actions={
          <Button onClick={() => navigate('/bookings/new')}>
            <Plus className="w-4 h-4" /> Quick Booking
          </Button>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Functions Today" value={todaysBookings.length} icon={Activity} accent="primary" />
        <KpiCard label="Pending Checklists" value={pendingChecklists.length} icon={ClipboardCheck} accent="warning" />
        <KpiCard label="Active Housekeeping" value={todayTasks.length} icon={CheckCircle2} accent="info" />
        <KpiCard label="Active Room Allocations" value={activeRooms.length} icon={BedDouble} accent="gold" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {todaysBookings.length === 0 ? (
          <Card className="p-8 col-span-full text-center text-sm text-muted">
            No confirmed functions scheduled for today ({formatDate(today)}).
          </Card>
        ) : (
          todaysBookings.map((b) => {
            const hall = data.halls.find((h) => h.id === b.hallId);
            return (
              <Card key={b.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] text-primary font-semibold">{b.refNo}</div>
                    <h3 className="text-base font-bold text-foreground">{b.functionName}</h3>
                    <div className="text-xs text-muted">{b.customerName} • {hall?.name}</div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs bg-surface-secondary/60 p-3 rounded-[8px]">
                  <div><span className="text-muted block">Manager</span><strong>{b.assignedManager}</strong></div>
                  <div><span className="text-muted block">Readiness</span><strong className="text-gold">{b.readinessScore}%</strong></div>
                  <div><span className="text-muted block">Guests</span><strong>{b.expectedGuests}</strong></div>
                  <div><span className="text-muted block">Balance</span><strong className="text-danger tabular-nums">{formatINR(b.balancePaise)}</strong></div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="flex-1" onClick={() => navigate(`/bookings/${b.id}`)}>
                    Open Workspace
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => navigate('/operations/check-in')}>
                    Handover
                  </Button>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
};
