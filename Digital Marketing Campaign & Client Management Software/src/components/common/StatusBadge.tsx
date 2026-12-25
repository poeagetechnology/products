import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  XCircle,
  RefreshCcw,
  CircleDot,
  PauseCircle,
} from 'lucide-react';
import { cn } from '@/utils/cn';

const GREEN_TERMS = ['approved', 'active', 'paid', 'won', 'completed', 'done', 'resolved', 'present', 'converted', 'on track', 'published', 'generated'];
const BLUE_TERMS = ['in progress', 'in production', 'in design', 'editing', 'qualified', 'contacted', 'running', 'scheduled', 'ready', 'work from home', 'issued', 'submitted', 'assigned'];
const AMBER_TERMS = ['pending', 'awaiting', 'review', 'negotiation', 'partially paid', 'under pacing', 'over pacing', 'onboarding', 'follow-up', 'shortlisted', 'draft', 'half day'];
const RED_TERMS = ['rejected', 'blocked', 'overdue', 'lost', 'cancelled', 'voided', 'over budget', 'absent', 'issue', 'suspended', 'expired', 'invalid'];
const PURPLE_TERMS = ['revision', 'changes requested', 'clarification', 'inconclusive'];

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status.toLowerCase();

  let tone = 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700';
  let Icon = PauseCircle;

  if (GREEN_TERMS.some((t) => s.includes(t)) && !s.includes('awaiting')) {
    tone = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60';
    Icon = CheckCircle2;
  } else if (RED_TERMS.some((t) => s.includes(t))) {
    tone = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60';
    Icon = XCircle;
  } else if (PURPLE_TERMS.some((t) => s.includes(t))) {
    tone = 'bg-violet-50 text-violet-700 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60';
    Icon = RefreshCcw;
  } else if (AMBER_TERMS.some((t) => s.includes(t))) {
    tone = 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60';
    Icon = s.includes('pacing') ? AlertTriangle : Clock;
  } else if (BLUE_TERMS.some((t) => s.includes(t))) {
    tone = 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60';
    Icon = CircleDot;
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      <Icon className="h-3 w-3 flex-shrink-0" />
      <span>{status}</span>
    </span>
  );
}
