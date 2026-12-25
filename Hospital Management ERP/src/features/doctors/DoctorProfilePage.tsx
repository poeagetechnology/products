import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const DoctorProfilePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState<'overview' | 'schedule' | 'appointments' | 'leave'>('overview');

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const doctor = await db.doctors.get(id);
    if (!doctor) return null;
    const [department, appointments, encounters, admissions, leaves] = await Promise.all([
      db.departments.get(doctor.departmentId),
      db.appointments.where('doctorId').equals(doctor.id).toArray(),
      db.encounters.where('doctorId').equals(doctor.id).toArray(),
      db.admissions.where('doctorId').equals(doctor.id).toArray(),
      db.leaveRequests.where('doctorId').equals(doctor.id).toArray(),
    ]);
    return { doctor, department, appointments, encounters, admissions, leaves };
  }, [id]);

  if (bundle === undefined) return <LoadingSkeleton rows={4} />;
  if (!bundle) {
    return (
      <div className="p-6 text-center">
        <Button size="sm" onClick={() => navigate('/doctors')}>Back to Doctors</Button>
      </div>
    );
  }

  const { doctor, department } = bundle;
  const affectedAppts = bundle.appointments.filter((a) =>
    bundle.leaves.some(
      (l) =>
        l.status === 'Approved' &&
        a.appointmentDate >= l.startDate &&
        a.appointmentDate <= l.endDate &&
        a.status !== 'Cancelled'
    )
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${doctor.name} (${doctor.code})`}
        description={`${department?.name ?? ''} • ${doctor.qualification} • Fictional Consultant Profile`}
        actions={<Button variant="outline" size="sm" onClick={() => navigate('/doctors')}>All Doctors</Button>}
      />

      {affectedAppts.length > 0 && (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs">
          <strong>Leave Schedule Notice:</strong> {affectedAppts.length} appointment(s) fall on approved leave dates and require manual rescheduling.
        </div>
      )}

      <div className="flex gap-1 border-b border-border pb-1">
        {(['overview', 'schedule', 'appointments', 'leave'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize ${
              tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <Card>
          <CardHeader><CardTitle>Consultant Profile Summary</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div><p className="text-muted-foreground">Status</p><StatusBadge status={doctor.status} /></div>
            <div><p className="text-muted-foreground">Consulting Room</p><p className="font-medium">{doctor.consultingRoom}</p></div>
            <div><p className="text-muted-foreground">Consultation Fee</p><p className="font-semibold tabular-nums">{formatINR(doctor.consultationFeePaise)}</p></div>
            <div><p className="text-muted-foreground">Follow-up Fee</p><p className="font-semibold tabular-nums">{formatINR(doctor.followUpFeePaise)}</p></div>
            <div><p className="text-muted-foreground">Total Encounters</p><p className="font-bold tabular-nums">{bundle.encounters.length}</p></div>
            <div><p className="text-muted-foreground">Assigned Admissions</p><p className="font-bold tabular-nums">{bundle.admissions.length}</p></div>
          </CardContent>
        </Card>
      )}

      {tab === 'schedule' && (
        <Card>
          <CardContent className="pt-4 text-xs space-y-2">
            <p><strong>Session Window:</strong> {doctor.sessionStart} – {doctor.sessionEnd}</p>
            <p><strong>Slot Duration:</strong> {doctor.slotDurationMinutes} minutes</p>
            <p><strong>Working Days:</strong> Mon – Sat</p>
          </CardContent>
        </Card>
      )}

      {tab === 'appointments' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Ref</th><th className="py-2 text-left">Date</th><th className="py-2 text-left">Time</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {bundle.appointments.slice(0, 20).map((a) => (
                  <tr key={a.id}><td className="py-2 font-mono">{a.referenceNumber}</td><td className="py-2">{a.appointmentDate}</td><td className="py-2">{a.startTime}</td><td className="py-2"><StatusBadge status={a.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'leave' && (
        <Card>
          <CardContent className="pt-4 space-y-2 text-xs">
            {bundle.leaves.length === 0 ? (
              <p className="text-muted-foreground">No leave records for this doctor.</p>
            ) : (
              bundle.leaves.map((l) => (
                <div key={l.id} className="flex items-center justify-between border-b border-border/50 pb-2">
                  <span>{l.leaveType}: {l.startDate} to {l.endDate}</span>
                  <StatusBadge status={l.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
};
