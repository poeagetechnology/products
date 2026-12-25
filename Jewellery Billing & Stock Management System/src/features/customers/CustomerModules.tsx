import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { formatINR, formatDate, maskPhone, formatGrams } from '@/utils/format';
import { createId } from '@/utils/id';
import type { Customer, Reservation, CustomOrder, CustomerAdvance, SavingsEnrolment } from '@/types';
import { PageHeader, Badge, Button, statusToBadgeTone, Modal, Label, Input, Select, Card } from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const CustomersPage: React.FC = () => {
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);
  const invoices = useLiveQuery(() => db.salesInvoices.toArray(), [], []);
  const advances = useLiveQuery(() => db.customerAdvances.toArray(), [], []);
  const [addOpen, setAddOpen] = useState(false);
  const [name, setName] = useState('');
  const [city, setCity] = useState('Erode');
  const [phone, setPhone] = useState('+91 98400 00099');
  const [category, setCategory] = useState<Customer['category']>('RETAIL');

  const stats = useMemo(() => {
    const purchased = new Map<string, number>();
    const due = new Map<string, number>();
    const adv = new Map<string, number>();
    invoices.forEach((i) => {
      purchased.set(i.customerId, (purchased.get(i.customerId) ?? 0) + i.invoiceTotalPaise);
      due.set(i.customerId, (due.get(i.customerId) ?? 0) + i.outstandingPaise);
    });
    advances.forEach((a) => adv.set(a.customerId, (adv.get(a.customerId) ?? 0) + a.availableBalancePaise));
    return { purchased, due, adv };
  }, [invoices, advances]);

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      { header: 'ID', accessorKey: 'customerCode', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer Name', accessorKey: 'name' },
      { header: 'Phone', accessorKey: 'phone', cell: ({ getValue }) => <span className="font-mono text-xs text-muted-foreground">{maskPhone(getValue<string>())}</span> },
      { header: 'City', accessorKey: 'city' },
      { header: 'Category', accessorKey: 'category', cell: ({ getValue }) => <Badge tone="gold">{getValue<string>()}</Badge> },
      { header: 'Total Purchases', id: 'purchases', cell: ({ row }) => <span className="tabular-nums">{formatINR(stats.purchased.get(row.original.id) ?? 0, false)}</span> },
      { header: 'Advances', id: 'adv', cell: ({ row }) => <span className="tabular-nums text-[var(--poeage-success)]">{formatINR(stats.adv.get(row.original.id) ?? 0, false)}</span> },
      { header: 'Outstanding', id: 'due', cell: ({ row }) => <span className="tabular-nums font-medium text-[var(--poeage-danger)]">{formatINR(stats.due.get(row.original.id) ?? 0, false)}</span> },
    ],
    [stats]
  );

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.customers.add({
      id: createId(),
      customerCode: `CUS-${String(customers.length + 1).padStart(4, '0')}`,
      name,
      phone,
      city,
      category,
      creditLimitPaise: 15000000,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    setAddOpen(false);
    setName('');
    toast.success('Customer profile created.');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Customers"
        subtitle="Fictional showroom customer profiles with masked contact details and linked balances."
        actions={<Button size="sm" onClick={() => setAddOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Customer</Button>}
      />
      <DataTable
        data={customers}
        columns={columns}
        searchPlaceholder="Search customer name, code or city…"
        exportTitle="Customer Directory"
        exportHeaders={['Code', 'Name', 'City', 'Category', 'Purchases (₹)', 'Outstanding (₹)']}
        exportRowMapper={(c) => [c.customerCode, c.name, c.city, c.category, ((stats.purchased.get(c.id) ?? 0) / 100).toFixed(2), ((stats.due.get(c.id) ?? 0) / 100).toFixed(2)]}
      />
      <Modal open={addOpen} onOpenChange={setAddOpen} title="Add Demo Customer">
        <form onSubmit={handleAdd} className="space-y-3">
          <div><Label required>Full Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label required>City</Label><Input value={city} onChange={(e) => setCity(e.target.value)} required /></div>
            <div>
              <Label>Category</Label>
              <Select value={category} onChange={(e) => setCategory(e.target.value as any)}>
                <option value="RETAIL">Retail</option>
                <option value="REGULAR">Regular</option>
                <option value="PREMIUM">Premium</option>
                <option value="WEDDING">Wedding</option>
                <option value="WHOLESALE">Wholesale</option>
              </Select>
            </div>
          </div>
          <div><Label>Demo Phone</Label><Input value={phone} onChange={(e) => setPhone(e.target.value)} /></div>
          <div className="flex justify-end gap-2 pt-2"><Button type="button" variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button><Button type="submit">Create Customer</Button></div>
        </form>
      </Modal>
    </div>
  );
};

export const CustomerLedgerPage: React.FC = () => {
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);
  const invoices = useLiveQuery(() => db.salesInvoices.toArray(), [], []);
  const advances = useLiveQuery(() => db.customerAdvances.toArray(), [], []);
  const rows = useMemo(
    () =>
      customers.map((c) => {
        const billed = invoices.filter((i) => i.customerId === c.id).reduce((s, i) => s + i.invoiceTotalPaise, 0);
        const due = invoices.filter((i) => i.customerId === c.id).reduce((s, i) => s + i.outstandingPaise, 0);
        const adv = advances.filter((a) => a.customerId === c.id).reduce((s, a) => s + a.availableBalancePaise, 0);
        return { ...c, billed, due, adv };
      }),
    [customers, invoices, advances]
  );
  const columns = useMemo<ColumnDef<typeof rows[number]>[]>(
    () => [
      { header: 'Customer', accessorKey: 'name' },
      { header: 'Code', accessorKey: 'customerCode' },
      { header: 'Total Billed', accessorKey: 'billed', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Avail. Advances', accessorKey: 'adv', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>())}</span> },
      { header: 'Receivable Due', accessorKey: 'due', cell: ({ getValue }) => <span className="tabular-nums font-semibold text-[var(--poeage-danger)]">{formatINR(getValue<number>())}</span> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Ledger" subtitle="Consolidated customer billing, advances, and outstanding receivable balances." />
      <DataTable data={rows} columns={columns} searchPlaceholder="Search customer ledger…" />
    </div>
  );
};

export const ReservationsPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const reservations = useLiveQuery(() => db.reservations.toArray(), [], []);
  const scoped = useMemo(() => reservations.filter((r) => branchId === 'ALL' || r.branchId === branchId), [reservations, branchId]);
  const columns = useMemo<ColumnDef<Reservation>[]>(
    () => [
      { header: 'Res #', accessorKey: 'reservationNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Item', cell: ({ row }) => <div><div className="text-xs font-medium">{row.original.itemName}</div><div className="text-[10px] font-mono text-muted-foreground">{row.original.itemSku}</div></div> },
      { header: 'Reserved On', accessorKey: 'reservationDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Expiry', accessorKey: 'expiryDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Quoted', accessorKey: 'quotedAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Advance', accessorKey: 'advanceAmountPaise', cell: ({ getValue }) => <span className="tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Jewellery Reservations" subtitle="Temporary article holds excluded from general POS availability until released or billed." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search reservation # or customer…" />
    </div>
  );
};

export const CustomOrdersPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const orders = useLiveQuery(() => db.customOrders.toArray(), [], []);
  const scoped = useMemo(() => orders.filter((o) => branchId === 'ALL' || o.branchId === branchId), [orders, branchId]);
  const columns = useMemo<ColumnDef<CustomOrder>[]>(
    () => [
      { header: 'Order #', accessorKey: 'orderNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Design / Category', accessorKey: 'categoryName' },
      { header: 'Purity', accessorKey: 'purityLabel' },
      { header: 'Est. Net Wt', accessorKey: 'estimatedNetWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Quoted', accessorKey: 'quotedAmountPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Goldsmith', accessorKey: 'goldsmithName', cell: ({ getValue }) => getValue<string>() ?? 'Unassigned' },
      { header: 'Delivery', accessorKey: 'expectedDeliveryDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Stage', accessorKey: 'stage', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace(/_/g, ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Custom Jewellery Orders" subtitle="Made-to-order bridal & bespoke jewellery workflow tracking from enquiry to delivery." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search order # or customer…" />
    </div>
  );
};

export const AdvancesPage: React.FC = () => {
  const branchId = useUIStore((s) => s.selectedBranchId);
  const advances = useLiveQuery(() => db.customerAdvances.toArray(), [], []);
  const scoped = useMemo(() => advances.filter((a) => branchId === 'ALL' || a.branchId === branchId), [advances, branchId]);
  const columns = useMemo<ColumnDef<CustomerAdvance>[]>(
    () => [
      { header: 'Advance #', accessorKey: 'advanceNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date', accessorKey: 'receiptDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Received', accessorKey: 'receivedAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Allocated', accessorKey: 'allocatedAmountPaise', cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{formatINR(getValue<number>())}</span> },
      { header: 'Available', accessorKey: 'availableBalancePaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Advance Payments" subtitle="Customer advances are tracked as liability credits and never recognised as sales revenue." />
      <DataTable data={scoped} columns={columns} searchPlaceholder="Search advance # or customer…" />
    </div>
  );
};

export const SavingsPlansPage: React.FC = () => {
  const plans = useLiveQuery(() => db.savingsPlans.toArray(), [], []);
  const enrolments = useLiveQuery(() => db.savingsEnrolments.toArray(), [], []);
  const columns = useMemo<ColumnDef<SavingsEnrolment>[]>(
    () => [
      { header: 'Enrolment #', accessorKey: 'enrolmentNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Plan', accessorKey: 'planName' },
      { header: 'Instalments', cell: ({ row }) => `${row.original.paidInstalments} / ${row.original.totalInstalments}` },
      { header: 'Monthly', accessorKey: 'monthlyAmountPaise', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Accumulated', accessorKey: 'accumulatedPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>(), false)}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>()}</Badge> },
    ],
    []
  );
  return (
    <div className="space-y-5">
      <PageHeader title="Customer Savings Plans (Simulation Only)" badge={<Badge tone="warning">Demo Only — No Interest / Deposit-Taking</Badge>} subtitle="Illustrative instalment tracking kept separate from sales revenue." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {plans.map((p) => (
          <Card key={p.id} className="p-4 space-y-1.5">
            <div className="font-heading font-bold text-sm">{p.name}</div>
            <div className="text-xs text-muted-foreground">{p.durationMonths} months • {formatINR(p.suggestedInstalmentPaise, false)}/mo</div>
            <p className="text-[11px] text-muted-foreground">{p.terms}</p>
          </Card>
        ))}
      </div>
      <DataTable data={enrolments} columns={columns} searchPlaceholder="Search enrolment # or customer…" />
    </div>
  );
};
