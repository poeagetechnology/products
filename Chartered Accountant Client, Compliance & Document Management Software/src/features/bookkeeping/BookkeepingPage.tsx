import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { computeTrialBalance, validateJournalLines } from '@/services/calculation.service';
import { usePreferenceStore } from '@/stores/preference.store';
import type { JournalLine } from '@/types/models';
import { formatDate, formatINR, generateId, todayISO } from '@/utils/format';

export function BookkeepingPage({ defaultTab = 'assignments', title = 'Bookkeeping & Accounting' }: { defaultTab?: 'assignments' | 'journals' | 'trial-balance' | 'bank-recon'; title?: string }) {
  const { financialYear } = usePreferenceStore();
  const [tab, setTab] = useState(defaultTab);
  const [jvOpen, setJvOpen] = useState(false);

  const assignments = useLiveQuery(() => db.bookkeepingAssignments.filter((b) => !b.isArchived).toArray(), []) ?? [];
  const journals = useLiveQuery(() => db.journalEntries.filter((j) => !j.isArchived).toArray(), []) ?? [];
  const accounts = useLiveQuery(() => db.ledgerAccounts.filter((a) => !a.isArchived).toArray(), []) ?? [];
  const bankTxns = useLiveQuery(() => db.bankTransactions.filter((t) => !t.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c.tradeName])), [clients]);

  const trialBalance = useMemo(() => computeTrialBalance(journals), [journals]);

  const [jvForm, setJvForm] = useState({
    drAccountId: accounts[0]?.id || '',
    crAccountId: accounts[1]?.id || '',
    amount: 10000,
    narration: 'Demo balanced journal entry',
    date: todayISO(),
  });

  const postJournal = async () => {
    const drAcct = accounts.find((a) => a.id === jvForm.drAccountId) || accounts[0];
    const crAcct = accounts.find((a) => a.id === jvForm.crAccountId) || accounts[1];
    if (!drAcct || !crAcct || drAcct.clientId !== crAcct.clientId) {
      return toast.error('Select two valid accounts belonging to the same client.');
    }
    const lines: JournalLine[] = [
      { accountId: drAcct.id, accountName: drAcct.name, debit: Number(jvForm.amount), credit: 0 },
      { accountId: crAcct.id, accountName: crAcct.name, debit: 0, credit: Number(jvForm.amount) },
    ];
    const check = validateJournalLines(lines);
    if (!check.valid) return toast.error(check.error);

    const now = new Date().toISOString();
    await db.journalEntries.add({
      id: generateId(),
      clientId: drAcct.clientId,
      financialYear,
      voucherNo: `JV-${String(journals.length + 101)}`,
      voucherType: 'Journal',
      date: jvForm.date,
      lines,
      totalDebit: check.totalDebit,
      totalCredit: check.totalCredit,
      narration: jvForm.narration,
      status: 'Posted',
      createdAt: now,
      updatedAt: now,
      createdBy: 'emp-0007',
      updatedBy: 'emp-0007',
      isArchived: false,
    });
    toast.success('Balanced journal posted');
    setJvOpen(false);
  };

  const reverseJournal = async (entryId: string) => {
    const orig = journals.find((j) => j.id === entryId);
    if (!orig || orig.status !== 'Posted') return;
    const now = new Date().toISOString();
    await db.transaction('rw', db.journalEntries, async () => {
      await db.journalEntries.update(orig.id, { status: 'Reversed', updatedAt: now });
      await db.journalEntries.add({
        ...orig,
        id: generateId(),
        voucherNo: `REV-${orig.voucherNo}`,
        voucherType: 'Reversal',
        lines: orig.lines.map((l) => ({ ...l, debit: l.credit, credit: l.debit })),
        narration: `Reversal of ${orig.voucherNo}: ${orig.narration}`,
        status: 'Posted',
        reversedEntryId: orig.id,
        createdAt: now,
        updatedAt: now,
      });
    });
    toast.success(`Reversed voucher ${orig.voucherNo} via controlled reversal entry`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description="Double-entry journals (debit must equal credit), reversal workflow, trial balance derived from ledgers, and bank reconciliation."
        actions={
          <button type="button" onClick={() => setJvOpen(true)} className="inline-flex items-center gap-1 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Plus className="h-3.5 w-3.5" /> Post Journal
          </button>
        }
      />

      <div className="flex flex-wrap gap-1 border-b border-border pb-2">
        {([
          ['assignments', `Assignments (${assignments.length})`],
          ['journals', `Journal Entries (${journals.length})`],
          ['trial-balance', 'Trial Balance'],
          ['bank-recon', `Bank Recon (${bankTxns.length})`],
        ] as const).map(([key, label]) => (
          <button key={key} type="button" onClick={() => setTab(key)} className={`rounded-md px-3 py-1.5 text-xs font-medium ${tab === key ? 'bg-navy text-white' : 'text-muted-foreground hover:bg-muted'}`}>
            {label}
          </button>
        ))}
      </div>

      {tab === 'assignments' && (
        <DataTable
          data={assignments}
          exportTitle="Bookkeeping Assignments"
          exportFilename="poeage-ca-bookkeeping"
          columns={[
            { accessorKey: 'referenceNo', header: 'Ref' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
            { accessorKey: 'period', header: 'Period' },
            { accessorKey: 'frequency', header: 'Frequency' },
            { accessorKey: 'transactionsCount', header: 'Entries' },
            { accessorKey: 'bankReconciled', header: 'Bank Rec', cell: ({ row }) => row.original.bankReconciled ? 'Yes' : 'Pending' },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
          ]}
        />
      )}

      {tab === 'journals' && (
        <DataTable
          data={journals}
          exportTitle="Journal Entries"
          exportFilename="poeage-ca-journals"
          columns={[
            { accessorKey: 'voucherNo', header: 'Voucher' },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
            { accessorKey: 'voucherType', header: 'Type' },
            { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
            { accessorKey: 'totalDebit', header: 'Debit', cell: ({ row }) => formatINR(row.original.totalDebit) },
            { accessorKey: 'totalCredit', header: 'Credit', cell: ({ row }) => formatINR(row.original.totalCredit) },
            { accessorKey: 'narration', header: 'Narration' },
            { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
            {
              id: 'actions',
              header: 'Control',
              cell: ({ row }) =>
                row.original.status === 'Posted' && row.original.voucherType !== 'Reversal' ? (
                  <button type="button" onClick={() => reverseJournal(row.original.id)} className="inline-flex items-center gap-1 rounded border border-border px-2 py-0.5 text-[11px] hover:bg-muted">
                    <RotateCcw className="h-3 w-3" /> Reverse
                  </button>
                ) : null,
            },
          ]}
        />
      )}

      {tab === 'trial-balance' && (
        <DataTable
          data={trialBalance}
          exportTitle="Trial Balance (Derived from Posted Ledgers)"
          exportFilename="poeage-ca-trial-balance"
          columns={[
            { accessorKey: 'accountName', header: 'Ledger Account' },
            { accessorKey: 'totalDebit', header: 'Total Debit', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.totalDebit, true)}</span> },
            { accessorKey: 'totalCredit', header: 'Total Credit', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.totalCredit, true)}</span> },
            { accessorKey: 'balance', header: 'Net Balance', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.balance, true)}</span> },
          ]}
        />
      )}

      {tab === 'bank-recon' && (
        <DataTable
          data={bankTxns}
          exportTitle="Bank Reconciliation"
          exportFilename="poeage-ca-bank-recon"
          columns={[
            { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(row.original.date) },
            { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId) || '—' },
            { accessorKey: 'description', header: 'Description' },
            { accessorKey: 'reference', header: 'Ref' },
            { accessorKey: 'type', header: 'Dr/Cr' },
            { accessorKey: 'amount', header: 'Amount', cell: ({ row }) => formatINR(row.original.amount) },
            { accessorKey: 'matched', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.matched ? 'Matched' : 'Pending'} /> },
          ]}
        />
      )}

      <Modal open={jvOpen} onClose={() => setJvOpen(false)} title="Post Balanced Journal Entry" footer={
        <>
          <button type="button" onClick={() => setJvOpen(false)} className="rounded border border-border px-3 py-1.5 text-xs">Cancel</button>
          <button type="button" onClick={postJournal} className="rounded bg-navy px-4 py-1.5 text-xs font-semibold text-white">Post Entry</button>
        </>
      }>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          <div><label className="font-medium">Debit Account</label><select value={jvForm.drAccountId} onChange={(e) => setJvForm({ ...jvForm, drAccountId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}</select></div>
          <div><label className="font-medium">Credit Account</label><select value={jvForm.crAccountId} onChange={(e) => setJvForm({ ...jvForm, crAccountId: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2">{accounts.map((a) => <option key={a.id} value={a.id}>{a.code} — {a.name}</option>)}</select></div>
          <div><label className="font-medium">Amount (INR)</label><input type="number" value={jvForm.amount} onChange={(e) => setJvForm({ ...jvForm, amount: Number(e.target.value) })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          <div><label className="font-medium">Date</label><input type="date" value={jvForm.date} onChange={(e) => setJvForm({ ...jvForm, date: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
          <div className="sm:col-span-2"><label className="font-medium">Narration</label><input value={jvForm.narration} onChange={(e) => setJvForm({ ...jvForm, narration: e.target.value })} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5" /></div>
        </div>
      </Modal>
    </div>
  );
}
