import React, { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowRightLeft, LogOut, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  calculateLengthOfStayDays,
  recordAdmissionDischarge,
  transferAdmissionBed,
} from '@/domain/services/admissionService';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const AdmissionDetailsPage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { actor, can, settings } = useAppContext();

  const [tab, setTab] = useState<'overview' | 'beds' | 'nursing' | 'billing' | 'discharge'>('overview');
  const [transferOpen, setTransferOpen] = useState(false);
  const [targetBedId, setTargetBedId] = useState('');
  const [transferReason, setTransferReason] = useState('Ward category change (Demo)');

  const [obsOpen, setObsOpen] = useState(false);
  const [tempText, setTempText] = useState('98.6 °F');
  const [pulseText, setPulseText] = useState('76 bpm');
  const [bpText, setBpText] = useState('120/80 mmHg');
  const [obsNotes, setObsNotes] = useState('');

  const [dischargeOpen, setDischargeOpen] = useState(false);
  const [disSummary, setDisSummary] = useState('Fictional administrative discharge documentation completed.');
  const [followUp, setFollowUp] = useState('Outpatient follow-up review in 7 days (Demo).');

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const admission = await db.admissions.get(id);
    if (!admission) return null;
    const [patient, doctor, department, ward, bed, bedHistory, observations, availableBeds, wards, invoice, discharge] =
      await Promise.all([
        db.patients.get(admission.patientId),
        db.doctors.get(admission.doctorId),
        db.departments.get(admission.departmentId),
        db.wards.get(admission.wardId),
        db.beds.get(admission.bedId),
        db.bedAssignments.where('admissionId').equals(admission.id).toArray(),
        db.nursingObservations.where('admissionId').equals(admission.id).toArray(),
        db.beds.where('status').equals('Available').toArray(),
        db.wards.toArray(),
        admission.invoiceId ? db.invoices.get(admission.invoiceId) : Promise.resolve(undefined),
        db.dischargeRecords.where('admissionId').equals(admission.id).first(),
      ]);
    return {
      admission,
      patient,
      doctor,
      department,
      ward,
      bed,
      bedHistory,
      observations,
      availableBeds,
      wardMap: new Map(wards.map((w) => [w.id, w.name])),
      invoice,
      discharge,
    };
  }, [id]);

  if (bundle === undefined) return <LoadingSkeleton rows={5} />;
  if (!bundle) {
    return (
      <div className="p-6 text-center space-y-2">
        <p className="text-sm text-muted-foreground">Admission record not found.</p>
        <Button size="sm" onClick={() => navigate('/admissions')}>Back to IPD</Button>
      </div>
    );
  }

  const { admission, patient, doctor, department, ward, bed } = bundle;
  const los = calculateLengthOfStayDays(
    admission.admissionDateTime,
    admission.actualDischargeDateTime,
    settings.admissions.roomChargePolicy
  );
  const isClosed = admission.status === 'Discharged' || admission.status === 'Cancelled';

  return (
    <div className="space-y-4">
      <PageHeader
        title={`Inpatient Admission: ${admission.referenceNumber}`}
        description={`${patient?.fullName ?? admission.patientId} • ${ward?.name ?? ''} (${bed?.bedNumber ?? ''}) • ${doctor?.name ?? ''}`}
        actions={
          !isClosed && (
            <div className="flex flex-wrap gap-2">
              {can('beds', 'edit') && (
                <Button variant="outline" size="sm" onClick={() => setTransferOpen(true)}>
                  <ArrowRightLeft className="h-3.5 w-3.5" /> Transfer Bed
                </Button>
              )}
              {can('nursing', 'create') && (
                <Button variant="outline" size="sm" onClick={() => setObsOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> Nursing Observation
                </Button>
              )}
              {can('discharge', 'create') && (
                <Button size="sm" onClick={() => setDischargeOpen(true)}>
                  <LogOut className="h-3.5 w-3.5" /> Record Discharge
                </Button>
              )}
            </div>
          )
        }
      />

      <div className="flex flex-wrap gap-1 border-b border-border pb-1">
        {(
          [
            ['overview', 'Admission Overview'],
            ['beds', `Bed History (${bundle.bedHistory.length})`],
            ['nursing', `Nursing Records (${bundle.observations.length})`],
            ['billing', 'Charges & Invoice'],
            ['discharge', 'Discharge Documentation'],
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

      {tab === 'overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Inpatient Summary</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-muted-foreground">Status</span>
              <div><StatusBadge status={admission.status} /></div>
              <span className="text-muted-foreground">Patient</span>
              <Link to={`/patients/${admission.patientId}`} className="font-semibold text-primary hover:underline">
                {patient?.fullName} ({patient?.referenceNumber})
              </Link>
              <span className="text-muted-foreground">Department</span>
              <span>{department?.name}</span>
              <span className="text-muted-foreground">Consultant</span>
              <span>{doctor?.name}</span>
              <span className="text-muted-foreground">Current Ward / Bed</span>
              <span className="font-medium">{ward?.name} / {bed?.bedNumber}</span>
              <span className="text-muted-foreground">Length of Stay ({settings.admissions.roomChargePolicy})</span>
              <span className="font-semibold tabular-nums">{los} day(s)</span>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Billing & Policy Snapshot</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-y-2 text-xs">
              <span className="text-muted-foreground">Billing Category</span>
              <span>{admission.billingCategory}</span>
              <span className="text-muted-foreground">Room Daily Rate</span>
              <span className="tabular-nums">{formatINR(bed?.dailyChargePaise ?? 0)} / day</span>
              <span className="text-muted-foreground">Estimated Room Charge</span>
              <span className="tabular-nums font-semibold">{formatINR(los * (bed?.dailyChargePaise ?? 0))}</span>
              <span className="text-muted-foreground">Linked Invoice</span>
              {bundle.invoice ? (
                <Link to={`/billing/${bundle.invoice.id}`} className="font-mono text-primary hover:underline">
                  {bundle.invoice.referenceNumber} ({bundle.invoice.status})
                </Link>
              ) : (
                <span>Generated on discharge or manual billing</span>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'beds' && (
        <Card>
          <CardContent className="pt-4 overflow-x-auto">
            <table className="w-full text-xs">
              <thead><tr className="border-b border-border text-muted-foreground"><th className="py-2 text-left">Ward</th><th className="py-2 text-left">Assigned At</th><th className="py-2 text-left">Released At</th><th className="py-2 text-right">Daily Rate</th><th className="py-2 text-left">Status</th></tr></thead>
              <tbody className="divide-y divide-border/60 tabular-nums">
                {bundle.bedHistory.map((bh) => (
                  <tr key={bh.id}>
                    <td className="py-2">{bundle.wardMap.get(bh.wardId) ?? bh.wardId}</td>
                    <td className="py-2">{bh.assignedAt.slice(0, 16).replace('T', ' ')}</td>
                    <td className="py-2">{bh.releasedAt ? bh.releasedAt.slice(0, 16).replace('T', ' ') : 'Active'}</td>
                    <td className="py-2 text-right">{formatINR(bh.dailyChargePaise)}</td>
                    <td className="py-2"><StatusBadge status={bh.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      )}

      {tab === 'nursing' && (
        <Card>
          <CardContent className="pt-4 space-y-2.5">
            {bundle.observations.map((obs) => (
              <div key={obs.id} className="rounded-lg border border-border p-3 text-xs">
                <div className="flex justify-between font-medium">
                  <span>Recorded by {obs.recordedByStaff}</span>
                  <span className="tabular-nums text-muted-foreground">{obs.recordedAt.slice(0, 16).replace('T', ' ')}</span>
                </div>
                <p className="mt-1 text-muted-foreground">
                  Temp: {obs.temperatureText || '—'} | Pulse: {obs.pulseText || '—'} | BP: {obs.bloodPressureText || '—'}
                </p>
                {obs.notes && <p className="mt-1">{obs.notes}</p>}
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {tab === 'billing' && (
        <Card>
          <CardContent className="pt-4 text-xs">
            {bundle.invoice ? (
              <div className="space-y-2">
                <p>
                  Invoice <Link to={`/billing/${bundle.invoice.id}`} className="font-mono font-bold text-primary hover:underline">{bundle.invoice.referenceNumber}</Link> — Net: <strong>{formatINR(bundle.invoice.netAmountPaise)}</strong> — Balance: <strong>{formatINR(bundle.invoice.balancePaise)}</strong>
                </p>
                <Button size="sm" onClick={() => navigate(`/billing/${bundle.invoice!.id}`)}>Open Full Invoice</Button>
              </div>
            ) : (
              <p className="text-muted-foreground">Room charges will automatically finalize to an invoice upon discharge, or create an invoice in Billing.</p>
            )}
          </CardContent>
        </Card>
      )}

      {tab === 'discharge' && (
        <Card>
          <CardContent className="pt-4 text-xs space-y-2">
            {bundle.discharge ? (
              <>
                <p className="font-semibold">Discharge Ref: {bundle.discharge.referenceNumber}</p>
                <p>Discharged On: {bundle.discharge.dischargeDateTime.slice(0, 16).replace('T', ' ')} ({bundle.discharge.lengthOfStayDays} days)</p>
                <p><strong>Summary:</strong> {bundle.discharge.dischargeSummaryText}</p>
                <p><strong>Follow-up:</strong> {bundle.discharge.followUpDocumentation}</p>
              </>
            ) : (
              <p className="text-muted-foreground">Admission is active. Use "Record Discharge" above when ready.</p>
            )}
          </CardContent>
        </Card>
      )}

      {/* Bed Transfer Modal */}
      <Dialog open={transferOpen} onOpenChange={setTransferOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Atomic Bed Transfer</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label required>Destination Available Bed</Label>
              <Select value={targetBedId} onChange={(e) => setTargetBedId(e.target.value)}>
                <option value="">Select available bed...</option>
                {bundle.availableBeds.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.bedNumber} — {bundle.wardMap.get(b.wardId)} ({formatINR(b.dailyChargePaise)}/day)
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Transfer Reason</Label>
              <Input value={transferReason} onChange={(e) => setTransferReason(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setTransferOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  if (!targetBedId) return toast.error('Select a target bed.');
                  try {
                    await transferAdmissionBed(admission.id, targetBedId, transferReason, actor);
                    toast.success('Bed transferred. Previous bed moved to Cleaning status.');
                    setTransferOpen(false);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Transfer failed');
                  }
                }}
              >
                Confirm Transfer
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Nursing Observation Modal */}
      <Dialog open={obsOpen} onOpenChange={setObsOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>Record Nursing Observation (Demo Only)</DialogTitle></DialogHeader>
          <div className="space-y-2.5">
            <div><Label>Temperature (Manual Entry)</Label><Input value={tempText} onChange={(e) => setTempText(e.target.value)} /></div>
            <div><Label>Pulse (Manual Entry)</Label><Input value={pulseText} onChange={(e) => setPulseText(e.target.value)} /></div>
            <div><Label>Blood Pressure (Manual Entry)</Label><Input value={bpText} onChange={(e) => setBpText(e.target.value)} /></div>
            <div><Label>Fictional Notes</Label><Textarea value={obsNotes} onChange={(e) => setObsNotes(e.target.value)} /></div>
            <div className="flex justify-end gap-2 pt-1">
              <Button variant="outline" size="sm" onClick={() => setObsOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  const now = new Date().toISOString();
                  await db.nursingObservations.add({
                    id: crypto.randomUUID(),
                    admissionId: admission.id,
                    patientId: admission.patientId,
                    recordedAt: now,
                    recordedByStaff: actor.name,
                    temperatureText: tempText,
                    pulseText,
                    bloodPressureText: bpText,
                    notes: obsNotes,
                    branchId: admission.branchId,
                    status: 'Recorded',
                    createdAt: now,
                    updatedAt: now,
                    createdBy: actor.name,
                    updatedBy: actor.name,
                    archivedAt: null,
                    revision: 1,
                  });
                  toast.success('Observation recorded.');
                  setObsOpen(false);
                }}
              >
                Save Observation
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Discharge Modal */}
      <Dialog open={dischargeOpen} onOpenChange={setDischargeOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Record Inpatient Discharge</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <p className="text-xs text-muted-foreground">
              Finalizes configured room charges ({los} day(s)), closes admission, moves bed {bed?.bedNumber} to Cleaning, and creates a bed turnover housekeeping task. Unpaid balances do not block discharge documentation.
            </p>
            <div>
              <Label required>Manually Entered Discharge Summary (Demo)</Label>
              <Textarea value={disSummary} onChange={(e) => setDisSummary(e.target.value)} />
            </div>
            <div>
              <Label required>Follow-up Documentation</Label>
              <Textarea value={followUp} onChange={(e) => setFollowUp(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setDischargeOpen(false)}>Cancel</Button>
              <Button
                size="sm"
                onClick={async () => {
                  try {
                    const rec = await recordAdmissionDischarge(
                      {
                        admissionId: admission.id,
                        dischargeSummaryText: disSummary,
                        followUpDocumentation: followUp,
                      },
                      actor
                    );
                    toast.success(`Discharge ${rec.referenceNumber} recorded. Bed moved to Cleaning.`);
                    setDischargeOpen(false);
                  } catch (err) {
                    toast.error(err instanceof Error ? err.message : 'Discharge failed');
                  }
                }}
              >
                Confirm Discharge
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};
