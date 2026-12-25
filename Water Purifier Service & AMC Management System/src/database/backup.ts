import { db } from './db';
import { seedDatabase } from './seed';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  app: 'Poeage AquaCare';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  return {
    app: 'Poeage AquaCare',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(data: unknown): { valid: boolean; error?: string; recordCount?: number } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = data as Partial<BackupPayload>;
  if (obj.app !== 'Poeage AquaCare') {
    return { valid: false, error: 'Backup file does not belong to Poeage AquaCare.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BACKUP_SCHEMA_VERSION) {
    return { valid: false, error: `Unsupported backup schema version: ${obj.schemaVersion}` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing table data.' };
  }
  let count = 0;
  for (const arr of Object.values(obj.tables)) {
    if (!Array.isArray(arr)) {
      return { valid: false, error: 'Invalid table format in backup file.' };
    }
    count += arr.length;
  }
  return { valid: true, recordCount: count };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const validation = validateBackupPayload(payload);
  if (!validation.valid) {
    throw new Error(validation.error || 'Invalid backup file.');
  }
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const incoming = payload.tables[table.name];
      if (Array.isArray(incoming)) {
        await table.clear();
        if (incoming.length > 0) {
          await table.bulkAdd(incoming);
        }
      }
    }
  });
}

export async function resetDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase(true);
}
