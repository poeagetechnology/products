import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { NursingTask } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const NursingPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [tab, setTab] = useState<'tasks' | 'observations' | 'handover'>('tasks');
  const [handoverOpen, setHandoverOpen] = useState(false);

  const [wardId, setWardId] = useState('');
  const [outgoingStaff, setOutgoingStaff] = useState('');
  const [incomingStaff, setIncomingStaff] = useState('');
  const [shiftPeriod, setShiftPeriod] = useState('Morning → Evening');
  const [hoNotes, setHoNotes] = useState('');

  const data = useLiveQuery(async () => {
    const [tasks, observations, handovers, wards, patients] = await Promise.all([
      db.nursingTasks.toArray(),
      db.nursingObservations.orderBy('recordedAt').reverse().limit(40).toArray(),
      db.shiftHandovers.toArray(),
      db.wards.toArray(),
      db.patients.toArray(),
    ]);
    return { tasks, observations, handovers, wards, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const wardMap = new Map(data.wards.map((w) => [w.id, w.name]));
  const patientMap = new Map(data.patients.map((p) => [p.id, p.fullName]));

  const tasks = data.tasks.filter((t) => selectedBranchId === 'all' || t.branchId === selectedBranchId);

  const handleSaveHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.shiftHandovers.add({
      id: crypto.randomUUID(),
      wardId: wardId || data.wards[0]?.id || 'ward-1',
      outgoingStaff: outgoingStaff || actor.name,
      incomingStaff: incomingStaff || 'Incoming Demo Nurse',
      shiftPeriod,
      handoverDate: now.slice(0, 10),
      patientReferences: [],
      administrativeNotes: hoNotes || 'Ward documentation handover recorded.',
      openTaskCount: tasks.filter((t) => t.status !== 'Completed').length,
      branchId: effectiveBranchId,
      status: 'Recorded',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    });
    toast.success('Shift handover recorded.');
    setHandoverOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Nursing Records & Ward Coordination"
        description="Demonstration documentation only — observation values are stored without automated risk scoring or clinical alerts."
        actions={
          can('nursing', 'create') && (
            <Button size="sm" onClick={() => setHandoverOpen(true)}>
              <Plus className="h-4 w-4" /> Record Shift Handover
            </Button>
          )
        }
      />

      <div className="flex gap-1 border-b border-border pb-1">
        {(
          [
            ['tasks', `Nursing Tasks (${tasks.length})`],
            ['observations', `Observation Records (${data.observations.length})`],
            ['handover', `Shift Handovers (${data.handovers.length})`],
          ] as const
        ).map(([k, label]) => (
          <button
            key={k}
            type="button"
            onClick={() => setTab(k)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${
              tab === k ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-surface'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'tasks' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">Task</th>
                  <th className="py-2 text-left">Patient</th>
                  <th className="py-2 text-left">Ward</th>
                  <th className="py-2 text-left">Assigned Nurse</th>
                  <th className="py-2 text-left">Priority</th>
                  <th className="py-2 text-left">Status</th>
                  <th className="py-2 text-left">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {tasks.map((t: NursingTask) => (
                  <tr key={t.id}>
                    <td className="py-2 font-medium">{t.title}</td>
                    <td className="py-2">{t.patientId ? patientMap.get(t.patientId) : '—'}</td>
                    <td className="py-2">{t.wardId ? wardMap.get(t.wardId) : '—'}</td>
                    <td className="py-2">{t.assignedNurse}</td>
                    <td className="py-2"><StatusBadge status={t.priorityLabel} /></td>
                    <td className="py-2"><StatusBadge status={t.status} /></td>
                    <td className="py-2">
                      {t.status !== 'Completed' && can('nursing', 'edit') && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={async () => {
                            await db.nursingTasks.update(t.id, { status: 'Completed' });
                            toast.success('Nursing task completed.');
                          }}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" /> Complete
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'observations' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-muted-foreground">
                  <th className="py-2 text-left">Patient</th>
                  <th className="py-2 text-left">Recorded At</th>
                  <th className="py-2 text-left">Temp</th>
                  <th className="py-2 text-left">Pulse</th>
                  <th className="py-2 text-left">BP</th>
                  <th className="py-2 text-left">SpO2</th>
                  <th className="py-2 text-left">Staff</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {data.observations.map((o) => (
                  <tr key={o.id}>
                    <td className="py-2 font-medium">{patientMap.get(o.patientId) ?? o.patientId}</td>
                    <td className="py-2">{o.recordedAt.slice(0, 16).replace('T', ' ')}</td>
                    <td className="py-2">{o.temperatureText || '—'}</td>
                    <td className="py-2">{o.pulseText || '—'}</td>
                    <td className="py-2">{o.bloodPressureText || '—'}</td>
                    <td className="py-2">{o.spo2Text || '—'}</td>
                    <td className="py-2">{o.recordedByStaff}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'handover' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {data.handovers.map((ho) => (
            <Card key={ho.id}>
              <CardHeader>
                <CardTitle className="text-sm">{wardMap.get(ho.wardId) ?? ho.wardId} — {ho.shiftPeriod}</CardTitle>
              </CardHeader>
              <CardContent className="text-xs space-y-1">
                <p><strong>Date:</strong> {ho.handoverDate}</p>
                <p><strong>Outgoing:</strong> {ho.outgoingStaff} → <strong>Incoming:</strong> {ho.incomingStaff}</p>
                <p className="text-muted-foreground">{ho.administrativeNotes}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Dialog open={handoverOpen} onOpenChange={setHandoverOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Ward Shift Handover</DialogTitle></DialogHeader>
          <form onSubmit={handleSaveHandover} className="space-y-3">
            <div>
              <Label>Ward</Label>
              <Select value={wardId} onChange={(e) => setWardId(e.target.value)}>
                {data.wards.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}
              </Select>
            </div>
            <div><Label>Outgoing Staff</Label><Input value={outgoingStaff} onChange={(e) => setOutgoingStaff(e.target.value)} placeholder={actor.name} /></div>
            <div><Label required>Incoming Staff</Label><Input value={incomingStaff} onChange={(e) => setIncomingStaff(e.target.value)} required /></div>
            <div>
              <Label>Shift Period</Label>
              <Select value={shiftPeriod} onChange={(e) => setShiftPeriod(e.target.value)}>
                <option value="Morning → Evening">Morning → Evening</option>
                <option value="Evening → Night">Evening → Night</option>
                <option value="Night → Morning">Night → Morning</option>
              </Select>
            </div>
            <div><Label>Administrative Notes</Label><Textarea value={hoNotes} onChange={(e) => setHoNotes(e.target.value)} /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setHandoverOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Save Handover</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
