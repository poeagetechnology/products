import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Building2,
  Cake,
  ChefHat,
  Package,
  Receipt,
  Search,
  ShoppingBag,
  Users,
  Wheat,
  X,
} from 'lucide-react';
import { db } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { formatCurrency } from '@/utils/format';

interface SearchResultItem {
  id: string;
  group: string;
  title: string;
  subtitle: string;
  route: string;
  icon: React.ReactNode;
}

export const GlobalSearchModal: React.FC = () => {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!useAppStore.getState().globalSearchOpen);
      } else if (e.key === 'Escape' && useAppStore.getState().globalSearchOpen) {
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);

  const results = useLiveQuery<SearchResultItem[]>(async () => {
    const q = query.trim().toLowerCase();
    if (!open) return [];
    const items: SearchResultItem[] = [];

    const [products, customers, ingredients, sales, cakes, posOrders, suppliers, employees] =
      await Promise.all([
        db.products.limit(q ? 100 : 4).toArray(),
        db.customers.limit(q ? 100 : 3).toArray(),
        db.ingredients.limit(q ? 100 : 3).toArray(),
        db.sales.orderBy('date').reverse().limit(q ? 100 : 3).toArray(),
        db.customCakeOrders.limit(q ? 50 : 3).toArray(),
        db.productionOrders.limit(q ? 50 : 3).toArray(),
        db.suppliers.limit(q ? 40 : 2).toArray(),
        db.employees.limit(q ? 40 : 2).toArray(),
      ]);

    const match = (s: string | undefined) => !q || (s ?? '').toLowerCase().includes(q);

    for (const p of products) {
      if (match(p.name) || match(p.sku) || match(p.barcode)) {
        items.push({
          id: `p-${p.id}`,
          group: 'Products',
          title: p.name,
          subtitle: `${p.sku} • ${formatCurrency(p.sellingPrice)} / ${p.unit}`,
          route: '/products',
          icon: <ShoppingBag className="h-4 w-4 text-primary-bakery" />,
        });
      }
    }
    for (const c of cakes) {
      if (match(c.orderNumber) || match(c.customerName) || match(c.occasion)) {
        items.push({
          id: `ck-${c.id}`,
          group: 'Custom Cakes',
          title: `${c.orderNumber} — ${c.customerName}`,
          subtitle: `${c.occasion} • ${c.weightKg} kg ${c.flavour}`,
          route: '/custom-cakes',
          icon: <Cake className="h-4 w-4 text-[#a64b29]" />,
        });
      }
    }
    for (const s of sales) {
      if (match(s.saleNumber) || match(s.invoiceNumber) || match(s.customerName)) {
        items.push({
          id: `s-${s.id}`,
          group: 'Sales & Invoices',
          title: `${s.saleNumber} — ${s.customerName}`,
          subtitle: `${s.invoiceNumber} • ${formatCurrency(s.totalAmount)}`,
          route: '/sales',
          icon: <Receipt className="h-4 w-4 text-[#27805b]" />,
        });
      }
    }
    for (const po of posOrders) {
      if (match(po.orderNumber) || match(po.productName)) {
        items.push({
          id: `po-${po.id}`,
          group: 'Production',
          title: `${po.orderNumber} — ${po.productName}`,
          subtitle: `Qty ${po.plannedQty} • ${po.status}`,
          route: '/production-orders',
          icon: <ChefHat className="h-4 w-4 text-[#b7791f]" />,
        });
      }
    }
    for (const ing of ingredients) {
      if (match(ing.name) || match(ing.code)) {
        items.push({
          id: `ing-${ing.id}`,
          group: 'Raw Materials',
          title: ing.name,
          subtitle: `${ing.code} • ${ing.availableQty} ${ing.baseUnit} available`,
          route: '/ingredients',
          icon: <Wheat className="h-4 w-4 text-[#9c641f]" />,
        });
      }
    }
    for (const cu of customers) {
      if (match(cu.name) || match(cu.code) || match(cu.city)) {
        items.push({
          id: `cu-${cu.id}`,
          group: 'Customers',
          title: cu.name,
          subtitle: `${cu.code} • ${cu.category} • ${cu.city}`,
          route: '/customers',
          icon: <Users className="h-4 w-4 text-[#3b72a5]" />,
        });
      }
    }
    for (const sup of suppliers) {
      if (match(sup.name) || match(sup.code)) {
        items.push({
          id: `sup-${sup.id}`,
          group: 'Suppliers',
          title: sup.name,
          subtitle: `${sup.code} • ${sup.category}`,
          route: '/suppliers',
          icon: <Building2 className="h-4 w-4 text-[#74675c]" />,
        });
      }
    }
    for (const emp of employees) {
      if (match(emp.name) || match(emp.empId) || match(emp.designation)) {
        items.push({
          id: `emp-${emp.id}`,
          group: 'Employees',
          title: emp.name,
          subtitle: `${emp.empId} • ${emp.designation}`,
          route: '/employees',
          icon: <Package className="h-4 w-4 text-[#74675c]" />,
        });
      }
    }

    return items.slice(0, 28);
  }, [open, query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 backdrop-blur-xs pt-[10vh] px-4"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl rounded-2xl border border-app bg-surface shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-app px-4 py-3">
          <Search className="h-4 w-4 text-app-muted shrink-0" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search products, barcodes, orders, batches, customers, ingredients..."
            className="flex-1 bg-transparent text-sm text-app placeholder:text-app-muted focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="rounded-md p-1 text-app-muted hover:bg-surface-secondary hover:text-app cursor-pointer"
            aria-label="Close search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[58vh] overflow-y-auto p-2">
          {(results ?? []).length === 0 ? (
            <div className="py-8 text-center text-sm text-app-muted">
              No records matching &ldquo;{query}&rdquo;.
            </div>
          ) : (
            <div className="space-y-0.5">
              {(results ?? []).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigate(item.route);
                    setOpen(false);
                    setQuery('');
                  }}
                  className="flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-surface-secondary transition-colors cursor-pointer"
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-app">
                    {item.icon}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-app">{item.title}</div>
                    <div className="truncate text-xs text-app-secondary">{item.subtitle}</div>
                  </div>
                  <span className="shrink-0 rounded-full bg-surface-secondary px-2 py-0.5 text-[10px] font-medium text-app-muted">
                    {item.group}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-app bg-surface-secondary/50 px-4 py-2 text-[11px] text-app-muted">
          <span>Navigate to any matching module</span>
          <span className="tabular-nums">ESC to close • Ctrl+K</span>
        </div>
      </div>
    </div>
  );
};
