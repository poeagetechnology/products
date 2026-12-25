import { db } from '@/database/db';
import { getRoleById } from '@/config/permissions';
import { useAppStore } from '@/stores/appStore';
import { generateId } from '@/utils/format';

export async function logActivity(params: {
  action: string;
  entityType: string;
  entityId: string;
  entityRef: string;
  projectId?: string;
  projectName?: string;
  description: string;
}): Promise<void> {
  try {
    const { activeUserName, activeRole, activeBranchId } = useAppStore.getState();
    const role = getRoleById(activeRole);
    const now = new Date().toISOString();
    await db.activityLogs.add({
      id: generateId(),
      userName: activeUserName,
      userRole: role.shortLabel,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId,
      entityRef: params.entityRef,
      projectId: params.projectId,
      projectName: params.projectName,
      description: params.description,
      branchId: activeBranchId !== 'all' ? activeBranchId : undefined,
      createdAt: now,
      updatedAt: now,
    });
  } catch (err) {
    console.warn('Activity log failed:', err);
  }
}

export async function refreshNotifications(): Promise<void> {
  try {
    const now = new Date();
    const existing = await db.notifications.toArray();
    const existingKeys = new Set(existing.map((n) => n.referenceNumber));
    const additions: import('@/types/entities').NotificationItem[] = [];

    const invoices = await db.invoices.where('status').equals('Overdue').toArray();
    for (const inv of invoices.slice(0, 6)) {
      const key = `NOTIF-INV-${inv.id}`;
      if (!existingKeys.has(key)) {
        additions.push({
          id: generateId(),
          referenceNumber: key,
          title: `Fee invoice overdue: ${inv.invoiceNumber}`,
          description: `${inv.clientName} — ${inv.projectName} has an overdue balance.`,
          category: 'Finance',
          priority: 'High',
          linkPath: `/finance/invoices`,
          projectId: inv.projectId,
          isRead: false,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      }
    }

    const rfis = await db.rfis.where('status').anyOf(['Open', 'Assigned']).toArray();
    for (const rfi of rfis.slice(0, 5)) {
      const key = `NOTIF-RFI-${rfi.id}`;
      if (!existingKeys.has(key)) {
        additions.push({
          id: generateId(),
          referenceNumber: key,
          title: `Open RFI: ${rfi.rfiNumber}`,
          description: `${rfi.projectName} — ${rfi.subject}`,
          category: 'Construction Admin',
          priority: rfi.priority === 'Critical' || rfi.priority === 'High' ? 'High' : 'Medium',
          linkPath: `/construction/rfis`,
          projectId: rfi.projectId,
          isRead: false,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      }
    }

    const approvals = await db.approvalRequests.where('status').equals('Requested').toArray();
    for (const apr of approvals.slice(0, 5)) {
      const key = `NOTIF-APR-${apr.id}`;
      if (!existingKeys.has(key)) {
        additions.push({
          id: generateId(),
          referenceNumber: key,
          title: `Client approval pending: ${apr.approvalRef}`,
          description: `${apr.projectName} — ${apr.approvalType} (${apr.revision})`,
          category: 'Design Studio',
          priority: 'Medium',
          linkPath: `/design/approvals`,
          projectId: apr.projectId,
          isRead: false,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      }
    }

    const emps = await db.employees.toArray();
    for (const emp of emps.filter((e) => e.allocatedHours > e.weeklyCapacityHours).slice(0, 3)) {
      const key = `NOTIF-EMP-${emp.id}`;
      if (!existingKeys.has(key)) {
        additions.push({
          id: generateId(),
          referenceNumber: key,
          title: `Resource over-allocated: ${emp.name}`,
          description: `${emp.allocatedHours} hrs allocated vs ${emp.weeklyCapacityHours} hrs weekly capacity.`,
          category: 'Practice Management',
          priority: 'High',
          linkPath: `/team/resources`,
          isRead: false,
          createdAt: now.toISOString(),
          updatedAt: now.toISOString(),
        });
      }
    }

    if (additions.length > 0) {
      await db.notifications.bulkAdd(additions);
    }
  } catch (err) {
    console.warn('Notification refresh error:', err);
  }
}
