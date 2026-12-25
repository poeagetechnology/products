import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRight, CheckSquare, Shield } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { getRole } from '../../config/permissions';
import { db } from '../../database/db';
import { useAppStore } from '../../stores/appStore';
import { formatDate } from '../../utils/format';

const ROLE_WORKSPACES: Record<string, Array<{ title: string; desc: string; path: string }>> = {
  storekeeper: [
    { title: 'Site Inventory Ledger', desc: 'View weighted-average stock balances', path: '/inventory/ledger' },
    { title: 'Material Requests', desc: 'Review pending site material requests', path: '/materials/requests' },
    { title: 'Goods Receipt Notes', desc: 'Inspect and post incoming deliveries', path: '/materials/receipts' },
    { title: 'Material Issues', desc: 'Issue materials against work activities', path: '/materials/issues' },
    { title: 'Low Stock Alerts', desc: 'Monitor items below reorder level', path: '/inventory/low-stock' },
    { title: 'Stock Reconciliation', desc: 'Verify physical vs system stock', path: '/inventory/reconciliation' },
  ],
  accountant: [
    { title: 'Weekly Wage Settlements', desc: 'Review & approve labour settlements', path: '/wages/weekly' },
    { title: 'Labour Advances', desc: 'Track advances & recovery balances', path: '/wages/advances' },
    { title: 'Daily Site Expenses', desc: 'Approve site operational expenses', path: '/finance/expenses' },
    { title: 'Petty Cash Ledger', desc: 'Manage site cash float & disbursements', path: '/finance/petty-cash' },
    { title: 'Supplier Bills', desc: '3-way PO/GRN/Invoice matching', path: '/finance/supplier-bills' },
    { title: 'Contractor Bills', desc: 'Process RA bills & retention', path: '/contractors/bills' },
  ],
  quality_engineer: [
    { title: 'Quality Inspections', desc: 'Scheduled & pending QC checklists', path: '/quality/inspections' },
    { title: 'Material Testing', desc: 'Cube, slump, steel & soil test records', path: '/quality/material-tests' },
    { title: 'NCR Register', desc: 'Track non-conformance closures', path: '/quality/ncr' },
    { title: 'Safety Observations', desc: 'Coordinate HSE walkdown actions', path: '/safety/observations' },
  ],
  safety_officer: [
    { title: 'Safety Observations', desc: 'Close high-risk site observations', path: '/safety/observations' },
    { title: 'Safety Inspections', desc: 'Weekly site safety audits', path: '/safety/inspections' },
    { title: 'Toolbox Meetings', desc: 'Daily crew safety briefings', path: '/safety/toolbox-meetings' },
    { title: 'PPE Issue Register', desc: 'Track helmets, shoes & harnesses', path: '/safety/ppe' },
    { title: 'Incident Register', desc: 'Record near misses & incidents', path: '/safety/incidents' },
  ],
};

const DEFAULT_SHORTCUTS = [
  { title: 'Assigned Sites', desc: 'View active construction sites', path: '/sites/active' },
  { title: "Today's Command Centre", desc: 'Check operational readiness', path: '/today' },
  { title: 'Daily Attendance', desc: 'Mark or approve muster roll', path: '/labour/attendance' },
  { title: 'Labour Allocation Board', desc: 'Assign crews to active activities', path: '/labour/allocation' },
  { title: 'Material Requests', desc: 'Raise site-to-store material request', path: '/materials/requests' },
  { title: 'Daily Progress Reports', desc: 'Submit & approve DPR entries', path: '/progress/daily-reports' },
];

export function WorkspacePage() {
  const activeRole = useAppStore((s) => s.activeRole);
  const role = getRole(activeRole);
  const tasks = useLiveQuery(() => db.tasks.toArray(), []) ?? [];
  const shortcuts = ROLE_WORKSPACES[activeRole] ?? DEFAULT_SHORTCUTS;

  return (
    <div className="space-y-4">
      <PageHeader
        title={`${role.label} Workspace`}
        description={`Personalized operational shortcuts for ${role.userName} (${role.designation}). Switch roles in the top bar to preview other workspaces.`}
        badge="Demonstration Role"
      />

      <div className="rounded-lg border border-primary/25 bg-primary/5 p-3 text-xs text-text flex items-start gap-2">
        <Shield className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <span>
          <strong>Role Access Note:</strong> {role.description} Frontend role switching is provided for demonstration and is not production-grade security.
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shortcuts.map((s) => (
          <Link
            key={s.path}
            to={s.path}
            className="group rounded-lg border border-border bg-surface p-4 hover:border-primary/50 hover:shadow-sm transition-all flex items-start justify-between gap-3"
          >
            <div>
              <h3 className="font-heading text-sm font-bold text-text group-hover:text-primary">{s.title}</h3>
              <p className="text-xs text-text-secondary mt-1">{s.desc}</p>
            </div>
            <ArrowRight className="h-4 w-4 text-text-secondary group-hover:text-primary shrink-0 mt-0.5" />
          </Link>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-surface p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-heading text-sm font-bold text-text flex items-center gap-1.5">
            <CheckSquare className="h-4 w-4 text-primary" />
            Pending Operational Tasks
          </h2>
          <Link to="/tasks" className="text-xs font-medium text-primary hover:underline">
            View all tasks
          </Link>
        </div>
        <div className="divide-y divide-border/70">
          {tasks.filter((t) => t.status !== 'completed').slice(0, 8).map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 text-xs gap-3">
              <div className="min-w-0">
                <p className="font-medium text-text truncate">{t.title}</p>
                <p className="text-[11px] text-text-secondary">
                  {t.code} · Assigned to {t.assignedTo} · Due {formatDate(t.dueDate, 'dd MMM')}
                </p>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <StatusBadge status={t.priority} />
                <StatusBadge status={t.status} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
