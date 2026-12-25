import React from 'react';
import { Info } from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { BrandLogo } from './BrandLogo';
import { cn } from '@/utils/cn';

export const DemoEnvironmentNotice: React.FC<{ className?: string; compact?: boolean }> = ({
  className,
  compact = false,
}) => (
  <div
    role="status"
    className={cn(
      'flex items-center gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-surface-secondary)] px-3 py-1.5 text-xs text-[var(--color-text-secondary)]',
      compact && 'py-1 px-2.5 text-[11px]',
      className
    )}
  >
    <Info className="h-3.5 w-3.5 shrink-0 text-[var(--color-warning)]" />
    <span>{BRANDING.demoNotice}</span>
  </div>
);

export const PoweredByPoeage: React.FC<{
  className?: string;
  invert?: boolean;
}> = ({ className, invert = false }) => (
  <div
    className={cn(
      'text-[11px] leading-tight',
      invert ? 'text-[var(--color-sidebar-muted)]' : 'text-[var(--color-text-muted)]',
      className
    )}
  >
    Powered by{' '}
    <a
      href={BRANDING.companyWebsite}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        'font-semibold underline-offset-2 hover:underline',
        invert ? 'text-[#EBC184]' : 'text-[var(--color-primary)]'
      )}
    >
      {BRANDING.companyName}
    </a>
  </div>
);

export const PrintableDocumentHeader: React.FC<{
  title: string;
  reference: string;
  date: string;
  bakeryName?: string;
  branchName?: string;
}> = ({
  title,
  reference,
  date,
  bakeryName = BRANDING.defaultBakeryName,
  branchName = 'Erode Central Kitchen',
}) => (
  <div className="border-b-2 border-[#35271F] pb-4 mb-4 flex items-start justify-between gap-4">
    <div className="flex items-center gap-3">
      <BrandLogo size="lg" />
      <div>
        <div className="font-heading text-lg font-bold text-[#302720]">{bakeryName}</div>
        <div className="text-xs text-[#74675C]">{branchName} • {BRANDING.shortName}</div>
        <div className="text-[10px] text-[#897D71] mt-0.5">
          {BRANDING.demoNotice}
        </div>
      </div>
    </div>
    <div className="text-right">
      <div className="font-heading text-base font-bold uppercase tracking-wide text-[#A64B29]">
        {title}
      </div>
      <div className="text-xs font-semibold tabular-nums text-[#302720] mt-1">{reference}</div>
      <div className="text-xs text-[#74675C]">{date}</div>
    </div>
  </div>
);
