import { db, logActivity } from './db';
import { seedDatabase } from './seed';

export const BACKUP_SCHEMA_VERSION = 1;

export interface BackupPayload {
  appName: 'Poeage GrowthDesk';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportBackupJSON(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  return {
    appName: 'Poeage GrowthDesk',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function downloadBackupFile(payload: BackupPayload): void {
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `poeage-growthdesk-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(raw: unknown): {
  valid: boolean;
  error?: string;
  counts?: Record<string, number>;
  payload?: BackupPayload;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Backup file must be a valid JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (obj.appName !== 'Poeage GrowthDesk') {
    return { valid: false, error: 'Unrecognized backup file (appName mismatch).' };
  }
  if (obj.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      valid: false,
      error: `Incompatible schema version: expected ${BACKUP_SCHEMA_VERSION}.`,
    };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing table data.' };
  }
  const tables = obj.tables as Record<string, unknown>;
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(tables)) {
    if (!Array.isArray(v)) {
      return { valid: false, error: `Invalid table data for "${k}".` };
    }
    counts[k] = v.length;
  }
  return { valid: true, counts, payload: raw as BackupPayload };
}

export async function restoreBackupPayload(payload: BackupPayload): Promise<void> {
  const validTableNames = new Set(db.tables.map((t) => t.name));
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
    for (const [name, rows] of Object.entries(payload.tables)) {
      if (validTableNames.has(name) && Array.isArray(rows) && rows.length > 0) {
        await db.table(name).bulkPut(rows);
      }
    }
  });
  await logActivity({
    module: 'System',
    recordRef: 'BACKUP',
    action: 'Restored',
    description: `Restored backup exported at ${payload.exportedAt}.`,
  });
}

export async function resetDemoData(): Promise<void> {
  await seedDatabase(true);
  await logActivity({
    module: 'System',
    recordRef: 'DEMO-RESET',
    action: 'Reset',
    description: 'Database reset to fresh demonstration dataset.',
  });
}
