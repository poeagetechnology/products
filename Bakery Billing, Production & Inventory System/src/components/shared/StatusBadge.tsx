import React from 'react';
import { cn } from '@/utils/cn';

type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'caramel';

const STATUS_TONES: Record<string, BadgeTone> = {
  Completed: 'success',
  Paid: 'success',
  'Paid — Demo': 'success',
  Received: 'success',
  Approved: 'success',
  Active: 'success',
  Available: 'success',
  Present: 'success',
  'Stock Received': 'success',
  'Finished Stock Received': 'success',
  'Delivered — Demo': 'success',
  'Pickup Completed': 'success',
  Fulfilled: 'success',
  Ready: 'success',
  'Ready for Pickup': 'success',
  Open: 'info',
  'In Production': 'info',
  'In Progress': 'info',
  'In Use': 'info',
  'In Transit — Demo': 'info',
  'Dispatched — Demo': 'info',
  'Out for Delivery — Demo': 'info',
  Ordered: 'info',
  Decorating: 'info',
  Preparing: 'info',
  Confirmed: 'info',
  Assigned: 'info',
  Scheduled: 'info',
  Submitted: 'warning',
  Planned: 'warning',
  Pending: 'warning',
  'Pending Approval': 'warning',
  'Pending Deposit': 'warning',
  'Partially Paid': 'warning',
  'Partially Received': 'warning',
  'Approaching Recorded Expiry': 'warning',
  'Documentation Pending': 'warning',
  'Documentation Review Pending': 'warning',
  'Material Review Pending': 'warning',
  'Maintenance Scheduled': 'warning',
  'Under Maintenance': 'warning',
  'Half Day': 'warning',
  'On Leave': 'warning',
  'Materials Reserved': 'caramel',
  'Quotation Prepared': 'caramel',
  'Production Scheduled': 'caramel',
  Packed: 'caramel',
  Packing: 'caramel',
  'Output Recorded': 'caramel',
  'Low Stock': 'warning',
  'Recorded Expired': 'danger',
  Quarantined: 'danger',
  Cancelled: 'danger',
  Rejected: 'danger',
  Overdue: 'danger',
  'Out of Service': 'danger',
  Shortage: 'danger',
  Absent: 'danger',
  Refunded: 'danger',
  Returned: 'danger',
  'Failed Delivery Record': 'danger',
  Draft: 'neutral',
  Closed: 'neutral',
  Depleted: 'neutral',
  Retired: 'neutral',
  Enquiry: 'neutral',
  'Design Discussion': 'info',
  Requested: 'warning',
};

const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    'bg-[#27805b]/12 text-[#1e6648] border-[#27805b]/25 dark:bg-[#65c69c]/15 dark:text-[#65c69c] dark:border-[#65c69c]/30',
  warning:
    'bg-[#b7791f]/12 text-[#8f5d14] border-[#b7791f]/25 dark:bg-[#e8bb65]/15 dark:text-[#e8bb65] dark:border-[#e8bb65]/30',
  danger:
    'bg-[#c24148]/12 text-[#9e2f36] border-[#c24148]/25 dark:bg-[#ef8181]/15 dark:text-[#ef8181] dark:border-[#ef8181]/30',
  info:
    'bg-[#3b72a5]/12 text-[#2b5882] border-[#3b72a5]/25 dark:bg-[#83b1eb]/15 dark:text-[#83b1eb] dark:border-[#83b1eb]/30',
  caramel:
    'bg-[#d8a35d]/18 text-[#7c4d14] border-[#d8a35d]/35 dark:bg-[#ebc184]/15 dark:text-[#ebc184] dark:border-[#ebc184]/30',
  neutral:
    'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
};

export const StatusBadge: React.FC<{
  status: string;
  tone?: BadgeTone;
  className?: string;
}> = ({ status, tone, className }) => {
  const resolved = tone ?? STATUS_TONES[status] ?? 'neutral';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-medium leading-tight',
        TONE_CLASSES[resolved],
        className
      )}
    >
      {status}
    </span>
  );
};
