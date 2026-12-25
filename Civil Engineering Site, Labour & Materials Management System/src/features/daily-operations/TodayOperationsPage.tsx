import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertCircle,
  Boxes,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  CloudSun,
  HardHat,
  IndianRupee,
  Ruler,
  XCircle,
} from 'lucide-react';
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { db } from '../../database/db';
import { useAppStore } from '../../stores/appStore';
import { formatDate, formatINR } from '../../utils/format';

export function TodayOperationsPage() {
  const activeSiteId = useAppStore((s) => s.activeSiteId);
  const activeDate = useAppStore((s) => s.activeDate);
  const setActiveSiteId = useAppStore((s) => s.setActiveSiteId);

  const sites = useLiveQuery(() => db.sites.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const plans = useLiveQuery(() => db.dailyWorkPlans.toArray(), []) ?? [];
  const activities = useLiveQuery(() => db.workActivities.toArray(), []) ?? [];
  const attendance = useLiveQuery(() => db.attendance.toArray(), []) ?? [];
  const workers = useLiveQuery(() => db.labourWorkers.toArray(), []) ?? [];
  const requests = useLiveQuery(() => db.materialRequests.toArray(), []) ?? [];
  const issues = useLiveQuery(() => db.siteIssues.toArray(), []) ?? [];
  const inspections = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.siteExpenses.toArray(), []) ?? [];

  const site = useMemo(
    () => (activeSiteId !== 'all' ? sites.find((s) => s.id === activeSiteId) : sites[0]),
    [sites, activeSiteId],
  );

  const sitePlans = useMemo(() => {
    const filtered = plans.filter((p) => !site || p.siteId === site.id);
    return filtered.slice(0, 12);
  }, [plans, site]);

  const stats = useMemo(() => {
    if (!site) return { reqWorkers: 0, present: 0, allocated: 0, matReq: 0, openIssues: 0, pendingQc: 0, spend: 0 };
    const siteWorkers = workers.filter((w) => w.siteId === site.id);
    const siteAtt = attendance.filter((a) => a.siteId === site.id && (a.status === 'present' || a.status === 'half_day'));
    const latestDate = [...new Set(siteAtt.map((a) => a.attendanceDate))].sort().reverse()[0];
    const presentToday = siteAtt.filter((a) => a.attendanceDate === latestDate).length;
    return {
      reqWorkers: sitePlans.reduce((s, p) => s + p.requiredWorkers, 0),
      allocated: sitePlans.reduce((s, p) => s + p.allocatedWorkers, 0),
      present: presentToday || siteWorkers.length,
      matReq: requests.filter((r) => r.siteId === site.id && r.status !== 'fully_fulfilled').length,
      openIssues: issues.filter((i) => i.siteId === site.id && i.status !== 'closed').length,
      pendingQc: inspections.filter((q) => q.siteId === site.id && q.status !== 'passed').length,
      spend: expenses.filter((e) => e.siteId === site.id).reduce((s, e) => s + e.totalAmount, 0),
    };
  }, [site, sitePlans, workers, attendance, requests, issues, inspections, expenses]);

  const engineer = staff.find((st) => st.id === site?.engineerId);
  const supervisor = staff.find((st) => st.id === site?.supervisorId);

  const checkIcon = (ok: boolean) =>
    ok ? (
      <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
    ) : (
      <XCircle className="h-4 w-4 text-red-500" />
    );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Today's Site Operations Command Centre"
        description="Operational readiness checks for planned work activities, manpower, materials, equipment, and site constraints."
        badge={formatDate(activeDate)}
        actions={
          <select
            value={site?.id ?? ''}
            onChange={(e) => setActiveSiteId(e.target.value)}
            className="rounded-md border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-text"
          >
            {sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        }
      />

      {site && (
        <>
          {/* Site Status Header */}
          <div className="rounded-lg border border-border bg-surface p-4 grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono-tech text-xs text-primary font-semibold">{site.code}</span>
                <StatusBadge status={site.status} />
              </div>
              <h2 className="font-heading text-lg font-bold text-text mt-1">{site.name}</h2>
              <p className="text-xs text-text-secondary">{site.location} · Stage: {site.stage}</p>
            </div>
            <div className="text-xs space-y-1">
              <p><span className="text-text-secondary">Site Engineer:</span> <strong className="text-text">{engineer?.name ?? '—'}</strong></p>
              <p><span className="text-text-secondary">Supervisor:</span> <strong className="text-text">{supervisor?.name ?? '—'}</strong></p>
              <p><span className="text-text-secondary">Storekeeper:</span> <strong className="text-text">{site.storekeeperName}</strong></p>
            </div>
            <div className="text-xs space-y-1">
              <p className="flex items-center gap-1.5 font-medium text-text">
                <CloudSun className="h-4 w-4 text-amber-500" />
                {site.weatherToday ?? 'Sunny · 32°C'} <span className="text-[10px] text-text-secondary">(manual)</span>
              </p>
              <p><span className="text-text-secondary">Progress:</span> <strong className="text-primary">{site.physicalProgress}%</strong></p>
              <p><span className="text-text-secondary">Recorded Expenses:</span> <strong className="text-text">{formatINR(stats.spend)}</strong></p>
            </div>
          </div>

          {/* Quick Field Actions */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
            {[
              { label: 'Mark Attendance', to: '/labour/attendance', icon: ClipboardCheck },
              { label: 'Allocate Workers', to: '/labour/allocation', icon: HardHat },
              { label: 'Request Material', to: '/materials/requests', icon: Boxes },
              { label: 'Add Measurement', to: '/progress/measurements', icon: Ruler },
              { label: 'Record Expense', to: '/finance/expenses', icon: IndianRupee },
              { label: 'Submit DPR', to: '/progress/daily-reports', icon: ClipboardList },
              { label: 'Site Photos', to: '/progress/photos', icon: Camera },
            ].slice(0, 6).map((a) => (
              <Link
                key={a.to}
                to={a.to}
                className="flex items-center justify-center gap-1.5 rounded-md border border-border bg-surface py-2 px-2 text-xs font-medium text-text hover:border-primary/40 hover:bg-primary/5 transition-colors"
              >
                <a.icon className="h-3.5 w-3.5 text-primary" />
                {a.label}
              </Link>
            ))}
          </div>

          {/* Readiness Summary Counters */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Labour Required', val: stats.reqWorkers, tone: 'text-text' },
              { label: 'Labour Present', val: stats.present, tone: 'text-emerald-600 dark:text-emerald-400' },
              { label: 'Labour Shortage', val: Math.max(0, stats.reqWorkers - stats.allocated), tone: stats.reqWorkers > stats.allocated ? 'text-red-600' : 'text-emerald-600' },
              { label: 'Pending Mat. Req.', val: stats.matReq, tone: 'text-amber-600' },
              { label: 'Pending QC Checks', val: stats.pendingQc, tone: 'text-sky-600' },
              { label: 'Open Site Issues', val: stats.openIssues, tone: 'text-red-600' },
            ].map((c) => (
              <div key={c.label} className="rounded-lg border border-border bg-surface p-3">
                <p className="text-[11px] text-text-secondary">{c.label}</p>
                <p className={`text-xl font-bold tabular-nums mt-0.5 ${c.tone}`}>{c.val}</p>
              </div>
            ))}
          </div>

          {/* Operational Readiness Table */}
          <div className="rounded-lg border border-border bg-surface overflow-hidden">
            <div className="flex items-center justify-between border-b border-border px-4 py-3 bg-surface-muted/40">
              <div>
                <h3 className="font-heading text-sm font-bold text-text">Activity Operational Readiness Checklist</h3>
                <p className="text-[11px] text-text-secondary flex items-center gap-1 mt-0.5">
                  <AlertCircle className="h-3 w-3" />
                  Operational indicator only — not a certified structural or safety clearance.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-surface-muted/70 border-b border-border text-[11px] uppercase text-text-secondary">
                  <tr>
                    <th className="px-3.5 py-2.5">Work Activity</th>
                    <th className="px-3 py-2.5 text-center">Target</th>
                    <th className="px-3 py-2.5 text-center">Labour</th>
                    <th className="px-3 py-2.5 text-center">Material</th>
                    <th className="px-3 py-2.5 text-center">Equipment</th>
                    <th className="px-3 py-2.5 text-center">Drawing</th>
                    <th className="px-3 py-2.5 text-center">Predecessor</th>
                    <th className="px-3 py-2.5 text-center">Approval</th>
                    <th className="px-3.5 py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {sitePlans.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-8 text-center text-text-secondary">
                        No daily work plans recorded for this site yet.
                      </td>
                    </tr>
                  ) : (
                    sitePlans.map((p) => {
                      const act = activities.find((a) => a.id === p.activityId);
                      const labourOk = p.allocatedWorkers >= p.requiredWorkers;
                      const matOk = p.materialReadiness === 'ready';
                      const eqOk = p.equipmentReadiness === 'ready';
                      const readyAll = labourOk && matOk && eqOk && p.drawingAvailable && p.predecessorComplete && p.approvalRecorded;
                      return (
                        <tr key={p.id} className="hover:bg-surface-muted/40">
                          <td className="px-3.5 py-2.5">
                            <p className="font-semibold text-text">{act?.name ?? p.code}</p>
                            <p className="text-[11px] text-text-secondary font-mono-tech">
                              {p.code} · {p.allocatedWorkers}/{p.requiredWorkers} workers
                            </p>
                          </td>
                          <td className="px-3 py-2.5 text-center font-mono-tech">
                            {p.targetQty} {p.unit}
                          </td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(labourOk)}</div></td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(matOk)}</div></td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(eqOk)}</div></td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(p.drawingAvailable)}</div></td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(p.predecessorComplete)}</div></td>
                          <td className="px-3 py-2.5"><div className="flex justify-center">{checkIcon(p.approvalRecorded)}</div></td>
                          <td className="px-3.5 py-2.5">
                            <StatusBadge status={readyAll ? 'ready' : 'blocked'} label={readyAll ? 'Ready' : 'Constraint'} />
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
