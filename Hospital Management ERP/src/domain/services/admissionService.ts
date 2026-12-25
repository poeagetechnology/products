import { differenceInCalendarDays, differenceInHours, parseISO } from 'date-fns';
import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type {
  Admission,
  Bed,
  BedAssignment,
  DischargeRecord,
  HousekeepingTask,
  Invoice,
  InvoiceLine,
} from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { calculateInvoiceLine, calculateInvoiceTotals } from '@/utils/money';
import { logActivity } from './auditService';

export function calculateLengthOfStayDays(
  admissionDateTime: string,
  dischargeDateTime: string = new Date().toISOString(),
  policy: 'calendar_day' | '24_hour_block' = 'calendar_day'
): number {
  const start = parseISO(admissionDateTime);
  const end = parseISO(dischargeDateTime);
  if (policy === '24_hour_block') {
    const hrs = Math.max(1, differenceInHours(end, start));
    return Math.max(1, Math.ceil(hrs / 24));
  }
  const days = differenceInCalendarDays(end, start);
  return Math.max(1, days + 1);
}

export function calculateBedOccupancyStats(beds: Bed[]) {
  const activeBeds = beds.filter((b) => b.status !== 'Inactive');
  const occupied = activeBeds.filter((b) => b.status === 'Occupied').length;
  const available = activeBeds.filter((b) => b.status === 'Available').length;
  const reserved = activeBeds.filter((b) => b.status === 'Reserved').length;
  const cleaning = activeBeds.filter((b) => b.status === 'Cleaning').length;
  const maintenance = activeBeds.filter((b) => b.status === 'Maintenance').length;
  const totalActive = activeBeds.length;
  const occupancyPercent = totalActive > 0 ? Math.round((occupied / totalActive) * 1000) / 10 : 0;
  return {
    totalActive,
    occupied,
    available,
    reserved,
    cleaning,
    maintenance,
    occupancyPercent,
  };
}

export interface AdmitPatientInput {
  patientId: string;
  sourceEncounterId?: string;
  admissionType: Admission['admissionType'];
  departmentId: string;
  doctorId: string;
  branchId: string;
  wardId: string;
  bedId: string;
  admissionDateTime?: string;
  expectedDischargeDate?: string;
  attendantContact?: string;
  billingCategory: Admission['billingCategory'];
  insuranceReference?: string;
  notes?: string;
}

