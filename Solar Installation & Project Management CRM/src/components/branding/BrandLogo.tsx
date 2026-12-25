import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  lightText?: boolean;
}

const SIZE_MAP = {
  sm: 'h-7 w-7',
  md: 'h-9 w-9',
  lg: 'h-12 w-12',
};

/**
 * Reusable official Poeage logo component.
 * Preserves original aspect ratio, colors, and design with local asset + official URL fallback.
 */
export function BrandLogo({
  className,
  size = 'md',
  showText = false,
  subtitle,
  lightText = false,
}: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocalPath);

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        alt={`${BRAND.companyName} official logo`}
        onError={() => {
          if (src !== BRAND.logoFallbackUrl) {
            setSrc(BRAND.logoFallbackUrl);
          }
        }}
        className={cn(
          'object-contain shrink-0 rounded bg-white/95 p-0.5',
          SIZE_MAP[size]
        )}
      />
      {showText && (
        <div className="min-w-0 flex flex-col">
          <span
            className={cn(
              'font-heading font-semibold tracking-tight truncate leading-tight',
              size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]',
              lightText ? 'text-white' : 'text-foreground'
            )}
          >
            {BRAND.shortName}
          </span>
          {subtitle && (
            <span
              className={cn(
                'text-[11px] truncate leading-tight',
                lightText ? 'text-[#8FA99A]' : 'text-muted-foreground'
              )}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

interface DeveloperCreditProps {
  className?: string;
  light?: boolean;
}

/**
 * Mandatory attribution: "Powered by Poeage" where ONLY "Poeage" is clickable.
 */
export function DeveloperCredit({ className, light = false }: DeveloperCreditProps) {
  return (
    <span className={cn('text-xs', light ? 'text-[#8FA99A]' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.websiteUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-medium underline-offset-2 hover:underline transition-colors',
          light ? 'text-[#E9A82D] hover:text-[#F7C65C]' : 'text-primary hover:text-primary/80'
        )}
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
