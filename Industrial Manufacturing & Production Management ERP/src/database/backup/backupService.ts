import { db, logActivity } from '@/database/db';
import { seedDatabase } from '@/database/seed/seedData';
import { BRAND } from '@/config/brand';

export interface BackupPayload {
  app: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const EXPECTED_APP = BRAND.shortName;
const CURRENT_SCHEMA_VERSION = 1;

export async function exportBackupJSON(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  const payload: BackupPayload = {
    app: EXPECTED_APP,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
  await logActivity('Settings', 'backup', 'BACKUP', 'Exported local JSON database backup.');
  return payload;
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  recordCount: number;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a valid JSON object.', recordCount: 0 };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== EXPECTED_APP) {
    return { valid: false, error: `Invalid backup source. Expected "${EXPECTED_APP}".`, recordCount: 0 };
  }
  if (obj.schemaVersion !== CURRENT_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Incompatible schema version (${obj.schemaVersion}). Expected version ${CURRENT_SCHEMA_VERSION}.`,
      recordCount: 0,
    };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing table data.', recordCount: 0 };
  }
  let count = 0;
  for (const [k, rows] of Object.entries(obj.tables)) {
    if (!Array.isArray(rows)) {
      return { valid: false, error: `Table "${k}" is not a valid array.`, recordCount: 0 };
    }
    count += rows.length;
  }
  if (count === 0) {
    return { valid: false, error: 'Backup contains zero records.', recordCount: 0 };
  }
  return { valid: true, payload: obj as BackupPayload, recordCount: count };
}

export async function restoreBackupJSON(raw: unknown): Promise<{ restoredCount: number }> {
  const check = validateBackupPayload(raw);
  if (!check.valid || !check.payload) {
    throw new Error(check.error ?? 'Invalid backup payload.');
  }
  const tableNames = new Set(db.tables.map((t) => t.name));

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (tableNames.has(table.name) && Array.isArray(check.payload!.tables[table.name])) {
        await table.clear();
        const rows = check.payload!.tables[table.name];
        if (rows.length > 0) {
          await table.bulkPut(rows);
        }
      }
    }
  });

  await logActivity('Settings', 'backup', 'RESTORE', `Restored ${check.recordCount} records from backup.`);
  return { restoredCount: check.recordCount };
}

export async function resetDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase();
  await logActivity('Settings', 'reset', 'DEMO-RESET', 'Database reset to fresh demonstration seed data.');
}