export async function admitPatient(
  input: AdmitPatientInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Admission> {
  const now = new Date().toISOString();
  const admitDt = input.admissionDateTime || now;

  return database.transaction(
    'rw',
    [
      database.admissions,
      database.beds,
      database.wards,
      database.bedAssignments,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const existingActive = await database.admissions
        .where('patientId')
        .equals(input.patientId)
        .filter((a) => a.status === 'Admitted' || a.status === 'In Transfer' || a.status === 'Discharge Planned')
        .first();
      if (existingActive) {
        throw new Error(`Patient already has an active admission (${existingActive.referenceNumber}).`);
      }

      const bed = await database.beds.get(input.bedId);
      if (!bed) throw new Error('Selected bed not found.');
      if (bed.status !== 'Available' && bed.status !== 'Reserved') {
        throw new Error(`Bed ${bed.bedNumber} is currently "${bed.status}" and cannot be newly assigned.`);
      }

      const ward = await database.wards.get(input.wardId);
      const ref = await generateNextReference('admission', new Date().getFullYear(), database);
      const admissionId = crypto.randomUUID();

      const admission: Admission = {
        id: admissionId,
        referenceNumber: ref,
        patientId: input.patientId,
        sourceEncounterId: input.sourceEncounterId,
        admissionType: input.admissionType,
        departmentId: input.departmentId,
        doctorId: input.doctorId,
        branchId: input.branchId,
        wardId: input.wardId,
        roomCategory: ward?.category ?? 'General Ward',
        bedId: bed.id,
        admissionDateTime: admitDt,
        expectedDischargeDate: input.expectedDischargeDate,
        attendantContact: input.attendantContact,
        billingCategory: input.billingCategory,
        insuranceReference: input.insuranceReference,
        notes: input.notes,
        status: 'Admitted',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };

      const assignment: BedAssignment = {
        id: crypto.randomUUID(),
        admissionId,
        patientId: input.patientId,
        wardId: input.wardId,
        bedId: bed.id,
        branchId: input.branchId,
        assignedAt: admitDt,
        dailyChargePaise: bed.dailyChargePaise,
        reason: 'Initial inpatient bed assignment',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };

      await database.admissions.add(admission);
      await database.bedAssignments.add(assignment);
      await database.beds.update(bed.id, {
        status: 'Occupied',
        currentAdmissionId: admissionId,
        currentPatientId: input.patientId,
        assignedConsultantId: input.doctorId,
        updatedAt: now,
        updatedBy: actor.name,
        revision: bed.revision + 1,
      });

      await logActivity(
        {
          module: 'Admissions',
          action: 'Patient Admitted',
          recordId: admission.id,
          recordReference: admission.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: input.branchId,
          summary: `Admitted patient (${admission.referenceNumber}) to bed ${bed.bedNumber}.`,
          route: `/admissions/${admission.id}`,
        },
        database
      );

      return admission;
    }
  );
}

/**
 * Atomic bed transfer: previous bed -> Cleaning, new bed -> Occupied, assignment history updated.
 */
export async function transferAdmissionBed(
  admissionId: string,
  targetBedId: string,
  reason: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<Admission> {
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [database.admissions, database.beds, database.wards, database.bedAssignments, database.activityLogs],
    async () => {
      const admission = await database.admissions.get(admissionId);
      if (!admission) throw new Error('Admission record not found.');
      if (admission.status === 'Discharged' || admission.status === 'Cancelled') {
        throw new Error('Cannot transfer a closed admission.');
      }

      const oldBed = await database.beds.get(admission.bedId);
      const newBed = await database.beds.get(targetBedId);
      if (!newBed) throw new Error('Target bed not found.');
      if (newBed.status !== 'Available') {
        throw new Error(`Target bed ${newBed.bedNumber} is "${newBed.status}" and unavailable for transfer.`);
      }

      const newWard = await database.wards.get(newBed.wardId);

      // Release active assignment
      const activeAssign = await database.bedAssignments
        .where('admissionId')
        .equals(admission.id)
        .filter((a) => a.status === 'Active')
        .first();
      if (activeAssign) {
        await database.bedAssignments.update(activeAssign.id, {
          releasedAt: now,
          status: 'Transferred',
          updatedAt: now,
          updatedBy: actor.name,
          revision: activeAssign.revision + 1,
        });
      }

      // Create new assignment
      await database.bedAssignments.add({
        id: crypto.randomUUID(),
        admissionId: admission.id,
        patientId: admission.patientId,
        wardId: newBed.wardId,
        bedId: newBed.id,
        branchId: admission.branchId,
        assignedAt: now,
        dailyChargePaise: newBed.dailyChargePaise,
        reason: reason || 'Inpatient bed transfer',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      });

      // Previous bed goes to Cleaning
      if (oldBed) {
        await database.beds.update(oldBed.id, {
          status: 'Cleaning',
          currentAdmissionId: null,
          currentPatientId: null,
          assignedConsultantId: null,
          updatedAt: now,
          updatedBy: actor.name,
          revision: oldBed.revision + 1,
        });
      }

      // Target bed goes to Occupied
      await database.beds.update(newBed.id, {
        status: 'Occupied',
        currentAdmissionId: admission.id,
        currentPatientId: admission.patientId,
        assignedConsultantId: admission.doctorId,
        updatedAt: now,
        updatedBy: actor.name,
        revision: newBed.revision + 1,
      });

      const updated: Admission = {
        ...admission,
        wardId: newBed.wardId,
        roomCategory: newWard?.category ?? admission.roomCategory,
        bedId: newBed.id,
        updatedAt: now,
        updatedBy: actor.name,
        revision: admission.revision + 1,
      };
      await database.admissions.put(updated);

      await logActivity(
        {
          module: 'Bed Management',
          action: 'Bed Transferred',
          recordId: admission.id,
          recordReference: admission.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: admission.branchId,
          summary: `Transferred ${admission.referenceNumber} from ${oldBed?.bedNumber ?? 'previous bed'} (now Cleaning) to ${newBed.bedNumber}.`,
          route: `/admissions/${admission.id}`,
        },
        database
      );

      return updated;
    }
  );
}

/**
 * Records discharge, finalizes room charges onto draft/open invoice without duplicating,
 * moves bed to Cleaning, and optionally auto-creates a HousekeepingTask.
 */
export async function recordAdmissionDischarge(
  input: {
    admissionId: string;
    dischargeDateTime?: string;
    dischargeSummaryText: string;
    followUpDocumentation: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<DischargeRecord> {
  const now = new Date().toISOString();
  const dischargeDt = input.dischargeDateTime || now;

  return database.transaction(
    'rw',
    [
      database.admissions,
      database.beds,
      database.bedAssignments,
      database.dischargeRecords,
      database.housekeepingTasks,
      database.invoices,
      database.appSettings,
      database.referenceCounters,
      database.activityLogs,
    ],
    async () => {
      const admission = await database.admissions.get(input.admissionId);
      if (!admission) throw new Error('Admission not found.');
      if (admission.status === 'Discharged') {
        throw new Error('Admission is already discharged.');
      }

      const settings = await database.appSettings.get('singleton');
      const policy = settings?.admissions.roomChargePolicy ?? 'calendar_day';
      const losDays = calculateLengthOfStayDays(admission.admissionDateTime, dischargeDt, policy);

      const bed = await database.beds.get(admission.bedId);
      const dailyCharge = bed?.dailyChargePaise ?? 0;

      // Ensure room charge line exists on linked invoice (no duplicate)
      let invoiceId = admission.invoiceId;
      const roomSourceKey = `adm-room:${admission.id}`;
      const roomLineCalc = calculateInvoiceLine({
        quantity: losDays,
        unitPricePaise: dailyCharge,
        discountPaise: 0,
        taxRatePercent: 0,
      });
      const roomLine: InvoiceLine = {
        id: crypto.randomUUID(),
        sourceRefKey: roomSourceKey,
        category: 'Room Charges',
        description: `Inpatient Bed & Room Charges (${losDays} days @ ${bed?.bedNumber ?? 'Ward Bed'})`,
        quantity: losDays,
        unitPricePaise: dailyCharge,
        discountPaise: 0,
        taxRatePercent: 0,
        lineSubtotalPaise: roomLineCalc.lineSubtotalPaise,
        taxAmountPaise: roomLineCalc.taxAmountPaise,
        lineTotalPaise: roomLineCalc.lineTotalPaise,
      };

      if (invoiceId) {
        const inv = await database.invoices.get(invoiceId);
        if (inv && !inv.lines.some((l) => l.sourceRefKey === roomSourceKey)) {
          const updatedLines = [...inv.lines, roomLine];
          const totals = calculateInvoiceTotals(
            updatedLines.map((l) => ({
              quantity: l.quantity,
              unitPricePaise: l.unitPricePaise,
              discountPaise: l.discountPaise,
              taxRatePercent: l.taxRatePercent,
            })),
            settings?.billing.roundingPolicy ?? 'exact_paise'
          );
          const balance = Math.max(0, totals.netAmountPaise - inv.paidAmountPaise - inv.creditAmountPaise);
          await database.invoices.update(inv.id, {
            lines: updatedLines,
            subtotalPaise: totals.subtotalPaise,
            discountPaise: totals.discountPaise,
            taxPaise: totals.taxPaise,
            roundOffPaise: totals.roundOffPaise,
            netAmountPaise: totals.netAmountPaise,
            balancePaise: balance,
            updatedAt: now,
            updatedBy: actor.name,
            revision: inv.revision + 1,
          });
        }
      } else if (dailyCharge > 0) {
        const invRef = await generateNextReference('invoice', new Date().getFullYear(), database);
        const totals = calculateInvoiceTotals([
          {
            quantity: roomLine.quantity,
            unitPricePaise: roomLine.unitPricePaise,
            discountPaise: 0,
            taxRatePercent: 0,
          },
        ]);
        const newInv: Invoice = {
          id: crypto.randomUUID(),
          referenceNumber: invRef,
          patientId: admission.patientId,
          admissionId: admission.id,
          departmentId: admission.departmentId,
          branchId: admission.branchId,
          invoiceDate: dischargeDt.slice(0, 10),
          dueDate: dischargeDt.slice(0, 10),
          category: 'Room Charges',
          lines: [roomLine],
          subtotalPaise: totals.subtotalPaise,
          discountPaise: totals.discountPaise,
          taxPaise: totals.taxPaise,
          roundOffPaise: totals.roundOffPaise,
          netAmountPaise: totals.netAmountPaise,
          paidAmountPaise: 0,
          creditAmountPaise: 0,
          balancePaise: totals.netAmountPaise,
          paymentTerms: settings?.billing.defaultPaymentTerms ?? 'Due on Receipt (Demo)',
          status: 'Issued',
          createdAt: now,
          updatedAt: now,
          createdBy: actor.name,
          updatedBy: actor.name,
          archivedAt: null,
          revision: 1,
        };
        await database.invoices.add(newInv);
        invoiceId = newInv.id;
      }

      // Close active bed assignment
      const activeAssign = await database.bedAssignments
        .where('admissionId')
        .equals(admission.id)
        .filter((a) => a.status === 'Active')
        .first();
      if (activeAssign) {
        await database.bedAssignments.update(activeAssign.id, {
          releasedAt: dischargeDt,
          status: 'Released',
          updatedAt: now,
          updatedBy: actor.name,
          revision: activeAssign.revision + 1,
        });
      }

      // Move bed to Cleaning (never directly Available)
      if (bed) {
        await database.beds.update(bed.id, {
          status: 'Cleaning',
          currentAdmissionId: null,
          currentPatientId: null,
          assignedConsultantId: null,
          updatedAt: now,
          updatedBy: actor.name,
          revision: bed.revision + 1,
        });
      }

      // Auto-create housekeeping cleaning task if configured
      const autoClean = settings?.admissions.autoCreateCleaningOnDischarge ?? true;
      if (autoClean && bed) {
        const hkRef = await generateNextReference('housekeeping', new Date().getFullYear(), database);
        const hkTask: HousekeepingTask = {
          id: crypto.randomUUID(),
          referenceNumber: hkRef,
          wardId: admission.wardId,
          bedId: bed.id,
          roomLabel: bed.bedNumber,
          taskType: 'Bed Turnover',
          requestedAt: now,
          dueAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
          notes: `Auto-generated post-discharge bed turnover for ${admission.referenceNumber}`,
          branchId: admission.branchId,
          status: 'Pending',
          createdAt: now,
          updatedAt: now,
          createdBy: actor.name,
          updatedBy: actor.name,
          archivedAt: null,
          revision: 1,
        };
        await database.housekeepingTasks.add(hkTask);
      }

      const disRef = await generateNextReference('discharge', new Date().getFullYear(), database);
      const dischargeRecord: DischargeRecord = {
        id: crypto.randomUUID(),
        referenceNumber: disRef,
        admissionId: admission.id,
        patientId: admission.patientId,
        doctorId: admission.doctorId,
        wardId: admission.wardId,
        bedId: admission.bedId,
        branchId: admission.branchId,
        admissionDateTime: admission.admissionDateTime,
        dischargeDateTime: dischargeDt,
        lengthOfStayDays: losDays,
        dischargeSummaryText: input.dischargeSummaryText,
        followUpDocumentation: input.followUpDocumentation,
        invoiceId,
        bedReleasedToCleaning: true,
        status: 'Completed',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.dischargeRecords.add(dischargeRecord);

      await database.admissions.update(admission.id, {
        status: 'Discharged',
        actualDischargeDateTime: dischargeDt,
        invoiceId,
        updatedAt: now,
        updatedBy: actor.name,
        revision: admission.revision + 1,
      });

      await logActivity(
        {
          module: 'Discharge',
          action: 'Discharge Recorded',
          recordId: dischargeRecord.id,
          recordReference: dischargeRecord.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: admission.branchId,
          summary: `Discharged ${admission.referenceNumber} (${losDays} day(s)). Bed ${bed?.bedNumber ?? ''} moved to Cleaning.`,
          route: '/discharge',
        },
        database
      );

      return dischargeRecord;
    }
  );
}

/**
 * Completing a bed-turnover cleaning task returns an eligible bed in Cleaning status to Available.
 */
export async function completeHousekeepingTask(
  taskId: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<void> {
  const now = new Date().toISOString();
  await database.transaction(
    'rw',
    [database.housekeepingTasks, database.beds, database.activityLogs],
    async () => {
      const task = await database.housekeepingTasks.get(taskId);
      if (!task) throw new Error('Housekeeping task not found.');
      await database.housekeepingTasks.update(taskId, {
        status: 'Completed',
        completedAt: now,
        updatedAt: now,
        updatedBy: actor.name,
        revision: task.revision + 1,
      });

      if (task.bedId) {
        const bed = await database.beds.get(task.bedId);
        if (bed && bed.status === 'Cleaning') {
          await database.beds.update(bed.id, {
            status: 'Available',
            updatedAt: now,
            updatedBy: actor.name,
            revision: bed.revision + 1,
          });
        }
      }

      await logActivity(
        {
          module: 'Housekeeping',
          action: 'Cleaning Completed',
          recordId: task.id,
          recordReference: task.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: task.branchId,
          summary: `Completed housekeeping task ${task.referenceNumber}${task.roomLabel ? ` for ${task.roomLabel}` : ''}.`,
          route: '/housekeeping',
        },
        database
      );
    }
  );
}
