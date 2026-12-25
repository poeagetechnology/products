import React, { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { db } from '@/database/db';
import type { Category } from '@/types';
import { PageHeader, Badge } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';

export const CategoriesPage: React.FC = () => {
  const categories = useLiveQuery(() => db.categories.toArray(), [], []);
  const columns = useMemo<ColumnDef<Category>[]>(
    () => [
      { header: 'Code', accessorKey: 'code', cell: ({ getValue }) => <span className="font-mono font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Category Name', accessorKey: 'name' },
      { header: 'Default Metal', accessorKey: 'defaultMetal' },
      { header: 'Pricing Method', accessorKey: 'defaultPricingMethod', cell: ({ getValue }) => getValue<string>().replace('_', ' ') },
      { header: 'Making Default', accessorKey: 'defaultMakingChargeValue', cell: ({ row }) => row.original.defaultMakingChargeMethod === 'PERCENT_OF_METAL' ? `${(row.original.defaultMakingChargeValue / 100).toFixed(1)}%` : '—' },
      { header: 'Wastage Default', accessorKey: 'defaultWastageValue', cell: ({ row }) => row.original.defaultWastageMethod === 'PERCENT_OF_NET' ? `${(row.original.defaultWastageValue / 100).toFixed(1)}%` : '—' },
      { header: 'Reorder Min', accessorKey: 'reorderThreshold' },
      { header: 'Status', accessorKey: 'active', cell: ({ getValue }) => getValue<boolean>() ? <Badge tone="success">ACTIVE</Badge> : <Badge tone="archived">ARCHIVED</Badge> },
    ],
    []
  );

  return (
    <div className="space-y-5">
      <PageHeader title="Product Categories" subtitle="Hierarchical jewellery categories with default pricing, making-charge, and wastage rules." />
      <DataTable data={categories} columns={columns} searchPlaceholder="Search category…" />
    </div>
  );
};
