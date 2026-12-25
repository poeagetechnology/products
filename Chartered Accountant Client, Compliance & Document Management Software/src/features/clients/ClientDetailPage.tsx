import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Download } from 'lucide-react';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { exportTableToPdf } from '@/services/export.service';
import { formatDate, formatINR, maskPAN } from '@/utils/format';

const TABS = [
  'Overview',
  'Tax Registrations',
  'KYC',
  'Engagements',
  'GST',
  'Income Tax',
  'TDS',
  'Audits',
  'ROC',
  'Tasks',
  'Documents',
  'Invoices',
  'Payments',
  'Communication',
] as const;

export function ClientDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<(typeof TABS)[number]>('Overview');

  const bundle = useLiveQuery(async () => {
    if (!id) return null;
    const client = await db.clients.get(id);
    if (!client) return null;
    const [kyc, engagements, gst, itr, tds, audits, roc, tasks, docs, invoices, payments, comms] = await Promise.all([
      db.kycRecords.where('clientId').equals(id).toArray(),
      db.engagements.where('clientId').equals(id).toArray(),
      db.gstReturns.where('clientId').equals(id).toArray(),
      db.incomeTaxReturns.where('clientId').equals(id).toArray(),
      db.tdsReturns.where('clientId').equals(id).toArray(),
      db.auditEngagements.where('clientId').equals(id).toArray(),
      db.rocCompliances.where('clientId').equals(id).toArray(),
      db.tasks.where('clientId').equals(id).toArray(),
      db.documents.where('clientId').equals(id).toArray(),
      db.invoices.where('clientId').equals(id).toArray(),
      db.payments.where('clientId').equals(id).toArray(),
      db.communications.where('clientId').equals(id).toArray(),
    ]);
    return { client, kyc, engagements, gst, itr, tds, audits, roc, tasks, docs, invoices, payments, comms };
  }, [id]);

  if (!bundle) {
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => navigate('/clients')} className="inline-flex items-center gap-1 text-xs text-tealbrand hover:underline">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Clients
        </button>
        <div className="rounded-lg border border-border bg-card p-8 text-center text-sm text-muted-foreground">
          Client record not found.
        </div>
      </div>
    );
  }

  const { client, kyc, engagements, gst, itr, tds, audits, roc, tasks, docs, invoices, payments, comms } = bundle;
  const totalBilled = invoices.reduce((s, i) => s + i.invoiceTotal, 0);
  const totalOutstanding = invoices.reduce((s, i) => s + i.outstandingBalance, 0);

  return (
    <div className="space-y-4">
      <button type="button" onClick={() => navigate('/clients')} className="inline-flex items-center gap-1 text-xs font-medium text-tealbrand hover:underline">
        <ArrowLeft className="h-3.5 w-3.5" /> Back to All Clients
      </button>

      <PageHeader
        title={client.legalBusinessName}
        description={`${client.clientCode} • ${client.entityType} • ${client.city}, ${client.state}`}
        badge={client.status}
        actions={
          <button
            type="button"
            onClick={() =>
              exportTableToPdf(
                `Client Summary — ${client.legalBusinessName}`,
                `Code: ${client.clientCode} | Entity: ${client.entityType} | PAN: ${maskPAN(client.pan)}`,
                ['Metric', 'Value'],
                [
                  ['Active Engagements', engagements.length],
                  ['GST Returns', gst.length],
                  ['ITR Returns', itr.length],
                  ['TDS Returns', tds.length],
                  ['Audits', audits.length],
                  ['Documents', docs.length],
                  ['Total Billed', formatINR(totalBilled)],
                  ['Outstanding Balance', formatINR(totalOutstanding)],
                ],
                `${client.clientCode}-summary.pdf`,
              )
            }
            className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand"
          >
            <Download className="h-3.5 w-3.5" /> Client Summary PDF
          </button>
        }
      />

      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {TABS.map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setActiveTab(tab)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${activeTab === tab ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted hover:text-foreground'}`}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="rounded-lg border border-border bg-card p-4 shadow-sm text-xs">
        {activeTab === 'Overview' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <h3 className="font-heading text-sm font-bold mb-2">Profile</h3>
              <div><span className="text-muted-foreground">Trade Name:</span> {client.tradeName}</div>
              <div><span className="text-muted-foreground">Industry:</span> {client.industry}</div>
              <div><span className="text-muted-foreground">Category:</span> {client.category}</div>
              <div><span className="text-muted-foreground">Contact:</span> {client.contactPerson}</div>
              <div><span className="text-muted-foreground">Mobile:</span> {client.mobile}</div>
              <div><span className="text-muted-foreground">Email:</span> {client.email}</div>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-heading text-sm font-bold mb-2">Address & Onboarding</h3>
              <div>{client.addressLine1}</div>
              <div>{client.city}, {client.state} - {client.pincode}</div>
              <div><span className="text-muted-foreground">Onboarding Date:</span> {formatDate(client.onboardingDate)}</div>
              <div><span className="text-muted-foreground">Billing Frequency:</span> {client.billingFrequency}</div>
              <div><span className="text-muted-foreground">Agreed Fee:</span> {formatINR(client.agreedAnnualFee)}/yr</div>
            </div>
            <div className="space-y-1.5">
              <h3 className="font-heading text-sm font-bold mb-2">Live Summary</h3>
              <div><span className="text-muted-foreground">Engagements:</span> {engagements.length}</div>
              <div><span className="text-muted-foreground">Open Tasks:</span> {tasks.filter((t) => t.status !== 'Completed').length}</div>
              <div><span className="text-muted-foreground">Documents:</span> {docs.length}</div>
              <div><span className="text-muted-foreground">Total Billed:</span> {formatINR(totalBilled)}</div>
              <div><span className="text-muted-foreground">Outstanding:</span> <span className="font-bold text-red-600">{formatINR(totalOutstanding)}</span></div>
            </div>
          </div>
        )}

        {activeTab === 'Tax Registrations' && (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              ['PAN (Masked)', maskPAN(client.pan)],
              ['GSTIN', client.gstin || 'Not Recorded'],
              ['TAN', client.tan || 'Not Recorded'],
              ['CIN', client.cin || 'Not Applicable'],
              ['LLPIN', client.llpin || 'Not Applicable'],
              ['Udyam No.', client.udyamNo || 'Not Recorded'],
            ].map(([k, v]) => (
              <div key={k} className="rounded-md border border-border p-3">
                <div className="text-[11px] text-muted-foreground">{k}</div>
                <div className="mt-1 font-mono text-sm font-semibold">{v}</div>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'KYC' && (
          <div className="space-y-2">
            {kyc.length === 0 ? <p className="text-muted-foreground">No KYC records yet.</p> : kyc.map((k) => (
              <div key={k.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{k.documentType}</div><div className="text-muted-foreground">{k.referenceLabel}</div></div>
                <StatusBadge status={k.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Engagements' && (
          <div className="space-y-2">
            {engagements.map((e) => (
              <div key={e.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{e.serviceName}</div><div className="text-muted-foreground">{e.engagementCode} • FY {e.financialYear} • {formatINR(e.agreedFee)}</div></div>
                <StatusBadge status={e.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'GST' && (
          <div className="space-y-2">
            {gst.length === 0 ? <p className="text-muted-foreground">No GST returns linked.</p> : gst.map((g) => (
              <div key={g.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{g.returnType} — {g.taxPeriod}</div><div className="text-muted-foreground">{g.referenceNo} • Due {formatDate(g.dueDate)} • Est. Payable {formatINR(g.estimatedPayable)}</div></div>
                <StatusBadge status={g.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Income Tax' && (
          <div className="space-y-2">
            {itr.length === 0 ? <p className="text-muted-foreground">No ITR returns linked.</p> : itr.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{r.returnCategory} — AY {r.assessmentYear}</div><div className="text-muted-foreground">{r.referenceNo} • GTI {formatINR(r.grossTotalIncome)} • Regime: {r.taxRegime}</div></div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'TDS' && (
          <div className="space-y-2">
            {tds.length === 0 ? <p className="text-muted-foreground">No TDS returns linked.</p> : tds.map((t) => (
              <div key={t.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">Form {t.returnCategory} — {t.quarter}</div><div className="text-muted-foreground">Deducted {formatINR(t.deductionAmount)} • Deposited {formatINR(t.depositAmount)}</div></div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Audits' && (
          <div className="space-y-2">
            {audits.length === 0 ? <p className="text-muted-foreground">No audit engagements linked.</p> : audits.map((a) => (
              <div key={a.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{a.auditType} ({a.auditCode})</div><div className="text-muted-foreground">FY {a.financialYear} • {a.completionPercent}% complete</div></div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'ROC' && (
          <div className="space-y-2">
            {roc.length === 0 ? <p className="text-muted-foreground">No ROC compliances linked.</p> : roc.map((r) => (
              <div key={r.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{r.complianceType}</div><div className="text-muted-foreground">Due {formatDate(r.dueDate)}</div></div>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Tasks' && (
          <div className="space-y-2">
            {tasks.length === 0 ? <p className="text-muted-foreground">No tasks linked.</p> : tasks.map((t) => (
              <div key={t.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{t.title}</div><div className="text-muted-foreground">{t.taskCode} • Due {formatDate(t.dueDate)}</div></div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Documents' && (
          <div className="space-y-2">
            {docs.length === 0 ? <p className="text-muted-foreground">No documents linked.</p> : docs.map((d) => (
              <div key={d.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{d.title}</div><div className="text-muted-foreground">{d.documentCode} • {d.category} • {d.fileType}</div></div>
                <StatusBadge status={d.reviewStatus} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Invoices' && (
          <div className="space-y-2">
            {invoices.length === 0 ? <p className="text-muted-foreground">No invoices found.</p> : invoices.map((i) => (
              <div key={i.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{i.invoiceNo}</div><div className="text-muted-foreground">{formatDate(i.date)} • Total {formatINR(i.invoiceTotal)} • Balance {formatINR(i.outstandingBalance)}</div></div>
                <StatusBadge status={i.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Payments' && (
          <div className="space-y-2">
            {payments.length === 0 ? <p className="text-muted-foreground">No payments recorded.</p> : payments.map((p) => (
              <div key={p.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{p.receiptNo}</div><div className="text-muted-foreground">{formatDate(p.date)} • {p.method} • {formatINR(p.amount)}</div></div>
                <StatusBadge status={p.status} />
              </div>
            ))}
          </div>
        )}

        {activeTab === 'Communication' && (
          <div className="space-y-2">
            {comms.length === 0 ? <p className="text-muted-foreground">No communication records.</p> : comms.map((cm) => (
              <div key={cm.id} className="flex items-center justify-between border-b border-border py-2">
                <div><div className="font-medium">{cm.subject}</div><div className="text-muted-foreground">{formatDate(cm.date)} • {cm.outcome}</div></div>
                <StatusBadge status={cm.status} />
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
