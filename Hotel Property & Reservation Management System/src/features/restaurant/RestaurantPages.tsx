import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Minus, Plus, Search, Trash2, UtensilsCrossed } from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { postFolioCharge, logActivity } from '@/domain/services/pmsService';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, SelectNative, Badge } from '@/components/ui/primitives';
import { formatINR, roundCurrency } from '@/utils/format';
import { generateId } from '@/utils/id';
import type { MenuItem, OrderItemLine, RestaurantTable, RoomServiceOrder } from '@/types/models';
import { toast } from 'sonner';

const MENU_CATS = ['All', 'Breakfast', 'Starters', 'Main Course', 'South Indian Meals', 'North Indian Dishes', 'Snacks', 'Beverages', 'Desserts'];

export function RestaurantPOSPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const activePropId = isAllProperties ? 'prop-poeage-erode' : propertyId;
  const [cat, setCat] = useState('All');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState<OrderItemLine[]>([]);
  const [orderType, setOrderType] = useState<'dine_in' | 'takeaway' | 'room_charge'>('dine_in');
  const [selectedStayId, setSelectedStayId] = useState('');
  const [tableNo, setTableNo] = useState('T01');
  const [discountPct, setDiscountPct] = useState(0);
  const [paymentMode, setPaymentMode] = useState<'cash_demo' | 'upi_simulated' | 'card_simulated' | 'room_folio'>('upi_simulated');

  const data = useLiveQuery(async () => {
    const [menuItems, tables, activeStays] = await Promise.all([
      db.menuItems.where('propertyId').equals(activePropId).toArray(),
      db.restaurantTables.where('propertyId').equals(activePropId).toArray(),
      db.stays.where('propertyId').equals(activePropId).filter((s) => s.status === 'active').toArray(),
    ]);
    return { menuItems: menuItems.filter((m) => m.available && m.status === 'active'), tables, activeStays };
  }, [activePropId]);

  const filteredMenu = (data?.menuItems ?? []).filter((m) => {
    if (cat !== 'All' && m.category !== cat) return false;
    if (search.trim() && !m.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const totals = useMemo(() => {
    const subtotal = roundCurrency(cart.reduce((s, i) => s + i.unitPrice * i.quantity, 0));
    const discount = roundCurrency(subtotal * (Math.min(50, Math.max(0, discountPct)) / 100));
    const taxable = Math.max(0, subtotal - discount);
    const tax = roundCurrency(taxable * 0.05);
    return { subtotal, discount, tax, total: roundCurrency(taxable + tax) };
  }, [cart, discountPct]);

  const addItem = (item: MenuItem) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.menuItemId === item.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { menuItemId: item.id, name: item.name, quantity: 1, unitPrice: item.price, taxRate: item.taxRate }];
    });
  };

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) => (i.menuItemId === id ? { ...i, quantity: i.quantity + delta } : i))
        .filter((i) => i.quantity > 0)
    );
  };

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Add at least one menu item to the order.');
      return;
    }
    const effectiveMode = orderType === 'room_charge' ? 'room_folio' : paymentMode;
    const stay = effectiveMode === 'room_folio' ? data?.activeStays.find((s) => s.id === (selectedStayId || data?.activeStays[0]?.id)) : undefined;
    if (effectiveMode === 'room_folio' && !stay) {
      toast.error('Select an active guest room to post charges.');
      return;
    }

    const now = new Date().toISOString();
    const orderRef = await nextReference('POS', Number(businessDate.slice(0, 4)));
    const orderId = generateId();

    await db.restaurantOrders.add({
      id: orderId,
      referenceNumber: orderRef,
      propertyId: activePropId,
      outlet: 'Spice Garden',
      orderType,
      tableNumber: orderType === 'dine_in' ? tableNo : undefined,
      stayId: stay?.id,
      roomNumber: stay?.roomNumber,
      guestName: stay?.guestName,
      items: cart,
      subtotal: totals.subtotal,
      discountAmount: totals.discount,
      taxAmount: totals.tax,
      totalAmount: totals.total,
      paymentMode: effectiveMode,
      folioId: stay?.folioId,
      folioPosted: Boolean(stay),
      businessDate,
      status: 'billed',
      createdAt: now,
      updatedAt: now,
    });

    if (stay) {
      await postFolioCharge({
        folioId: stay.folioId,
        propertyId: activePropId,
        businessDate,
        category: 'restaurant',
        sourceType: 'restaurant_order',
        sourceId: orderId,
        description: `Restaurant Bill ${orderRef} (${cart.length} item${cart.length > 1 ? 's' : ''})`,
        quantity: 1,
        unitAmount: Math.max(0, totals.subtotal - totals.discount),
        taxRate: 5,
        recordedBy: 'Restaurant POS (Demo)',
      });
      toast.success(`Bill ${orderRef} posted to Room ${stay.roomNumber} Folio (${formatINR(totals.total)})`);
    } else {
      toast.success(`Restaurant Bill ${orderRef} settled (${formatINR(totals.total)} — Demo)`);
    }

    await logActivity({
      propertyId: activePropId,
      businessDate,
      module: 'Restaurant POS',
      action: stay ? 'Post to Room Folio' : 'Settle Restaurant Bill',
      reference: orderRef,
      description: `Order ${orderRef} total ${formatINR(totals.total)}${stay ? ` posted to Room ${stay.roomNumber}` : ''}.`,
      linkPath: '/restaurant',
    });

    setCart([]);
    setDiscountPct(0);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Restaurant Point of Sale (POS)" description="Integrated demonstration billing with room-charge folio posting." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Left: Categories & Menu Catalogue */}
        <div className="xl:col-span-7 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search menu items…" className="pl-8 h-9" />
            </div>
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {MENU_CATS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium whitespace-nowrap border transition-colors ${
                  cat === c ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:bg-surface-secondary'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-[540px] overflow-y-auto pr-1">
            {filteredMenu.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => addItem(item)}
                className="surface-card p-3 text-left hover:border-primary/50 hover:shadow-card-hover transition-all flex flex-col gap-1.5"
              >
                <div className="flex items-start justify-between gap-1">
                  <span className="text-[12.5px] font-semibold text-foreground leading-snug">{item.name}</span>
                </div>
                <div className="text-[10.5px] text-muted-foreground">{item.category} • {item.dietaryLabel}</div>
                <div className="mt-auto pt-1 flex items-center justify-between">
                  <span className="font-semibold text-[13px] tabular-nums text-primary">{formatINR(item.price)}</span>
                  <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-primary">
                    <Plus className="h-3.5 w-3.5" />
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Active Cart & Settlement */}
        <Card className="xl:col-span-5 sticky top-20">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center justify-between">
              <span className="flex items-center gap-2"><UtensilsCrossed className="h-4 w-4 text-primary" /> Current Order</span>
              <Badge variant="outline" className="tabular-nums">{cart.reduce((s, i) => s + i.quantity, 0)} items</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Order Type</Label>
                <SelectNative value={orderType} onChange={(e) => setOrderType(e.target.value as any)} className="h-8 text-[12px]">
                  <option value="dine_in">Dine-in</option>
                  <option value="takeaway">Takeaway</option>
                  <option value="room_charge">Post to Room Folio</option>
                </SelectNative>
              </div>
              {orderType === 'dine_in' ? (
                <div className="space-y-1">
                  <Label>Table</Label>
                  <SelectNative value={tableNo} onChange={(e) => setTableNo(e.target.value)} className="h-8 text-[12px]">
                    {data?.tables.map((t) => <option key={t.id} value={t.tableNumber}>{t.tableNumber} ({t.capacity} seat)</option>)}
                  </SelectNative>
                </div>
              ) : orderType === 'room_charge' ? (
                <div className="space-y-1">
                  <Label>Active Guest Room</Label>
                  <SelectNative value={selectedStayId || data?.activeStays[0]?.id || ''} onChange={(e) => setSelectedStayId(e.target.value)} className="h-8 text-[12px]">
                    {data?.activeStays.map((s) => <option key={s.id} value={s.id}>Rm {s.roomNumber} — {s.guestName}</option>)}
                  </SelectNative>
                </div>
              ) : <div />}
            </div>

            <div className="border-t border-b border-border py-2 max-h-56 overflow-y-auto divide-y divide-border/60">
              {cart.length === 0 ? (
                <p className="py-6 text-center text-[12.5px] text-muted-foreground">Tap any menu item to add to order.</p>
              ) : (
                cart.map((line) => (
                  <div key={line.menuItemId} className="py-2 flex items-center justify-between gap-2 text-[12.5px]">
                    <div className="min-w-0 flex-1">
                      <div className="font-medium truncate">{line.name}</div>
                      <div className="text-[11px] text-muted-foreground tabular-nums">{formatINR(line.unitPrice)} × {line.quantity}</div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Button variant="outline" size="icon-sm" className="h-6 w-6" onClick={() => updateQty(line.menuItemId, -1)}><Minus className="h-3 w-3" /></Button>
                      <span className="w-5 text-center tabular-nums font-medium">{line.quantity}</span>
                      <Button variant="outline" size="icon-sm" className="h-6 w-6" onClick={() => updateQty(line.menuItemId, 1)}><Plus className="h-3 w-3" /></Button>
                      <Button variant="ghost" size="icon-sm" className="h-6 w-6 text-destructive" onClick={() => updateQty(line.menuItemId, -line.quantity)}><Trash2 className="h-3 w-3" /></Button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label>Discount (%)</Label>
                <Input type="number" min={0} max={50} value={discountPct} onChange={(e) => setDiscountPct(Number(e.target.value))} className="h-8 text-[12px]" />
              </div>
              {orderType !== 'room_charge' && (
                <div className="space-y-1">
                  <Label>Settlement Mode</Label>
                  <SelectNative value={paymentMode} onChange={(e) => setPaymentMode(e.target.value as any)} className="h-8 text-[12px]">
                    <option value="upi_simulated">UPI — Simulated</option>
                    <option value="card_simulated">Card — Simulated</option>
                    <option value="cash_demo">Cash — Demo</option>
                  </SelectNative>
                </div>
              )}
            </div>

            <div className="rounded-lg bg-surface-secondary/70 p-3 space-y-1 text-[12.5px]">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatINR(totals.subtotal, true)}</span></div>
              {totals.discount > 0 && <div className="flex justify-between text-success"><span>Discount</span><span className="tabular-nums">-{formatINR(totals.discount, true)}</span></div>}
              <div className="flex justify-between"><span className="text-muted-foreground">Tax (5%)</span><span className="tabular-nums">{formatINR(totals.tax, true)}</span></div>
              <div className="flex justify-between pt-1.5 border-t border-border text-[15px] font-semibold"><span>Total Bill</span><span className="tabular-nums">{formatINR(totals.total, true)}</span></div>
            </div>

            <Button className="w-full" onClick={handleCheckout} disabled={cart.length === 0}>
              {orderType === 'room_charge' ? 'Post Charge to Room Folio' : 'Generate Bill & Settle (Demo)'}
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function TableManagementPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const tables = useLiveQuery(async () => isAllProperties ? db.restaurantTables.toArray() : db.restaurantTables.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const toggleStatus = async (t: RestaurantTable) => {
    const next: RestaurantTable['status'] = t.status === 'available' ? 'occupied' : t.status === 'occupied' ? 'cleaning' : 'available';
    await db.restaurantTables.update(t.id, { status: next, updatedAt: new Date().toISOString() });
    toast.success(`Table ${t.tableNumber} marked ${next}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Restaurant Table Management" description="Click any table to cycle occupancy status." />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
        {tables.map((t) => (
          <button key={t.id} type="button" onClick={() => toggleStatus(t)} className="surface-card p-4 text-left hover:border-primary/40 transition-all space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-heading text-[18px] font-bold tabular-nums">{t.tableNumber}</span>
              <StatusBadge status={t.status} />
            </div>
            <div className="text-[11.5px] text-muted-foreground">{t.outlet} • {t.capacity} seats</div>
            <div className="text-[11px] text-muted-foreground">{t.section}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

export function RoomServicePage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.roomServiceOrders.toArray() : db.roomServiceOrders.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];

  const postToFolio = async (o: RoomServiceOrder) => {
    const res = await postFolioCharge({
      folioId: o.folioId,
      propertyId: o.propertyId,
      businessDate,
      category: 'room_service',
      sourceType: 'room_service',
      sourceId: o.id,
      description: `Room Service ${o.referenceNumber} (Room ${o.roomNumber})`,
      quantity: 1,
      unitAmount: o.subtotal,
      taxRate: 5,
    });
    if (res.duplicate) {
      toast.info('This room service order was already posted to the folio.');
      return;
    }
    await db.roomServiceOrders.update(o.id, { folioPosted: true, status: 'completed', updatedAt: new Date().toISOString() });
    toast.success(`Posted ${o.referenceNumber} to Room ${o.roomNumber} Folio`);
  };

  const cols: SimpleColumn<RoomServiceOrder>[] = [
    { key: 'referenceNumber', header: 'Order Ref', className: 'font-mono text-[12px]' },
    { key: 'roomNumber', header: 'Room', className: 'font-semibold tabular-nums' },
    { key: 'guestName', header: 'Guest' },
    { key: 'requestedTime', header: 'Time' },
    { key: 'totalAmount', header: 'Amount', align: 'right', render: (o) => formatINR(o.totalAmount) },
    { key: 'status', header: 'Status', render: (o) => <StatusBadge status={o.status} /> },
    {
      key: 'actions',
      header: 'Folio',
      render: (o) => o.folioPosted ? <Badge variant="success">Posted</Badge> : (
        <Button size="sm" variant="outline" className="h-7 px-2 text-[11px]" onClick={() => postToFolio(o)}>Post to Folio</Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Room Service Management" description="Track in-room dining orders and post charges once to active guest folios." />
      <DataTable data={rows} columns={cols} exportTitle="Room Service Orders" exportFilename="poeage-room-service" />
    </div>
  );
}

export function MenuManagementPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => isAllProperties ? db.menuItems.toArray() : db.menuItems.where('propertyId').equals(propertyId).toArray(), [propertyId, isAllProperties]) ?? [];
  const cols: SimpleColumn<MenuItem>[] = [
    { key: 'code', header: 'Code', className: 'font-mono text-[12px]' },
    { key: 'name', header: 'Item Name', className: 'font-medium' },
    { key: 'category', header: 'Category' },
    { key: 'outlet', header: 'Outlet' },
    { key: 'dietaryLabel', header: 'Dietary' },
    { key: 'price', header: 'Price (Demo)', align: 'right', render: (m) => formatINR(m.price) },
    { key: 'available', header: 'Available', render: (m) => <StatusBadge status={m.available ? 'available' : 'inactive'} /> },
  ];
  return (
    <div className="space-y-4">
      <PageHeader title="Restaurant Menu Catalogue" description="Fictional sample dishes, dietary labels, outlets, and pricing." />
      <DataTable data={rows} columns={cols} exportTitle="Restaurant Menu" exportFilename="poeage-menu" />
    </div>
  );
}
