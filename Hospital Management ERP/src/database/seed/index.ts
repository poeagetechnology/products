import { db, type PoeageHospitalDatabase } from '@/database/db';
import { generateSeedDataset } from './seedGenerator';

let initPromise: Promise<void> | null = null;

export async function initializeDatabaseIfEmpty(database: PoeageHospitalDatabase = db): Promise<void> {
  if (database === db && initPromise) {
    return initPromise;
  }

  const run = async () => {
    const existingSettings = await database.appSettings.get('singleton');
    const branchCount = await database.branches.count();
    if (existingSettings && branchCount > 0) {
      return;
    }
    await seedDatabase(database, false);
  };

  if (database === db) {
    initPromise = run().catch((err) => {
      initPromise = null;
      throw err;
    });
    return initPromise;
  }

  return run();
}

export async function seedDatabase(
  database: PoeageHospitalDatabase = db,
  clearExisting = true
): Promise<void> {
  const data = generateSeedDataset();

  await database.transaction('rw', database.tables, async () => {
    if (clearExisting) {
      await Promise.all(database.tables.map((table) => table.clear()));
    }

    await Promise.all([
      database.hospitalProfiles.bulkPut(data.hospitalProfiles),
      database.branches.bulkPut(data.branches),
      database.users.bulkPut(data.users),
      database.departments.bulkPut(data.departments),
      database.doctors.bulkPut(data.doctors),
      database.patients.bulkPut(data.patients),
      database.appointments.bulkPut(data.appointments),
      database.encounters.bulkPut(data.encounters),
      database.emergencyVisits.bulkPut(data.emergencyVisits),
      database.wards.bulkPut(data.wards),
      database.rooms.bulkPut(data.rooms),
      database.beds.bulkPut(data.beds),
      database.admissions.bulkPut(data.admissions),
      database.bedAssignments.bulkPut(data.bedAssignments),
      database.nursingObservations.bulkPut(data.nursingObservations),
      database.nursingTasks.bulkPut(data.nursingTasks),
      database.shiftHandovers.bulkPut(data.shiftHandovers),
      database.medicalRecords.bulkPut(data.medicalRecords),
      database.prescriptions.bulkPut(data.prescriptions),
      database.referrals.bulkPut(data.referrals),
      database.labTests.bulkPut(data.labTests),
      database.labRequests.bulkPut(data.labRequests),
      database.labRequestItems.bulkPut(data.labRequestItems),
      database.imagingServices.bulkPut(data.imagingServices),
      database.imagingRequests.bulkPut(data.imagingRequests),
      database.operationTheatres.bulkPut(data.operationTheatres),
      database.procedureBookings.bulkPut(data.procedureBookings),
      database.dischargeRecords.bulkPut(data.dischargeRecords),
      database.inventoryItems.bulkPut(data.inventoryItems),
      database.inventoryBatches.bulkPut(data.inventoryBatches),
      database.stockMovements.bulkPut(data.stockMovements),
      database.suppliers.bulkPut(data.suppliers),
      database.purchaseOrders.bulkPut(data.purchaseOrders),
      database.goodsReceipts.bulkPut(data.goodsReceipts),
      database.supplierBills.bulkPut(data.supplierBills),
      database.pharmacySales.bulkPut(data.pharmacySales),
      database.serviceCatalogue.bulkPut(data.serviceCatalogue),
      database.invoices.bulkPut(data.invoices),
      database.payments.bulkPut(data.payments),
      database.paymentAllocations.bulkPut(data.paymentAllocations),
      database.creditNotes.bulkPut(data.creditNotes),
      database.insuranceProviders.bulkPut(data.insuranceProviders),
      database.insuranceClaims.bulkPut(data.insuranceClaims),
      database.insuranceSettlements.bulkPut(data.insuranceSettlements),
      database.expenses.bulkPut(data.expenses),
      database.cashCounters.bulkPut(data.cashCounters),
      database.cashCounterSessions.bulkPut(data.cashCounterSessions),
      database.employees.bulkPut(data.employees),
      database.shifts.bulkPut(data.shifts),
      database.attendance.bulkPut(data.attendance),
      database.leaveRequests.bulkPut(data.leaveRequests),
      database.payrollRecords.bulkPut(data.payrollRecords),
      database.assets.bulkPut(data.assets),
      database.maintenanceTasks.bulkPut(data.maintenanceTasks),
      database.ambulances.bulkPut(data.ambulances),
      database.ambulanceTrips.bulkPut(data.ambulanceTrips),
      database.housekeepingTasks.bulkPut(data.housekeepingTasks),
      database.feedbackTickets.bulkPut(data.feedbackTickets),
      database.notifications.bulkPut(data.notifications),
      database.activityLogs.bulkPut(data.activityLogs),
      database.referenceCounters.bulkPut(data.referenceCounters),
      database.appSettings.put(data.appSettings[0]),
    ]);
  });
}
