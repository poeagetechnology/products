import { useState } from 'react';
import { cn } from '@/utils/cn';

const FALLBACK_URL = '/logo.png';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  inverted?: boolean;
}

export function BrandLogo({
  className,
  size = 'md',
  showText = false,
  subtitle,
  inverted = false,
}: BrandLogoProps) {
  const [src, setSrc] = useState('/logo.png');

  const sizeClass =
    size === 'sm' ? 'h-7 w-auto max-w-[110px]' : size === 'lg' ? 'h-12 w-auto max-w-[180px]' : 'h-8 w-auto max-w-[130px]';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <img
        src={src}
        alt="Poeage official logo"
        onError={() => {
          if (src !== FALLBACK_URL) setSrc(FALLBACK_URL);
        }}
        className={cn(sizeClass, 'object-contain shrink-0')}
        style={{ imageRendering: 'auto' }}
      />
      {showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate',
              size === 'lg' ? 'text-lg' : 'text-sm',
              inverted ? 'text-white' : 'text-foreground'
            )}
          >
            Poeage AutoVault
          </div>
          {subtitle && (
            <div
              className={cn(
                'text-[10px] font-medium truncate',
                inverted ? 'text-sidebar-muted' : 'text-muted-foreground'
              )}
            >
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
