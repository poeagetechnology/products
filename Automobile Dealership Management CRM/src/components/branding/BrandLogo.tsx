import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/lib/utils';

interface BrandLogoProps {
  compact?: boolean;
  className?: string;
  imgClassName?: string;
  invertOnDark?: boolean;
}

export function BrandLogo({ compact = false, className, imgClassName }: BrandLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);

  return (
    <div className={cn('flex items-center gap-2.5 min-w-0', className)}>
      <img
        src={src}
        alt="Poeage official logo"
        onError={() => {
          if (src !== BRAND.logoRemote) setSrc(BRAND.logoRemote);
        }}
        className={cn(
          'object-contain shrink-0 rounded-sm bg-white/95 p-0.5',
          compact ? 'h-8 w-8' : 'h-9 w-9',
          imgClassName
        )}
      />
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className="font-display font-semibold text-[15px] tracking-tight truncate">
            Poeage <span className="font-medium opacity-90">AutoDrive</span>
          </div>
          <div className="text-[10.5px] opacity-70 truncate tracking-wide uppercase">
            Dealership CRM
          </div>
        </div>
      )}
    </div>
  );
}

export function DeveloperCredit({ className, light = false }: { className?: string; light?: boolean }) {
  return (
    <p className={cn('text-[11px] leading-snug', light ? 'text-sidebar-muted' : 'text-muted-foreground', className)}>
      Powered by{' '}
      <a
        href={BRAND.developerUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          'font-medium underline-offset-2 hover:underline transition-colors',
          light ? 'text-sidebar-foreground hover:text-white' : 'text-foreground hover:text-primary'
        )}
      >
        {BRAND.developerName}
      </a>
    </p>
  );
}
