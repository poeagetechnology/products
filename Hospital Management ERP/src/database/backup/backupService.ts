import { db, DB_SCHEMA_VERSION, type PoeageHospitalDatabase } from '@/database/db';
import { seedDatabase } from '@/database/seed';

export interface PoeageBackupPayload {
  appName: 'Poeage Hospital Management ERP';
  appVersion: string;
  schemaVersion: number;
  exportedAt: string;
  hospitalMetadata: {
    name: string;
    city?: string;
  };
  tables: Record<string, unknown[]>;
}

const REQUIRED_TABLES = [
  'branches',
  'departments',
  'doctors',
  'patients',
  'appointments',
  'encounters',
  'admissions',
  'wards',
  'beds',
  'invoices',
  'payments',
  'inventoryItems',
  'employees',
  'referenceCounters',
  'appSettings',
];

export async function exportDatabaseBackup(
  database: PoeageHospitalDatabase = db
): Promise<PoeageBackupPayload> {
  const profile = await database.hospitalProfiles.get('singleton');
  const tables: Record<string, unknown[]> = {};
  for (const table of database.tables) {
    tables[table.name] = await table.toArray();
  }
  return {
    appName: 'Poeage Hospital Management ERP',
    appVersion: '1.0.0',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    hospitalMetadata: {
      name: profile?.name ?? 'Poeage Multispeciality Hospital — Demo',
      city: profile?.city,
    },
    tables,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  errors: string[];
  counts: Record<string, number>;
  payload?: PoeageBackupPayload;
}

export function validateBackupJson(rawText: string): BackupValidationResult {
  const errors: string[] = [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, errors: ['Invalid JSON file syntax.'], counts: {} };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, errors: ['Backup root must be a JSON object.'], counts: {} };
  }

  const p = parsed as Partial<PoeageBackupPayload>;
  if (p.appName !== 'Poeage Hospital Management ERP') {
    errors.push('Unrecognized backup application signature.');
  }
  if (typeof p.schemaVersion !== 'number' || p.schemaVersion > DB_SCHEMA_VERSION) {
    errors.push(`Unsupported schema version: ${String(p.schemaVersion)}.`);
  }
  if (!p.tables || typeof p.tables !== 'object') {
    errors.push('Missing tables payload.');
    return { valid: false, errors, counts: {} };
  }

  const counts: Record<string, number> = {};
  for (const req of REQUIRED_TABLES) {
    if (!Array.isArray(p.tables[req])) {
      errors.push(`Missing or invalid required table "${req}".`);
    }
  }

  for (const [tblName, rows] of Object.entries(p.tables)) {
    if (!Array.isArray(rows)) {
      errors.push(`Table "${tblName}" must be an array.`);
      continue;
    }
    counts[tblName] = rows.length;
    for (let idx = 0; idx < rows.length; idx++) {
      const row = rows[idx] as Record<string, unknown>;
      if (!row || typeof row !== 'object') {
        errors.push(`Invalid row object in "${tblName}" at index ${idx}.`);
        break;
      }
      if (tblName !== 'referenceCounters' && typeof row.id !== 'string') {
        errors.push(`Missing "id" field in "${tblName}" at index ${idx}.`);
        break;
      }
    }
  }

  // Referential sanity check for patients/appointments
  const patientIds = new Set(
    Array.isArray(p.tables.patients)
      ? (p.tables.patients as Array<{ id: string }>).map((x) => x.id)
      : []
  );
  if (Array.isArray(p.tables.appointments)) {
    const broken = (p.tables.appointments as Array<{ patientId?: string }>).some(
      (a) => a.patientId && !patientIds.has(a.patientId)
    );
    if (broken) {
      errors.push('Referential integrity check failed: appointment references missing patient.');
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    counts,
    payload: errors.length === 0 ? (p as PoeageBackupPayload) : undefined,
  };
}

export async function restoreValidatedBackup(
  payload: PoeageBackupPayload,
  database: PoeageHospitalDatabase = db
): Promise<void> {
  await database.transaction('rw', database.tables, async () => {
    for (const table of database.tables) {
      await table.clear();
      const rows = payload.tables[table.name];
      if (Array.isArray(rows) && rows.length > 0) {
        await table.bulkPut(rows as never[]);
      }
    }
  });
}

export async function resetDemoDatabase(database: PoeageHospitalDatabase = db): Promise<void> {
  await seedDatabase(database, true);
}
