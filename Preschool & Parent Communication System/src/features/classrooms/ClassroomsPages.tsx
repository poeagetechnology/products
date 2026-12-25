import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Users, Clock } from 'lucide-react';
import { db } from '@/database/db';
import { calculateStaffCoverageRatio } from '@/services/business.service';
import { todayISO } from '@/utils/format';
import { Card, PageHeader, StatusBadge, inputCls } from '@/components/common/UIPrimitives';

export function ClassroomsPage() {
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const programs = useLiveQuery(() => db.programs.toArray(), []) ?? [];
  const children = useLiveQuery(() => db.children.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const todayAtt = useLiveQuery(() => db.attendanceSessions.where('date').equals(todayISO()).toArray(), []) ?? [];

  return (
    <div className="space-y-6 animate-fade-in">
      <PageHeader
        title="Programs & Classrooms"
        description="Occupancy and configurable demo child-to-staff coverage targets. Browser ratios do not establish legal staffing compliance."
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {classrooms.map((cls) => {
          const prog = programs.find((p) => p.id === cls.programId);
          const enrolled = children.filter((c) => c.classroomId === cls.id && c.enrollmentStatus === 'active').length;
          const presentToday = todayAtt.filter(
            (a) => a.classroomId === cls.id && (a.status === 'checked_in' || a.status === 'late_arrival')
          ).length;
          const assignedStaff = staff.filter((s) => s.classroomId === cls.id && s.attendanceToday === 'present').length;
          const coverage = calculateStaffCoverageRatio(presentToday, assignedStaff, prog?.targetRatio ?? 8);
          const lead = staff.find((s) => s.id === cls.leadTeacherId);
          const pct = Math.min(100, Math.round((enrolled / Math.max(1, cls.capacity)) * 100));

          return (
            <Card key={cls.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-bold font-heading text-base">{cls.name}</h3>
                  <p className="text-xs text-muted-foreground">{cls.code} · {prog?.name} ({prog?.ageRangeLabel})</p>
                </div>
                <StatusBadge status={cls.status} />
              </div>

              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-muted-foreground">Enrollment Occupancy</span>
                  <span className="font-semibold">{enrolled} / {cls.capacity} ({pct}%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-muted overflow-hidden">
                  <div className="h-full bg-primary rounded-full" style={{ width: `${pct}%` }} />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                <div className="p-2 rounded-lg bg-muted/45">
                  <p className="text-muted-foreground">Recorded Present</p>
                  <p className="font-bold text-sm">{presentToday} children</p>
                </div>
                <div className="p-2 rounded-lg bg-muted/45">
                  <p className="text-muted-foreground">Staff Ratio (Target {prog?.targetRatio ?? 8}:1)</p>
                  <p className={`font-bold text-sm ${coverage.status === 'above_target' ? 'text-amber-700' : 'text-foreground'}`}>
                    {coverage.ratioDisplay}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t">
                <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {lead?.name ?? 'Unassigned'}</span>
                <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {cls.expectedArrival}–{cls.expectedDeparture}</span>
              </div>
            </Card>
          );
        })}
      </div>

      <Card className="p-5">
        <h2 className="text-base font-bold font-heading mb-3">Configured Preschool & Daycare Programs</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {programs.map((p) => (
            <div key={p.id} className="p-3.5 rounded-xl border bg-background space-y-1">
              <p className="font-bold text-sm">{p.name}</p>
              <p className="text-xs text-primary font-medium">{p.ageRangeLabel} · {p.careModel.replace('_', ' ')}</p>
              <p className="text-[11px] text-muted-foreground">{p.description}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

export function RoutinesPage() {
  const classrooms = useLiveQuery(() => db.classrooms.toArray(), []) ?? [];
  const [selectedCls, setSelectedCls] = useState('CLS-01');
  const routines = useLiveQuery(
    () => db.dailyRoutines.where('classroomId').equals(selectedCls).toArray(),
    [selectedCls]
  ) ?? [];

  return (
    <div className="space-y-4 animate-fade-in">
      <PageHeader
        title="Daily Classroom Routines"
        description="Configurable daily schedule blocks for each classroom."
        actions={
          <select className={`${inputCls} max-w-[230px]`} value={selectedCls} onChange={(e) => setSelectedCls(e.target.value)}>
            {classrooms.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        }
      />
      <Card className="p-4 divide-y">
        {routines
          .sort((a, b) => a.startTime.localeCompare(b.startTime))
          .map((r) => (
            <div key={r.id} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-start gap-3">
                <span className="text-xs font-bold px-2.5 py-1 rounded-md bg-primary/10 text-primary whitespace-nowrap">
                  {r.startTime} – {r.endTime}
                </span>
                <div>
                  <p className="text-sm font-semibold">{r.title}</p>
                  <p className="text-xs text-muted-foreground">{r.instructions}</p>
                </div>
              </div>
              <span className="text-xs text-muted-foreground whitespace-nowrap">{r.responsibleStaff}</span>
            </div>
          ))}
      </Card>
    </div>
  );
}
