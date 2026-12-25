import { db, broadcastDataChange } from "@/database/db";
import { uid } from "@/lib/utils";
import type { ActivityLog } from "@/types";

export async function logActivity(params: {
  user: string;
  role: string;
  branchId: string;
  action: string;
  module: string;
  sourceRef?: string;
  description: string;
}) {
  const now = new Date().toISOString();
  const entry: ActivityLog = {
    id: uid("act"),
    timestamp: now,
    user: params.user,
    role: params.role,
    branchId: params.branchId,
    action: params.action,
    module: params.module,
    sourceRef: params.sourceRef,
    description: params.description,
    createdAt: now,
    updatedAt: now,
  };
  await db.activityLogs.put(entry);
  broadcastDataChange("activity");
}
