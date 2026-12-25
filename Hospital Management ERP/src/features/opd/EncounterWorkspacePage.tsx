import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { FlaskConical, Pill, Printer, Receipt } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { useAppContext } from '@/hooks/useAppContext';
import { createInvoice } from '@/domain/services/billingService';
import { createLabRequest } from '@/domain/services/diagnosticsService';
import { logActivity } from '@/domain/services/auditService';
import type { EncounterStatus, Prescription } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { PrintDocumentDialog } from '@/components/printing/PrintDocumentDialog';
import { calculateAgeYears } from '@/utils/format';
import { formatINR } from '@/utils/money';

export const EncounterWorkspacePage: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { actor, can } = useAppContext();

  const [observationsText, setObservationsText] = useState('');
  const [consultationNotes, setConsultationNotes] = useState('');
  const [clinicalDocumentation, setClinicalDocumentation] = useState('');
  const [followUpNotes, setFollowUpNotes] = useState('');
  const [status, setStatus] = useState<EncounterStatus>('In Consultation');

  const [labModalOpen, setLabModalOpen] = useState(false);
  const [selectedLabIds, setSelectedLabIds] = useState<string[]>([]);
  const [rxModalOpen, setRxModalOpen] = useState(false);
  const [rxMedId, setRxMedId] = useState('');
  const [rxQty, setRxQty] = useState(10);
  const [rxDosage, setRxDosage] = useState('1 Unit (Placeholder)');
  const [printOpen, setPrintOpen] = useState(false);

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const encounter = await db.encounters.get(id);
    if (!encounter) return null;
    const [patient, doctor, department, prevVisits, labRequests, prescriptions, invoice, labTests, medicines] =
      await Promise.all([
        db.patients.get(encounter.patientId),
        db.doctors.get(encounter.doctorId),
        db.departments.get(encounter.departmentId),
        db.encounters.where('patientId').equals(encounter.patientId).toArray(),
        db.labRequests.where('encounterId').equals(encounter.id).toArray(),
        db.prescriptions.where('encounterId').equals(encounter.id).toArray(),
        encounter.invoiceId ? db.invoices.get(encounter.invoiceId) : Promise.resolve(undefined),
        db.labTests.filter((t) => t.status === 'Active').toArray(),
        db.inventoryItems.filter((m) => m.kind === 'Medicine' && m.status === 'Active').toArray(),
      ]);
    return {
      encounter,
      patient,
      doctor,
      department,
      prevVisits: prevVisits.filter((v) => v.id !== encounter.id),
      labRequests,
      prescriptions,
      invoice,
      labTests,
      medicines,
    };
  }, [id]);

  const encObj = bundle?.encounter;
  useEffect(() => {
    if (!encObj) return;
    setObservationsText(encObj.observationsText ?? '');
    setConsultationNotes(encObj.consultationNotes ?? '');
    setClinicalDocumentation(encObj.clinicalDocumentation ?? '');
    setFollowUpNotes(encObj.followUpNotes ?? '');
    setStatus(encObj.status);
  }, [encObj]);

  if (bundle === undefined) return <LoadingSkeleton rows={5} />;
  if (!bundle) {
    return (
      <div className="p-6 text-center space-y-2">
        <p className="text-sm text-muted-foreground">OPD Encounter not found.</p>
        <Button size="sm" onClick={() => navigate('/opd')}>Back to OPD</Button>
      </div>
    );
  }

  const { encounter, patient, doctor, department } = bundle;

  const handleSaveDocumentation = async (nextStatus?: EncounterStatus) => {
    const now = new Date().toISOString();
    const targetStatus = nextStatus ?? status;
    await db.encounters.update(encounter.id, {
      observationsText,
      consultationNotes,
      clinicalDocumentation,
      followUpNotes,
      status: targetStatus,
      updatedAt: now,
      updatedBy: actor.name,
      revision: encounter.revision + 1,
    });
    await logActivity({
      module: 'OPD',
      action: 'Encounter Updated',
      recordId: encounter.id,
      recordReference: encounter.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: encounter.branchId,
      summary: `Updated documentation for ${encounter.referenceNumber} (${targetStatus}).`,
      route: `/opd/${encounter.id}`,
    });
    toast.success('OPD documentation saved.');
  };

  const handleEnsureInvoice = async () => {
    if (bundle.invoice) {
      navigate(`/billing/${bundle.invoice.id}`);
      return;
    }
    const inv = await createInvoice(
      {
        patientId: encounter.patientId,
        branchId: encounter.branchId ?? 'br-erode',
        encounterId: encounter.id,
        departmentId: encounter.departmentId,
        category: 'Consultation',
        asDraft: true,
        lines: [
          {
            sourceRefKey: `opd-con:${encounter.id}`,
            category: 'Consultation',
            description: `OPD Consultation (${doctor?.name ?? 'Consultant'}) — ${encounter.referenceNumber}`,
            quantity: 1,
            unitPricePaise: encounter.consultationFeePaise,
            discountPaise: 0,
            taxRatePercent: 0,
          },
        ],
      },
      actor
    );
    await db.encounters.update(encounter.id, {
      invoiceId: inv.id,
      status: encounter.status === 'Completed' ? 'Completed' : 'Billing Pending',
    });
    toast.success(`Created draft invoice ${inv.referenceNumber}`);
    navigate(`/billing/${inv.id}`);
  };

  const handleCreateLab = async () => {
    if (selectedLabIds.length === 0) {
      toast.error('Select at least one test.');
      return;
    }
    let invoiceId = encounter.invoiceId;
    if (!invoiceId) {
      const inv = await createInvoice(
        {
          patientId: encounter.patientId,
          branchId: encounter.branchId ?? 'br-erode',
          encounterId: encounter.id,
          departmentId: encounter.departmentId,
          category: 'Consultation',
          asDraft: true,
          lines: [
            {
              sourceRefKey: `opd-con:${encounter.id}`,
              category: 'Consultation',
              description: `OPD Consultation — ${encounter.referenceNumber}`,
              quantity: 1,
              unitPricePaise: encounter.consultationFeePaise,
              discountPaise: 0,
              taxRatePercent: 0,
            },
          ],
        },
        actor
      );
      invoiceId = inv.id;
      await db.encounters.update(encounter.id, { invoiceId });
    }
    const lr = await createLabRequest(
      {
        patientId: encounter.patientId,
        doctorId: encounter.doctorId,
        branchId: encounter.branchId ?? 'br-erode',
        encounterId: encounter.id,
        labTestIds: selectedLabIds,
        priorityLabel: 'Routine',
        addToInvoiceId: invoiceId,
      },
      actor
    );
    await db.encounters.update(encounter.id, { status: 'Investigation Requested' });
    toast.success(`Created lab request ${lr.referenceNumber} and added charges to draft invoice.`);
    setSelectedLabIds([]);
    setLabModalOpen(false);
  };

  const handleCreateRx = async () => {
    const med = bundle.medicines.find((m) => m.id === rxMedId);
    if (!med) {
      toast.error('Select a fictional medicine.');
      return;
    }
    const now = new Date().toISOString();
    const rxRef = await generateNextReference('prescription');
    const rx: Prescription = {
      id: crypto.randomUUID(),
      referenceNumber: rxRef,
      patientId: encounter.patientId,
      encounterId: encounter.id,
      doctorId: encounter.doctorId,
      branchId: encounter.branchId,
      prescriptionDate: now.slice(0, 10),
      items: [
        {
          id: crypto.randomUUID(),
          medicineId: med.id,
          medicineName: med.name,
          strengthText: 'Manual Demo Entry',
          dosageText: rxDosage,
          frequencyText: 'As documented',
          durationText: '5 Days',
          quantity: rxQty,
          dispensedQuantity: 0,
        },
      ],
      notes: 'DEMONSTRATION — NOT A VALID MEDICAL PRESCRIPTION',
      status: 'Pending Dispensing',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.prescriptions.add(rx);
    toast.success(`Recorded demo prescription ${rxRef}`);
    setRxModalOpen(false);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={`OPD Encounter: ${encounter.referenceNumber} (${encounter.queueToken})`}
        description={`${patient?.fullName ?? encounter.patientId} • ${department?.name ?? ''} • ${doctor?.name ?? ''}`}
        actions={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" onClick={() => setPrintOpen(true)}>
              <Printer className="h-3.5 w-3.5" /> Summary
            </Button>
            {can('laboratory', 'create') && (
              <Button variant="outline" size="sm" onClick={() => setLabModalOpen(true)}>
                <FlaskConical className="h-3.5 w-3.5" /> Lab Request
              </Button>
            )}
            {can('prescriptions', 'create') && (
              <Button variant="outline" size="sm" onClick={() => setRxModalOpen(true)}>
                <Pill className="h-3.5 w-3.5" /> Demo Prescription
              </Button>
            )}
            {can('billing', 'create') && (
              <Button size="sm" onClick={handleEnsureInvoice}>
                <Receipt className="h-3.5 w-3.5" /> {bundle.invoice ? 'Open Invoice' : 'Create Draft Invoice'}
              </Button>
            )}
          </div>
        }
      />

      <div className="rounded-lg border border-info/30 bg-info/5 px-3 py-2 text-xs text-foreground">
        Administrative documentation workspace only. This system does not generate medical diagnoses, clinical interpretations, or treatment recommendations.
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Manual Encounter Documentation</CardTitle>
            <StatusBadge status={encounter.status} />
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Encounter Status</Label>
                <Select value={status} onChange={(e) => setStatus(e.target.value as EncounterStatus)}>
                  {['Registered', 'Waiting', 'In Consultation', 'Consultation Recorded', 'Investigation Requested', 'Billing Pending', 'Completed'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Consultation Fee (Configured)</Label>
                <Input disabled value={formatINR(encounter.consultationFeePaise)} />
              </div>
            </div>
            <div>
              <Label>Manually Recorded Observations (Documentation Only)</Label>
              <Textarea value={observationsText} onChange={(e) => setObservationsText(e.target.value)} placeholder="e.g., BP 120/80 mmHg, Pulse 74 bpm..." />
            </div>
            <div>
              <Label>Manually Entered Consultation Notes</Label>
              <Textarea value={consultationNotes} onChange={(e) => setConsultationNotes(e.target.value)} />
            </div>
            <div>
              <Label>Clinical Documentation (Fictional Manual Entry)</Label>
              <Textarea value={clinicalDocumentation} onChange={(e) => setClinicalDocumentation(e.target.value)} />
            </div>
            <div>
              <Label>Follow-up Notes</Label>
              <Input value={followUpNotes} onChange={(e) => setFollowUpNotes(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="outline" size="sm" onClick={() => handleSaveDocumentation()}>
                Save Documentation
              </Button>
              <Button size="sm" onClick={() => handleSaveDocumentation('Completed')}>
                Mark Encounter Completed
              </Button>
            </div>
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader><CardTitle>Patient Summary</CardTitle></CardHeader>
            <CardContent className="text-xs space-y-1.5">
              {patient && (
                <>
                  <p className="font-semibold text-sm">
                    <Link to={`/patients/${patient.id}`} className="text-primary hover:underline">
                      {patient.fullName}
                    </Link>
                  </p>
                  <p className="text-muted-foreground">{patient.referenceNumber} • {calculateAgeYears(patient.dateOfBirth)} yrs / {patient.gender}</p>
                  <p className="text-muted-foreground">Blood Group: {patient.bloodGroup} • {patient.city}</p>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Linked Requests & Rx</CardTitle></CardHeader>
            <CardContent className="space-y-2 text-xs">
              <p className="font-semibold text-muted-foreground">Lab Requests ({bundle.labRequests.length})</p>
              {bundle.labRequests.map((l) => (
                <div key={l.id} className="flex justify-between">
                  <span className="font-mono">{l.referenceNumber}</span>
                  <StatusBadge status={l.status} />
                </div>
              ))}
              <p className="pt-2 font-semibold text-muted-foreground">Prescriptions ({bundle.prescriptions.length})</p>
              {bundle.prescriptions.map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span className="font-mono">{r.referenceNumber}</span>
                  <StatusBadge status={r.status} />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Previous Fictional Visits ({bundle.prevVisits.length})</CardTitle></CardHeader>
            <CardContent className="space-y-1.5 text-xs max-h-40 overflow-y-auto">
              {bundle.prevVisits.slice(0, 6).map((v) => (
                <div key={v.id} className="flex justify-between border-b border-border/50 pb-1">
                  <span>{v.visitDate} — {v.referenceNumber}</span>
                  <StatusBadge status={v.status} />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Lab Request Modal */}
      <Dialog open={labModalOpen} onOpenChange={setLabModalOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>Create Laboratory Investigation Request</DialogTitle></DialogHeader>
          <div className="max-h-64 overflow-y-auto space-y-1.5 border border-border rounded-lg p-2.5">
            {bundle.labTests.map((t) => (
              <label key={t.id} className="flex items-center justify-between text-xs p-1.5 rounded hover:bg-surface cursor-pointer">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={selectedLabIds.includes(t.id)}
                    onChange={(e) =>
                      setSelectedLabIds((prev) =>
                        e.target.checked ? [...prev, t.id] : prev.filter((x) => x !== t.id)
                      )
                    }
                  />
                  <span>{t.name} ({t.category})</span>
                </span>
                <span className="tabular-nums font-medium">{formatINR(t.pricePaise)}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2 mt-3">
            <Button variant="outline" size="sm" onClick={() => setLabModalOpen(false)}>Cancel</Button>
            <Button size="sm" onClick={handleCreateLab}>Create & Add to Invoice</Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Prescription Modal */}
      <Dialog open={rxModalOpen} onOpenChange={setRxModalOpen}>
        <DialogContent size="sm">
          <DialogHeader><DialogTitle>New Demo Prescription Record</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <div>
              <Label required>Fictional Medicine</Label>
              <Select value={rxMedId} onChange={(e) => setRxMedId(e.target.value)}>
                <option value="">Select medicine...</option>
                {bundle.medicines.map((m) => (
                  <option key={m.id} value={m.id}>{m.name} (Avail: {m.availableQuantity})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Manual Dosage Placeholder Text</Label>
              <Input value={rxDosage} onChange={(e) => setRxDosage(e.target.value)} />
            </div>
            <div>
              <Label required>Quantity (for Pharmacy Inventory Demo)</Label>
              <Input type="number" min={1} value={rxQty} onChange={(e) => setRxQty(Number(e.target.value))} />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" size="sm" onClick={() => setRxModalOpen(false)}>Cancel</Button>
              <Button size="sm" onClick={handleCreateRx}>Save Demo Prescription</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      <PrintDocumentDialog
        open={printOpen}
        onOpenChange={setPrintOpen}
        title="OPD Administrative Summary"
        referenceNumber={encounter.referenceNumber}
      >
        <div className="space-y-3 text-xs">
          <p><strong>Patient:</strong> {patient?.fullName} ({patient?.referenceNumber})</p>
          <p><strong>Consultant:</strong> {doctor?.name} ({department?.name})</p>
          <p><strong>Visit Date:</strong> {encounter.visitDate} • Queue Token: {encounter.queueToken}</p>
          <div className="border-t pt-2">
            <p className="font-semibold">Observations (Manual Entry):</p>
            <p>{observationsText || '—'}</p>
          </div>
          <div>
            <p className="font-semibold">Consultation Notes:</p>
            <p>{consultationNotes || '—'}</p>
          </div>
        </div>
      </PrintDocumentDialog>
    </div>
  );
};
