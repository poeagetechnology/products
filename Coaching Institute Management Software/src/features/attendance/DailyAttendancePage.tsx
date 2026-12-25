import { useEffect, useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCheck, Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { Button, selectCls } from '@/components/common/Button';
import { logActivity } from '@/services/activity.service';
import { makeId } from '@/utils/id';
import type { AttendanceStatus } from '@/types/entities';

const STATUSES: AttendanceStatus[] = ['Present', 'Absent', 'Late', 'Approved Leave', 'Excused'];

export function DailyAttendancePage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const batches = useLiveQuery(() => db.batches.toArray(), []) ?? [];
  const enrolments = useLiveQuery(() => db.enrolments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const existingAtt = useLiveQuery(() => db.attendance.toArray(), []) ?? [];

  const availableBatches = useMemo(
    () => batches.filter((b) => (branchId === 'all' || b.branchId === branchId) && (b.status === 'Active' || b.status === 'Open for Admission')),
    [batches, branchId]
  );

  const [batchId, setBatchId] = useState('');
  const [date, setDate] = useState<string>(BRAND.demoReferenceDate);
  const [marks, setMarks] = useState<Record<string, AttendanceStatus>>({});

  const activeBatchId = batchId || availableBatches[0]?.id || '';
  const batchStudents = useMemo(() => {
    const ids = new Set(enrolments.filter((e) => e.batchId === activeBatchId && e.status === 'Active').map((e) => e.studentId));
    return students.filter((s) => ids.has(s.id));
  }, [enrolments, students, activeBatchId]);

  useEffect(() => {
    const init: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((s) => {
      const found = existingAtt.find((a) => a.batchId === activeBatchId && a.studentId === s.id && a.date === date);
      init[s.id] = found?.status ?? 'Present';
    });
    setMarks(init);
  }, [activeBatchId, date, batchStudents, existingAtt]);

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    batchStudents.forEach((s) => (next[s.id] = status));
    setMarks(next);
  };

  const handleSave = async () => {
    if (!activeBatchId || batchStudents.length === 0) return toast.error('No students in selected batch.');
    const now = new Date().toISOString();
    const sessionId = `ses-manual-${activeBatchId}-${date}`;
    await db.transaction('rw', db.attendance, async () => {
      for (const s of batchStudents) {
        const recId = `att-${sessionId}-${s.id}`;
        await db.attendance.put({
          id: recId,
          createdAt: now,
          updatedAt: now,
          createdBy: 'demo-admin',
          updatedBy: 'demo-admin',
          sessionId,
          batchId: activeBatchId,
          studentId: s.id,
          date,
          status: marks[s.id] ?? 'Present',
        });
      }
    });
    await logActivity({
      module: 'Attendance',
      action: 'Saved Attendance',
      relatedRecord: activeBatchId,
      description: `Recorded attendance for ${batchStudents.length} students on ${date}.`,
    });
    toast.success(`Attendance saved for ${batchStudents.length} students.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Daily Attendance"
        description="Mark session attendance by batch and date. Changes immediately update student percentages and dashboards."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => markAll('Present')}><CheckCheck className="h-3.5 w-3.5" />Mark All Present</Button>
            <Button size="sm" onClick={handleSave}><Save className="h-3.5 w-3.5" />Save Attendance</Button>
          </>
        }
      />

      <div className="card-surface flex flex-wrap items-center gap-3 p-3.5">
        <select value={activeBatchId} onChange={(e) => setBatchId(e.target.value)} className={`${selectCls} max-w-xs`}>
          {availableBatches.map((b) => <option key={b.id} value={b.id}>{b.code} – {b.name}</option>)}
        </select>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-[var(--border-color)] bg-[var(--surface)] px-3 text-xs" />
        <span className="ml-auto text-xs font-medium text-[var(--text-secondary)]">
          {batchStudents.length} eligible students
        </span>
      </div>

      <div className="card-surface overflow-x-auto">
        <table className="w-full min-w-[600px] text-left text-xs">
          <thead className="border-b border-[var(--border-color)] bg-[var(--bg)]/60">
            <tr><th className="px-4 py-2.5">Student ID</th><th className="px-4 py-2.5">Student Name</th><th className="px-4 py-2.5">Status</th></tr>
          </thead>
          <tbody className="divide-y divide-[var(--border-color)]">
            {batchStudents.map((s) => (
              <tr key={s.id}>
                <td className="font-num px-4 py-2.5 font-semibold text-[var(--primary)]">{s.studentNo}</td>
                <td className="px-4 py-2.5 font-medium">{s.name}</td>
                <td className="px-4 py-2.5">
                  <div className="flex flex-wrap gap-1">
                    {STATUSES.map((st) => {
                      const active = (marks[s.id] ?? 'Present') === st;
                      return (
                        <button
                          key={st}
                          onClick={() => setMarks((m) => ({ ...m, [s.id]: st }))}
                          className={`cursor-pointer rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? st === 'Absent'
                                ? 'border-[#DC2626] bg-[#DC2626] text-white'
                                : st === 'Present'
                                ? 'border-[#10B981] bg-[#10B981] text-white'
                                : 'border-[var(--primary)] bg-[var(--primary)] text-white'
                              : 'border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-secondary)] hover:bg-[var(--bg)]'
                          }`}
                        >
                          {st}
                        </button>
                      );
                    })}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
