import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Armchair, CheckCircle2, Clock, Stethoscope, UserCheck } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { todayISO, formatTimeDisplay, nowISO } from '@/utils/date';
import {
  Button, Card, CardContent, CardHeader, CardTitle, NativeSelect, PageHeader, StatCard, StatusBadge,
} from '@/components/ui/primitives';
import { checkInAndCreateConsultation, logActivity } from '@/domain/services';
import { toast } from 'sonner';
import type { AppointmentStatus } from '@/types/models';

const QUEUE_COLUMNS: { title: string; statuses: AppointmentStatus[] }[] = [
  { title: 'Scheduled / Confirmed', statuses: ['Scheduled', 'Confirmed'] },
  { title: 'Checked In / Waiting', statuses: ['Checked In', 'Waiting'] },
  { title: 'In Consultation / Treatment', statuses: ['In Consultation', 'In Treatment'] },
  { title: 'Completed', statuses: ['Completed'] },
];

export const TodayClinicPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [date, setDate] = useState(todayISO());
  const [dentistFilter, setDentistFilter] = useState('all');

  const data = useLiveQuery(async () => {
    const [appointments, patients, dentists, chairs] = await Promise.all([
      db.appointments.where('date').equals(date).toArray(),
      db.patients.toArray(),
      db.dentists.toArray(),
      db.chairs.toArray(),
    ]);
    return { appointments, patients, dentists, chairs };
  }, [date]);

  const view = useMemo(() => {
    if (!data) return null;
    const appts = data.appointments
      .filter((a) => (branchId === 'all' || a.branchId === branchId) && (dentistFilter === 'all' || a.dentistId === dentistFilter))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    const patMap = new Map(data.patients.map((p) => [p.id, p]));
    const denMap = new Map(data.dentists.map((d) => [d.id, d]));
    const chrMap = new Map(data.chairs.map((c) => [c.id, c]));
    const chairs = data.chairs.filter((c) => branchId === 'all' || c.branchId === branchId);
    return { appts, patMap, denMap, chrMap, chairs, dentists: data.dentists };
  }, [data, branchId, dentistFilter]);

  const updateStatus = async (apptId: string, status: AppointmentStatus, chairId?: string) => {
    await db.appointments.update(apptId, { status, updatedAt: nowISO() });
    if (chairId && status === 'Completed') {
      await db.chairs.update(chairId, { status: 'Turnover Pending', updatedAt: nowISO() });
    }
    await logActivity('Today Clinic', 'Status Update', `Updated appointment status to ${status}`);
    toast.success(`Appointment marked ${status}.`);
  };

  if (!view) return null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Today's Clinic Workspace"
        description="Real-time local queue board, chair readiness, and daily administrative workflow."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="h-9 rounded-input border border-border bg-surface px-3 text-xs font-medium text-text-primary"
            />
            <NativeSelect className="w-48 text-xs" value={dentistFilter} onChange={(e) => setDentistFilter(e.target.value)}>
              <option value="all">All Dentists</option>
              {view.dentists.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </NativeSelect>
          </div>
        }
      />

      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatCard label="Scheduled Today" value={view.appts.length} icon={<Clock className="h-4 w-4" />} tone="primary" />
        <StatCard label="Waiting Queue" value={view.appts.filter((a) => ['Checked In', 'Waiting'].includes(a.status)).length} icon={<UserCheck className="h-4 w-4" />} tone="warning" />
        <StatCard label="Active Consults" value={view.appts.filter((a) => ['In Consultation', 'In Treatment'].includes(a.status)).length} icon={<Stethoscope className="h-4 w-4" />} tone="info" />
        <StatCard label="Completed" value={view.appts.filter((a) => a.status === 'Completed').length} icon={<CheckCircle2 className="h-4 w-4" />} tone="success" />
      </div>

      {/* Chair Readiness Strip */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="flex items-center gap-2 text-sm"><Armchair className="h-4 w-4 text-primary" /> Dental Chair Readiness (Administrative)</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 gap-2.5 p-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {view.chairs.map((c) => (
            <div key={c.id} className="rounded-lg border border-border bg-surface-secondary/45 p-3 space-y-1.5">
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold text-text-primary truncate">{c.name}</span>
                <span className="text-[10px] text-text-muted">{c.code}</span>
              </div>
              <StatusBadge status={c.status} className="text-[10px]" />
              {c.status === 'Turnover Pending' && (
                <Button
                  size="xs"
                  variant="outline"
                  className="w-full mt-1"
                  onClick={async () => {
                    await db.chairs.update(c.id, { status: 'Available', updatedAt: nowISO() });
                    toast.success(`${c.name} marked Available.`);
                  }}
                >
                  Complete Turnover
                </Button>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Queue Board */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
        {QUEUE_COLUMNS.map((col) => {
          const items = view.appts.filter((a) => col.statuses.includes(a.status));
          return (
            <div key={col.title} className="flex flex-col rounded-card border border-border bg-surface-secondary/35">
              <div className="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wide text-text-secondary">{col.title}</h3>
                <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-bold text-text-primary tabular-nums border border-border">
                  {items.length}
                </span>
              </div>
              <div className="space-y-2.5 p-3 min-h-[200px]">
                {items.length === 0 ? (
                  <div className="py-8 text-center text-xs text-text-muted">No patients in this stage.</div>
                ) : (
                  items.map((a) => {
                    const pat = view.patMap.get(a.patientId);
                    const den = view.denMap.get(a.dentistId);
                    const chr = view.chrMap.get(a.chairId);
                    return (
                      <div key={a.id} className="rounded-lg border border-border bg-surface p-3 shadow-sm space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <button onClick={() => navigate(`/patients/${a.patientId}`)} className="text-left">
                            <div className="text-xs font-bold text-text-primary hover:text-primary">{pat?.fullName}</div>
                            <div className="text-[11px] text-text-muted tabular-nums">{a.referenceNumber} • {formatTimeDisplay(a.startTime)}</div>
                          </button>
                          <StatusBadge status={a.status} className="text-[10px]" />
                        </div>
                        <div className="text-[11px] text-text-secondary space-y-0.5">
                          <div>{den?.name}</div>
                          <div>{chr?.name || 'Unassigned'} • {a.category}</div>
                        </div>
                        <div className="flex flex-wrap gap-1.5 pt-1">
                          {['Scheduled', 'Confirmed'].includes(a.status) && (
                            <Button
                              size="xs"
                              onClick={async () => {
                                const res = await checkInAndCreateConsultation(a.id);
                                if (res.ok) toast.success(`Checked in (${res.consultation.referenceNumber}).`);
                                else toast.error(res.error);
                              }}
                            >
                              Check In
                            </Button>
                          )}
                          {['Checked In', 'Waiting'].includes(a.status) && (
                            <Button size="xs" variant="secondary" onClick={() => updateStatus(a.id, 'In Consultation')}>
                              Start Consult
                            </Button>
                          )}
                          {a.status === 'In Consultation' && (
                            <Button size="xs" variant="outline" onClick={() => updateStatus(a.id, 'In Treatment')}>
                              To Treatment
                            </Button>
                          )}
                          {['In Consultation', 'In Treatment'].includes(a.status) && (
                            <Button size="xs" variant="success" onClick={() => updateStatus(a.id, 'Completed', a.chairId)}>
                              Complete
                            </Button>
                          )}
                          <Button size="xs" variant="ghost" onClick={() => navigate(`/patients/${a.patientId}`)}>
                            Profile
                          </Button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
