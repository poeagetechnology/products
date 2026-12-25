import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Play, Square } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/app.store';
import { formatDate, formatINR, generateId, todayISO } from '@/utils/format';

export function TimesheetsPage() {
  const { activeTimer, startTimer, stopTimer } = useAppStore();
  const entries = useLiveQuery(() => db.timesheets.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const empMap = useMemo(() => new Map(employees.map((e) => [e.id, e.fullName])), [employees]);
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  const handleToggleTimer = async () => {
    if (activeTimer) {
      const stopped = stopTimer();
      if (!stopped) return;
      const mins = Math.max(15, Math.round((Date.now() - stopped.startedAt) / 60000));
      const now = new Date().toISOString();
      await db.timesheets.add({
        id: generateId(),
        employeeId: stopped.employeeId,
        date: todayISO(),
        clientId: clients[0]?.id,
        description: stopped.description,
        startTime: '10:00',
        endTime: '10:15',
        durationMinutes: mins,
        billable: true,
        hourlyCost: 1200,
        hourlyBillingRate: 2500,
        approvalStatus: 'Submitted',
        createdAt: now,
        updatedAt: now,
        createdBy: stopped.employeeId,
        updatedBy: stopped.employeeId,
        isArchived: false,
      });
      toast.success(`Timer stopped & logged ${mins} min`);
    } else {
      startTimer({ employeeId: employees[0]?.id || 'emp-0001', description: 'Live work session (demo)' });
      toast.success('Timer started');
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Timesheets & Time Tracking"
        description="Track billable and non-billable hours, labour cost, and approval workflow."
        actions={
          <button
            type="button"
            onClick={handleToggleTimer}
            className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold text-white transition-colors ${activeTimer ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'}`}
          >
            {activeTimer ? <><Square className="h-3.5 w-3.5" /> Stop Timer</> : <><Play className="h-3.5 w-3.5" /> Start Live Timer</>}
          </button>
        }
      />
      <DataTable
        data={entries}
        exportTitle="Timesheets Report"
        exportFilename="poeage-ca-timesheets"
        columns={[
          { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
          { id: 'emp', header: 'Employee', cell: ({ row }) => empMap.get(row.original.employeeId) || '—' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId || '') || 'Internal' },
          { accessorKey: 'description', header: 'Work Description' },
          { accessorKey: 'durationMinutes', header: 'Hours', cell: ({ row }) => `${(row.original.durationMinutes / 60).toFixed(1)}h` },
          { accessorKey: 'billable', header: 'Billable', cell: ({ row }) => row.original.billable ? 'Yes' : 'No' },
          { id: 'cost', header: 'Cost', cell: ({ row }) => formatINR(Math.round((row.original.durationMinutes / 60) * row.original.hourlyCost)) },
          { accessorKey: 'approvalStatus', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.approvalStatus} /> },
        ]}
      />
    </div>
  );
}
