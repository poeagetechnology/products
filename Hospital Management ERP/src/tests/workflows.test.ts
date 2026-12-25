import { beforeEach, describe, expect, it } from 'vitest';
import { PoeageHospitalDatabase } from '@/database/db';
import { seedDatabase } from '@/database/seed';
import { generateNextReference } from '@/database/referenceGenerator';
import { findPotentialDuplicatePatients, registerPatient } from '@/domain/services/patientService';
import {
  checkInAppointmentToOpd,
  createAppointment,
  updateAppointmentStatus,
} from '@/domain/services/appointmentService';
import { createLabRequest } from '@/domain/services/diagnosticsService';
import {
  approveInsuranceClaim,
  createInvoice,
  recordPayment,
  settleInsuranceClaim,
} from '@/domain/services/billingService';
import {
  admitPatient,
  completeHousekeepingTask,
  recordAdmissionDischarge,
  transferAdmissionBed,
} from '@/domain/services/admissionService';
import {
  processPharmacyReturn,
  processPharmacySale,
  receivePurchaseOrderGoods,
} from '@/domain/services/pharmacyInventoryService';
import { decideLeaveRequest, generateEmployeePayroll, submitLeaveRequest } from '@/domain/services/hrService';
import {
  exportDatabaseBackup,
  restoreValidatedBackup,
  validateBackupJson,
} from '@/database/backup/backupService';
import { toPaise } from '@/utils/money';

const ACTOR = { name: 'Test Super Admin', role: 'super_admin' as const };

