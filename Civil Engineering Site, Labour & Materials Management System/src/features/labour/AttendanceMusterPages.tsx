import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, FileSpreadsheet, FileText, HardHat, Save, Users } from 'lucide-react';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getRole } from '../../config/permissions';
import { db, logActivity, nextRefNumber } from '../../database/db';
import { calcMusterRollSummary } from '../../services/business/calculations';
import { exportToExcel, exportToPdf } from '../../services/export/exportService';
import { useAppStore } from '../../stores/appStore';
import type { AttendanceRecord, AttendanceStatus } from '../../types/models';
import { formatDate, generateId, todayISO } from '../../utils/format';

/**
 * Mobile-friendly Bulk Daily Attendance Page with Duplicate Protection & Approval.
 */
export function DailyAttendancePage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);

  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];

  const [selectedSite, setSelectedSite] = useState(activeSiteId !== 'all' ? activeSiteId : 'site-1');
  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [draftStatuses, setDraftStatuses] = useState<Record<string, AttendanceStatus>>({});

  const siteWorkers = useMemo(
    () => workers.filter((w) => w.siteId === selectedSite && w.status !== 'archived'),
    [workers, selectedSite],
  );

  const existingByWorker = useMemo(() => {
    const map = new Map<string, AttendanceRecord>();
    attendance
      .filter((a) => a.siteId === selectedSite && a.attendanceDate === selectedDate)
      .forEach((a) => map.set(a.workerId, a));
    return map;
  }, [attendance, selectedSite, selectedDate]);

  const markAll = (status: AttendanceStatus) => {
    const next: Record<string, AttendanceStatus> = {};
    siteWorkers.forEach((w) => {
      next[w.id] = status;
    });
    setDraftStatuses(next);
    toast.success(`Marked ${siteWorkers.length} workers as ${status.replace('_', ' ')} (unsaved draft)`);
  };

  const saveBulkAttendance = async () => {
    const now = new Date().toISOString();
    let created = 0;
    let updated = 0;
    try {
      await db.transaction('rw', db.attendance, db.numberSequences, async () => {
        for (const w of siteWorkers) {
          const existing = existingByWorker.get(w.id);
          const status = draftStatuses[w.id] ?? existing?.status ?? 'present';
          const regularHours = status === 'present' ? 8 : status === 'half_day' ? 4 : 0;
          const payableDayFraction = status === 'present' ? 1 : status === 'half_day' ? 0.5 : 0;
          if (existing) {
            await db.attendance.put({
              ...existing,
              status,
              regularHours,
              payableDayFraction,
              updatedAt: now,
              updatedBy: role.userName,
            });
            updated++;
          } else {
            const code = await nextRefNumber('ATT');
            await db.attendance.add({
              id: generateId(),
              code,
              attendanceDate: selectedDate,
              siteId: selectedSite,
              workerId: w.id,
              groupId: w.groupId,
              shift: 'Day',
              checkIn: status === 'absent' || status === 'leave' ? '' : '08:30',
              checkOut: status === 'absent' || status === 'leave' ? '' : status === 'half_day' ? '13:00' : '17:30',
              breakMinutes: status === 'present' ? 60 : 30,
              regularHours,
              overtimeHours: 0,
              payableDayFraction,
              status,
              approvalStatus: 'submitted',
              entryMode: 'manual',
              createdAt: now,
              updatedAt: now,
              createdBy: role.userName,
              updatedBy: role.userName,
            });
            created++;
          }
        }
      });
      await logActivity({
        userName: role.userName,
        userRole: role.label,
        action: 'Saved Bulk Attendance',
        entityType: 'Attendance',
        siteId: selectedSite,
        description: `Manual entry for ${selectedDate}: ${created} created, ${updated} updated`,
      });
      setDraftStatuses({});
      toast.success(`Attendance saved (${created} new, ${updated} updated)`);
    } catch (err) {
      toast.error(`Error saving attendance: ${err instanceof Error ? err.message : 'Unknown'}`);
    }
  };

  const approveAllForDate = async () => {
    const records = [...existingByWorker.values()].filter((r) => r.approvalStatus !== 'approved');
    if (records.length === 0) {
      toast.info('All recorded entries are already approved');
      return;
    }
    const now = new Date().toISOString();
    await db.attendance.bulkPut(
      records.map((r) => ({ ...r, approvalStatus: 'approved' as const, updatedAt: now, updatedBy: role.userName })),
    );
    toast.success(`Approved ${records.length} attendance records`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Daily Labour Attendance"
        description="Manual attendance entry (clearly flagged). Duplicate records per worker/date are prevented automatically."
        badge="Manual Entry Mode"
        actions={
          <>
            <button
              type="button"
              onClick={() => void approveAllForDate()}
              className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20"
            >
              <CheckCircle2 className="h-3.5 w-3.5" /> Approve Submitted
            </button>
            <button
              type="button"
              onClick={() => void saveBulkAttendance()}
              className="inline-flex items-center gap-1.5 rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white hover:bg-primary-dark dark:text-slate-950"
            >
              <Save className="h-3.5 w-3.5" /> Save Attendance
            </button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-surface p-3">
        <select
          value={selectedSite}
          onChange={(e) => {
            setSelectedSite(e.target.value);
            setDraftStatuses({});
          }}
          className="rounded-md border border-border bg-surface-muted px-2.5 py-1.5 text-xs font-medium text-text"
        >
          {sites.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={selectedDate}
          onChange={(e) => {
            setSelectedDate(e.target.value);
            setDraftStatuses({});
          }}
          className="rounded-md border border-border bg-surface-muted px-2.5 py-1.5 text-xs text-text"
        />
        <div className="flex items-center gap-1.5 ml-auto flex-wrap">
          <button type="button" onClick={() => markAll('present')} className="rounded bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white">Mark All P</button>
          <button type="button" onClick={() => markAll('half_day')} className="rounded bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white">Mark All HD</button>
          <button type="button" onClick={() => markAll('absent')} className="rounded bg-red-600 px-2.5 py-1 text-[11px] font-semibold text-white">Mark All A</button>
        </div>
      </div>

      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/80 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              <th className="px-3.5 py-2.5">Worker</th>
              <th className="px-3 py-2.5">Category</th>
              <th className="px-3 py-2.5">Mark Status</th>
              <th className="px-3 py-2.5">Hrs / OT</th>
              <th className="px-3.5 py-2.5">Approval</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {siteWorkers.map((w) => {
              const ex = existingByWorker.get(w.id);
              const cur = draftStatuses[w.id] ?? ex?.status ?? 'present';
              return (
                <tr key={w.id} className="hover:bg-surface-muted/40">
                  <td className="px-3.5 py-2.5">
                    <p className="font-semibold text-text">{w.name}</p>
                    <p className="text-[11px] text-text-secondary font-mono-tech">{w.code}</p>
                  </td>
                  <td className="px-3 py-2.5 text-text-secondary">{w.category}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-1 flex-wrap">
                      {(['present', 'half_day', 'absent', 'leave'] as AttendanceStatus[]).map((st) => {
                        const label = st === 'present' ? 'P' : st === 'half_day' ? 'HD' : st === 'absent' ? 'A' : 'L';
                        const active = cur === st;
                        const color =
                          st === 'present'
                            ? 'bg-emerald-600 text-white border-emerald-600'
                            : st === 'half_day'
                              ? 'bg-amber-600 text-white border-amber-600'
                              : st === 'absent'
                                ? 'bg-red-600 text-white border-red-600'
                                : 'bg-purple-600 text-white border-purple-600';
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={() => setDraftStatuses((p) => ({ ...p, [w.id]: st }))}
                            className={`rounded border px-2.5 py-1 text-[11px] font-semibold transition-colors ${
                              active ? color : 'border-border bg-surface text-text-secondary hover:text-text'
                            }`}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono-tech">
                    {cur === 'present' ? '8h' : cur === 'half_day' ? '4h' : '0h'}
                    {ex?.overtimeHours ? ` + ${ex.overtimeHours}h OT` : ''}
                  </td>
                  <td className="px-3.5 py-2.5">
                    {ex ? <StatusBadge status={ex.approvalStatus} /> : <span className="text-[11px] text-text-secondary">Unsaved</span>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Monthly / Multi-day Muster Roll derived strictly from recorded attendance.
 */
export function MusterRollPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];

  const dates = useMemo(
    () => [...new Set(attendance.map((a) => a.attendanceDate))].sort(),
    [attendance],
  );

  const rows = useMemo(() => {
    const filteredWorkers = workers.filter(
      (w) => activeSiteId === 'all' || w.siteId === activeSiteId,
    );
    return filteredWorkers.slice(0, 50).map((w) => {
      const recs = attendance.filter((a) => a.workerId === w.id);
      const summary = calcMusterRollSummary(recs);
      const byDate = new Map(recs.map((r) => [r.attendanceDate, r.status]));
      return { worker: w, summary, byDate };
    });
  }, [workers, attendance, activeSiteId]);

  const sym = (st?: AttendanceStatus) =>
    st === 'present' ? 'P' : st === 'half_day' ? 'HD' : st === 'absent' ? 'A' : st === 'leave' ? 'L' : st === 'holiday' ? 'H' : st === 'weekly_off' ? 'WO' : '·';

  const exportCols = [
    { header: 'Code', key: 'code' },
    { header: 'Worker', key: 'name' },
    { header: 'Category', key: 'category' },
    ...dates.map((d) => ({ header: formatDate(d, 'dd MMM'), key: d })),
    { header: 'Present', key: 'present' },
    { header: 'HD', key: 'half' },
    { header: 'Absent', key: 'absent' },
    { header: 'OT Hrs', key: 'ot' },
    { header: 'Payable Days', key: 'payable' },
  ];

  const exportData = rows.map((r) => {
    const obj: Record<string, unknown> = {
      code: r.worker.code,
      name: r.worker.name,
      category: r.worker.category,
      present: r.summary.presentDays,
      half: r.summary.halfDays,
      absent: r.summary.absentDays,
      ot: r.summary.overtimeHours,
      payable: r.summary.payableDays,
    };
    dates.forEach((d) => {
      obj[d] = sym(r.byDate.get(d));
    });
    return obj;
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Labour Muster Roll"
        description="Consolidated muster roll derived from recorded attendance. Symbols: P=Present, HD=Half Day, A=Absent, L=Leave."
        badge={`${rows.length} workers · ${dates.length} recorded days`}
        actions={
          <>
            <button
              type="button"
              onClick={() => void exportToExcel('muster-roll', 'Muster Roll', 'Labour Muster Roll', exportCols, exportData)}
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" /> Excel
            </button>
            <button
              type="button"
              onClick={() =>
                exportToPdf({
                  fileName: 'muster-roll',
                  title: 'Labour Muster Roll',
                  subtitle: `${sites.find((s) => s.id === activeSiteId)?.name ?? 'All Sites'}`,
                  columns: exportCols,
                  rows: exportData,
                  orientation: 'landscape',
                })
              }
              className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text hover:bg-surface-muted"
            >
              <FileText className="h-3.5 w-3.5 text-red-600" /> Landscape PDF
            </button>
          </>
        }
      />

      <div className="rounded-lg border border-border bg-surface overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead className="bg-surface-muted/80 border-b border-border text-[11px] uppercase text-text-secondary">
            <tr>
              <th className="px-3 py-2.5 sticky left-0 bg-surface-muted">Worker</th>
              <th className="px-2.5 py-2.5">Trade</th>
              {dates.map((d) => (
                <th key={d} className="px-2 py-2.5 text-center font-mono-tech whitespace-nowrap">
                  {formatDate(d, 'dd MMM')}
                </th>
              ))}
              <th className="px-2 py-2.5 text-center">P</th>
              <th className="px-2 py-2.5 text-center">HD</th>
              <th className="px-2 py-2.5 text-center">A</th>
              <th className="px-2 py-2.5 text-center">OT</th>
              <th className="px-3 py-2.5 text-right">Payable</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border/70">
            {rows.map(({ worker, summary, byDate }) => (
              <tr key={worker.id} className="hover:bg-surface-muted/40">
                <td className="px-3 py-2 sticky left-0 bg-surface font-medium text-text whitespace-nowrap">
                  {worker.name} <span className="text-[10px] text-text-secondary font-mono-tech">({worker.code})</span>
                </td>
                <td className="px-2.5 py-2 text-text-secondary whitespace-nowrap">{worker.category}</td>
                {dates.map((d) => {
                  const s = byDate.get(d);
                  const cls =
                    s === 'present'
                      ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-500/10'
                      : s === 'half_day'
                        ? 'text-amber-700 dark:text-amber-300 bg-amber-500/10'
                        : s === 'absent'
                          ? 'text-red-700 dark:text-red-300 bg-red-500/10'
                          : 'text-text-secondary';
                  return (
                    <td key={d} className="px-2 py-2 text-center">
                      <span className={`inline-block rounded px-1.5 py-0.5 font-mono-tech text-[10px] font-semibold ${cls}`}>
                        {sym(s)}
                      </span>
                    </td>
                  );
                })}
                <td className="px-2 py-2 text-center font-mono-tech font-semibold text-emerald-700 dark:text-emerald-400">{summary.presentDays}</td>
                <td className="px-2 py-2 text-center font-mono-tech text-amber-600">{summary.halfDays}</td>
                <td className="px-2 py-2 text-center font-mono-tech text-red-600">{summary.absentDays}</td>
                <td className="px-2 py-2 text-center font-mono-tech">{summary.overtimeHours}h</td>
                <td className="px-3 py-2 text-right font-mono-tech font-bold text-text">{summary.payableDays}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/**
 * Visual Labour Allocation Board grouped by site work activity.
 */
export function LabourAllocationBoardPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);
  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.labourAllocations.toArray(), []) ?? [];

  const targetSiteId = activeSiteId !== 'all' ? activeSiteId : (sites[0]?.id ?? 'site-1');
  const siteActivities = activities.filter((a) => a.siteId === targetSiteId && a.status !== 'completed');
  const siteWorkers = workers.filter((w) => w.siteId === targetSiteId);
  const activeAllocs = allocations.filter((a) => a.siteId === targetSiteId && a.status === 'assigned');

  const assignedWorkerIds = new Set(activeAllocs.map((a) => a.workerId));
  const unassigned = siteWorkers.filter((w) => !assignedWorkerIds.has(w.id));

  const moveWorkerToActivity = async (workerId: string, newActivityId: string) => {
    const existing = activeAllocs.find((a) => a.workerId === workerId);
    const worker = workers.find((w) => w.id === workerId);
    if (!worker) return;
    const now = new Date().toISOString();
    if (existing) {
      await db.labourAllocations.put({
        ...existing,
        activityId: newActivityId,
        updatedAt: now,
        updatedBy: role.userName,
      });
    } else {
      const code = await nextRefNumber('ALLOC');
      await db.labourAllocations.add({
        id: generateId(),
        code,
        allocationDate: todayISO(),
        siteId: targetSiteId,
        activityId: newActivityId,
        workerId,
        groupId: worker.groupId,
        category: worker.category,
        shift: 'Day',
        plannedHours: 8,
        status: 'assigned',
        createdAt: now,
        updatedAt: now,
        createdBy: role.userName,
        updatedBy: role.userName,
      });
    }
    toast.success(`${worker.name} allocated`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Labour Allocation Board"
        description="Assign and reassign workers across active work activities. Allocation is stored separately from daily attendance."
        badge={sites.find((s) => s.id === targetSiteId)?.name}
      />

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
        {/* Available Pool */}
        <div className="rounded-lg border border-border bg-surface p-3 flex flex-col max-h-[540px]">
          <div className="flex items-center justify-between border-b border-border pb-2 mb-2">
            <h3 className="text-xs font-bold text-text flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5 text-slate-500" /> Available Pool
            </h3>
            <span className="rounded-full bg-surface-muted px-2 py-0.5 text-[10px] font-bold">{unassigned.length}</span>
          </div>
          <div className="space-y-2 overflow-y-auto pr-1">
            {unassigned.length === 0 ? (
              <p className="text-[11px] text-text-secondary py-4 text-center">All workers are allocated.</p>
            ) : (
              unassigned.map((w) => (
                <div key={w.id} className="rounded-md border border-border bg-surface-muted/40 p-2 text-xs">
                  <p className="font-semibold text-text">{w.name}</p>
                  <p className="text-[10px] text-text-secondary">{w.code} · {w.category}</p>
                  {siteActivities.length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => e.target.value && void moveWorkerToActivity(w.id, e.target.value)}
                      className="mt-1.5 w-full rounded border border-border bg-surface px-1.5 py-1 text-[10px] text-text"
                    >
                      <option value="">Assign to activity...</option>
                      {siteActivities.map((a) => (
                        <option key={a.id} value={a.id}>{a.name}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))
            )}
          </div>
        </div>

        {/* Activity Columns */}
        {siteActivities.slice(0, 3).map((act) => {
          const assignedHere = activeAllocs.filter((a) => a.activityId === act.id);
          const shortage = Math.max(0, act.requiredWorkers - assignedHere.length);
          return (
            <div key={act.id} className="rounded-lg border border-border bg-surface p-3 flex flex-col max-h-[540px]">
              <div className="border-b border-border pb-2 mb-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-text flex items-center gap-1.5">
                    <HardHat className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="line-clamp-1">{act.name}</span>
                  </h3>
                  <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${shortage > 0 ? 'bg-red-500/15 text-red-600' : 'bg-emerald-500/15 text-emerald-700'}`}>
                    {assignedHere.length}/{act.requiredWorkers}
                  </span>
                </div>
                <p className="text-[10px] text-text-secondary mt-0.5">{act.category} · {act.progress}% done</p>
              </div>
              <div className="space-y-2 overflow-y-auto pr-1">
                {assignedHere.map((al) => {
                  const w = workers.find((x) => x.id === al.workerId);
                  if (!w) return null;
                  return (
                    <div key={al.id} className="rounded-md border border-border bg-surface-muted/30 p-2 text-xs">
                      <p className="font-semibold text-text">{w.name}</p>
                      <p className="text-[10px] text-text-secondary">{w.category} · {al.plannedHours}h</p>
                      <select
                        value={act.id}
                        onChange={(e) => void moveWorkerToActivity(w.id, e.target.value)}
                        className="mt-1.5 w-full rounded border border-border bg-surface px-1.5 py-1 text-[10px] text-text"
                      >
                        {siteActivities.map((a) => (
                          <option key={a.id} value={a.id}>Move → {a.name}</option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
