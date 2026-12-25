import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import { admitPatient } from '@/domain/services/admissionService';
import type { Admission } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { LoadingSkeleton, PageHeader } from '@/components/shared/StateViews';
import { formatINR } from '@/utils/money';

export const NewAdmissionPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { effectiveBranchId, branches, actor } = useAppContext();

  const [patientId, setPatientId] = useState(searchParams.get('patientId') ?? '');
  const [branchId, setBranchId] = useState(effectiveBranchId);
  const [admissionType, setAdmissionType] = useState<Admission['admissionType']>(
    searchParams.get('erId') ? 'Emergency' : 'Planned'
  );
  const [departmentId, setDepartmentId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [wardId, setWardId] = useState('');
  const [bedId, setBedId] = useState(searchParams.get('bedId') ?? '');
  const [billingCategory, setBillingCategory] = useState<Admission['billingCategory']>('Self-Pay');
  const [insuranceReference, setInsuranceReference] = useState('');
  const [attendantContact, setAttendantContact] = useState('');
  const [notes, setNotes] = useState('');

  const data = useLiveQuery(async () => {
    const [patients, departments, doctors, wards, beds] = await Promise.all([
      db.patients.filter((p) => p.status === 'Active').toArray(),
      db.departments.toArray(),
      db.doctors.filter((d) => d.status === 'Active').toArray(),
      db.wards.toArray(),
      db.beds.toArray(),
    ]);
    return { patients, departments, doctors, wards, beds };
  }, []);

  if (!data) return <LoadingSkeleton rows={4} />;

  const availableBeds = data.beds.filter(
    (b) =>
      (b.status === 'Available' || b.status === 'Reserved') &&
      (!wardId || b.wardId === wardId)
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientId || !departmentId || !doctorId || !bedId) {
      toast.error('Please select patient, department, admitting consultant, and an available bed.');
      return;
    }
    const bed = data.beds.find((b) => b.id === bedId);
    try {
      const adm = await admitPatient(
        {
          patientId,
          branchId,
          admissionType,
          departmentId,
          doctorId,
          wardId: bed?.wardId ?? wardId,
          bedId,
          attendantContact,
          billingCategory,
          insuranceReference,
          notes,
        },
        actor
      );
      if (searchParams.get('erId')) {
        await db.emergencyVisits.update(searchParams.get('erId')!, {
          linkedAdmissionId: adm.id,
          status: 'Admitted',
        });
      }
      toast.success(`Admitted patient (${adm.referenceNumber})`);
      navigate(`/admissions/${adm.id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to complete admission');
    }
  };

  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="New Inpatient Admission"
        description="Assign an available bed and initialize inpatient administrative tracking."
      />
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader><CardTitle>Admission Details</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label required>Patient</Label>
              <Select value={patientId} onChange={(e) => setPatientId(e.target.value)} required>
                <option value="">Select patient...</option>
                {data.patients.map((p) => (
                  <option key={p.id} value={p.id}>{p.fullName} ({p.referenceNumber})</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Branch</Label>
              <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Admission Type</Label>
              <Select value={admissionType} onChange={(e) => setAdmissionType(e.target.value as Admission['admissionType'])}>
                {['Planned', 'Emergency', 'OPD Referral', 'Internal Transfer'].map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Department</Label>
              <Select value={departmentId} onChange={(e) => { setDepartmentId(e.target.value); setDoctorId(''); }} required>
                <option value="">Select department...</option>
                {data.departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label required>Admitting Consultant</Label>
              <Select value={doctorId} onChange={(e) => setDoctorId(e.target.value)} required>
                <option value="">Select consultant...</option>
                {data.doctors
                  .filter((d) => !departmentId || d.departmentId === departmentId)
                  .map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </div>
            <div>
              <Label>Ward Filter</Label>
              <Select value={wardId} onChange={(e) => { setWardId(e.target.value); setBedId(''); }}>
                <option value="">All Wards</option>
                {data.wards.map((w) => (
                  <option key={w.id} value={w.id}>{w.name} ({formatINR(w.defaultDailyChargePaise)}/day)</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label required>Available Bed</Label>
              <Select value={bedId} onChange={(e) => setBedId(e.target.value)} required>
                <option value="">Select available bed...</option>
                {availableBeds.map((b) => {
                  const w = data.wards.find((x) => x.id === b.wardId);
                  return (
                    <option key={b.id} value={b.id}>
                      {b.bedNumber} — {w?.name} ({b.status}) — {formatINR(b.dailyChargePaise)}/day
                    </option>
                  );
                })}
              </Select>
            </div>
            <div>
              <Label>Billing Category</Label>
              <Select value={billingCategory} onChange={(e) => setBillingCategory(e.target.value as Admission['billingCategory'])}>
                {['Self-Pay', 'Insurance — Demo', 'Corporate — Demo'].map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
            <div>
              <Label>Insurance Demo Reference (Optional)</Label>
              <Input value={insuranceReference} onChange={(e) => setInsuranceReference(e.target.value)} placeholder="POL-DEMO-..." />
            </div>
            <div>
              <Label>Attendant Demo Contact</Label>
              <Input value={attendantContact} onChange={(e) => setAttendantContact(e.target.value)} placeholder="+91 98XXX XX000" />
            </div>
            <div className="sm:col-span-2">
              <Label>Administrative Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} />
            </div>
            <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => navigate('/admissions')}>Cancel</Button>
              <Button type="submit">Confirm Admission & Assign Bed</Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};
