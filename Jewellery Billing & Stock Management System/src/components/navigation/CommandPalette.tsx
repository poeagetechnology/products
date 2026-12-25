import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Search, ArrowRight, Gem, Users, Receipt, FileText, Wrench } from 'lucide-react';
import { db } from '@/database/db';
import { FLAT_NAV_ITEMS } from '@/config/navigation';
import { useUIStore } from '@/stores/uiStore';
import { Modal, Input } from '@/components/ui/primitives';
import { formatINR, formatGrams } from '@/utils/format';

export const CommandPalette: React.FC = () => {
  const open = useUIStore((s) => s.commandPaletteOpen);
  const setOpen = useUIStore((s) => s.setCommandPaletteOpen);
  const addRecentSearch = useUIStore((s) => s.addRecentSearch);
  const navigate = useNavigate();
  const [query, setQuery] = useState('');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, setOpen]);

  const items = useLiveQuery(
    async () => {
      const q = query.trim().toLowerCase();
      if (!q) return [];
      const [jewellery, customers, invoices, repairs] = await Promise.all([
        db.jewelleryItems.toArray(),
        db.customers.toArray(),
        db.salesInvoices.toArray(),
        db.repairOrders.toArray(),
      ]);
      const matchedItems = jewellery
        .filter(
          (i) =>
            i.name.toLowerCase().includes(q) ||
            i.sku.toLowerCase().includes(q) ||
            i.barcode.toLowerCase().includes(q) ||
            (i.designNumber ?? '').toLowerCase().includes(q)
        )
        .slice(0, 5)
        .map((i) => ({
          id: i.id,
          group: 'Jewellery',
          label: i.name,
          meta: `${i.sku} • ${i.purityLabel} • ${formatGrams(i.netWeightMg)}`,
          to: `/inventory`,
          icon: <Gem className="h-3.5 w-3.5 text-gold" />,
        }));
      const matchedCust = customers
        .filter((c) => c.name.toLowerCase().includes(q) || c.customerCode.toLowerCase().includes(q))
        .slice(0, 4)
        .map((c) => ({
          id: c.id,
          group: 'Customers',
          label: c.name,
          meta: `${c.customerCode} • ${c.city}`,
          to: `/customers`,
          icon: <Users className="h-3.5 w-3.5 text-info" />,
        }));
      const matchedInv = invoices
        .filter(
          (inv) =>
            inv.invoiceNumber.toLowerCase().includes(q) ||
            inv.customerName.toLowerCase().includes(q)
        )
        .slice(0, 4)
        .map((inv) => ({
          id: inv.id,
          group: 'Invoices',
          label: inv.invoiceNumber,
          meta: `${inv.customerName} • ${formatINR(inv.invoiceTotalPaise)}`,
          to: `/sales`,
          icon: <Receipt className="h-3.5 w-3.5 text-primary" />,
        }));
      const matchedRpr = repairs
        .filter(
          (r) =>
            r.repairNumber.toLowerCase().includes(q) || r.customerName.toLowerCase().includes(q)
        )
        .slice(0, 3)
        .map((r) => ({
          id: r.id,
          group: 'Repairs',
          label: r.repairNumber,
          meta: `${r.description} • ${r.customerName}`,
          to: `/repairs`,
          icon: <Wrench className="h-3.5 w-3.5 text-warning" />,
        }));
      return [...matchedItems, ...matchedCust, ...matchedInv, ...matchedRpr];
    },
    [query],
    []
  );

  const pageMatches = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FLAT_NAV_ITEMS.filter((n) => !q || n.label.toLowerCase().includes(q)).slice(0, 8);
  }, [query]);

  const go = (to: string) => {
    if (query.trim()) addRecentSearch(query);
    setOpen(false);
    setQuery('');
    navigate(to);
  };

  return (
    <Modal
      open={open}
      onOpenChange={setOpen}
      title="Global Search & Command Palette"
      description="Search jewellery SKUs, barcodes, customers, invoices, repairs, or jump to any module."
      size="md"
    >
      <div className="relative mb-3">
        <Search className="h-4 w-4 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
        <Input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Type SKU, barcode, customer name, invoice # or page…"
          className="pl-9 h-10"
        />
      </div>

      <div className="space-y-4 max-h-[55vh] overflow-y-auto">
        {items.length > 0 && (
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
              Matching Records
            </div>
            <div className="space-y-1">
              {items.map((r) => (
                <button
                  key={`${r.group}-${r.id}`}
                  onClick={() => go(r.to)}
                  className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left hover:bg-secondary/80 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {r.icon}
                    <div className="min-w-0">
                      <div className="text-[13px] font-medium truncate">{r.label}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{r.meta}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-medium uppercase px-1.5 py-0.5 rounded bg-secondary text-muted-foreground shrink-0">
                    {r.group}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <div>
          <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5 px-1">
            Application Modules
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
            {pageMatches.map((p) => (
              <button
                key={p.to}
                onClick={() => go(p.to)}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-left hover:bg-secondary/80 transition-colors text-[13px]"
              >
                <span className="flex items-center gap-2 truncate">
                  <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="truncate">{p.label}</span>
                </span>
                <ArrowRight className="h-3.5 w-3.5 text-muted-foreground/60 shrink-0" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </Modal>
  );
};
