import React, { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useLiveQuery } from 'dexie-react-hooks';
import { AlertTriangle, ArrowLeft, Save } from 'lucide-react';
import { db } from '@/database/db';
import { calculateAge, nowISO, todayISO } from '@/utils/date';
import { generateId } from '@/utils/id';
import { logActivity, nextReference } from '@/domain/services';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, NativeSelect, PageHeader, Textarea } from '@/components/ui/primitives';
import { toast } from 'sonner';

const patientSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  dateOfBirth: z
    .string()
    .min(1, 'Date of birth is required')
    .refine((val) => val <= todayISO(), 'Date of birth cannot be in the future'),
  gender: z.enum(['Female', 'Male', 'Other']),
  preferredLanguage: z.string().min(1),
  phone: z.string().trim().min(6, 'Enter a valid demo contact placeholder').max(30),
  email: z.string().trim().email('Enter a valid demo email (e.g. demo@example.com)'),
  locality: z.string().trim().min(1, 'Locality is required'),
  city: z.string().trim().min(1, 'City is required'),
  district: z.string().trim().min(1, 'District is required'),
  state: z.string().trim().min(1, 'State is required'),
  pinCode: z.string().trim().regex(/^\d{6}$/, 'Enter a 6-digit PIN code'),
  branchId: z.string().min(1, 'Select a branch'),
  preferredDentistId: z.string().optional(),
  guardianName: z.string().optional(),
  guardianRelationship: z.string().optional(),
  emergencyContact: z.string().optional(),
  referredBy: z.string().optional(),
  adminNotes: z.string().optional(),
  dentalHistoryNotes: z.string().optional(),
  previousProceduresNotes: z.string().optional(),
  medicalHistoryNotes: z.string().optional(),
  allergyNotes: z.string().optional(),
  reportedConcerns: z.string().optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

