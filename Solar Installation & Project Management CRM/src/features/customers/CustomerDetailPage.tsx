import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatCapacity, formatDate, formatINR } from '@/utils/format';

const TABS = ['Overview', 'Sites', 'Projects', 'Installed Systems', 'Invoices', 'Service History'] as const;

export function CustomerDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const customer = useLiveQuery(() => (id ? db.customers.get(id) : undefined), [id]);
  const sites = useLiveQuery(() => (id ? db.customerSites.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const projects = useLiveQuery(() => (id ? db.installationProjects.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const systems = useLiveQuery(() => (id ? db.installedSolarSystems.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const invoices = useLiveQuery(() => (id ? db.invoices.where('customerId').equals(id).toArray() : []), [id]) ?? [];
  const services = useLiveQuery(() => (id ? db.serviceRequests.where('customerId').equals(id).toArray() : []), [id]) ?? [];

  if (!customer) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        Customer record not found. <Link to="/customers" className="text-primary underline">Back to Customers</Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title={customer.name}
        description={`${customer.refNumber} • ${customer.category} • ${customer.city}`}
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Customers', to: '/customers' }, { label: customer.refNumber }]}
        badge={<StatusBadge status={customer.status} />}
      />

      <div className="flex gap-1.5 overflow-x-auto border-b pb-2">
        {TABS.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${
              tab === t ? 'bg-primary text-primary-foreground' : 'text-muted-foreground hover:bg-secondary'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Overview' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card>
            <CardHeader><CardTitle>Account Details</CardTitle></CardHeader>
            <CardContent className="text-sm space-y-2">
              <div className="flex justify-between"><span className="text-muted-foreground">Contact Person</span><span>{customer.contactPerson}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Phone</span><span className="font-mono-tech">{customer.phoneMasked}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Email</span><span>{customer.email}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Billing Address</span><span className="text-right">{customer.billingAddress}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Payment Terms</span><span>{customer.paymentTermsDays} days</span></div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Portfolio Summary</CardTitle></CardHeader>
            <CardContent className="grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-xs text-muted-foreground">Sites</div><div className="font-heading text-xl font-semibold tabular-nums">{sites.length}</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-xs text-muted-foreground">Projects</div><div className="font-heading text-xl font-semibold tabular-nums">{projects.length}</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-xs text-muted-foreground">Installed DC</div><div className="font-heading text-xl font-semibold tabular-nums">{formatCapacity(systems.reduce((s, x) => s + x.installedDcKwp, 0), 'kWp', 1)}</div></div>
              <div className="p-3 rounded-md bg-secondary/40"><div className="text-xs text-muted-foreground">Outstanding</div><div className="font-heading text-xl font-semibold tabular-nums">{formatINR(invoices.reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise - i.creditPaise), 0))}</div></div>
            </CardContent>
          </Card>
        </div>
      )}

      {tab === 'Sites' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {sites.map((s) => (
            <Card key={s.id}><CardContent className="p-4 text-sm space-y-1">
              <div className="flex justify-between"><span className="font-semibold">{s.siteName}</span><StatusBadge status={s.status} /></div>
              <div className="text-xs text-muted-foreground">{s.refNumber} • {s.propertyCategory} • {s.roofType}</div>
              <div className="text-xs">Available Area: <span className="font-mono-tech">{s.availableAreaSqFt} sq ft</span></div>
            </CardContent></Card>
          ))}
        </div>
      )}

      {tab === 'Projects' && (
        <div className="space-y-2.5">
          {projects.map((p) => (
            <Card key={p.id}><CardContent className="p-4 flex flex-wrap items-center justify-between gap-2 text-sm">
              <div>
                <Link to={`/projects/${p.id}`} className="font-semibold text-primary hover:underline">{p.name}</Link>
                <div className="text-xs text-muted-foreground">{p.refNumber} • {formatCapacity(p.plannedDcKwp, 'kWp', 1)} • {p.systemCategory}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums font-medium">{formatINR(p.contractValuePaise)}</span>
                <StatusBadge status={p.status} />
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}

      {tab === 'Installed Systems' && (
        <div className="space-y-2.5">
          {systems.length === 0 ? <p className="text-sm text-muted-foreground">No installed systems recorded yet.</p> : systems.map((sys) => (
            <Card key={sys.id}><CardContent className="p-4 flex justify-between items-center text-sm">
              <div>
                <div className="font-mono-tech font-semibold text-primary">{sys.refNumber}</div>
                <div className="text-xs text-muted-foreground">{formatCapacity(sys.installedDcKwp)} DC / {formatCapacity(sys.installedAcKw, 'kW')} AC • Handover {formatDate(sys.handoverDate)}</div>
              </div>
              <StatusBadge status={sys.recordedCondition} />
            </CardContent></Card>
          ))}
        </div>
      )}

      {tab === 'Invoices' && (
        <div className="space-y-2.5">
          {invoices.map((inv) => (
            <Card key={inv.id}><CardContent className="p-4 flex justify-between items-center text-sm">
              <div>
                <div className="font-mono-tech font-semibold">{inv.refNumber}</div>
                <div className="text-xs text-muted-foreground">Issued {formatDate(inv.invoiceDate)} • Due {formatDate(inv.dueDate)}</div>
              </div>
              <div className="flex items-center gap-3">
                <span className="tabular-nums font-medium">{formatINR(inv.totalPaise)}</span>
                <StatusBadge status={inv.status} />
              </div>
            </CardContent></Card>
          ))}
        </div>
      )}

      {tab === 'Service History' && (
        <div className="space-y-2.5">
          {services.length === 0 ? <p className="text-sm text-muted-foreground">No service requests recorded.</p> : services.map((sr) => (
            <Card key={sr.id}><CardContent className="p-4 flex justify-between items-center text-sm">
              <div>
                <div className="font-semibold">{sr.refNumber} — {sr.category}</div>
                <div className="text-xs text-muted-foreground">{sr.reportedIssue}</div>
              </div>
              <StatusBadge status={sr.status} />
            </CardContent></Card>
          ))}
        </div>
      )}
    </div>
  );
}
