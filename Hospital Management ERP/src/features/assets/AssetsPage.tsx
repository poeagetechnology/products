import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Wrench } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { todayIsoDate } from '@/utils/format';
import { formatINR, toPaise } from '@/utils/money';

export const AssetsPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [maintAssetId, setMaintAssetId] = useState<string | null>(null);
  const [desc, setDesc] = useState('Scheduled preventive inspection (Demo)');
  const [costRupees, setCostRupees] = useState(2000);

  const data = useLiveQuery(async () => {
    const [assets, tasks, departments] = await Promise.all([
      db.assets.toArray(),
      db.maintenanceTasks.toArray(),
      db.departments.toArray(),
    ]);
    return { assets, tasks, departments };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const deptMap = new Map(data.departments.map((d) => [d.id, d.name]));
  const rows = data.assets.filter((a) => selectedBranchId === 'all' || a.branchId === selectedBranchId);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Equipment & Asset Management"
        description="Hospital equipment register and maintenance schedules. Does not certify clinical safety or medical readiness."
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Asset ID</th>
                <th className="py-2 text-left">Equipment Name</th>
                <th className="py-2 text-left">Category</th>
                <th className="py-2 text-left">Department</th>
                <th className="py-2 text-left">Next Maintenance</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((a) => (
                <tr key={a.id}>
                  <td className="py-2 font-mono">{a.referenceNumber}</td>
                  <td className="py-2 font-medium">{a.name}</td>
                  <td className="py-2">{a.category}</td>
                  <td className="py-2">{deptMap.get(a.departmentId) ?? '—'}</td>
                  <td className="py-2">{a.nextMaintenanceDate}</td>
                  <td className="py-2"><StatusBadge status={a.status} /></td>
                  <td className="py-2">
                    {can('assets', 'edit') && (
                      <Button size="sm" variant="outline" onClick={() => setMaintAssetId(a.id)}>
                        <Wrench className="h-3.5 w-3.5" /> Log Maintenance
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <h3 className="font-heading text-sm font-semibold mb-2">Maintenance History ({data.tasks.length})</h3>
          <table className="w-full text-xs">
            <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Asset</th><th className="py-2 text-left">Scheduled</th><th className="py-2 text-left">Description</th><th className="py-2 text-right">Cost</th><th className="py-2 text-left">Status</th><th className="py-2 text-left">Complete</th></tr></thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {data.tasks.map((t) => (
                <tr key={t.id}>
                  <td className="py-2">{data.assets.find((a) => a.id === t.assetId)?.name ?? t.assetId}</td>
                  <td className="py-2">{t.scheduledDate}</td>
                  <td className="py-2">{t.description}</td>
                  <td className="py-2 text-right">{formatINR(t.costPaise)}</td>
                  <td className="py-2"><StatusBadge status={t.status} /></td>
                  <td className="py-2">
                    {t.status !== 'Completed' && (
                      <Button size="sm" variant="ghost" onClick={() => db.maintenanceTasks.update(t.id, { status: 'Completed', completedDate: todayIsoDate() })}>
                        Complete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={Boolean(maintAssetId)} onOpenChange={(o) => !o && setMaintAssetId(null)}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Schedule Asset Maintenance</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div><Label required>Description</Label><Input value={desc} onChange={(e) => setDesc(e.target.value)} /></div>
            <div><Label>Estimated Cost (INR)</Label><Input type="number" value={costRupees} onChange={(e) => setCostRupees(Number(e.target.value))} /></div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setMaintAssetId(null)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (!maintAssetId) return;
                  const now = new Date().toISOString();
                  await db.maintenanceTasks.add({
                    id: crypto.randomUUID(),
                    assetId: maintAssetId,
                    scheduledDate: now.slice(0, 10),
                    assignedTechnician: actor.name,
                    costPaise: toPaise(costRupees),
                    description: desc,
                    branchId: effectiveBranchId,
                    status: 'Scheduled',
                    createdAt: now,
                    updatedAt: now,
                    createdBy: actor.name,
                    updatedBy: actor.name,
                    archivedAt: null,
                    revision: 1,
                  });
                  toast.success('Maintenance task scheduled.');
                  setMaintAssetId(null);
                }}
              >
                <Plus className="h-3.5 w-3.5" /> Schedule
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
