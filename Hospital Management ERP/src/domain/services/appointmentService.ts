import { parseISO } from 'date-fns';
import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type { Appointment, Doctor, Encounter } from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { logActivity } from './auditService';

function timeToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export async function isDoctorOnApprovedLeave(
  doctorId: string,
  dateStr: string,
  database: PoeageHospitalDatabase = db
): Promise<boolean> {
  const leaves = await database.leaveRequests
    .where('doctorId')
    .equals(doctorId)
    .filter((l) => l.status === 'Approved')
    .toArray();
  return leaves.some((l) => dateStr >= l.startDate && dateStr <= l.endDate);
}

export async function checkDoctorSlotConflict(
  doctorId: string,
  appointmentDate: string,
  startTime: string,
  durationMinutes: number,
  excludeAppointmentId?: string,
  database: PoeageHospitalDatabase = db
): Promise<boolean> {
  const startMin = timeToMinutes(startTime);
  const endMin = startMin + durationMinutes;
  const existing = await database.appointments
    .where('doctorId')
    .equals(doctorId)
    .filter(
      (a) =>
        a.id !== excludeAppointmentId &&
        a.appointmentDate === appointmentDate &&
        a.status !== 'Cancelled' &&
        a.status !== 'No Show' &&
        a.status !== 'Rescheduled'
    )
    .toArray();

  return existing.some((a) => {
    const aStart = timeToMinutes(a.startTime);
    const aEnd = aStart + a.durationMinutes;
    return startMin < aEnd && endMin > aStart;
  });
}

export async function getAvailableDoctorSlots(
  doctor: Doctor,
  appointmentDate: string,
  database: PoeageHospitalDatabase = db
): Promise<Array<{ time: string; available: boolean; reason?: string }>> {
  if (doctor.status === 'Inactive') return [];
  const day = parseISO(appointmentDate).getDay();
  if (!doctor.workingDays.includes(day)) return [];

  const onLeave = await isDoctorOnApprovedLeave(doctor.id, appointmentDate, database);
  const existing = await database.appointments
    .where('doctorId')
    .equals(doctor.id)
    .filter(
      (a) =>
        a.appointmentDate === appointmentDate &&
        a.status !== 'Cancelled' &&
        a.status !== 'No Show' &&
        a.status !== 'Rescheduled'
    )
    .toArray();

  const startMin = timeToMinutes(doctor.sessionStart);
  const endMin = timeToMinutes(doctor.sessionEnd);
  const step = doctor.slotDurationMinutes || 15;
  const slots: Array<{ time: string; available: boolean; reason?: string }> = [];

  for (let m = startMin; m + step <= endMin; m += step) {
    const t = minutesToTime(m);
    if (onLeave) {
      slots.push({ time: t, available: false, reason: 'Doctor on Approved Leave' });
      continue;
    }
    const occupied = existing.some((a) => {
      const aStart = timeToMinutes(a.startTime);
      const aEnd = aStart + a.durationMinutes;
      return m < aEnd && m + step > aStart;
    });
    slots.push({ time: t, available: !occupied, reason: occupied ? 'Booked' : undefined });
  }
  return slots;
}

export interface CreateAppointmentInput {
  patientId: string;
  branchId: string;
  departmentId: string;
  doctorId: string;
  appointmentDate: string;
  startTime: string;
  durationMinutes?: number;
  visitType: Appointment['visitType'];
  bookingSource: Appointment['bookingSource'];
  reason: string;
  notes?: string;
}

