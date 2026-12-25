import { Badge } from '@/components/ui/primitives';
import { statusLabel } from '@/utils/format';

type Variant = 'default' | 'success' | 'warning' | 'danger' | 'info' | 'champagne' | 'outline' | 'muted';

const STATUS_MAP: Record<string, { variant: Variant; label?: string }> = {
  // Room derived statuses
  vacant_clean: { variant: 'success', label: 'Vacant Clean' },
  vacant_dirty: { variant: 'warning', label: 'Vacant Dirty' },
  occupied: { variant: 'info', label: 'Occupied' },
  reserved: { variant: 'champagne', label: 'Reserved' },
  cleaning: { variant: 'warning', label: 'Cleaning' },
  inspection_pending: { variant: 'info', label: 'Inspection Pending' },
  out_of_order: { variant: 'danger', label: 'Out of Order' },
  out_of_service: { variant: 'muted', label: 'Out of Service' },
  // Reservation & Stay
  enquiry: { variant: 'muted' },
  tentative: { variant: 'warning' },
  confirmed: { variant: 'info' },
  room_assigned: { variant: 'default', label: 'Room Assigned' },
  checked_in: { variant: 'success', label: 'Checked In' },
  checked_out: { variant: 'muted', label: 'Checked Out' },
  cancelled: { variant: 'danger' },
  no_show: { variant: 'danger', label: 'No Show' },
  // Generic workflow
  active: { variant: 'success' },
  inactive: { variant: 'muted' },
  archived: { variant: 'muted' },
  operational: { variant: 'success' },
  open: { variant: 'info' },
  pending: { variant: 'warning' },
  assigned: { variant: 'info' },
  in_progress: { variant: 'warning', label: 'In Progress' },
  completed: { variant: 'success' },
  closed: { variant: 'muted' },
  settled: { variant: 'success' },
  paid: { variant: 'success' },
  partially_paid: { variant: 'warning', label: 'Partially Paid' },
  issued: { variant: 'info' },
  overdue: { variant: 'danger' },
  draft: { variant: 'muted' },
  submitted: { variant: 'info' },
  approved: { variant: 'success' },
  rejected: { variant: 'danger' },
  received: { variant: 'success' },
  partially_received: { variant: 'warning', label: 'Partially Received' },
  unpaid: { variant: 'warning' },
  in_stock: { variant: 'success', label: 'In Stock' },
  low_stock: { variant: 'warning', label: 'Low Stock' },
  out_of_stock: { variant: 'danger', label: 'Out of Stock' },
  clean: { variant: 'success' },
  dirty: { variant: 'warning' },
  cleaning_in_progress: { variant: 'warning', label: 'Cleaning' },
  high: { variant: 'warning' },
  urgent: { variant: 'danger' },
  critical: { variant: 'danger' },
  normal: { variant: 'muted' },
  medium: { variant: 'info' },
  low: { variant: 'muted' },
  billed: { variant: 'success' },
  served: { variant: 'info' },
  available: { variant: 'success' },
  billing_pending: { variant: 'warning', label: 'Billing Pending' },
  present: { variant: 'success' },
  absent: { variant: 'danger' },
  approved_leave: { variant: 'info', label: 'Leave' },
  weekly_off: { variant: 'muted', label: 'Weekly Off' },
  resolved: { variant: 'success' },
  under_review: { variant: 'warning', label: 'Under Review' },
  waiting: { variant: 'warning' },
  notified: { variant: 'info' },
  converted: { variant: 'success' },
  in_house: { variant: 'success', label: 'In House' },
  rooming_list_pending: { variant: 'warning', label: 'Rooming Pending' },
  fully_assigned: { variant: 'info', label: 'Fully Assigned' },
  maintenance_due: { variant: 'warning', label: 'Maintenance Due' },
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const key = status.toLowerCase();
  const cfg = STATUS_MAP[key] ?? { variant: 'outline' as Variant };
  return (
    <Badge variant={cfg.variant} className={className}>
      {cfg.label ?? statusLabel(status)}
    </Badge>
  );
}
