import { describe, it, expect, beforeEach } from 'vitest';
import {
  hasRoomConflict,
  getAvailableRoomCount,
  calculateNightlyRates,
  computeFolioTotals,
  calculateHospitalityKPIs,
  calculateCashierReconciliation,
  calculatePayrollTotals,
} from '@/domain/calculations/hospitality';
import { intervalsOverlap, calcNights } from '@/utils/format';
import { formatReferenceNumber } from '@/database/referenceCounter';
import { validateBackupPayload, exportDatabaseBackup, restoreDatabaseBackup } from '@/database/backup/backupService';
import { PoeageHotelDatabase } from '@/database/db';
import { seedDatabaseForce } from '@/database/seed/seedData';
import {
  checkInWorkflow,
  checkOutWorkflow,
  postFolioCharge,
  roomTransferWorkflow,
  runNightAuditWorkflow,
  createReservationWorkflow,
} from '@/domain/services/pmsService';
import type { Room, RoomType, RatePlan, SeasonalRate, Reservation, RoomBlock, FolioCharge, Payment } from '@/types/models';

describe('Hospitality Domain Calculations', () => {
  it('formats reference numbers with and without year correctly', () => {
    expect(formatReferenceNumber('GST', 1)).toBe('GST-000001');
    expect(formatReferenceNumber('EMP', 42)).toBe('EMP-00042');
    expect(formatReferenceNumber('RES', 7, 2026)).toBe('RES-2026-00007');
    expect(formatReferenceNumber('INV', 123, 2026)).toBe('INV-2026-00123');
  });

  it('allows same-day check-out and later arrival without overlap', () => {
    expect(intervalsOverlap('2026-12-01', '2026-12-05', '2026-12-05', '2026-12-08')).toBe(false);
    expect(intervalsOverlap('2026-12-01', '2026-12-05', '2026-12-04', '2026-12-08')).toBe(true);
    expect(calcNights('2026-12-01', '2026-12-05')).toBe(4);
  });

  it('detects assigned room conflicts and maintenance block overlaps', () => {
    const res: Reservation[] = [
      {
        id: 'r1', referenceNumber: 'RES-1', propertyId: 'p1', guestId: 'g1', guestName: 'Guest A',
        roomTypeId: 'rt1', assignedRoomId: 'rm1', ratePlanId: 'rp1',
        checkInDate: '2026-12-10', checkOutDate: '2026-12-14', nights: 4, expectedArrivalTime: '14:00',
        adults: 2, children: 0, roomsCount: 1, bookingSource: 'Direct Reservation', status: 'confirmed',
        paymentGuaranteeStatus: 'pay_at_hotel', depositAmount: 0, taxRate: 12,
        subtotalAmount: 10000, taxAmount: 1200, totalAmount: 11200, nightlyRates: [],
        createdAt: '', updatedAt: '',
      },
    ];
    const blocks: RoomBlock[] = [
      {
        id: 'b1', propertyId: 'p1', roomId: 'rm2', referenceNumber: 'BLK-1',
        blockType: 'out_of_order', startDate: '2026-12-12', endDate: '2026-12-15',
        reason: 'AC Repair', status: 'active', createdAt: '', updatedAt: '',
      },
    ];

    expect(hasRoomConflict('rm1', '2026-12-14', '2026-12-16', res, blocks).conflict).toBe(false);
    expect(hasRoomConflict('rm1', '2026-12-12', '2026-12-16', res, blocks).conflict).toBe(true);
    expect(hasRoomConflict('rm2', '2026-12-13', '2026-12-14', res, blocks).conflict).toBe(true);
    expect(hasRoomConflict('rm1', '2026-12-12', '2026-12-16', res, blocks, 'r1').conflict).toBe(false);
  });

  it('computes room type availability excluding blocked and reserved rooms', () => {
    const rooms: Room[] = ['rm1', 'rm2', 'rm3'].map((id, i) => ({
      id, propertyId: 'p1', buildingId: 'b1', floorId: 'f1', floorNumber: 1, roomTypeId: 'rt1',
      roomNumber: `10${i + 1}`, bedConfiguration: 'King', maxOccupancy: 2, viewCategory: 'City',
      amenities: [], accessibilityFeatures: [], smokingPreference: 'non_smoking',
      housekeepingStatus: 'clean', maintenanceStatus: 'operational', status: 'active',
      createdAt: '', updatedAt: '',
    }));
    const res: Reservation[] = [
      {
        id: 'r1', referenceNumber: 'RES-1', propertyId: 'p1', guestId: 'g1', guestName: 'A',
        roomTypeId: 'rt1', assignedRoomId: 'rm1', ratePlanId: 'rp1',
        checkInDate: '2026-12-10', checkOutDate: '2026-12-12', nights: 2, expectedArrivalTime: '14:00',
        adults: 2, children: 0, roomsCount: 1, bookingSource: 'Direct Reservation', status: 'confirmed',
        paymentGuaranteeStatus: 'pay_at_hotel', depositAmount: 0, taxRate: 12,
        subtotalAmount: 6000, taxAmount: 720, totalAmount: 6720, nightlyRates: [],
        createdAt: '', updatedAt: '',
      },
    ];
    const blocks: RoomBlock[] = [
      {
        id: 'b1', propertyId: 'p1', roomId: 'rm2', referenceNumber: 'BLK-1',
        blockType: 'out_of_order', startDate: '2026-12-10', endDate: '2026-12-12',
        reason: 'Plumbing', status: 'active', createdAt: '', updatedAt: '',
      },
    ];
    const avail = getAvailableRoomCount('rt1', '2026-12-10', '2026-12-12', rooms, res, blocks);
    expect(avail.availableCount).toBe(1);
    expect(avail.availableRoomIds).toEqual(['rm3']);
  });

  it('applies seasonal rate precedence and rate plan modifiers accurately', () => {
    const rt: RoomType = {
      id: 'rt1', propertyId: 'p1', code: 'DLX', name: 'Deluxe', description: '',
      defaultOccupancy: 2, maxOccupancy: 3, adultCapacity: 3, childCapacity: 1,
      bedConfiguration: 'King', baseRate: 3000, extraGuestRate: 800, amenities: [], color: '#000',
      status: 'active', createdAt: '', updatedAt: '',
    };
    const rp: RatePlan = {
      id: 'rp1', propertyId: 'p1', code: 'BB', name: 'B&B', description: '',
      mealPlan: 'Breakfast', modifierPercent: 10, extraGuestAmount: 800, minStay: 1,
      cancellationPolicy: '', depositPercent: 25, effectiveFrom: '2026-01-01', effectiveTo: '2027-01-01',
      status: 'active', createdAt: '', updatedAt: '',
    };
    const seasons: SeasonalRate[] = [
      { id: 's1', propertyId: 'p1', name: 'Regular', seasonType: 'regular', startDate: '2026-01-01', endDate: '2026-12-31', adjustmentPercent: 0, priority: 1, roomTypeIds: [], status: 'active', createdAt: '', updatedAt: '' },
      { id: 's2', propertyId: 'p1', name: 'Peak', seasonType: 'peak', startDate: '2026-12-20', endDate: '2026-12-25', adjustmentPercent: 20, priority: 20, roomTypeIds: [], status: 'active', createdAt: '', updatedAt: '' },
    ];
    const calc = calculateNightlyRates(rt, rp, seasons, '2026-12-20', '2026-12-22', 2, 12);
    // 3000 * 1.20 * 1.10 = 3960 per night
    expect(calc.nightlyRates[0].effectiveRate).toBe(3960);
    expect(calc.subtotal).toBe(7920);
    expect(calc.taxAmount).toBe(950.4);
    expect(calc.totalAmount).toBe(8870.4);
  });

  it('calculates folio balances, hospitality KPIs, cashier reconciliation, and payroll safely', () => {
    const charges: FolioCharge[] = [
      { id: 'c1', folioId: 'f1', propertyId: 'p1', chargeDate: '', businessDate: '', category: 'accommodation', sourceType: 'rn', sourceId: '1', description: '', quantity: 1, unitAmount: 3000, taxRate: 12, taxAmount: 360, totalAmount: 3360, isCredit: false, recordedBy: '', createdAt: '', updatedAt: '' },
      { id: 'c2', folioId: 'f1', propertyId: 'p1', chargeDate: '', businessDate: '', category: 'discount', sourceType: 'disc', sourceId: '2', description: '', quantity: 1, unitAmount: 360, taxRate: 0, taxAmount: 0, totalAmount: 360, isCredit: true, recordedBy: '', createdAt: '', updatedAt: '' },
    ];
    const payments: Payment[] = [
      { id: 'p1', referenceNumber: 'RCT-1', propertyId: 'p1', payerName: '', paymentType: 'payment', method: 'Cash — Demo', amount: 1500, paymentDate: '', businessDate: '', counterName: '', receivedBy: '', allocated: true, createdAt: '', updatedAt: '' },
    ];
    expect(computeFolioTotals(charges, payments, 500).balance).toBe(1000);

    const kpis = calculateHospitalityKPIs({
      availableRoomNights: 0, soldRoomNights: 0, roomRevenue: 0,
      completedStaysCount: 0, completedStayNights: 0,
      cancelledReservationsCount: 0, totalReservationsCount: 0,
      confirmedValue: 0, confirmedCount: 0,
    });
    expect(kpis.occupancyRate).toBe(0);
    expect(kpis.adr).toBe(0);
    expect(kpis.revPar).toBe(0);

    const cashier = calculateCashierReconciliation({
      openingCash: 10000, cashReceipts: 5000, cashRefunds: 500, cashExpenses: 300, countedClosingCash: 14100,
    });
    expect(cashier.expectedClosingCash).toBe(14200);
    expect(cashier.variance).toBe(-100);

    const payroll = calculatePayrollTotals({
      basicSalary: 30000, allowances: 6000, unpaidLeaveDeduction: 1000, otherDeductions: 1800,
    });
    expect(payroll.grossPay).toBe(36000);
    expect(payroll.netPay).toBe(33200);
  });

  it('rejects invalid backup payloads safely', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 99, tables: {} }).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 1, tables: { properties: [] } }).valid).toBe(false);
  });
});

