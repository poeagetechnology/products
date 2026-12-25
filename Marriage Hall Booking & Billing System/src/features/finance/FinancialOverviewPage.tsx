import React from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { IndianRupee, PieChart as PieIcon, ShieldCheck, TrendingDown, TrendingUp, Wallet } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { db } from '@/database/db';
import { Card, KpiCard, PageHeader } from '@/components/ui/primitives';
import { formatINR } from '@/utils/format';
import { calcDepositBalance, calcOccupancyPercent, calcProfitability } from '@/domain/calculations';

export const FinancialOverviewPage: React.FC = () => {
  const data = useLiveQuery(async () => {
    const [halls, bookings, invoices, payments, deposits, expenses, vendorBills, refunds] = await Promise.all([
      db.halls.toArray(),
      db.bookings.toArray(),
      db.invoices.toArray(),
      db.customerPayments.toArray(),
      db.securityDeposits.toArray(),
      db.expenses.toArray(),
      db.vendorBills.toArray(),
      db.refunds.toArray(),
    ]);
    return { halls, bookings, invoices, payments, deposits, expenses, vendorBills, refunds };
  }, []);

  if (!data) return null;

  const validInvoices = data.invoices.filter((i) => i.status !== 'Void');
  const invoicedTotal = validInvoices.reduce((s, i) => s + i.totalPaise, 0);
  const revenueExTax = validInvoices.reduce((s, i) => s + (i.subtotalPaise - i.discountPaise), 0);
  const collections = data.payments.filter((p) => p.status !== 'Reversed').reduce((s, p) => s + p.amountPaise, 0);
  const receivables = validInvoices.reduce((s, i) => s + Math.max(0, i.totalPaise - i.paidPaise), 0);
  const depositsHeld = data.deposits.reduce((s, d) => s + calcDepositBalance(d), 0);
  const approvedExpenses = data.expenses.filter((e) => e.status === 'Active' && e.approvalStatus === 'Approved').reduce((s, e) => s + e.amountPaise, 0);
  const vendorPayables = data.vendorBills.filter((v) => v.status !== 'Void').reduce((s, v) => s + v.balancePaise, 0);
  const recordedRefunds = data.refunds.filter((r) => r.status === 'Refund Recorded').reduce((s, r) => s + r.approvedPaise, 0);
  const operating = calcProfitability(revenueExTax, approvedExpenses);

  const hallRows = data.halls.map((h) => {
    const hBookings = data.bookings.filter((b) => b.hallId === h.id && b.status !== 'Cancelled');
    const hRev = validInvoices.filter((i) => i.hallId === h.id).reduce((s, i) => s + (i.subtotalPaise - i.discountPaise), 0);
    const hExp = data.expenses.filter((e) => e.hallId === h.id && e.status === 'Active').reduce((s, e) => s + e.amountPaise, 0);
    const hRec = validInvoices.filter((i) => i.hallId === h.id).reduce((s, i) => s + i.balancePaise, 0);
    const p = calcProfitability(hRev, hExp);
    return {
      name: h.name,
      bookings: hBookings.length,
      revenue: hRev,
      expense: hExp,
      profit: p.grossProfitPaise,
      margin: p.grossMarginPercent,
      receivable: hRec,
      occupancy: calcOccupancyPercent(hBookings, 1, 30),
    };
  });

  return (
    <div className="space-y-5">
      <PageHeader
        title="Financial Overview & Hall Profitability"
        description="Illustrative operating analytics. Refundable deposits and unallocated advances are excluded from earned revenue."
      />

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard label="Issued Invoice Value" value={formatINR(invoicedTotal)} icon={IndianRupee} accent="primary" />
        <KpiCard label="Customer Collections" value={formatINR(collections)} icon={Wallet} accent="success" />
        <KpiCard label="Outstanding Receivables" value={formatINR(receivables)} icon={TrendingDown} accent="danger" />
        <KpiCard label="Refundable Deposits Held" value={formatINR(depositsHeld)} icon={ShieldCheck} accent="gold" />
        <KpiCard label="Approved Expenses" value={formatINR(approvedExpenses)} icon={TrendingDown} accent="warning" />
        <KpiCard label="Vendor Payables" value={formatINR(vendorPayables)} icon={IndianRupee} accent="info" />
        <KpiCard label="Recorded Refunds" value={formatINR(recordedRefunds)} icon={PieIcon} accent="info" />
        <KpiCard label="Illustrative Operating Result" value={formatINR(operating.grossProfitPaise)} subtext={`${operating.grossMarginPercent}% margin (ex-tax)`} icon={TrendingUp} accent="success" />
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-bold mb-3">Hall-Wise Profitability Comparison (₹)</h2>
        <div className="h-[260px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={hallRows.map((r) => ({ name: r.name.replace('Poeage ', ''), revenue: r.revenue / 100, expense: r.expense / 100, profit: r.profit / 100 }))}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--border-color)" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} />
              <YAxis tick={{ fontSize: 11, fill: 'var(--text-secondary)' }} tickFormatter={(v) => `₹${Math.round(v / 100000)}L`} />
              <Tooltip formatter={(v: number) => `₹${v.toLocaleString('en-IN')}`} />
              <Bar dataKey="revenue" name="Revenue (ex-tax)" fill="#78283D" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expense" name="Expenses" fill="#A15C08" radius={[4, 4, 0, 0]} />
              <Bar dataKey="profit" name="Operating Result" fill="#18784B" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-5 py-3 border-b border-border font-bold text-sm">Hall Profitability Matrix</div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead className="bg-surface-secondary border-b border-border">
              <tr>
                <th className="px-4 py-2.5 text-left">Hall Name</th>
                <th className="px-4 py-2.5 text-right">Bookings</th>
                <th className="px-4 py-2.5 text-right">Occupancy</th>
                <th className="px-4 py-2.5 text-right">Revenue (ex-tax)</th>
                <th className="px-4 py-2.5 text-right">Expenses</th>
                <th className="px-4 py-2.5 text-right">Operating Result</th>
                <th className="px-4 py-2.5 text-right">Margin</th>
                <th className="px-4 py-2.5 text-right">Receivable</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {hallRows.map((r) => (
                <tr key={r.name} className="hover:bg-surface-secondary/40">
                  <td className="px-4 py-3 font-semibold">{r.name}</td>
                  <td className="px-4 py-3 text-right">{r.bookings}</td>
                  <td className="px-4 py-3 text-right">{r.occupancy}%</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.revenue)}</td>
                  <td className="px-4 py-3 text-right tabular-nums">{formatINR(r.expense)}</td>
                  <td className="px-4 py-3 text-right font-bold text-success tabular-nums">{formatINR(r.profit)}</td>
                  <td className="px-4 py-3 text-right">{r.margin}%</td>
                  <td className="px-4 py-3 text-right text-danger tabular-nums">{formatINR(r.receivable)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
