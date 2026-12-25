import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  collapsed?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  showText?: boolean;
  invertText?: boolean;
}

export function BrandLogo({
  collapsed = false,
  size = 'md',
  className,
  showText = true,
  invertText = false,
}: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocalPath);

  const imgSizes = {
    sm: 'h-7 w-7',
    md: 'h-9 w-9',
    lg: 'h-12 w-12',
  };

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <div className="flex-shrink-0 rounded-lg bg-white/95 p-1 shadow-sm flex items-center justify-center">
        <img
          src={src}
          alt={BRAND.companyName}
          className={cn(imgSizes[size], 'object-contain')}
          onError={() => {
            if (src !== BRAND.logoRemoteUrl) {
              setSrc(BRAND.logoRemoteUrl);
            }
          }}
        />
      </div>
      {!collapsed && showText && (
        <div className="min-w-0 leading-tight">
          <div
            className={cn(
              'font-heading font-bold tracking-tight truncate',
              size === 'lg' ? 'text-xl' : 'text-[15px]',
              invertText ? 'text-white' : 'text-foreground',
            )}
          >
            {BRAND.shortProductName}
          </div>
          <div
            className={cn(
              'text-[11px] truncate',
              invertText ? 'text-white/65' : 'text-muted-foreground',
            )}
          >
            {BRAND.companyName}
          </div>
        </div>
      )}
    </div>
  );
}

export function DeveloperCredit({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <p
      className={cn(
        'text-[11px]',
        inverted ? 'text-white/60' : 'text-muted-foreground',
        className,
      )}
    >
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline',
          inverted ? 'text-white/90 hover:text-white' : 'text-primary',
        )}
      >
        Poeage
      </a>
    </p>
  );
}
