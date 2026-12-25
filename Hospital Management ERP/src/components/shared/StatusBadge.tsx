import React from 'react';
import { cn } from '@/utils/cn';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'primary';

const TONE_MAP: Record<string, Tone> = {
  // Positive / Completed / Available
  Active: 'success',
  Available: 'success',
  Completed: 'success',
  Paid: 'success',
  'Marked Paid': 'success',
  Approved: 'success',
  Settled: 'success',
  Discharged: 'success',
  Dispensed: 'success',
  Received: 'success',
  Present: 'success',
  Resolved: 'success',
  Closed: 'neutral',
  Posted: 'success',
  Recorded: 'success',

  // Active / In Progress / Info
  Confirmed: 'info',
  Scheduled: 'info',
  'Checked In': 'info',
  'In Consultation': 'info',
  'In Progress': 'info',
  Processing: 'info',
  Admitted: 'info',
  Occupied: 'info',
  'In Use': 'info',
  'In Transit — Demo': 'info',
  Issued: 'info',
  Ordered: 'info',
  Generated: 'info',
  'Under Review': 'info',
  'Report Reviewed': 'info',
  'Sample Recorded': 'info',
  'Study Recorded': 'info',
  Assigned: 'info',
  Acknowledged: 'info',
  Open: 'info',
  'On Leave': 'warning',

  // Warning / Pending / Partial
  Pending: 'warning',
  Waiting: 'warning',
  Reserved: 'warning',
  Cleaning: 'warning',
  'Discharge Planned': 'warning',
  'Pending Dispensing': 'warning',
  'Partially Dispensed': 'warning',
  'Partially Paid': 'warning',
  'Partially Approved': 'warning',
  'Partially Received': 'warning',
  'Pending Approval': 'warning',
  'Sample Pending': 'warning',
  'Result Draft': 'warning',
  'Report Pending': 'warning',
  'Awaiting Assessment': 'warning',
  'Observation Recorded': 'warning',
  'Documentation Pending': 'warning',
  'Administrative Review': 'warning',
  'Information Requested': 'warning',
  'Half Day': 'warning',
  Requested: 'warning',
  Submitted: 'warning',
  'Submitted — Demo': 'warning',
  'Under Maintenance': 'warning',
  Maintenance: 'warning',
  'Priority Admin': 'warning',
  Priority: 'warning',
  'Investigation Requested': 'warning',
  'Billing Pending': 'warning',

  // Danger / Overdue / Cancelled / Expired
  Cancelled: 'danger',
  Rejected: 'danger',
  Overdue: 'danger',
  Expired: 'danger',
  Quarantined: 'danger',
  Absent: 'danger',
  'No Show': 'danger',
  'Immediate Admin': 'danger',
  'Out of Service': 'danger',
  Refunded: 'danger',
  Depleted: 'danger',

  // Neutral / Draft / Archived
  Draft: 'neutral',
  Archived: 'neutral',
  Inactive: 'neutral',
  Retired: 'neutral',
  'Weekly Off': 'neutral',
  Credited: 'primary',
  Restock: 'success',
  Quarantine: 'danger',
  Routine: 'neutral',
  'Routine Admin': 'neutral',
};

const TONE_CLASSES: Record<Tone, string> = {
  success: 'bg-success/12 text-success border-success/25',
  warning: 'bg-warning/15 text-warning border-warning/30',
  danger: 'bg-danger/12 text-danger border-danger/25',
  info: 'bg-info/12 text-info border-info/25',
  primary: 'bg-primary/12 text-primary border-primary/25',
  neutral: 'bg-surface text-muted-foreground border-border',
};

export const StatusBadge: React.FC<{
  status: string;
  tone?: Tone;
  className?: string;
}> = ({ status, tone, className }) => {
  const resolved = tone ?? TONE_MAP[status] ?? 'neutral';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap',
        TONE_CLASSES[resolved],
        className
      )}
    >
      {status}
    </span>
  );
};
