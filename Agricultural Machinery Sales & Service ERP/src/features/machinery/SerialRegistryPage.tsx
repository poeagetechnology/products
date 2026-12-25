import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { BarcodeLabel } from '@/components/documents/BarcodeLabel';
import { formatDate } from '@/utils/dates';
import type { MachineryStockUnit } from '@/types/erp';

export function SerialRegistryPage() {
  const data = useLiveQuery(async () => {
    const [units, products, customers] = await Promise.all([
      db.machineryStockUnits.toArray(),
      db.products.toArray(),
      db.customers.toArray(),
    ]);
    return { units, products, customers };
  }, [], { units: [], products: [], customers: [] });

  const prodMap = useMemo(() => new Map(data.products.map((p) => [p.id, p])), [data.products]);
  const custMap = useMemo(() => new Map(data.customers.map((c) => [c.id, c.name])), [data.customers]);

  const columns: ColumnDef<MachineryStockUnit, any>[] = [
    { accessorKey: 'unitCode', header: 'Unit Ref', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { id: 'model', header: 'Model', accessorFn: (r) => prodMap.get(r.productId)?.name ?? '—' },
    { accessorKey: 'serialNumber', header: 'Equipment Serial', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold">{String(getValue())}</span> },
    { accessorKey: 'engineNumber', header: 'Engine Number', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue() ?? 'N/A')}</span> },
    { accessorKey: 'chassisNumber', header: 'Chassis Number', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue() ?? 'N/A')}</span> },
    { accessorKey: 'customerId', header: 'Customer', cell: ({ getValue }) => (getValue() ? custMap.get(String(getValue())) ?? '—' : 'Dealership Stock') },
    { accessorKey: 'purchaseDate', header: 'Purchased', cell: ({ getValue }) => <span className="tabular-nums">{formatDate(String(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Engine & Chassis Registry"
        subtitle="Unique serialized traceability linking purchase, warehouse, sales order, delivery, warranty, and barcode labels."
      />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {data.units.slice(0, 3).map((u) => (
          <div key={u.id} className="rounded-[8px] border border-border bg-surface p-3 shadow-subtle">
            <div className="flex items-center justify-between mb-1.5">
              <span className="font-mono text-[12px] font-bold text-primary">{u.unitCode}</span>
              <StatusBadge status={u.status} />
            </div>
            <div className="text-[12px] text-text-secondary truncate mb-2">{prodMap.get(u.productId)?.name}</div>
            <BarcodeLabel value={u.serialNumber} height={30} />
          </div>
        ))}
      </div>
      <DataTable data={data.units} columns={columns} searchPlaceholder="Search serial, engine, chassis number…" exportFilename="poeage-agromach-serial-registry" exportTitle="Engine & Chassis Registry" />
    </div>
  );
}
