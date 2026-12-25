import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { type ColumnDef } from '@tanstack/react-table';
import QRCode from 'qrcode';
import { CheckCircle2, Printer, RefreshCw, Search, ShieldCheck, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { db, logActivity, nextRef } from '@/database/db';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { DataTable } from '@/components/ui/DataTable';
import { Button, Card, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import { formatCurrency, formatDate, newId, todayISO } from '@/utils/format';
import { applyCreditDelta, computeMembershipExpiry } from '@/domain/calculations';

export function RenewalsPage() {
  const { activeBranchId } = useAppStore();
  const data = useLiveQuery(async () => {
    const [renewals, customers, memberships, plans] = await Promise.all([
      db.membershipRenewals.toArray(),
      db.customers.toArray(),
      db.memberships.toArray(),
      db.membershipPlans.toArray(),
    ]);
    return { renewals, customers, memberships, plans };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const cMap = new Map(data.customers.map((c) => [c.id, c.name]));
    const pMap = new Map(data.plans.map((p) => [p.id, p.name]));
    return data.renewals
      .filter((r) => activeBranchId === 'all' || r.branchId === activeBranchId)
      .map((r) => ({
        ...r,
        customerName: cMap.get(r.customerId) || 'Member',
        planName: pMap.get(r.previousPlanId) || 'Plan',
      }));
  }, [data, activeBranchId]);

  const handleRenew = async (r: any) => {
    const mem = await db.memberships.get(r.membershipId);
    if (!mem) return;
    const newExpiry = computeMembershipExpiry(r.proposedStartDate, mem.planSnapshotDurationMonths);
    const now = new Date().toISOString();
    await db.transaction('rw', [db.membershipRenewals, db.memberships, db.activityLogs, db.sequenceCounters], async () => {
      await db.membershipRenewals.update(r.id, { status: 'Renewed', updatedAt: now });
      await db.memberships.update(mem.id, {
        status: 'Active',
        renewalStatus: 'Renewed',
        expiryDate: newExpiry,
        availableCredits: mem.availableCredits + (mem.planSnapshotCarryForward ? mem.totalCreditsIssued : 0),
        updatedAt: now,
      });
      await logActivity({
        branchId: mem.branchId,
        demoUser: 'Super Administrator',
        module: 'Renewals',
        actionType: 'Renew',
        targetRef: mem.refNumber,
        summary: `Renewed membership until ${newExpiry}`,
      });
    });
    toast.success(`Renewed ${mem.refNumber} until ${formatDate(newExpiry)}`);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Renewal ID', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'planName', header: 'Plan' },
    { accessorKey: 'expiryDate', header: 'Expiry', cell: ({ getValue }) => formatDate(String(getValue())) },
    { accessorKey: 'carryForwardCredits', header: 'Carry Credits' },
    { accessorKey: 'renewalAmountPaise', header: 'Amount', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status !== 'Renewed' ? (
          <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); handleRenew(row.original); }}>
            <RefreshCw className="w-3 h-3" /> Renew
          </Button>
        ) : (
          <span className="text-xs text-success">Done</span>
        ),
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Membership Renewal CRM" description="Track expiring terms, carry-forward policies, and one-click demo renewals." />
      <DataTable data={rows} columns={columns} title="Membership Renewals" exportFilename="poeage-renewals" />
    </div>
  );
}

export function PlanChangesPage() {
  const data = useLiveQuery(async () => {
    const [changes, customers, plans] = await Promise.all([
      db.membershipChanges.toArray(),
      db.customers.toArray(),
      db.membershipPlans.toArray(),
    ]);
    return { changes, customers, plans };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const cMap = new Map(data.customers.map((c) => [c.id, c.name]));
    const pMap = new Map(data.plans.map((p) => [p.id, p.name]));
    return data.changes.map((c) => ({
      ...c,
      customerName: cMap.get(c.customerId) || 'Member',
      fromPlan: pMap.get(c.fromPlanId) || '—',
      toPlan: pMap.get(c.toPlanId) || '—',
    }));
  }, [data]);

  const approve = async (row: any) => {
    await db.membershipChanges.update(row.id, { status: 'Approved', approvedBy: 'Super Administrator' });
    toast.success(`Approved ${row.refNumber}`);
  };

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'changeType', header: 'Change Type' },
    { accessorKey: 'fromPlan', header: 'From Plan' },
    { accessorKey: 'toPlan', header: 'To Plan' },
    { accessorKey: 'adjustmentPaise', header: 'Adjustment', cell: ({ getValue }) => <span className="tabular-nums font-medium">{formatCurrency(Number(getValue()))}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) =>
        row.original.status === 'Requested' ? (
          <Button size="sm" variant="outline" onClick={() => approve(row.original)}>Approve</Button>
        ) : null,
    },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Upgrades & Downgrades" description="Transparent plan change approvals preserving previous membership snapshots." />
      <DataTable data={rows} columns={columns} title="Plan Changes" exportFilename="poeage-plan-changes" />
    </div>
  );
}

