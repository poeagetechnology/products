import { useState, useMemo } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus, RefreshCw, ArrowLeft, Receipt, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { addDays, addMonths, addYears } from 'date-fns';
import { db, nextRef, logActivity } from '@/database/db';
import type { AMCContract, RMARequest, Subscription, WarrantyRecord } from '@/types/entities';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/forms/ModalDrawer';
import { Button, Card, Input, Label, Select, PageHeader, StatusBadge, DateDisplay, CurrencyDisplay } from '@/components/ui/primitives';
import { daysUntil, nowISO, todayISO, uid } from '@/utils/format';
import { calculateAMCRemainingVisits, deriveAMCStatus, deriveWarrantyStatus } from '@/domain/calculations';

export function AMCContractsPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const contracts = useLiveQuery(() => db.amcContracts.reverse().toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const purifiers = useLiveQuery(() => db.installedPurifiers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const [open, setOpen] = useState(searchParams.get('new') === '1');
  const [form, setForm] = useState({ customerId: '', purifierId: '', planName: 'Aqua Standard Care', amount: '2499', visits: '3' });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    const pur = purifiers.find((p) => p.id === form.purifierId);
    if (!cus || !pur) {
      toast.error('Select customer and covered purifier.');
      return;
    }
    const ts = nowISO();
    const code = await nextRef('POEAGE-AMC');
    const cid = uid();
    await db.transaction('rw', db.amcContracts, db.installedPurifiers, async () => {
      await db.amcContracts.add({
        id: cid, contractNumber: code, customerId: cus.id, locationIds: [pur.locationId], purifierIds: [pur.id],
        branchId: cus.branchId, planName: form.planName,
        planCategory: form.planName.includes('Basic') ? 'Service-Only AMC' : form.planName.includes('Complete') ? 'Comprehensive AMC' : form.planName.includes('Commercial') ? 'Commercial Maintenance AMC' : 'Filter-Inclusive AMC',
        startDate: todayISO(), expiryDate: addYears(new Date(), 1).toISOString().slice(0, 10),
        contractAmountPaise: Math.round(Number(form.amount) * 100), billingFrequency: 'Annual',
        includedVisits: Number(form.visits) || 3, completedVisits: 0, maintenanceFrequency: 'Quarterly',
        labourCovered: !form.planName.includes('Basic'),
        componentAllowances: form.planName.includes('Basic') ? [] : [{ category: 'Sediment Filter', allowedQty: 2, usedQty: 0 }, { category: 'Activated Carbon Filter', allowedQty: 1, usedQty: 0 }],
        excludedItems: ['RO Membrane', 'Storage Tank'], renewalReminderDays: 30, paymentStatus: 'Unpaid', status: 'Active',
        createdAt: ts, updatedAt: ts,
      });
      await db.installedPurifiers.update(pur.id, { amcContractId: cid, updatedAt: ts });
    });
    await logActivity({ module: 'AMC Contracts', action: 'Created', recordRef: code, description: `Created ${form.planName} for ${cus.name}` });
    toast.success(`AMC ${code} activated`);
    setOpen(false);
    navigate(`/amc-contracts/${cid}`);
  };

  const columns: ColumnDef<AMCContract>[] = [
    { accessorKey: 'contractNumber', header: 'Contract #', cell: ({ row }) => <span className="font-mono text-xs font-medium text-primary">{row.original.contractNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => <DateDisplay date={row.original.startDate} /> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => <DateDisplay date={row.original.expiryDate} /> },
    { id: 'visits', header: 'Visits', cell: ({ row }) => <span className="tabular-nums text-xs font-medium">{row.original.completedVisits}/{row.original.includedVisits} ({calculateAMCRemainingVisits(row.original)} left)</span> },
    { accessorKey: 'contractAmountPaise', header: 'Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.contractAmountPaise} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={deriveAMCStatus(row.original)} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="AMC Contracts" description="Manage annual maintenance contracts, included visit allowances, component allowances and coverage exclusions."
        actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New AMC Contract</Button>}
      />
      <DataTable data={contracts} columns={columns} searchPlaceholder="Search AMC contracts..." onRowClick={(r) => navigate(`/amc-contracts/${r.id}`)} exportTitle="AMC Contracts" />
      <Modal open={open} onClose={() => setOpen(false)} title="Create AMC Contract"
        footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Activate AMC</Button></>}
      >
        <form onSubmit={handleCreate} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="sm:col-span-2"><Label>Customer *</Label><Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value, purifierId: '' })} required><option value="">Select customer...</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select></div>
          <div className="sm:col-span-2"><Label>Covered Purifier *</Label><Select value={form.purifierId} onChange={(e) => setForm({ ...form, purifierId: e.target.value })} required><option value="">Select purifier...</option>{purifiers.filter((p) => !form.customerId || p.customerId === form.customerId).map((p) => <option key={p.id} value={p.id}>{p.assetCode} — {p.brand} {p.model}</option>)}</Select></div>
          <div><Label>Plan</Label><Select value={form.planName} onChange={(e) => {
            const name = e.target.value;
            setForm({ ...form, planName: name, amount: name.includes('Basic') ? '999' : name.includes('Complete') ? '4999' : name.includes('Commercial') ? '12999' : '2499', visits: name.includes('Basic') ? '2' : name.includes('Standard') ? '3' : '4' });
          }}><option>Aqua Basic Care</option><option>Aqua Standard Care</option><option>Aqua Complete Care</option><option>Aqua Commercial Care</option></Select></div>
          <div><Label>Annual Amount (₹)</Label><Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
          <div><Label>Included Visits</Label><Input type="number" min="1" value={form.visits} onChange={(e) => setForm({ ...form, visits: e.target.value })} /></div>
        </form>
      </Modal>
    </div>
  );
}

