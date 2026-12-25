import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate } from '@/config/regional';
import { calculateAttendancePercentage } from '@/services/erpServices';
import { uid } from '@/utils/cn';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, Input, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import type { AttendanceStatus } from '@/types/erp';

export function DailyAttendancePage() {
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const [sectionId, setSectionId] = useState('sec-g10-a');
  const [date, setDate] = useState('2026-12-21');
  const [draft, setDraft] = useState<Record<string, AttendanceStatus>>({});

  const enrollments = useLiveQuery(
    () => db.studentEnrollments.where('sectionId').equals(sectionId).and((e) => e.status === 'Active').toArray(),
    [sectionId]
  ) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const existing = useLiveQuery(
    () => db.studentAttendance.where('sectionId').equals(sectionId).and((a) => a.date === date).toArray(),
    [sectionId, date]
  ) ?? [];

  useEffect(() => {
    const map: Record<string, AttendanceStatus> = {};
    enrollments.forEach((enr) => {
      const hit = existing.find((e) => e.enrollmentId === enr.id);
      map[enr.id] = hit?.status ?? 'Present';
    });
    setDraft(map);
  }, [sectionId, date, enrollments.length, existing.length]);

  const markAll = (status: AttendanceStatus) => {
    const map: Record<string, AttendanceStatus> = {};
    enrollments.forEach((e) => { map[e.id] = status; });
    setDraft(map);
  };

  const handleSave = async () => {
    const now = new Date().toISOString();
    await db.transaction('rw', db.studentAttendance, async () => {
      for (const enr of enrollments) {
        const st = draft[enr.id] ?? 'Not Marked';
        const hit = existing.find((e) => e.enrollmentId === enr.id);
        if (hit) {
          await db.studentAttendance.update(hit.id, { status: st, submitted: true, updatedAt: now });
        } else {
          await db.studentAttendance.add({
            id: uid(),
            campusId: enr.campusId,
            academicYearId: enr.academicYearId,
            enrollmentId: enr.id,
            studentId: enr.studentId,
            sectionId: enr.sectionId,
            date,
            status: st,
            submitted: true,
            createdAt: now,
            updatedAt: now,
          });
        }
      }
    });
    toast.success(`Attendance register saved & submitted for ${date}.`);
  };

  const calc = calculateAttendancePercentage(Object.values(draft).map((status) => ({ status })));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Daily Student Attendance Register"
        description="Fast classroom attendance entry persisted directly to IndexedDB."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => markAll('Present')}>Mark All Present</Button>
            <Button size="sm" onClick={handleSave}><Save className="h-3.5 w-3.5" /> Submit Register</Button>
          </>
        }
      />

      <Card className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Select value={sectionId} onChange={(e) => setSectionId(e.target.value)} className="w-56">
            {sections.map((s) => (
              <option key={s.id} value={s.id}>
                {grades.find((g) => g.id === s.gradeId)?.name ?? s.code} – Section {s.name}
              </option>
            ))}
          </Select>
          <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" />
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span>Students: <strong>{enrollments.length}</strong></span>
          <span>Attendance Rate: <strong className="text-[#059669]">{calc.percentage}%</strong></span>
        </div>
      </Card>

      <Card className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-[#F8FAFC] dark:bg-[#0F172A] border-b border-[#E2E8F0] dark:border-[#334155]">
              <th className="p-3 text-xs font-semibold text-[#64748B]">Roll #</th>
              <th className="p-3 text-xs font-semibold text-[#64748B]">Student</th>
              <th className="p-3 text-xs font-semibold text-[#64748B]">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E2E8F0] dark:divide-[#334155]">
            {enrollments.sort((a, b) => a.rollNo - b.rollNo).map((enr) => {
              const stu = students.find((s) => s.id === enr.studentId);
              const cur = draft[enr.id] ?? 'Present';
              return (
                <tr key={enr.id} className="text-sm">
                  <td className="p-3 font-mono text-xs">{enr.rollNo}</td>
                  <td className="p-3 font-medium">
                    {stu?.fullName ?? enr.studentId}
                    <div className="text-[11px] text-[#64748B] font-mono">{stu?.admissionNo}</div>
                  </td>
                  <td className="p-3">
                    <div className="flex gap-1.5 flex-wrap">
                      {(['Present', 'Absent', 'Late', 'Half Day', 'Approved Leave'] as AttendanceStatus[]).map((st) => (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setDraft((p) => ({ ...p, [enr.id]: st }))}
                          className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                            cur === st
                              ? st === 'Present' ? 'bg-[#059669] text-white border-[#059669]'
                                : st === 'Absent' ? 'bg-[#DC2626] text-white border-[#DC2626]'
                                : 'bg-[#4338CA] text-white border-[#4338CA]'
                              : 'bg-white dark:bg-[#0F172A] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#CBD5E1]'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>
    </div>
  );
}

export function AttendanceCorrectionsPage() {
  const rows = useLiveQuery(() => db.attendanceCorrections.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance Corrections" description="Logged requests to adjust submitted attendance records." />
      <DataTable title="Corrections" rows={rows} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'date', header: 'Date', render: (r) => formatDate(r.date) },
        { key: 'orig', header: 'Original', render: (r) => <StatusBadge status={r.originalStatus} /> },
        { key: 'req', header: 'Requested', render: (r) => <StatusBadge status={r.requestedStatus} /> },
        { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs">{r.reason}</span> },
        { key: 'st', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Pending' ? (
              <Button size="sm" variant="success" onClick={async () => {
                await db.attendanceCorrections.update(r.id, { status: 'Approved', approvedBy: 'Principal' });
                await db.studentAttendance.update(r.attendanceId, { status: r.requestedStatus });
                toast.success('Correction approved & attendance updated.');
              }}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function StudentLeavesPage() {
  const leaves = useLiveQuery(() => db.studentLeaves.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Student Leave Requests" description="Review and approve student leave requests connected to attendance." />
      <DataTable title="Leave Requests" rows={leaves} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'type', header: 'Type', render: (r) => r.leaveType },
        { key: 'dates', header: 'Dates', render: (r) => `${formatDate(r.startDate)} – ${formatDate(r.endDate)}` },
        { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs">{r.reason}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Pending' ? (
              <div className="flex gap-1.5">
                <Button size="sm" variant="success" onClick={() => db.studentLeaves.update(r.id, { status: 'Approved', approver: 'Class Teacher' }).then(() => toast.success('Leave approved.'))}>Approve</Button>
                <Button size="sm" variant="outline" onClick={() => db.studentLeaves.update(r.id, { status: 'Rejected' }).then(() => toast.info('Leave rejected.'))}>Reject</Button>
              </div>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function AttendanceReportsPage() {
  const sections = useLiveQuery(() => db.sections.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.studentAttendance.toArray(), []) ?? [];
  const rows = sections.map((sec) => {
    const recs = attendance.filter((a) => a.sectionId === sec.id);
    const calc = calculateAttendancePercentage(recs);
    return {
      id: sec.id,
      code: sec.code,
      name: `${grades.find((g) => g.id === sec.gradeId)?.name ?? ''} – ${sec.name}`,
      entries: recs.length,
      pct: calc.percentage,
    };
  });
  return (
    <div className="space-y-5">
      <PageHeader title="Attendance Reports" description="Section-wise attendance percentages calculated from submitted daily registers." />
      <DataTable title="Section Attendance Summary" exportFilename="attendance-summary" rows={rows} columns={[
        { key: 'code', header: 'Section', exportValue: (r) => r.code, render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Class', exportValue: (r) => r.name, render: (r) => r.name },
        { key: 'entries', header: 'Total Records', align: 'right', exportValue: (r) => r.entries, render: (r) => r.entries },
        { key: 'pct', header: 'Attendance %', align: 'right', sortable: true, exportValue: (r) => r.pct, render: (r) => <strong className={r.pct >= 90 ? 'text-[#059669]' : 'text-[#D97706]'}>{r.pct}%</strong> },
      ]} />
    </div>
  );
}
