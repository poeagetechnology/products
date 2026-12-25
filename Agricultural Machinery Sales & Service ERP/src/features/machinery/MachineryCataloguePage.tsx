import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import { LayoutGrid, List, Tractor, Wrench } from 'lucide-react';
import { db } from '@/database/db';
import { PageHeader } from '@/components/common/PageHeader';
import { DataTable } from '@/components/tables/DataTable';
import { StatusBadge } from '@/components/common/StatusBadge';
import { formatINR } from '@/utils/currency';
import type { Product } from '@/types/erp';

export function MachineryCataloguePage({ mode = 'machinery' }: { mode?: 'machinery' | 'implement' }) {
  const [view, setView] = useState<'gallery' | 'list'>('gallery');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const products = useLiveQuery(
    () => db.products.where('type').equals(mode).toArray(),
    [mode],
    [],
  );

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.category))).sort(),
    [products],
  );

  const filtered = useMemo(
    () => products.filter((p) => categoryFilter === 'all' || p.category === categoryFilter),
    [products, categoryFilter],
  );

  const columns: ColumnDef<Product, any>[] = [
    { accessorKey: 'sku', header: 'SKU', cell: ({ getValue }) => <span className="font-mono text-[12px] font-semibold text-primary">{String(getValue())}</span> },
    { accessorKey: 'name', header: 'Product Name' },
    { accessorKey: 'brand', header: 'Brand (Demo)' },
    { accessorKey: 'model', header: 'Model', cell: ({ getValue }) => <span className="font-mono text-[12px]">{String(getValue())}</span> },
    { accessorKey: 'category', header: 'Category' },
    {
      id: 'spec',
      header: mode === 'machinery' ? 'Power / Drive' : 'Dimensions',
      accessorFn: (r) => (mode === 'machinery' ? (r.horsepower ? `${r.horsepower} HP · ${r.driveType ?? r.powerType ?? ''}` : r.powerType ?? '—') : r.dimensions ?? '—'),
    },
    { accessorKey: 'sellingPricePaise', header: 'Illustrative Price', cell: ({ getValue }) => <span className="tabular-nums font-semibold">{formatINR(Number(getValue()))}</span> },
    { accessorKey: 'warrantyMonths', header: 'Warranty', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())} mo</span> },
    { accessorKey: 'active', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue() ? 'Active' : 'Inactive'} /> },
  ];

  const Icon = mode === 'machinery' ? Tractor : Wrench;

  return (
    <div className="space-y-4">
      <PageHeader
        title={mode === 'machinery' ? 'Machinery Catalogue' : 'Agricultural Implements'}
        subtitle={
          mode === 'machinery'
            ? 'Fictional machinery models with illustrative demonstration prices and category-specific attributes.'
            : 'Explicitly maintained implement catalogue. Compatibility requires verified catalogue reference.'
        }
        badge="Illustrative Demo Prices"
        actions={
          <div className="flex items-center gap-2">
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-[6px] border border-border bg-surface px-2.5 py-1.5 text-[12px]">
              <option value="all">All Categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <div className="inline-flex rounded-[6px] border border-border bg-surface p-0.5">
              <button
                type="button"
                onClick={() => setView('gallery')}
                className={`rounded-[4px] p-1.5 ${view === 'gallery' ? 'bg-primary text-primary-foreground' : 'text-text-secondary'}`}
                title="Gallery view"
              >
                <LayoutGrid className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                className={`rounded-[4px] p-1.5 ${view === 'list' ? 'bg-primary text-primary-foreground' : 'text-text-secondary'}`}
                title="List view"
              >
                <List className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        }
      />

      {view === 'list' ? (
        <DataTable data={filtered} columns={columns} searchPlaceholder="Search SKU, model, brand…" exportFilename={`poeage-agromach-${mode}`} exportTitle={mode === 'machinery' ? 'Machinery Catalogue' : 'Agricultural Implements'} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filtered.map((p) => (
            <div key={p.id} className="rounded-[8px] border border-border bg-surface overflow-hidden shadow-subtle hover:border-primary/50 hover:shadow-card transition-all flex flex-col">
              <div className="h-28 bg-gradient-to-br from-[#243522] to-[#49652C] flex items-center justify-between px-4 text-white relative">
                <Icon className="h-12 w-12 text-[#F4BE4F]/90" />
                <div className="text-right">
                  <div className="font-mono text-[11px] text-[#B6C5AC]">{p.sku}</div>
                  <div className="text-[11px] font-semibold text-white/90 mt-0.5">{p.category}</div>
                </div>
              </div>
              <div className="p-3.5 flex-1 flex flex-col">
                <div className="text-[11px] font-medium text-text-muted">{p.brand} · <span className="font-mono">{p.model}</span></div>
                <h3 className="font-heading text-[16px] font-bold text-foreground mt-0.5 leading-snug">{p.name}</h3>
                <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
                  {p.horsepower && (
                    <span className="rounded bg-surface-secondary px-1.5 py-0.5 font-medium tabular-nums">{p.horsepower} HP</span>
                  )}
                  {p.powerType && (
                    <span className="rounded bg-surface-secondary px-1.5 py-0.5 font-medium">{p.powerType}</span>
                  )}
                  {p.driveType && (
                    <span className="rounded bg-surface-secondary px-1.5 py-0.5 font-medium">{p.driveType}</span>
                  )}
                  {mode === 'implement' && (
                    <span className="rounded bg-warm px-1.5 py-0.5 font-medium text-[#704A00] dark:text-[#F4BE4F]">
                      {p.compatibleProductIds?.length ? `${p.compatibleProductIds.length} Ref. Links` : 'Professional Review Required'}
                    </span>
                  )}
                </div>
                <div className="mt-auto pt-3 flex items-end justify-between border-t border-border/70">
                  <div>
                    <div className="text-[10px] uppercase text-text-muted">Illustrative Price</div>
                    <div className="font-heading text-[18px] font-bold tabular-nums text-primary dark:text-[#A7CD72]">
                      {formatINR(p.sellingPricePaise)}
                    </div>
                  </div>
                  <span className="text-[11px] text-text-muted tabular-nums">{p.warrantyMonths} mo wty</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
