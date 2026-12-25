import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent } from '@/components/ui/card';
import { formatCapacity, formatINR } from '@/utils/format';

const COLUMNS = ['Approved', 'Documentation Review', 'Material Planning', 'Scheduled', 'Installation In Progress', 'Handover Pending', 'Completed'] as const;

export function ProjectPipelinePage() {
  const projects = useLiveQuery(() => db.installationProjects.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  return (
    <div>
      <PageHeader
        title="Project Pipeline"
        description="Visual Kanban board grouping installation projects by workflow stage and DC capacity."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Project Pipeline' }]}
      />
      <div className="flex gap-3 overflow-x-auto pb-4">
        {COLUMNS.map((stage) => {
          const items = projects.filter((p) => p.status === stage);
          const totalKwp = items.reduce((s, p) => s + p.plannedDcKwp, 0);
          return (
            <div key={stage} className="w-[270px] shrink-0 rounded-lg border bg-secondary/40 flex flex-col">
              <div className="px-3 py-2.5 border-b flex items-center justify-between">
                <span className="text-xs font-semibold text-foreground truncate">{stage}</span>
                <span className="text-[11px] font-mono-tech text-muted-foreground shrink-0 ml-1">
                  {items.length} • {totalKwp.toFixed(0)} kWp
                </span>
              </div>
              <div className="p-2 space-y-2 min-h-[200px]">
                {items.map((p) => (
                  <Link key={p.id} to={`/projects/${p.id}`} className="block">
                    <Card className="hover:border-primary/50 transition-colors">
                      <CardContent className="p-3 space-y-1.5">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="font-mono-tech text-primary font-medium">{p.refNumber}</span>
                          <span className="tabular-nums font-semibold">{formatCapacity(p.plannedDcKwp, 'kWp', 1)}</span>
                        </div>
                        <div className="text-xs font-semibold text-foreground leading-snug">{p.name}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{cusMap.get(p.customerId)}</div>
                        <div className="flex items-center justify-between pt-1 border-t text-[11px]">
                          <span className="tabular-nums text-muted-foreground">{formatINR(p.contractValuePaise, { compact: true })}</span>
                          <span className="tabular-nums font-medium">{p.progressPct}%</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
