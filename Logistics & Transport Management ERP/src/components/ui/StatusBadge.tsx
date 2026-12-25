import { STATUS_COLORS, type SemanticStatusKey } from '@/config/theme'
import { cn } from '@/utils/cn'
import { formatStatusLabel } from '@/utils/format'

const STATUS_TO_KEY: Record<string, SemanticStatusKey> = {
  booked: 'booked',
  new: 'booked',
  draft: 'booked',
  scheduled: 'booked',
  planned: 'booked',
  issued: 'booked',
  finalised: 'booked',
  awaiting_pickup: 'awaiting_pickup',
  requested: 'awaiting_pickup',
  pickup_pending: 'awaiting_pickup',
  pending: 'awaiting_pickup',
  pending_collection: 'awaiting_pickup',
  pending_review: 'awaiting_pickup',
  under_review: 'awaiting_pickup',
  negotiation: 'awaiting_pickup',
  picked_up: 'picked_up',
  pickup_assigned: 'picked_up',
  assigned: 'picked_up',
  collected: 'picked_up',
  reserved: 'picked_up',
  approved: 'picked_up',
  at_hub: 'at_hub',
  stored: 'at_hub',
  ready: 'at_hub',
  verified: 'at_hub',
  loading: 'loading',
  ready_for_dispatch: 'loading',
  partially_paid: 'loading',
  partially_collected: 'loading',
  partially_delivered: 'loading',
  partially_received: 'loading',
  in_transit: 'in_transit',
  dispatched: 'in_transit',
  in_progress: 'in_transit',
  on_trip: 'in_transit',
  out_for_delivery: 'out_for_delivery',
  out_for_pickup: 'out_for_delivery',
  at_intermediate_hub: 'out_for_delivery',
  delivered: 'delivered',
  completed: 'delivered',
  closed: 'delivered',
  paid: 'delivered',
  settled: 'delivered',
  reconciled: 'delivered',
  accepted: 'delivered',
  accepted_demo: 'delivered',
  converted: 'delivered',
  received: 'delivered',
  available: 'delivered',
  active: 'delivered',
  valid_demo: 'delivered',
  resolved: 'delivered',
  delayed: 'delayed',
  expiring_soon: 'delayed',
  overdue: 'delayed',
  settlement_pending: 'delayed',
  remittance_pending: 'delayed',
  medium: 'delayed',
  failed_delivery: 'failed_delivery',
  failed_pickup: 'failed_delivery',
  damaged: 'failed_delivery',
  missing: 'failed_delivery',
  critical: 'failed_delivery',
  high: 'failed_delivery',
  open: 'failed_delivery',
  expired_demo: 'failed_delivery',
  discrepancy: 'failed_delivery',
  returned: 'returned',
  returned_to_origin: 'returned',
  reversed: 'returned',
  under_maintenance: 'maintenance',
  in_service: 'maintenance',
  vehicle_blocked: 'maintenance',
  awaiting_parts: 'maintenance',
  on_leave: 'maintenance',
  rest_period: 'maintenance',
  cancelled: 'cancelled',
  inactive: 'cancelled',
  rejected: 'cancelled',
  expired: 'cancelled',
}

interface StatusBadgeProps {
  status: string
  label?: string
  className?: string
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const key = STATUS_TO_KEY[status.toLowerCase()] ?? 'booked'
  const token = STATUS_COLORS[key]
  const display = label ?? formatStatusLabel(status)

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] font-medium whitespace-nowrap leading-4',
        token.bg,
        token.text,
        token.border,
        className
      )}
    >
      <span
        className="w-1.5 h-1.5 rounded-full shrink-0"
        style={{ backgroundColor: token.hex }}
        aria-hidden="true"
      />
      {display}
    </span>
  )
}
