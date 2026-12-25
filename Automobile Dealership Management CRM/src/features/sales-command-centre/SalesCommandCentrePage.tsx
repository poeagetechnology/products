import { useState, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CalendarDays, LayoutGrid, Table as TableIcon, Users } from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { PageHeader, KpiCard } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { formatDate, formatINR, formatPercent } from '@/lib/utils';
import { Target, PhoneCall, Flame, Award } from 'lucide-react';
import { PipelinePage as LeadPipelinePage } from '@/features/crm/CrmPages';

export function SalesCommandCentrePage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const [view, setView] = useState<'table' | 'kanban' | 'consultants' | 'schedule'>('table');

  const leads = useLiveQuery(() => db.leads.toArray(), []) ?? [];
  const bookings = useLiveQuery(() => db.bookings.toArray(), []) ?? [];
  const followUps = useLiveQuery(() => db.followUps.toArray(), []) ?? [];
  const testDrives = useLiveQuery(() => db.testDrives.toArray(), []) ?? [];
  const staff = useLiveQuery(() => db.staff.toArray(), []) ?? [];
  const targets = useLiveQuery(() => db.salesTargets.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];

  const fLeads = useMemo(() => (branchId === 'all' ? leads : leads.filter((l) => l.branchId === branchId)), [leads, branchId]);
  const fBookings = useMemo(() => (branchId === 'all' ? bookings : bookings.filter((b) => b.branchId === branchId)), [bookings, branchId]);
  const fFollowUps = useMemo(() => (branchId === 'all' ? followUps : followUps.filter((f) => f.branchId === branchId)), [followUps, branchId]);
  const fTestDrives = useMemo(() => (branchId === 'all' ? testDrives : testDrives.filter((t) => t.branchId === branchId)), [testDrives, branchId]);

  const hotLeads = fLeads.filter((l) => l.priority === 'Hot' && !['Lost', 'Vehicle Delivered'].includes(l.stage)).length;
  const negotiationCount = fLeads.filter((l) => l.stage === 'Negotiation').length;
  const dueFollowUps = fFollowUps.filter((f) => f.status === 'Due Today' || f.status === 'Overdue').length;
  const totalTargetUnits = targets
    .filter((t) => branchId === 'all' || t.branchId === branchId)
    .reduce((s, t) => s + t.unitTarget, 0);
  const deliveredUnits = invoices.filter((i) => (branchId === 'all' || i.branchId === branchId) && i.status !== 'Reversed').length;
  const targetPct = totalTargetUnits > 0 ? (deliveredUnits / totalTargetUnits) * 100 : 0;

  const consultantRows = useMemo(() => {
    return staff
      .filter((s) => s.role === 'sales_consultant' && (branchId === 'all' || s.branchId === branchId))
      .map((c) => {
        const cLeads = fLeads.filter((l) => l.consultantId === c.id);
        const cBooks = fBookings.filter((b) => b.consultantId === c.id && b.status !== 'Cancelled');
        const cInv = invoices.filter((i) => i.consultantId === c.id && i.status !== 'Reversed');
        const cTgt = targets.find((t) => t.consultantId === c.id);
        const rev = cInv.reduce((s, i) => s + i.netSalesPaise, 0);
        return {
          id: c.id,
          name: c.name,
          designation: c.designation,
          leads: cLeads.length,
          testDrives: fTestDrives.filter((t) => t.consultantId === c.id).length,
          bookings: cBooks.length,
          delivered: cInv.length,
          target: cTgt?.unitTarget ?? 6,
          revenuePaise: rev,
          convPct: cLeads.length ? (cBooks.length / cLeads.length) * 100 : 0,
        };
      });
  }, [staff, fLeads, fBookings, fTestDrives, invoices, targets, branchId]);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Sales Command Centre"
        subtitle="Manager workspace for live lead distribution, pipeline execution, workload, and target tracking"
        actions={
          <div className="inline-flex rounded-lg border border-border bg-card p-0.5">
            {[
              { id: 'table', label: 'Table', icon: TableIcon },
              { id: 'kanban', label: 'Pipeline', icon: LayoutGrid },
              { id: 'consultants', label: 'Consultants', icon: Users },
              { id: 'schedule', label: 'Schedule', icon: CalendarDays },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setView(t.id as typeof view)}
                className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-md text-[12px] font-medium transition-colors ${
                  view === t.id ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <t.icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            ))}
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Hot Active Leads" value={hotLeads} sub="Score ≥ 70 priority" icon={Flame} accent="danger" />
        <KpiCard label="Negotiation Stage" value={negotiationCount} sub="Closing opportunities" icon={Target} accent="warning" />
        <KpiCard label="Follow-up Workload" value={dueFollowUps} sub="Due today or overdue" icon={PhoneCall} accent="primary" />
        <KpiCard label="Target Achievement" value={formatPercent(targetPct)} sub={`${deliveredUnits} / ${totalTargetUnits} units`} icon={Award} accent="success" />
      </div>

      {view === 'table' && (
        <DataTable
          data={fLeads}
          exportFilename="command-centre-leads"
          searchPlaceholder="Filter leads, customers, stages…"
          columns={[
            { key: 'leadRef', header: 'Lead Ref', render: (l) => <span className="font-code text-[12px]">{l.leadRef}</span>, accessor: (l) => l.leadRef },
            { key: 'customerName', header: 'Customer', accessor: (l) => l.customerName },
            { key: 'stage', header: 'Stage', render: (l) => <StatusBadge status={l.stage} />, accessor: (l) => l.stage },
            { key: 'priority', header: 'Priority', render: (l) => <StatusBadge status={l.priority} />, accessor: (l) => l.priority },
            { key: 'score', header: 'Score', align: 'center', accessor: (l) => l.priorityScore },
            { key: 'estimatedValuePaise', header: 'Est. Value', align: 'right', render: (l) => formatINR(l.estimatedValuePaise), accessor: (l) => l.estimatedValuePaise },
            { key: 'nextFollowUpDate', header: 'Next Follow-up', render: (l) => formatDate(l.nextFollowUpDate), accessor: (l) => l.nextFollowUpDate },
          ]}
        />
      )}

      {view === 'kanban' && <LeadPipelinePage />}

      {view === 'consultants' && (
        <DataTable
          data={consultantRows}
          exportFilename="consultant-performance"
          columns={[
            { key: 'name', header: 'Consultant', accessor: (r) => r.name },
            { key: 'designation', header: 'Role', accessor: (r) => r.designation },
            { key: 'leads', header: 'Leads', align: 'right', accessor: (r) => r.leads },
            { key: 'testDrives', header: 'Test Drives', align: 'right', accessor: (r) => r.testDrives },
            { key: 'bookings', header: 'Bookings', align: 'right', accessor: (r) => r.bookings },
            { key: 'delivered', header: 'Delivered', align: 'right', accessor: (r) => r.delivered },
            { key: 'convPct', header: 'Conv. Rate', align: 'right', render: (r) => formatPercent(r.convPct), accessor: (r) => r.convPct },
            { key: 'revenuePaise', header: 'Revenue', align: 'right', render: (r) => formatINR(r.revenuePaise), accessor: (r) => r.revenuePaise },
          ]}
        />
      )}

      {view === 'schedule' && (
        <DataTable
          data={fTestDrives}
          exportFilename="command-centre-test-drives"
          columns={[
            { key: 'testDriveRef', header: 'Ref', render: (t) => <span className="font-code text-[12px]">{t.testDriveRef}</span>, accessor: (t) => t.testDriveRef },
            { key: 'customerName', header: 'Customer', accessor: (t) => t.customerName },
            { key: 'date', header: 'Date', render: (t) => formatDate(t.date), accessor: (t) => t.date },
            { key: 'time', header: 'Time', accessor: (t) => t.time },
            { key: 'status', header: 'Status', render: (t) => <StatusBadge status={t.status} />, accessor: (t) => t.status },
          ]}
        />
      )}
    </div>
  );
}
