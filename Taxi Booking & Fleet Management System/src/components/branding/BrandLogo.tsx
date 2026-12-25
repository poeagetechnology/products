import { useState } from 'react';
import { BRAND } from '@/config/branding';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
  imgClassName?: string;
  variant?: 'dark' | 'light';
}

export function BrandLogo({ compact = false, className, imgClassName, variant = 'dark' }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.localLogoPath);

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <div
        className={cn(
          'flex items-center justify-center rounded-md bg-white p-1 shrink-0 shadow-sm',
          compact ? 'h-9 w-9' : 'h-9 w-9'
        )}
      >
        <img
          src={src}
          alt={BRAND.companyName}
          onError={() => {
            if (src !== BRAND.remoteLogoUrl) setSrc(BRAND.remoteLogoUrl);
          }}
          className={cn('h-full w-full object-contain', imgClassName)}
        />
      </div>
      {!compact && (
        <div className="flex flex-col min-w-0 leading-tight">
          <span
            className={cn(
              'font-heading font-bold tracking-tight text-[15px] truncate',
              variant === 'dark' ? 'text-white' : 'text-foreground'
            )}
          >
            {BRAND.shortName}
          </span>
          <span
            className={cn(
              'text-[10px] font-medium truncate',
              variant === 'dark' ? 'text-[#A9B7C8]' : 'text-muted-foreground'
            )}
          >
            Taxi &amp; Fleet Command
          </span>
        </div>
      )}
    </div>
  );
}

export function PoweredByPoeage({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={cn('text-[11px]', light ? 'text-[#9BAAB9]' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.companyUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-semibold hover:underline underline-offset-2',
          light ? 'text-[#F4B740]' : 'text-primary'
        )}
      >
        {BRAND.companyName}
      </a>
    </p>
  );
}

export function DemoEnvironmentNotice() {
  return (
    <div className="no-print flex items-center justify-between gap-2 bg-[#FEF3C7] dark:bg-[#2A2210] border-b border-[#F59E0B]/30 px-4 py-1 text-[11px] font-medium text-[#78350F] dark:text-[#F4B740]">
      <span className="truncate">{BRAND.demoNotice}</span>
      <span className="hidden sm:inline shrink-0 opacity-80">{BRAND.productTagline}</span>
    </div>
  );
}
