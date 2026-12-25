import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Palette } from 'lucide-react';
import { db } from '@/database/db';
import { calculateClientProfitability } from '@/domain/finance';
import { formatDate, formatINRFromPaise } from '@/utils/format';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';

type Tab = 'overview' | 'brand' | 'agreements' | 'campaigns' | 'deliverables' | 'invoices';

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('overview');

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const [client, contacts, brand, agreements, campaigns, deliverables, invoices, payments, timesheets, expenses] =
      await Promise.all([
        db.clients.get(id),
        db.clientContacts.where('clientId').equals(id).toArray(),
        db.brandProfiles.where('clientId').equals(id).first(),
        db.serviceAgreements.where('clientId').equals(id).toArray(),
        db.campaigns.where('clientId').equals(id).toArray(),
        db.creativeDeliverables.where('clientId').equals(id).toArray(),
        db.invoices.where('clientId').equals(id).toArray(),
        db.clientPayments.where('clientId').equals(id).toArray(),
        db.timesheets.where('clientId').equals(id).toArray(),
        db.agencyExpenses.where('clientId').equals(id).toArray(),
      ]);
    return { client, contacts, brand, agreements, campaigns, deliverables, invoices, payments, timesheets, expenses };
  }, [id]);

  if (bundle === undefined) return <div className="h-40 rounded-xl bg-card animate-pulse" />;
  if (!bundle || !bundle.client) {
    return (
      <EmptyState
        title="Client not found"
        description="The requested client record does not exist in local storage."
        action={
          <button type="button" onClick={() => navigate('/clients')} className="h-9 rounded-md bg-primary px-4 text-[13px] font-semibold text-primary-foreground">
            Back to Clients
          </button>
        }
      />
    );
  }

  const { client, contacts, brand, agreements, campaigns, deliverables, invoices, payments, timesheets, expenses } = bundle;
  const prof = calculateClientProfitability(client.id, invoices, payments, timesheets, expenses);

  const tabs: { id: Tab; label: string }[] = [
    { id: 'overview', label: 'Overview' },
    { id: 'brand', label: 'Brand Profile' },
    { id: 'agreements', label: `Agreements (${agreements.length})` },
    { id: 'campaigns', label: `Campaigns (${campaigns.length})` },
    { id: 'deliverables', label: `Creatives (${deliverables.length})` },
    { id: 'invoices', label: `Invoices (${invoices.length})` },
  ];

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => navigate('/clients')}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Clients
      </button>

      <PageHeader
        title={client.businessName}
        description={`${client.ref} • ${client.category} • ${client.city} • ${client.email}`}
        badge={client.status}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-semibold text-muted-foreground">Agency Service Revenue</div>
          <div className="font-metric text-xl font-bold mt-1">{formatINRFromPaise(prof.agencyServiceRevenuePaise)}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-semibold text-muted-foreground">Client Ad Fund Deposits</div>
          <div className="font-metric text-xl font-bold mt-1 text-[#0E998B]">{formatINRFromPaise(prof.clientAdFundDepositsPaise)}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-semibold text-muted-foreground">Outstanding Receivables</div>
          <div className="font-metric text-xl font-bold mt-1 text-rose-600">{formatINRFromPaise(prof.outstandingReceivablesPaise)}</div>
        </div>
        <div className="rounded-xl border border-border bg-card p-3.5">
          <div className="text-[11px] font-semibold text-muted-foreground">Gross Contribution</div>
          <div className="font-metric text-xl font-bold mt-1 text-emerald-600">{formatINRFromPaise(prof.serviceGrossContributionPaise)}</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 overflow-x-auto border-b border-border pb-0">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-2 text-[13px] font-semibold whitespace-nowrap border-b-2 transition-colors ${
              tab === t.id
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5 text-[13px]">
            <h3 className="font-heading font-bold text-base">Account Details</h3>
            <div><span className="text-muted-foreground">Primary Contact:</span> {client.contactPerson}</div>
            <div><span className="text-muted-foreground">Phone:</span> {client.phone}</div>
            <div><span className="text-muted-foreground">Billing Address:</span> {client.billingAddress}</div>
            <div><span className="text-muted-foreground">Tax Reference:</span> <span className="font-mono">{client.taxReference}</span></div>
            <div><span className="text-muted-foreground">Payment Terms:</span> Net {client.paymentTermsDays} days</div>
          </div>
          <div className="rounded-xl border border-border bg-card p-4 space-y-2.5">
            <h3 className="font-heading font-bold text-base">Authorized Contacts</h3>
            {contacts.length === 0 ? (
              <p className="text-[13px] text-muted-foreground">No additional contacts recorded.</p>
            ) : (
              contacts.map((cc) => (
                <div key={cc.id} className="rounded-lg border border-border p-2.5 text-[12.5px]">
                  <div className="font-semibold">{cc.name} — {cc.role}</div>
                  <div className="text-muted-foreground">{cc.designation} • {cc.email}</div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === 'brand' && brand && (
        <div className="rounded-xl border border-border bg-card p-5 space-y-4">
          <div className="flex items-center gap-2">
            <Palette className="h-5 w-5 text-primary" />
            <h3 className="font-heading font-bold text-lg">Brand Kit Preview — {brand.displayName}</h3>
          </div>
          <div className="flex flex-wrap gap-3">
            {[
              { label: 'Primary', hex: brand.primaryColor },
              { label: 'Secondary', hex: brand.secondaryColor },
              { label: 'Accent', hex: brand.accentColor },
            ].map((sw) => (
              <div key={sw.label} className="flex items-center gap-2 rounded-lg border border-border p-2">
                <div className="h-8 w-8 rounded-md border border-black/10" style={{ backgroundColor: sw.hex }} />
                <div>
                  <div className="text-[11px] font-semibold">{sw.label}</div>
                  <div className="font-mono text-[11px] text-muted-foreground">{sw.hex}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[13px]">
            <div><span className="font-semibold">Typography:</span> {brand.typography}</div>
            <div><span className="font-semibold">Brand Tone:</span> {brand.brandTone}</div>
            <div><span className="font-semibold">Preferred Language:</span> {brand.preferredLanguage}</div>
            <div><span className="font-semibold">Approved CTA:</span> {brand.ctaWording}</div>
            <div className="md:col-span-2"><span className="font-semibold">Target Audience:</span> {brand.targetAudience}</div>
            <div className="md:col-span-2"><span className="font-semibold">Restrictions:</span> {brand.restrictions}</div>
          </div>
        </div>
      )}

      {tab === 'agreements' && (
        <div className="space-y-2.5">
          {agreements.map((a) => (
            <div key={a.id} className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[12px] text-primary font-semibold">{a.ref}</div>
                <div className="font-semibold">{a.packageSnapshot.name}</div>
                <div className="text-[12px] text-muted-foreground">
                  {formatDate(a.startDate)} → {formatDate(a.endDate)} • {a.packageSnapshot.monthlyPosterAllowance} posters / {a.packageSnapshot.monthlyReelAllowance} reels
                </div>
              </div>
              <div className="text-right">
                <div className="font-metric font-bold">{formatINRFromPaise(a.agencyFeePaise)}/mo</div>
                <StatusBadge status={a.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'campaigns' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {campaigns.map((cam) => (
            <button
              key={cam.id}
              type="button"
              onClick={() => navigate(`/campaigns/${cam.id}`)}
              className="rounded-xl border border-border bg-card p-4 text-left hover:border-primary/50 transition-colors"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="font-mono text-[11px] text-primary font-semibold">{cam.ref}</span>
                <StatusBadge status={cam.status} />
              </div>
              <div className="font-semibold">{cam.name}</div>
              <div className="text-[12px] text-muted-foreground mt-1">
                {cam.channel} • {cam.objective} • Budget {formatINRFromPaise(cam.approvedBudgetPaise)}
              </div>
            </button>
          ))}
        </div>
      )}

      {tab === 'deliverables' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {deliverables.map((d) => (
            <div key={d.id} className="rounded-xl border border-border bg-card overflow-hidden">
              <div className="h-24 flex items-center justify-center text-white font-heading font-bold text-sm px-3 text-center" style={{ backgroundColor: d.previewColor }}>
                {d.kind} • v{d.currentVersion}
              </div>
              <div className="p-3 space-y-1">
                <div className="text-[13px] font-semibold truncate">{d.title}</div>
                <div className="text-[11px] text-muted-foreground">{d.dimensions} • Due {formatDate(d.dueDate)}</div>
                <StatusBadge status={d.status} />
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === 'invoices' && (
        <div className="space-y-2.5">
          {invoices.map((inv) => (
            <div key={inv.id} className="rounded-xl border border-border bg-card p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-mono text-[12px] font-semibold text-primary">{inv.ref}</div>
                <div className="text-[12px] text-muted-foreground">Period {inv.billingPeriod} • Due {formatDate(inv.dueDate)}</div>
              </div>
              <div className="text-right">
                <div className="font-metric font-bold">{formatINRFromPaise(inv.totalPaise)}</div>
                <StatusBadge status={inv.status} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
