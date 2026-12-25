import { useState } from 'react'
import { BRAND } from '@/config/brand'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false)
  const dims =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-14 w-14' : 'h-9 w-9'

  if (failed) {
    return (
      <div
        className={`${dims} flex shrink-0 items-center justify-center rounded-lg bg-[#193B60] text-white font-bold text-sm ${className}`}
        aria-label={BRAND.developerName}
      >
        LO
      </div>
    )
  }

  return (
    <img
      src={BRAND.developerLogoLocal}
      alt={BRAND.developerName}
      onError={() => setFailed(true)}
      className={`${dims} shrink-0 rounded-lg object-contain ${className}`}
    />
  )
}
