import { db } from '@/database/db';
import { makeId } from '@/utils/id';
import { useAppStore } from '@/store/appStore';
import { ROLE_MAP } from '@/config/roles';

export async function logActivity(params: {
  module: string;
  action: string;
  relatedRecord: string;
  description: string;
  branchId?: string;
}): Promise<void> {
  const state = useAppStore.getState();
  const role = ROLE_MAP[state.activeRole];
  const now = new Date().toISOString();
  await db.activityLogs.put({
    id: makeId('act'),
    createdAt: now,
    updatedAt: now,
    createdBy: role.demoUserName,
    updatedBy: role.demoUserName,
    timestamp: now,
    user: role.demoUserName,
    role: role.name,
    branchId: params.branchId ?? (state.activeBranchId === 'all' ? 'br-salem' : state.activeBranchId),
    module: params.module,
    action: params.action,
    relatedRecord: params.relatedRecord,
    description: params.description,
  });
}

export async function pushNotification(params: {
  title: string;
  message: string;
  category: 'Admission' | 'Fee' | 'Attendance' | 'Test' | 'Academic' | 'Approval' | 'System';
  link?: string;
  branchId?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await db.notifications.put({
    id: makeId('ntf'),
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
    updatedBy: 'system',
    title: params.title,
    message: params.message,
    category: params.category,
    link: params.link,
    branchId: params.branchId,
    read: false,
  });
}
