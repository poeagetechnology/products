import { db } from './db';

export interface BackupPayload {
  schemaVersion: number;
  appName: string;
  exportedAt: string;
  includesAttachmentBlobs: false;
  tables: Record<string, unknown[]>;
}

export async function exportDatabaseBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    if (table.name === 'documents') {
      const docs = await table.toArray();
      tables[table.name] = docs.map((d: any) => ({ ...d, blobData: undefined }));
    } else {
      tables[table.name] = await table.toArray();
    }
  }
  return {
    schemaVersion: 1,
    appName: 'Poeage Beauty Manager',
    exportedAt: new Date().toISOString(),
    includesAttachmentBlobs: false,
    tables,
  };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<{ restoredTables: number; totalRecords: number }> {
  if (!payload || payload.schemaVersion !== 1 || !payload.tables || typeof payload.tables !== 'object') {
    throw new Error('Invalid backup format or unsupported schema version.');
  }
  let restoredTables = 0;
  let totalRecords = 0;
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const rows = payload.tables[table.name];
      if (!Array.isArray(rows)) continue;
      await table.clear();
      if (rows.length > 0) {
        await table.bulkPut(rows);
        totalRecords += rows.length;
      }
      restoredTables++;
    }
  });
  return { restoredTables, totalRecords };
}
