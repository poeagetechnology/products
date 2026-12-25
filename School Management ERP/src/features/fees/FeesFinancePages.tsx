import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { CheckCircle2, Plus, Printer, Wallet } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/db/database';
import { formatDate, formatINR, formatRupeesCompact, numberToWordsINR } from '@/config/regional';
import { useAppStore } from '@/stores/useAppStore';
import { recordFeePayment } from '@/services/erpServices';
import { uid } from '@/utils/cn';
import { DataTable } from '@/components/tables/DataTable';
import { Button, Card, DemoBanner, Field, Input, KpiCard, Modal, PageHeader, Select, StatusBadge } from '@/components/ui/primitives';
import type { Payment } from '@/types/erp';

export function FeeCollectionPage() {
  const { demoRole } = useAppStore();
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  const enrollments = useLiveQuery(() => db.studentEnrollments.toArray(), []) ?? [];
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const accounts = useLiveQuery(() => db.financialAccounts.toArray(), []) ?? [];

  const [query, setQuery] = useState('');
  const [selectedStuId, setSelectedStuId] = useState('stu-0001');
  const [method, setMethod] = useState<Payment['method']>('UPI');
  const [refNo, setRefNo] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [lastReceipt, setLastReceipt] = useState<Payment | null>(null);

  const matchedStudents = students
    .filter((s) => `${s.admissionNo} ${s.fullName}`.toLowerCase().includes(query.toLowerCase()))
    .slice(0, 10);
  const activeStu = students.find((s) => s.id === selectedStuId) ?? students[0];
  const stuDemands = demands.filter((d) => d.studentId === activeStu?.id);
  const unpaidDemands = stuDemands.filter((d) => d.balancePaise > 0);
  const totalOutstanding = stuDemands.reduce((s, d) => s + d.balancePaise, 0);

  const handleCollect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStu) return;
    const enr = enrollments.find((x) => x.studentId === activeStu.id);
    if (!enr) return;
    const amtPaise = Math.round(Number(amountRupees) * 100);
    if (!amtPaise || amtPaise <= 0) {
      toast.error('Enter a valid payment amount.');
      return;
    }
    if (amtPaise > totalOutstanding) {
      toast.error('Amount exceeds student outstanding balance.');
      return;
    }

    // Allocate oldest demands first
    let remaining = amtPaise;
    const allocations: { feeDemandId: string; amountPaise: number }[] = [];
    for (const d of unpaidDemands.sort((a, b) => a.dueDate.localeCompare(b.dueDate))) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, d.balancePaise);
      allocations.push({ feeDemandId: d.id, amountPaise: take });
      remaining -= take;
    }

    try {
      const payment = await recordFeePayment({
        studentId: activeStu.id,
        enrollmentId: enr.id,
        academicYearId: enr.academicYearId,
        campusId: enr.campusId,
        amountPaise: amtPaise,
        method,
        referenceNo: refNo || undefined,
        accountId: method === 'Cash' ? 'acc-cash' : accounts[1]?.id ?? 'acc-bank',
        receivedBy: 'Cashier (Demo)',
        allocations,
        role: demoRole,
      });
      setLastReceipt(payment);
      setAmountRupees('');
      setRefNo('');
      toast.success(`Payment recorded! Receipt ${payment.receiptNo} generated.`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Fee Collection Counter" description="Atomic fee payment entry, automatic allocation, and instant receipt generation." />
      <DemoBanner message="All UPI, Card, Cheque, and Bank Transfer payments are manually recorded demonstration transactions. No real payment processing occurs." />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="p-4 space-y-3">
          <h3 className="text-sm font-bold">1. Select Student</h3>
          <Input placeholder="Search name or ADM no..." value={query} onChange={(e) => setQuery(e.target.value)} />
          <div className="space-y-1.5 max-h-96 overflow-y-auto">
            {matchedStudents.map((s) => {
              const bal = demands.filter((d) => d.studentId === s.id).reduce((sum, d) => sum + d.balancePaise, 0);
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => { setSelectedStuId(s.id); setLastReceipt(null); }}
                  className={`w-full text-left p-2.5 rounded-lg border text-xs transition-colors ${
                    activeStu?.id === s.id ? 'border-[#4338CA] bg-indigo-50/70 dark:bg-indigo-950/50' : 'border-[#E2E8F0] dark:border-[#334155]'
                  }`}
                >
                  <div className="flex justify-between font-semibold">
                    <span>{s.fullName}</span>
                    <span className={bal > 0 ? 'text-[#D97706]' : 'text-[#059669]'}>{formatINR(bal)}</span>
                  </div>
                  <div className="text-[11px] text-[#64748B] font-mono">{s.admissionNo}</div>
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="p-4 lg:col-span-2 space-y-4">
          {activeStu && (
            <>
              <div className="flex items-center justify-between border-b pb-3">
                <div>
                  <h3 className="text-base font-bold">{activeStu.fullName}</h3>
                  <p className="text-xs text-[#64748B] font-mono">{activeStu.admissionNo}</p>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-[#64748B]">Outstanding Balance</div>
                  <div className="text-xl font-bold text-[#D97706]">{formatINR(totalOutstanding)}</div>
                </div>
              </div>

              <div className="space-y-1.5">
                {stuDemands.map((d) => (
                  <div key={d.id} className="p-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#334155] flex items-center justify-between text-xs">
                    <div>
                      <span className="font-mono text-[#64748B] mr-2">{d.demandNo}</span>
                      <span className="font-semibold">{d.installmentName}</span>
                      <span className="text-[#64748B] ml-2">Due {formatDate(d.dueDate)}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span>Bal: <strong>{formatINR(d.balancePaise)}</strong></span>
                      <StatusBadge status={d.status} />
                    </div>
                  </div>
                ))}
              </div>

              {totalOutstanding > 0 && (
                <form onSubmit={handleCollect} className="p-4 rounded-xl bg-[#F8FAFC] dark:bg-[#0F172A] space-y-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#475569]">2. Record Payment</h4>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <Field label="Amount (₹)" required>
                      <Input type="number" min={1} max={totalOutstanding / 100} value={amountRupees} onChange={(e) => setAmountRupees(e.target.value)} placeholder={`Max ${totalOutstanding / 100}`} />
                    </Field>
                    <Field label="Payment Method">
                      <Select value={method} onChange={(e) => setMethod(e.target.value as Payment['method'])}>
                        {['UPI', 'Cash', 'Bank Transfer', 'Card', 'Cheque'].map((m) => <option key={m} value={m}>{m}</option>)}
                      </Select>
                    </Field>
                    <Field label="Ref / Txn # (Optional)">
                      <Input value={refNo} onChange={(e) => setRefNo(e.target.value)} placeholder="DEMO-REF-..." />
                    </Field>
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <button type="button" className="text-xs text-[#4338CA] font-semibold hover:underline" onClick={() => setAmountRupees(String(totalOutstanding / 100))}>
                      Fill Full Balance ({formatINR(totalOutstanding)})
                    </button>
                    <Button type="submit" variant="success"><Wallet className="h-4 w-4" /> Collect & Generate Receipt</Button>
                  </div>
                </form>
              )}

              {lastReceipt && (
                <div className="p-4 rounded-xl border-2 border-emerald-300 bg-emerald-50/50 dark:bg-emerald-950/20 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <strong className="text-sm text-emerald-800 dark:text-emerald-300">Receipt Generated: {lastReceipt.receiptNo}</strong>
                    <Button size="sm" variant="outline" onClick={() => window.print()}><Printer className="h-3.5 w-3.5" /> Print</Button>
                  </div>
                  <div>Amount Received: <strong>{formatINR(lastReceipt.amountPaise, true)}</strong> ({numberToWordsINR(lastReceipt.amountPaise)})</div>
                  <div>Method: {lastReceipt.method} · Date: {formatDate(lastReceipt.paymentDate)} · DEMO COPY</div>
                </div>
              )}
            </>
          )}
        </Card>
      </div>
    </div>
  );
}

export function FeeCategoriesPage() {
  const cats = useLiveQuery(() => db.feeCategories.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fee Categories" description="Configurable mandatory and optional fee heads." />
      <DataTable title="Fee Categories" rows={cats} columns={[
        { key: 'code', header: 'Code', render: (r) => <span className="font-mono text-xs">{r.code}</span> },
        { key: 'name', header: 'Category Name', render: (r) => <span className="font-semibold">{r.name}</span> },
        { key: 'desc', header: 'Description', render: (r) => <span className="text-xs">{r.description}</span> },
        { key: 'mand', header: 'Mandatory', render: (r) => (r.mandatory ? 'Yes' : 'Optional') },
        { key: 'ref', header: 'Refundable', render: (r) => (r.refundable ? 'Yes' : 'No') },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function FeeStructuresPage() {
  const structs = useLiveQuery(() => db.feeStructures.toArray(), []) ?? [];
  const grades = useLiveQuery(() => db.grades.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fee Structures" description="Class-wise fee structures stored in integer paise for exact financial precision." />
      <DataTable title="Fee Structures" exportFilename="fee-structures" rows={structs} columns={[
        { key: 'name', header: 'Structure Name', exportValue: (r) => r.name, render: (r) => <span className="font-medium">{r.name}</span> },
        { key: 'grade', header: 'Class', exportValue: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '', render: (r) => grades.find((g) => g.id === r.gradeId)?.name ?? '' },
        { key: 'freq', header: 'Frequency', exportValue: (r) => r.frequency, render: (r) => r.frequency },
        { key: 'tot', header: 'Total Per Term', align: 'right', exportValue: (r) => r.totalPaise / 100, render: (r) => <strong className="font-mono">{formatINR(r.totalPaise)}</strong> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function FeeDemandsPage() {
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fee Demands & Invoices" description="Issued student fee demands reconciled with concessions and payments." />
      <DataTable title="Fee Demands" exportFilename="fee-demands" rows={demands} searchKeys={(r) => `${r.demandNo} ${students.find((s) => s.id === r.studentId)?.fullName ?? ''} ${r.status}`} columns={[
        { key: 'no', header: 'Demand #', exportValue: (r) => r.demandNo, render: (r) => <span className="font-mono text-xs">{r.demandNo}</span> },
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? '', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'inst', header: 'Installment', exportValue: (r) => r.installmentName, render: (r) => r.installmentName },
        { key: 'due', header: 'Due Date', exportValue: (r) => r.dueDate, render: (r) => formatDate(r.dueDate) },
        { key: 'net', header: 'Net', align: 'right', exportValue: (r) => r.netPaise / 100, render: (r) => <span className="font-mono text-xs">{formatINR(r.netPaise)}</span> },
        { key: 'paid', header: 'Paid', align: 'right', exportValue: (r) => r.paidPaise / 100, render: (r) => <span className="font-mono text-xs text-[#059669]">{formatINR(r.paidPaise)}</span> },
        { key: 'bal', header: 'Balance', align: 'right', sortable: true, exportValue: (r) => r.balancePaise / 100, render: (r) => <strong className="font-mono text-xs">{formatINR(r.balancePaise)}</strong> },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ReceiptsPage() {
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fee Receipts" description="Immutable historical receipt register." />
      <DataTable title="Receipts" exportFilename="fee-receipts" rows={payments} searchKeys={(r) => `${r.receiptNo} ${r.method} ${students.find((s) => s.id === r.studentId)?.fullName ?? ''}`} columns={[
        { key: 'rec', header: 'Receipt #', exportValue: (r) => r.receiptNo, render: (r) => <span className="font-mono text-xs font-semibold">{r.receiptNo}</span> },
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? '', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'date', header: 'Date', exportValue: (r) => r.paymentDate, render: (r) => formatDate(r.paymentDate) },
        { key: 'method', header: 'Method', exportValue: (r) => r.method, render: (r) => r.method },
        { key: 'amt', header: 'Amount', align: 'right', exportValue: (r) => r.amountPaise / 100, render: (r) => <strong className="font-mono text-[#059669]">{formatINR(r.amountPaise)}</strong> },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function ConcessionsPage() {
  const concessions = useLiveQuery(() => db.feeConcessions.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Fee Concessions & Scholarships" description="Sibling, merit, staff-child, and financial assistance approvals." />
      <DataTable title="Concessions" rows={concessions} columns={[
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'type', header: 'Type', render: (r) => r.concessionType },
        { key: 'amt', header: 'Amount', align: 'right', render: (r) => <strong className="font-mono">{formatINR(r.amountPaise)}</strong> },
        { key: 'date', header: 'Effective Date', render: (r) => formatDate(r.effectiveDate) },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Pending' ? (
              <Button size="sm" variant="success" onClick={() => db.feeConcessions.update(r.id, { status: 'Approved', approvedBy: 'Principal' }).then(() => toast.success('Concession approved.'))}>
                <CheckCircle2 className="h-3.5 w-3.5" /> Approve
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function OutstandingFeesPage() {
  const demands = useLiveQuery(() => db.feeDemands.filter((d) => d.balancePaise > 0).toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Outstanding Fees & Aging" description="Track pending balances and follow-up drafts (no automated academic penalties)." />
      <DataTable title="Outstanding Fees" exportFilename="outstanding-fees" rows={demands} columns={[
        { key: 'no', header: 'Demand #', exportValue: (r) => r.demandNo, render: (r) => <span className="font-mono text-xs">{r.demandNo}</span> },
        { key: 'stu', header: 'Student', exportValue: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? '', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'inst', header: 'Installment', exportValue: (r) => r.installmentName, render: (r) => r.installmentName },
        { key: 'due', header: 'Due Date', exportValue: (r) => r.dueDate, render: (r) => formatDate(r.dueDate) },
        { key: 'bal', header: 'Balance Due', align: 'right', sortable: true, exportValue: (r) => r.balancePaise / 100, render: (r) => <strong className="font-mono text-[#DC2626]">{formatINR(r.balancePaise)}</strong> },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
    </div>
  );
}

export function RefundsPage() {
  const refunds = useLiveQuery(() => db.refunds.toArray(), []) ?? [];
  const students = useLiveQuery(() => db.students.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Refunds & Payment Reversals" description="Linked refund workflows preserving original payment history." />
      <DataTable title="Refunds" rows={refunds} columns={[
        { key: 'no', header: 'Refund #', render: (r) => <span className="font-mono text-xs">{r.refundNo}</span> },
        { key: 'stu', header: 'Student', render: (r) => students.find((s) => s.id === r.studentId)?.fullName ?? r.studentId },
        { key: 'amt', header: 'Amount', align: 'right', render: (r) => formatINR(r.amountPaise) },
        { key: 'reason', header: 'Reason', render: (r) => <span className="text-xs">{r.reason}</span> },
        { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
        {
          key: 'act',
          header: 'Action',
          render: (r) =>
            r.status === 'Requested' ? (
              <Button size="sm" variant="success" onClick={() => db.refunds.update(r.id, { status: 'Approved', approvedBy: 'Accountant' }).then(() => toast.success('Refund approved (demo record).'))}>
                Approve
              </Button>
            ) : null,
        },
      ]} />
    </div>
  );
}

export function FinanceDashboardPage() {
  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const accounts = useLiveQuery(() => db.financialAccounts.toArray(), []) ?? [];

  const totalBilled = demands.reduce((s, d) => s + d.netPaise, 0);
  const totalCollected = payments.filter((p) => p.status === 'Completed').reduce((s, p) => s + p.amountPaise, 0);
  const totalExpenses = expenses.filter((e) => e.status === 'Paid').reduce((s, e) => s + e.amountPaise, 0);
  const totalBalance = accounts.reduce((s, a) => s + a.currentBalancePaise, 0);

  const chartData = [
    { name: 'Summary', Billed: Math.round(totalBilled / 100), Collected: Math.round(totalCollected / 100), Expenses: Math.round(totalExpenses / 100) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Financial Reporting Dashboard" description="Distinguishes billed fee demands from recorded collections and paid expenses." />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard label="Total Fee Demands Billed" value={formatRupeesCompact(totalBilled)} icon={<Wallet className="h-5 w-5" />} tone="indigo" />
        <KpiCard label="Cash & Bank Collections" value={formatRupeesCompact(totalCollected)} icon={<Wallet className="h-5 w-5" />} tone="emerald" />
        <KpiCard label="Paid Expenses" value={formatRupeesCompact(totalExpenses)} icon={<Wallet className="h-5 w-5" />} tone="rose" />
        <KpiCard label="Total Account Balances" value={formatRupeesCompact(totalBalance)} icon={<Wallet className="h-5 w-5" />} tone="blue" />
      </div>
      <Card className="p-5">
        <h3 className="text-sm font-bold mb-3">Institutional Cashflow Overview (₹)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" opacity={0.4} />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
              <Legend />
              <Bar dataKey="Billed" fill="#4338CA" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Collected" fill="#059669" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Expenses" fill="#DC2626" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>
    </div>
  );
}

export function CashbookPage() {
  const accounts = useLiveQuery(() => db.financialAccounts.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Accounts & Cashbook" description="Simplified demonstration school finance accounts." />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {accounts.map((a) => (
          <Card key={a.id} className="p-4">
            <div className="text-xs font-semibold text-[#64748B]">{a.type}</div>
            <div className="text-sm font-bold mt-0.5">{a.name}</div>
            <div className="text-2xl font-bold font-mono text-[#059669] mt-2">{formatINR(a.currentBalancePaise)}</div>
          </Card>
        ))}
      </div>
      <DataTable title="Recent Inflows (Fee Receipts)" rows={payments.slice(0, 30)} columns={[
        { key: 'rec', header: 'Reference', render: (r) => <span className="font-mono text-xs">{r.receiptNo}</span> },
        { key: 'date', header: 'Date', render: (r) => formatDate(r.paymentDate) },
        { key: 'method', header: 'Method', render: (r) => r.method },
        { key: 'amt', header: 'Inflow', align: 'right', render: (r) => <span className="font-mono text-[#059669] font-semibold">+{formatINR(r.amountPaise)}</span> },
      ]} />
    </div>
  );
}

export function ExpensesPage() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const [open, setOpen] = useState(false);
  const [desc, setDesc] = useState('');
  const [amt, setAmt] = useState('');
  const [cat, setCat] = useState<'Stationery' | 'Electricity' | 'Lab Supplies' | 'Vehicle Maintenance' | 'Other'>('Stationery');

  const addExp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!desc.trim() || !Number(amt)) return;
    const now = new Date().toISOString();
    await db.expenses.add({
      id: uid(),
      expenseNo: `EXP-2026-${String(expenses.length + 1).padStart(4, '0')}`,
      date: now.slice(0, 10),
      campusId: 'campus-main',
      category: cat,
      amountPaise: Math.round(Number(amt) * 100),
      paymentMethod: 'Bank Transfer',
      accountId: 'acc-bank',
      description: desc,
      status: 'Pending Approval',
      createdAt: now,
      updatedAt: now,
    });
    toast.success('Expense recorded for approval.');
    setOpen(false);
    setDesc('');
    setAmt('');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="School Expenses" description="Operational expenditure tracking and approval workflow." actions={<Button size="sm" onClick={() => setOpen(true)}><Plus className="h-3.5 w-3.5" /> Add Expense</Button>} />
      <DataTable title="Expenses" exportFilename="expenses" rows={expenses} columns={[
        { key: 'no', header: 'Expense #', exportValue: (r) => r.expenseNo, render: (r) => <span className="font-mono text-xs">{r.expenseNo}</span> },
        { key: 'date', header: 'Date', exportValue: (r) => r.date, render: (r) => formatDate(r.date) },
        { key: 'cat', header: 'Category', exportValue: (r) => r.category, render: (r) => r.category },
        { key: 'desc', header: 'Description', exportValue: (r) => r.description, render: (r) => r.description },
        { key: 'amt', header: 'Amount', align: 'right', exportValue: (r) => r.amountPaise / 100, render: (r) => <strong className="font-mono">{formatINR(r.amountPaise)}</strong> },
        { key: 'status', header: 'Status', exportValue: (r) => r.status, render: (r) => <StatusBadge status={r.status} /> },
      ]} />
      <Modal open={open} onClose={() => setOpen(false)} title="Record School Expense">
        <form onSubmit={addExp} className="space-y-3">
          <Field label="Category"><Select value={cat} onChange={(e) => setCat(e.target.value as typeof cat)}>{['Stationery', 'Electricity', 'Lab Supplies', 'Vehicle Maintenance', 'Other'].map((c) => <option key={c}>{c}</option>)}</Select></Field>
          <Field label="Amount (₹)" required><Input type="number" min={1} value={amt} onChange={(e) => setAmt(e.target.value)} /></Field>
          <Field label="Description" required><Input value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button type="submit">Save Expense</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function BudgetsPage() {
  const budgets = useLiveQuery(() => db.budgets.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Budget Management" description="Department-wise allocated, spent, and committed budget utilization." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {budgets.map((b) => {
          const usedPct = Math.round(((b.spentPaise + b.committedPaise) / b.allocatedPaise) * 100);
          return (
            <Card key={b.id} className="p-4 space-y-2">
              <div className="flex justify-between items-center">
                <h3 className="text-sm font-bold">{b.name}</h3>
                <span className="text-xs font-semibold text-[#4338CA]">{usedPct}% used</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div className="h-full bg-[#4338CA]" style={{ width: `${Math.min(100, usedPct)}%` }} />
              </div>
              <div className="grid grid-cols-3 text-xs text-[#64748B] pt-1">
                <div>Alloc: <strong className="text-[#172033] dark:text-[#F1F5F9]">{formatRupeesCompact(b.allocatedPaise)}</strong></div>
                <div>Spent: <strong>{formatRupeesCompact(b.spentPaise)}</strong></div>
                <div>Left: <strong className="text-[#059669]">{formatRupeesCompact(b.allocatedPaise - b.spentPaise - b.committedPaise)}</strong></div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
