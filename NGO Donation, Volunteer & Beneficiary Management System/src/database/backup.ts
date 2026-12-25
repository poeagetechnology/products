import JSZip from 'jszip';
import { db } from './db';

const BACKUP_VERSION = '1.0.0';

export const BACKUP_TABLES = [
  'organizations',
  'branches',
  'departments',
  'employees',
  'donorGroups',
  'donors',
  'donations',
  'donationReceipts',
  'donationRefunds',
  'recurringDonations',
  'donationPledges',
  'sponsorships',
  'campaigns',
  'households',
  'beneficiaries',
  'beneficiaryApplications',
  'beneficiaryCases',
  'assistanceRecords',
  'followUps',
  'volunteers',
  'volunteerAssignments',
  'volunteerAttendance',
  'volunteerTrainings',
  'volunteerCertificates',
  'programs',
  'projects',
  'milestones',
  'events',
  'fieldActivities',
  'csrPartners',
  'csrProjects',
  'grants',
  'funds',
  'fundTransactions',
  'fundAllocations',
  'budgets',
  'expenses',
  'reimbursements',
  'ledgerAccounts',
  'journalEntries',
  'bankTransactions',
  'warehouses',
  'inventoryItems',
  'stockMovements',
  'inKindDonations',
  'vendors',
  'purchaseOrders',
  'distributions',
  'impactIndicators',
  'impactMeasurements',
  'surveys',
  'surveyResponses',
  'successStories',
  'tasks',
  'meetings',
  'complianceRecords',
  'documents',
  'communications',
  'notifications',
  'activityLogs',
  'settings',
] as const;

export interface BackupPayload {
  app: 'Poeage NGO Manager';
  schemaVersion: number;
  backupVersion: string;
  exportedAt: string;
  counts: Record<string, number>;
  data: Record<string, unknown[]>;
}

export async function exportDatabaseJson(): Promise<BackupPayload> {
  const data: Record<string, unknown[]> = {};
  const counts: Record<string, number> = {};
  for (const tableName of BACKUP_TABLES) {
    const rows = await (db as any)[tableName].toArray();
    data[tableName] = rows;
    counts[tableName] = rows.length;
  }
  return {
    app: 'Poeage NGO Manager',
    schemaVersion: 1,
    backupVersion: BACKUP_VERSION,
    exportedAt: new Date().toISOString(),
    counts,
    data,
  };
}

export async function downloadJsonBackup(): Promise<void> {
  const payload = await exportDatabaseJson();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-ngo-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function downloadZipBackup(): Promise<void> {
  const payload = await exportDatabaseJson();
  const zip = new JSZip();
  zip.file('backup.json', JSON.stringify(payload, null, 2));
  const blobs = await db.documentBlobs.toArray();
  const folder = zip.folder('documents');
  if (folder) {
    for (const b of blobs) {
      folder.file(`${b.documentId}.bin`, b.blob);
    }
  }
  const zipBlob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(zipBlob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-ngo-full-backup-${new Date().toISOString().slice(0, 10)}.zip`;
  a.click();
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(input: unknown): {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
} {
  if (!input || typeof input !== 'object') {
    return { valid: false, error: 'Backup file is not a valid JSON object.' };
  }
  const obj = input as Partial<BackupPayload>;
  if (obj.app !== 'Poeage NGO Manager' || !obj.data || typeof obj.data !== 'object') {
    return { valid: false, error: 'Unrecognized backup format. Expected Poeage NGO Manager backup.' };
  }
  return { valid: true, payload: obj as BackupPayload };
}

export async function restoreFromPayload(
  payload: BackupPayload,
  mode: 'merge' | 'replace' = 'replace'
): Promise<{ restoredRecords: number }> {
  const validation = validateBackupPayload(payload);
  if (!validation.valid) {
    throw new Error(validation.error);
  }
  let restoredRecords = 0;
  await db.transaction(
    'rw',
    BACKUP_TABLES.map((t) => (db as any)[t]),
    async () => {
      for (const tableName of BACKUP_TABLES) {
        const rows = payload.data[tableName];
        if (!Array.isArray(rows)) continue;
        const table = (db as any)[tableName];
        if (mode === 'replace') {
          await table.clear();
        }
        if (rows.length > 0) {
          await table.bulkPut(rows);
          restoredRecords += rows.length;
        }
      }
    }
  );
  return { restoredRecords };
}
