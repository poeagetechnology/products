import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import type { MedicalRecord } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const MedicalRecordsPage: React.FC = () => {
  const { actor, can, effectiveBranchId } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [recordType, setRecordType] = useState<MedicalRecord['recordType']>('Encounter Note');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');

  const data = useLiveQuery(async () => {
    const [records, patients] = await Promise.all([
      db.medicalRecords.orderBy('recordDate').reverse().toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
    ]);
    return { records, patients };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;
  const patientMap = new Map(data.patients.map((p) => [p.id, p]));

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !title.trim() || !content.trim()) return;
    const now = new Date().toISOString();
    await db.medicalRecords.add({
      id: crypto.randomUUID(),
      patientId,
      recordDate: now.slice(0, 10),
      recordType,
      authorName: actor.name,
      title: title.trim(),
      content: content.trim(),
      branchId: effectiveBranchId,
      status: 'Recorded',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    });
    toast.success('Recorded fictional medical documentation.');
    setNewOpen(false);
    setTitle('');
    setContent('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Electronic Medical Records (Demo Repository)"
        description="Revision-aware fictional documentation repository. Not for clinical interoperability or real patient records."
        actions={
          can('medical_records', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Demo Record
            </Button>
          )
        }
      />

      <div className="space-y-2.5">
        {data.records.map((r) => (
          <Card key={r.id}>
            <CardContent className="pt-4 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-sm text-foreground">{r.title}</span>
                  <span className="ml-2 text-muted-foreground">({r.recordType})</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="tabular-nums text-muted-foreground">{r.recordDate}</span>
                  <StatusBadge status={r.status} />
                </div>
              </div>
              <p className="mt-1 text-muted-foreground">
                Patient: <strong>{patientMap.get(r.patientId)?.fullName ?? r.patientId}</strong> • Author: {r.authorName} • Rev {r.revision}
              </p>
              <p className="mt-2 text-foreground">{r.content}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Add Fictional EMR Entry</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label>Record Type</Label>
              <Select value={recordType} onChange={(e) => setRecordType(e.target.value as MedicalRecord['recordType'])}>
                {['Medical History', 'Encounter Note', 'Examination Documentation', 'Observation', 'Diagnosis Text', 'Discharge Summary', 'Follow-up Plan'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div><Label required>Title</Label><Input value={title} onChange={(e) => setTitle(e.target.value)} required /></div>
            <div><Label required>Manually Entered Content (Demo)</Label><Textarea value={content} onChange={(e) => setContent(e.target.value)} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Record Entry</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
