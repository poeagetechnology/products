import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import {
  Award,
  CheckCircle2,
  CreditCard,
  Crown,
  Plus,
  RefreshCw,
  Snowflake,
  UserPlus,
  Wallet,
} from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge, Tabs, Textarea } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';
import { applyFreezeExtensionOnce, computeMembershipExpiry, validateFreezeRequest } from '@/domain/calculations';
import type { Membership, MembershipPlan } from '@/types/models';

export function MembershipOverviewPage() {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();

  const data = useLiveQuery(async () => {
    const [memberships, plans, branches] = await Promise.all([
      db.memberships.toArray(),
      db.membershipPlans.toArray(),
      db.branches.toArray(),
    ]);
    return { memberships, plans, branches };
  }, []);

  if (!data) return null;
  const scoped = data.memberships.filter((m) => activeBranchId === 'all' || m.branchId === activeBranchId);
  const count = (s: Membership['status']) => scoped.filter((m) => m.status === s).length;
  const totalCredits = scoped.filter((m) => m.status === 'Active').reduce((s, m) => s + m.availableCredits, 0);
  const collections = scoped.reduce((s, m) => s + m.paidAmountPaise, 0);

  const byPlan = data.plans.map((p) => ({
    plan: p.name.replace(' Club', ''),
    active: scoped.filter((m) => m.planId === p.id && m.status === 'Active').length,
    total: scoped.filter((m) => m.planId === p.id).length,
  }));

  const priority = scoped.filter(
    (m) => m.status === 'Pending Payment' || m.status === 'Frozen' || m.renewalStatus === 'Expiring Soon' || m.status === 'Expired',
  ).slice(0, 12);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membership Overview Command Centre"
        description="Monitor membership lifecycle states, credit balances, collections, and priority worklists."
        actions={
          <>
            <Button variant="outline" onClick={() => navigate('/memberships/plans')}>
              <Award className="w-4 h-4" /> Manage Plans
            </Button>
            <Button onClick={() => navigate('/memberships/new')}>
              <UserPlus className="w-4 h-4" /> Enroll Member
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Total Registered" value={scoped.length} icon={<Crown className="w-4 h-4" />} />
        <KpiCard label="Active Memberships" value={count('Active')} icon={<CheckCircle2 className="w-4 h-4" />} tone="success" />
        <KpiCard label="Pending Payment" value={count('Pending Payment')} icon={<CreditCard className="w-4 h-4" />} tone="warning" />
        <KpiCard label="Frozen" value={count('Frozen')} icon={<Snowflake className="w-4 h-4" />} tone="info" />
        <KpiCard label="Expired" value={count('Expired')} tone="error" />
        <KpiCard label="Cancelled" value={count('Cancelled')} tone="error" />
        <KpiCard label="Available Credits" value={totalCredits} icon={<Wallet className="w-4 h-4" />} tone="primary" />
        <KpiCard label="Recorded Collections" value={formatCurrency(collections)} icon={<Award className="w-4 h-4" />} tone="bronze" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <Card className="p-5">
          <h3 className="font-heading text-base font-semibold mb-3">Membership Distribution by Plan</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byPlan}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="plan" tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted-text)' }} />
                <Tooltip contentStyle={{ backgroundColor: 'var(--card)', borderColor: 'var(--border)', borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="active" name="Active" fill="#24594D" radius={[6, 6, 0, 0]} />
                <Bar dataKey="total" name="Total" fill="#C6A574" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-heading text-base font-semibold">Priority Attention Worklist</h3>
            <button onClick={() => navigate('/memberships')} className="text-xs text-primary hover:underline">View All →</button>
          </div>
          <div className="divide-y divide-border/60 max-h-64 overflow-y-auto">
            {priority.map((m) => (
              <button
                key={m.id}
                onClick={() => navigate(`/memberships/${m.id}`)}
                className="w-full py-2.5 flex items-center justify-between text-left hover:bg-secondary/40 px-2 rounded"
              >
                <div>
                  <div className="text-xs font-medium"><span className="ref-code mr-1.5">{m.refNumber}</span>{m.planSnapshotName}</div>
                  <div className="text-[11px] text-muted-foreground">Expiry {formatDate(m.expiryDate)} · Credits: {m.availableCredits}</div>
                </div>
                <StatusBadge status={m.status} />
              </button>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function MembersListPage({ filterStatus }: { filterStatus?: Membership['status'] | 'Family' }) {
  const { activeBranchId } = useAppStore();
  const navigate = useNavigate();
  const [statusTab, setStatusTab] = useState<string>(filterStatus || 'All');

  const data = useLiveQuery(async () => {
    const [memberships, customers, branches] = await Promise.all([
      db.memberships.toArray(),
      db.customers.toArray(),
      db.branches.toArray(),
    ]);
    return { memberships, customers, branches };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const cusMap = new Map(data.customers.map((c) => [c.id, c]));
    const brMap = new Map(data.branches.map((b) => [b.id, b.city]));
    return data.memberships
      .filter((m) => activeBranchId === 'all' || m.branchId === activeBranchId)
      .filter((m) => {
        if (filterStatus === 'Family') return m.isFamily;
        if (filterStatus) return m.status === filterStatus;
        if (statusTab === 'All') return true;
        return m.status === statusTab;
      })
      .map((m) => ({
        ...m,
        customerName: cusMap.get(m.customerId)?.name || 'Unknown Member',
        branchCity: brMap.get(m.branchId) || '—',
      }));
  }, [data, activeBranchId, filterStatus, statusTab]);

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Member ID', cell: ({ row }) => <span className="ref-code font-medium text-xs text-primary">{row.original.refNumber}</span> },
    { accessorKey: 'customerName', header: 'Customer' },
    { accessorKey: 'planSnapshotName', header: 'Plan' },
    { accessorKey: 'branchCity', header: 'Branch' },
    { accessorKey: 'activationDate', header: 'Activation', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(getValue() as string) },
    { accessorKey: 'availableCredits', header: 'Credits', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
  ];

  const title =
    filterStatus === 'Frozen'
      ? 'Frozen Memberships'
      : filterStatus === 'Expired'
        ? 'Expired Memberships'
        : filterStatus === 'Family'
          ? 'Family & Shared Memberships'
          : 'All Members';

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Search, inspect, renew, freeze, or manage customer membership terms."
        actions={
          <Button onClick={() => navigate('/memberships/new')}>
            <UserPlus className="w-4 h-4" /> Enroll Member
          </Button>
        }
      />

      {!filterStatus && (
        <Tabs
          active={statusTab}
          onChange={setStatusTab}
          tabs={[
            { key: 'All', label: 'All' },
            { key: 'Active', label: 'Active' },
            { key: 'Frozen', label: 'Frozen' },
            { key: 'Expired', label: 'Expired' },
            { key: 'Pending Payment', label: 'Pending Payment' },
            { key: 'Cancelled', label: 'Cancelled' },
          ]}
        />
      )}

      <DataTable
        data={rows}
        columns={columns}
        title={title}
        exportFilename="poeage-memberships"
        searchPlaceholder="Search by member ID, name, or plan..."
        onRowClick={(r) => navigate(`/memberships/${r.id}`)}
        emptyTitle="No memberships match this filter"
      />
    </div>
  );
}

export function MembershipPlansPage() {
  const plans = useLiveQuery(() => db.membershipPlans.toArray(), []) || [];
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    code: '',
    category: 'Individual' as MembershipPlan['category'],
    durationMonths: 3,
    priceRupees: 2999,
    creditsIncluded: 6,
    serviceDiscountPct: 10,
    retailDiscountPct: 5,
    freezeEligible: true,
    maxFreezeDays: 15,
    carryForwardAllowed: false,
    description: '',
  });

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.code.trim()) {
      toast.error('Plan name and code are required');
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await nextRef('PLN');
    await db.membershipPlans.add({
      id: newId(),
      refNumber,
      branchId: 'all',
      name: form.name.trim(),
      code: form.code.trim().toUpperCase(),
      description: form.description || `${form.durationMonths}-month configurable demo plan.`,
      category: form.category,
      durationMonths: Number(form.durationMonths),
      pricePaise: Math.round(Number(form.priceRupees) * 100),
      serviceDiscountPct: Number(form.serviceDiscountPct),
      retailDiscountPct: Number(form.retailDiscountPct),
      maxBeneficiaries: form.category === 'Family' ? 4 : 1,
      freezeEligible: form.freezeEligible,
      maxFreezeDays: Number(form.maxFreezeDays),
      carryForwardAllowed: form.carryForwardAllowed,
      bookingPreference: form.durationMonths >= 6 ? 'Priority' : 'Standard',
      eligibleBranchIds: [],
      creditsIncluded: Number(form.creditsIncluded),
      creditDescription: `${form.creditsIncluded} eligible service credits`,
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Demo Admin',
      updatedBy: 'Demo Admin',
    });
    await logActivity({
      branchId: 'all',
      demoUser: 'Super Administrator',
      module: 'Membership Plans',
      actionType: 'Create',
      targetRef: refNumber,
      summary: `Created membership plan ${form.name}`,
    });
    toast.success(`Plan "${form.name}" created`);
    setOpen(false);
    setForm({ ...form, name: '', code: '', description: '' });
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Membership Plans"
        description="Configurable fictional demonstration plans. Edits never mutate previously purchased snapshots."
        actions={
          <Button onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> New Plan
          </Button>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {plans.map((p) => (
          <Card key={p.id} className="p-5 flex flex-col">
            <div className="flex items-start justify-between gap-2 mb-2">
              <div>
                <span className="ref-code text-[11px] text-muted-foreground">{p.refNumber} · {p.code}</span>
                <h3 className="font-heading text-base font-semibold text-foreground">{p.name}</h3>
              </div>
              <StatusBadge status={p.status} />
            </div>
            <p className="text-xs text-muted-foreground flex-1">{p.description}</p>
            <div className="mt-4 pt-4 border-t border-border flex items-baseline justify-between">
              <div className="font-heading text-2xl font-semibold text-primary tabular-nums">
                {formatCurrency(p.pricePaise)}
              </div>
              <span className="text-xs text-muted-foreground">{p.durationMonths} month{p.durationMonths > 1 ? 's' : ''}</span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground">
              <div className="bg-secondary/60 px-2.5 py-1.5 rounded">Credits: <strong className="text-foreground">{p.creditsIncluded}</strong></div>
              <div className="bg-secondary/60 px-2.5 py-1.5 rounded">Svc Disc: <strong className="text-foreground">{p.serviceDiscountPct}%</strong></div>
              <div className="bg-secondary/60 px-2.5 py-1.5 rounded">Freeze: <strong className="text-foreground">{p.freezeEligible ? `${p.maxFreezeDays}d` : 'No'}</strong></div>
              <div className="bg-secondary/60 px-2.5 py-1.5 rounded">Members: <strong className="text-foreground">Up to {p.maxBeneficiaries}</strong></div>
            </div>
          </Card>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create Membership Plan" subtitle="Illustrative demonstration pricing">
        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <Field label="Plan Name" required>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Executive Groom Club" />
          </Field>
          <Field label="Plan Code" required>
            <Input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="e.g. EXE-6M" />
          </Field>
          <Field label="Category">
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as any })}>
              <option>Individual</option>
              <option>Premium</option>
              <option>Annual</option>
              <option>Family</option>
              <option>Corporate</option>
            </Select>
          </Field>
          <Field label="Duration (Months)">
            <Input type="number" min={1} max={36} value={form.durationMonths} onChange={(e) => setForm({ ...form, durationMonths: Number(e.target.value) })} />
          </Field>
          <Field label="Selling Price (₹)">
            <Input type="number" min={0} value={form.priceRupees} onChange={(e) => setForm({ ...form, priceRupees: Number(e.target.value) })} />
          </Field>
          <Field label="Service Credits Included">
            <Input type="number" min={0} value={form.creditsIncluded} onChange={(e) => setForm({ ...form, creditsIncluded: Number(e.target.value) })} />
          </Field>
          <Field label="Service Discount (%)">
            <Input type="number" min={0} max={50} value={form.serviceDiscountPct} onChange={(e) => setForm({ ...form, serviceDiscountPct: Number(e.target.value) })} />
          </Field>
          <Field label="Max Freeze Days">
            <Input type="number" min={0} max={90} value={form.maxFreezeDays} onChange={(e) => setForm({ ...form, maxFreezeDays: Number(e.target.value) })} />
          </Field>
          <div className="sm:col-span-2">
            <Field label="Description">
              <Textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Plan</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function NewMembershipWizard() {
  const navigate = useNavigate();
  const branches = useLiveQuery(() => db.branches.toArray(), []) || [];
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const plans = useLiveQuery(() => db.membershipPlans.where('status').equals('Active').toArray(), []) || [];

  const [step, setStep] = useState(1);
  const [customerMode, setCustomerMode] = useState<'existing' | 'new'>('existing');
  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [branchId, setBranchId] = useState('br-erode');
  const [planId, setPlanId] = useState('');
  const [activationDate, setActivationDate] = useState(todayISO());
  const [discountRupees, setDiscountRupees] = useState(0);
  const [paidNowRupees, setPaidNowRupees] = useState<number | ''>('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI Recorded' | 'Cash Recorded' | 'Card Payment Recorded' | 'Bank Transfer Recorded'>('UPI Recorded');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedPlan = plans.find((p) => p.id === planId) || plans[0];
  const pricePaise = selectedPlan ? selectedPlan.pricePaise : 0;
  const discPaise = Math.min(pricePaise, Math.round(Math.max(0, discountRupees) * 100));
  const taxPaise = Math.round(((pricePaise - discPaise) * 18) / 100);
  const grandTotalPaise = pricePaise - discPaise + taxPaise;
  const effectivePaidPaise = paidNowRupees === '' ? grandTotalPaise : Math.min(grandTotalPaise, Math.round(Math.max(0, Number(paidNowRupees)) * 100));
  const outstandingPaise = Math.max(0, grandTotalPaise - effectivePaidPaise);
  const expiryDate = selectedPlan ? computeMembershipExpiry(activationDate, selectedPlan.durationMonths) : activationDate;

  const handleEnroll = async () => {
    if (!selectedPlan) return;
    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      let finalCustomerId = customerId || customers[0]?.id;

      await db.transaction(
        'rw',
        [db.customers, db.memberships, db.invoices, db.customerPayments, db.creditTransactions, db.sequenceCounters, db.activityLogs],
        async () => {
          if (customerMode === 'new') {
            if (!newCustomerName.trim()) throw new Error('Please enter a customer name');
            finalCustomerId = newId();
            const cusRef = await nextRef('CUS');
            await db.customers.add({
              id: finalCustomerId,
              refNumber: cusRef,
              branchId,
              name: newCustomerName.trim(),
              phoneMasked: newCustomerPhone ? '******' + newCustomerPhone.slice(-4) : '******0000',
              email: 'demo.member@example.com',
              city: branches.find((b) => b.id === branchId)?.city || 'Erode',
              preferredLanguage: 'English',
              segment: 'Active Members',
              referralSource: 'Walk-In Enrollment',
              commPreference: 'In-Person',
              totalVisits: 1,
              totalSpentPaise: grandTotalPaise,
              outstandingPaise,
              advanceBalancePaise: 0,
              loyaltyPoints: Math.round(grandTotalPaise / 10000),
              lastVisitDate: activationDate,
              status: 'Active',
              createdAt: now,
              updatedAt: now,
              createdBy: 'Demo Admin',
              updatedBy: 'Demo Admin',
            });
          }
          if (!finalCustomerId) throw new Error('Please select a customer');

          const memId = newId();
          const memRef = await nextRef('MEM-2026');
          const invId = newId();
          const invRef = await nextRef('INV-2026');
          const status: Membership['status'] =
            outstandingPaise > 0 && effectivePaidPaise === 0
              ? 'Pending Payment'
              : activationDate > todayISO()
                ? 'Scheduled Activation'
                : 'Active';

          await db.memberships.add({
            id: memId,
            refNumber: memRef,
            branchId,
            customerId: finalCustomerId,
            planId: selectedPlan.id,
            planSnapshotName: selectedPlan.name,
            planSnapshotPricePaise: selectedPlan.pricePaise,
            planSnapshotDurationMonths: selectedPlan.durationMonths,
            planSnapshotServiceDiscountPct: selectedPlan.serviceDiscountPct,
            planSnapshotRetailDiscountPct: selectedPlan.retailDiscountPct,
            planSnapshotFreezeEligible: selectedPlan.freezeEligible,
            planSnapshotMaxFreezeDays: selectedPlan.maxFreezeDays,
            planSnapshotCarryForward: selectedPlan.carryForwardAllowed,
            isFamily: selectedPlan.category === 'Family',
            maxBeneficiaries: selectedPlan.maxBeneficiaries,
            activationDate,
            expiryDate,
            originalExpiryDate: expiryDate,
            totalCreditsIssued: status === 'Active' ? selectedPlan.creditsIncluded : 0,
            availableCredits: status === 'Active' ? selectedPlan.creditsIncluded : 0,
            reservedCredits: 0,
            redeemedCredits: 0,
            expiredCredits: 0,
            freezeDaysUsed: 0,
            extensionDaysApplied: 0,
            paidAmountPaise: effectivePaidPaise,
            outstandingAmountPaise: outstandingPaise,
            paymentStatus: effectivePaidPaise === 0 ? 'Pending' : outstandingPaise > 0 ? 'Partial' : 'Paid',
            renewalStatus: 'None',
            lastVisitDate: activationDate,
            notes,
            status,
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo Admin',
            updatedBy: 'Demo Admin',
          });

          await db.invoices.add({
            id: invId,
            refNumber: invRef,
            branchId,
            customerId: finalCustomerId,
            membershipId: memId,
            invoiceType: 'New Membership',
            invoiceDate: todayISO(),
            lines: [
              {
                id: newId(),
                itemType: 'membership',
                itemId: selectedPlan.id,
                name: `${selectedPlan.name} (${selectedPlan.durationMonths}M)`,
                qty: 1,
                unitPricePaise: pricePaise,
                discountPaise: discPaise,
                taxPct: 18,
                netTotalPaise: grandTotalPaise,
              },
            ],
            subtotalPaise: pricePaise,
            discountPaise: discPaise,
            taxPaise,
            grandTotalPaise,
            paidAmountPaise: effectivePaidPaise,
            outstandingPaise,
            status: effectivePaidPaise === 0 ? 'Issued' : outstandingPaise > 0 ? 'Partially Paid' : 'Paid',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo Admin',
            updatedBy: 'Demo Admin',
          });

          if (effectivePaidPaise > 0) {
            const payRef = await nextRef('PAY-2026');
            await db.customerPayments.add({
              id: newId(),
              refNumber: payRef,
              branchId,
              customerId: finalCustomerId,
              invoiceId: invId,
              membershipId: memId,
              amountPaise: effectivePaidPaise,
              paymentDate: todayISO(),
              method: paymentMethod,
              isAdvance: false,
              allocatedAmountPaise: effectivePaidPaise,
              txRef: `DEMO-${Date.now().toString().slice(-6)}`,
              receivedBy: 'Demo Admin',
              status: 'Recorded',
              createdAt: now,
              updatedAt: now,
              createdBy: 'Demo Admin',
              updatedBy: 'Demo Admin',
            });
          }

          if (status === 'Active' && selectedPlan.creditsIncluded > 0) {
            const crdRef = await nextRef('CRD-2026');
            await db.creditTransactions.add({
              id: newId(),
              refNumber: crdRef,
              branchId,
              membershipId: memId,
              customerId: finalCustomerId,
              serviceName: 'Initial Plan Credit Grant',
              txType: 'Issued',
              quantity: selectedPlan.creditsIncluded,
              balanceAfter: selectedPlan.creditsIncluded,
              issuedDate: activationDate,
              expiryDate,
              cycleKey: `${memId}-INIT`,
              status: 'Posted',
              createdAt: now,
              updatedAt: now,
              createdBy: 'System',
              updatedBy: 'System',
            });
          }

          await logActivity({
            branchId,
            demoUser: 'Super Administrator',
            module: 'Member Enrollment',
            actionType: 'Enroll',
            targetRef: memRef,
            summary: `Enrolled member in ${selectedPlan.name} (Invoice ${invRef})`,
          });

          toast.success(`Membership ${memRef} created!`);
          navigate(`/memberships/${memId}`);
        },
      );
    } catch (err: any) {
      toast.error(err?.message || 'Enrollment failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="New Membership Enrollment"
        description="5-step local enrollment wizard creating membership snapshot, invoice, payment, and service credits."
      />

      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {['1. Customer', '2. Plan', '3. Configuration', '4. Billing', '5. Activate'].map((lbl, idx) => (
          <button
            key={lbl}
            onClick={() => setStep(idx + 1)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap border ${
              step === idx + 1 ? 'bg-primary text-white border-primary' : 'bg-card border-border text-muted-foreground'
            }`}
          >
            {lbl}
          </button>
        ))}
      </div>

      <Card className="p-6 space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex gap-2">
              <Button variant={customerMode === 'existing' ? 'primary' : 'outline'} size="sm" onClick={() => setCustomerMode('existing')}>
                Existing Customer
              </Button>
              <Button variant={customerMode === 'new' ? 'primary' : 'outline'} size="sm" onClick={() => setCustomerMode('new')}>
                Create Fictional Customer
              </Button>
            </div>
            {customerMode === 'existing' ? (
              <Field label="Select Customer" required>
                <Select value={customerId || customers[0]?.id || ''} onChange={(e) => setCustomerId(e.target.value)}>
                  {customers.slice(0, 80).map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.refNumber} · {c.city})
                    </option>
                  ))}
                </Select>
              </Field>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <Field label="Fictional Customer Name" required>
                  <Input value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="e.g. Karthika Devi" />
                </Field>
                <Field label="Masked Phone (Last 4)">
                  <Input value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="e.g. 9840" />
                </Field>
              </div>
            )}
            <Field label="Home Branch" required>
              <Select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
                {branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </Select>
            </Field>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {plans.map((p) => {
              const active = (selectedPlan?.id || '') === p.id;
              return (
                <button
                  key={p.id}
                  onClick={() => setPlanId(p.id)}
                  className={`p-4 rounded-card border text-left transition-all ${
                    active ? 'border-primary bg-primary/5 ring-1 ring-primary' : 'border-border hover:border-primary/40'
                  }`}
                >
                  <div className="flex justify-between items-start">
                    <div className="font-heading text-sm font-semibold">{p.name}</div>
                    <span className="font-heading text-base font-semibold text-primary tabular-nums">{formatCurrency(p.pricePaise)}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{p.durationMonths} mo · {p.creditsIncluded} credits · {p.serviceDiscountPct}% disc</div>
                </button>
              );
            })}
          </div>
        )}

        {step === 3 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Activation Date" required>
              <Input type="date" value={activationDate} onChange={(e) => setActivationDate(e.target.value)} />
            </Field>
            <Field label="Computed Expiry Date">
              <Input value={formatDate(expiryDate)} disabled />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Enrollment Notes">
                <Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Optional internal demo note..." />
              </Field>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Approved Discount (₹)">
              <Input type="number" min={0} value={discountRupees} onChange={(e) => setDiscountRupees(Number(e.target.value))} />
            </Field>
            <Field label="Recorded Payment Now (₹)">
              <Input
                type="number"
                min={0}
                placeholder={String(Math.round(grandTotalPaise / 100))}
                value={paidNowRupees}
                onChange={(e) => setPaidNowRupees(e.target.value === '' ? '' : Number(e.target.value))}
              />
            </Field>
            <Field label="Payment Method (Local Demo)">
              <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as any)}>
                <option>UPI Recorded</option>
                <option>Cash Recorded</option>
                <option>Card Payment Recorded</option>
                <option>Bank Transfer Recorded</option>
              </Select>
            </Field>
            <div className="p-3.5 rounded-lg bg-secondary/60 text-xs space-y-1">
              <div className="flex justify-between"><span>Plan Price</span><span className="tabular-nums">{formatCurrency(pricePaise)}</span></div>
              <div className="flex justify-between"><span>Discount</span><span className="tabular-nums">- {formatCurrency(discPaise)}</span></div>
              <div className="flex justify-between"><span>Illustrative Tax (18%)</span><span className="tabular-nums">{formatCurrency(taxPaise)}</span></div>
              <div className="flex justify-between font-semibold text-sm pt-1 border-t border-border"><span>Grand Total</span><span className="tabular-nums">{formatCurrency(grandTotalPaise)}</span></div>
              <div className="flex justify-between text-warning"><span>Outstanding</span><span className="tabular-nums">{formatCurrency(outstandingPaise)}</span></div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-3 text-sm">
            <div className="p-4 rounded-lg bg-secondary/50 border border-border space-y-1.5">
              <div className="font-heading font-semibold text-base">{selectedPlan?.name}</div>
              <div className="text-xs text-muted-foreground">
                Activation: <strong>{formatDate(activationDate)}</strong> · Expiry: <strong>{formatDate(expiryDate)}</strong> · Credits: <strong>{selectedPlan?.creditsIncluded}</strong>
              </div>
              <div className="text-xs text-muted-foreground">
                Grand Total: <strong>{formatCurrency(grandTotalPaise)}</strong> · Paying Now: <strong>{formatCurrency(effectivePaidPaise)}</strong> · Outstanding: <strong>{formatCurrency(outstandingPaise)}</strong>
              </div>
              <div className="text-xs text-muted-foreground pt-1">
                {effectivePaidPaise === 0 && outstandingPaise > 0
                  ? 'Membership will be created in Pending Payment status until payment is recorded.'
                  : 'Membership will activate and issue initial service credit entitlements immediately.'}
              </div>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-border">
          <Button variant="outline" onClick={() => (step === 1 ? navigate('/memberships') : setStep(step - 1))}>
            {step === 1 ? 'Cancel' : 'Back'}
          </Button>
          {step < 5 ? (
            <Button onClick={() => setStep(step + 1)}>Continue →</Button>
          ) : (
            <Button onClick={handleEnroll} disabled={submitting}>
              {submitting ? 'Creating...' : 'Confirm Enrollment'}
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}

export function MembershipDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [tab, setTab] = useState('overview');
  const [freezeOpen, setFreezeOpen] = useState(false);
  const [freezeStart, setFreezeStart] = useState(todayISO());
  const [freezeEnd, setFreezeEnd] = useState(todayISO());

  const data = useLiveQuery(async () => {
    if (!id) return null;
    const mem = await db.memberships.get(id);
    if (!mem) return null;
    const [customer, branch, credits, freezes, renewals, beneficiaries, invoices] = await Promise.all([
      db.customers.get(mem.customerId),
      db.branches.get(mem.branchId),
      db.creditTransactions.where('membershipId').equals(id).toArray(),
      db.membershipFreezes.where('membershipId').equals(id).toArray(),
      db.membershipRenewals.where('membershipId').equals(id).toArray(),
      db.membershipBeneficiaries.where('membershipId').equals(id).toArray(),
      db.invoices.where('membershipId').equals(id).toArray(),
    ]);
    return { mem, customer, branch, credits, freezes, renewals, beneficiaries, invoices };
  }, [id]);

  if (!data) {
    return (
      <Card className="p-8 text-center">
        <p className="text-sm text-muted-foreground">Membership record not found.</p>
        <Button className="mt-3" onClick={() => navigate('/memberships')}>Back to Members</Button>
      </Card>
    );
  }

  const { mem, customer, branch, credits, freezes, renewals, beneficiaries, invoices } = data;

  const handleFreeze = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateFreezeRequest({
      freezeEligible: mem.planSnapshotFreezeEligible,
      maxFreezeDays: mem.planSnapshotMaxFreezeDays,
      freezeDaysUsed: mem.freezeDaysUsed,
      startDate: freezeStart,
      endDate: freezeEnd,
    });
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    const ext = applyFreezeExtensionOnce(mem.expiryDate, check.days, false);
    const now = new Date().toISOString();
    const frzRef = await nextRef('FRZ-2026');
    await db.transaction('rw', [db.membershipFreezes, db.memberships, db.activityLogs, db.sequenceCounters], async () => {
      await db.membershipFreezes.add({
        id: newId(),
        refNumber: frzRef,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        startDate: freezeStart,
        endDate: freezeEnd,
        freezeDays: check.days,
        reasonCategory: 'Travel',
        extensionApplied: true,
        requestedBy: 'Demo Admin',
        approvedBy: 'Super Administrator',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
      await db.memberships.update(mem.id, {
        status: 'Frozen',
        freezeDaysUsed: mem.freezeDaysUsed + check.days,
        extensionDaysApplied: mem.extensionDaysApplied + ext.appliedDays,
        expiryDate: ext.newExpiryISO,
        updatedAt: now,
      });
      await logActivity({
        branchId: mem.branchId,
        demoUser: 'Super Administrator',
        module: 'Membership Freeze',
        actionType: 'Freeze',
        targetRef: mem.refNumber,
        summary: `Froze membership for ${check.days} days and extended expiry to ${ext.newExpiryISO}`,
      });
    });
    toast.success(`Membership frozen for ${check.days} days`);
    setFreezeOpen(false);
  };

  return (
    <div className="space-y-5">
      <Card className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="ref-code text-xs px-2 py-0.5 rounded bg-secondary text-primary font-semibold">{mem.refNumber}</span>
            <StatusBadge status={mem.status} />
            <StatusBadge status={mem.paymentStatus} />
          </div>
          <h1 className="font-heading text-2xl font-semibold mt-2">{customer?.name || 'Member'}</h1>
          <p className="text-sm text-muted-foreground">
            {mem.planSnapshotName} · {branch?.name} · {formatDate(mem.activationDate)} → {formatDate(mem.expiryDate)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" onClick={() => setFreezeOpen(true)}>
            <Snowflake className="w-3.5 h-3.5" /> Freeze
          </Button>
          <Button variant="bronze" size="sm" onClick={() => navigate('/memberships/renewals')}>
            <RefreshCw className="w-3.5 h-3.5" /> Renew
          </Button>
          <Button size="sm" onClick={() => navigate('/memberships/cards')}>
            <CreditCard className="w-3.5 h-3.5" /> View Card
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard label="Available Credits" value={mem.availableCredits} tone="primary" />
        <KpiCard label="Redeemed Credits" value={mem.redeemedCredits} tone="success" />
        <KpiCard label="Paid Amount" value={formatCurrency(mem.paidAmountPaise)} tone="bronze" />
        <KpiCard label="Outstanding" value={formatCurrency(mem.outstandingAmountPaise)} tone={mem.outstandingAmountPaise > 0 ? 'warning' : 'success'} />
      </div>

      <Tabs
        active={tab}
        onChange={setTab}
        tabs={[
          { key: 'overview', label: 'Overview' },
          { key: 'credits', label: 'Credit Wallet', count: credits.length },
          { key: 'freezes', label: 'Freeze History', count: freezes.length },
          { key: 'renewals', label: 'Renewals', count: renewals.length },
          { key: 'invoices', label: 'Invoices', count: invoices.length },
          { key: 'beneficiaries', label: 'Beneficiaries', count: beneficiaries.length },
        ]}
      />

      {tab === 'overview' && (
        <Card className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          <div><div className="text-xs text-muted-foreground">Snapshot Price</div><div className="font-semibold">{formatCurrency(mem.planSnapshotPricePaise)}</div></div>
          <div><div className="text-xs text-muted-foreground">Service Discount</div><div className="font-semibold">{mem.planSnapshotServiceDiscountPct}%</div></div>
          <div><div className="text-xs text-muted-foreground">Retail Discount</div><div className="font-semibold">{mem.planSnapshotRetailDiscountPct}%</div></div>
          <div><div className="text-xs text-muted-foreground">Freeze Allowance</div><div className="font-semibold">{mem.freezeDaysUsed} / {mem.planSnapshotMaxFreezeDays} days used</div></div>
          <div><div className="text-xs text-muted-foreground">Extensions Applied</div><div className="font-semibold">{mem.extensionDaysApplied} days</div></div>
          <div><div className="text-xs text-muted-foreground">Carry Forward</div><div className="font-semibold">{mem.planSnapshotCarryForward ? 'Permitted' : 'Not Permitted'}</div></div>
        </Card>
      )}

      {tab === 'credits' && (
        <Card className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-secondary/60 border-b border-border uppercase text-muted-foreground">
              <tr><th className="px-4 py-2.5">Ref</th><th className="px-4 py-2.5">Type</th><th className="px-4 py-2.5">Service</th><th className="px-4 py-2.5">Qty</th><th className="px-4 py-2.5">Date</th></tr>
            </thead>
            <tbody>
              {credits.map((c) => (
                <tr key={c.id} className="border-b border-border/60">
                  <td className="px-4 py-2.5 ref-code">{c.refNumber}</td>
                  <td className="px-4 py-2.5"><StatusBadge status={c.txType} /></td>
                  <td className="px-4 py-2.5">{c.serviceName}</td>
                  <td className="px-4 py-2.5 tabular-nums font-semibold">{c.quantity}</td>
                  <td className="px-4 py-2.5">{formatDate(c.issuedDate)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {tab === 'freezes' && (
        <Card className="p-4 space-y-2">
          {freezes.length === 0 ? <p className="text-xs text-muted-foreground">No freeze periods recorded.</p> : freezes.map((f) => (
            <div key={f.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between items-center text-xs">
              <div><span className="ref-code font-medium mr-2">{f.refNumber}</span>{formatDate(f.startDate)} → {formatDate(f.endDate)} ({f.freezeDays} days)</div>
              <StatusBadge status={f.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'renewals' && (
        <Card className="p-4 space-y-2">
          {renewals.length === 0 ? <p className="text-xs text-muted-foreground">No renewal records yet.</p> : renewals.map((r) => (
            <div key={r.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between items-center text-xs">
              <div><span className="ref-code font-medium mr-2">{r.refNumber}</span>{formatCurrency(r.renewalAmountPaise)} · Start {formatDate(r.proposedStartDate)}</div>
              <StatusBadge status={r.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'invoices' && (
        <Card className="p-4 space-y-2">
          {invoices.map((inv) => (
            <div key={inv.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between items-center text-xs">
              <div><span className="ref-code font-medium mr-2">{inv.refNumber}</span>{inv.invoiceType} · {formatCurrency(inv.grandTotalPaise)}</div>
              <StatusBadge status={inv.status} />
            </div>
          ))}
        </Card>
      )}

      {tab === 'beneficiaries' && (
        <Card className="p-4 space-y-2">
          {beneficiaries.length === 0 ? <p className="text-xs text-muted-foreground">Single-member plan (no extra beneficiaries).</p> : beneficiaries.map((b) => (
            <div key={b.id} className="p-3 rounded-lg bg-secondary/50 flex justify-between items-center text-xs">
              <div><strong>{b.name}</strong> ({b.relationship}) · Used {b.usedCredits}/{b.allocatedCreditLimit} credits</div>
              <StatusBadge status={b.status} />
            </div>
          ))}
        </Card>
      )}

      <Modal open={freezeOpen} onClose={() => setFreezeOpen(false)} title="Freeze Membership" subtitle="Validates plan eligibility & remaining freeze allowance">
        <form onSubmit={handleFreeze} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start Date" required><Input type="date" value={freezeStart} onChange={(e) => setFreezeStart(e.target.value)} /></Field>
            <Field label="End Date" required><Input type="date" value={freezeEnd} onChange={(e) => setFreezeEnd(e.target.value)} /></Field>
          </div>
          <p className="text-xs text-muted-foreground">
            Remaining freeze allowance: <strong>{Math.max(0, mem.planSnapshotMaxFreezeDays - mem.freezeDaysUsed)} days</strong>.
            Approved freeze extends expiry exactly once.
          </p>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setFreezeOpen(false)}>Cancel</Button>
            <Button type="submit">Apply Freeze</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
