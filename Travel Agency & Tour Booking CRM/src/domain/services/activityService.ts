import { db } from '@/database/db';
import { uid } from '@/utils/cn';
import { useAppStore } from '@/stores/useAppStore';

export async function logActivity(input: {
  module: string;
  action: string;
  relatedRef: string;
  description: string;
  branchId?: string;
}): Promise<void> {
  const { activeUserName, activeRole, selectedBranchId } = useAppStore.getState();
  await db.activityLogs.add({
    id: uid('act'),
    timestamp: new Date().toISOString(),
    branchId: input.branchId || (selectedBranchId !== 'all' ? selectedBranchId : 'br-erode'),
    module: input.module,
    action: input.action,
    relatedRef: input.relatedRef,
    userName: activeUserName,
    userRole: activeRole,
    description: input.description,
  });
}
