import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { CheckCircle2, FileDown, Plus, RotateCcw, Undo2 } from 'lucide-react';
import { db } from '@/database/db';
import { CAMPAIGN_CATEGORIES, DONATION_TYPES, PAYMENT_METHODS, TN_DISTRICTS } from '@/constants/ngo';
import { formatINR, toPaise } from '@/utils/currency';
import { formatDate, getFinancialYear, makeRef, uuid } from '@/utils/format';
import {
  calcCampaignProgress,
  calcPledgeRemaining,
  confirmDonationWithReceipt,
  refundDonation,
} from '@/services/business.service';
import { downloadDonationReceiptPdf } from '@/services/export.service';
import { DataTable } from '@/components/tables/DataTable';
import {
  Button,
  Card,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from '@/components/common/ui';
import type { Campaign, Donation, DonationReceipt, PaymentMethod } from '@/types/models';

export function DonationsPage() {
  const donations = useLiveQuery(() => db.donations.orderBy('donationDate').reverse().toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const campaigns = useLiveQuery(() => db.campaigns.toArray(), [], []);
  const funds = useLiveQuery(() => db.funds.toArray(), [], []);
  const orgs = useLiveQuery(() => db.organizations.toArray(), [], []);
  const receipts = useLiveQuery(() => db.donationReceipts.toArray(), [], []);

  const donorMap = useMemo(() => new Map(donors.map((d) => [d.id, d.name])), [donors]);
  const fundMap = useMemo(() => new Map(funds.map((f) => [f.id, f.name])), [funds]);
  const receiptMap = useMemo(() => new Map(receipts.map((r) => [r.id, r])), [receipts]);

  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    donorId: '',
    amountRupees: '5000',
    donationDate: new Date().toISOString().slice(0, 10),
    type: 'General Donation' as Donation['type'],
    campaignId: '',
    fundId: 'fund-001',
    paymentMethod: 'UPI' as PaymentMethod,
    transactionRef: '',
    confirmNow: true,
  });

  const handleRecord = async (e: React.FormEvent) => {
    e.preventDefault();
    const donorId = form.donorId || donors[0]?.id;
    const rupees = Number(form.amountRupees);
    if (!donorId || !Number.isFinite(rupees) || rupees <= 0) {
      toast.error('Please select a donor and enter a valid positive amount.');
      return;
    }
    const id = uuid();
    const now = new Date().toISOString();
    const camp = campaigns.find((c) => c.id === form.campaignId);
    const donation: Donation = {
      id,
      ref: makeRef('DON', donations.length + 1, 4),
      donorId,
      donationDate: form.donationDate,
      financialYear: getFinancialYear(form.donationDate),
      amountPaise: toPaise(rupees),
      currency: 'INR',
      type: form.type,
      campaignId: form.campaignId || undefined,
      programId: camp?.programId,
      fundId: camp?.fundId || form.fundId || 'fund-001',
      purpose: camp ? camp.name : 'General Welfare Support',
      isRestricted: (camp?.fundId || form.fundId) !== 'fund-001',
      paymentMethod: form.paymentMethod,
      transactionRef: form.transactionRef || `DEMO-${Date.now().toString().slice(-6)}`,
      anonymous: form.type === 'Anonymous Donation',
      acknowledgementPreference: 'Email PDF',
      status: 'Pending Confirmation',
      receiptStatus: 'None',
      branchId: 'br-001',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    };
    await db.donations.put(donation);
    if (form.confirmNow) {
      const rcp = await confirmDonationWithReceipt(id);
      toast.success(`Donation ${donation.ref} confirmed & receipt ${rcp.receiptNumber} issued!`);
    } else {
      toast.success(`Donation ${donation.ref} saved as Pending Confirmation.`);
    }
    setModalOpen(false);
  };

  const handleConfirm = async (d: Donation) => {
    try {
      const rcp = await confirmDonationWithReceipt(d.id);
      toast.success(`Confirmed! Receipt ${rcp.receiptNumber} issued.`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const handleRefund = async (d: Donation) => {
    try {
      await refundDonation(d.id, 'Demo refund reversal requested');
      toast.success(`Refund recorded for ${d.ref}. Fund balance reversed.`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="All Donations"
        subtitle="Only Confirmed donations affect received income & fund balances. Refunds reverse without deleting history."
        actions={
          <Button onClick={() => setModalOpen(true)}>
            <Plus className="h-4 w-4" />
            Record Donation
          </Button>
        }
      />

      <DataTable
        data={donations.filter((d) => !d.archived)}
        searchPlaceholder="Search ref, donor, transaction ref, purpose..."
        exportTitle="Donations Register"
        exportHeaders={['Ref', 'Date', 'Donor', 'Type', 'Fund', 'Amount', 'Method', 'Status']}
        exportRow={(d) => [
          d.ref,
          d.donationDate,
          d.anonymous ? 'Anonymous Donor' : donorMap.get(d.donorId) ?? 'Donor',
          d.type,
          fundMap.get(d.fundId) ?? d.fundId,
          formatINR(d.amountPaise),
          d.paymentMethod,
          d.status,
        ]}
        filters={[
          {
            id: 'status',
            label: 'Status',
            accessor: (r) => r.status,
            options: ['Confirmed', 'Pending Confirmation', 'Cancelled', 'Refunded', 'Failed'],
          },
          {
            id: 'method',
            label: 'Method',
            accessor: (r) => r.paymentMethod,
            options: [...PAYMENT_METHODS],
          },
        ]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold">{String(getValue())}</span> },
          { accessorKey: 'donationDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
          {
            id: 'donor',
            header: 'Donor',
            accessorFn: (r) => (r.anonymous ? 'Anonymous Donor' : donorMap.get(r.donorId) ?? 'Donor'),
          },
          { accessorKey: 'purpose', header: 'Campaign / Purpose', cell: ({ getValue }) => <span className="max-w-[200px] truncate block">{String(getValue())}</span> },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'paymentMethod', header: 'Method' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'actions',
            header: 'Actions',
            enableSorting: false,
            cell: ({ row }) => {
              const d = row.original;
              const rcp = d.receiptId ? receiptMap.get(d.receiptId) : undefined;
              return (
                <div className="flex items-center gap-1">
                  {d.status === 'Pending Confirmation' && (
                    <Button variant="ghost" size="icon" title="Confirm & Issue Receipt" onClick={() => handleConfirm(d)}>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    </Button>
                  )}
                  {rcp && (
                    <Button variant="ghost" size="icon" title="Download PDF Receipt" onClick={() => downloadDonationReceiptPdf(rcp, orgs[0])}>
                      <FileDown className="h-4 w-4 text-sky-600" />
                    </Button>
                  )}
                  {d.status === 'Confirmed' && (
                    <Button variant="ghost" size="icon" title="Record Refund Reversal" onClick={() => handleRefund(d)}>
                      <Undo2 className="h-4 w-4 text-rose-500" />
                    </Button>
                  )}
                </div>
              );
            },
          },
        ]}
      />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Donation (Simulated)" description="No real payment collection. Local IndexedDB transaction only.">
        <form onSubmit={handleRecord} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label required>Donor</Label>
            <Select value={form.donorId} onChange={(e) => setForm({ ...form, donorId: e.target.value })}>
              {donors.slice(0, 60).map((d) => <option key={d.id} value={d.id}>{d.name} ({d.ref})</option>)}
            </Select>
          </div>
          <div>
            <Label required>Amount (INR)</Label>
            <Input type="number" min="1" value={form.amountRupees} onChange={(e) => setForm({ ...form, amountRupees: e.target.value })} required />
          </div>
          <div>
            <Label required>Donation Date</Label>
            <Input type="date" value={form.donationDate} onChange={(e) => setForm({ ...form, donationDate: e.target.value })} required />
          </div>
          <div>
            <Label>Donation Type</Label>
            <Select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as Donation['type'] })}>
              {DONATION_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          </div>
          <div>
            <Label>Payment Method</Label>
            <Select value={form.paymentMethod} onChange={(e) => setForm({ ...form, paymentMethod: e.target.value as PaymentMethod })}>
              {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
            </Select>
          </div>
          <div>
            <Label>Campaign (optional)</Label>
            <Select value={form.campaignId} onChange={(e) => setForm({ ...form, campaignId: e.target.value })}>
              <option value="">General / Unassigned</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Designated Fund</Label>
            <Select value={form.fundId} onChange={(e) => setForm({ ...form, fundId: e.target.value })}>
              {funds.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
            </Select>
          </div>
          <div>
            <Label>Transaction Reference</Label>
            <Input value={form.transactionRef} onChange={(e) => setForm({ ...form, transactionRef: e.target.value })} placeholder="UPI/NEFT Ref" />
          </div>
          <div className="flex items-end">
            <label className="flex items-center gap-2 text-xs font-medium">
              <input type="checkbox" checked={form.confirmNow} onChange={(e) => setForm({ ...form, confirmNow: e.target.checked })} />
              Confirm immediately & issue receipt
            </label>
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Save Donation</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ReceiptsPage() {
  const receipts = useLiveQuery(() => db.donationReceipts.orderBy('issuedDate').reverse().toArray(), [], []);
  const orgs = useLiveQuery(() => db.organizations.toArray(), [], []);
  return (
    <div className="space-y-4">
      <PageHeader
        title="Donation Receipts"
        subtitle="Financial-year sequenced acknowledgement receipts with DEMO watermark (not valid for 80G tax claim)"
      />
      <DataTable<DonationReceipt>
        data={receipts}
        exportTitle="Donation Receipts"
        exportHeaders={['Receipt No', 'Date', 'Donor', 'Amount', 'FY', 'Status']}
        exportRow={(r) => [r.receiptNumber, r.issuedDate, r.donorNameSnapshot, formatINR(r.amountPaise), r.financialYear, r.status]}
        columns={[
          { accessorKey: 'receiptNumber', header: 'Receipt No', cell: ({ getValue }) => <span className="font-mono text-xs font-semibold">{String(getValue())}</span> },
          { accessorKey: 'issuedDate', header: 'Issued', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'donorNameSnapshot', header: 'Donor Snapshot' },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'financialYear', header: 'FY' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'pdf',
            header: 'PDF',
            enableSorting: false,
            cell: ({ row }) => (
              <Button variant="outline" size="sm" onClick={() => downloadDonationReceiptPdf(row.original, orgs[0])}>
                <FileDown className="h-3.5 w-3.5" />
                PDF
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function CampaignsPage() {
  const campaigns = useLiveQuery(() => db.campaigns.filter((c) => !c.archived).toArray(), [], []);
  const donations = useLiveQuery(() => db.donations.toArray(), [], []);
  const refunds = useLiveQuery(() => db.donationRefunds.toArray(), [], []);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    name: '',
    category: 'Education' as Campaign['category'],
    targetRupees: '500000',
    district: 'Coimbatore',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date(Date.now() + 90 * 86400000).toISOString().slice(0, 10),
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const now = new Date().toISOString();
    await db.campaigns.put({
      id: uuid(),
      ref: makeRef('CMP', campaigns.length + 1, 3),
      name: form.name,
      category: form.category,
      description: `Fundraising drive for ${form.name}`,
      objectives: 'Mobilize community support with transparent tracking.',
      targetAmountPaise: toPaise(Number(form.targetRupees) || 100000),
      startDate: form.startDate,
      endDate: form.endDate,
      targetBeneficiaries: 150,
      geographicArea: `${form.district} District`,
      district: form.district,
      managerId: 'emp-005',
      fundId: 'fund-001',
      branchId: 'br-001',
      status: 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-001',
      updatedBy: 'emp-001',
      archived: false,
      version: 1,
    });
    toast.success(`Campaign "${form.name}" created.`);
    setModalOpen(false);
    setForm({ ...form, name: '' });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fundraising Campaigns"
        subtitle="Progress calculated dynamically as (Confirmed Donations − Refunds) ÷ Target"
        actions={<Button onClick={() => setModalOpen(true)}><Plus className="h-4 w-4" />Create Campaign</Button>}
      />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {campaigns.map((c) => {
          const confirmed = donations
            .filter((d) => !d.archived && d.campaignId === c.id && d.status === 'Confirmed')
            .reduce((acc, d) => acc + d.amountPaise, 0);
          const refAmt = refunds
            .filter((r) => donations.find((d) => d.id === r.donationId)?.campaignId === c.id)
            .reduce((acc, r) => acc + r.amountPaise, 0);
          const prog = calcCampaignProgress(confirmed, refAmt, c.targetAmountPaise);
          return (
            <Card key={c.id} className="flex flex-col p-4">
              <div className="flex items-start justify-between gap-2">
                <span className="font-mono text-[11px] text-[var(--text-secondary)]">{c.ref} • {c.category}</span>
                <StatusBadge status={c.status} />
              </div>
              <h3 className="mt-2 font-heading text-base font-bold text-[var(--text-primary)]">{c.name}</h3>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">{c.district} • Ends {formatDate(c.endDate)}</p>
              <div className="mt-4">
                <div className="flex justify-between text-xs font-semibold tabular-nums">
                  <span className="text-[#166534] dark:text-emerald-400">{formatINR(prog.netRaisedPaise)} raised</span>
                  <span>{prog.percent}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-[var(--surface-elevated)]">
                  <div className="h-full rounded-full bg-[#166534] dark:bg-emerald-500" style={{ width: `${Math.min(100, prog.percent)}%` }} />
                </div>
                <div className="mt-1 flex justify-between text-[11px] text-[var(--text-secondary)] tabular-nums">
                  <span>Target: {formatINR(c.targetAmountPaise)}</span>
                  <span>Remaining: {formatINR(prog.remainingPaise)}</span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Create Fundraising Campaign">
        <form onSubmit={handleCreate} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label required>Campaign Name</Label>
            <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
          </div>
          <div>
            <Label>Category</Label>
            <Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Campaign['category'] })}>
              {CAMPAIGN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <div>
            <Label required>Target Amount (INR)</Label>
            <Input type="number" min="100" value={form.targetRupees} onChange={(e) => setForm({ ...form, targetRupees: e.target.value })} required />
          </div>
          <div>
            <Label>District</Label>
            <Select value={form.district} onChange={(e) => setForm({ ...form, district: e.target.value })}>
              {TN_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
            </Select>
          </div>
          <div>
            <Label>End Date</Label>
            <Input type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} />
          </div>
          <div className="flex justify-end gap-2 sm:col-span-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Create Campaign</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function RecurringDonationsPage() {
  const rows = useLiveQuery(() => db.recurringDonations.filter((r) => !r.archived).toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const donorMap = useMemo(() => new Map(donors.map((d) => [d.id, d.name])), [donors]);

  const toggleStatus = async (id: string, current: string) => {
    const next = current === 'Active' ? 'Paused' : 'Active';
    await db.recurringDonations.update(id, { status: next, updatedAt: new Date().toISOString() });
    toast.success(`Schedule updated to ${next}.`);
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Recurring Donations" subtitle="Scheduled pledges with duplicate-instalment prevention (no automatic bank debits)" />
      <DataTable
        data={rows}
        exportTitle="Recurring Donations"
        exportHeaders={['Ref', 'Donor', 'Amount', 'Frequency', 'Next Expected', 'Status']}
        exportRow={(r) => [r.ref, donorMap.get(r.donorId) ?? 'Donor', formatINR(r.amountPaise), r.frequency, r.nextExpectedDate, r.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'donor', header: 'Donor', accessorFn: (r) => donorMap.get(r.donorId) ?? 'Donor' },
          { accessorKey: 'amountPaise', header: 'Amount', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'frequency', header: 'Frequency' },
          { accessorKey: 'nextExpectedDate', header: 'Next Expected', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
          {
            id: 'toggle',
            header: 'Action',
            enableSorting: false,
            cell: ({ row }) => (
              <Button variant="outline" size="sm" onClick={() => toggleStatus(row.original.id, row.original.status)}>
                <RotateCcw className="h-3 w-3" />
                {row.original.status === 'Active' ? 'Pause' : 'Resume'}
              </Button>
            ),
          },
        ]}
      />
    </div>
  );
}

export function PledgesPage() {
  const pledges = useLiveQuery(() => db.donationPledges.filter((p) => !p.archived).toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const donorMap = useMemo(() => new Map(donors.map((d) => [d.id, d.name])), [donors]);

  return (
    <div className="space-y-4">
      <PageHeader title="Donation Pledges" subtitle="Commitments tracked separately from confirmed cash receipts" />
      <DataTable
        data={pledges}
        exportTitle="Donation Pledges"
        exportHeaders={['Ref', 'Donor', 'Pledged', 'Fulfilled', 'Remaining', 'Expected Date', 'Status']}
        exportRow={(p) => [
          p.ref,
          donorMap.get(p.donorId) ?? 'Donor',
          formatINR(p.pledgedAmountPaise),
          formatINR(p.fulfilledAmountPaise),
          formatINR(calcPledgeRemaining(p)),
          p.expectedPaymentDate,
          p.status,
        ]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'donor', header: 'Donor', accessorFn: (p) => donorMap.get(p.donorId) ?? 'Donor' },
          { accessorKey: 'pledgedAmountPaise', header: 'Pledged', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'fulfilledAmountPaise', header: 'Fulfilled', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { id: 'rem', header: 'Remaining', accessorFn: (p) => calcPledgeRemaining(p), cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'expectedPaymentDate', header: 'Expected', cell: ({ getValue }) => formatDate(String(getValue())) },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}

export function InKindDonationsPage() {
  const rows = useLiveQuery(() => db.inKindDonations.filter((i) => !i.archived).toArray(), [], []);
  const donors = useLiveQuery(() => db.donors.toArray(), [], []);
  const donorMap = useMemo(() => new Map(donors.map((d) => [d.id, d.name])), [donors]);

  return (
    <div className="space-y-4">
      <PageHeader title="In-Kind Donations" subtitle="Non-cash goods tracked separately from available cash balances" />
      <DataTable
        data={rows}
        exportTitle="In-Kind Donations"
        exportHeaders={['Ref', 'Donor', 'Item', 'Qty', 'Est. Value', 'Condition', 'Status']}
        exportRow={(r) => [r.ref, donorMap.get(r.donorId) ?? 'Donor', r.itemName, `${r.quantity} ${r.unit}`, formatINR(r.estimatedValuePaise), r.condition, r.status]}
        columns={[
          { accessorKey: 'ref', header: 'Ref', cell: ({ getValue }) => <span className="font-mono text-xs">{String(getValue())}</span> },
          { id: 'donor', header: 'Donor', accessorFn: (r) => donorMap.get(r.donorId) ?? 'Donor' },
          { accessorKey: 'itemName', header: 'Item' },
          { accessorKey: 'quantity', header: 'Qty', cell: ({ row }) => `${row.original.quantity} ${row.original.unit}` },
          { accessorKey: 'estimatedValuePaise', header: 'Est. Value', cell: ({ getValue }) => <span className="tabular-nums">{formatINR(Number(getValue()))}</span> },
          { accessorKey: 'condition', header: 'Condition' },
          { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
        ]}
      />
    </div>
  );
}