export function MembershipCardTile({ mem, customerName, branchName }: { mem: any; customerName: string; branchName: string }) {
  const [qr, setQr] = useState('');
  useEffect(() => {
    QRCode.toDataURL(`POEAGE-DEMO:${mem.refNumber}`, { width: 120, margin: 1 }).then(setQr).catch(() => {});
  }, [mem.refNumber]);

  return (
    <div className="rounded-xl p-5 bg-gradient-to-br from-[#192E29] via-[#24594D] to-[#17463F] text-white shadow-elevated flex flex-col justify-between min-h-[210px] border border-[#C6A574]/40 relative overflow-hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 bg-white rounded-lg p-1 flex items-center justify-center">
            <img src={BRAND.logoUrl} alt="Logo" className="w-full h-full object-contain" />
          </div>
          <div>
            <div className="font-heading text-xs font-semibold tracking-wider text-[#E6F4ED]">Poeage SALON CLUB</div>
            <div className="text-[10.5px] text-[#C6A574]">{mem.planSnapshotName}</div>
          </div>
        </div>
        <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-white/15 border border-white/20">
          {mem.status}
        </span>
      </div>

      <div className="mt-5 flex items-end justify-between gap-3">
        <div>
          <div className="font-heading text-base font-semibold tracking-tight">{customerName}</div>
          <div className="ref-code text-xs text-[#C6A574] mt-0.5">{mem.refNumber}</div>
          <div className="text-[10.5px] text-white/75 mt-2">
            {branchName} · Valid {formatDate(mem.activationDate)} – {formatDate(mem.expiryDate)}
          </div>
        </div>
        {qr && (
          <div className="bg-white p-1.5 rounded-lg shrink-0">
            <img src={qr} alt={`QR ${mem.refNumber}`} className="w-14 h-14" />
          </div>
        )}
      </div>
    </div>
  );
}

export function MembershipCardsPage() {
  const data = useLiveQuery(async () => {
    const [memberships, customers, branches] = await Promise.all([
      db.memberships.where('status').equals('Active').limit(12).toArray(),
      db.customers.toArray(),
      db.branches.toArray(),
    ]);
    return { memberships, customers, branches };
  }, []);

  if (!data) return null;
  const cMap = new Map(data.customers.map((c) => [c.id, c.name]));
  const bMap = new Map(data.branches.map((b) => [b.id, b.city]));

  return (
    <div className="space-y-5">
      <PageHeader
        title="Digital Membership Cards"
        description="Printable member club cards with local demo QR references (no personal contact data stored in QR)."
        actions={
          <Button variant="outline" onClick={() => window.print()} className="no-print">
            <Printer className="w-4 h-4" /> Print Cards
          </Button>
        }
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 print-area">
        {data.memberships.map((m) => (
          <MembershipCardTile
            key={m.id}
            mem={m}
            customerName={cMap.get(m.customerId) || 'Member'}
            branchName={bMap.get(m.branchId) || 'Poeage Salon'}
          />
        ))}
      </div>
    </div>
  );
}

