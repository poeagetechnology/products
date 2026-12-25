import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { calculateBedOccupancyStats } from '@/domain/services/admissionService';
import { Card, CardContent, CardHeader, CardTitle, Select } from '@/components/ui/FormControls';
import { Button } from '@/components/ui/Button';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';

export const OperationsPage: React.FC = () => {
  const { selectedBranchId, branches } = useAppContext();
  const navigate = useNavigate();
  const [branchFilter, setBranchFilter] = useState(selectedBranchId);
  const [deptFilter, setDeptFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState(todayIsoDate());

  const data = useLiveQuery(async () => {
    const [
      departments,
      doctors,
      encounters,
      admissions,
      beds,
      labRequests,
      imagingRequests,
      housekeepingTasks,
      maintenanceTasks,
      ambulances,
    ] = await Promise.all([
      db.departments.toArray(),
      db.doctors.toArray(),
      db.encounters.toArray(),
      db.admissions.toArray(),
      db.beds.toArray(),
      db.labRequests.toArray(),
      db.imagingRequests.toArray(),
      db.housekeepingTasks.toArray(),
      db.maintenanceTasks.toArray(),
      db.ambulances.toArray(),
    ]);
    return {
      departments,
      doctors,
      encounters,
      admissions,
      beds,
      labRequests,
      imagingRequests,
      housekeepingTasks,
      maintenanceTasks,
      ambulances,
    };
  }, []);

  const filtered = useMemo(() => {
    if (!data) return null;
    const matchBr = <T extends { branchId?: string }>(items: T[]) =>
      branchFilter === 'all' ? items : items.filter((x) => x.branchId === branchFilter);
    const matchDept = <T extends { departmentId?: string }>(items: T[]) =>
      deptFilter === 'all' ? items : items.filter((x) => x.departmentId === deptFilter);

    const encs = matchDept(matchBr(data.encounters)).filter((e) => e.visitDate === dateFilter);
    const adms = matchDept(matchBr(data.admissions));
    const beds = matchBr(data.beds);
    const labs = matchBr(data.labRequests);
    const rads = matchBr(data.imagingRequests);
    const hk = matchBr(data.housekeepingTasks);
    const maint = matchBr(data.maintenanceTasks);
    const ambs = matchBr(data.ambulances);

    return { encs, adms, beds, labs, rads, hk, maint, ambs };
  }, [data, branchFilter, deptFilter, dateFilter]);

  if (!data || !filtered) return <LoadingSkeleton rows={6} />;

  const bedStats = calculateBedOccupancyStats(filtered.beds);
  const pendingDischarges = filtered.adms.filter((a) => a.status === 'Discharge Planned');
  const plannedAdmissions = filtered.adms.filter((a) => a.status === 'Planned');
  const openLabs = filtered.labs.filter((l) => l.status !== 'Completed' && l.status !== 'Cancelled');
  const openRads = filtered.rads.filter((r) => r.status !== 'Completed' && r.status !== 'Cancelled');
  const openHk = filtered.hk.filter((h) => h.status !== 'Completed' && h.status !== 'Cancelled');
  const openMaint = filtered.maint.filter((m) => m.status !== 'Completed' && m.status !== 'Cancelled');
  const availAmbs = filtered.ambs.filter((a) => a.status === 'Available');

  return (
    <div className="space-y-5">
      <PageHeader
        title="Hospital Operations Centre"
        description="Departmental workload, patient queues, diagnostic progress, bed availability, and support logistics from local demonstration records."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filter by Branch"
              value={branchFilter}
              onChange={(e) => setBranchFilter(e.target.value)}
              className="w-40 text-xs"
            >
              <option value="all">All Branches</option>
              {branches.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Select
              aria-label="Filter by Department"
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-44 text-xs"
            >
              <option value="all">All Departments</option>
              {data.departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            <input
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="h-9 rounded-[7px] border border-input bg-card px-2.5 text-xs"
            />
          </div>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2.5">
        {[
          { label: 'OPD Queue', value: filtered.encs.length, route: '/opd' },
          { label: 'Available Beds', value: bedStats.available, route: '/beds' },
          { label: 'Planned Admits', value: plannedAdmissions.length, route: '/admissions' },
          { label: 'Pending Discharges', value: pendingDischarges.length, route: '/discharge' },
          { label: 'Lab In Progress', value: openLabs.length, route: '/laboratory' },
          { label: 'Radiology Open', value: openRads.length, route: '/radiology' },
          { label: 'Housekeeping Open', value: openHk.length, route: '/housekeeping' },
          { label: 'Ambulances Ready', value: availAmbs.length, route: '/ambulance' },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => navigate(card.route)}
            className="rounded-[10px] border border-border bg-card p-3 text-left hover:border-primary/50"
          >
            <p className="text-[11px] text-muted-foreground truncate">{card.label}</p>
            <p className="mt-1 font-heading text-xl font-bold text-foreground tabular-nums">
              {card.value}
            </p>
          </button>
        ))}
      </div>

      {/* Department-by-department operational status board */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Department Operational Status Board</CardTitle>
          <Button variant="outline" size="sm" onClick={() => navigate('/departments')}>
            View Departments
          </Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left font-medium">Department</th>
                <th className="py-2 text-left font-medium">Location</th>
                <th className="py-2 text-right font-medium">Active Doctors</th>
                <th className="py-2 text-right font-medium">Queue ({dateFilter})</th>
                <th className="py-2 text-right font-medium">Active Inpatients</th>
                <th className="py-2 text-left font-medium">Operational Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {data.departments.map((d) => {
                const deptDocs = data.doctors.filter(
                  (doc) => doc.departmentId === d.id && doc.status === 'Active'
                ).length;
                const queueCnt = filtered.encs.filter((e) => e.departmentId === d.id).length;
                const ipdCnt = filtered.adms.filter(
                  (a) => a.departmentId === d.id && a.status === 'Admitted'
                ).length;
                return (
                  <tr key={d.id} className="hover:bg-surface/40">
                    <td className="py-2.5 font-medium text-foreground">{d.name}</td>
                    <td className="py-2.5 text-muted-foreground">{d.floorLocation}</td>
                    <td className="py-2.5 text-right">{deptDocs}</td>
                    <td className="py-2.5 text-right font-semibold">{queueCnt}</td>
                    <td className="py-2.5 text-right">{ipdCnt}</td>
                    <td className="py-2.5">
                      <StatusBadge status={queueCnt > 5 ? 'Busy' : 'Active'} tone={queueCnt > 5 ? 'warning' : 'success'} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Diagnostic Progress (Lab & Radiology)</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/laboratory')}>
              Open Lab
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            <div className="flex items-center justify-between rounded-md bg-surface/60 px-3 py-2">
              <span>Lab Requests Open / In Processing</span>
              <span className="font-bold tabular-nums">{openLabs.length}</span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-surface/60 px-3 py-2">
              <span>Radiology Requests Pending Reporting</span>
              <span className="font-bold tabular-nums">{openRads.length}</span>
            </div>
            <div className="flex items-center justify-between rounded-md bg-surface/60 px-3 py-2">
              <span>Open Equipment Maintenance Tasks</span>
              <span className="font-bold tabular-nums">{openMaint.length}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Support & Logistics Readiness</CardTitle>
            <Button variant="ghost" size="sm" onClick={() => navigate('/ambulance')}>
              Open Fleet
            </Button>
          </CardHeader>
          <CardContent className="space-y-2 text-xs">
            {filtered.ambs.map((amb) => (
              <div key={amb.id} className="flex items-center justify-between border-b border-border/50 pb-1.5 last:border-0">
                <div>
                  <span className="font-medium text-foreground">{amb.vehicleNumber}</span>
                  <span className="ml-2 text-muted-foreground">({amb.driverName})</span>
                </div>
                <StatusBadge status={amb.status} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