export async function createAppointment(
  input: CreateAppointmentInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Appointment> {
  const doctor = await database.doctors.get(input.doctorId);
  if (!doctor || doctor.status === 'Inactive') {
    throw new Error('Selected doctor is inactive or unavailable.');
  }

  const onLeave = await isDoctorOnApprovedLeave(doctor.id, input.appointmentDate, database);
  if (onLeave) {
    throw new Error(`${doctor.name} has approved leave on ${input.appointmentDate}.`);
  }

  const duration = input.durationMinutes ?? doctor.slotDurationMinutes ?? 15;
  const conflict = await checkDoctorSlotConflict(
    doctor.id,
    input.appointmentDate,
    input.startTime,
    duration,
    undefined,
    database
  );
  if (conflict) {
    throw new Error(`Time slot ${input.startTime} overlaps an existing appointment for ${doctor.name}.`);
  }

  const now = new Date().toISOString();
  return database.transaction(
    'rw',
    [database.appointments, database.referenceCounters, database.appSettings, database.activityLogs],
    async () => {
      const ref = await generateNextReference('appointment', new Date(input.appointmentDate).getFullYear(), database);
      const appt: Appointment = {
        id: crypto.randomUUID(),
        referenceNumber: ref,
        patientId: input.patientId,
        branchId: input.branchId,
        departmentId: input.departmentId,
        doctorId: input.doctorId,
        appointmentDate: input.appointmentDate,
        startTime: input.startTime,
        durationMinutes: duration,
        visitType: input.visitType,
        bookingSource: input.bookingSource,
        reason: input.reason,
        notes: input.notes,
        status: 'Scheduled',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.appointments.add(appt);
      await logActivity(
        {
          module: 'Appointments',
          action: 'Appointment Scheduled',
          recordId: appt.id,
          recordReference: appt.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: appt.branchId,
          summary: `Scheduled ${appt.referenceNumber} with ${doctor.name} on ${appt.appointmentDate} at ${appt.startTime}.`,
          route: '/appointments',
        },
        database
      );
      return appt;
    }
  );
}

/**
 * Checks in a patient appointment and creates/links an OPD encounter exactly once.
 */
export async function checkInAppointmentToOpd(
  appointmentId: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Encounter> {
  return database.transaction(
    'rw',
    [
      database.appointments,
      database.encounters,
      database.doctors,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const appt = await database.appointments.get(appointmentId);
      if (!appt) throw new Error('Appointment not found.');
      if (appt.status === 'Cancelled' || appt.status === 'No Show') {
        throw new Error(`Cannot check in an appointment with status "${appt.status}".`);
      }

      if (appt.linkedEncounterId) {
        const existingEnc = await database.encounters.get(appt.linkedEncounterId);
        if (existingEnc) return existingEnc;
      }

      const doctor = await database.doctors.get(appt.doctorId);
      const feePaise =
        appt.visitType === 'Follow-up'
          ? doctor?.followUpFeePaise ?? 0
          : doctor?.consultationFeePaise ?? 0;

      const todayCount = await database.encounters
        .where('visitDate')
        .equals(appt.appointmentDate)
        .count();

      const now = new Date().toISOString();
      const opdRef = await generateNextReference('opd', new Date().getFullYear(), database);
      const encounter: Encounter = {
        id: crypto.randomUUID(),
        referenceNumber: opdRef,
        queueToken: `Q-${String(todayCount + 1).padStart(3, '0')}`,
        patientId: appt.patientId,
        appointmentId: appt.id,
        departmentId: appt.departmentId,
        doctorId: appt.doctorId,
        branchId: appt.branchId,
        visitDate: appt.appointmentDate,
        checkInTime: now.slice(11, 16),
        visitType: appt.visitType,
        visitReason: appt.reason,
        consultationFeePaise: feePaise,
        status: 'Waiting',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };

      await database.encounters.add(encounter);
      await database.appointments.update(appt.id, {
        status: 'Checked In',
        linkedEncounterId: encounter.id,
        updatedAt: now,
        updatedBy: actor.name,
        revision: appt.revision + 1,
      });

      await logActivity(
        {
          module: 'OPD',
          action: 'Patient Checked In',
          recordId: encounter.id,
          recordReference: encounter.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: encounter.branchId,
          summary: `Checked in ${appt.referenceNumber} -> created OPD ${encounter.referenceNumber} (${encounter.queueToken}).`,
          route: `/opd/${encounter.id}`,
        },
        database
      );

      return encounter;
    }
  );
}

export async function rescheduleAppointment(
  appointmentId: string,
  newDate: string,
  newStartTime: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Appointment> {
  const appt = await database.appointments.get(appointmentId);
  if (!appt) throw new Error('Appointment not found.');
  const conflict = await checkDoctorSlotConflict(
    appt.doctorId,
    newDate,
    newStartTime,
    appt.durationMinutes,
    appt.id,
    database
  );
  if (conflict) {
    throw new Error(`Target slot ${newStartTime} on ${newDate} is already occupied.`);
  }
  const onLeave = await isDoctorOnApprovedLeave(appt.doctorId, newDate, database);
  if (onLeave) {
    throw new Error(`Doctor has approved leave on ${newDate}.`);
  }

  const now = new Date().toISOString();
  const history = [
    ...(appt.rescheduleHistory ?? []),
    {
      fromDate: appt.appointmentDate,
      fromTime: appt.startTime,
      toDate: newDate,
      toTime: newStartTime,
      changedAt: now,
      changedBy: actor.name,
    },
  ];
  const updated: Appointment = {
    ...appt,
    appointmentDate: newDate,
    startTime: newStartTime,
    rescheduleHistory: history,
    status: 'Scheduled',
    updatedAt: now,
    updatedBy: actor.name,
    revision: appt.revision + 1,
  };
  await database.appointments.put(updated);
  await logActivity(
    {
      module: 'Appointments',
      action: 'Appointment Rescheduled',
      recordId: updated.id,
      recordReference: updated.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: updated.branchId,
      summary: `Rescheduled ${updated.referenceNumber} to ${newDate} ${newStartTime}.`,
      route: '/appointments',
    },
    database
  );
  return updated;
}

export async function updateAppointmentStatus(
  appointmentId: string,
  status: Appointment['status'],
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<void> {
  const appt = await database.appointments.get(appointmentId);
  if (!appt) throw new Error('Appointment not found.');
  const now = new Date().toISOString();
  await database.appointments.update(appointmentId, {
    status,
    updatedAt: now,
    updatedBy: actor.name,
    revision: appt.revision + 1,
  });
  await logActivity(
    {
      module: 'Appointments',
      action: `Status -> ${status}`,
      recordId: appt.id,
      recordReference: appt.referenceNumber,
      demoUser: actor.name,
      role: actor.role,
      branchId: appt.branchId,
      summary: `Updated appointment ${appt.referenceNumber} status to ${status}.`,
      route: '/appointments',
    },
    database
  );
}