export function AMCDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const details = useLiveQuery(async () => {
    if (!id) return null;
    const contract = await db.amcContracts.get(id);
    if (!contract) return null;
    const customer = await db.customers.get(contract.customerId);
    const purifiers = await db.installedPurifiers.where('id').anyOf(contract.purifierIds).toArray();
    return { contract, customer, purifiers };
  }, [id]);

  if (details === undefined) return <div className="p-6 text-sm text-muted-foreground">Loading contract...</div>;
  if (!details) return <Card className="p-8 text-center">AMC contract not found.</Card>;
  const { contract, customer, purifiers } = details;
  const remaining = calculateAMCRemainingVisits(contract);

  return (
    <div className="space-y-4">
      <Button variant="ghost" size="sm" onClick={() => navigate('/amc-contracts')}><ArrowLeft className="h-4 w-4" /> AMC Contracts</Button>
      <PageHeader title={`${contract.contractNumber} — ${contract.planName}`} description={`${customer?.name || ''} • ${contract.planCategory}`} badge={<StatusBadge status={deriveAMCStatus(contract)} />} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Contract Value</div><div className="text-xl font-heading font-semibold mt-0.5"><CurrencyDisplay paise={contract.contractAmountPaise} /></div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Visits Used / Included</div><div className="text-xl font-heading font-semibold tabular-nums mt-0.5">{contract.completedVisits} / {contract.includedVisits}</div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Remaining Visits</div><div className="text-xl font-heading font-semibold text-primary tabular-nums mt-0.5">{remaining}</div></Card>
        <Card className="p-3.5"><div className="text-xs text-muted-foreground">Expiry Date</div><div className="text-xl font-heading font-semibold mt-0.5"><DateDisplay date={contract.expiryDate} /></div></Card>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="p-4 space-y-2.5 text-sm">
          <h3 className="font-heading font-semibold">Component Allowances</h3>
          {contract.componentAllowances.length === 0 ? (
            <p className="text-xs text-muted-foreground">No components included under this plan. Replacement parts billed separately.</p>
          ) : contract.componentAllowances.map((a) => (
            <div key={a.category} className="flex items-center justify-between text-xs border-b border-border pb-1.5">
              <span>{a.category}</span>
              <span className="font-mono font-medium">{a.usedQty} / {a.allowedQty} used</span>
            </div>
          ))}
          <div className="pt-2 text-xs"><span className="font-semibold">Exclusions:</span> {contract.excludedItems.join(', ') || 'None'}</div>
          <div className="text-xs"><span className="font-semibold">Labour Covered:</span> {contract.labourCovered ? 'Yes (within visit allowance)' : 'No — chargeable'}</div>
        </Card>
        <Card className="p-4 space-y-2.5 text-sm">
          <h3 className="font-heading font-semibold">Covered Purifier Assets</h3>
          {purifiers.map((p) => (
            <button key={p.id} type="button" onClick={() => navigate(`/installed-purifiers/${p.id}`)} className="w-full text-left p-2.5 rounded-[8px] bg-secondary/50 hover:bg-secondary text-xs">
              <div className="font-semibold">{p.assetCode} — {p.brand} {p.model}</div>
              <div className="font-mono text-muted-foreground">SN: {p.serialNumber}</div>
            </button>
          ))}
        </Card>
      </div>
    </div>
  );
}

