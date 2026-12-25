import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable, type ColumnDef } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatDate, formatINR } from '@/utils/format';
import type { SoftwareLicenseRecord, SoftwareProduct } from '@/types/models';

export function SoftwarePage() {
  const [tab, setTab] = useState<'inventory' | 'licenses'>('inventory');
  const products = useLiveQuery(() => db.softwareProducts.toArray(), []) ?? [];
  const licenses = useLiveQuery(() => db.softwareLicenses.toArray(), []) ?? [];

  const prodCols: ColumnDef<SoftwareProduct>[] = [
    { key: 'softwareCode', header: 'Code', render: (r) => <span className="font-mono-num text-xs font-semibold">{r.softwareCode}</span> },
    { key: 'name', header: 'Software' },
    { key: 'publisher', header: 'Publisher Ref' },
    { key: 'versionRef', header: 'Version' },
    { key: 'category', header: 'Category' },
    { key: 'licenseModel', header: 'License Model' },
    { key: 'installedCount', header: 'Recorded Installs', render: (r) => <span className="font-mono-num">{r.installedCount} PCs</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const licCols: ColumnDef<SoftwareLicenseRecord>[] = [
    { key: 'softwareName', header: 'Software' },
    { key: 'licenseType', header: 'Type' },
    { key: 'supplier', header: 'Supplier' },
    { key: 'seats', header: 'Allocated / Purchased', render: (r) => <span className={`font-mono-num font-semibold ${r.allocatedSeats > r.purchasedSeats ? 'text-red-600' : ''}`}>{r.allocatedSeats} / {r.purchasedSeats}</span>, sortValue: (r) => r.allocatedSeats },
    { key: 'renewalDate', header: 'Renewal Date', render: (r) => <span className="font-mono-num text-xs">{formatDate(r.renewalDate)}</span> },
    { key: 'costPaise', header: 'Ref Cost', render: (r) => <span className="font-mono-num">{formatINR(r.costPaise)}</span> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Software Inventory & License Records"
        subtitle="No real activation keys are stored. Records represent manually verified demonstration software assets."
      />
      <div className="flex gap-2 border-b">
        <button onClick={() => setTab('inventory')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'inventory' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>
          Software Inventory ({products.length})
        </button>
        <button onClick={() => setTab('licenses')} className={`px-4 py-2 text-xs font-semibold border-b-2 ${tab === 'licenses' ? 'border-blue-700 text-blue-700 dark:border-sky-400 dark:text-sky-300' : 'border-transparent text-[var(--text-secondary)]'}`}>
          License Records ({licenses.length})
        </button>
      </div>
      {tab === 'inventory' ? (
        <DataTable data={products} columns={prodCols} exportFilename="poeage-software-inventory" />
      ) : (
        <DataTable data={licenses} columns={licCols} exportFilename="poeage-software-licenses" />
      )}
    </div>
  );
}
