import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Minus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Button } from '@/components/common/Button';
import { formatINR } from '@/utils/format';
import type { InventoryItem } from '@/types/entities';

export function InventoryPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const items = useLiveQuery(() => db.inventoryItems.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];
  const filtered = useMemo(() => items.filter((i) => branchId === 'all' || i.branchId === branchId), [items, branchId]);

  const columns = useMemo<ColumnDef<InventoryItem, any>[]>(
    () => [
      { accessorKey: 'code', header: 'Code', cell: ({ getValue }) => <span className="font-num font-semibold text-[var(--primary)]">{getValue()}</span> },
      { accessorKey: 'name', header: 'Item Name' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'branchId', header: 'Branch', cell: ({ getValue }) => branches.find((b) => b.id === getValue())?.city ?? '—' },
      { accessorKey: 'stockQty', header: 'Stock', cell: ({ row }) => <span className={`font-num font-bold ${row.original.stockQty <= row.original.minStockQty ? 'text-[#DC2626]' : ''}`}>{row.original.stockQty}</span> },
      { accessorKey: 'minStockQty', header: 'Min Alert' },
      { accessorKey: 'sellingPricePaise', header: 'Unit Price', cell: ({ getValue }) => <span className="font-num">{formatINR(getValue())}</span> },
      { id: 'alert', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.stockQty <= row.original.minStockQty ? 'Overdue' : 'Active'} /> },
      {
        id: 'actions',
        header: 'Distribute',
        cell: ({ row }) => (
          <Button
            variant="outline"
            size="sm"
            disabled={row.original.stockQty <= 0}
            onClick={async () => {
              await db.inventoryItems.update(row.original.id, { stockQty: Math.max(0, row.original.stockQty - 1) });
              toast.success(`Issued 1 unit of ${row.original.name}.`);
            }}
          >
            <Minus className="h-3.5 w-3.5" /> Issue 1
          </Button>
        ),
      },
    ],
    [branches]
  );

  return (
    <div className="space-y-4">
      <PageHeader title="Study Material Inventory" description="Track printed books, modules, learning kits, and low-stock alerts." />
      <DataTable data={filtered} columns={columns} exportTitle="Inventory Stock" exportFilename="poeage-inventory" />
    </div>
  );
}
