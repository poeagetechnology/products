import React, { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import type { Referral } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, Input, Label, Select } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const ReferralsPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const [newOpen, setNewOpen] = useState(false);

  const [patientId, setPatientId] = useState('');
  const [referringDoctorId, setReferringDoctorId] = useState('');
  const [referralType, setReferralType] = useState<Referral['referralType']>('Internal');
  const [receivingDepartmentId, setReceivingDepartmentId] = useState('');
  const [externalFacilityName, setExternalFacilityName] = useState('');
  const [reason, setReason] = useState('');

  const data = useLiveQuery(async () => {
    const [referrals, patients, doctors, departments] = await Promise.all([
      db.referrals.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
      db.departments.toArray(),
    ]);
    return { referrals, patients, doctors, departments };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p.fullName]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d.name]));
  const deptMap = new Map(data.departments.map((d) => [d.id, d.name]));

  const rows = data.referrals.filter(
    (r) => selectedBranchId === 'all' || r.branchId === selectedBranchId
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !referringDoctorId || !reason.trim()) return;
    const now = new Date().toISOString();
    const ref = await generateNextReference('referral');
    await db.referrals.add({
      id: crypto.randomUUID(),
      referenceNumber: ref,
      patientId,
      referringDoctorId,
      referralType,
      receivingDepartmentId: referralType === 'Internal' ? receivingDepartmentId : undefined,
      externalFacilityName: referralType === 'External — Demo' ? externalFacilityName : undefined,
      reason: reason.trim(),
      referralDate: now.slice(0, 10),
      branchId: effectiveBranchId,
      status: 'Requested',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    });
    toast.success(`Created referral ${ref}`);
    setNewOpen(false);
    setReason('');
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Referral Management"
        description="Internal inter-departmental referrals and locally recorded fictional external referral tracking."
        actions={
          can('referrals', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Referral
            </Button>
          )
        }
      />

      <Card>
        <CardContent className="pt-4 overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-border text-muted-foreground">
                <th className="py-2 text-left">Referral #</th>
                <th className="py-2 text-left">Patient</th>
                <th className="py-2 text-left">Referring Doctor</th>
                <th className="py-2 text-left">Destination</th>
                <th className="py-2 text-left">Type</th>
                <th className="py-2 text-left">Date</th>
                <th className="py-2 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className="py-2 font-mono">{r.referenceNumber}</td>
                  <td className="py-2 font-medium">{patientMap.get(r.patientId) ?? r.patientId}</td>
                  <td className="py-2">{doctorMap.get(r.referringDoctorId) ?? '—'}</td>
                  <td className="py-2">
                    {r.referralType === 'Internal'
                      ? deptMap.get(r.receivingDepartmentId ?? '') ?? 'Internal Dept'
                      : r.externalFacilityName}
                  </td>
                  <td className="py-2">{r.referralType}</td>
                  <td className="py-2 tabular-nums">{r.referralDate}</td>
                  <td className="py-2"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Create Demonstration Referral</DialogTitle></DialogHeader>
          <form onSubmit={handleSave} className="space-y-3">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label required>Referring Doctor</Label>
              <Select value={referringDoctorId} onChange={(e) => setReferringDoctorId(e.target.value)} required>
                <option value="">Select doctor...</option>
                {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Referral Type</Label>
              <Select value={referralType} onChange={(e) => setReferralType(e.target.value as Referral['referralType'])}>
                <option value="Internal">Internal</option>
                <option value="External — Demo">External — Demo</option>
              </Select>
            </div>
            {referralType === 'Internal' ? (
              <div>
                <Label>Receiving Department</Label>
                <Select value={receivingDepartmentId} onChange={(e) => setReceivingDepartmentId(e.target.value)}>
                  <option value="">Select department...</option>
                  {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>
            ) : (
              <div>
                <Label>Fictional External Facility</Label>
                <Input value={externalFacilityName} onChange={(e) => setExternalFacilityName(e.target.value)} placeholder="Demo Specialty Centre" />
              </div>
            )}
            <div><Label required>Manually Entered Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} required /></div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit" size="sm">Create Referral</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
