import { db, DB_VERSION, type PoeageHotelDatabase } from '@/database/db';
import { BRANDING } from '@/config/branding';

export interface BackupPayload {
  app: string;
  version: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const EXCLUDED_TABLES = new Set<string>();

export async function exportDatabaseBackup(database: PoeageHotelDatabase = db): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of database.tables) {
    if (EXCLUDED_TABLES.has(table.name)) continue;
    tables[table.name] = await table.toArray();
  }
  return {
    app: BRANDING.shortName,
    version: BRANDING.appVersion,
    schemaVersion: DB_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  summary?: { tableCount: number; recordCount: number; exportedAt: string; schemaVersion: number };
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const data = raw as Partial<BackupPayload>;
  if (typeof data.schemaVersion !== 'number' || data.schemaVersion > DB_VERSION) {
    return { valid: false, error: `Unsupported schema version: ${String(data.schemaVersion)}.` };
  }
  if (!data.tables || typeof data.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing required "tables" section.' };
  }
  if (!Array.isArray(data.tables.properties) || data.tables.properties.length === 0) {
    return { valid: false, error: 'Backup must include at least one property record.' };
  }

  let recordCount = 0;
  let tableCount = 0;
  for (const [, rows] of Object.entries(data.tables)) {
    if (!Array.isArray(rows)) {
      return { valid: false, error: 'Backup contains a malformed table entry.' };
    }
    tableCount += 1;
    recordCount += rows.length;
  }

  return {
    valid: true,
    summary: {
      tableCount,
      recordCount,
      exportedAt: data.exportedAt ?? 'Unknown',
      schemaVersion: data.schemaVersion,
    },
  };
}

export async function restoreDatabaseBackup(
  payload: BackupPayload,
  database: PoeageHotelDatabase = db
): Promise<void> {
  const check = validateBackupPayload(payload);
  if (!check.valid) {
    throw new Error(check.error ?? 'Invalid backup payload.');
  }

  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear();
      const rows = payload.tables[table.name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows);
      }
    }
  });
}

export function downloadJsonFile(data: unknown, filename: string): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
