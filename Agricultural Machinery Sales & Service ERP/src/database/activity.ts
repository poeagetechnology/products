import { db } from './db';
import { createId } from './numbering';

export async function logActivity(params: {
  user?: string;
  role?: string;
  module: string;
  action: string;
  entityCode?: string;
  description: string;
  relatedPath?: string;
}): Promise<void> {
  const now = new Date().toISOString();
  await db.activityLogs.add({
    id: createId(),
    timestamp: now,
    user: params.user ?? 'Demo Administrator',
    role: params.role ?? 'Administrator',
    module: params.module,
    action: params.action,
    entityCode: params.entityCode,
    description: params.description,
    relatedPath: params.relatedPath,
    createdAt: now,
    updatedAt: now,
  });
}
