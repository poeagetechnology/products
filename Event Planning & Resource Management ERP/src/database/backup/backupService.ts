import { db } from '@/database/db';

const SCHEMA_VERSION = 1;

export interface BackupPayload {
  schemaVersion: number;
  exportedAt: string;
  application: 'Poeage Event Planning & Resource Management ERP';
  tables: Record<string, unknown[]>;
}

const BACKUP_TABLES = [
  'branches', 'demoUsers', 'clients', 'clientContacts', 'leads', 'leadActivities',
  'quotations', 'contracts', 'events', 'eventTemplates', 'eventMilestones',
  'eventTasks', 'taskComments', 'eventSegments', 'eventIncidents', 'eventChangeRequests',
  'eventRisks', 'venues', 'venueReservations', 'floorPlans', 'guests', 'seatingZones',
  'seatAssignments', 'warehouses', 'equipment', 'resourceReservations', 'dispatches',
  'equipmentReturns', 'maintenanceRecords', 'vehicles', 'transportTrips', 'vendors',
  'vendorQuotes', 'vendorBookings', 'purchaseOrders', 'goodsReceipts', 'employees',
  'freelancers', 'crewAssignments', 'attendance', 'timesheets', 'staffPayments',
  'eventBudgets', 'invoices', 'clientPayments', 'expenses', 'vendorBills', 'vendorPayments',
  'eventReviews', 'documents', 'notifications', 'activityLogs', 'settings', 'sequenceCounters',
] as const;

export async function createJsonBackup(): Promise<BackupPayload> {
  const tables: Record<string, unknown[]> = {};
  for (const name of BACKUP_TABLES) {
    const tbl = (db as unknown as Record<string, { toArray: () => Promise<unknown[]> }>)[name];
    if (tbl) {
      tables[name] = await tbl.toArray();
    }
  }
  return {
    schemaVersion: SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    application: 'Poeage Event Planning & Resource Management ERP',
    tables,
  };
}

export async function downloadJsonBackup(): Promise<void> {
  const payload = await createJsonBackup();
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `poeage-event-erp-backup-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function validateBackupPayload(raw: unknown): { valid: boolean; error?: string; summary?: Record<string, number> } {
  if (!raw || typeof raw !== 'object') return { valid: false, error: 'Invalid JSON file format.' };
  const obj = raw as Partial<BackupPayload>;
  if (obj.schemaVersion !== SCHEMA_VERSION) {
    return { valid: false, error: `Unsupported schema version: ${String(obj.schemaVersion)}` };
  }
  if (!obj.tables || typeof obj.tables !== 'object') {
    return { valid: false, error: 'Backup is missing data tables.' };
  }
  const summary: Record<string, number> = {};
  for (const [k, v] of Object.entries(obj.tables)) {
    if (!Array.isArray(v)) return { valid: false, error: `Table "${k}" is not a valid array.` };
    summary[k] = v.length;
  }
  return { valid: true, summary };
}

export async function restoreJsonBackup(payload: BackupPayload): Promise<void> {
  const tableObjs = BACKUP_TABLES.map((name) => (db as unknown as Record<string, any>)[name]).filter(Boolean);
  await db.transaction('rw', tableObjs, async () => {
    for (const name of BACKUP_TABLES) {
      const tbl = (db as unknown as Record<string, any>)[name];
      const rows = payload.tables[name];
      if (tbl && Array.isArray(rows)) {
        await tbl.clear();
        if (rows.length > 0) {
          await tbl.bulkPut(rows);
        }
      }
    }
  });
}

export async function estimateStorageUsage(): Promise<{ usageBytes: number; quotaBytes: number }> {
  if (typeof navigator !== 'undefined' && navigator.storage && navigator.storage.estimate) {
    const est = await navigator.storage.estimate();
    return { usageBytes: est.usage ?? 0, quotaBytes: est.quota ?? 0 };
  }
  return { usageBytes: 0, quotaBytes: 0 };
}
