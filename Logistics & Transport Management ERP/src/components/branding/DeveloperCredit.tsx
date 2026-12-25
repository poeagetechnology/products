import { BRAND } from '@/config/brand'
import { cn } from '@/utils/cn'

interface DeveloperCreditProps {
  className?: string
  subtle?: boolean
}

export function DeveloperCredit({ className, subtle = true }: DeveloperCreditProps) {
  return (
    <p
      className={cn(
        'text-[11px] leading-none',
        subtle ? 'text-[var(--color-text-muted)]' : 'text-current opacity-80',
        className
      )}
    >
      Powered by{' '}
      <a
        href={BRAND.developerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium underline decoration-dotted underline-offset-2 hover:opacity-100 transition-opacity"
      >
        {BRAND.developer}
      </a>
    </p>
  )
}
