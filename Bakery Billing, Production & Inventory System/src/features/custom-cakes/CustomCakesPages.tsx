import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Cake, Plus, Printer, X } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/useAppStore';
import { getRole } from '@/config/roles';
import { calculateDepositBalance } from '@/domain/calculations/bakeryMath';
import { DataTable } from '@/components/data-table/DataTable';
import { KpiCard, PageHeader } from '@/components/shared/PageHeader';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandingPieces';
import type { CustomCakeOrder, Customer, CustomerFeedback, CustomerOrder, DeliveryAssignment } from '@/types/models';
import { formatCurrency, formatDate, generateId } from '@/utils/format';

export const CustomCakeOrdersPage: React.FC = () => {
  const orders = useLiveQuery(() => db.customCakeOrders.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const roleDef = getRole(useAppStore((s) => s.activeRole));
  const [modalOpen, setModalOpen] = useState(false);
  const [quotationOrder, setQuotationOrder] = useState<CustomCakeOrder | null>(null);

  const [form, setForm] = useState({
    customerName: '',
    occasion: 'Birthday' as CustomCakeOrder['occasion'],
    deliveryDate: new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10),
    flavour: 'Chocolate Truffle',
    weightKg: 2,
    tiers: 1,
    themeDescription: 'Minimalist Pastel Floral',
    messageOnCake: 'Happy Birthday!',
    depositPaid: 800,
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = await nextRef('CAKE', 'CAKE', true, 5);
    const basePrice = Math.round(form.weightKg * 950);
    const decorationCharge = form.tiers * 450;
    const packagingCharge = 120;
    const total = basePrice + decorationCharge + packagingCharge;
    const depositPaid = Math.min(total, Math.max(0, form.depositPaid));

    await db.customCakeOrders.add({
      id: generateId(),
      orderNumber: num,
      branchId: 'br-erode',
      customerName: form.customerName.trim() || customers[0]?.name || 'Demo Customer',
      contact: '+91 98XXX XXX99',
      occasion: form.occasion,
      deliveryDate: new Date(form.deliveryDate).toISOString(),
      requiredTime: '17:00',
      fulfillmentType: 'Pickup',
      cakeType: form.tiers > 1 ? 'Tiered Celebration Cake' : 'Designer Cream Cake',
      flavour: form.flavour,
      weightKg: form.weightKg,
      shape: 'Round',
      tiers: form.tiers,
      decorationCategory: 'Buttercream Artisan',
      themeDescription: form.themeDescription,
      messageOnCake: form.messageOnCake,
      dietaryLabel: 'Eggless Preference Label',
      designColor: '#a64b29',
      basePrice,
      decorationCharge,
      packagingCharge,
      deliveryCharge: 0,
      discount: 0,
      totalAmount: total,
      depositRequired: Math.round(total * 0.4),
      depositPaid,
      balanceAmount: calculateDepositBalance(total, depositPaid),
      assignedBaker: 'Murugan Vel',
      assignedDecorator: 'Ananya Balasubramanian',
      status: depositPaid > 0 ? 'Confirmed' : 'Quotation Prepared',
      createdAt: new Date().toISOString(),
    });
    await logActivity({
      branchId: 'br-erode',
      module: 'Custom Cakes',
      action: 'Order Created',
      recordRef: num,
      userName: roleDef.defaultUser,
      description: `Created ${form.occasion} cake order (${form.weightKg} kg ${form.flavour}).`,
    });
    toast.success(`Custom cake order ${num} created.`);
    setModalOpen(false);
    setForm({ ...form, customerName: '' });
  };

  const pendingCount = orders.filter((o) => !['Completed', 'Cancelled'].includes(o.status)).length;
  const totalDeposits = orders.reduce((a, b) => a + b.depositPaid, 0);
  const totalBalance = orders.reduce((a, b) => a + b.balanceAmount, 0);

  const columns: ColumnDef<CustomCakeOrder, any>[] = [
    {
      accessorKey: 'orderNumber',
      header: 'Order #',
      cell: ({ row }) => (
        <div className="flex items-center gap-2">
          <span className="h-3 w-3 rounded-full shrink-0" style={{ backgroundColor: row.original.designColor }} />
          <span className="font-semibold text-app">{row.original.orderNumber}</span>
        </div>
      ),
    },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'occasion', header: 'Occasion' },
    {
      id: 'spec',
      header: 'Cake Spec',
      cell: ({ row }) => (
        <span>
          {row.original.weightKg} kg • {row.original.flavour}
        </span>
      ),
    },
    { accessorKey: 'deliveryDate', header: 'Due Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'assignedDecorator', header: 'Decorator' },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'balanceAmount', header: 'Balance', cell: ({ getValue }) => <span className="tabular-nums text-app-secondary">{formatCurrency(getValue())}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
    {
      id: 'quote',
      header: 'Quote',
      cell: ({ row }) => (
        <button
          type="button"
          onClick={() => setQuotationOrder(row.original)}
          className="inline-flex items-center gap-1 rounded-md border border-app px-2 py-1 text-xs hover:bg-surface-secondary cursor-pointer"
        >
          <Printer className="h-3 w-3" /> Print
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Custom Cake Orders"
        description="Manage bespoke birthday, wedding, anniversary, and corporate cake quotations, deposits, decoration teams, and schedules."
        actions={
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary-bakery px-3.5 py-2 text-sm font-semibold text-white cursor-pointer"
          >
            <Plus className="h-4 w-4" /> New Cake Order
          </button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Active Cake Orders" value={pendingCount} icon={<Cake className="h-4 w-4" />} tone="caramel" />
        <KpiCard label="Recorded Deposits" value={formatCurrency(totalDeposits)} tone="success" />
        <KpiCard label="Outstanding Balance" value={formatCurrency(totalBalance)} tone="warning" />
      </div>

      <DataTable data={orders} columns={columns} exportTitle="Custom Cake Orders" />

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <form onSubmit={handleCreate} className="bakery-card w-full max-w-lg p-5 space-y-3">
            <div className="flex justify-between items-center">
              <h2 className="font-heading text-lg font-bold text-app">New Custom Cake Order</h2>
              <button type="button" onClick={() => setModalOpen(false)}><X className="h-5 w-5 text-app-muted" /></button>
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="col-span-2">
                <label className="font-medium text-app-secondary">Customer Name (Fictional)</label>
                <input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} placeholder="e.g., Priya Ramanathan" className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Occasion</label>
                <select value={form.occasion} onChange={(e) => setForm({ ...form, occasion: e.target.value as CustomCakeOrder['occasion'] })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app">
                  {['Birthday', 'Wedding', 'Anniversary', 'Engagement', 'Baby Shower', 'Corporate Celebration', 'Festival'].map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
              <div>
                <label className="font-medium text-app-secondary">Due Date</label>
                <input type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Flavour</label>
                <input value={form.flavour} onChange={(e) => setForm({ ...form, flavour: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Weight (kg)</label>
                <input type="number" step="0.5" min={0.5} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Tiers</label>
                <input type="number" min={1} max={5} value={form.tiers} onChange={(e) => setForm({ ...form, tiers: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
              <div>
                <label className="font-medium text-app-secondary">Deposit Paid (₹)</label>
                <input type="number" min={0} value={form.depositPaid} onChange={(e) => setForm({ ...form, depositPaid: Number(e.target.value) })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm tabular-nums text-app" />
              </div>
              <div className="col-span-2">
                <label className="font-medium text-app-secondary">Theme Description</label>
                <input value={form.themeDescription} onChange={(e) => setForm({ ...form, themeDescription: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
              <div className="col-span-2">
                <label className="font-medium text-app-secondary">Message on Cake</label>
                <input value={form.messageOnCake} onChange={(e) => setForm({ ...form, messageOnCake: e.target.value })} className="mt-1 w-full rounded-lg border border-app bg-app px-3 py-2 text-sm text-app" />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-lg border border-app px-4 py-2 text-xs text-app cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-primary-bakery px-4 py-2 text-xs font-semibold text-white cursor-pointer">Save Cake Order</button>
            </div>
          </form>
        </div>
      )}

      {quotationOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4">
          <div className="bakery-card w-full max-w-xl bg-white text-[#302720] p-6 space-y-4">
            <PrintableDocumentHeader
              title="CUSTOM CAKE QUOTATION"
              reference={quotationOrder.orderNumber}
              date={formatDate(quotationOrder.createdAt)}
            />
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div><strong>Customer:</strong> {quotationOrder.customerName}</div>
              <div><strong>Occasion:</strong> {quotationOrder.occasion}</div>
              <div><strong>Due Date:</strong> {formatDate(quotationOrder.deliveryDate)} at {quotationOrder.requiredTime}</div>
              <div><strong>Weight / Tiers:</strong> {quotationOrder.weightKg} kg / {quotationOrder.tiers} tier(s)</div>
              <div><strong>Flavour:</strong> {quotationOrder.flavour}</div>
              <div><strong>Theme:</strong> {quotationOrder.themeDescription}</div>
              <div className="col-span-2"><strong>Message:</strong> &ldquo;{quotationOrder.messageOnCake}&rdquo;</div>
            </div>
            <div className="border-t border-[#E7DDD0] pt-3 space-y-1 text-xs">
              <div className="flex justify-between"><span>Base Cake Price</span><span className="tabular-nums">{formatCurrency(quotationOrder.basePrice)}</span></div>
              <div className="flex justify-between"><span>Decoration Charge</span><span className="tabular-nums">{formatCurrency(quotationOrder.decorationCharge)}</span></div>
              <div className="flex justify-between"><span>Packaging</span><span className="tabular-nums">{formatCurrency(quotationOrder.packagingCharge)}</span></div>
              <div className="flex justify-between text-sm font-bold pt-2 border-t border-[#E7DDD0]"><span>Estimated Total</span><span className="tabular-nums text-[#A64B29]">{formatCurrency(quotationOrder.totalAmount)}</span></div>
              <div className="flex justify-between"><span>Deposit Paid</span><span className="tabular-nums text-[#27805b]">{formatCurrency(quotationOrder.depositPaid)}</span></div>
              <div className="flex justify-between font-semibold"><span>Balance Due</span><span className="tabular-nums">{formatCurrency(quotationOrder.balanceAmount)}</span></div>
            </div>
            <div className="flex items-center justify-between pt-3">
              <PoweredByPoeage />
              <div className="flex gap-2 no-print">
                <button type="button" onClick={() => window.print()} className="rounded-lg border border-[#E7DDD0] px-3 py-1.5 text-xs font-semibold cursor-pointer">Print</button>
                <button type="button" onClick={() => setQuotationOrder(null)} className="rounded-lg bg-[#A64B29] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer">Close</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const CakeCalendarPage: React.FC = () => {
  const orders = useLiveQuery(() => db.customCakeOrders.toArray(), []) ?? [];
  const grouped = useMemo(() => {
    const map = new Map<string, CustomCakeOrder[]>();
    for (const o of orders) {
      const k = o.deliveryDate.slice(0, 10);
      const arr = map.get(k) ?? [];
      arr.push(o);
      map.set(k, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [orders]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Custom Cake Calendar"
        description="Chronological schedule of cake preparation milestones, assigned decorators, and upcoming deliveries."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {grouped.slice(0, 12).map(([dateKey, list]) => (
          <div key={dateKey} className="bakery-card p-4 space-y-2.5">
            <div className="flex items-center justify-between border-b border-app pb-2">
              <span className="font-heading text-sm font-bold text-app">{formatDate(dateKey, 'EEE, dd MMM yyyy')}</span>
              <span className="rounded-full bg-surface-secondary px-2 py-0.5 text-[11px] font-semibold tabular-nums text-primary-bakery">
                {list.length} cake{list.length > 1 ? 's' : ''}
              </span>
            </div>
            <div className="space-y-2">
              {list.map((c) => (
                <div key={c.id} className="rounded-lg border border-app bg-app p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-app truncate">{c.orderNumber} • {c.occasion}</span>
                    <StatusBadge status={c.status} />
                  </div>
                  <div className="text-app-secondary">{c.customerName} • {c.weightKg} kg {c.flavour}</div>
                  <div className="text-[11px] text-app-muted flex justify-between">
                    <span>Decorator: {c.assignedDecorator}</span>
                    <span className="tabular-nums">{c.requiredTime}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const CustomerOrdersPage: React.FC<{ filterType?: 'Pre-order' | 'Wholesale' }> = ({ filterType }) => {
  const orders = useLiveQuery(() => db.customerOrders.toArray(), []) ?? [];
  const rows = useMemo(
    () => (filterType ? orders.filter((o) => o.orderType === filterType) : orders),
    [orders, filterType]
  );

  const columns: ColumnDef<CustomerOrder, any>[] = [
    { accessorKey: 'orderNumber', header: 'Order #' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'orderCategory', header: 'Category' },
    { accessorKey: 'orderType', header: 'Type' },
    { accessorKey: 'requestedDate', header: 'Requested', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'totalAmount', header: 'Total', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'balanceAmount', header: 'Balance', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];

  const title = filterType === 'Wholesale' ? 'Wholesale & Bulk Orders' : filterType === 'Pre-order' ? 'Advance Bookings & Pre-orders' : 'Customer Orders';
  return (
    <div>
      <PageHeader title={title} description="Manage contracted wholesale orders, festival gift boxes, snack boxes, and advance pre-orders." />
      <DataTable data={rows} columns={columns} exportTitle={title} />
    </div>
  );
};

export const DeliveryPage: React.FC = () => {
  const deliveries = useLiveQuery(() => db.deliveries.toArray(), []) ?? [];
  const columns: ColumnDef<DeliveryAssignment, any>[] = [
    { accessorKey: 'deliveryRef', header: 'Delivery Ref' },
    { accessorKey: 'orderRef', header: 'Order Ref' },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'deliveryDate', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'deliveryTime', header: 'Time' },
    { accessorKey: 'assignedStaff', header: 'Assigned Staff' },
    { accessorKey: 'deliveryCharge', header: 'Charge', cell: ({ getValue }) => formatCurrency(getValue()) },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={getValue()} /> },
  ];
  return (
    <div>
      <PageHeader title="Delivery & Pickup Management" description="Simulated delivery assignments and pickup readiness tracker. No live tracking or real delivery integration." />
      <DataTable data={deliveries} columns={columns} exportTitle="Delivery Schedule" />
    </div>
  );
};

export const CustomersPage: React.FC<{ categoryFilter?: Customer['category'] }> = ({ categoryFilter }) => {
  const customers = useLiveQuery(() => db.customers.filter((c) => !c.archived).toArray(), []) ?? [];
  const rows = useMemo(
    () => (categoryFilter ? customers.filter((c) => c.category === categoryFilter) : customers),
    [customers, categoryFilter]
  );

  const columns: ColumnDef<Customer, any>[] = [
    { accessorKey: 'code', header: 'Code' },
    { accessorKey: 'name', header: 'Customer Name' },
    { accessorKey: 'category', header: 'Segment', cell: ({ getValue }) => <StatusBadge status={getValue()} tone="caramel" /> },
    { accessorKey: 'city', header: 'City' },
    { accessorKey: 'mobile', header: 'Contact (Demo)' },
    { accessorKey: 'loyaltyPoints', header: 'Points', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{getValue()}</span> },
    { accessorKey: 'totalSpent', header: 'Lifetime Spent', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatCurrency(getValue())}</span> },
    { accessorKey: 'outstandingBalance', header: 'Balance', cell: ({ getValue }) => <span className={`tabular-nums ${getValue() > 0 ? 'text-[#c24148] font-semibold' : ''}`}>{formatCurrency(getValue())}</span> },
  ];

  const title = categoryFilter ? `${categoryFilter} Customers` : 'Customer Directory';
  return (
    <div>
      <PageHeader title={title} description="Fictional customer accounts, masked demo contacts, loyalty balances, and credit limits." />
      <DataTable data={rows} columns={columns} exportTitle={title} />
    </div>
  );
};

export const FeedbackPage: React.FC = () => {
  const feedback = useLiveQuery(() => db.feedback.toArray(), []) ?? [];
  const columns: ColumnDef<CustomerFeedback, any>[] = [
    { accessorKey: 'date', header: 'Date', cell: ({ getValue }) => formatDate(getValue()) },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'rating', header: 'Rating', cell: ({ getValue }) => <span className="font-bold text-[#b7791f]">{'★'.repeat(getValue())}</span> },
    { accessorKey: 'comment', header: 'Feedback' },
  ];
  return (
    <div>
      <PageHeader title="Customer Feedback" description="Recorded demonstration feedback ratings and comments." />
      <DataTable data={feedback} columns={columns} exportTitle="Customer Feedback" />
    </div>
  );
};
