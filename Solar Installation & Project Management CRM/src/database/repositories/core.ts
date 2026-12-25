import { db } from '@/database/db';
import { REF_PREFIXES } from '@/config/defaults';
import { ROLES, type UserRole } from '@/config/roles';
import { generateId } from '@/utils/format';

export type SequenceKey = keyof typeof REF_PREFIXES;

export async function generateNextRef(key: SequenceKey): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const seq = await db.numberSequences.get(key);
    const prefix = REF_PREFIXES[key];
    const nextVal = seq ? seq.nextValue : 1;
    await db.numberSequences.put({
      key,
      prefix,
      nextValue: nextVal + 1,
    });
    return `${prefix}-${String(nextVal).padStart(4, '0')}`;
  });
}

export async function logActivity(params: {
  role: UserRole;
  module: string;
  action: string;
  recordRef: string;
  description: string;
  linkPath?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const roleDef = ROLES[params.role] || ROLES.administrator;
  await db.activityLogs.add({
    id: generateId(),
    createdAt: now,
    updatedAt: now,
    userName: roleDef.defaultUserName,
    userRole: roleDef.label,
    module: params.module,
    action: params.action,
    recordRef: params.recordRef,
    description: params.description,
    linkPath: params.linkPath,
  });
}

export async function createNotification(params: {
  category: 'Sales' | 'Project' | 'Inventory' | 'Service' | 'AMC' | 'Warranty' | 'Finance' | 'System';
  priority: 'Low' | 'Medium' | 'High' | 'Critical';
  title: string;
  message: string;
  linkPath?: string;
  dedupeKey: string;
}): Promise<void> {
  const existing = await db.notifications.where('dedupeKey').equals(params.dedupeKey).first();
  if (existing) return;
  const now = new Date().toISOString();
  await db.notifications.add({
    id: generateId(),
    createdAt: now,
    updatedAt: now,
    category: params.category,
    priority: params.priority,
    title: params.title,
    message: params.message,
    linkPath: params.linkPath,
    isRead: false,
    isDismissed: false,
    dedupeKey: params.dedupeKey,
  });
}
