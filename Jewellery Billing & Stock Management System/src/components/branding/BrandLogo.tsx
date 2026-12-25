import React, { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  inverted?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  inverted = false,
  className,
}) => {
  const [src, setSrc] = useState<string>(BRAND.localLogoPath);

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src={src}
        alt="Poeage Logo"
        onError={() => {
          if (src !== BRAND.remoteLogoFallback) {
            setSrc(BRAND.remoteLogoFallback);
          }
        }}
        className={cn(SIZE_MAP[size], 'object-contain shrink-0')}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate',
              size === 'lg' ? 'text-lg' : size === 'sm' ? 'text-sm' : 'text-[15px]',
              inverted ? 'text-white' : 'text-foreground'
            )}
          >
            Poeage Jewellery
          </div>
          {size !== 'sm' && (
            <div
              className={cn(
                'text-[10px] font-medium tracking-wider uppercase truncate',
                inverted ? 'text-gold-muted' : 'text-muted-foreground'
              )}
            >
              Billing &amp; Stock System
            </div>
          )}
        </div>
      )}
    </div>
  );
};
