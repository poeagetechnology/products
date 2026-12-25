import { db } from '@/database/db';
import { BRAND_CONFIG } from '@/config/brand';
import { downloadBlob } from '@/utils';

export interface BackupPayload {
  app: string;
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  data: Record<string, any[]>;
  counts: Record<string, number>;
}

const EXCLUDED_TABLES = new Set(['assetBlobs']);

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const data: Record<string, any[]> = {};
  const counts: Record<string, number> = {};

  for (const table of db.tables) {
    if (EXCLUDED_TABLES.has(table.name)) continue;
    const rows = await table.toArray();
    data[table.name] = rows;
    counts[table.name] = rows.length;
  }

  const payload: BackupPayload = {
    app: BRAND_CONFIG.productShortName,
    appVersion: BRAND_CONFIG.applicationVersion,
    schemaVersion: BRAND_CONFIG.schemaVersion,
    exportedAt: new Date().toISOString(),
    data,
    counts,
  };

  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `poeage-learnexam360-backup-${new Date().toISOString().slice(0, 10)}.json`
  );
  return payload;
}

export function validateBackupPayload(raw: unknown): { valid: boolean; error?: string; payload?: BackupPayload } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== BRAND_CONFIG.productShortName) {
    return { valid: false, error: 'Unrecognized backup application identifier.' };
  }
  if (!obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'Backup file is missing data records.' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BRAND_CONFIG.schemaVersion) {
    return { valid: false, error: 'Incompatible backup schema version.' };
  }
  return { valid: true, payload: obj as BackupPayload };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const validTables = db.tables.filter((t) => !EXCLUDED_TABLES.has(t.name) && Array.isArray(payload.data[t.name]));
  await db.transaction('rw', validTables, async () => {
    for (const table of validTables) {
      await table.clear();
      const rows = payload.data[table.name];
      if (rows.length > 0) {
        await table.bulkPut(rows);
      }
    }
  });
}
