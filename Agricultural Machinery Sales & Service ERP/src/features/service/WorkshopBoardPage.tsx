import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import type { WorkshopJobCard } from '@/types/erp';

const COLUMNS: Array<{ title: string; statuses: WorkshopJobCard['status'][]; targetStatus: WorkshopJobCard['status'] }> = [
  { title: 'Awaiting Assessment', statuses: ['Received', 'Assessment Pending'], targetStatus: 'Assessment Pending' },
  { title: 'Awaiting Approval', statuses: ['Estimate Prepared', 'Awaiting Approval'], targetStatus: 'Awaiting Approval' },
  { title: 'Active Workshop', statuses: ['Approved', 'In Progress'], targetStatus: 'In Progress' },
  { title: 'Awaiting Parts', statuses: ['Awaiting Parts'], targetStatus: 'Awaiting Parts' },
  { title: 'Review / Ready', statuses: ['Review Pending', 'Ready for Collection'], targetStatus: 'Ready for Collection' },
];

export function WorkshopBoardPage() {
  const { activeBranchId } = useUIStore();

  const data = useLiveQuery(async () => {
    const [jobs, bays, customers, employees] = await Promise.all([
      db.workshopJobCards.toArray(),
      db.workshopBays.toArray(),
      db.customers.toArray(),
      db.employees.toArray(),
    ]);
    return { jobs, bays, customers, employees };
  }, [], { jobs: [], bays: [], customers: [], employees: [] });

  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);
  const empMap = useMemo(() => new Map(data.employees.map((e) => [e.id, e.name])), [data.employees]);

  const branchJobs = useMemo(
    () => data.jobs.filter((j) => (activeBranchId === 'all' || j.branchId === activeBranchId) && !['Closed', 'Delivered', 'Cancelled'].includes(j.status)),
    [data.jobs, activeBranchId],
  );

  const moveJob = async (job: WorkshopJobCard, nextStatus: WorkshopJobCard['status']) => {
    await db.workshopJobCards.update(job.id, { status: nextStatus, updatedAt: new Date().toISOString() });
    toast.success(`${job.jobCode} moved to ${nextStatus}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Workshop Planning Board" subtitle="Accessible column planning workspace with live bay capacity indicators." />

      {/* Workshop Bay Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {data.bays.filter((b) => activeBranchId === 'all' || b.branchId === activeBranchId).slice(0, 6).map((b) => {
          const activeCount = branchJobs.filter((j) => j.bayId === b.id && ['Assessment Pending', 'Approved', 'In Progress', 'Awaiting Parts', 'Review Pending'].includes(j.status)).length;
          return (
            <div key={b.id} className="rounded-[6px] border border-border bg-surface p-2.5 text-[12px]">
              <div className="font-semibold text-foreground truncate">{b.name}</div>
              <div className="flex items-center justify-between mt-1">
                <span className="text-[11px] text-text-muted tabular-nums">Cap: {activeCount}/{b.capacity}</span>
                <StatusBadge status={activeCount >= b.capacity ? 'Busy' : 'Available'} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Kanban Columns */}
      <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-3 overflow-x-auto">
        {COLUMNS.map((col) => {
          const colJobs = branchJobs.filter((j) => col.statuses.includes(j.status));
          return (
            <div key={col.title} className="rounded-[8px] border border-border bg-surface-secondary/40 p-2.5 flex flex-col min-h-[360px]">
              <div className="flex items-center justify-between px-1 pb-2 mb-2 border-b border-border">
                <h3 className="font-heading text-[13px] font-bold text-foreground">{col.title}</h3>
                <span className="rounded-full bg-surface px-2 py-0.5 text-[11px] font-semibold tabular-nums">{colJobs.length}</span>
              </div>
              <div className="space-y-2 flex-1">
                {colJobs.map((job) => (
                  <div key={job.id} className="rounded-[6px] border border-border bg-surface p-2.5 shadow-subtle text-[12px] space-y-1.5">
                    <div className="flex items-center justify-between gap-1">
                      <Link to={`/workshop-jobs/${job.id}`} className="font-mono font-bold text-primary hover:underline">{job.jobCode}</Link>
                      <StatusBadge status={job.status} />
                    </div>
                    <div className="font-medium text-foreground truncate">{custMap.get(job.customerId) ?? 'Customer'}</div>
                    <div className="text-[11px] text-text-secondary line-clamp-1">{job.reportedComplaint}</div>
                    <div className="flex items-center justify-between pt-1 border-t border-border/60 gap-1">
                      <span className="text-[10px] text-text-muted truncate">{job.mechanicId ? empMap.get(job.mechanicId) : 'Unassigned'}</span>
                      <select
                        aria-label={`Move ${job.jobCode}`}
                        value={col.targetStatus}
                        onChange={(e) => moveJob(job, e.target.value as WorkshopJobCard['status'])}
                        className="rounded border border-border bg-background px-1 py-0.5 text-[10px]"
                      >
                        {COLUMNS.map((c) => <option key={c.targetStatus} value={c.targetStatus}>{c.title}</option>)}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
