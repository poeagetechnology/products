import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarCheck, CheckCircle2, Clock, ListOrdered, RefreshCw, ScanLine, Users } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { getRoleById } from '@/config/roles';
import { Button, Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, todayISO } from '@/utils/format';

export function TodayOperationsPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const today = todayISO();

  const data = useLiveQuery(async () => {
    const [appointments, walkIns, checkIns, employees] = await Promise.all([
      db.appointments.where('date').equals(today).toArray(),
      db.walkInQueue.toArray(),
      db.memberCheckIns.toArray(),
      db.employees.toArray(),
    ]);
    return { appointments, walkIns, checkIns, employees };
  }, [today]);

  if (!data) return null;
  const br = (id: string) => activeBranchId === 'all' || id === activeBranchId;
  const apts = data.appointments.filter((a) => br(a.branchId));
  const queue = data.walkIns.filter((w) => br(w.branchId) && ['Waiting', 'Assigned', 'In Service'].includes(w.status));
  const onDuty = data.employees.filter((e) => br(e.branchId) && e.dutyStatus === 'On Duty');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Operations"
        description="Live floor view of appointments, walk-in queue, member check-ins, and staff on duty."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/members/check-in')}>
              <ScanLine className="w-4 h-4" /> Member Check-In
            </Button>
            <Button onClick={() => navigate('/appointments')}>
              <CalendarCheck className="w-4 h-4" /> All Appointments
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Appointments Today" value={apts.length} icon={<CalendarCheck className="w-4 h-4" />} />
        <KpiCard label="Walk-In Queue Active" value={queue.length} icon={<ListOrdered className="w-4 h-4" />} tone="bronze" />
        <KpiCard label="Staff On Duty" value={onDuty.length} icon={<Users className="w-4 h-4" />} tone="success" />
        <KpiCard label="Completed Today" value={apts.filter((a) => a.status === 'Completed').length} icon={<CheckCircle2 className="w-4 h-4" />} tone="info" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-heading text-sm font-semibold">Today&apos;s Appointment Schedule</h3>
            <span className="text-xs text-muted-foreground">{apts.length} bookings</span>
          </div>
          <div className="divide-y divide-border/60 max-h-96 overflow-y-auto">
            {apts.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">No appointments scheduled today.</div>
            ) : (
              apts.map((a) => (
                <div key={a.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">
                      <span className="ref-code text-xs text-muted-foreground mr-2">{a.startTime}</span>
                      {a.serviceName}
                    </div>
                    <div className="text-xs text-muted-foreground">{a.refNumber} · {a.durationMinutes} min</div>
                  </div>
                  <StatusBadge status={a.status} />
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="px-4 py-3 border-b border-border flex items-center justify-between">
            <h3 className="font-heading text-sm font-semibold">Active Walk-In Queue</h3>
            <button onClick={() => navigate('/appointments/walk-ins')} className="text-xs text-primary hover:underline">
              Manage Queue →
            </button>
          </div>
          <div className="divide-y divide-border/60 max-h-96 overflow-y-auto">
            {queue.length === 0 ? (
              <div className="p-8 text-center text-xs text-muted-foreground">Walk-in queue is currently clear.</div>
            ) : (
              queue.map((w) => (
                <div key={w.id} className="px-4 py-3 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-9 h-9 rounded-lg bg-primary/10 text-primary font-mono text-xs font-semibold flex items-center justify-center shrink-0">
                      #{w.queueNumber}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{w.customerName}</div>
                      <div className="text-xs text-muted-foreground truncate">
                        {w.requestedService} · Wait ~{w.estimatedWaitMin}m
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={w.status} />
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function MyWorkspacePage() {
  const { activeRoleId } = useAppStore();
  const role = getRoleById(activeRoleId);
  const navigate = useNavigate();

  const data = useLiveQuery(async () => {
    const [renewals, followUps, commissions, leaves] = await Promise.all([
      db.membershipRenewals.toArray(),
      db.customerFollowUps.toArray(),
      db.commissionRecords.toArray(),
      db.leaveRequests.toArray(),
    ]);
    return { renewals, followUps, commissions, leaves };
  }, []);

  if (!data) return null;

  const pendingRenewals = data.renewals.filter((r) => r.status !== 'Renewed' && r.status !== 'Not Renewing').slice(0, 8);
  const pendingFollowUps = data.followUps.filter((f) => f.status !== 'Completed').slice(0, 8);
  const pendingComm = data.commissions.filter((c) => c.status === 'Under Review' || c.status === 'Pending Qualification');
  const pendingLeaves = data.leaves.filter((l) => l.status === 'Submitted');

  return (
    <div className="space-y-5">
      <PageHeader
        title={`My Workspace — ${role.name}`}
        description={role.description}
        actions={
          <Button variant="outline" onClick={() => navigate('/billing/pos')}>
            Open POS
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Renewals Pending" value={pendingRenewals.length} icon={<RefreshCw className="w-4 h-4" />} tone="bronze" onClick={() => navigate('/memberships/renewals')} />
        <KpiCard label="Open Follow-Ups" value={pendingFollowUps.length} icon={<Clock className="w-4 h-4" />} tone="info" onClick={() => navigate('/customers/follow-ups')} />
        <KpiCard label="Commission Reviews" value={pendingComm.length} icon={<CheckCircle2 className="w-4 h-4" />} tone="warning" onClick={() => navigate('/staff/commissions')} />
        <KpiCard label="Leave Approvals" value={pendingLeaves.length} icon={<Users className="w-4 h-4" />} tone="error" onClick={() => navigate('/staff/leave')} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-4">
          <h3 className="font-heading text-sm font-semibold mb-3">Priority Renewal Pipeline</h3>
          <div className="divide-y divide-border/60">
            {pendingRenewals.map((r) => (
              <div key={r.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div>
                  <span className="ref-code font-medium">{r.refNumber}</span> · Expiry {r.expiryDate}
                  <div className="text-muted-foreground">{formatCurrency(r.renewalAmountPaise)}</div>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <h3 className="font-heading text-sm font-semibold mb-3">Upcoming Follow-Up Tasks</h3>
          <div className="divide-y divide-border/60">
            {pendingFollowUps.map((f) => (
              <div key={f.id} className="py-2.5 flex items-center justify-between text-xs gap-2">
                <div>
                  <div className="font-medium">{f.category}</div>
                  <div className="text-muted-foreground">{f.scheduledDate} at {f.scheduledTime}</div>
                </div>
                <StatusBadge status={f.status} />
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
