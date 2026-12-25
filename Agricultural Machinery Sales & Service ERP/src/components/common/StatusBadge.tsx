import React from 'react';
import { cn } from '@/utils/cn';
import { CheckCircle2, Clock, AlertTriangle, XCircle, Eye, MinusCircle } from 'lucide-react';

type Tone = 'completed' | 'scheduled' | 'warning' | 'critical' | 'review' | 'inactive';

const STATUS_TONE_MAP: Record<string, Tone> = {
  // Completed / Positive
  'Completed': 'completed',
  'Active': 'completed',
  'Active (Indicative)': 'completed',
  'Approved': 'completed',
  'Available': 'completed',
  'Paid': 'completed',
  'Delivered': 'completed',
  'Handover Recorded': 'completed',
  'Converted': 'completed',
  'Won': 'completed',
  'Fulfilled': 'completed',
  'Fully Received': 'completed',
  'Received': 'completed',
  'Recorded Complete': 'completed',
  'Recorded Approval': 'completed',
  'Resolved': 'completed',
  'Credited': 'completed',
  'Present': 'completed',
  'Ready for Delivery': 'completed',
  'Ready': 'completed',
  'Replacement Installed': 'completed',
  'Accepted': 'completed',
  'Posted': 'completed',
  // Scheduled / Info
  'Scheduled': 'scheduled',
  'Assigned': 'scheduled',
  'In Progress': 'scheduled',
  'Confirmed': 'scheduled',
  'Issued': 'scheduled',
  'Ordered': 'scheduled',
  'Dispatched': 'scheduled',
  'In Transit': 'scheduled',
  'Machinery Reserved': 'scheduled',
  'Reserved': 'scheduled',
  'Demonstration Scheduled': 'scheduled',
  'Demonstration Unit': 'scheduled',
  'Submitted — Demo Record': 'scheduled',
  'Submitted': 'scheduled',
  'Contacted': 'scheduled',
  'New': 'scheduled',
  'Open': 'scheduled',
  'Upcoming': 'scheduled',
  'Half Day': 'scheduled',
  // Warning / Attention
  'Pending': 'warning',
  'Pending Approval': 'warning',
  'Awaiting Parts': 'warning',
  'Awaiting Spare Parts': 'warning',
  'Awaiting Approval': 'warning',
  'Awaiting Customer Approval': 'warning',
  'Awaiting Stock': 'warning',
  'Expiring Soon': 'warning',
  'Partially Paid': 'warning',
  'Partially Received': 'warning',
  'Partially Fulfilled': 'warning',
  'Due for Review': 'warning',
  'Documents Pending': 'warning',
  'Documentation Pending': 'warning',
  'Inspection Pending': 'warning',
  'Assessment Pending': 'warning',
  'Negotiation': 'warning',
  'Offer Prepared': 'warning',
  'Follow-up Required': 'warning',
  'Under Service': 'warning',
  'Busy': 'warning',
  'Leave': 'warning',
  'Clarification Required': 'warning',
  // Critical
  'Overdue': 'critical',
  'Overdue Review': 'critical',
  'Critical': 'critical',
  'Urgent': 'critical',
  'Rejected': 'critical',
  'Recorded Rejection': 'critical',
  'Cancelled': 'critical',
  'Voided': 'critical',
  'Lost': 'critical',
  'Expired': 'critical',
  'Absent': 'critical',
  'Hold': 'critical',
  'High': 'critical',
  // Review
  'Under Review': 'review',
  'Review Required': 'review',
  'Review Pending': 'review',
  'Estimate Prepared': 'review',
  'Ready for Collection': 'review',
  'Replacement Received': 'review',
  'Returned to Supplier': 'review',
  'Eligibility Review Required': 'review',
  'Requirement Recorded': 'review',
  // Inactive
  'Draft': 'inactive',
  'Closed': 'inactive',
  'Archived': 'inactive',
  'Inactive': 'inactive',
  'Retired': 'inactive',
  'Released': 'inactive',
  'On Hold': 'inactive',
  'Unpaid': 'inactive',
  'Low': 'inactive',
  'Normal': 'scheduled',
  'Off Duty': 'inactive',
};

const TONE_CLASSES: Record<Tone, string> = {
  completed: 'bg-[#15803D]/10 text-[#15803D] border-[#15803D]/25 dark:bg-[#22c55e]/15 dark:text-[#86efac] dark:border-[#22c55e]/30',
  scheduled: 'bg-[#2563EB]/10 text-[#1D4ED8] border-[#2563EB]/25 dark:bg-[#3b82f6]/15 dark:text-[#93c5fd] dark:border-[#3b82f6]/30',
  warning: 'bg-[#B45309]/10 text-[#B45309] border-[#B45309]/25 dark:bg-[#f59e0b]/15 dark:text-[#fcd34d] dark:border-[#f59e0b]/30',
  critical: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/25 dark:bg-[#ef4444]/15 dark:text-[#fca5a5] dark:border-[#ef4444]/30',
  review: 'bg-[#7C3AED]/10 text-[#6D28D9] border-[#7C3AED]/25 dark:bg-[#8b5cf6]/15 dark:text-[#c4b5fd] dark:border-[#8b5cf6]/30',
  inactive: 'bg-[#64748B]/10 text-[#475569] border-[#64748B]/25 dark:bg-[#64748B]/20 dark:text-[#cbd5e1] dark:border-[#64748B]/30',
};

const TONE_ICONS: Record<Tone, React.ComponentType<{ className?: string }>> = {
  completed: CheckCircle2,
  scheduled: Clock,
  warning: AlertTriangle,
  critical: XCircle,
  review: Eye,
  inactive: MinusCircle,
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONE_MAP[status] ?? 'inactive';
  const Icon = TONE_ICONS[tone];
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-[6px] border px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap leading-4',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{status}</span>
    </span>
  );
}
