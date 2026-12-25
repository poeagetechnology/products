import { db, DB_SCHEMA_VERSION } from '@/database/db';

export interface BackupPayload {
  app: 'Poeage SolarFlow CRM';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLES = [
  'branches',
  'warehouses',
  'employees',
  'installationTeams',
  'customers',
  'customerSites',
  'leads',
  'leadFollowUps',
  'electricityAssessments',
  'siteSurveys',
  'solarSystemEstimates',
  'quotations',
  'installationProjects',
  'projectTasks',
  'engineeringDocuments',
  'bomItems',
  'materialRequests',
  'appointments',
  'utilityApplications',
  'subsidyApplications',
  'commissioningRecords',
  'products',
  'inventoryBalances',
  'stockMovements',
  'serializedEquipment',
  'stockTransfers',
  'stockAdjustments',
  'suppliers',
  'purchaseOrders',
  'goodsReceipts',
  'purchaseReturns',
  'supplierPayments',
  'installedSolarSystems',
  'equipmentAssets',
  'energyPerformanceRecords',
  'serviceRequests',
  'workOrders',
  'amcContracts',
  'maintenanceOccurrences',
  'warrantyRecords',
  'rmaRequests',
  'paymentMilestones',
  'invoices',
  'customerPayments',
  'expenses',
  'attendanceRecords',
  'notifications',
  'documents',
  'activityLogs',
  'numberSequences',
  'settings',
] as const;

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLES) {
    const table = db.table(name);
    tables[name] = await table.toArray();
  }
  return {
    app: 'Poeage SolarFlow CRM',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  recordCounts?: Record<string, number>;
  totalRecords?: number;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.app !== 'Poeage SolarFlow CRM') {
    return { valid: false, error: 'Unrecognized backup file format (missing Poeage SolarFlow CRM marker).' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > DB_SCHEMA_VERSION) {
    return { valid: false, error: `Incompatible schema version: ${String(obj.schemaVersion)}.` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing table data.' };
  }
  const tables = obj.tables as Record<string, unknown>;
  const recordCounts: Record<string, number> = {};
  let totalRecords = 0;

  for (const [k, v] of Object.entries(tables)) {
    if (!Array.isArray(v)) {
      return { valid: false, error: `Table "${k}" is not a valid array.` };
    }
    recordCounts[k] = v.length;
    totalRecords += v.length;
  }

  return { valid: true, recordCounts, totalRecords };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const check = validateBackupPayload(payload);
  if (!check.valid) {
    throw new Error(check.error || 'Invalid backup payload.');
  }

  const dexieTables = BACKUP_TABLES.map((name) => db.table(name));
  await db.transaction('rw', dexieTables, async () => {
    for (const name of BACKUP_TABLES) {
      const table = db.table(name);
      await table.clear();
      const rows = payload.tables[name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows);
      }
    }
  });
}

export function downloadBackupJson(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-solarflow-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
