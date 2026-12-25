import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { Check, Trash2, ExternalLink } from 'lucide-react';
import { db } from '@/database/db';
import { BRAND } from '@/config/brand';
import { formatDate } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';

export function NotificationsPage() {
  const navigate = useNavigate();
  const items = useLiveQuery(() => db.notifications.filter((n) => !n.dismissed).toArray(), []) ?? [];

  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="Notifications"
        description="Local workflow alerts generated from stored records. No external messages or emails are sent."
        badge={`${items.filter((i) => !i.read).length} Unread`}
      />
      <div className="space-y-2.5">
        {items.map((n) => (
          <div
            key={n.id}
            className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              n.read ? 'border-border bg-card/70' : 'border-primary/40 bg-card shadow-sm'
            }`}
          >
            <div className="min-w-0 cursor-pointer" onClick={() => navigate(n.linkPath)}>
              <div className="text-[11px] font-semibold uppercase tracking-wide text-primary">{n.category}</div>
              <div className="font-semibold text-[14px]">{n.title}</div>
              <div className="text-[12.5px] text-muted-foreground">{n.message}</div>
            </div>
            <div className="flex items-center gap-1.5 flex-shrink-0">
              {!n.read && (
                <button
                  type="button"
                  onClick={() => void db.notifications.update(n.id, { read: true })}
                  className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] hover:bg-secondary"
                >
                  <Check className="h-3.5 w-3.5" /> Read
                </button>
              )}
              <button
                type="button"
                onClick={() => void db.notifications.update(n.id, { dismissed: true })}
                className="inline-flex h-8 items-center gap-1 rounded-md border border-border px-2.5 text-[12px] text-rose-600 hover:bg-secondary"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ActivityHistoryPage() {
  const logs = useLiveQuery(() => db.activityLogs.orderBy('timestamp').reverse().limit(100).toArray(), []) ?? [];
  return (
    <div className="space-y-4 max-w-4xl">
      <PageHeader
        title="Activity History"
        description="Local workspace history of actions recorded in this browser session (demonstration log, not tamper-proof auditing)."
      />
      <div className="rounded-xl border border-border bg-card divide-y divide-border">
        {logs.map((l) => (
          <div key={l.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[13px]">
            <div>
              <span className="font-mono text-[11px] font-semibold text-primary mr-2">{l.recordRef}</span>
              <span className="font-semibold">{l.action}:</span> {l.description}
              <div className="text-[11px] text-muted-foreground mt-0.5">
                {l.module} • {l.actorName} ({l.actorRole})
              </div>
            </div>
            <span className="text-[11px] text-muted-foreground whitespace-nowrap">{formatDate(l.timestamp)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader title="About Poeage GrowthDesk" description={BRAND.fullProductName} />
      <div className="rounded-xl border border-border bg-card p-6 space-y-5 shadow-sm">
        <BrandLogo size="lg" />
        <div className="space-y-1">
          <p className="font-heading text-lg font-bold text-primary">{BRAND.productTagline}</p>
          <p className="text-[13px] text-muted-foreground">
            Version {BRAND.version} • {BRAND.companyName} — {BRAND.companyTagline}
          </p>
        </div>
        <div className="rounded-lg border border-border bg-[#FFF0EC] dark:bg-[#2F2127] p-4 text-[12.5px] space-y-1.5 text-[#7C2D12] dark:text-[#FFCDD2]">
          <div className="font-bold">{BRAND.demoNotice}</div>
          <ul className="list-disc pl-5 space-y-1">
            <li>No external advertising accounts (Meta, Google, YouTube, LinkedIn) are connected.</li>
            <li>No actual advertisements are launched and no real ad budget is spent.</li>
            <li>Publishing calendars are local plans only.</li>
            <li>All campaign performance, leads, conversions and SEO rankings are fictional demonstration records.</li>
            <li>Client service revenue and client-funded advertising spend are strictly separated.</li>
          </ul>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <a
            href={BRAND.websiteUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:underline"
          >
            Official Website <ExternalLink className="h-3.5 w-3.5" />
          </a>
          <DeveloperCredit />
        </div>
      </div>
    </div>
  );
}
