import React, { useState } from 'react';
import { ShieldAlert } from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { cn } from '@/utils/cn';

export const BrandLogo: React.FC<{
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}> = ({ size = 'md', showText = false, className }) => {
  const [src, setSrc] = useState<string>(BRANDING.localLogoPath);
  const dim =
    size === 'sm' ? 'h-8 w-8' : size === 'md' ? 'h-9 w-9' : size === 'lg' ? 'h-12 w-12' : 'h-16 w-16';

  return (
    <div className={cn('flex items-center gap-2.5 shrink-0', className)}>
      <div className={cn('flex items-center justify-center rounded-lg bg-white p-0.5 ring-1 ring-border/70 shrink-0', dim)}>
        <img
          src={src}
          alt={BRANDING.companyName}
          className="h-full w-full object-contain"
          onError={() => {
            if (src !== BRANDING.officialLogoUrl) {
              setSrc(BRANDING.officialLogoUrl);
            }
          }}
        />
      </div>
      {showText && (
        <div className="min-w-0 leading-tight">
          <div className="font-heading text-sm font-bold tracking-tight text-text-primary truncate">
            {BRANDING.shortName}
          </div>
          <div className="text-[11px] text-text-muted truncate">Practice Management</div>
        </div>
      )}
    </div>
  );
};

export const PoweredByPoeage: React.FC<{ className?: string; compact?: boolean }> = ({
  className,
  compact = false,
}) => (
  <div className={cn('text-[11px] text-text-muted leading-snug', className)}>
    {compact ? 'By ' : 'Powered by '}
    <a
      href={BRANDING.companyWebsite}
      target="_blank"
      rel="noopener noreferrer"
      className="font-semibold text-primary hover:underline"
    >
      {BRANDING.companyName}
    </a>
  </div>
);

export const DemoEnvironmentNotice: React.FC<{ className?: string }> = ({ className }) => (
  <div
    role="status"
    className={cn(
      'no-print flex items-center justify-center gap-2 border-b border-warning/25 bg-warning/10 px-3 py-1.5 text-[11.5px] font-medium text-warning dark:bg-warning/15',
      className
    )}
  >
    <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
    <span className="truncate">{BRANDING.demoNotice}</span>
  </div>
);

export const PrintableDocumentHeader: React.FC<{
  clinicName?: string;
  documentTitle: string;
  referenceNumber?: string;
  dateLabel?: string;
  watermarkText?: string;
}> = ({ clinicName, documentTitle, referenceNumber, dateLabel, watermarkText }) => (
  <div className="mb-5 border-b border-border pb-4">
    <div className="flex items-start justify-between gap-4">
      <div className="flex items-center gap-3">
        <BrandLogo size="lg" />
        <div>
          <div className="font-heading text-lg font-bold text-text-primary">
            {clinicName || 'Poeage Multispeciality Dental Clinic — Demo'}
          </div>
          <div className="text-xs text-text-secondary">
            {BRANDING.productName} • {BRANDING.productTagline}
          </div>
        </div>
      </div>
      <div className="text-right">
        <div className="font-heading text-base font-bold text-primary">{documentTitle}</div>
        {referenceNumber && (
          <div className="text-xs font-medium text-text-secondary tabular-nums">Ref: {referenceNumber}</div>
        )}
        <div className="text-xs text-text-muted tabular-nums">
          {dateLabel || new Date().toLocaleDateString('en-IN')}
        </div>
      </div>
    </div>
    <div className="mt-3 rounded-md border border-danger/30 bg-danger/5 px-3 py-1 text-center text-[11px] font-semibold tracking-wide text-danger">
      {watermarkText || 'DEMONSTRATION RECORD — FICTIONAL DATA ONLY — NOT FOR CLINICAL OR LEGAL USE'}
    </div>
  </div>
);
