import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { AlertTriangle } from 'lucide-react';
import { db } from '@/database/db';
import { useAppContext } from '@/hooks/useAppContext';
import {
  findPotentialDuplicatePatients,
  registerPatient,
} from '@/domain/services/patientService';
import { logActivity } from '@/domain/services/auditService';
import type { Patient } from '@/types/models';
import { Button } from '@/components/ui/Button';
import { Card, CardContent, CardHeader, CardTitle, Input, Label, Select, Textarea } from '@/components/ui/FormControls';
import { PageHeader } from '@/components/shared/StateViews';
import { calculateAgeYears, todayIsoDate } from '@/utils/format';

const patientSchema = z.object({
  firstName: z.string().trim().min(2, 'First name is required (min 2 chars)').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  dateOfBirth: z
    .string()
    .min(1, 'Date of birth is required')
    .refine((d) => d <= todayIsoDate(), 'Date of birth cannot be in the future'),
  gender: z.enum(['Male', 'Female', 'Other']),
  bloodGroup: z.enum(['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown']),
  mobile: z.string().trim().min(6, 'Enter masked demo contact').max(24),
  alternateContact: z.string().max(24).optional(),
  street: z.string().trim().min(2, 'Street / Locality is required').max(120),
  city: z.string().trim().min(2, 'City is required').max(60),
  district: z.string().trim().min(2, 'District is required').max(60),
  state: z.string().trim().min(2, 'State is required').max(60),
  pinCode: z.string().trim().regex(/^\d{6}$/, 'Enter 6-digit PIN code'),
  emergencyContactName: z.string().trim().min(2, 'Emergency contact name required').max(80),
  emergencyContactRelation: z.string().trim().min(2, 'Relationship required').max(40),
  emergencyContactMobile: z.string().trim().min(6, 'Demo emergency contact required').max(24),
  occupation: z.string().max(60).optional(),
  preferredLanguage: z.string().max(40).optional(),
  branchId: z.string().min(1, 'Branch is required'),
  registrationDate: z.string().min(1),
  notes: z.string().max(400).optional(),
});

type PatientFormValues = z.infer<typeof patientSchema>;

