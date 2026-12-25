import { db } from './db';
import { newId } from '@/utils/format';

export async function nextRef(prefix: string, includeYear = true): Promise<string> {
  const year = new Date().getFullYear();
  const key = includeYear ? `${prefix}-${year}` : prefix;
  let nextVal = 1;
  await db.transaction('rw', db.sequenceCounters, async () => {
    const existing = await db.sequenceCounters.get(key);
    if (existing) {
      nextVal = existing.value + 1;
      await db.sequenceCounters.put({ ...existing, value: nextVal });
    } else {
      await db.sequenceCounters.put({ key, prefix, year, value: 1 });
      nextVal = 1;
    }
  });
  return includeYear
    ? `${prefix}-${year}-${String(nextVal).padStart(4, '0')}`
    : `${prefix}-${String(nextVal).padStart(4, '0')}`;
}

export async function logActivity(params: {
  module: string;
  action: string;
  recordRef: string;
  summary: string;
  branchId?: string;
  userRole?: string;
  reason?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const refNo = await nextRef('ACT');
  await db.activityLogs.put({
    id: newId(),
    refNo,
    branchId: params.branchId ?? 'all',
    module: params.module,
    action: params.action,
    recordRef: params.recordRef,
    summary: params.summary,
    userRole: params.userRole ?? 'Super Administrator',
    reason: params.reason,
    status: 'Logged',
    createdAt: now,
    updatedAt: now,
    createdBy: params.userRole ?? 'Demo User',
    updatedBy: params.userRole ?? 'Demo User',
  });
}

export async function createNotification(params: {
  title: string;
  message: string;
  category: string;
  priority?: 'Low' | 'Medium' | 'High' | 'Critical';
  linkPath?: string;
  branchId?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  const refNo = await nextRef('NTF');
  await db.notifications.put({
    id: newId(),
    refNo,
    branchId: params.branchId ?? 'all',
    title: params.title,
    message: params.message,
    category: params.category,
    priority: params.priority ?? 'Medium',
    linkPath: params.linkPath,
    read: false,
    status: 'Active',
    createdAt: now,
    updatedAt: now,
    createdBy: 'System',
    updatedBy: 'System',
  });
}
