import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { Store, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, PageHeader, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate } from '@/utils/format';

export function BranchesPage() {
  const data = useLiveQuery(async () => {
    const [branches, employees, memberships, invoices] = await Promise.all([
      db.branches.toArray(),
      db.employees.toArray(),
      db.memberships.toArray(),
      db.invoices.toArray(),
    ]);
    return { branches, employees, memberships, invoices };
  }, []);

  if (!data) return null;

  return (
    <div className="space-y-4">
      <PageHeader title="Multi-Branch Network" description="5 fictional Poeage Salon locations across Tamil Nadu." />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {data.branches.map((b) => {
          const staff = data.employees.filter((e) => e.branchId === b.id).length;
          const activeMem = data.memberships.filter((m) => m.branchId === b.id && m.status === 'Active').length;
          const rev = data.invoices.filter((i) => i.branchId === b.id).reduce((s, i) => s + i.grandTotalPaise, 0);
          return (
            <Card key={b.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-primary/10 text-primary"><Store className="w-4 h-4" /></div>
                  <div>
                    <h3 className="font-heading text-sm font-semibold">{b.name}</h3>
                    <span className="ref-code text-[11px] text-muted-foreground">{b.refNumber} · {b.city}</span>
                  </div>
                </div>
                <StatusBadge status={b.status} />
              </div>
              <p className="text-xs text-muted-foreground">{b.address}</p>
              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-border text-xs text-center">
                <div><div className="text-muted-foreground">Members</div><div className="font-semibold text-base tabular-nums">{activeMem}</div></div>
                <div><div className="text-muted-foreground">Staff</div><div className="font-semibold text-base tabular-nums">{staff}</div></div>
                <div><div className="text-muted-foreground">Sales</div><div className="font-semibold text-xs mt-1 tabular-nums">{formatCurrency(rev)}</div></div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

export function StationsPage({ onlyRooms }: { onlyRooms?: boolean }) {
  const stations = useLiveQuery(() => db.stations.toArray(), []) || [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const bMap = useMemo(() => new Map(branches.map((b) => [b.id, b.city])), [branches]);
  const rows = stations
    .filter((s) => !onlyRooms || s.category.includes('Room') || s.category.includes('Facial') || s.category.includes('Consultation'))
    .map((s) => ({ ...s, branchCity: bMap.get(s.branchId) || '—' }));

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Code', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Station / Room' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'prepBufferMin', header: 'Prep Buffer', cell: ({ getValue }) => `${String(getValue())}m` },
    { accessorKey: 'cleanupBufferMin', header: 'Cleanup Buffer', cell: ({ getValue }) => `${String(getValue())}m` },
    { accessorKey: 'condition', header: 'Condition' },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title={onlyRooms ? 'Treatment & Relaxation Rooms' : 'Salon Stations'} description="Chairs, grooming stations, and non-medical wellness rooms linked to appointment capacity." />
      <DataTable data={rows} columns={columns} title="Stations" exportFilename="poeage-stations" />
    </div>
  );
}

export function EquipmentPage() {
  const equipment = useLiveQuery(() => db.equipment.toArray(), []) || [];
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Code', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Equipment' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'qty', header: 'Qty' },
    { accessorKey: 'serialRef', header: 'Serial Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'nextMaintenanceDate', header: 'Next Service', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Equipment Register" description="Track salon appliances, service intervals, and operational availability." />
      <DataTable data={equipment} columns={columns} title="Equipment" exportFilename="poeage-equipment" />
    </div>
  );
}

export function MaintenancePage() {
  const tasks = useLiveQuery(() => db.maintenanceTasks.toArray(), []) || [];
  const complete = async (id: string) => {
    await db.maintenanceTasks.update(id, { status: 'Completed' });
    toast.success('Maintenance task marked completed');
  };
  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'stationOrEquipment', header: 'Resource' },
    { accessorKey: 'category', header: 'Task Category' },
    { accessorKey: 'dueDate', header: 'Due Date', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'priority', header: 'Priority', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Completed' ? (
          <Button size="sm" variant="outline" onClick={() => complete(row.original.id)}><Wrench className="w-3 h-3" /> Complete</Button>
        ) : null,
    },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Cleaning & Maintenance" description="Internal turnaround cleaning and maintenance checklists (not certified hygiene audits)." />
      <DataTable data={tasks} columns={columns} title="Maintenance Tasks" exportFilename="poeage-maintenance" />
    </div>
  );
}

export function BranchPerformancePage() {
  const data = useLiveQuery(async () => {
    const [branches, memberships, invoices, expenses, employees] = await Promise.all([
      db.branches.toArray(),
      db.memberships.toArray(),
      db.invoices.toArray(),
      db.expenses.toArray(),
      db.employees.toArray(),
    ]);
    return branches.map((b) => {
      const sales = invoices.filter((i) => i.branchId === b.id).reduce((s, i) => s + i.grandTotalPaise, 0);
      const exp = expenses.filter((e) => e.branchId === b.id).reduce((s, e) => s + e.amountPaise, 0);
      return {
        id: b.id,
        name: b.name,
        city: b.city,
        activeMembers: memberships.filter((m) => m.branchId === b.id && m.status === 'Active').length,
        staff: employees.filter((e) => e.branchId === b.id).length,
        salesPaise: sales,
        expensesPaise: exp,
        contributionPaise: sales - exp,
      };
    });
  }, []) || [];

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'name', header: 'Branch' },
    { accessorKey: 'activeMembers', header: 'Active Members' },
    { accessorKey: 'staff', header: 'Staff' },
    { accessorKey: 'salesPaise', header: 'Issued Sales', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'expensesPaise', header: 'Expenses', cell: ({ getValue }) => formatCurrency(Number(getValue())) },
    { accessorKey: 'contributionPaise', header: 'Illustrative Contribution', cell: ({ getValue }) => <span className="font-semibold text-primary tabular-nums">{formatCurrency(Number(getValue()))}</span> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Branch Performance Comparison" description="Side-by-side membership health, sales, and illustrative operating contribution." />
      <DataTable data={data} columns={columns} title="Branch Performance" exportFilename="poeage-branch-performance" />
    </div>
  );
}