export const PatientRegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const dentists = useLiveQuery(() => db.dentists.where('status').equals('Active').toArray(), []) ?? [];
  const existingPatients = useLiveQuery(() => db.patients.toArray(), []) ?? [];

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      gender: 'Female',
      preferredLanguage: 'English',
      state: 'Tamil Nadu',
      city: 'Erode',
      district: 'Erode',
      pinCode: '638001',
      branchId: 'br-erode',
      phone: '+91 98XXX XXX00',
      email: 'patient.demo@example.com',
      medicalHistoryNotes: 'Demonstration placeholder — do not enter real medical data.',
    },
  });

  const fName = watch('firstName');
  const lName = watch('lastName');
  const dob = watch('dateOfBirth');
  const age = useMemo(() => (dob ? calculateAge(dob) : null), [dob]);

  const duplicateWarning = useMemo(() => {
    if (!fName || !lName || !dob) return null;
    const full = `${fName.trim()} ${lName.trim()}`.toLowerCase();
    return existingPatients.find((p) => p.fullName.toLowerCase() === full && p.dateOfBirth === dob) || null;
  }, [fName, lName, dob, existingPatients]);

  const onSubmit = async (values: PatientFormValues) => {
    const ref = await nextReference('patient', 'DEN-PAT', false);
    const ts = nowISO();
    const id = generateId();
    await db.patients.add({
      id,
      referenceNumber: ref,
      branchId: values.branchId,
      firstName: values.firstName,
      lastName: values.lastName,
      fullName: `${values.firstName} ${values.lastName}`,
      dateOfBirth: values.dateOfBirth,
      gender: values.gender,
      preferredLanguage: values.preferredLanguage,
      phone: values.phone,
      email: values.email,
      locality: values.locality,
      city: values.city,
      district: values.district,
      state: values.state,
      pinCode: values.pinCode,
      guardianName: values.guardianName,
      guardianRelationship: values.guardianRelationship,
      emergencyContact: values.emergencyContact,
      referredBy: values.referredBy,
      preferredDentistId: values.preferredDentistId || undefined,
      adminNotes: values.adminNotes,
      dentalHistoryNotes: values.dentalHistoryNotes,
      previousProceduresNotes: values.previousProceduresNotes,
      medicalHistoryNotes: values.medicalHistoryNotes,
      allergyNotes: values.allergyNotes,
      reportedConcerns: values.reportedConcerns,
      registrationDate: todayISO(),
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    await logActivity('Patients', 'Register', `Registered fictional patient ${values.firstName} ${values.lastName}`, ref);
    toast.success(`Patient ${values.firstName} ${values.lastName} registered (${ref}).`);
    navigate(`/patients/${id}`);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
      <PageHeader
        title="Register New Fictional Patient"
        description="Use strictly fictional information and placeholder contacts. Do not enter real patient records."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/patients')}>
              <ArrowLeft className="h-4 w-4" /> Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              <Save className="h-4 w-4" /> Save Patient
            </Button>
          </>
        }
      />

      {duplicateWarning && (
        <div className="flex items-center gap-2 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2.5 text-xs font-medium text-warning">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          Possible duplicate detected: {duplicateWarning.fullName} ({duplicateWarning.referenceNumber}) shares the same name and date of birth.
        </div>
      )}

      <Card>
        <CardHeader><CardTitle>Personal Information</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>First Name *</Label>
            <Input {...register('firstName')} placeholder="e.g. Karthika" />
            {errors.firstName && <p className="mt-1 text-xs text-danger">{errors.firstName.message}</p>}
          </div>
          <div>
            <Label>Last Name *</Label>
            <Input {...register('lastName')} placeholder="e.g. Subramanian" />
            {errors.lastName && <p className="mt-1 text-xs text-danger">{errors.lastName.message}</p>}
          </div>
          <div>
            <Label>Date of Birth * {age !== null && <span className="text-primary font-normal">({age} yrs)</span>}</Label>
            <Input type="date" {...register('dateOfBirth')} max={todayISO()} />
            {errors.dateOfBirth && <p className="mt-1 text-xs text-danger">{errors.dateOfBirth.message}</p>}
          </div>
          <div>
            <Label>Gender *</Label>
            <NativeSelect {...register('gender')}>
              <option value="Female">Female</option>
              <option value="Male">Male</option>
              <option value="Other">Other</option>
            </NativeSelect>
          </div>
          <div>
            <Label>Preferred Language</Label>
            <NativeSelect {...register('preferredLanguage')}>
              <option value="English">English</option>
              <option value="Tamil">Tamil</option>
            </NativeSelect>
          </div>
          <div>
            <Label>Fictional Mobile Number *</Label>
            <Input {...register('phone')} placeholder="+91 98XXX XXX00" />
            {errors.phone && <p className="mt-1 text-xs text-danger">{errors.phone.message}</p>}
          </div>
          <div>
            <Label>Demo Email *</Label>
            <Input type="email" {...register('email')} placeholder="name.demo@example.com" />
            {errors.email && <p className="mt-1 text-xs text-danger">{errors.email.message}</p>}
          </div>
          <div>
            <Label>Registration Branch *</Label>
            <NativeSelect {...register('branchId')}>
              {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
            </NativeSelect>
          </div>
          <div>
            <Label>Preferred Dentist</Label>
            <NativeSelect {...register('preferredDentistId')}>
              <option value="">Select Dentist</option>
              {dentists.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.specialization})</option>)}
            </NativeSelect>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Address &amp; Administrative Details</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <Label>Locality *</Label>
            <Input {...register('locality')} placeholder="e.g. Perundurai Road" />
            {errors.locality && <p className="mt-1 text-xs text-danger">{errors.locality.message}</p>}
          </div>
          <div><Label>City *</Label><Input {...register('city')} /></div>
          <div><Label>District *</Label><Input {...register('district')} /></div>
          <div><Label>State *</Label><Input {...register('state')} /></div>
          <div>
            <Label>PIN Code *</Label>
            <Input {...register('pinCode')} maxLength={6} />
            {errors.pinCode && <p className="mt-1 text-xs text-danger">{errors.pinCode.message}</p>}
          </div>
          <div><Label>Referred By</Label><Input {...register('referredBy')} placeholder="Walk-in / Existing Patient" /></div>
          <div><Label>Guardian Name (if minor)</Label><Input {...register('guardianName')} /></div>
          <div><Label>Guardian Relationship</Label><Input {...register('guardianRelationship')} /></div>
          <div><Label>Emergency Contact Placeholder</Label><Input {...register('emergencyContact')} placeholder="+91 97XXX XXX00" /></div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader><CardTitle>Manually Documented Dental History (Non-Clinical Demo)</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div><Label>Patient-Reported Concerns</Label><Textarea {...register('reportedConcerns')} /></div>
          <div><Label>Previous Dental Visit Notes</Label><Textarea {...register('dentalHistoryNotes')} /></div>
          <div><Label>Medical History Notes (Fictional)</Label><Textarea {...register('medicalHistoryNotes')} /></div>
          <div><Label>Allergy Notes (Fictional)</Label><Textarea {...register('allergyNotes')} /></div>
        </CardContent>
      </Card>
    </form>
  );
};
