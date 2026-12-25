import { cn } from '@/utils/cn';

const STATUS_STYLES: Record<string, string> = {
  // Success / Positive
  Available: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Active: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Completed: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  'Trip Completed': 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Paid: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  'Recorded Paid — Demo': 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  'Recorded — Demo': 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Reconciled: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Verified: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Approved: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Resolved: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Present: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Allocated: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Closed: 'bg-[#EEF2F7] text-[#475569] border-[#CBD5E1] dark:bg-[#253240] dark:text-[#CBD5E1] dark:border-[#394859]',
  'Billing Completed': 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  Converted: 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',
  'Converted to Booking': 'bg-[#E6F4EE] text-[#16835D] border-[#B7DFCC] dark:bg-[#132E24] dark:text-[#58C995] dark:border-[#1E4B3A]',

  // Info / In Progress
  Confirmed: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  Assigned: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  'Driver Assigned': 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  Reserved: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  'On Trip': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D] dark:bg-[#35280D] dark:text-[#F4B740] dark:border-[#5D4616]',
  'Trip Started': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D] dark:bg-[#35280D] dark:text-[#F4B740] dark:border-[#5D4616]',
  'Trip in Progress — Demo': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D] dark:bg-[#35280D] dark:text-[#F4B740] dark:border-[#5D4616]',
  'In Progress': 'bg-[#FEF3C7] text-[#B45309] border-[#FCD34D] dark:bg-[#35280D] dark:text-[#F4B740] dark:border-[#5D4616]',
  Issued: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  New: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  Open: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  Reviewed: 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',
  'Sent — Demo': 'bg-[#EBF3FB] text-[#2878C2] border-[#BDD7F0] dark:bg-[#14293E] dark:text-[#76B4F2] dark:border-[#244666]',

  // Warning / Pending
  'Pending Assignment': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Pending Confirmation': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Pending Review': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Pending Approval': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Billing Pending': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Final Fare Pending': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Partially Paid': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  Pending: 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  Requested: 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  Maintenance: 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  Scheduled: 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'Approaching Renewal': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'On Leave': 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  High: 'bg-[#FDF6E7] text-[#B7791F] border-[#F2D9A2] dark:bg-[#332710] dark:text-[#EAC06C] dark:border-[#57421B]',
  'VIP — Demo': 'bg-[#FEF3C7] text-[#92400E] border-[#F59E0B] dark:bg-[#3B2B0A] dark:text-[#F4B740] dark:border-[#B45309]',

  // Danger
  Cancelled: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  Overdue: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  'Renewal Due': 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  Rejected: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  Lost: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  Absent: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',
  Urgent: 'bg-[#FCEBED] text-[#C63D4C] border-[#F3C2C7] dark:bg-[#361A1E] dark:text-[#F17D89] dark:border-[#5E2B32]',

  // Neutral
  Inactive: 'bg-[#EEF2F7] text-[#64748B] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]',
  Archived: 'bg-[#EEF2F7] text-[#64748B] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]',
  'Off Duty': 'bg-[#EEF2F7] text-[#64748B] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]',
  Draft: 'bg-[#EEF2F7] text-[#64748B] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]',
  'Weekly Off': 'bg-[#EEF2F7] text-[#64748B] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]',
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const style =
    STATUS_STYLES[status] ??
    'bg-[#EEF2F7] text-[#475569] border-[#DDE4EC] dark:bg-[#253240] dark:text-[#A9B7C8] dark:border-[#394859]';
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-medium leading-4',
        style,
        className
      )}
    >
      {status}
    </span>
  );
}
