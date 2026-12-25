import { db, type PoeageHospitalDatabase } from '@/database/db';
import type { AppNotification } from '@/types/models';
import type { RoleCode } from '@/types/permissions';

export interface ActivityParams {
  module: string;
  action: string;
  recordId: string;
  recordReference: string;
  demoUser: string;
  role: RoleCode;
  branchId?: string;
  summary: string;
  route?: string;
}

export async function logActivity(
  params: ActivityParams,
  database: PoeageHospitalDatabase = db
): Promise<void> {
  await database.activityLogs.add({
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    ...params,
  });
}

export async function upsertNotification(
  input: Omit<AppNotification, 'id' | 'read' | 'dismissed' | 'createdAt'>,
  database: PoeageHospitalDatabase = db
): Promise<void> {
  const existing = await database.notifications
    .where('dedupeKey')
    .equals(input.dedupeKey)
    .filter((n) => !n.dismissed)
    .first();

  if (existing) return;

  await database.notifications.add({
    ...input,
    id: crypto.randomUUID(),
    read: false,
    dismissed: false,
    createdAt: new Date().toISOString(),
  });
}
