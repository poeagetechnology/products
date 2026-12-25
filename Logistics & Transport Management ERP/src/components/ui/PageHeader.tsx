import type { ReactNode } from 'react'
import { cn } from '@/utils/cn'

interface PageHeaderProps {
  title: string
  subtitle?: string
  badge?: string
  actions?: ReactNode
  className?: string
}

export function PageHeader({ title, subtitle, badge, actions, className }: PageHeaderProps) {
  return (
    <div className={cn('flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2.5 flex-wrap">
          <h1 className="font-display text-[24px] md:text-[28px] font-bold tracking-tight text-[var(--color-text)] leading-tight">
            {title}
          </h1>
          {badge && (
            <span className="px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider rounded bg-[var(--color-surface)] text-[var(--color-text-secondary)] border border-[var(--color-border)]">
              {badge}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="mt-1 text-[13px] text-[var(--color-text-secondary)] leading-snug">
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex items-center gap-2 flex-wrap shrink-0">{actions}</div>}
    </div>
  )
}