export function MemberCheckInPage() {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const data = useLiveQuery(async () => {
    const [memberships, customers, checkIns] = await Promise.all([
      db.memberships.toArray(),
      db.customers.toArray(),
      db.memberCheckIns.orderBy('checkInTime').reverse().limit(15).toArray(),
    ]);
    return { memberships, customers, checkIns };
  }, []);

  const matches = useMemo(() => {
    if (!data) return [];
    const cMap = new Map(data.customers.map((c) => [c.id, c]));
    const term = query.trim().toLowerCase();
    return data.memberships
      .map((m) => ({ ...m, customer: cMap.get(m.customerId) }))
      .filter((m) => !term || m.refNumber.toLowerCase().includes(term) || (m.customer?.name || '').toLowerCase().includes(term) || (m.customer?.phoneMasked || '').includes(term))
      .slice(0, 10);
  }, [data, query]);

  const selected = matches.find((m) => m.id === selectedId) || matches[0];

  const handleCheckIn = async () => {
    if (!selected) return;
    if (selected.status !== 'Active') {
      toast.error(`Cannot check in with status: ${selected.status}`);
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await nextRef('CHK-2026');
    await db.memberCheckIns.add({
      id: newId(),
      refNumber,
      branchId: selected.branchId,
      membershipId: selected.id,
      customerId: selected.customerId,
      checkInTime: now,
      serviceRequested: 'Club Visit Check-In',
      status: 'Checked In',
      createdAt: now,
      updatedAt: now,
      createdBy: 'Reception Demo',
      updatedBy: 'Reception Demo',
    });
    await db.memberships.update(selected.id, { lastVisitDate: todayISO() });
    toast.success(`Checked in ${selected.customer?.name || selected.refNumber}`);
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Member Check-In" description="Fast local lookup by membership ID, customer name, or masked phone." />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <Card className="p-4 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
            <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="MEM-2026-0001 or name..." className="pl-9" />
          </div>
          <div className="divide-y divide-border/60 max-h-96 overflow-y-auto">
            {matches.map((m) => (
              <button
                key={m.id}
                onClick={() => setSelectedId(m.id)}
                className={`w-full py-2.5 px-2 text-left flex justify-between items-center rounded ${selected?.id === m.id ? 'bg-secondary' : 'hover:bg-secondary/50'}`}
              >
                <div>
                  <div className="text-sm font-medium">{m.customer?.name || 'Member'}</div>
                  <div className="text-[11px] ref-code text-muted-foreground">{m.refNumber}</div>
                </div>
                <StatusBadge status={m.status} />
              </button>
            ))}
          </div>
        </Card>

        <Card className="p-5 xl:col-span-2 space-y-4">
          {selected ? (
            <>
              <div className="flex items-start justify-between flex-wrap gap-2">
                <div>
                  <h2 className="font-heading text-xl font-semibold">{selected.customer?.name}</h2>
                  <p className="text-xs text-muted-foreground">{selected.refNumber} · {selected.planSnapshotName}</p>
                </div>
                <StatusBadge status={selected.status} />
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-lg bg-secondary/60"><div className="text-muted-foreground">Expiry</div><div className="font-semibold mt-0.5">{formatDate(selected.expiryDate)}</div></div>
                <div className="p-3 rounded-lg bg-secondary/60"><div className="text-muted-foreground">Available Credits</div><div className="font-semibold mt-0.5 text-primary text-base">{selected.availableCredits}</div></div>
                <div className="p-3 rounded-lg bg-secondary/60"><div className="text-muted-foreground">Service Disc.</div><div className="font-semibold mt-0.5">{selected.planSnapshotServiceDiscountPct}%</div></div>
                <div className="p-3 rounded-lg bg-secondary/60"><div className="text-muted-foreground">Outstanding</div><div className="font-semibold mt-0.5">{formatCurrency(selected.outstandingAmountPaise)}</div></div>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button onClick={handleCheckIn}><CheckCircle2 className="w-4 h-4" /> Record Arrival</Button>
                <Button variant="outline" onClick={() => navigate(`/memberships/${selected.id}`)}>Open Profile</Button>
                <Button variant="outline" onClick={() => navigate('/billing/pos')}>Open in POS</Button>
              </div>
              <div className="pt-4 border-t border-border">
                <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Recent Check-Ins</h3>
                <div className="space-y-1.5 max-h-48 overflow-y-auto">
                  {(data?.checkIns || []).slice(0, 8).map((c) => (
                    <div key={c.id} className="text-xs flex justify-between py-1 border-b border-border/40">
                      <span><span className="ref-code mr-2">{c.refNumber}</span>{c.serviceRequested}</span>
                      <StatusBadge status={c.status} />
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Select a member from the list to check in.</p>
          )}
        </Card>
      </div>
    </div>
  );
}

export function CreditWalletsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const [action, setAction] = useState<'reserve' | 'redeem' | 'restore' | 'issue'>('redeem');
  const [memId, setMemId] = useState('');
  const [qty, setQty] = useState(1);

  const data = useLiveQuery(async () => {
    const [txs, memberships, customers] = await Promise.all([
      db.creditTransactions.orderBy('createdAt').reverse().toArray(),
      db.memberships.toArray(),
      db.customers.toArray(),
    ]);
    return { txs, memberships, customers };
  }, []);

  const rows = useMemo(() => {
    if (!data) return [];
    const cMap = new Map(data.customers.map((c) => [c.id, c.name]));
    return data.txs.map((t) => ({ ...t, customerName: cMap.get(t.customerId) || 'Member' }));
  }, [data]);

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = data?.memberships.find((m) => m.id === (memId || data.memberships[0]?.id));
    if (!target) return;
    if (action !== 'issue' && target.status !== 'Active') {
      toast.error(`Cannot ${action} credits on a ${target.status} membership.`);
      return;
    }
    const res = applyCreditDelta(target.availableCredits, target.reservedCredits, target.redeemedCredits, action, Number(qty));
    if (!res.valid) {
      toast.error(res.error);
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await nextRef('CRD-2026');
    const txType = action === 'reserve' ? 'Reserved' : action === 'redeem' ? 'Redeemed' : action === 'restore' ? 'Restored' : 'Issued';
    await db.transaction('rw', [db.memberships, db.creditTransactions, db.sequenceCounters], async () => {
      await db.memberships.update(target.id, {
        availableCredits: res.available,
        reservedCredits: res.reserved,
        redeemedCredits: res.redeemed,
        updatedAt: now,
      });
      await db.creditTransactions.add({
        id: newId(),
        refNumber,
        branchId: target.branchId,
        membershipId: target.id,
        customerId: target.customerId,
        serviceName: `Manual Wallet ${txType} (Demo)`,
        txType,
        quantity: Number(qty),
        balanceAfter: res.available,
        issuedDate: todayISO(),
        expiryDate: target.expiryDate,
        status: 'Posted',
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo Admin',
        updatedBy: 'Demo Admin',
      });
    });
    toast.success(`${txType} ${qty} credit(s). New balance: ${res.available}`);
    setModalOpen(false);
  };

  const totalAvail = (data?.memberships || []).reduce((s, m) => s + m.availableCredits, 0);
  const totalRes = (data?.memberships || []).reduce((s, m) => s + m.reservedCredits, 0);
  const totalRed = (data?.memberships || []).reduce((s, m) => s + m.redeemedCredits, 0);

  const columns: ColumnDef<any>[] = [
    { accessorKey: 'refNumber', header: 'Tx Ref', cell: ({ getValue }) => <span className="ref-code text-xs">{String(getValue())}</span> },
    { accessorKey: 'customerName', header: 'Member' },
    { accessorKey: 'txType', header: 'Type', cell: ({ getValue }) => <StatusBadge status={String(getValue())} /> },
    { accessorKey: 'serviceName', header: 'Service / Benefit' },
    { accessorKey: 'quantity', header: 'Qty', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'balanceAfter', header: 'Balance After', cell: ({ getValue }) => <span className="tabular-nums">{String(getValue())}</span> },
    { accessorKey: 'issuedDate', header: 'Date', cell: ({ getValue }) => formatDate(String(getValue())) },
  ];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Service Credit Wallets"
        description="Auditable credit ledger preventing negative balances, duplicate redemptions, and expired usage."
        actions={<Button onClick={() => setModalOpen(true)}><Wallet className="w-4 h-4" /> Record Credit Action</Button>}
      />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <KpiCard label="Total Available Credits" value={totalAvail} icon={<Wallet className="w-4 h-4" />} tone="primary" />
        <KpiCard label="Reserved Credits" value={totalRes} icon={<ShieldCheck className="w-4 h-4" />} tone="info" />
        <KpiCard label="Total Redeemed Credits" value={totalRed} icon={<CheckCircle2 className="w-4 h-4" />} tone="success" />
      </div>
      <DataTable data={rows} columns={columns} title="Service Credit Ledger" exportFilename="poeage-credit-ledger" />

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Record Service Credit Transaction">
        <form onSubmit={handleApply} className="space-y-3.5">
          <Field label="Membership">
            <Select value={memId || data?.memberships[0]?.id || ''} onChange={(e) => setMemId(e.target.value)}>
              {(data?.memberships || []).slice(0, 60).map((m) => (
                <option key={m.id} value={m.id}>{m.refNumber} — {m.planSnapshotName} (Avail: {m.availableCredits}, {m.status})</option>
              ))}
            </Select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Action">
              <Select value={action} onChange={(e) => setAction(e.target.value as any)}>
                <option value="redeem">Redeem</option>
                <option value="reserve">Reserve</option>
                <option value="restore">Restore</option>
                <option value="issue">Issue</option>
              </Select>
            </Field>
            <Field label="Quantity">
              <Input type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit">Post Transaction</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
