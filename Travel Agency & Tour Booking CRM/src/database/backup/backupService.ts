import { db } from '@/database/db';
import { BRANDING } from '@/config/branding';
import { triggerDownload } from '@/utils/export';

export interface BackupEnvelope {
  app: string;
  version: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const REQUIRED_TABLES = [
  'branches',
  'customers',
  'leads',
  'enquiries',
  'bookings',
  'invoices',
  'payments',
  'settings',
  'counters',
];

export async function exportDatabaseBackup(): Promise<BackupEnvelope> {
  const tables: Record<string, unknown[]> = {};
  for (const table of db.tables) {
    tables[table.name] = await table.toArray();
  }
  const envelope: BackupEnvelope = {
    app: BRANDING.productName,
    version: BRANDING.version,
    schemaVersion: BRANDING.schemaVersion,
    exportedAt: new Date().toISOString(),
    tables,
  };
  const blob = new Blob([JSON.stringify(envelope, null, 2)], { type: 'application/json' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  triggerDownload(blob, `poeage-travel-crm-backup-${dateStamp}.json`);
  return envelope;
}

export function validateBackupData(raw: unknown): {
  valid: boolean;
  error?: string;
  counts?: Record<string, number>;
  envelope?: BackupEnvelope;
} {
  if (!raw || typeof raw !== 'object') {
    return { valid: false, error: 'Invalid backup file: expected a JSON object.' };
  }
  const obj = raw as Record<string, unknown>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > BRANDING.schemaVersion) {
    return { valid: false, error: 'Unsupported backup schema version.' };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Invalid backup file: missing database tables.' };
  }
  const tables = obj.tables as Record<string, unknown>;
  for (const req of REQUIRED_TABLES) {
    if (!Array.isArray(tables[req])) {
      return { valid: false, error: `Invalid backup file: missing or corrupted table "${req}".` };
    }
  }
  // Verify each table record has a primary key (id or key)
  for (const [name, rows] of Object.entries(tables)) {
    if (!Array.isArray(rows)) {
      return { valid: false, error: `Table "${name}" is not a valid array.` };
    }
    const pkField = name === 'counters' ? 'key' : 'id';
    for (const r of rows) {
      if (!r || typeof r !== 'object' || !(pkField in (r as Record<string, unknown>))) {
        return { valid: false, error: `Record in table "${name}" is missing primary key "${pkField}".` };
      }
    }
  }
  const counts: Record<string, number> = {};
  for (const [k, v] of Object.entries(tables)) {
    counts[k] = (v as unknown[]).length;
  }
  return {
    valid: true,
    counts,
    envelope: obj as unknown as BackupEnvelope,
  };
}

export async function restoreDatabaseBackup(envelope: BackupEnvelope): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      const incoming = envelope.tables[table.name];
      if (Array.isArray(incoming)) {
        await table.clear();
        if (incoming.length > 0) {
          await table.bulkPut(incoming as never[]);
        }
      }
    }
  });
}
