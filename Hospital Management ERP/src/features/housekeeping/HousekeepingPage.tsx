import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { completeHousekeepingTask } from '@/domain/services/admissionService';
import { useAppContext } from '@/hooks/useAppContext';
import type { HousekeepingTask } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const HousekeepingPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [wardId, setWardId] = useState('');
  const [taskType, setTaskType] = useState<HousekeepingTask['taskType']>('General Cleaning');
  const [roomLabel, setRoomLabel] = useState('');

  const data = useLiveQuery(async () => {
    const [tasks, wards] = await Promise.all([
      db.housekeepingTasks.toArray(),
      db.wards.toArray(),
    ]);
    return { tasks, wards };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const wardMap = new Map(data.wards.map((w) => [w.id, w.name]));
  const rows = data.tasks
    .filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId)
    .sort((a, b) => b.requestedAt.localeCompare(a.requestedAt));

  return (
    <div className="space-y-4">
      <PageHeader
        title="Housekeeping & Bed Turnover Management"
        description="Completing a bed-turnover cleaning task automatically returns an eligible Cleaning bed to Available status."
        actions={
          can('housekeeping', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Cleaning Request
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Task ID</th>
                <th className="py-2 text-left">Ward / Bed</th>
                <th className="py-2 text-left">Task Type</th>
                <th className="py-2 text-left">Assigned Staff</th>
                <th className="py-2 text-left">Requested</th>
                <th className="py-2 text-left">Status</th>
                <th className="py-2 text-left">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60 tabular-nums">
              {rows.map((t) => (
                <tr key={t.id}>
                  <td className="py-2 font-mono">{t.referenceNumber}</td>
                  <td className="py-2 font-medium">{wardMap.get(t.wardId) ?? '—'} {t.roomLabel ? `(${t.roomLabel})` : ''}</td>
                  <td className="py-2">{t.taskType}</td>
                  <td className="py-2">{t.assignedEmployeeName || 'Unassigned'}</td>
                  <td className="py-2">{t.requestedAt.slice(0, 16).replace('T', ' ')}</td>
                  <td className="py-2"><StatusBadge status={t.status} /></td>
                  <td className="py-2">
                    {t.status !== 'Completed' && t.status !== 'Cancelled' && can('housekeeping', 'edit') && (
                      <Button
                        size="sm"
                        variant="success"
                        onClick={async () => {
                          await completeHousekeepingTask(t.id, actor);
                          toast.success(
                            t.bedId
                              ? `Completed ${t.referenceNumber} — bed ${t.roomLabel ?? ''} is now Available.`
                              : `Completed ${t.referenceNumber}.`
                          );
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" /> Complete
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Housekeeping Task</DialogTitle></DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const now = new Date().toISOString();
              const ref = await generateNextReference('housekeeping');
              await db.housekeepingTasks.add({
                id: crypto.randomUUID(),
                referenceNumber: ref,
                wardId: wardId || data.wards[0]?.id || 'ward-1',
                roomLabel,
                taskType,
                assignedEmployeeName: actor.name,
                requestedAt: now,
                dueAt: now,
                branchId: effectiveBranchId,
                status: 'Pending',
                createdAt: now,
                updatedAt: now,
                createdBy: actor.name,
                updatedBy: actor.name,
                archivedAt: null,
                revision: 1,
              });
              toast.success(`Created housekeeping task ${ref}`);
              setNewOpen(false);
            }}
            className="space-y-3"
          >
            <div>
              <Label required>Ward</Label>
              <Select value={wardId} onChange={(e) => setWardId(e.target.value)}>
                {data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Task Type</Label>
              <Select value={taskType} onChange={(e) => setTaskType(e.target.value as HousekeepingTask['taskType'])}>
                {['General Cleaning', 'Room Cleaning', 'Bed Turnover', 'Administrative Maintenance Request'].map((x) => (
                  <option key={x} value={x}>{x}</option>
                ))}
              </Select>
            </div>
            <div><Label>Room / Area Label</Label><Input value={roomLabel} onChange={(e) => setRoomLabel(e.target.value)} placeholder="e.g., Ward Corridor / Room 201" /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create Task</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
