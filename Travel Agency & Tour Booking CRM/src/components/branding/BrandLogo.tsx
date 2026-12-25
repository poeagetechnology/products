import React, { useState } from 'react';
import { BRANDING } from '@/config/branding';
import { cn } from '@/utils/cn';
import { Info } from 'lucide-react';

interface BrandLogoProps {
  className?: string;
  imgClassName?: string;
  compact?: boolean;
  onDark?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  imgClassName,
  compact = false,
  onDark = false,
}) => {
  const [src, setSrc] = useState<string>(BRANDING.localLogoPath);

  return (
    <div
      className={cn(
        'inline-flex items-center justify-center rounded-lg px-2 py-1.5',
        onDark ? 'bg-white/95 shadow-sm' : 'bg-white',
        compact ? 'h-9 w-9 p-1' : 'h-10',
        className,
      )}
    >
      <img
        src={src}
        alt="Poeage Logo"
        onError={() => {
          if (src !== BRANDING.officialLogoUrl) {
            setSrc(BRANDING.officialLogoUrl);
          }
        }}
        className={cn(
          'object-contain select-none',
          compact ? 'h-7 w-7' : 'h-7 w-auto max-w-[140px]',
          imgClassName,
        )}
      />
    </div>
  );
};

export const PoweredByPoeage: React.FC<{ className?: string; onDark?: boolean }> = ({
  className,
  onDark = false,
}) => (
  <div
    className={cn(
      'text-[11px] leading-snug',
      onDark ? 'text-slate-300/90' : 'text-muted-foreground',
      className,
    )}
  >
    Powered by{' '}
    <a
      href={BRANDING.officialWebsite}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'font-semibold underline-offset-2 hover:underline',
        onDark ? 'text-sky-300 hover:text-white' : 'text-primary',
      )}
    >
      {BRANDING.developerCompany}
    </a>
  </div>
);

export const DemoEnvironmentNotice: React.FC<{ className?: string }> = ({ className }) => (
  <div
    className={cn(
      'no-print flex items-center gap-2 border-b border-border bg-surface-secondary/80 px-4 py-1.5 text-[11px] font-medium text-secondary dark:text-sky-200',
      className,
    )}
  >
    <Info className="h-3.5 w-3.5 shrink-0 text-primary" />
    <span className="truncate">{BRANDING.demoNotice}</span>
  </div>
);

export const PrintableDemoWatermark: React.FC<{ text?: string }> = ({
  text = BRANDING.voucherNotice,
}) => (
  <div className="mb-3 rounded-md border border-dashed border-danger/50 bg-danger/5 px-3 py-1.5 text-center text-[11px] font-bold tracking-wider text-danger">
    {text}
  </div>
);

export const PrintableDocumentHeader: React.FC<{
  title: string;
  reference?: string;
  dateLabel?: string;
  agencyName?: string;
  agencyAddress?: string;
  agencyContact?: string;
}> = ({
  title,
  reference,
  dateLabel,
  agencyName = 'Poeage Tours & Travels — Demo',
  agencyAddress = '142 Perundurai Road, Erode, Tamil Nadu 638011',
  agencyContact = '+91 424-22XX-XXX | hello@poeagetours.example.com',
}) => (
  <div className="mb-5 border-b border-slate-200 pb-4">
    <PrintableDemoWatermark />
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <BrandLogo className="border border-slate-200" />
        <div>
          <h2 className="font-heading text-lg font-bold text-slate-900">{agencyName}</h2>
          <p className="text-xs text-slate-600">{agencyAddress}</p>
          <p className="text-xs text-slate-500">{agencyContact}</p>
        </div>
      </div>
      <div className="text-right">
        <div className="font-heading text-base font-bold uppercase tracking-wide text-[#185A9D]">
          {title}
        </div>
        {reference && (
          <div className="mt-0.5 text-xs font-semibold text-slate-800 tabular-nums">
            Ref: {reference}
          </div>
        )}
        {dateLabel && <div className="text-xs text-slate-500">{dateLabel}</div>}
      </div>
    </div>
  </div>
);
