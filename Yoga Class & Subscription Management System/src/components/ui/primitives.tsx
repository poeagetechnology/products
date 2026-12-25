import React from 'react'
import { cn } from '@/lib/utils'
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Info,
  Snowflake,
  X,
  Inbox,
} from 'lucide-react'

/* ---------- Button ---------- */
export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'terracotta'
  size?: 'sm' | 'md' | 'lg' | 'icon'
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', type = 'button', ...props }, ref) => {
    const variants: Record<NonNullable<ButtonProps['variant']>, string> = {
      primary: 'bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] shadow-xs',
      secondary: 'bg-[var(--surface-alt)] text-[var(--text-primary)] hover:opacity-90 border border-[var(--border-color)]',
      outline: 'border border-[var(--border-color)] bg-transparent text-[var(--text-primary)] hover:bg-[var(--surface-alt)]',
      ghost: 'bg-transparent text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] hover:text-[var(--text-primary)]',
      danger: 'bg-[var(--error)] text-white hover:opacity-90',
      terracotta: 'bg-[var(--terracotta)] text-white hover:opacity-90',
    }
    const sizes: Record<NonNullable<ButtonProps['size']>, string> = {
      sm: 'h-8 px-3 text-xs rounded-[8px] gap-1.5',
      md: 'h-9 px-4 text-sm rounded-[8px] gap-2',
      lg: 'h-10 px-5 text-sm rounded-[8px] gap-2',
      icon: 'h-9 w-9 rounded-[8px] justify-center',
    }
    return (
      <button
        ref={ref}
        type={type}
        className={cn(
          'inline-flex items-center font-medium transition-colors whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed shrink-0',
          variants[variant],
          sizes[size],
          className,
        )}
        {...props}
      />
    )
  },
)
Button.displayName = 'Button'

/* ---------- Card ---------- */
export function Card({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'rounded-[12px] border border-[var(--border-color)] bg-[var(--surface)] text-[var(--text-primary)] shadow-[0_1px_2px_rgba(41,53,45,0.04)]',
        className,
      )}
      {...props}
    />
  )
}

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-wrap items-center justify-between gap-2 px-5 py-4 border-b border-[var(--border-color)]', className)} {...props} />
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn('text-[15px] font-semibold text-[var(--text-primary)]', className)} {...props} />
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('p-5', className)} {...props} />
}

/* ---------- Form Controls ---------- */
export function Label({ className, ...props }: React.LabelHTMLAttributes<HTMLLabelElement>) {
  return <label className={cn('block text-[13px] font-medium text-[var(--text-primary)] mb-1.5', className)} {...props} />
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'h-9 w-full rounded-[8px] border border-[var(--border-color)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none disabled:opacity-50',
        className,
      )}
      {...props}
    />
  ),
)
Input.displayName = 'Input'

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'h-9 w-full rounded-[8px] border border-[var(--border-color)] bg-[var(--surface)] px-3 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none disabled:opacity-50',
        className,
      )}
      {...props}
    >
      {children}
    </select>
  ),
)
Select.displayName = 'Select'

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-[8px] border border-[var(--border-color)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--primary)] focus:outline-none disabled:opacity-50 min-h-[76px]',
        className,
      )}
      {...props}
    />
  ),
)
Textarea.displayName = 'Textarea'

/* ---------- Status Badge (Colour + Icon + Text) ---------- */
export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = (status || '').toLowerCase()
  let tone = 'bg-[var(--surface-alt)] text-[var(--text-secondary)] border-[var(--border-color)]'
  let Icon = Info

  if (
    ['active', 'paid', 'paid recorded', 'completed', 'approved', 'present', 'converted', 'attended', 'confirmed', 'available', 'in stock', 'closed', 'received', 'rewarded', 'recorded', 'read', 'implemented', 'redeemed', 'checked in', 'renewed'].some((k) => s.includes(k)) &&
    !s.includes('partially') &&
    !s.includes('pending') &&
    !s.includes('not ')
  ) {
    tone = 'bg-[var(--success-bg)] text-[var(--success)] border-transparent'
    Icon = CheckCircle2
  } else if (
    ['frozen', 'scheduled', 'upcoming', 'registration open', 'confirmed internally', 'dispatched', 'reserved', 'open', 'in progress', 'ready to start', 'submitted', 'under review', 'unread', 'promotion offered'].some((k) => s.includes(k))
  ) {
    tone = 'bg-[var(--info-bg)] text-[var(--info)] border-transparent'
    Icon = s.includes('frozen') ? Snowflake : Clock
  } else if (
    ['pending', 'partial', 'expiring', 'low stock', 'low availability', 'late', 'wait', 'requested', 'draft', 'rescheduled', 'follow-up', 'discussion', 'maintenance', 'review required', 'excused', 'on leave', 'half day'].some((k) => s.includes(k))
  ) {
    tone = 'bg-[var(--warning-bg)] text-[var(--warning)] border-transparent'
    Icon = AlertTriangle
  } else if (
    ['expired', 'cancelled', 'overdue', 'rejected', 'lost', 'absent', 'no-show', 'void', 'out of stock', 'inactive', 'reversed', 'declined', 'high'].some((k) => s.includes(k))
  ) {
    tone = 'bg-[var(--error-bg)] text-[var(--error)] border-transparent'
    Icon = XCircle
  }

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        tone,
        className,
      )}
    >
      <Icon className="h-3 w-3 shrink-0" />
      <span>{status}</span>
    </span>
  )
}

