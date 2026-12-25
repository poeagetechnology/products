import { db, DB_SCHEMA_VERSION } from './db';
import { logActivity } from './activity';

export interface BackupPayload {
  app: 'Poeage AgroMach';
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  const payload: BackupPayload = {
    app: 'Poeage AgroMach',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
  await logActivity({
    module: 'System',
    action: 'Backup Exported',
    description: `Exported local JSON backup (${Object.keys(tables).length} tables).`,
  });
  return payload;
}

export function downloadBackupFile(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-agromach-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateBackupPayload(raw: unknown): { valid: boolean; error?: string; payload?: BackupPayload; recordCount: number } {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'File is not a valid JSON object.', recordCount: 0 };
  }
  const obj = raw as Partial<BackupPayload>;
  if (obj.app !== 'Poeage AgroMach') {
    return { valid: false, error: 'Backup file does not belong to Poeage AgroMach.', recordCount: 0 };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > DB_SCHEMA_VERSION) {
    return { valid: false, error: `Incompatible schema version (${String(obj.schemaVersion)}).`, recordCount: 0 };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing table records.', recordCount: 0 };
  }
  let recordCount = 0;
  for (const [, rows] of Object.entries(obj.tables)) {
    if (!Array.isArray(rows)) {
      return { valid: false, error: 'Backup table data must be arrays.', recordCount: 0 };
    }
    recordCount += rows.length;
  }
  return { valid: true, payload: obj as BackupPayload, recordCount };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<void> {
  const tableNames = db.tables.map((t) => t.name);
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
    for (const [name, rows] of Object.entries(payload.tables)) {
      if (tableNames.includes(name) && Array.isArray(rows) && rows.length > 0) {
        await db.table(name).bulkPut(rows);
      }
    }
  });
  await logActivity({
    module: 'System',
    action: 'Backup Restored',
    description: `Restored backup exported at ${payload.exportedAt}.`,
  });
}