export const PatientFormPage: React.FC = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const { branches, effectiveBranchId, actor, settings } = useAppContext();
  const [duplicates, setDuplicates] = useState<Patient[]>([]);
  const [existingPatient, setExistingPatient] = useState<Patient | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues: {
      gender: 'Male',
      bloodGroup: 'Unknown',
      state: 'Tamil Nadu',
      city: 'Erode',
      district: 'Erode',
      pinCode: '638001',
      branchId: effectiveBranchId,
      registrationDate: todayIsoDate(),
      mobile: '+91 98XXX XX000',
      emergencyContactMobile: '+91 97XXX XX000',
      preferredLanguage: 'Tamil / English',
    },
  });

  useEffect(() => {
    if (!id) return;
    db.patients.get(id).then((pat) => {
      if (pat) {
        setExistingPatient(pat);
        reset({
          firstName: pat.firstName,
          lastName: pat.lastName,
          dateOfBirth: pat.dateOfBirth,
          gender: pat.gender,
          bloodGroup: pat.bloodGroup,
          mobile: pat.mobile,
          alternateContact: pat.alternateContact ?? '',
          street: pat.street,
          city: pat.city,
          district: pat.district,
          state: pat.state,
          pinCode: pat.pinCode,
          emergencyContactName: pat.emergencyContactName,
          emergencyContactRelation: pat.emergencyContactRelation,
          emergencyContactMobile: pat.emergencyContactMobile,
          occupation: pat.occupation ?? '',
          preferredLanguage: pat.preferredLanguage ?? '',
          branchId: pat.branchId ?? effectiveBranchId,
          registrationDate: pat.registrationDate,
          notes: pat.notes ?? '',
        });
      }
    });
  }, [id, reset, effectiveBranchId]);

  const firstName = watch('firstName');
  const lastName = watch('lastName');
  const dob = watch('dateOfBirth');

  useEffect(() => {
    if (!settings.patients.duplicateWarningEnabled || !firstName || !lastName || !dob) {
      setDuplicates([]);
      return;
    }
    findPotentialDuplicatePatients(firstName, lastName, dob, id).then(setDuplicates);
  }, [firstName, lastName, dob, id, settings.patients.duplicateWarningEnabled]);

  const onSubmit = async (values: PatientFormValues) => {
    try {
      if (isEdit && existingPatient) {
        const now = new Date().toISOString();
        const updated: Patient = {
          ...existingPatient,
          ...values,
          fullName: `${values.firstName.trim()} ${values.lastName.trim()}`,
          updatedAt: now,
          updatedBy: actor.name,
          revision: existingPatient.revision + 1,
        };
        await db.patients.put(updated);
        await logActivity({
          module: 'Patients',
          action: 'Patient Updated',
          recordId: updated.id,
          recordReference: updated.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: updated.branchId,
          summary: `Updated demographic record for ${updated.fullName}.`,
          route: `/patients/${updated.id}`,
        });
        toast.success(`Updated ${updated.referenceNumber}`);
        navigate(`/patients/${updated.id}`);
      } else {
        const created = await registerPatient(values, actor);
        toast.success(`Registered patient ${created.referenceNumber}`);
        navigate(`/patients/${created.id}`);
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to save patient');
    }
  };

  return (
    <div className="space-y-4 max-w-5xl">
      <PageHeader
        title={isEdit ? 'Edit Fictional Patient Record' : 'New Patient Registration'}
        description="Use fictional demographic details and masked contact numbers only. Do not enter government IDs or real patient data."
      />

      {duplicates.length > 0 && (
        <div className="flex items-start gap-2.5 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-foreground">
          <AlertTriangle className="h-4 w-4 text-warning shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">Potential Duplicate Patient Detected</p>
            <p className="text-muted-foreground">
              {duplicates.map((d) => `${d.fullName} (${d.referenceNumber})`).join(', ')} shares the same name and date of birth.
            </p>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>Personal Information (Fictional Demo Data)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div>
              <Label required>First Name</Label>
              <Input {...register('firstName')} placeholder="e.g., Aravind" />
              {errors.firstName && <p className="mt-1 text-[11px] text-danger">{errors.firstName.message}</p>}
            </div>
            <div>
              <Label required>Last Name</Label>
              <Input {...register('lastName')} placeholder="e.g., Sundaram" />
              {errors.lastName && <p className="mt-1 text-[11px] text-danger">{errors.lastName.message}</p>}
            </div>
            <div>
              <Label required>Date of Birth ({dob ? `${calculateAgeYears(dob)} yrs` : 'Age auto'})</Label>
              <Input type="date" max={todayIsoDate()} {...register('dateOfBirth')} />
              {errors.dateOfBirth && <p className="mt-1 text-[11px] text-danger">{errors.dateOfBirth.message}</p>}
            </div>
            <div>
              <Label required>Gender</Label>
              <Select {...register('gender')}>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </Select>
            </div>
            <div>
              <Label required>Blood Group</Label>
              <Select {...register('bloodGroup')}>
                {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'].map((bg) => (
                  <option key={bg} value={bg}>{bg}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Fictional Mobile Number</Label>
              <Input {...register('mobile')} placeholder="+91 98XXX XX001" />
              {errors.mobile && <p className="mt-1 text-[11px] text-danger">{errors.mobile.message}</p>}
            </div>
            <div>
              <Label>Alternate Demo Contact</Label>
              <Input {...register('alternateContact')} placeholder="+91 88XXX XX002" />
            </div>
            <div>
              <Label required>Registration Branch</Label>
              <Select {...register('branchId')}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label required>Registration Date</Label>
              <Input type="date" {...register('registrationDate')} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Address & Emergency Contact (Demo)</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            <div className="sm:col-span-2">
              <Label required>Street / Locality</Label>
              <Input {...register('street')} placeholder="e.g., 42 Bharathi Nagar" />
              {errors.street && <p className="mt-1 text-[11px] text-danger">{errors.street.message}</p>}
            </div>
            <div>
              <Label required>City</Label>
              <Input {...register('city')} />
            </div>
            <div>
              <Label required>District</Label>
              <Input {...register('district')} />
            </div>
            <div>
              <Label required>State</Label>
              <Input {...register('state')} />
            </div>
            <div>
              <Label required>PIN Code</Label>
              <Input {...register('pinCode')} />
              {errors.pinCode && <p className="mt-1 text-[11px] text-danger">{errors.pinCode.message}</p>}
            </div>
            <div>
              <Label required>Emergency Contact Name</Label>
              <Input {...register('emergencyContactName')} />
              {errors.emergencyContactName && <p className="mt-1 text-[11px] text-danger">{errors.emergencyContactName.message}</p>}
            </div>
            <div>
              <Label required>Relationship</Label>
              <Input {...register('emergencyContactRelation')} placeholder="Spouse / Parent" />
            </div>
            <div>
              <Label required>Fictional Emergency Contact Number</Label>
              <Input {...register('emergencyContactMobile')} />
            </div>
            <div>
              <Label>Occupation</Label>
              <Input {...register('occupation')} />
            </div>
            <div>
              <Label>Preferred Language</Label>
              <Input {...register('preferredLanguage')} />
            </div>
            <div className="sm:col-span-2 lg:col-span-3">
              <Label>Demonstration Notes</Label>
              <Textarea {...register('notes')} placeholder="Optional non-clinical demo administrative notes..." />
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (!isDirty || window.confirm('Discard unsaved changes?')) {
                navigate('/patients');
              }
            }}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            {isEdit ? 'Save Demographic Changes' : 'Register Fictional Patient'}
          </Button>
        </div>
      </form>
    </div>
  );
};
