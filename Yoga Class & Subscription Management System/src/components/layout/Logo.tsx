import { useState } from 'react'
import { BRAND } from '@/config/brand'
import { cn } from '@/lib/utils'

export function OfficialLogo({
  className,
  alt = 'Poeage Official Logo',
}: {
  className?: string
  alt?: string
}) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal)

  return (
    <img
      src={src}
      alt={alt}
      onError={() => {
        if (src !== BRAND.logoFallback) setSrc(BRAND.logoFallback)
      }}
      className={cn('object-contain shrink-0 select-none', className)}
    />
  )
}

export function PoweredByAttribution({ className, dark = false }: { className?: string; dark?: boolean }) {
  return (
    <p className={cn('text-[11px] leading-tight', dark ? 'text-[var(--sidebar-muted)]' : 'text-[var(--text-muted)]', className)}>
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline underline-offset-2 transition-colors',
          dark ? 'text-[#F2F7F1] hover:text-[var(--sandstone)]' : 'text-[var(--primary)] hover:text-[var(--primary-hover)]',
        )}
      >
        {BRAND.company}
      </a>
    </p>
  )
}