/* ---------- Modal Dialog ---------- */
export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  size = 'md',
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: React.ReactNode
  footer?: React.ReactNode
  size?: 'sm' | 'md' | 'lg' | 'xl'
}) {
  if (!open) return null
  const sizes = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-3xl',
    xl: 'max-w-5xl',
  }
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[1px]" role="dialog" aria-modal="true" aria-labelledby="modal-title">
      <div className={cn('w-full rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] shadow-xl max-h-[90vh] flex flex-col', sizes[size])}>
        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-[var(--border-color)]">
          <div>
            <h2 id="modal-title" className="text-base font-semibold text-[var(--text-primary)]">{title}</h2>
            {subtitle && <p className="text-xs text-[var(--text-secondary)] mt-0.5">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="rounded-[8px] p-1 text-[var(--text-secondary)] hover:bg-[var(--surface-alt)] hover:text-[var(--text-primary)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto flex-1">{children}</div>
        {footer && (
          <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-[var(--border-color)] bg-[var(--bg)]/50 rounded-b-[14px]">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

/* ---------- Page Header ---------- */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string
  description?: string
  actions?: React.ReactNode
}) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
      <div>
        <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[var(--text-primary)] leading-tight">
          {title}
        </h1>
        {description && (
          <p className="text-sm text-[var(--text-secondary)] mt-1 max-w-3xl">{description}</p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 shrink-0">{actions}</div>}
    </div>
  )
}

/* ---------- KPI Stat Card ---------- */
export function StatCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'sage',
  onClick,
}: {
  label: string
  value: string | number
  sublabel?: string
  icon?: React.ComponentType<{ className?: string }>
  accent?: 'sage' | 'eucalyptus' | 'terracotta' | 'sandstone' | 'info' | 'warning'
  onClick?: () => void
}) {
  const accentBg = {
    sage: 'bg-[var(--primary)]/12 text-[var(--primary)]',
    eucalyptus: 'bg-[var(--eucalyptus)]/15 text-[var(--eucalyptus)]',
    terracotta: 'bg-[var(--terracotta)]/15 text-[var(--terracotta)]',
    sandstone: 'bg-[var(--sandstone)]/30 text-[var(--warning)]',
    info: 'bg-[var(--info-bg)] text-[var(--info)]',
    warning: 'bg-[var(--warning-bg)] text-[var(--warning)]',
  }[accent]

  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-4 transition-colors',
        onClick && 'cursor-pointer hover:border-[var(--primary)]/60',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-[var(--text-secondary)] truncate">{label}</p>
          <p className="text-[24px] sm:text-[28px] font-bold tabular-nums text-[var(--text-primary)] mt-1 leading-none">
            {value}
          </p>
          {sublabel && <p className="text-xs text-[var(--text-muted)] mt-1.5 truncate">{sublabel}</p>}
        </div>
        {Icon && (
          <div className={cn('h-9 w-9 rounded-[10px] flex items-center justify-center shrink-0', accentBg)}>
            <Icon className="h-[18px] w-[18px]" />
          </div>
        )}
      </div>
    </Card>
  )
}

/* ---------- Empty State ---------- */
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-12 px-4">
      <div className="h-12 w-12 rounded-full bg-[var(--surface-alt)] flex items-center justify-center text-[var(--text-muted)] mb-3">
        <Inbox className="h-6 w-6" />
      </div>
      <h4 className="text-sm font-semibold text-[var(--text-primary)]">{title}</h4>
      {description && <p className="text-xs text-[var(--text-secondary)] mt-1 max-w-sm">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ---------- Tabs ---------- */
export function TabBar({
  tabs,
  active,
  onChange,
}: {
  tabs: { id: string; label: string; count?: number }[]
  active: string
  onChange: (id: string) => void
}) {
  return (
    <div className="flex items-center gap-1 overflow-x-auto pb-1 mb-4 border-b border-[var(--border-color)]">
      {tabs.map((t) => {
        const isActive = t.id === active
        return (
          <button
            key={t.id}
            onClick={() => onChange(t.id)}
            className={cn(
              'px-3.5 py-2 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors -mb-[5px]',
              isActive
                ? 'border-[var(--primary)] text-[var(--primary)]'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)]',
            )}
          >
            {t.label}
            {typeof t.count === 'number' && (
              <span className={cn('ml-1.5 rounded-full px-1.5 py-0.5 text-[11px] tabular-nums', isActive ? 'bg-[var(--primary)]/12 text-[var(--primary)]' : 'bg-[var(--surface-alt)] text-[var(--text-muted)]')}>
                {t.count}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
