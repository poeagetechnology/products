import { db } from '@/database/db';
import { uuid } from '@/utils/format';
import type { NotificationItem } from '@/types/models';

export async function runAutomationEngine(): Promise<number> {
  const existing = await db.notifications.toArray();
  const seenKeys = new Set(existing.map((n) => n.eventKey));
  const created: NotificationItem[] = [];
  const now = new Date();
  const iso = now.toISOString();

  const push = (
    eventKey: string,
    category: string,
    title: string,
    description: string,
    priority: NotificationItem['priority'],
    route: string
  ) => {
    if (seenKeys.has(eventKey)) return;
    seenKeys.add(eventKey);
    created.push({
      id: uuid(),
      eventKey,
      category,
      title,
      description,
      priority,
      createdAt: iso,
      read: false,
      route,
    });
  };

  const [apps, pledges, lowStockItems, grants, compliance, expenses, tasks, pendingAtt] = await Promise.all([
    db.beneficiaryApplications.filter((a) => !a.archived && ['Submitted', 'Human Review'].includes(a.stage)).count(),
    db.donationPledges.filter((p) => !p.archived && p.status === 'Overdue').count(),
    db.inventoryItems.filter((i) => !i.archived && i.availableStock <= i.minimumStock).count(),
    db.grants.filter((g) => !g.archived && g.status === 'Reporting Due').count(),
    db.complianceRecords.filter((c) => !c.archived && c.status === 'Renewal Due').count(),
    db.expenses.filter((e) => !e.archived && ['Submitted', 'Under Review'].includes(e.status)).count(),
    db.tasks.filter((t) => !t.archived && t.status !== 'Completed' && t.dueDate < iso.slice(0, 10)).count(),
    db.volunteerAttendance.filter((a) => !a.archived && !a.approved).count(),
  ]);

  if (apps > 0) {
    push(
      'pending-ben-apps',
      'Beneficiaries',
      `${apps} Beneficiary Applications Pending Review`,
      'Applications are waiting in the intake and human review queue.',
      'High',
      '/beneficiaries/applications'
    );
  }
  if (pledges > 0) {
    push(
      'overdue-pledges',
      'Fundraising',
      `${pledges} Overdue Donation Pledges`,
      'Follow up with donors regarding past-due pledge commitments.',
      'High',
      '/fundraising/pledges'
    );
  }
  if (lowStockItems > 0) {
    push(
      'low-stock',
      'Inventory',
      `${lowStockItems} Inventory Items Below Minimum`,
      'Replenishment recommended across Tamil Nadu relief depots.',
      'Critical',
      '/inventory/items'
    );
  }
  if (grants > 0) {
    push(
      'grant-reports',
      'Grants',
      `${grants} Grant Utilization Reports Due`,
      'Review grant utilization figures and prepare reporting drafts.',
      'High',
      '/csr-grants/grant-reporting'
    );
  }
  if (compliance > 0) {
    push(
      'compliance-renewals',
      'Compliance',
      `${compliance} Compliance Renewals Due`,
      'Check configurable demo compliance tracker for upcoming dates.',
      'Medium',
      '/organization/compliance'
    );
  }
  if (expenses > 0) {
    push(
      'pending-expenses',
      'Finance',
      `${expenses} Expenses Pending Approval`,
      'Submitted expenses require finance manager review before posting.',
      'Medium',
      '/finance/expenses'
    );
  }
  if (pendingAtt > 0) {
    push(
      'pending-attendance',
      'Volunteers',
      `${pendingAtt} Attendance Records Need Approval`,
      'Only approved attendance counts toward verified volunteer hours.',
      'Medium',
      '/volunteers/attendance'
    );
  }
  if (tasks > 0) {
    push(
      'overdue-tasks',
      'Tasks',
      `${tasks} Overdue Operational Tasks`,
      'Review task assignments and update deadlines or statuses.',
      'High',
      '/organization/tasks'
    );
  }

  if (created.length > 0) {
    await db.notifications.bulkPut(created);
  }
  return created.length;
}
