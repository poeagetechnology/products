import * as React from 'react';
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  Eye,
  MinusCircle,
  Loader2,
} from 'lucide-react';
import { cn } from '@/utils/cn';

type StatusTone = 'completed' | 'pending' | 'progress' | 'critical' | 'review' | 'inactive';

function inferTone(status: string): StatusTone {
  const s = status.toLowerCase();
  if (
    ['completed', 'paid', 'approved', 'won', 'active', 'ready', 'received', 'posted', 'resolved', 'fully received', 'recorded approval', 'recorded disbursement', 'installed', 'good', 'converted', 'reviewed', 'fulfilled', 'present', 'available'].some((k) =>
      s.includes(k)
    )
  ) {
    return 'completed';
  }
  if (['overdue', 'critical', 'rejected', 'cancelled', 'voided', 'lost', 'expired', 'damaged', 'absent', 'blocked', 'not ready', 'recorded rejection'].some((k) => s.includes(k))) {
    return 'critical';
  }
  if (['in progress', 'scheduled', 'issued', 'ordered', 'in transit', 'negotiation', 'partially', 'contacted', 'submitted', 'assigned', 'busy'].some((k) => s.includes(k))) {
    return 'progress';
  }
  if (['review', 'clarification', 'verification', 'handover', 'replacement', 'claim', 'assessment', 'survey required'].some((k) => s.includes(k))) {
    return 'review';
  }
  if (['inactive', 'archived', 'draft', 'closed', 'retired', 'not applicable', 'none', 'not started', 'on hold', 'suspended', 'leave', 'holiday'].some((k) => s.includes(k))) {
    return 'inactive';
  }
  return 'pending';
}

const TONE_STYLES: Record<StatusTone, string> = {
  completed: 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/25 dark:bg-[#22C55E]/15 dark:text-[#76D6A7]',
  pending: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25 dark:bg-[#F59E0B]/15 dark:text-[#F7C65C]',
  progress: 'bg-[#2563EB]/10 text-[#2563EB] border-[#2563EB]/25 dark:bg-[#3B82F6]/15 dark:text-[#93C5FD]',
  critical: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]',
  review: 'bg-[#7C3AED]/10 text-[#7C3AED] border-[#7C3AED]/25 dark:bg-[#8B5CF6]/15 dark:text-[#C4B5FD]',
  inactive: 'bg-[#64748B]/10 text-[#475569] border-[#64748B]/25 dark:bg-[#64748B]/20 dark:text-[#CBD5E1]',
};

const TONE_ICONS: Record<StatusTone, React.ComponentType<{ className?: string }>> = {
  completed: CheckCircle2,
  pending: Clock,
  progress: Loader2,
  critical: XCircle,
  review: Eye,
  inactive: MinusCircle,
};

interface StatusBadgeProps {
  status: string;
  tone?: StatusTone;
  className?: string;
}

export function StatusBadge({ status, tone, className }: StatusBadgeProps) {
  const resolved = tone ?? inferTone(status);
  const Icon = TONE_ICONS[resolved];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        TONE_STYLES[resolved],
        className
      )}
    >
      <Icon className={cn('h-3 w-3 shrink-0', resolved === 'progress' && 'animate-spin')} />
      <span>{status}</span>
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  const p = priority.toLowerCase();
  const tone: StatusTone = p === 'critical' ? 'critical' : p === 'high' ? 'pending' : p === 'medium' ? 'progress' : 'inactive';
  return (
    <span className={cn('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-medium', TONE_STYLES[tone])}>
      {p === 'critical' && <AlertTriangle className="h-3 w-3" />}
      {priority}
    </span>
  );
}
