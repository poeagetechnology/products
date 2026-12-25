import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  surface?: 'light' | 'dark' | 'transparent';
}

export function BrandLogo({ className, size = 'md', surface = 'light' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);

  const dims =
    size === 'sm' ? 'h-7 w-auto max-w-[36px]' : size === 'lg' ? 'h-12 w-auto max-w-[140px]' : 'h-8 w-auto max-w-[44px]';

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-md shrink-0',
        surface === 'light' && 'bg-white p-1 shadow-sm',
        surface === 'dark' && 'bg-white/95 p-1 shadow-sm',
        className,
      )}
    >
      <img
        src={src}
        alt={`${BRAND.developer} Official Logo`}
        className={cn('object-contain select-none', dims)}
        onError={() => {
          if (src !== BRAND.logoRemote) setSrc(BRAND.logoRemote);
        }}
      />
    </div>
  );
}

export function PoweredByAttribution({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={cn('text-[11px] leading-tight', light ? 'text-sidebar-muted' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold underline-offset-2 hover:underline',
          light ? 'text-sidebar-active-text hover:text-white' : 'text-primary',
        )}
      >
        {BRAND.developer}
      </a>
    </p>
  );
}
