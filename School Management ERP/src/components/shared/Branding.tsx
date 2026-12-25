import { useState } from 'react';
import { BRAND } from '@/config/brand';
import { cn } from '@/utils/cn';

interface PoeageLogoProps {
  className?: string;
  imgClassName?: string;
  showText?: boolean;
  compact?: boolean;
}

export function PoeageLogo({ className, imgClassName, showText = false, compact = false }: PoeageLogoProps) {
  const [src, setSrc] = useState<string>(BRAND.logoLocal);
  const [failed, setFailed] = useState(false);

  return (
    <div className={cn('flex items-center gap-2.5 shrink-0', className)}>
      {!failed ? (
        <img
          src={src}
          alt={BRAND.companyName}
          className={cn(compact ? 'h-8 w-8' : 'h-9 w-9', 'object-contain rounded-md bg-white/95 p-0.5 shrink-0', imgClassName)}
          onError={() => {
            if (src === BRAND.logoLocal) setSrc(BRAND.logoRemote);
            else setFailed(true);
          }}
        />
      ) : (
        <div
          className={cn(
            compact ? 'h-8 w-8 text-xs' : 'h-9 w-9 text-sm',
            'rounded-md bg-[#4338CA] text-white font-bold flex items-center justify-center shrink-0'
          )}
        >
          LO
        </div>
      )}
      {showText && (
        <div className="min-w-0 leading-tight">
          <div className="font-heading font-bold text-sm truncate text-[#172033] dark:text-[#F1F5F9]">
            {BRAND.shortName}
          </div>
          <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] truncate">
            {BRAND.companyName}
          </div>
        </div>
      )}
    </div>
  );
}

export function DeveloperCredit({ className, prefix = 'Crafted By' }: { className?: string; prefix?: string }) {
  return (
    <span className={cn('text-xs text-[#64748B] dark:text-[#94A3B8] inline-flex items-center gap-1 flex-wrap', className)}>
      <span>{prefix}</span>
      <a
        href={BRAND.website}
        target="_blank"
        rel="noopener noreferrer"
        className="poeage-gradient-text font-semibold hover:opacity-90 transition-opacity"
      >
        {BRAND.companyName}
      </a>
    </span>
  );
}
