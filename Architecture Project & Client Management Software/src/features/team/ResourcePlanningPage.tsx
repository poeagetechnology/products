import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { calculateEmployeeCapacity } from '@/services/calculations/architecture';
import { Badge, Card, KPICard, PageHeader } from '@/components/ui/primitives';

export const ResourcePlanningPage: React.FC = () => {
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const allocations = useLiveQuery(() => db.resourceAllocations.toArray(), []) ?? [];

  const rows = employees.map((e) => {
    const cap = calculateEmployeeCapacity(e.weeklyCapacityHours, 0, e.allocatedHours);
    return { ...e, ...cap };
  });

  const overAllocated = rows.filter((r) => r.isOverAllocated);
  const avgUtil = rows.length > 0 ? rows.reduce((a, r) => a + r.allocationPct, 0) / rows.length : 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Team Capacity & Resource Planning"
        subtitle="Weekly workload heatmap, allocation percentages, and over-allocation alerts."
        badge={`${employees.length} Studio Members`}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Active Team Members" value={employees.length} accent="navy" />
        <KPICard label="Avg. Utilization" value={`${avgUtil.toFixed(1)}%`} sublabel="Allocated vs weekly capacity" accent="info" />
        <KPICard label="Over-Allocated Staff" value={overAllocated.length} sublabel="Above 100% capacity" accent={overAllocated.length > 0 ? 'danger' : 'success'} />
        <KPICard label="Project Assignments" value={allocations.length} sublabel="Active allocation links" accent="terracotta" />
      </div>

      <Card className="p-4 overflow-x-auto">
        <h3 className="text-sm font-semibold mb-3">Weekly Studio Workload Heatmap</h3>
        <table className="w-full text-xs text-left border-collapse">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--surface-alt)] text-[11px] uppercase tracking-wider text-[var(--text-secondary)]">
              <th className="px-3 py-2">Employee</th>
              <th className="px-3 py-2">Designation</th>
              <th className="px-3 py-2">Department</th>
              <th className="px-3 py-2 text-right">Capacity</th>
              <th className="px-3 py-2 text-right">Allocated</th>
              <th className="px-3 py-2 text-right">Remaining</th>
              <th className="px-3 py-2 w-48">Utilization Bar</th>
              <th className="px-3 py-2">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-[var(--surface-alt)]/50">
                <td className="px-3 py-2.5 font-medium">{r.name}</td>
                <td className="px-3 py-2.5 text-[var(--text-secondary)]">{r.designation}</td>
                <td className="px-3 py-2.5">{r.department}</td>
                <td className="px-3 py-2.5 text-right font-mono-tech">{r.availableCapacity}h</td>
                <td className="px-3 py-2.5 text-right font-mono-tech">{r.allocatedHours}h</td>
                <td className={`px-3 py-2.5 text-right font-mono-tech ${r.remainingCapacity < 0 ? 'text-[#b54545] font-bold' : ''}`}>
                  {r.remainingCapacity}h
                </td>
                <td className="px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-2 rounded-full bg-[var(--surface-alt)] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          r.isOverAllocated ? 'bg-[#b54545]' : r.allocationPct >= 85 ? 'bg-[#b7812c]' : 'bg-[#36775e]'
                        }`}
                        style={{ width: `${Math.min(100, r.allocationPct)}%` }}
                      />
                    </div>
                    <span className="font-mono-tech w-11 text-right">{r.allocationPct}%</span>
                  </div>
                </td>
                <td className="px-3 py-2.5">
                  <Badge variant="status">{r.isOverAllocated ? 'Over-allocated' : r.allocationPct < 75 ? 'Available' : 'Optimal'}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
};
