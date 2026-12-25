import { db } from '@/database/db';
import { BRAND_CONFIG } from '@/config/brand';

export interface BackupPayload {
  appId: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  recordCounts: Record<string, number>;
  tables: Record<string, unknown[]>;
}

const APP_ID = 'poeage-littlesteps360';

export async function createBackupJSON(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  const recordCounts: Record<string, number> = {};

  for (const table of db.tables) {
    const rows = await table.toArray();
    tables[table.name] = rows;
    recordCounts[table.name] = rows.length;
  }

  return {
    appId: APP_ID,
    appVersion: BRAND_CONFIG.appVersion,
    schemaVersion: BRAND_CONFIG.schemaVersion,
    exportedAt: new Date().toISOString(),
    recordCounts,
    tables,
  };
}

export function validateBackupPayload(data: unknown): { valid: boolean; errors: string[]; summary?: { exportedAt: string; totalRecords: number; tableCount: number } } {
  const errors: string[] = [];
  if (!data || typeof data !== 'object') {
    return { valid: false, errors: ['Backup file is not a valid JSON object.'] };
  }
  const obj = data as Partial<BackupPayload>;
  if (obj.appId !== APP_ID) {
    errors.push(`Invalid application identifier (expected "${APP_ID}").`);
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BRAND_CONFIG.schemaVersion) {
    errors.push('Incompatible database schema version.');
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    errors.push('Missing database tables payload.');
  }
  if (errors.length > 0) return { valid: false, errors };

  const tableKeys = Object.keys(obj.tables!);
  let totalRecords = 0;
  for (const k of tableKeys) {
    if (!Array.isArray(obj.tables![k])) {
      errors.push(`Table "${k}" is not a valid array.`);
    } else {
      totalRecords += (obj.tables![k] as unknown[]).length;
    }
  }
  if (errors.length > 0) return { valid: false, errors };

  return {
    valid: true,
    errors: [],
    summary: {
      exportedAt: obj.exportedAt ?? 'Unknown',
      totalRecords,
      tableCount: tableKeys.length,
    },
  };
}

export async function restoreFromBackupJSON(payload: BackupPayload): Promise<{ restoredTables: number; restoredRows: number }> {
  const validation = validateBackupPayload(payload);
  if (!validation.valid) {
    throw new Error(validation.errors.join(' '));
  }

  let restoredTables = 0;
  let restoredRows = 0;

  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      if (Array.isArray(payload.tables[table.name])) {
        await table.clear();
        const rows = payload.tables[table.name];
        if (rows.length > 0) {
          await table.bulkPut(rows as any[]);
          restoredRows += rows.length;
        }
        restoredTables++;
      }
    }
  });

  return { restoredTables, restoredRows };
}

export function downloadBackupFile(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-littlesteps360-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
