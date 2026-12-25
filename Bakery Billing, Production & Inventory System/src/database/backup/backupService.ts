import { db } from '@/database/db';
import { BRANDING } from '@/config/branding';

export interface BackupPayload {
  app: string;
  version: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLES = [
  'bakeryProfiles',
  'branches',
  'categories',
  'products',
  'variants',
  'priceLists',
  'offers',
  'ingredients',
  'packaging',
  'recipes',
  'productionOrders',
  'productionBatches',
  'inventoryBatches',
  'stockMovements',
  'stockTransfers',
  'stockCounts',
  'wastageRecords',
  'customers',
  'loyaltyTransactions',
  'sales',
  'heldCarts',
  'customCakeOrders',
  'customerOrders',
  'deliveries',
  'invoices',
  'payments',
  'salesReturns',
  'cashierSessions',
  'suppliers',
  'purchaseOrders',
  'goodsReceipts',
  'supplierPayments',
  'expenses',
  'employees',
  'attendance',
  'leaveRequests',
  'payroll',
  'equipment',
  'feedback',
  'notifications',
  'activityLogs',
  'counters',
  'settings',
] as const;

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLES) {
    const tbl = db.table(name);
    tables[name] = await tbl.toArray();
  }
  return {
    app: 'POEAGE_BAKERY_ERP',
    version: BRANDING.version,
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  counts?: Record<string, number>;
  totalRecords?: number;
  payload?: BackupPayload;
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid JSON structure: expected an object.' };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'POEAGE_BAKERY_ERP') {
    return { valid: false, error: 'This file is not a valid Poeage Bakery ERP backup.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion !== 1) {
    return { valid: false, error: `Unsupported backup schema version: ${String(obj.schemaVersion)}.` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing database tables.' };
  }

  const counts: Record<string, number> = {};
  let totalRecords = 0;

  for (const name of BACKUP_TABLES) {
    const rows = (obj.tables as Record<string, unknown>)[name];
    if (rows !== undefined && !Array.isArray(rows)) {
      return { valid: false, error: `Table '${name}' must be an array.` };
    }
    const arr = Array.isArray(rows) ? rows : [];
    counts[name] = arr.length;
    totalRecords += arr.length;
  }

  if (totalRecords === 0) {
    return { valid: false, error: 'Backup contains zero records.' };
  }

  return {
    valid: true,
    counts,
    totalRecords,
    payload: obj as BackupPayload,
  };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const tableObjs = BACKUP_TABLES.map((name) => db.table(name));
  await db.transaction('rw', tableObjs, async () => {
    for (const name of BACKUP_TABLES) {
      const tbl = db.table(name);
      await tbl.clear();
      const rows = payload.tables[name];
      if (Array.isArray(rows) && rows.length > 0) {
        await tbl.bulkPut(rows);
      }
    }
  });
}

export async function clearAllDatabaseTables(): Promise<void> {
  const tableObjs = BACKUP_TABLES.map((name) => db.table(name));
  await db.transaction('rw', tableObjs, async () => {
    for (const name of BACKUP_TABLES) {
      await db.table(name).clear();
    }
  });
}
