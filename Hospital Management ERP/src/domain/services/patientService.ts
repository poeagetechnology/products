import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type { Patient } from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { logActivity } from './auditService';

export interface RegisterPatientInput {
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: Patient['gender'];
  bloodGroup: Patient['bloodGroup'];
  mobile: string;
  alternateContact?: string;
  street: string;
  city: string;
  district: string;
  state: string;
  pinCode: string;
  emergencyContactName: string;
  emergencyContactRelation: string;
  emergencyContactMobile: string;
  occupation?: string;
  preferredLanguage?: string;
  branchId: string;
  notes?: string;
  registrationDate?: string;
}

export async function findPotentialDuplicatePatients(
  firstName: string,
  lastName: string,
  dateOfBirth: string,
  excludeId?: string,
  database: PoeageHospitalDatabase = db
): Promise<Patient[]> {
  const full = `${firstName.trim()} ${lastName.trim()}`.toLowerCase();
  const candidates = await database.patients
    .where('dateOfBirth')
    .equals(dateOfBirth)
    .toArray();
  return candidates.filter(
    (p) => p.id !== excludeId && p.fullName.toLowerCase() === full
  );
}

export async function registerPatient(
  input: RegisterPatientInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Patient> {
  const now = new Date().toISOString();
  const regDate = input.registrationDate || now.slice(0, 10);

  return database.transaction(
    'rw',
    [database.patients, database.referenceCounters, database.appSettings, database.activityLogs],
    async () => {
      const ref = await generateNextReference('patient', new Date().getFullYear(), database);
      const patient: Patient = {
        id: crypto.randomUUID(),
        referenceNumber: ref,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        fullName: `${input.firstName.trim()} ${input.lastName.trim()}`,
        dateOfBirth: input.dateOfBirth,
        gender: input.gender,
        bloodGroup: input.bloodGroup,
        mobile: input.mobile.trim(),
        alternateContact: input.alternateContact?.trim() || undefined,
        street: input.street.trim(),
        city: input.city.trim(),
        district: input.district.trim(),
        state: input.state.trim(),
        pinCode: input.pinCode.trim(),
        emergencyContactName: input.emergencyContactName.trim(),
        emergencyContactRelation: input.emergencyContactRelation.trim(),
        emergencyContactMobile: input.emergencyContactMobile.trim(),
        occupation: input.occupation?.trim() || undefined,
        preferredLanguage: input.preferredLanguage?.trim() || undefined,
        registrationDate: regDate,
        notes: input.notes?.trim() || undefined,
        branchId: input.branchId,
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.patients.add(patient);
      await logActivity(
        {
          module: 'Patients',
          action: 'Patient Registered',
          recordId: patient.id,
          recordReference: patient.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: patient.branchId,
          summary: `Registered fictional patient ${patient.fullName} (${patient.referenceNumber}).`,
          route: `/patients/${patient.id}`,
        },
        database
      );
      return patient;
    }
  );
}

export async function archiveOrRestorePatient(
  patientId: string,
  archive: boolean,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Patient> {
  const existing = await database.patients.get(patientId);
  if (!existing) throw new Error('Patient record not found.');
  const now = new Date().toISOString();
  const updated: Patient = {
    ...existing,
    status: archive ? 'Archived' : 'Active',
    archivedAt: archive ? now : null,
    updatedAt: now,
    updatedBy: actor.name,
    revision: existing.revision + 1,
  };
  await database.patients.put(updated);
  await logActivity(
    {
      module: 'Patients',
      action: archive ? 'Patient Archived' : 'Patient Restored',
      recordId: updated.id,
      recordReference: updated.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: updated.branchId,
      summary: `${archive ? 'Archived' : 'Restored'} patient ${updated.fullName} (${updated.referenceNumber}).`,
      route: `/patients/${updated.id}`,
    },
    database
  );
  return updated;
}

export async function hasLinkedPatientRecords(
  patientId: string,
  database: PoeageHospitalDatabase = db
): Promise<boolean> {
  const [appts, encs, adms, invs] = await Promise.all([
    database.appointments.where('patientId').equals(patientId).count(),
    database.encounters.where('patientId').equals(patientId).count(),
    database.admissions.where('patientId').equals(patientId).count(),
    database.invoices.where('patientId').equals(patientId).count(),
  ]);
  return appts + encs + adms + invs > 0;
}
