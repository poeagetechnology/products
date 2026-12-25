import { CheckCircle2, Clock, AlertTriangle, XCircle, ShieldAlert, PauseCircle, CircleDot } from 'lucide-react';
import { cn } from '@/utils/cn';

type SemanticTone = 'completed' | 'progress' | 'warning' | 'critical' | 'hold' | 'inactive' | 'neutral';

function resolveTone(status: string): SemanticTone {
  const s = status.toLowerCase();
  if (
    ['completed', 'closed', 'approved', 'effective', 'accepted', 'paid', 'dispatched', 'posted', 'active', 'available', 'ready', 'received', 'fully received', 'won', 'converted', 'current record', 'implemented', 'resolved', 'present', 'good', 'recorded restored'].some(
      (k) => s === k
    )
  ) {
    return 'completed';
  }
  if (
    ['in progress', 'in production', 'released', 'scheduled', 'assigned', 'issued', 'ordered', 'recorded in production', 'allocated', 'partially fulfilled', 'partially completed', 'partially received', 'partially paid', 'partially dispatched', 'partially issued', 'in process', 'in transit', 'negotiation', 'under commercial review', 'impact review', 'investigation recorded', 'action planned'].some(
      (k) => s === k
    )
  ) {
    return 'progress';
  }
  if (
    ['quality hold', 'quarantine', 'hold', 'disposition pending', 'review required', 'under review', 'approval pending', 'verification pending'].some(
      (k) => s.includes(k)
    )
  ) {
    return 'hold';
  }
  if (
    ['breakdown reported', 'critical', 'rejected', 'overdue', 'cancelled', 'voided', 'lost', 'absent', 'needs review', 'high'].some(
      (k) => s === k
    )
  ) {
    return 'critical';
  }
  if (
    ['pending', 'material pending', 'awaiting material', 'awaiting parts', 'awaiting production', 'awaiting quality release', 'planned maintenance', 'expiring soon', 'review due', 'unpaid', 'on hold', 'fair', 'watch', 'half day', 'major', 'pending approval', 'draft', 'submitted', 'new', 'requirements recorded', 'planning pending', 'production planned'].some(
      (k) => s.includes(k)
    )
  ) {
    return 'warning';
  }
  if (['inactive', 'archived', 'retired', 'superseded', 'expired', 'reversed', 'leave', 'weekly off', 'holiday'].some((k) => s === k)) {
    return 'inactive';
  }
  return 'neutral';
}

const toneStyles: Record<SemanticTone, string> = {
  completed: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  progress: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800',
  warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  critical: 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  hold: 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800',
  inactive: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
  neutral: 'bg-secondary text-foreground border-border',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = resolveTone(status);
  const Icon =
    tone === 'completed'
      ? CheckCircle2
      : tone === 'progress'
      ? Clock
      : tone === 'warning'
      ? AlertTriangle
      : tone === 'critical'
      ? XCircle
      : tone === 'hold'
      ? ShieldAlert
      : tone === 'inactive'
      ? PauseCircle
      : CircleDot;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium whitespace-nowrap',
        toneStyles[tone],
        className
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      {status}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const cls =
    priority === 'Urgent' || priority === 'Critical'
      ? 'bg-red-50 text-red-700 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800'
      : priority === 'High'
      ? 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/50 dark:text-orange-300 dark:border-orange-800'
      : priority === 'Low'
      ? 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
      : 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800';
  return (
    <span className={cn('inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide', cls)}>
      {priority}
    </span>
  );
}
