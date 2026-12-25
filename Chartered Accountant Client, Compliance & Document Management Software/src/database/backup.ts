import JSZip from 'jszip';
import { db, DB_SCHEMA_VERSION } from './db';

export interface BackupPayload {
  appName: string;
  schemaVersion: number;
  exportedAt: string;
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLE_NAMES = [
  'branches',
  'employees',
  'clientGroups',
  'clients',
  'leads',
  'onboardingChecklists',
  'kycRecords',
  'services',
  'engagements',
  'gstRegistrations',
  'gstReturns',
  'gstReconciliations',
  'incomeTaxReturns',
  'taxRuleSets',
  'tdsReturns',
  'tdsTransactions',
  'taxPayments',
  'taxNotices',
  'auditEngagements',
  'workpapers',
  'auditFindings',
  'directors',
  'rocCompliances',
  'ledgerAccounts',
  'journalEntries',
  'bankTransactions',
  'bookkeepingAssignments',
  'payrollAssignments',
  'complianceTemplates',
  'complianceInstances',
  'tasks',
  'documents',
  'documentRequests',
  'communications',
  'timesheets',
  'quotations',
  'invoices',
  'payments',
  'creditNotes',
  'expenses',
  'notifications',
  'activityLogs',
  'settings',
] as const;

export async function createJsonBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLE_NAMES) {
    tables[name] = await db.table(name).toArray();
  }
  return {
    appName: 'Poeage CA Practice Manager',
    schemaVersion: DB_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    tables,
  };
}

export async function downloadJsonBackup(): Promise<void> {
  const payload = await createJsonBackup();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-ca-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function downloadZipBackupWithDocuments(): Promise<void> {
  const payload = await createJsonBackup();
  const zip = new JSZip();
  zip.file('data.json', JSON.stringify(payload, null, 2));
  const blobsFolder = zip.folder('blobs');
  const blobs = await db.documentBlobs.toArray();
  for (const b of blobs) {
    blobsFolder?.file(b.id, b.blob);
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-ca-full-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function validateBackupPayload(data: unknown): { valid: boolean; error?: string; summary?: Record<string, number> } {
  if (!data || typeof data !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = data as Partial<BackupPayload>;
  if (obj.appName !== 'Poeage CA Practice Manager') {
    return { valid: false, error: 'Unrecognized backup file (missing Poeage CA Practice Manager signature).' };
  }
  if (typeof obj.schemaVersion !== 'number' || obj.schemaVersion > DB_SCHEMA_VERSION) {
    return { valid: false, error: `Unsupported schema version: ${String(obj.schemaVersion)}.` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup file is missing table records.' };
  }
  const summary: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj.tables)) {
    if (!Array.isArray(v)) {
      return { valid: false, error: `Invalid table format for "${k}".` };
    }
    summary[k] = v.length;
  }
  return { valid: true, summary };
}

export async function restoreFromBackup(
  payload: BackupPayload,
  mode: 'replace' | 'merge',
): Promise<{ restoredRecords: number }> {
  const check = validateBackupPayload(payload);
  if (!check.valid) throw new Error(check.error || 'Invalid backup payload');

  let restoredRecords = 0;
  await db.transaction('rw', BACKUP_TABLE_NAMES.map((t) => db.table(t)), async () => {
    for (const name of BACKUP_TABLE_NAMES) {
      const rows = payload.tables[name];
      if (!Array.isArray(rows)) continue;
      const table = db.table(name);
      if (mode === 'replace') {
        await table.clear();
        if (rows.length > 0) await table.bulkAdd(rows);
      } else {
        if (rows.length > 0) await table.bulkPut(rows);
      }
      restoredRecords += rows.length;
    }
  });
  return { restoredRecords };
}
