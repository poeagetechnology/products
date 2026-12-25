import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';

export function VendorsPage() {
  const vendors = useLiveQuery(() => db.vendors.toArray(), []) ?? [];
  return (
    <div className="space-y-4">
      <PageHeader title="Vendors & Procurement" description="Supplier directory for study material printing, stationery, and learning kits." />
      <div className="grid gap-4 md:grid-cols-3">
        {vendors.map((v) => (
          <div key={v.id} className="card-surface p-4 text-xs">
            <div className="flex items-center justify-between"><span className="font-num font-bold text-[var(--primary)]">{v.code}</span><StatusBadge status={v.status} /></div>
            <h3 className="mt-1.5 text-sm font-bold text-[var(--text-primary)]">{v.companyName}</h3>
            <p className="text-[var(--text-secondary)]">{v.contactPerson} • {v.phone}</p>
            <p className="mt-2 text-[var(--text-secondary)]">Category: {v.category} • Terms: {v.paymentTerms}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
