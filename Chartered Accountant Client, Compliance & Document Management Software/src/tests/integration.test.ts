import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '@/database/db';
import { seedDatabaseIfEmpty } from '@/database/seed';
import { runNotificationEngine } from '@/services/notification.service';

describe('IndexedDB Persistence & Seeding Integration', () => {
  beforeEach(async () => {
    await db.open();
    await seedDatabaseIfEmpty(true);
  });

  it('seeds all required demo entities with expected counts', async () => {
    expect(await db.branches.count()).toBe(3);
    expect(await db.employees.count()).toBe(18);
    expect(await db.clients.count()).toBe(80);
    expect(await db.leads.count()).toBe(20);
    expect(await db.engagements.count()).toBe(100);
    expect(await db.gstReturns.count()).toBe(120);
    expect(await db.incomeTaxReturns.count()).toBe(75);
    expect(await db.tdsReturns.count()).toBe(60);
    expect(await db.auditEngagements.count()).toBe(25);
    expect(await db.rocCompliances.count()).toBe(40);
    expect(await db.bookkeepingAssignments.count()).toBe(25);
    expect(await db.payrollAssignments.count()).toBe(20);
    expect(await db.complianceInstances.count()).toBeGreaterThanOrEqual(240);
    expect(await db.tasks.count()).toBe(180);
    expect(await db.documents.count()).toBe(150);
    expect(await db.documentBlobs.count()).toBe(25);
    expect(await db.documentRequests.count()).toBe(60);
    expect(await db.communications.count()).toBe(80);
    expect(await db.timesheets.count()).toBe(180);
    expect(await db.quotations.count()).toBe(30);
    expect(await db.invoices.count()).toBe(120);
    expect(await db.payments.count()).toBe(100);
    expect(await db.expenses.count()).toBe(50);
    expect(await db.creditNotes.count()).toBe(10);
    expect(await db.activityLogs.count()).toBe(50);
  });

  it('prevents duplicate notifications across repeated runs', async () => {
    const first = await runNotificationEngine();
    expect(first).toBeGreaterThan(0);
    const second = await runNotificationEngine();
    expect(second).toBe(0);
  });

  it('persists client archive and restore cleanly', async () => {
    const firstClient = await db.clients.toCollection().first();
    expect(firstClient).toBeDefined();
    await db.clients.update(firstClient!.id, { isArchived: true, status: 'Inactive' });
    expect((await db.clients.get(firstClient!.id))?.isArchived).toBe(true);
    await db.clients.update(firstClient!.id, { isArchived: false, status: 'Active' });
    expect((await db.clients.get(firstClient!.id))?.isArchived).toBe(false);
  });
});
