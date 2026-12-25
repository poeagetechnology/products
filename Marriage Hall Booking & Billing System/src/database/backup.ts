import { db } from './db';
import { triggerDownload } from '@/utils/export';
import { seedDatabaseIfEmpty } from './seed';

const SCHEMA_VERSION = 1;

const BACKUP_TABLES = [
  'branches',
  'halls',
  'facilities',
  'bookingPackages',
  'hallTariffs',
  'specialDates',
  'customers',
  'enquiries',
  'followUps',
  'quotations',
  'bookings',
  'bookingHolds',
  'bookingAgreements',
  'bookingReschedules',
  'bookingCancellations',
  'bookingPaymentMilestones',
  'guestRooms',
  'roomReservations',
  'guestGroups',
  'parkingAreas',
  'functionChecklists',
  'decorationAssignments',
  'cateringArrangements',
  'serviceCatalogue',
  'bookingServices',
  'equipment',
  'equipmentAllocations',
  'kitchenConsumables',
  'utilityMeters',
  'utilityReadings',
  'maintenanceRecords',
  'housekeepingTasks',
  'vendors',
  'vendorBookings',
  'purchaseOrders',
  'employees',
  'dutyAssignments',
  'attendance',
  'staffPayments',
  'invoices',
  'customerPayments',
  'securityDeposits',
  'refunds',
  'expenses',
  'vendorBills',
  'vendorPayments',
  'handoverRecords',
  'checkoutRecords',
  'documents',
  'notifications',
  'activityLogs',
  'sequenceCounters',
  'settings',
] as const;

export interface BackupPayload {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportBackupJSON(): Promise<number> {
  const tables: Record<string, unknown[]> = {};
  let totalRecords = 0;
  for (const name of BACKUP_TABLES) {
    const tbl = (db as unknown as Record<string, { toArray: () => Promise<unknown[]> }>)[name];
    if (tbl) {
      const rows = await tbl.toArray();
      tables[name] = rows;
      totalRecords += rows.length;
    }
  }
  const payload: BackupPayload = {
    app: 'Poeage Marriage Hall Booking & Billing System',
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const stamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `poeage-hall-backup-${stamp}.json`);
  return totalRecords;
}

export async function restoreBackupJSON(file: File): Promise<{ totalRestored: number; tableCount: number }> {
  const text = await file.text();
  let parsed: BackupPayload;
  try {
    parsed = JSON.parse(text) as BackupPayload;
  } catch {
    throw new Error('Invalid JSON backup file.');
  }
  if (!parsed || parsed.schemaVersion !== SCHEMA_VERSION || !parsed.tables || typeof parsed.tables !== 'object') {
    throw new Error('Backup schema version is incompatible or missing tables.');
  }

  let totalRestored = 0;
  let tableCount = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const name of BACKUP_TABLES) {
      const rows = parsed.tables[name];
      if (!Array.isArray(rows)) continue;
      const tbl = (db as unknown as Record<string, { clear: () => Promise<void>; bulkPut: (r: unknown[]) => Promise<void> }>)[name];
      if (!tbl) continue;
      await tbl.clear();
      if (rows.length > 0) {
        await tbl.bulkPut(rows);
      }
      totalRestored += rows.length;
      tableCount += 1;
    }
  });
  return { totalRestored, tableCount };
}

export async function resetDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const t of db.tables) {
      await t.clear();
    }
  });
  await seedDatabaseIfEmpty(true);
}

export async function getStorageSummary(): Promise<Array<{ table: string; count: number }>> {
  const result: Array<{ table: string; count: number }> = [];
  for (const name of BACKUP_TABLES) {
    const tbl = (db as unknown as Record<string, { count: () => Promise<number> }>)[name];
    if (tbl) {
      result.push({ table: name, count: await tbl.count() });
    }
  }
  return result;
}
