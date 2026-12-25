import { db } from '@/database/db';
import type { AppNotification } from '@/types/models';
import { addDaysISO, generateId, todayISO } from '@/utils/format';

/**
 * Frontend-only notification & rule evaluation service.
 * Deduplicates notifications using stable eventKey values.
 * Runs on startup and after key mutations while the browser tab is open.
 */
export async function runNotificationEngine(): Promise<number> {
  const today = todayISO();
  const in7Days = addDaysISO(today, 7);
  const now = new Date().toISOString();

  const [compliances, invoices, docRequests, notices] = await Promise.all([
    db.complianceInstances.filter((c) => !c.isArchived && c.status !== 'Completed' && c.status !== 'Filing Recorded').toArray(),
    db.invoices.filter((i) => !i.isArchived && i.outstandingBalance > 0 && i.dueDate < today && i.status !== 'Cancelled' && i.status !== 'Draft').toArray(),
    db.documentRequests.filter((d) => !d.isArchived && d.status !== 'Completed' && d.status !== 'Cancelled').toArray(),
    db.taxNotices.filter((n) => !n.isArchived && n.status !== 'Resolved' && n.status !== 'Closed' && n.responseDeadline <= in7Days).toArray(),
  ]);

  const candidates: AppNotification[] = [];

  for (const c of compliances) {
    const due = c.revisedDueDate || c.originalDueDate;
    if (due < today) {
      candidates.push({
        id: generateId(),
        eventKey: `cmp-overdue-${c.id}`,
        category: 'Compliance',
        title: `Overdue: ${c.formType} (${c.filingPeriod})`,
        description: `${c.templateName} due on ${due} is overdue.`,
        priority: 'Critical',
        actionRoute: '/compliance',
        createdAt: now,
        isRead: false,
        isDismissed: false,
      });
    } else if (due <= in7Days) {
      candidates.push({
        id: generateId(),
        eventKey: `cmp-soon-${c.id}`,
        category: 'Compliance',
        title: `Upcoming: ${c.formType} due ${due}`,
        description: `${c.templateName} for ${c.filingPeriod} is due within 7 days.`,
        priority: 'High',
        actionRoute: '/compliance',
        createdAt: now,
        isRead: false,
        isDismissed: false,
      });
    }
  }

  for (const inv of invoices.slice(0, 12)) {
    candidates.push({
      id: generateId(),
      eventKey: `inv-overdue-${inv.id}`,
      category: 'Billing',
      title: `Overdue Invoice: ${inv.invoiceNo}`,
      description: `Balance of ₹${inv.outstandingBalance.toLocaleString('en-IN')} overdue for ${inv.billingName}.`,
      priority: 'High',
      actionRoute: '/receivables',
      createdAt: now,
      isRead: false,
      isDismissed: false,
    });
  }

  for (const dr of docRequests.filter((r) => r.dueDate < today).slice(0, 8)) {
    candidates.push({
      id: generateId(),
      eventKey: `doc-overdue-${dr.id}`,
      category: 'Documents',
      title: `Pending Docs: ${dr.requestCode}`,
      description: `Requested documents for ${dr.relatedService} past due date ${dr.dueDate}.`,
      priority: 'Medium',
      actionRoute: '/document-requests',
      createdAt: now,
      isRead: false,
      isDismissed: false,
    });
  }

  for (const n of notices.slice(0, 8)) {
    candidates.push({
      id: generateId(),
      eventKey: `notice-due-${n.id}`,
      category: 'Notices',
      title: `Notice Deadline: ${n.noticeRef}`,
      description: `${n.category} (${n.section}) response deadline is ${n.responseDeadline}.`,
      priority: 'Critical',
      actionRoute: '/tax-notices',
      createdAt: now,
      isRead: false,
      isDismissed: false,
    });
  }

  const existingKeys = new Set((await db.notifications.toArray()).map((n) => n.eventKey));
  const fresh = candidates.filter((c) => !existingKeys.has(c.eventKey));
  if (fresh.length > 0) {
    await db.notifications.bulkPut(fresh);
  }
  return fresh.length;
}
