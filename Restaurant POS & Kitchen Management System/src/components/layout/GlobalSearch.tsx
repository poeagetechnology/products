import * as React from "react";
import { useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import { ChefHat, Receipt, Search, ShoppingBag, Users, Utensils, Warehouse } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { db } from "@/database/db";
import { useAppStore } from "@/store/useAppStore";
import { formatINR } from "@/lib/utils";

export function GlobalSearch() {
  const open = useAppStore((s) => s.globalSearchOpen);
  const setOpen = useAppStore((s) => s.setGlobalSearchOpen);
  const [query, setQuery] = React.useState("");
  const navigate = useNavigate();

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen(!open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, setOpen]);

  const results = useLiveQuery(async () => {
    const q = query.trim().toLowerCase();
    if (!q || q.length < 2) return null;
    const [orders, bills, menuItems, customers, ingredients, kots] = await Promise.all([
      db.orders.toArray(),
      db.bills.toArray(),
      db.menuItems.toArray(),
      db.customers.toArray(),
      db.ingredients.toArray(),
      db.kots.toArray(),
    ]);
    return {
      orders: orders.filter((o) => o.orderNumber.toLowerCase().includes(q) || (o.tableNumberSnapshot ?? "").toLowerCase().includes(q) || (o.customerNameSnapshot ?? "").toLowerCase().includes(q)).slice(0, 5),
      bills: bills.filter((b) => b.billNumber.toLowerCase().includes(q) || b.orderNumber.toLowerCase().includes(q)).slice(0, 5),
      menuItems: menuItems.filter((m) => m.name.toLowerCase().includes(q) || m.code.toLowerCase().includes(q)).slice(0, 5),
      customers: customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)).slice(0, 5),
      ingredients: ingredients.filter((i) => i.name.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)).slice(0, 5),
      kots: kots.filter((k) => k.kotNumber.toLowerCase().includes(q) || k.orderNumber.toLowerCase().includes(q)).slice(0, 4),
    };
  }, [query]);

  const go = (to: string) => {
    setOpen(false);
    setQuery("");
    navigate(to);
  };

  const hasAny =
    results &&
    (results.orders.length ||
      results.bills.length ||
      results.menuItems.length ||
      results.customers.length ||
      results.ingredients.length ||
      results.kots.length);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-w-xl p-0 gap-0 overflow-hidden">
        <DialogHeader className="sr-only">
          <DialogTitle>Global Search</DialogTitle>
        </DialogHeader>
        <div className="flex items-center border-b border-border px-3.5 py-2.5">
          <Search className="h-4 w-4 text-muted-foreground mr-2.5 shrink-0" />
          <Input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search orders, bills, KOTs, menu items, customers, ingredients..."
            className="border-0 shadow-none focus-visible:ring-0 px-0"
          />
          <kbd className="hidden sm:inline-block rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground ml-2">
            ESC
          </kbd>
        </div>
        <div className="max-h-[380px] overflow-y-auto p-2 space-y-3">
          {!query || query.length < 2 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              Type at least 2 characters to search across Poeage DineFlow360.
            </div>
          ) : !hasAny ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No records found for "{query}".
            </div>
          ) : (
            <>
              {results!.orders.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Orders</div>
                  {results!.orders.map((o) => (
                    <button key={o.id} onClick={() => go(`/orders`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><ShoppingBag className="h-3.5 w-3.5 text-primary" /><span className="font-mono-num font-medium">{o.orderNumber}</span><span className="text-xs text-muted-foreground">{o.tableNumberSnapshot ? `Table ${o.tableNumberSnapshot}` : o.orderType}</span></span>
                      <span className="font-mono-num text-xs">{formatINR(o.grandTotal)}</span>
                    </button>
                  ))}
                </div>
              )}
              {results!.bills.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Bills</div>
                  {results!.bills.map((b) => (
                    <button key={b.id} onClick={() => go(`/finance/bills`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><Receipt className="h-3.5 w-3.5 text-secondary" /><span className="font-mono-num font-medium">{b.billNumber}</span><span className="text-xs text-muted-foreground">{b.customerName}</span></span>
                      <span className="font-mono-num text-xs">{formatINR(b.grandTotal)}</span>
                    </button>
                  ))}
                </div>
              )}
              {results!.kots.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Kitchen Tickets</div>
                  {results!.kots.map((k) => (
                    <button key={k.id} onClick={() => go(`/kitchen`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><ChefHat className="h-3.5 w-3.5 text-[#D97706]" /><span className="font-mono-num font-medium">{k.kotNumber}</span><span className="text-xs text-muted-foreground">{k.stationName}</span></span>
                      <span className="text-xs capitalize text-muted-foreground">{k.status}</span>
                    </button>
                  ))}
                </div>
              )}
              {results!.menuItems.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Menu Items</div>
                  {results!.menuItems.map((m) => (
                    <button key={m.id} onClick={() => go(`/menu/items`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><Utensils className="h-3.5 w-3.5 text-primary" /><span>{m.name}</span></span>
                      <span className="font-mono-num text-xs">{formatINR(m.basePrice)}</span>
                    </button>
                  ))}
                </div>
              )}
              {results!.customers.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Customers</div>
                  {results!.customers.map((c) => (
                    <button key={c.id} onClick={() => go(`/customers`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><Users className="h-3.5 w-3.5 text-muted-foreground" /><span>{c.name}</span></span>
                      <span className="text-xs text-muted-foreground">{c.phone}</span>
                    </button>
                  ))}
                </div>
              )}
              {results!.ingredients.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Ingredients</div>
                  {results!.ingredients.map((i) => (
                    <button key={i.id} onClick={() => go(`/inventory/ingredients`)} className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm hover:bg-muted cursor-pointer">
                      <span className="flex items-center gap-2"><Warehouse className="h-3.5 w-3.5 text-muted-foreground" /><span>{i.name}</span></span>
                      <span className="font-mono-num text-xs">{i.currentStock} {i.baseUnit}</span>
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
