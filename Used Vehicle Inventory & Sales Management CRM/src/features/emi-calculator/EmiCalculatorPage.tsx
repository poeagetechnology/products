import { useMemo, useState } from 'react';
import { calculateEmi } from '@/domain/costing/profitabilityEngine';
import { Card, DemoNotice, Field, Input, PageHeader } from '@/components/ui/Primitives';
import { formatCurrency } from '@/utils/format';

export function EmiCalculatorPage() {
  const [price, setPrice] = useState(625000);
  const [downPayment, setDownPayment] = useState(125000);
  const [rate, setRate] = useState(9.75);
  const [tenure, setTenure] = useState(48);

  const principal = Math.max(0, price - downPayment);
  const result = useMemo(() => calculateEmi(principal, rate, tenure), [principal, rate, tenure]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Illustrative EMI Calculator"
        description="Reducing-balance loan estimator with zero-interest handling and full amortisation schedule."
      />

      <DemoNotice text="Calculated EMI figures are illustrative estimates only and do NOT represent actual loan offers, interest rates, or credit approvals." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <Card className="lg:col-span-4 p-4 space-y-3 h-fit">
          <h2 className="text-sm font-heading font-bold">Loan Parameters</h2>
          <Field label="Vehicle Price (₹)">
            <Input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
          </Field>
          <Field label="Down Payment (₹)">
            <Input type="number" value={downPayment} onChange={(e) => setDownPayment(Number(e.target.value))} />
          </Field>
          <Field label="Annual Interest Rate (%)">
            <Input type="number" step="0.25" min="0" value={rate} onChange={(e) => setRate(Number(e.target.value))} />
          </Field>
          <Field label="Tenure (Months)">
            <Input type="number" min="1" max="120" value={tenure} onChange={(e) => setTenure(Number(e.target.value))} />
          </Field>

          <div className="pt-3 border-t border-border space-y-2 text-xs">
            <div className="flex justify-between"><span className="text-muted-foreground">Loan Principal</span><span className="font-mono-id font-semibold">{formatCurrency(result.principal)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Estimated Monthly EMI</span><span className="text-lg font-heading font-bold text-primary tabular-nums">{formatCurrency(result.monthlyEmi)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Interest</span><span className="font-mono-id font-semibold text-accent">{formatCurrency(result.totalInterest)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Total Repayment</span><span className="font-mono-id font-bold">{formatCurrency(result.totalRepayment)}</span></div>
          </div>
        </Card>

        <Card className="lg:col-span-8 p-4 overflow-hidden">
          <h2 className="text-sm font-heading font-bold mb-3">Amortisation Schedule ({result.schedule.length} months)</h2>
          <div className="max-h-[460px] overflow-y-auto">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 bg-card border-b border-border text-[10.5px] uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-3">Month</th>
                  <th className="py-2 px-2 text-right">Opening</th>
                  <th className="py-2 px-2 text-right">EMI</th>
                  <th className="py-2 px-2 text-right">Principal</th>
                  <th className="py-2 px-2 text-right">Interest</th>
                  <th className="py-2 pl-2 text-right">Closing</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50 tabular-nums">
                {result.schedule.map((row) => (
                  <tr key={row.month}>
                    <td className="py-1.5 pr-3 font-mono-id">{row.month}</td>
                    <td className="py-1.5 px-2 text-right">{formatCurrency(row.openingBalance)}</td>
                    <td className="py-1.5 px-2 text-right font-semibold">{formatCurrency(row.emi)}</td>
                    <td className="py-1.5 px-2 text-right text-[#16834D]">{formatCurrency(row.principal)}</td>
                    <td className="py-1.5 px-2 text-right text-accent">{formatCurrency(row.interest)}</td>
                    <td className="py-1.5 pl-2 text-right">{formatCurrency(row.closingBalance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
