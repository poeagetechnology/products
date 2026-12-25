import { db } from './db';
import { BRANDING } from '@/config/branding';

export interface BackupPayload {
  app: string;
  appVersion: string;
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
    app: BRANDING.productName,
    appVersion: BRANDING.version,
    schemaVersion: BRANDING.schemaVersion,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export function downloadBackupFile(payload: BackupPayload): void {
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const dateStr = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = `poeage-dental-demo-backup-${dateStr}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  counts: Record<string, number>;
  exportedAt?: string;
}

export function validateBackupPayload(raw: unknown): BackupValidationResult {
  const errors: string[] = [];
  const counts: Record<string, number> = {};

  if (!raw || typeof raw !== 'object') {
    return { valid: false, errors: ['Backup file is not a valid JSON object.'], counts };
  }
  const obj = raw as Partial<BackupPayload>;
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion !== BRANDING.schemaVersion) {
    errors.push(`Unsupported schema version: ${String(obj.schemaVersion)}. Expected ${BRANDING.schemaVersion}.`);
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    errors.push('Missing "tables" object in backup file.');
    return { valid: false, errors, counts };
  }

  const validNames = new Set(db.tables.map((t) => t.name));
  for (const [name, rows] of Object.entries(obj.tables)) {
    if (!validNames.has(name)) continue;
    if (!Array.isArray(rows)) {
      errors.push(`Table "${name}" is not an array.`);
      continue;
    }
    for (let i = 0; i < Math.min(rows.length, 50); i++) {
      const r = rows[i] as Record<string, unknown>;
      if (!r || typeof r !== 'object' || typeof r.id !== 'string') {
        errors.push(`Table "${name}" contains a record missing a valid string "id".`);
        break;
      }
    }
    counts[name] = rows.length;
  }

  if (Object.keys(counts).length === 0) {
    errors.push('Backup contains no recognized Poeage Dental tables.');
  }

  return {
    valid: errors.length === 0,
    errors,
    counts,
    exportedAt: obj.exportedAt,
  };
}

export async function restoreDatabaseBackup(payload: BackupPayload): Promise<{ ok: boolean; error?: string }> {
  const validation = validateBackupPayload(payload);
  if (!validation.valid) {
    return { ok: false, error: validation.errors.join(' ') };
  }
  try {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        const rows = payload.tables[table.name];
        if (Array.isArray(rows)) {
          await table.clear();
          if (rows.length > 0) {
            await table.bulkPut(rows as never[]);
          }
        }
      }
    });
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Failed to restore backup.' };
  }
}
