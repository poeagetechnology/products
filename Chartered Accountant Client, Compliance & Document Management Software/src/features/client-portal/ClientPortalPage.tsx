import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Download, Globe } from 'lucide-react';
import { KpiCard } from '@/components/common/KpiCard';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { exportInvoicePdf } from '@/services/export.service';
import { usePreferenceStore } from '@/stores/preference.store';
import { formatDate, formatINR } from '@/utils/format';

export function ClientPortalPage() {
  const { activeClientPortalId, setActiveClientPortalId } = usePreferenceStore();
  const [tab, setTab] = useState<'Overview' | 'Compliance' | 'Documents' | 'Invoices' | 'Payments'>('Overview');

  const clients = useLiveQuery(() => db.clients.filter((c) => !c.isArchived).toArray(), []) ?? [];
  const selectedId = activeClientPortalId || clients[0]?.id || '';

  const portal = useLiveQuery(async () => {
    if (!selectedId) return null;
    const [client, compliances, docReqs, docs, invoices, payments, settings] = await Promise.all([
      db.clients.get(selectedId),
      db.complianceInstances.where('clientId').equals(selectedId).toArray(),
      db.documentRequests.where('clientId').equals(selectedId).toArray(),
      db.documents.where('clientId').equals(selectedId).toArray(),
      db.invoices.where('clientId').equals(selectedId).toArray(),
      db.payments.where('clientId').equals(selectedId).toArray(),
      db.settings.get('default'),
    ]);
    return { client, compliances, docReqs, docs, invoices, payments, settings };
  }, [selectedId]);

  const outstanding = portal?.invoices.reduce((s, i) => s + i.outstandingBalance, 0) ?? 0;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-tealbrand/30 bg-tealbrand/5 px-4 py-2.5 text-xs">
        <div className="flex items-center gap-2 font-semibold text-tealbrand">
          <Globe className="h-4 w-4" />
          <span>Client Portal — Demo Mode (Simulated Client Workspace)</span>
        </div>
        <select
          value={selectedId}
          onChange={(e) => setActiveClientPortalId(e.target.value)}
          aria-label="Select simulated client"
          className="h-8 rounded-md border border-input bg-card px-2 text-xs text-foreground"
        >
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.clientCode} — {c.legalBusinessName}
            </option>
          ))}
        </select>
      </div>

      <PageHeader
        title={portal?.client?.legalBusinessName || 'Client Portal'}
        description="View your active compliance status, pending document requests, invoices, and payment history."
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <KpiCard label="Compliance Items" value={portal?.compliances.length ?? 0} tone="info" />
        <KpiCard label="Pending Doc Requests" value={portal?.docReqs.filter((d) => d.status !== 'Completed').length ?? 0} tone="warning" />
        <KpiCard label="Documents Stored" value={portal?.docs.length ?? 0} />
        <KpiCard label="Outstanding Balance" value={formatINR(outstanding)} tone={outstanding > 0 ? 'danger' : 'success'} />
      </div>

      <div className="flex gap-1 border-b border-border pb-2">
        {(['Overview', 'Compliance', 'Documents', 'Invoices', 'Payments'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === t ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}
          >
            {t}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-4 text-xs shadow-sm">
        {tab === 'Overview' && (
          <div className="space-y-2">
            <h3 className="font-heading text-sm font-bold">Welcome to your Demo Client Workspace</h3>
            <p className="text-muted-foreground">
              This simulated view uses the same centralized IndexedDB store as the CA practice dashboard. It does not provide production authentication or multi-user access control.
            </p>
            <div className="grid grid-cols-1 gap-3 pt-2 sm:grid-cols-2">
              <div className="rounded border border-border p-3"><div className="text-muted-foreground">Entity Type</div><div className="font-semibold mt-0.5">{portal?.client?.entityType}</div></div>
              <div className="rounded border border-border p-3"><div className="text-muted-foreground">Primary Contact</div><div className="font-semibold mt-0.5">{portal?.client?.contactPerson} ({portal?.client?.email})</div></div>
            </div>
          </div>
        )}
        {tab === 'Compliance' && (
          <div className="space-y-2">
            {portal?.compliances.map((c) => (
              <div key={c.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{c.templateName} ({c.filingPeriod})</div><div className="text-muted-foreground">Due: {formatDate(c.revisedDueDate || c.originalDueDate)}</div></div>
                <StatusBadge status={c.status} />
              </div>
            ))}
          </div>
        )}
        {tab === 'Documents' && (
          <div className="space-y-2">
            {portal?.docs.map((d) => (
              <div key={d.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{d.title}</div><div className="text-muted-foreground">{d.category} • {d.fileType}</div></div>
                <StatusBadge status={d.reviewStatus} />
              </div>
            ))}
          </div>
        )}
        {tab === 'Invoices' && (
          <div className="space-y-2">
            {portal?.invoices.map((i) => (
              <div key={i.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{i.invoiceNo}</div><div className="text-muted-foreground">{formatDate(i.date)} • Total {formatINR(i.invoiceTotal)} • Due {formatINR(i.outstandingBalance)}</div></div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={i.status} />
                  <button type="button" onClick={() => exportInvoicePdf(i, portal?.settings)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-1 hover:bg-muted">
                    <Download className="h-3 w-3" /> PDF
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {tab === 'Payments' && (
          <div className="space-y-2">
            {portal?.payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{p.receiptNo}</div><div className="text-muted-foreground">{formatDate(p.date)} • {p.method} • {formatINR(p.amount)}</div></div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
