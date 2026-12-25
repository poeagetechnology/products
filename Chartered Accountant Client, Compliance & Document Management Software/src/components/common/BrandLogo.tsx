import { useState } from 'react';
import { BRANDING } from '@/constants/branding';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ className, size = 'md' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);
  const dim = size === 'sm' ? 'h-7 w-7' : size === 'lg' ? 'h-12 w-12' : 'h-8 w-8';

  if (failed) {
    return (
      <div
        className={cn(
          dim,
          'flex shrink-0 items-center justify-center rounded-md bg-navy text-white font-heading font-bold text-xs',
          className,
        )}
        aria-label={BRANDING.company}
      >
        LO
      </div>
    );
  }

  return (
    <img
      src={BRANDING.logoUrl}
      alt={BRANDING.company}
      className={cn(dim, 'shrink-0 object-contain', className)}
      onError={() => setFailed(true)}
    />
  );
}