export function AMCRenewalsPage() {
  const contracts = useLiveQuery(() => db.amcContracts.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const [filter, setFilter] = useState<'30' | '15' | '7' | 'expired'>('30');

  const items = useMemo(() => contracts.filter((c) => {
    if (['Cancelled', 'Renewed', 'Draft'].includes(c.status)) return false;
    const d = daysUntil(c.expiryDate);
    if (filter === 'expired') return d < 0;
    return d >= 0 && d <= Number(filter);
  }), [contracts, filter]);

  const renewContract = async (old: AMCContract) => {
    const ts = nowISO();
    const newCode = await nextRef('POEAGE-AMC');
    const invCode = await nextRef('POEAGE-INV');
    const newId = uid();
    const start = daysUntil(old.expiryDate) > 0 ? old.expiryDate : todayISO();
    const expiry = addYears(new Date(start), 1).toISOString().slice(0, 10);
    const tax = Math.round(old.contractAmountPaise * 0.18);

    await db.transaction('rw', db.amcContracts, db.invoices, db.installedPurifiers, async () => {
      await db.amcContracts.update(old.id, { status: 'Renewed', renewedContractId: newId, updatedAt: ts });
      await db.amcContracts.add({
        ...old, id: newId, contractNumber: newCode, startDate: start, expiryDate: expiry,
        completedVisits: 0, previousContractId: old.id, renewedContractId: undefined,
        componentAllowances: old.componentAllowances.map((a) => ({ ...a, usedQty: 0 })),
        paymentStatus: 'Unpaid', status: 'Active', createdAt: ts, updatedAt: ts,
      });
      for (const pid of old.purifierIds) {
        await db.installedPurifiers.update(pid, { amcContractId: newId, updatedAt: ts });
      }
      await db.invoices.add({
        id: uid(), invoiceNumber: invCode, sourceCategory: 'AMC Contract', sourceId: newId,
        customerId: old.customerId, branchId: old.branchId, invoiceDate: todayISO(),
        dueDate: addDays(new Date(), 15).toISOString().slice(0, 10),
        items: [{ id: uid(), description: `AMC Renewal: ${old.planName} (${newCode})`, quantity: 1, unitPricePaise: old.contractAmountPaise, discountPaise: 0, taxPercent: 18 }],
        subtotalPaise: old.contractAmountPaise, discountPaise: 0, coveredDiscountPaise: 0, taxPaise: tax, roundOffPaise: 0,
        totalPaise: old.contractAmountPaise + tax, paidPaise: 0, creditPaise: 0, paymentTerms: 'Net 15 Days', status: 'Unpaid',
        createdAt: ts, updatedAt: ts,
      });
    });
    await logActivity({ module: 'AMC Renewals', action: 'Renewed', recordRef: old.contractNumber, description: `Renewed to ${newCode} with invoice ${invCode}` });
    toast.success(`Renewed as ${newCode} & invoiced ${invCode}`);
  };

  const columns: ColumnDef<AMCContract>[] = [
    { accessorKey: 'contractNumber', header: 'Current AMC', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.contractNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'expiryDate', header: 'Expiry Date', cell: ({ row }) => <DateDisplay date={row.original.expiryDate} /> },
    { id: 'rem', header: 'Days Left', cell: ({ row }) => { const d = daysUntil(row.original.expiryDate); return <span className={`font-mono text-xs font-semibold ${d < 0 ? 'text-[#DC2626]' : 'text-[#B45309]'}`}>{d < 0 ? `${Math.abs(d)}d expired` : `${d}d`}</span>; } },
    { accessorKey: 'contractAmountPaise', header: 'Value', cell: ({ row }) => <CurrencyDisplay paise={row.original.contractAmountPaise} /> },
    { id: 'actions', header: 'Action', enableSorting: false, cell: ({ row }) => <Button size="sm" onClick={() => renewContract(row.original)}><RefreshCw className="h-3.5 w-3.5" /> Renew</Button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="AMC Renewal Centre" description="Renew expiring contracts as new linked records without overwriting historical visit usage or coverage." />
      <div className="flex gap-1.5 flex-wrap">
        {([['30', 'Within 30 Days'], ['15', 'Within 15 Days'], ['7', 'Within 7 Days'], ['expired', 'Expired']] as const).map(([k, l]) => (
          <Button key={k} variant={filter === k ? 'primary' : 'outline'} size="sm" onClick={() => setFilter(k)}>{l}</Button>
        ))}
      </div>
      <DataTable data={items} columns={columns} searchPlaceholder="Search renewals..." exportTitle="AMC Renewals" />
    </div>
  );
}

export function SubscriptionsPage() {
  const subs = useLiveQuery(() => db.subscriptions.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const generateBillingInvoice = async (sub: Subscription) => {
    const periodKey = sub.nextBillingDate.slice(0, 7);
    if (sub.lastBilledPeriod === periodKey) {
      toast.error(`Period ${periodKey} is already invoiced for this subscription.`);
      return;
    }
    const ts = nowISO();
    const invNo = await nextRef('POEAGE-INV');
    const tax = Math.round(sub.recurringAmountPaise * 0.18);
    const nextDate = (sub.billingInterval === 'Monthly' ? addMonths(new Date(sub.nextBillingDate), 1) : sub.billingInterval === 'Quarterly' ? addMonths(new Date(sub.nextBillingDate), 3) : addYears(new Date(sub.nextBillingDate), 1)).toISOString().slice(0, 10);
    await db.transaction('rw', db.invoices, db.subscriptions, async () => {
      await db.invoices.add({
        id: uid(), invoiceNumber: invNo, sourceCategory: 'Subscription', sourceId: sub.id,
        customerId: sub.customerId, branchId: sub.branchId, invoiceDate: todayISO(), dueDate: addDays(new Date(), 10).toISOString().slice(0, 10),
        items: [{ id: uid(), description: `${sub.planName} (${periodKey})`, quantity: 1, unitPricePaise: sub.recurringAmountPaise, discountPaise: 0, taxPercent: 18 }],
        subtotalPaise: sub.recurringAmountPaise, discountPaise: 0, coveredDiscountPaise: 0, taxPaise: tax, roundOffPaise: 0,
        totalPaise: sub.recurringAmountPaise + tax, paidPaise: 0, creditPaise: 0, paymentTerms: 'Net 10 Days', status: 'Unpaid',
        createdAt: ts, updatedAt: ts,
      });
      await db.subscriptions.update(sub.id, { lastBilledPeriod: periodKey, nextBillingDate: nextDate, status: 'Active', updatedAt: ts });
    });
    toast.success(`Subscription invoice ${invNo} created (no auto-debit processed).`);
  };

  const columns: ColumnDef<Subscription>[] = [
    { accessorKey: 'subscriptionCode', header: 'Sub ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.subscriptionCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'billingInterval', header: 'Interval' },
    { accessorKey: 'recurringAmountPaise', header: 'Sample Amount', cell: ({ row }) => <CurrencyDisplay paise={row.original.recurringAmountPaise} /> },
    { accessorKey: 'nextBillingDate', header: 'Next Billing', cell: ({ row }) => <DateDisplay date={row.original.nextBillingDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'actions', header: 'Action', enableSorting: false, cell: ({ row }) => <Button variant="outline" size="sm" onClick={() => generateBillingInvoice(row.original)}><Receipt className="h-3.5 w-3.5" /> Bill Period</Button> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Subscription Plans" description="Local recurring care plans without real auto-debit or payment gateway processing." />
      <DataTable data={subs} columns={columns} searchPlaceholder="Search subscriptions..." exportTitle="Subscriptions" />
    </div>
  );
}

export function WarrantiesPage() {
  const warranties = useLiveQuery(() => db.warranties.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));

  const requestClaim = async (w: WarrantyRecord) => {
    await db.warranties.update(w.id, { status: 'Claim Requested', updatedAt: nowISO() });
    await logActivity({ module: 'Warranty', action: 'Claim Requested', recordRef: w.warrantyCode, description: `Requested recorded warranty claim for SN ${w.serialNumber}` });
    toast.success(`Claim requested for ${w.warrantyCode} (demonstration record).`);
  };

  const columns: ColumnDef<WarrantyRecord>[] = [
    { accessorKey: 'warrantyCode', header: 'Warranty ID', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.warrantyCode}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'serialNumber', header: 'Serial #', cell: ({ row }) => <span className="font-mono text-xs">{row.original.serialNumber}</span> },
    { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => <DateDisplay date={row.original.startDate} /> },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ row }) => <DateDisplay date={row.original.expiryDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={deriveWarrantyStatus(row.original)} /> },
    {
      id: 'actions', header: 'Action', enableSorting: false,
      cell: ({ row }) => deriveWarrantyStatus(row.original) === 'Active' && (
        <Button variant="outline" size="sm" onClick={() => requestClaim(row.original)}><ShieldAlert className="h-3.5 w-3.5" /> Request Claim</Button>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Warranty Management" description="Recorded purifier and component warranty tracking. Locally calculated status is not verified manufacturer approval." />
      <DataTable data={warranties} columns={columns} searchPlaceholder="Search warranties..." exportTitle="Warranties" />
    </div>
  );
}

export function RMAPage() {
  const rmas = useLiveQuery(() => db.rmaRequests.toArray(), []) ?? [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? [];
  const cusMap = new Map(customers.map((c) => [c.id, c.name]));
  const supMap = new Map(suppliers.map((s) => [s.id, s.name]));

  const columns: ColumnDef<RMARequest>[] = [
    { accessorKey: 'rmaNumber', header: 'RMA #', cell: ({ row }) => <span className="font-mono text-xs text-primary">{row.original.rmaNumber}</span> },
    { id: 'customer', header: 'Customer', cell: ({ row }) => cusMap.get(row.original.customerId) || '—' },
    { accessorKey: 'originalSerial', header: 'Orig. Serial', cell: ({ row }) => <span className="font-mono text-xs">{row.original.originalSerial || '—'}</span> },
    { id: 'supplier', header: 'Supplier', cell: ({ row }) => (row.original.supplierId ? supMap.get(row.original.supplierId) : '—') },
    { accessorKey: 'reason', header: 'Return Reason' },
    { accessorKey: 'returnDate', header: 'Date', cell: ({ row }) => <DateDisplay date={row.original.returnDate} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Replacement & RMA" description="Manage equipment and component return authorizations while preserving original-to-replacement relationships." />
      <DataTable data={rmas} columns={columns} searchPlaceholder="Search RMA records..." exportTitle="RMA Requests" />
    </div>
  );
}
