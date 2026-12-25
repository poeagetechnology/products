import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { RefreshCw, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { addDays } from 'date-fns';
import { db, nextRef, logActivity } from '@/database/db';
import type { MaintenanceOccurrence, PurifierComponent, ServicePackage } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, PageHeader, StatusBadge, DateDisplay, CurrencyDisplay } from '@/components/ui/primitives';
import { daysUntil, nowISO, todayISO, uid } from '@/utils/format';

export function FilterReplacementPage() {
  const components = useLiveQuery(() => db.purifierComponents.toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const purMap = new Map(purifiers.map((p) => [p.id, `${p.assetCode} • ${p.model}`]));

  const [bucket, setBucket] = useState<'all' | 'overdue' | '7' | '15' | '30' | 'completed'>('all');

  const filtered = useMemo(() => {
    return components.filter((c) => {
      if (bucket === 'completed') return c.status === 'Replacement Recorded';
      if (bucket === 'all') return true;
      if (c.status === 'Replacement Recorded') return false;
      const rem = daysUntil(c.nextReviewDate);
      if (bucket === 'overdue') return rem < 0;
      if (bucket === '7') return rem >= 0 && rem <= 7;
      if (bucket === '15') return rem >= 0 && rem <= 15;
      if (bucket === '30') return rem >= 0 && rem <= 30;
      return true;
    });
  }, [components, bucket]);

  const recordReplacement = async (comp: PurifierComponent) => {
    const ts = nowISO();
    const newCode = await nextRef('POEAGE-FR');
    const nextDate = addDays(new Date(), comp.reminderIntervalDays || 180).toISOString().slice(0, 10);
    await db.transaction('rw', db.purifierComponents, async () => {
      // Preserve old record as completed history
      await db.purifierComponents.update(comp.id, {
        status: 'Replacement Recorded',
        recordedCondition: 'Replacement recorded — historical entry preserved',
        updatedAt: ts,
      });
      // Create new upcoming review schedule
      await db.purifierComponents.add({
        id: uid(),
        recordCode: newCode,
        purifierId: comp.purifierId,
        customerId: comp.customerId,
        category: comp.category,
        installedDate: todayISO(),
        reminderIntervalDays: comp.reminderIntervalDays || 180,
        nextReviewDate: nextDate,
        coveredByAmc: comp.coveredByAmc,
        recordedCondition: 'Newly replaced component (demo)',
        estimatedChargePaise: comp.estimatedChargePaise,
        assignedTechnicianId: comp.assignedTechnicianId,
        status: 'Upcoming',
        createdAt: ts,
        updatedAt: ts,
      });
    });
    await logActivity({ module: 'Filter Replacement', action: 'Replaced', recordRef: comp.recordCode, description: `Replaced ${comp.category}; next review scheduled ${nextDate} (${newCode})` });
    toast.success(`Replacement recorded. Next review: ${nextDate}`);
  };

  const columns: ColumnDef<PurifierComponent>[] = [
    { accessorKey: 'recordCode', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.recordCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { id: 'purifier', header: 'Purifier Asset', cell: ({ row }) => <span className="text-xs font-mono">{purMap.get(row.original.purifierId) || '—'}</span> },
    { accessorKey: 'category', header: 'Component', cell: ({ row }) => <span className="font-medium">{row.original.category}</span> },
    { accessorKey: 'installedDate', header: 'Prev. Date', cell: ({ row }) => <DateDisplay date={row.original.installedDate} /> },
    { accessorKey: 'nextReviewDate', header: 'Review Date', cell: ({ row }) => <DateDisplay date={row.original.nextReviewDate} /> },
    {
      id: 'days', header: 'Days Left',
      cell: ({ row }) => {
        if (row.original.status === 'Replacement Recorded') return <span className="text-xs text-muted-foreground">Done</span>;
        const d = daysUntil(row.original.nextReviewDate);
        return <span className={`font-mono text-xs font-semibold ${d < 0 ? 'text-[#DC2626]' : d <= 15 ? 'text-[#B45309]' : 'text-foreground'}`}>{d < 0 ? `${Math.abs(d)}d overdue` : `${d}d`}</span>;
      },
    },
    { accessorKey: 'estimatedChargePaise', header: 'Est. Charge', cell: ({ row }) => (row.original.coveredByAmc ? <StatusBadge status="AMC Covered" /> : <CurrencyDisplay paise={row.original.estimatedChargePaise} />) },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => row.original.status !== 'Replacement Recorded' && (
        <Button variant="secondary" size="sm" onClick={() => recordReplacement(row.original)}>
          <RefreshCw className="h-3.5 w-3.5" /> Record Replacement
        </Button>
      ),
    },
  ];

  const tabs: Array<[typeof bucket, string]> = [
    ['all', 'All Reminders'],
    ['overdue', 'Overdue Reviews'],
    ['7', 'Due in 7 Days'],
    ['15', 'Due in 15 Days'],
    ['30', 'Due in 30 Days'],
    ['completed', 'Completed History'],
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Filter Replacement Planner"
        description="Track configurable component review schedules. Recording a replacement preserves previous history and schedules the next review automatically. Reminder dates alone do not determine water safety."
      />
      <div className="flex flex-wrap gap-1.5">
        {tabs.map(([key, label]) => (
          <Button key={key} variant={bucket === key ? 'primary' : 'outline'} size="sm" onClick={() => setBucket(key)}>
            {label}
          </Button>
        ))}
      </div>
      <DataTable data={filtered} columns={columns} searchPlaceholder="Search filter reminders..." exportTitle="Filter Replacements" />
    </div>
  );
}

export function MaintenancePage() {
  const occurrences = useLiveQuery(() => db.maintenance.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const purMap = new Map(purifiers.map((p) => [p.id, p.assetCode]));

  const markComplete = async (m: MaintenanceOccurrence) => {
    await db.maintenance.update(m.id, { status: 'Completed', completedDate: todayISO(), updatedAt: nowISO() });
    await logActivity({ module: 'Maintenance', action: 'Completed', recordRef: m.maintenanceCode, description: 'Preventive maintenance visit completed.' });
    toast.success(`${m.maintenanceCode} marked completed`);
  };

  const columns: ColumnDef<MaintenanceOccurrence>[] = [
    { accessorKey: 'maintenanceCode', header: 'Ref', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.maintenanceCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { id: 'purifier', header: 'Purifier', cell: ({ row }) => <span className="font-mono text-xs">{purMap.get(row.original.purifierId) || '—'}</span> },
    { accessorKey: 'frequency', header: 'Frequency' },
    { accessorKey: 'scheduledDate', header: 'Scheduled', cell: ({ row }) => <DateDisplay date={row.original.scheduledDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => row.original.status !== 'Completed' && (
        <Button variant="secondary" size="sm" onClick={() => markComplete(row.original)}>
          <CheckCircle2 className="h-3.5 w-3.5" /> Complete
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Preventive Maintenance" description="Configurable recurring maintenance occurrences linked to installed purifiers and AMC contracts." />
      <DataTable data={occurrences} columns={columns} searchPlaceholder="Search maintenance schedules..." exportTitle="Preventive Maintenance" />
    </div>
  );
}

export function ServicePackagesPage() {
  const packages = useLiveQuery(() => db.servicePackages.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Service Packages" description="Configurable demonstration service packages and care bundles." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {packages.map((pkg: ServicePackage) => (
          <Card key={pkg.id} className="p-4 flex flex-col justify-between space-y-3">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] text-primary">{pkg.code}</span>
                <StatusBadge status={pkg.active ? 'Active' : 'Inactive'} />
              </div>
              <h3 className="font-heading font-semibold text-base mt-1">{pkg.name}</h3>
              <p className="text-xs text-muted-foreground mt-0.5">{pkg.category} • {pkg.includedVisits} visit(s)</p>
              <div className="text-xl font-heading font-semibold text-primary mt-2"><CurrencyDisplay paise={pkg.pricePaise} /></div>
              <p className="text-xs text-muted-foreground mt-2">{pkg.terms}</p>
            </div>
            <div className="text-[11px] border-t border-border pt-2 space-y-1">
              <div><span className="font-semibold">Included:</span> {pkg.includedComponents.length ? pkg.includedComponents.join(', ') : 'Labour only'}</div>
              <div><span className="font-semibold">Excluded:</span> {pkg.excludedComponents.join(', ') || 'None listed'}</div>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
