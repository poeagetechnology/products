import { useState } from 'react'
import { BRAND } from '@/config/brand'
import { cn } from '@/utils/cn'

interface BrandLogoProps {
  variant?: 'full' | 'compact' | 'icon' | 'print'
  className?: string
  imgClassName?: string
}

export function BrandLogo({ variant = 'full', className, imgClassName }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocalPath)

  const handleError = () => {
    if (src !== BRAND.logoRemoteUrl) {
      setSrc(BRAND.logoRemoteUrl)
    }
  }

  if (variant === 'icon') {
    return (
      <div className={cn('flex items-center justify-center shrink-0', className)}>
        <img
          src={src}
          onError={handleError}
          alt="Poeage Logo"
          className={cn('h-8 w-8 object-contain', imgClassName)}
        />
      </div>
    )
  }

  if (variant === 'print') {
    return (
      <div className={cn('flex items-center gap-3', className)}>
        <img
          src={src}
          onError={handleError}
          alt="Poeage Logo"
          className={cn('h-10 w-auto object-contain', imgClassName)}
        />
        <div className="leading-tight">
          <div className="font-display text-base font-bold text-[#162638] tracking-tight">
            {BRAND.shortName}
          </div>
          <div className="text-[11px] text-[#53697B]">{BRAND.tagline}</div>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        onError={handleError}
        alt="Poeage Logo"
        className={cn('h-8 w-auto max-w-[40px] object-contain shrink-0', imgClassName)}
      />
      {variant === 'full' && (
        <div className="min-w-0 leading-tight">
          <div className="font-display text-[15px] font-bold tracking-tight truncate">
            {BRAND.shortName}
          </div>
          <div className="text-[10px] uppercase tracking-wider opacity-70 truncate">
            Freight Control ERP
          </div>
        </div>
      )}
    </div>
  )
}
