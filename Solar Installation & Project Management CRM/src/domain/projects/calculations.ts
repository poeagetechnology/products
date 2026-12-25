import type { BomItem, ProjectMilestone, ProjectStatus } from '@/types/entities';

export function calculateMilestoneProgress(milestones: ProjectMilestone[]): number {
  if (!milestones.length) return 0;
  const totalWeight = milestones.reduce((sum, m) => sum + (m.weight > 0 ? m.weight : 1), 0);
  if (totalWeight <= 0) return 0;
  const completedWeight = milestones.reduce((sum, m) => {
    const w = m.weight > 0 ? m.weight : 1;
    if (m.status === 'Completed') return sum + w;
    if (m.status === 'In Progress') return sum + w * 0.5;
    return sum;
  }, 0);
  return Math.round((completedWeight / totalWeight) * 100);
}

export function calculateBomShortage(item: Pick<BomItem, 'requiredQty' | 'reservedQty' | 'issuedQty' | 'returnedQty'>): number {
  const allocated = item.reservedQty + Math.max(0, item.issuedQty - item.returnedQty);
  return Math.max(0, item.requiredQty - allocated);
}

export const PROJECT_WORKFLOW_STAGES: ProjectStatus[] = [
  'Approved',
  'Initial Planning',
  'Documentation Review',
  'Material Planning',
  'Procurement Pending',
  'Ready for Scheduling',
  'Scheduled',
  'Installation In Progress',
  'Verification Pending',
  'Handover Pending',
  'Completed',
];

export function canTransitionProjectStatus(
  target: ProjectStatus,
  context: {
    hasTeam: boolean;
    hasScheduledDate: boolean;
    materialReadiness: 'Not Ready' | 'Partial' | 'Ready';
    documentationReadiness: 'Pending' | 'In Review' | 'Ready';
    progressPct: number;
  }
): { allowed: boolean; reason?: string } {
  if (target === 'On Hold' || target === 'Cancelled') return { allowed: true };
  if (target === 'Scheduled' && (!context.hasTeam || !context.hasScheduledDate)) {
    return { allowed: false, reason: 'Scheduling requires an assigned installation team and a valid scheduled date.' };
  }
  if (target === 'Completed') {
    if (context.documentationReadiness !== 'Ready') {
      return { allowed: false, reason: 'Completion requires documentation readiness to be marked Ready.' };
    }
    if (context.progressPct < 100) {
      return { allowed: false, reason: 'Completion requires all project milestones to be recorded as completed.' };
    }
  }
  return { allowed: true };
}
