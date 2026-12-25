import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateNextReference } from '@/database/referenceGenerator';
import type {
  ImagingRequest,
  Invoice,
  InvoiceLine,
  LabRequest,
  LabRequestItem,
} from '@/types/models';
import type { RoleCode } from '@/types/permissions';
import { calculateInvoiceLine, calculateInvoiceTotals } from '@/utils/money';
import { logActivity } from './auditService';

export interface CreateLabRequestInput {
  patientId: string;
  doctorId: string;
  branchId: string;
  encounterId?: string;
  admissionId?: string;
  labTestIds: string[];
  priorityLabel: 'Routine' | 'Priority';
  notes?: string;
  addToInvoiceId?: string;
  createInvoiceIfMissing?: boolean;
}

export async function createLabRequest(
  input: CreateLabRequestInput,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<LabRequest> {
  if (input.labTestIds.length === 0) {
    throw new Error('Select at least one laboratory test.');
  }

  const now = new Date().toISOString();
  const reqDate = now.slice(0, 10);

  return database.transaction(
    'rw',
    [
      database.labTests,
      database.labRequests,
      database.labRequestItems,
      database.invoices,
      database.referenceCounters,
      database.appSettings,
      database.activityLogs,
    ],
    async () => {
      const tests = (
        await Promise.all(input.labTestIds.map((id) => database.labTests.get(id)))
      ).filter((t): t is NonNullable<typeof t> => Boolean(t));

      if (tests.length === 0) throw new Error('Selected lab tests were not found.');

      const labRef = await generateNextReference('lab', new Date().getFullYear(), database);
      const sampleRef = await generateNextReference('sample', new Date().getFullYear(), database);
      const labRequestId = crypto.randomUUID();

      const items: LabRequestItem[] = tests.map((t) => ({
        id: crypto.randomUUID(),
        labRequestId,
        labTestId: t.id,
        testName: t.name,
        pricePaise: t.pricePaise,
        branchId: input.branchId,
        status: 'Pending',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      }));

      let linkedInvoiceId = input.addToInvoiceId;
      let billed = false;

      const buildLine = (it: LabRequestItem): InvoiceLine => {
        const calc = calculateInvoiceLine({
          quantity: 1,
          unitPricePaise: it.pricePaise,
          discountPaise: 0,
          taxRatePercent: 0,
        });
        return {
          id: crypto.randomUUID(),
          sourceRefKey: `labItem:${it.id}`,
          category: 'Laboratory',
          description: `Lab Test: ${it.testName} (${labRef})`,
          quantity: 1,
          unitPricePaise: it.pricePaise,
          discountPaise: 0,
          taxRatePercent: 0,
          lineSubtotalPaise: calc.lineSubtotalPaise,
          taxAmountPaise: calc.taxAmountPaise,
          lineTotalPaise: calc.lineTotalPaise,
        };
      };

      if (linkedInvoiceId) {
        const inv = await database.invoices.get(linkedInvoiceId);
        if (inv && inv.status !== 'Cancelled') {
          const newLines = items
            .filter((it) => !inv.lines.some((l) => l.sourceRefKey === `labItem:${it.id}`))
            .map(buildLine);
          if (newLines.length > 0) {
            const combined = [...inv.lines, ...newLines];
            const totals = calculateInvoiceTotals(
              combined.map((l) => ({
                quantity: l.quantity,
                unitPricePaise: l.unitPricePaise,
                discountPaise: l.discountPaise,
                taxRatePercent: l.taxRatePercent,
              }))
            );
            await database.invoices.update(inv.id, {
              lines: combined,
              subtotalPaise: totals.subtotalPaise,
              discountPaise: totals.discountPaise,
              taxPaise: totals.taxPaise,
              roundOffPaise: totals.roundOffPaise,
              netAmountPaise: totals.netAmountPaise,
              balancePaise: Math.max(0, totals.netAmountPaise - inv.paidAmountPaise - inv.creditAmountPaise),
              updatedAt: now,
              updatedBy: actor.name,
              revision: inv.revision + 1,
            });
            billed = true;
          }
        }
      } else if (input.createInvoiceIfMissing) {
        const lines = items.map(buildLine);
        const totals = calculateInvoiceTotals(
          lines.map((l) => ({
            quantity: l.quantity,
            unitPricePaise: l.unitPricePaise,
            discountPaise: 0,
            taxRatePercent: 0,
          }))
        );
        const invRef = await generateNextReference('invoice', new Date().getFullYear(), database);
        const newInv: Invoice = {
          id: crypto.randomUUID(),
          referenceNumber: invRef,
          patientId: input.patientId,
          encounterId: input.encounterId,
          admissionId: input.admissionId,
          branchId: input.branchId,
          invoiceDate: reqDate,
          dueDate: reqDate,
          category: 'Laboratory',
          lines,
          subtotalPaise: totals.subtotalPaise,
          discountPaise: totals.discountPaise,
          taxPaise: totals.taxPaise,
          roundOffPaise: totals.roundOffPaise,
          netAmountPaise: totals.netAmountPaise,
          paidAmountPaise: 0,
          creditAmountPaise: 0,
          balancePaise: totals.netAmountPaise,
          paymentTerms: 'Due on Receipt (Demo)',
          status: 'Draft',
          createdAt: now,
          updatedAt: now,
          createdBy: actor.name,
          updatedBy: actor.name,
          archivedAt: null,
          revision: 1,
        };
        await database.invoices.add(newInv);
        linkedInvoiceId = newInv.id;
        billed = true;
      }

      const labReq: LabRequest = {
        id: labRequestId,
        referenceNumber: labRef,
        sampleId: sampleRef,
        patientId: input.patientId,
        doctorId: input.doctorId,
        encounterId: input.encounterId,
        admissionId: input.admissionId,
        branchId: input.branchId,
        requestDate: reqDate,
        priorityLabel: input.priorityLabel,
        notes: input.notes,
        invoiceId: linkedInvoiceId,
        billedToInvoice: billed,
        status: 'Requested',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };

      await database.labRequests.add(labReq);
      await database.labRequestItems.bulkAdd(items);

      await logActivity(
        {
          module: 'Laboratory',
          action: 'Lab Request Created',
          recordId: labReq.id,
          recordReference: labReq.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: input.branchId,
          summary: `Created lab request ${labReq.referenceNumber} (${items.length} test(s), Sample ${sampleRef}).`,
          route: '/laboratory',
        },
        database
      );

      return labReq;
    }
  );
}

export async function recordLabItemResult(
  itemId: string,
  resultText: string,
  unitsText: string,
  notes: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<void> {
  const now = new Date().toISOString();
  await database.transaction('rw', [database.labRequestItems, database.labRequests], async () => {
    const item = await database.labRequestItems.get(itemId);
    if (!item) throw new Error('Lab item not found.');
    await database.labRequestItems.update(itemId, {
      resultText,
      unitsText,
      resultNotes: notes,
      recordedBy: actor.name,
      recordedAt: now,
      status: 'Result Draft',
      updatedAt: now,
      updatedBy: actor.name,
      revision: item.revision + 1,
    });
    const req = await database.labRequests.get(item.labRequestId);
    if (req && req.status !== 'Completed') {
      await database.labRequests.update(req.id, {
        status: 'Result Draft',
        updatedAt: now,
        updatedBy: actor.name,
        revision: req.revision + 1,
      });
    }
  });
}

export async function finalizeLabRequest(
  labRequestId: string,
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<void> {
  const now = new Date().toISOString();
  await database.transaction(
    'rw',
    [database.labRequests, database.labRequestItems, database.activityLogs],
    async () => {
      const req = await database.labRequests.get(labRequestId);
      if (!req) throw new Error('Lab request not found.');
      const items = await database.labRequestItems.where('labRequestId').equals(labRequestId).toArray();
      for (const it of items) {
        await database.labRequestItems.update(it.id, {
          reviewedBy: actor.name,
          reviewedAt: now,
          status: 'Completed',
          updatedAt: now,
          updatedBy: actor.name,
          revision: it.revision + 1,
        });
      }
      await database.labRequests.update(req.id, {
        status: 'Completed',
        updatedAt: now,
        updatedBy: actor.name,
        revision: req.revision + 1,
      });
      await logActivity(
        {
          module: 'Laboratory',
          action: 'Lab Report Completed',
          recordId: req.id,
          recordReference: req.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: req.branchId,
          summary: `Reviewed & completed demonstration lab report ${req.referenceNumber}.`,
          route: '/laboratory',
        },
        database
      );
    }
  );
}

export async function createImagingRequest(
  input: {
    patientId: string;
    doctorId: string;
    imagingServiceId: string;
    branchId: string;
    encounterId?: string;
    admissionId?: string;
    scheduledDateTime?: string;
    assignedTechnician?: string;
    notes?: string;
  },
  actor: { name: string; role: RoleCode },
  database: PoeageHospitalDatabase = db
): Promise<ImagingRequest> {
  const svc = await database.imagingServices.get(input.imagingServiceId);
  if (!svc) throw new Error('Imaging service not found.');
  const now = new Date().toISOString();

  return database.transaction(
    'rw',
    [database.imagingRequests, database.referenceCounters, database.appSettings, database.activityLogs],
    async () => {
      const ref = await generateNextReference('radiology', new Date().getFullYear(), database);
      const req: ImagingRequest = {
        id: crypto.randomUUID(),
        referenceNumber: ref,
        patientId: input.patientId,
        doctorId: input.doctorId,
        encounterId: input.encounterId,
        admissionId: input.admissionId,
        imagingServiceId: svc.id,
        serviceName: svc.name,
        imagingCategory: svc.category,
        scheduledDateTime: input.scheduledDateTime,
        assignedTechnician: input.assignedTechnician,
        pricePaise: svc.pricePaise,
        notes: input.notes,
        billedToInvoice: false,
        branchId: input.branchId,
        status: input.scheduledDateTime ? 'Scheduled' : 'Requested',
        createdAt: now,
        updatedAt: now,
        createdBy: actor.name,
        updatedBy: actor.name,
        archivedAt: null,
        revision: 1,
      };
      await database.imagingRequests.add(req);
      await logActivity(
        {
          module: 'Radiology',
          action: 'Imaging Request Created',
          recordId: req.id,
          recordReference: req.referenceNumber,
          demoUser: actor.name,
          role: actor.role,
          branchId: input.branchId,
          summary: `Created imaging request ${req.referenceNumber} (${svc.name}).`,
          route: '/radiology',
        },
        database
      );
      return req;
    }
  );
}
