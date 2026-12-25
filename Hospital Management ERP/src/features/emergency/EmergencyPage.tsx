import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { BedDouble, Link2, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import { logActivity } from '@/domain/services/auditService';
import { registerPatient } from '@/domain/services/patientService';
import { useAppContext } from '@/hooks/useAppContext';
import type { EmergencyVisit } from '@/types/models';
import { DataTable } from '@/components/data-table/DataTable';
import { Button } from '@/components/ui/Button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/Dialog';
import { Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';

export const EmergencyPage: React.FC = () => {
  const { selectedBranchId, effectiveBranchId, actor, can } = useAppContext();
  const navigate = useNavigate();

  const [newOpen, setNewOpen] = useState(false);
  const [useTemp, setUseTemp] = useState(false);
  const [patientId, setPatientId] = useState('');
  const [tempName, setTempName] = useState('');
  const [arrivalMethod, setArrivalMethod] = useState<EmergencyVisit['arrivalMethod']>('Walk-in');
  const [doctorId, setDoctorId] = useState('');
  const [priority, setPriority] = useState<EmergencyVisit['manualPriorityLabel']>('Priority Admin');
  const [bay, setBay] = useState('ER-Bay-1');
  const [notes, setNotes] = useState('');

  const data = useLiveQuery(async () => {
    const [visits, patients, doctors] = await Promise.all([
      db.emergencyVisits.toArray(),
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
    ]);
    return { visits, patients, doctors };
  }, []);

  if (!data) return <LoadingSkeleton rows={5} />;

  const patientMap = new Map(data.patients.map((p) => [p.id, p]));
  const doctorMap = new Map(data.doctors.map((d) => [d.id, d]));

  const rows = data.visits
    .filter((v) => selectedBranchId === 'all' || v.branchId === selectedBranchId)
    .sort((a, b) => b.arrivalDateTime.localeCompare(a.arrivalDateTime));

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!useTemp && !patientId) {
      toast.error('Select a patient or use temporary identity.');
      return;
    }
    if (useTemp && !tempName.trim()) {
      toast.error('Enter temporary fictional identity label.');
      return;
    }
    const now = new Date().toISOString();
    const ref = await generateNextReference('emergency');
    const er: EmergencyVisit = {
      id: crypto.randomUUID(),
      referenceNumber: ref,
      patientId: useTemp ? undefined : patientId,
      tempPatientName: useTemp ? tempName.trim() : undefined,
      arrivalDateTime: now,
      arrivalMethod,
      departmentId: 'dept-11',
      doctorId: doctorId || undefined,
      branchId: effectiveBranchId,
      manualPriorityLabel: priority,
      bayOrBedLabel: bay,
      notes,
      status: 'Registered',
      createdAt: now,
      updatedAt: now,
      createdBy: actor.name,
      updatedBy: actor.name,
      archivedAt: null,
      revision: 1,
    };
    await db.emergencyVisits.add(er);
    await logActivity({
      module: 'Emergency',
      action: 'ER Registration',
      recordId: er.id,
      recordReference: er.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: effectiveBranchId,
      summary: `Registered emergency case ${er.referenceNumber} (${er.manualPriorityLabel}).`,
      route: '/emergency',
    });
    toast.success(`Registered ${er.referenceNumber}`);
    setNewOpen(false);
  };

  const handleConvertTempToPatient = async (er: EmergencyVisit) => {
    const parts = (er.tempPatientName || 'Temp Patient').split(' ');
    const pat = await registerPatient(
      {
        firstName: parts[0] || 'Temp',
        lastName: parts.slice(1).join(' ') || 'Demo',
        dateOfBirth: '1990-01-01',
        gender: 'Other',
        bloodGroup: 'Unknown',
        mobile: '+91 98XXX XX999',
        street: 'Temporary ER Registration',
        city: 'Erode',
        district: 'Erode',
        state: 'Tamil Nadu',
        pinCode: '638001',
        emergencyContactName: 'Emergency Contact',
        emergencyContactRelation: 'Relative',
        emergencyContactMobile: '+91 97XXX XX999',
        branchId: er.branchId ?? effectiveBranchId,
      },
      actor
    );
    await db.emergencyVisits.update(er.id, { patientId: pat.id });
    toast.success(`Linked temporary case to new patient ${pat.referenceNumber}`);
  };

  const columns: ColumnDef<EmergencyVisit, unknown>[] = [
    {
      accessorKey: 'referenceNumber',
      header: 'Emergency ID',
      cell: ({ row }) => <span className="font-mono text-xs font-semibold">{row.original.referenceNumber}</span>,
    },
    {
      id: 'patient',
      header: 'Patient',
      cell: ({ row }) => {
        const er = row.original;
        if (er.patientId) {
          return (
            <button
              type="button"
              onClick={() => navigate(`/patients/${er.patientId}`)}
              className="font-medium text-primary hover:underline"
            >
              {patientMap.get(er.patientId)?.fullName ?? er.patientId}
            </button>
          );
        }
        return <span className="italic text-muted-foreground">{er.tempPatientName} (Temp)</span>;
      },
    },
    {
      accessorKey: 'arrivalDateTime',
      header: 'Arrival',
      cell: ({ row }) => <span className="tabular-nums text-xs">{row.original.arrivalDateTime.replace('T', ' ').slice(0, 16)}</span>,
    },
    {
      id: 'doctor',
      header: 'Assigned Doctor',
      cell: ({ row }) => (row.original.doctorId ? doctorMap.get(row.original.doctorId)?.name ?? '—' : 'Unassigned'),
    },
    { accessorKey: 'bayOrBedLabel', header: 'Assigned Bay' },
    {
      accessorKey: 'manualPriorityLabel',
      header: 'Manual Priority',
      cell: ({ row }) => <StatusBadge status={row.original.manualPriorityLabel} />,
    },
    {
      accessorKey: 'status',
      header: 'Admin Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Actions',
      enableSorting: false,
      cell: ({ row }) => {
        const er = row.original;
        return (
          <div className="flex flex-wrap gap-1">
            {!er.patientId && (
              <Button size="sm" variant="outline" onClick={() => handleConvertTempToPatient(er)}>
                <Link2 className="h-3.5 w-3.5" /> Link Patient
              </Button>
            )}
            {er.patientId && er.status !== 'Admitted' && can('admissions', 'create') && (
              <Button
                size="sm"
                variant="secondary"
                onClick={() => navigate(`/admissions/new?patientId=${er.patientId}&erId=${er.id}`)}
              >
                <BedDouble className="h-3.5 w-3.5" /> Admit IPD
              </Button>
            )}
            {er.status !== 'Administratively Completed' && (
              <Button
                size="sm"
                variant="ghost"
                onClick={async () => {
                  await db.emergencyVisits.update(er.id, { status: 'Administratively Completed' });
                  toast.success(`Completed ${er.referenceNumber}`);
                }}
              >
                Complete
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Emergency Department Administration"
        description="Administrative registration and bay tracking for fictional emergency visits. Priority labels are manually entered."
        actions={
          can('emergency', 'create') && (
            <Button size="sm" onClick={() => setNewOpen(true)}>
              <Plus className="h-4 w-4" /> New Emergency Registration
            </Button>
          )
        }
      />

      <DataTable data={rows} columns={columns} searchPlaceholder="Search ER #, patient, bay..." />

      <Dialog open={newOpen} onOpenChange={setNewOpen}>
        <DialogContent size="md">
          <DialogHeader><DialogTitle>New Emergency Administrative Registration</DialogTitle></DialogHeader>
          <form onSubmit={handleRegister} className="space-y-3">
            <label className="flex items-center gap-2 text-xs font-medium cursor-pointer">
              <input type="checkbox" checked={useTemp} onChange={(e) => setUseTemp(e.target.checked)} />
              Register with temporary fictional patient identity
            </label>
            {useTemp ? (
              <div>
                <Label required>Temporary Fictional Name / Identifier</Label>
                <Input value={tempName} onChange={(e) => setTempName(e.target.value)} placeholder="e.g., Temp Visitor Alpha" />
              </div>
            ) : (
              <div>
                <Label required>Existing Fictional Patient</Label>
                <Select value={patientId} onChange={(e) => setPatientId(e.target.value)}>
                  <option value="">Select patient...</option>
                  {data.patients.map((p) => (
                    <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>
                  ))}
                </Select>
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <Label>Arrival Method</Label>
                <Select value={arrivalMethod} onChange={(e) => setArrivalMethod(e.target.value as EmergencyVisit['arrivalMethod'])}>
                  {['Walk-in', 'Ambulance', 'Referred', 'Other'].map((m) => <option key={m} value={m}>{m}</option>)}
                </Select>
              </div>
              <div>
                <Label>Manually Assigned Priority</Label>
                <Select value={priority} onChange={(e) => setPriority(e.target.value as EmergencyVisit['manualPriorityLabel'])}>
                  {['Routine Admin', 'Priority Admin', 'Immediate Admin'].map((p) => <option key={p} value={p}>{p}</option>)}
                </Select>
              </div>
              <div>
                <Label>Assigned Doctor</Label>
                <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)}>
                  <option value="">Unassigned</option>
                  {data.doctors.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </div>
              <div>
                <Label required>Assigned Bay / Bed Label</Label>
                <Input value={bay} onChange={(e) => setBay(e.target.value)} required />
              </div>
            </div>
            <div>
              <Label>Administrative Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setNewOpen(false)}>Cancel</Button>
              <Button type="submit">Register Case</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
