import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { IndianRupee, AlertCircle, Percent, Wallet, TrendingUp, CreditCard } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { db } from '@/database/db';
import { useAppStore } from '@/store/appStore';
import { PageHeader } from '@/components/common/PageHeader';
import { KpiCard } from '@/components/common/KpiCard';
import { Button } from '@/components/common/Button';
import { formatCompactINR } from '@/utils/format';

const COLORS = ['#6D28D9', '#10B981', '#4338CA', '#F97360', '#D97706'];

export function FinanceDashboardPage() {
  const branchId = useAppStore((s) => s.activeBranchId);
  const inBr = (b: string) => branchId === 'all' || b === branchId;

  const demands = useLiveQuery(() => db.feeDemands.toArray(), []) ?? [];
  const payments = useLiveQuery(() => db.payments.toArray(), []) ?? [];
  const discounts = useLiveQuery(() => db.discounts.toArray(), []) ?? [];
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? [];
  const branches = useLiveQuery(() => db.branches.toArray(), []) ?? [];

  const stats = useMemo(() => {
    const sDem = demands.filter((d) => inBr(d.branchId));
    const sPay = payments.filter((p) => !p.reversed && inBr(p.branchId));
    const sExp = expenses.filter((e) => e.status !== 'Reversed' && inBr(e.branchId));
    const gross = sDem.reduce((s, d) => s + d.grossAmountPaise, 0);
    const net = sDem.reduce((s, d) => s + d.netAmountPaise, 0);
    const collected = sPay.reduce((s, p) => s + p.amountPaise, 0);
    const outstanding = sDem.reduce((s, d) => s + Math.max(0, d.netAmountPaise - d.paidAmountPaise), 0);
    const discTotal = discounts.filter((d) => !d.branchId || inBr(d.branchId)).reduce((s, d) => s + d.awardedAmountPaise, 0);
    const expTotal = sExp.reduce((s, e) => s + e.amountPaise, 0);

    const methodMap = new Map<string, number>();
    sPay.forEach((p) => methodMap.set(p.method, (methodMap.get(p.method) ?? 0) + p.amountPaise / 100000));
    const byMethod = Array.from(methodMap.entries()).map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }));

    const byBranch = branches.map((b) => ({
      name: b.city,
      collected: Number((payments.filter((p) => !p.reversed && p.branchId === b.id).reduce((s, p) => s + p.amountPaise, 0) / 100000).toFixed(2)),
      expenses: Number((expenses.filter((e) => e.status !== 'Reversed' && e.branchId === b.id).reduce((s, e) => s + e.amountPaise, 0) / 100000).toFixed(2)),
    }));

    return { gross, net, collected, outstanding, discTotal, expTotal, surplus: collected - expTotal, byMethod, byBranch };
  }, [demands, payments, discounts, expenses, branches, branchId]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fees & Finance Dashboard"
        description="Integer-paise financial summaries distinguishing gross fee demand, cash collected, discounts, and operating expenses."
        actions={<Link to="/finance/collections"><Button size="sm"><CreditCard className="h-3.5 w-3.5" />Collect Fee</Button></Link>}
      />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <KpiCard label="Net Fee Demand" value={formatCompactINR(stats.net)} sublabel={`Gross ${formatCompactINR(stats.gross)}`} icon={IndianRupee} tone="indigo" to="/finance/invoices" />
        <KpiCard label="Total Collected" value={formatCompactINR(stats.collected)} sublabel="Posted receipts" icon={TrendingUp} tone="mint" to="/finance/invoices" />
        <KpiCard label="Outstanding Fees" value={formatCompactINR(stats.outstanding)} sublabel="Pending balance" icon={AlertCircle} tone="danger" to="/finance/collections" />
        <KpiCard label="Discounts & Schol." value={formatCompactINR(stats.discTotal)} sublabel="Approved concessions" icon={Percent} tone="primary" to="/finance/discounts" />
        <KpiCard label="Operating Expenses" value={formatCompactINR(stats.expTotal)} sublabel="Approved vouchers" icon={Wallet} tone="coral" to="/finance/expenses" />
        <KpiCard label="Operating Surplus" value={formatCompactINR(stats.surplus)} sublabel="Cash in minus expenses" icon={IndianRupee} tone={stats.surplus >= 0 ? 'mint' : 'danger'} />
      </div>
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold">Branch Collections vs Expenses (₹ Lakhs)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.byBranch}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="collected" name="Collected (₹L)" fill="#10B981" radius={[4, 4, 0, 0]} />
                <Bar dataKey="expenses" name="Expenses (₹L)" fill="#F97360" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card-surface p-4">
          <h2 className="mb-3 font-display text-sm font-bold">Collections by Payment Method (₹ Lakhs)</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={stats.byMethod} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={84}>
                  {stats.byMethod.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip contentStyle={{ background: 'var(--surface)', border: '1px solid var(--border-color)', borderRadius: 8, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
