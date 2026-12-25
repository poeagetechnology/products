import { BRAND } from '@/config/brand'

interface DeveloperCreditProps {
  compact?: boolean
  className?: string
}

export function DeveloperCredit({ compact = false, className = '' }: DeveloperCreditProps) {
  return (
    <div
      className={`text-[11px] font-medium tracking-tight ${compact ? 'text-center' : ''} ${className}`}
    >
      <span className="developer-credit-gradient">
        Crafted By{' '}
        <a
          href={BRAND.developerWebsite}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold underline decoration-transparent underline-offset-2 transition-colors hover:decoration-current focus:outline-none focus:ring-2 focus:ring-indigo-500 rounded-sm"
        >
          {BRAND.developerName}
        </a>
      </span>
    </div>
  )
}
