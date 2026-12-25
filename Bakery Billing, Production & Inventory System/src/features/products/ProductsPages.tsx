import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import JsBarcode from 'jsbarcode';
import { Archive, Plus, Printer, RotateCcw, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import { DataTable } from '@/components/data-table/DataTable';
import { PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { BrandLogo } from '@/components/branding/BrandLogo';
import type { OfferRule, PriceList, Product, ProductCategory, ProductVariant, UnitCode } from '@/types/models';
import { formatCurrency, formatDate, generateId } from '@/utils/format';

export const ProductCataloguePage: React.FC = () => {
  const activeRole = useAppStore((s) => s.activeRole);
  const roleDef = getRole(activeRole);
  const [showArchived, setShowArchived] = useState(false);
  const [catFilter, setCatFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    categoryId: 'bread',
    unit: 'pcs' as UnitCode,
    sellingPrice: 60,
    wholesalePrice: 48,
    standardCost: 30,
    taxRate: 5,
    reorderLevel: 15,
    shelfLifeDays: 3,
    description: '',
  });

  const categories = useLiveQuery(() => db.categories.toArray(), []) ?? [];
  const allProducts = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const catMap = useMemo(() => new Map(categories.map((c) => [c.id, c.name])), [categories]);

  const rows = useMemo(
    () =>
      allProducts.filter((p) => {
        if (p.archived !== showArchived) return false;
        if (catFilter !== 'all' && p.categoryId !== catFilter) return false;
        return true;
      }),
    [allProducts, showArchived, catFilter]
  );

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Product name is required.');
    const code = await nextRef('PRD', 'PRD', false, 5);
    const now = new Date().toISOString();
    const id = generateId();
    const catName = form.categoryId.slice(0, 3).toUpperCase();
    await db.products.add({
      id,
      code,
      sku: `Poeage-${catName}-${Date.now().toString().slice(-4)}`,
      barcode: `89099${Math.floor(1000000 + Math.random() * 8999999)}`,
      name: form.name.trim(),
      categoryId: form.categoryId,
      description: form.description || 'Added via Product Catalogue',
      imageUrl: allProducts.find((p) => p.categoryId === form.categoryId)?.imageUrl ?? '',
      productType: 'Manufactured Product',
      unit: form.unit,
      sellingPrice: Number(form.sellingPrice),
      wholesalePrice: Number(form.wholesalePrice),
      standardCost: Number(form.standardCost),
      taxRate: Number(form.taxRate),
      reorderLevel: Number(form.reorderLevel),
      shelfLifeDays: Number(form.shelfLifeDays),
      availableBranchIds: branches.map((b) => b.id),
      active: true,
      archived: false,
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      branchId: 'br-erode-ck',
      module: 'Products',
      action: 'Product Created',
      recordRef: code,
      userName: roleDef.defaultUser,
      description: `Added product ${form.name.trim()}.`,
    });
    toast.success(`Created product ${form.name.trim()} (${code}).`);
    setModalOpen(false);
    setForm({ ...form, name: '', description: '' });
  };

  const toggleArchive = async (p: Product) => {
    await db.products.update(p.id, { archived: !p.archived, updatedAt: new Date().toISOString() });
    toast.success(p.archived ? `Restored ${p.name}` : `Archived ${p.name}`);
  };

  const columns = useMemo<ColumnDef<Product, any>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Product',
        cell: ({ row }) => (
          <div className="flex items-center gap-2.5">
            {row.original.imageUrl && (
              <img
                src={row.original.imageUrl}
                alt={row.original.name}
                className="h-9 w-12 rounded-md object-cover border border-app shrink-0"
              />
            )}
            <div>
              <div className="font-semibold text-app">{row.original.name}</div>
              <div className="text-[11px] text-app-muted tabular-nums">
                {row.original.sku} • {row.original.barcode}
              </div>
            </div>
          </div>
        ),
      },
      {
        id: 'category',
        header: 'Category',
        accessorFn: (r) => catMap.get(r.categoryId) ?? r.categoryId,
      },
      {
        accessorKey: 'unit',
        header: 'Unit',
      },
      {
        accessorKey: 'sellingPrice',
        header: 'Retail Price',
        cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span>,
      },
      {
        accessorKey: 'wholesalePrice',
        header: 'Wholesale',
        cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{formatCurrency(getValue())}</span>,
      },
      {
        accessorKey: 'standardCost',
        header: 'Std Cost',
        cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{formatCurrency(getValue())}</span>,
      },
      {
        accessorKey: 'taxRate',
        header: 'Tax %',
        cell: ({ getValue }) => <span className="tabular-nums">{getValue()}%</span>,
      },
      {
        id: 'status',
        header: 'Status',
        cell: ({ row }) => <StatusBadge status={row.original.archived ? 'Closed' : 'Active'} />,
      },
      {
        id: 'actions',
        header: 'Action',
        enableSorting: false,
        cell: ({ row }) => (
          <button
            type="button"
            onClick={() => toggleArchive(row.original)}
            className="inline-flex items-center gap-1 rounded-md border border-app px-2 py-1 text-xs hover:bg-surface-secondary cursor-pointer"
          >
            {row.original.archived ? <RotateCcw className="h-3 w-3" /> : <Archive className="h-3 w-3" />}
            {row.original.archived ? 'Restore' : 'Archive'}
          </button>
        ),
      },
    ],
    [catMap]
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Product Catalogue"
        description="Manage bakery finished products, pricing, tax categories, SKUs, and barcodes."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Product
          </button>
        }
      />

      <DataTable
        data={rows}
        columns={columns}
        searchPlaceholder="Search product name, SKU, or barcode..."
        exportTitle="Product Catalogue"
        exportColumns={[
          { header: 'Code', accessor: (r) => r.code },
          { header: 'SKU', accessor: (r) => r.sku },
          { header: 'Barcode', accessor: (r) => r.barcode },
          { header: 'Name', accessor: (r) => r.name },
          { header: 'Category', accessor: (r) => catMap.get(r.categoryId) ?? '' },
          { header: 'Unit', accessor: (r) => r.unit },
          { header: 'Selling Price', accessor: (r) => r.sellingPrice },
          { header: 'Std Cost', accessor: (r) => r.standardCost },
        ]}
        toolbarExtra={
          <div className="flex items-center gap-2">
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="rounded-lg border border-app bg-app px-2.5 py-1.5 text-xs text-app"
            >
              <option value="all">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setShowArchived(!showArchived)}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer ${
                showArchived
                  ? 'border-[var(--color-primary)] bg-primary-bakery text-white'
                  : 'border-app bg-app text-app'
              }`}
            >
              {showArchived ? 'Viewing Archived' : 'Show Archived'}
            </button>
          </div>
        }
      />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleCreate} className="bakery-card w-full max-w-lg p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-lg font-bold text-app">Add New Product</h2>
              <button type="button" onClick={() => setModalOpen(false)} className="cursor-pointer">
                <X className="h-5 w-5 text-app-muted" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="sm:col-span-2">
                <label className="font-medium text-app-secondary">Product Name *</label>
                <input
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
                  placeholder="e.g., Almond Honey Cake"
                />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Category</label>
                <select
                  value={form.categoryId}
                  onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Unit</label>
                <select
                  value={form.unit}
                  onChange={(e) => setForm({ ...form, unit: e.target.value as UnitCode })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app"
                >
                  {['pcs', 'loaf', 'kg', 'pack', 'box'].map((u) => (
                    <option key={u} value={u}>{u}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Retail Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={form.sellingPrice}
                  onChange={(e) => setForm({ ...form, sellingPrice: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app"
                />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Wholesale Price (₹)</label>
                <input
                  type="number"
                  min={1}
                  value={form.wholesalePrice}
                  onChange={(e) => setForm({ ...form, wholesalePrice: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app"
                />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Standard Cost (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={form.standardCost}
                  onChange={(e) => setForm({ ...form, standardCost: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app"
                />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Tax Rate (%)</label>
                <input
                  type="number"
                  min={0}
                  max={28}
                  value={form.taxRate}
                  onChange={(e) => setForm({ ...form, taxRate: Number(e.target.value) })}
                  className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg border border-app px-4 py-2 text-xs font-medium text-app cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export const CategoriesPage: React.FC = () => {
  const categories = useLiveQuery(() => db.categories.orderBy('sortOrder').toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];

  const columns: ColumnDef<ProductCategory, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    {
      accessorKey: 'name',
      header: 'Category Name',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full" style={{ backgroundColor: row.original.color }} />
          <span className="font-semibold text-app">{row.original.name}</span>
        </div>
      ),
    },
    { accessorKey: 'description', header: 'Description' },
    {
      id: 'products',
      header: 'Products',
      accessorFn: (r) => products.filter((p) => p.categoryId === r.id).length,
      cell: ({ getValue }) => <span className="font-bold tabular-nums">{getValue()}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Closed'} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Product Categories"
        description="Organize breads, cakes, pastries, cookies, buns, puffs, snacks, chocolates, and beverages."
      />
      <DataTable data={categories} columns={columns} exportTitle="Product Categories" />
    </div>
  );
};

export const VariantsPage: React.FC = () => {
  const variants = useLiveQuery(() => db.variants.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];
  const prodMap = useMemo(() => new Map(products.map((p) => [p.id, p.name])), [products]);

  const columns: ColumnDef<ProductVariant, any>[] = [
    { accessorKey: 'sku', header: 'Variant SKU' },
    {
      id: 'product',
      header: 'Parent Product',
      accessorFn: (r) => prodMap.get(r.productId) ?? r.productId,
    },
    { accessorKey: 'name', header: 'Variant' },
    { accessorKey: 'barcode', header: 'Barcode' },
    {
      accessorKey: 'sellingPrice',
      header: 'Selling Price',
      cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: 'standardCost',
      header: 'Std Cost',
      cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{formatCurrency(getValue())}</span>,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Product Variants"
        description="Weight, pack-size, and configuration variants linked to parent bakery items."
      />
      <DataTable data={variants} columns={columns} exportTitle="Product Variants" />
    </div>
  );
};

export const PriceListsPage: React.FC = () => {
  const priceLists = useLiveQuery(() => db.priceLists.toArray(), []) ?? [];
  const columns: ColumnDef<PriceList, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Price List Name' },
    { accessorKey: 'type', header: 'Type' },
    {
      accessorKey: 'discountPercent',
      header: 'Discount Adjustment',
      cell: ({ getValue }) => <span className="tabular-nums font-medium">{getValue()}%</span>,
    },
    { accessorKey: 'priority', header: 'Precedence' },
    {
      accessorKey: 'effectiveFrom',
      header: 'Effective From',
      cell: ({ getValue }) => formatDate(getValue()),
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Closed'} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Price Lists"
        description="Retail, Wholesale, Corporate, and Seasonal pricing tiers with precedence rules."
      />
      <DataTable data={priceLists} columns={columns} exportTitle="Price Lists" />
    </div>
  );
};

export const OffersPage: React.FC = () => {
  const offers = useLiveQuery(() => db.offers.toArray(), []) ?? [];
  const columns: ColumnDef<OfferRule, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Offer Name' },
    { accessorKey: 'offerType', header: 'Type' },
    {
      accessorKey: 'couponCode',
      header: 'Coupon',
      cell: ({ getValue }) => getValue() ? <code className="rounded bg-surface-secondary px-2 py-0.5 text-xs font-semibold">{getValue()}</code> : '—',
    },
    {
      accessorKey: 'minPurchaseValue',
      header: 'Min Bill',
      cell: ({ getValue }) => <span className="tabular-nums">{formatCurrency(getValue())}</span>,
    },
    {
      accessorKey: 'discountValue',
      header: 'Value',
      cell: ({ row }) => (
        <span className="font-semibold tabular-nums">
          {row.original.offerType === 'Percentage' || row.original.couponCode === 'PoeageFRESH10'
            ? `${row.original.discountValue}%`
            : formatCurrency(row.original.discountValue)}
        </span>
      ),
    },
    {
      id: 'usage',
      header: 'Usage',
      cell: ({ row }) => <span className="tabular-nums">{row.original.usedCount} / {row.original.usageLimit}</span>,
    },
    {
      id: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Closed'} />,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Offers & Discounts"
        description="Promotional rules, seasonal discounts, and fictional coupon codes."
      />
      <DataTable data={offers} columns={columns} exportTitle="Offers & Discounts" />
    </div>
  );
};

const BarcodeSvg: React.FC<{ value: string }> = ({ value }) => {
  const ref = useRef<SVGSVGElement>(null);
  useEffect(() => {
    if (ref.current) {
      try {
        JsBarcode(ref.current, value, {
          format: 'CODE128',
          width: 1.5,
          height: 36,
          displayValue: true,
          fontSize: 10,
          margin: 2,
        });
      } catch {
        // ignore invalid barcode render in edge cases
      }
    }
  }, [value]);
  return <svg ref={ref} className="max-w-full" />;
};

export const BarcodesPage: React.FC = () => {
  const products = useLiveQuery(() => db.products.filter((p) => !p.archived).limit(16).toArray(), []) ?? [];
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggle = (id: string) =>
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));

  const displayProducts =
    selectedIds.length > 0 ? products.filter((p) => selectedIds.includes(p.id)) : products.slice(0, 8);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Barcodes & Product Labels"
        description="Locally generated demonstration SKU barcodes and printable bakery shelf/pack labels (not GS1-registered)."
        actions={
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-4 py-2 text-sm font-semibold text-white cursor-pointer no-print"
          >
            <Printer className="h-4 w-4" /> Print Label Sheet
          </button>
        }
      />

      <div className="bakery-card p-4 no-print">
        <div className="text-xs font-semibold text-app-secondary mb-2">
          Select products for label sheet ({selectedIds.length === 0 ? 'showing first 8 by default' : `${selectedIds.length} selected`}):
        </div>
        <div className="flex flex-wrap gap-1.5">
          {products.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => toggle(p.id)}
              className={`rounded-full border px-2.5 py-1 text-xs cursor-pointer ${
                selectedIds.includes(p.id)
                  ? 'border-[var(--color-primary)] bg-primary-bakery text-white'
                  : 'border-app bg-app text-app'
              }`}
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {displayProducts.map((p) => (
          <div
            key={p.id}
            className="rounded-xl border border-dashed border-[#897D71] bg-white p-3.5 text-center text-[#302720] space-y-1.5"
          >
            <div className="flex items-center justify-center gap-1.5">
              <BrandLogo size="xs" withBackdrop={false} />
              <span className="text-[10px] font-bold uppercase tracking-wide text-[#543728]">
                Poeage Artisan Bakers
              </span>
            </div>
            <div className="font-heading text-sm font-bold leading-tight">{p.name}</div>
            <div className="text-[10px] text-[#74675C]">
              SKU: {p.sku} • Unit: {p.unit}
            </div>
            <div className="flex justify-center py-1">
              <BarcodeSvg value={p.barcode} />
            </div>
            <div className="flex items-center justify-between border-t border-[#E7DDD0] pt-1.5 text-xs">
              <span className="text-[10px] text-[#897D71]">Demo Label</span>
              <span className="font-heading font-bold text-[#A64B29] tabular-nums">
                {formatCurrency(p.sellingPrice)}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
