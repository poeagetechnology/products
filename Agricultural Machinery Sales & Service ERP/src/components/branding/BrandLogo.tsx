import React, { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

export function BrandLogo({ size = 'md', showText = false, inverted = false, className }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocalPath);

  const handleError = () => {
    if (src !== BRAND.logoFallbackUrl) {
      setSrc(BRAND.logoFallbackUrl);
    }
  };

  return (
    <div className={cn('inline-flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        alt={`${BRAND.companyName} official logo`}
        onError={handleError}
        className={cn(
          SIZE_CLASSES[size],
          'object-contain shrink-0 rounded-[4px] bg-white/95 p-0.5',
        )}
        draggable={false}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate',
              size === 'sm' ? 'text-sm' : 'text-base',
              inverted ? 'text-white' : 'text-foreground',
            )}
          >
            {BRAND.shortName}
          </div>
          <div
            className={cn(
              'text-[10px] font-medium truncate tracking-wide uppercase',
              inverted ? 'text-[#B6C5AC]' : 'text-text-muted',
            )}
          >
            Machinery ERP
          </div>
        </div>
      )}
    </div>
  );
}