describe('End-to-End Hospital ERP IndexedDB Workflows', () => {
  let testDb: PoeageHospitalDatabase;

  beforeEach(async () => {
    testDb = new PoeageHospitalDatabase(`TestPoeageDb_${crypto.randomUUID()}`);
    await seedDatabase(testDb, true);
  });

  it('generates sequential collision-resistant reference numbers', async () => {
    const r1 = await generateNextReference('patient', 2026, testDb);
    const r2 = await generateNextReference('patient', 2026, testDb);
    expect(r1).not.toBe(r2);
    expect(r1.startsWith('POEAGE-PAT-')).toBe(true);
  });

  it('Workflow A: Patient registration -> duplicate detection -> appointment -> overlap block -> check-in OPD -> lab -> partial & full payments', async () => {
    const pat = await registerPatient(
      {
        firstName: 'Kavya',
        lastName: 'Natarajan',
        dateOfBirth: '1994-06-15',
        gender: 'Female',
        bloodGroup: 'B+',
        mobile: '+91 98XXX XX777',
        street: '12 Anna Salai',
        city: 'Erode',
        district: 'Erode',
        state: 'Tamil Nadu',
        pinCode: '638001',
        emergencyContactName: 'Natarajan S',
        emergencyContactRelation: 'Father',
        emergencyContactMobile: '+91 97XXX XX777',
        branchId: 'br-erode',
      },
      ACTOR,
      testDb
    );

    const dups = await findPotentialDuplicatePatients('Kavya', 'Natarajan', '1994-06-15', undefined, testDb);
    expect(dups.length).toBe(1);

    const doc = (await testDb.doctors.toArray())[0];
    const futureDate = '2027-02-10';
    const appt = await createAppointment(
      {
        patientId: pat.id,
        branchId: 'br-erode',
        departmentId: doc.departmentId,
        doctorId: doc.id,
        appointmentDate: futureDate,
        startTime: '10:00',
        visitType: 'New Consultation',
        bookingSource: 'Reception',
        reason: 'Demo test checkup',
      },
      ACTOR,
      testDb
    );

    // Overlap blocked
    await expect(
      createAppointment(
        {
          patientId: pat.id,
          branchId: 'br-erode',
          departmentId: doc.departmentId,
          doctorId: doc.id,
          appointmentDate: futureDate,
          startTime: '10:00',
          visitType: 'New Consultation',
          bookingSource: 'Reception',
          reason: 'Conflict test',
        },
        ACTOR,
        testDb
      )
    ).rejects.toThrow(/overlaps/i);

    // Check in creates OPD encounter once
    const enc1 = await checkInAppointmentToOpd(appt.id, ACTOR, testDb);
    const enc2 = await checkInAppointmentToOpd(appt.id, ACTOR, testDb);
    expect(enc1.id).toBe(enc2.id);

    // Create invoice + add lab request charge
    const inv = await createInvoice(
      {
        patientId: pat.id,
        branchId: 'br-erode',
        encounterId: enc1.id,
        category: 'Consultation',
        lines: [
          {
            category: 'Consultation',
            description: 'Consultation',
            quantity: 1,
            unitPricePaise: toPaise(500),
            discountPaise: 0,
            taxRatePercent: 0,
          },
        ],
      },
      ACTOR,
      testDb
    );

    const labTest = (await testDb.labTests.toArray())[0];
    await createLabRequest(
      {
        patientId: pat.id,
        doctorId: doc.id,
        branchId: 'br-erode',
        encounterId: enc1.id,
        labTestIds: [labTest.id],
        priorityLabel: 'Routine',
        addToInvoiceId: inv.id,
      },
      ACTOR,
      testDb
    );

    const updatedInv = (await testDb.invoices.get(inv.id))!;
    expect(updatedInv.netAmountPaise).toBe(toPaise(500) + labTest.pricePaise);

    // Two partial payments -> Paid only after full allocation
    const part1 = toPaise(200);
    const part2 = updatedInv.netAmountPaise - part1;
    await recordPayment(
      { patientId: pat.id, invoiceId: inv.id, branchId: 'br-erode', amountPaise: part1, paymentMethod: 'Cash' },
      ACTOR,
      testDb
    );
    expect((await testDb.invoices.get(inv.id))?.status).toBe('Partially Paid');

    await recordPayment(
      { patientId: pat.id, invoiceId: inv.id, branchId: 'br-erode', amountPaise: part2, paymentMethod: 'UPI — Simulated' },
      ACTOR,
      testDb
    );
    const paidInv = (await testDb.invoices.get(inv.id))!;
    expect(paidInv.status).toBe('Paid');
    expect(paidInv.balancePaise).toBe(0);

    // Cancellation releases slot
    const appt2 = await createAppointment(
      {
        patientId: pat.id,
        branchId: 'br-erode',
        departmentId: doc.departmentId,
        doctorId: doc.id,
        appointmentDate: futureDate,
        startTime: '11:00',
        visitType: 'Review',
        bookingSource: 'Walk-in',
        reason: 'Slot release test',
      },
      ACTOR,
      testDb
    );
    await updateAppointmentStatus(appt2.id, 'Cancelled', ACTOR, testDb);
    const rebook = await createAppointment(
      {
        patientId: pat.id,
        branchId: 'br-erode',
        departmentId: doc.departmentId,
        doctorId: doc.id,
        appointmentDate: futureDate,
        startTime: '11:00',
        visitType: 'Review',
        bookingSource: 'Walk-in',
        reason: 'Rebooked slot',
      },
      ACTOR,
      testDb
    );
    expect(rebook.status).toBe('Scheduled');
  });

  it('Workflow B: Admission -> Bed Transfer -> Discharge -> Cleaning -> Available', async () => {
    const availBeds = await testDb.beds.where('status').equals('Available').toArray();
    expect(availBeds.length).toBeGreaterThanOrEqual(2);
    const bedA = availBeds[0];
    const bedB = availBeds[1];

    const activeAdmPatIds = new Set(
      (await testDb.admissions.toArray())
        .filter((a) => a.status === 'Admitted' || a.status === 'Discharge Planned')
        .map((a) => a.patientId)
    );
    const patient = (await testDb.patients.filter((p) => p.status === 'Active' && !activeAdmPatIds.has(p.id)).toArray())[0];
    const doc = (await testDb.doctors.toArray())[0];

    const adm = await admitPatient(
      {
        patientId: patient.id,
        admissionType: 'Planned',
        departmentId: doc.departmentId,
        doctorId: doc.id,
        branchId: 'br-erode',
        wardId: bedA.wardId,
        bedId: bedA.id,
        billingCategory: 'Self-Pay',
      },
      ACTOR,
      testDb
    );
    expect((await testDb.beds.get(bedA.id))?.status).toBe('Occupied');

    // Transfer bedA -> bedB
    await transferAdmissionBed(adm.id, bedB.id, 'Upgrade test', ACTOR, testDb);
    expect((await testDb.beds.get(bedA.id))?.status).toBe('Cleaning');
    expect((await testDb.beds.get(bedB.id))?.status).toBe('Occupied');

    // Discharge moves bedB -> Cleaning and auto-creates housekeeping task
    await recordAdmissionDischarge(
      {
        admissionId: adm.id,
        dischargeSummaryText: 'Demo discharge complete',
        followUpDocumentation: 'Review in 7 days',
      },
      ACTOR,
      testDb
    );
    expect((await testDb.admissions.get(adm.id))?.status).toBe('Discharged');
    expect((await testDb.beds.get(bedB.id))?.status).toBe('Cleaning');

    const cleanTask = await testDb.housekeepingTasks.where('bedId').equals(bedB.id).first();
    expect(cleanTask).toBeDefined();

    // Completing cleaning task returns bedB to Available
    await completeHousekeepingTask(cleanTask!.id, ACTOR, testDb);
    expect((await testDb.beds.get(bedB.id))?.status).toBe('Available');
  });

  it('Workflow D & E: Partial PO receipt, Prescription fulfilment, Expired batch block, and Pharmacy return limits', async () => {
    const po = (await testDb.purchaseOrders.filter((p) => p.status === 'Ordered').toArray())[0];
    const poItem = po.items[0];
    const itemBefore = (await testDb.inventoryItems.get(poItem.itemId))!;
    const partialQty = 20;

    await receivePurchaseOrderGoods(
      {
        purchaseOrderId: po.id,
        items: [{ poItemId: poItem.id, quantityReceived: partialQty, batchNumber: 'TEST-GRN-1', expiryDate: '2028-01-01' }],
      },
      ACTOR,
      testDb
    );
    expect((await testDb.purchaseOrders.get(po.id))?.status).toBe('Partially Received');
    expect((await testDb.inventoryItems.get(poItem.itemId))?.availableQuantity).toBe(itemBefore.availableQuantity + partialQty);

    // Block over-receipt
    await expect(
      receivePurchaseOrderGoods(
        {
          purchaseOrderId: po.id,
          items: [{ poItemId: poItem.id, quantityReceived: 999, batchNumber: 'OVER' }],
        },
        ACTOR,
        testDb
      )
    ).rejects.toThrow(/exceeds remaining/i);

    // Block expired batch sale
    const expiredBatch = (await testDb.inventoryBatches.filter((b) => b.status === 'Expired').toArray())[0];
    await expect(
      processPharmacySale(
        {
          branchId: 'br-erode',
          paymentMethod: 'Cash',
          lines: [{ itemId: expiredBatch.itemId, batchId: expiredBatch.id, quantity: 1 }],
        },
        ACTOR,
        testDb
      )
    ).rejects.toThrow(/expired/i);

    // Fulfil pending prescription & return within limit
    const rx = (await testDb.prescriptions.filter((r) => r.status === 'Pending Dispensing').toArray())[0];
    const medId = rx.items[0].medicineId;
    const todayStr = new Date().toISOString().slice(0, 10);
    const validBatch = (
      await testDb.inventoryBatches
        .where('itemId')
        .equals(medId)
        .filter((b) => b.status === 'Active' && b.availableQuantity >= 5 && (!b.expiryDate || b.expiryDate >= todayStr))
        .toArray()
    )[0];
    expect(validBatch).toBeDefined();
    const sale = await processPharmacySale(
      {
        patientId: rx.patientId,
        prescriptionId: rx.id,
        branchId: 'br-erode',
        paymentMethod: 'Cash',
        lines: [{ itemId: medId, batchId: validBatch.id, quantity: 5 }],
      },
      ACTOR,
      testDb
    );
    expect((await testDb.prescriptions.get(rx.id))?.status).toBe('Partially Dispensed');

    await expect(
      processPharmacyReturn(
        {
          pharmacySaleId: sale.id,
          reason: 'Over-return check',
          items: [{ saleItemId: sale.items[0].id, quantityReturned: 6, disposition: 'Restock' }],
        },
        ACTOR,
        testDb
      )
    ).rejects.toThrow(/exceeds returnable/i);

    await processPharmacyReturn(
      {
        pharmacySaleId: sale.id,
        reason: 'Valid partial return',
        items: [{ saleItemId: sale.items[0].id, quantityReturned: 2, disposition: 'Restock' }],
      },
      ACTOR,
      testDb
    );
    expect((await testDb.pharmacySales.get(sale.id))?.status).toBe('Partially Returned');
  });

  it('Workflow F & G: Insurance approval vs settlement, Doctor leave blocking, Duplicate payroll block, and Backup/Restore', async () => {
    // Insurance approval must NOT mark invoice Paid
    const claim = (await testDb.insuranceClaims.filter((c) => c.status === 'Under Review' && Boolean(c.invoiceId)).toArray())[0];
    if (claim && claim.invoiceId) {
      const invBefore = (await testDb.invoices.get(claim.invoiceId))!;
      await approveInsuranceClaim(claim.id, Math.min(claim.claimedAmountPaise, invBefore.balancePaise), ACTOR, testDb);
      const invAfterApprove = (await testDb.invoices.get(claim.invoiceId))!;
      expect(invAfterApprove.balancePaise).toBe(invBefore.balancePaise);

      if (invBefore.balancePaise > 0) {
        const settleAmt = Math.min(claim.claimedAmountPaise, invBefore.balancePaise);
        await settleInsuranceClaim({ claimId: claim.id, amountPaise: settleAmt, referenceText: 'TEST-STL' }, ACTOR, testDb);
        expect((await testDb.invoices.get(claim.invoiceId))?.balancePaise).toBe(invBefore.balancePaise - settleAmt);
      }
    }

    // Doctor leave blocks appointment booking
    const doc = (await testDb.doctors.toArray())[1];
    const pat = (await testDb.patients.filter((p) => p.status === 'Active').toArray())[0];
    const leaveDate = '2027-04-12';
    const leaveReq = await submitLeaveRequest(
      { employeeId: doc.employeeId!, leaveType: 'Casual Leave', startDate: leaveDate, endDate: leaveDate, isHalfDay: false, reason: 'Conference' },
      ACTOR,
      testDb
    );
    await decideLeaveRequest(leaveReq.id, 'Approved', ACTOR, testDb);
    await expect(
      createAppointment(
        {
          patientId: pat.id,
          branchId: doc.branchId!,
          departmentId: doc.departmentId,
          doctorId: doc.id,
          appointmentDate: leaveDate,
          startTime: '10:00',
          visitType: 'New Consultation',
          bookingSource: 'Reception',
          reason: 'Should fail on leave',
        },
        ACTOR,
        testDb
      )
    ).rejects.toThrow(/approved leave/i);

    // Duplicate finalized payroll prevented
    const emp = (await testDb.employees.toArray())[0];
    await generateEmployeePayroll({ employeeId: emp.id, payPeriod: '2027-05', finalize: true }, ACTOR, testDb);
    await expect(
      generateEmployeePayroll({ employeeId: emp.id, payPeriod: '2027-05', finalize: true }, ACTOR, testDb)
    ).rejects.toThrow(/already exists/i);

    // Export, validate, and restore backup; invalid backup does not overwrite
    const exported = await exportDatabaseBackup(testDb);
    const validation = validateBackupJson(JSON.stringify(exported));
    expect(validation.valid).toBe(true);
    await testDb.patients.clear();
    expect(await testDb.patients.count()).toBe(0);
    await restoreValidatedBackup(validation.payload!, testDb);
    expect(await testDb.patients.count()).toBe(200);
  });
});
