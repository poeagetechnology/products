import { Link } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { ArrowUpRight } from 'lucide-react'
import { cn } from '@/utils/format'

interface KpiCardProps {
  title: string
  value: string | number
  subtitle?: string
  icon: LucideIcon
  to?: string
  tone?: 'navy' | 'indigo' | 'teal' | 'gold' | 'emerald' | 'amber' | 'rose' | 'blue'
  className?: string
}

const TONE_STYLES: Record<NonNullable<KpiCardProps['tone']>, string> = {
  navy: 'bg-[#193B60]/10 text-[#193B60] dark:bg-sky-500/15 dark:text-sky-300',
  indigo: 'bg-indigo-50 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300',
  teal: 'bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-300',
  gold: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-300',
  rose: 'bg-rose-50 text-rose-600 dark:bg-rose-500/15 dark:text-rose-300',
  blue: 'bg-blue-50 text-blue-600 dark:bg-blue-500/15 dark:text-blue-300',
}

export function KpiCard({
  title,
  value,
  subtitle,
  icon: Icon,
  to,
  tone = 'indigo',
  className,
}: KpiCardProps) {
  const inner = (
    <div
      className={cn(
        'erp-card group flex flex-col justify-between p-4 transition-all duration-150',
        to && 'hover:border-indigo-400/60 hover:shadow-sm cursor-pointer',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-medium text-[var(--text-secondary)]">{title}</span>
        <div className={cn('flex h-8 w-8 shrink-0 items-center justify-center rounded-lg', TONE_STYLES[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </div>
      <div className="mt-2.5 flex items-end justify-between gap-2">
        <div>
          <div className="font-numeric text-xl font-bold tracking-tight text-[var(--text-primary)]">
            {value}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-[11px] text-[var(--text-secondary)]">{subtitle}</p>
          )}
        </div>
        {to && (
          <ArrowUpRight className="h-4 w-4 text-[var(--text-secondary)] opacity-0 transition-opacity group-hover:opacity-100" />
        )}
      </div>
    </div>
  )

  return to ? <Link to={to}>{inner}</Link> : inner
}
