import { db } from '../db';
import { seedDatabase } from './seedData';

let initPromise: Promise<void> | null = null;

export function ensureDatabaseSeeded(): Promise<void> {
  if (!initPromise) {
    initPromise = (async () => {
      const count = await db.branches.count();
      if (count === 0) {
        await seedDatabase();
      }
    })();
  }
  return initPromise;
}

export async function resetDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase();
}