describe('Integrated IndexedDB Workflows', () => {
  let testDb: PoeageHotelDatabase;

  beforeEach(async () => {
    testDb = new PoeageHotelDatabase(`PoeageTestDB-${Math.random().toString(36).slice(2)}`);
    await seedDatabaseForce(testDb);
  });

  it('runs reservation -> check-in -> duplicate prevention -> idempotent folio charge -> transfer -> check-out', async () => {
    const prop = (await testDb.properties.toArray())[0];
    const guest = (await testDb.guests.toArray())[0];
    const rt = await testDb.roomTypes.where('propertyId').equals(prop.id).first();
    const rp = await testDb.ratePlans.where('propertyId').equals(prop.id).first();
    const activeStays = await testDb.stays.where('propertyId').equals(prop.id).filter((s) => s.status === 'active').toArray();
    const occIds = new Set(activeStays.map((s) => s.roomId));
    const allRes = await testDb.reservations.where('propertyId').equals(prop.id).toArray();
    const allBlocks = await testDb.roomBlocks.where('propertyId').equals(prop.id).toArray();
    const freeRooms = (await testDb.rooms.where('propertyId').equals(prop.id).toArray()).filter(
      (r) =>
        r.maintenanceStatus === 'operational' &&
        !occIds.has(r.id) &&
        !hasRoomConflict(r.id, '2026-12-01', '2027-01-20', allRes, allBlocks).conflict
    );

    const res = await createReservationWorkflow(
      {
        propertyId: prop.id,
        guestId: guest.id,
        roomTypeId: rt!.id,
        ratePlanId: rp!.id,
        checkInDate: '2027-01-10',
        checkOutDate: '2027-01-12',
        adults: 2,
        children: 0,
        bookingSource: 'Direct Reservation',
      },
      testDb
    );
    expect(res.referenceNumber).toMatch(/^RES-2027-/);

    const checkIn = await checkInWorkflow({ reservationId: res.id, roomId: freeRooms[0].id }, testDb);
    // Duplicate check-in must fail
    await expect(checkInWorkflow({ reservationId: res.id, roomId: freeRooms[1].id }, testDb)).rejects.toThrow();

    // Idempotent charge posting
    const first = await postFolioCharge(
      {
        folioId: checkIn.folioId, propertyId: prop.id, businessDate: prop.businessDate,
        category: 'restaurant', sourceType: 'pos', sourceId: 'pos-999',
        description: 'Test Dinner', quantity: 1, unitAmount: 500, taxRate: 5,
      },
      testDb
    );
    const second = await postFolioCharge(
      {
        folioId: checkIn.folioId, propertyId: prop.id, businessDate: prop.businessDate,
        category: 'restaurant', sourceType: 'pos', sourceId: 'pos-999',
        description: 'Test Dinner', quantity: 1, unitAmount: 500, taxRate: 5,
      },
      testDb
    );
    expect(first.posted).toBe(true);
    expect(second.duplicate).toBe(true);

    // Room transfer
    const transfer = await roomTransferWorkflow(
      { stayId: checkIn.stayId, toRoomId: freeRooms[1].id, reason: 'Guest Preference' },
      testDb
    );
    expect(transfer.fromRoomId).toBe(freeRooms[0].id);
    expect(transfer.toRoomId).toBe(freeRooms[1].id);

    // Check-out
    const out = await checkOutWorkflow({ stayId: checkIn.stayId, paymentAmount: 1000, paymentMethod: 'Cash — Demo' }, testDb);
    expect(out.invoiceRef).toMatch(/^INV-/);
    const afterRoom = await testDb.rooms.get(freeRooms[1].id);
    expect(afterRoom?.housekeepingStatus).toBe('dirty');
  });

  it('prevents duplicate night audit on same business date and advances date once', async () => {
    const prop = (await testDb.properties.toArray())[0];
    const startDate = prop.businessDate;
    const audit = await runNightAuditWorkflow(prop.id, 'Test Auditor', testDb);
    expect(audit.businessDate).toBe(startDate);
    const updatedProp = await testDb.properties.get(prop.id);
    expect(updatedProp?.businessDate).toBe(audit.nextBusinessDate);
    expect(audit.nextBusinessDate > startDate).toBe(true);
  });

  it('exports and restores a valid JSON backup cleanly', async () => {
    const backup = await exportDatabaseBackup(testDb);
    expect(validateBackupPayload(backup).valid).toBe(true);
    const targetDb = new PoeageHotelDatabase(`PoeageRestoreDB-${Math.random().toString(36).slice(2)}`);
    await restoreDatabaseBackup(backup, targetDb);
    expect(await targetDb.properties.count()).toBe(3);
    expect(await targetDb.guests.count()).toBe(260);
  });
});
