import { db, logActivity } from '@/database/db';
import { BRANDING } from '@/lib/branding';

export interface BackupPayload {
  appName: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  note: string;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    // Skip binary blob table in JSON backup
    if (table.name === 'mediaBlobs') continue;
    tables[table.name] = await table.toArray();
  }
  return {
    appName: BRANDING.productName,
    appVersion: BRANDING.version,
    schemaVersion: db.verno,
    exportedAt: new Date().toISOString(),
    note: 'Metadata JSON backup (does not contain binary media blobs). Demonstration environment only.',
    tables,
  };
}

export function validateBackupPayload(data: unknown): { valid: boolean; error?: string; counts?: Record<string, number> } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Invalid backup file format (expected JSON object).' };
  }
  const obj = data as Partial<BackupPayload>;
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing required "tables" section.' };
  }
  if (!obj.schemaVersion || typeof obj.schemaVersion !== 'number') {
    return { valid: false, error: 'Backup is missing valid schemaVersion.' };
  }
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj.tables)) {
    if (!Array.isArray(v)) {
      return { valid: false, error: `Invalid table array for "${k}".` };
    }
    counts[k] = v.length;
  }
  return { valid: true, counts };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<{ restoredTables: number; totalRecords: number }> {
  let restoredTables = 0;
  let totalRecords = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (table.name === 'mediaBlobs') continue;
      const rows = payload.tables[table.name];
      if (Array.isArray(rows)) {
        await table.clear();
        if (rows.length > 0) {
          await table.bulkPut(rows as never[]);
          totalRecords += rows.length;
        }
        restoredTables++;
      }
    }
  });
  await logActivity('Settings', 'Restored', 'BACKUP', `Restored ${totalRecords} records across ${restoredTables} tables from JSON backup.`);
  return { restoredTables, totalRecords };
}
