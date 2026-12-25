import { cn } from '@/utils/cn';
import {
  CheckCircle2, Clock, AlertTriangle, XCircle, Info, Radio, Archive, FileEdit,
} from 'lucide-react';

type Tone = 'success' | 'info' | 'warning' | 'error' | 'neutral' | 'violet' | 'live';

const STATUS_TONES: Record<string, Tone> = {
  // Positive / Completed
  Active: 'success',
  Approved: 'success',
  'Approval Recorded': 'success',
  Confirmed: 'success',
  'Confirmed Internally': 'success',
  'Confirmation Recorded': 'success',
  Completed: 'success',
  Converted: 'success',
  Won: 'success',
  Paid: 'success',
  'Paid Recorded': 'success',
  Recorded: 'success',
  Present: 'success',
  Accepted: 'success',
  Returned: 'success',
  Received: 'success',
  Resolved: 'success',
  Ready: 'success',
  Available: 'success',
  Preferred: 'success',
  Selected: 'success',
  'Service Delivered': 'success',
  Delivered: 'success',
  Assigned: 'info',

  // Live
  Live: 'live',
  'On Duty': 'live',
  'In Transit': 'live',

  // Info / In Progress
  Planning: 'info',
  'In Progress': 'info',
  'Setup in Progress': 'info',
  'Under Review': 'info',
  'Under Comparison': 'info',
  'Under Negotiation': 'info',
  'Under Inspection': 'info',
  Negotiation: 'violet',
  'Client Review': 'info',
  'Internal Review': 'info',
  'Quotation Sent': 'info',
  'Shared Manually': 'info',
  'Ordered Manually': 'info',
  Issued: 'info',
  Dispatched: 'info',
  'Checked In': 'info',
  Contacted: 'info',
  'Requirement Collected': 'info',
  'Proposal Requested': 'info',
  Scheduled: 'info',
  Standby: 'violet',
  Submitted: 'info',
  Monitoring: 'info',
  'Mitigation Planned': 'info',
  Booked: 'info',
  Planned: 'info',
  Loaded: 'info',
  Prepared: 'info',

  // Warning / Pending
  Tentative: 'warning',
  'Tentative Hold': 'warning',
  'Awaiting Approval': 'warning',
  'Pending Approval': 'warning',
  'Pending Confirmation': 'warning',
  'Waiting for Approval': 'warning',
  Waiting: 'warning',
  Pending: 'warning',
  Maybe: 'warning',
  'Partially Paid': 'warning',
  'Partially Recorded': 'warning',
  'Partially Returned': 'warning',
  'Partially Received': 'warning',
  'Partially Accepted': 'warning',
  'Partially Allocated': 'warning',
  'Under Maintenance': 'warning',
  'Awaiting Parts': 'warning',
  Late: 'warning',
  Delayed: 'warning',
  'Partial Shift': 'warning',
  'On Leave': 'warning',
  Medium: 'warning',
  Requested: 'warning',
  Dismantling: 'warning',
  'To Do': 'neutral',
  'Not Started': 'neutral',
  New: 'info',

  // Error / Critical
  Overdue: 'error',
  Cancelled: 'error',
  Rejected: 'error',
  Lost: 'error',
  Void: 'error',
  Blocked: 'error',
  Damaged: 'error',
  Discrepancy: 'error',
  'Discrepancy Logged': 'error',
  Absent: 'error',
  Declined: 'error',
  Critical: 'error',
  High: 'warning',
  Urgent: 'error',
  Reversed: 'error',
  Blacklisted: 'error',

  // Neutral
  Draft: 'neutral',
  Archived: 'neutral',
  Inactive: 'neutral',
  Retired: 'neutral',
  Released: 'neutral',
  Closed: 'neutral',
  Expired: 'neutral',
  Skipped: 'neutral',
  Low: 'neutral',
  Excused: 'neutral',
  'Not Marked': 'neutral',
  Unpaid: 'warning',
};

const TONE_CLASSES: Record<Tone, string> = {
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  info: 'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:border-sky-800/60',
  warning: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  error: 'bg-red-50 text-red-800 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800/60',
  violet: 'bg-violet-50 text-violet-800 border-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60',
  live: 'bg-indigo-600 text-white border-indigo-700 dark:bg-indigo-500 dark:text-white dark:border-indigo-400',
  neutral: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800/60 dark:text-slate-300 dark:border-slate-700',
};

export function StatusBadge({ status, className, showIcon = true }: { status: string; className?: string; showIcon?: boolean }) {
  const tone = STATUS_TONES[status] ?? 'neutral';
  const Icon =
    tone === 'live'
      ? Radio
      : tone === 'success'
        ? CheckCircle2
        : tone === 'error'
          ? XCircle
          : tone === 'warning'
            ? AlertTriangle
            : status === 'Draft'
              ? FileEdit
              : status === 'Archived'
                ? Archive
                : tone === 'info'
                  ? Info
                  : Clock;

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        TONE_CLASSES[tone],
        className,
      )}
    >
      {showIcon && <Icon className={cn('h-3 w-3 shrink-0', tone === 'live' && 'animate-pulse')} aria-hidden="true" />}
      <span>{status}</span>
    </span>
  );
}
