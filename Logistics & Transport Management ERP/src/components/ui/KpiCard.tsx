import type { LucideIcon } from 'lucide-react'
import { cn } from '@/utils/cn'

interface KpiCardProps {
  label: string
  value: string | number
  sublabel?: string
  icon?: LucideIcon
  accent?: 'orange' | 'blue' | 'teal' | 'green' | 'amber' | 'red' | 'purple'
  onClick?: () => void
  className?: string
}

const ACCENT_MAP = {
  orange: 'text-[#C95618] bg-[#C95618]/10 dark:text-[#FFAA70] dark:bg-[#FFAA70]/15',
  blue: 'text-[#326FBD] bg-[#326FBD]/10 dark:text-[#80B8E5] dark:bg-[#80B8E5]/15',
  teal: 'text-[#16849B] bg-[#16849B]/10 dark:text-[#66C4D8] dark:bg-[#66C4D8]/15',
  green: 'text-[#19824E] bg-[#19824E]/10 dark:text-[#64C996] dark:bg-[#64C996]/15',
  amber: 'text-[#B77D1D] bg-[#B77D1D]/10 dark:text-[#F0BA5D] dark:bg-[#F0BA5D]/15',
  red: 'text-[#C74343] bg-[#C74343]/10 dark:text-[#F08888] dark:bg-[#F08888]/15',
  purple: 'text-[#7864AE] bg-[#7864AE]/10 dark:text-[#B5A5E3] dark:bg-[#B5A5E3]/15',
}

export function KpiCard({
  label,
  value,
  sublabel,
  icon: Icon,
  accent = 'blue',
  onClick,
  className,
}: KpiCardProps) {
  const Component = onClick ? 'button' : 'div'
  return (
    <Component
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={cn(
        'poeage-card p-4 text-left transition-all duration-150 w-full',
        onClick && 'cursor-pointer hover:border-[var(--color-primary)]/50 hover:shadow-md',
        className
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-[12px] font-medium text-[var(--color-text-secondary)] leading-snug">
          {label}
        </span>
        {Icon && (
          <span className={cn('p-1.5 rounded-lg shrink-0', ACCENT_MAP[accent])}>
            <Icon className="w-4 h-4" />
          </span>
        )}
      </div>
      <div className="mt-2 font-display text-[26px] md:text-[28px] font-bold tracking-tight tabular-nums leading-none text-[var(--color-text)]">
        {value}
      </div>
      {sublabel && (
        <div className="mt-1.5 text-[11px] text-[var(--color-text-muted)] truncate">
          {sublabel}
        </div>
      )}
    </Component>
  )
}
