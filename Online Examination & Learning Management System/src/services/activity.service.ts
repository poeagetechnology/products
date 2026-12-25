import { db } from '@/database/db';
import { useAppStore } from '@/store/useAppStore';
import { generateId } from '@/utils';

export async function logActivity(
  module: string,
  action: string,
  recordRef: string,
  description: string
): Promise<void> {
  try {
    const state = useAppStore.getState();
    const now = new Date().toISOString();
    await db.activityLogs.put({
      id: generateId('act'),
      timestamp: now,
      userName: state.activeUserName,
      roleId: state.activeRole,
      institutionId: state.activeInstitutionId === 'all' ? 'inst_1' : state.activeInstitutionId,
      module,
      action,
      recordRef,
      description,
      createdAt: now,
      updatedAt: now,
      createdBy: state.activeUserName,
      updatedBy: state.activeUserName,
    });
  } catch {
    // non-fatal logging error
  }
}
