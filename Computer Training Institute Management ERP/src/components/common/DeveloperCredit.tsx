import { BRAND } from '@/config/brand';

interface DeveloperCreditProps {
  compact?: boolean;
  className?: string;
  variant?: 'sidebar' | 'inline' | 'footer';
}

export function DeveloperCredit({
  compact = false,
  className = '',
  variant = 'inline',
}: DeveloperCreditProps) {
  const baseText =
    variant === 'sidebar'
      ? 'text-[11px] text-slate-400'
      : 'text-xs text-[var(--text-secondary)]';

  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap font-medium ${baseText} ${className}`}
    >
      {!compact && <span>{BRAND.creditPrefix}</span>}
      <a
        href={BRAND.developerWebsite}
        target="_blank"
        rel="noopener noreferrer"
        className="font-semibold hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-sky-400 rounded-sm"
        style={{
          backgroundImage: BRAND.creditGradient,
          WebkitBackgroundClip: 'text',
          WebkitTextFillColor: 'transparent',
          backgroundClip: 'text',
        }}
        title={`${BRAND.developerName} — ${BRAND.companyTagline}`}
      >
        {BRAND.developerName}
      </a>
    </span>
  );
}
