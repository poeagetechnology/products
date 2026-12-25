import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calculator } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { allocateExchangeCredit } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { BRAND } from '@/config/brand';
import { calculateEMI } from '@/domain/calculations';
import { formatDate, formatINR, toPaise } from '@/lib/utils';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import type { ExchangeCredit } from '@/types/models';

export function EmiCalculatorPage() {
  const [price, setPrice] = useState(1450000);
  const [downPayment, setDownPayment] = useState(350000);
  const [rate, setRate] = useState(8.9);
  const [tenure, setTenure] = useState(60);

  const principalPaise = Math.max(0, toPaise(price - downPayment));
  const result = useMemo(
    () => calculateEMI(principalPaise, rate, tenure),
    [principalPaise, rate, tenure]
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Vehicle EMI Calculator"
        subtitle={BRAND.emiDisclaimer}
        badge={<StatusBadge status="Active" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="panel-card p-5 lg:col-span-5 space-y-4 text-[13px]">
          <h2 className="section-title flex items-center gap-2"><Calculator className="h-4 w-4 text-primary" /> Loan Parameters</h2>
          <div>
            <div className="flex justify-between mb-1"><label className="font-medium">Vehicle Price (₹)</label><span className="tabular-nums font-semibold">{formatINR(toPaise(price))}</span></div>
            <input type="number" min={0} step={10000} value={price} onChange={(e) => setPrice(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><label className="font-medium">Down Payment (₹)</label><span className="tabular-nums font-semibold">{formatINR(toPaise(downPayment))}</span></div>
            <input type="number" min={0} step={10000} value={downPayment} onChange={(e) => setDownPayment(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
          </div>
          <div>
            <div className="flex justify-between mb-1"><label className="font-medium">Annual Interest Rate (%)</label><span className="tabular-nums font-semibold">{rate}%</span></div>
            <input type="number" min={0} max={30} step={0.1} value={rate} onChange={(e) => setRate(Number(e.target.value) || 0)} className="w-full h-9 px-3 rounded-md border border-input bg-background" />
            <p className="text-[11px] text-muted-foreground mt-1">Supports 0% promotional interest correctly.</p>
          </div>
          <div>
            <div className="flex justify-between mb-1"><label className="font-medium">Tenure (Months)</label><span className="tabular-nums font-semibold">{tenure} mo</span></div>
            <input type="range" min={12} max={84} step={6} value={tenure} onChange={(e) => setTenure(Number(e.target.value))} className="w-full accent-primary" />
          </div>
        </div>

        <div className="lg:col-span-7 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="panel-card p-4">
              <div className="text-[11.5px] text-muted-foreground">Estimated Monthly EMI</div>
              <div className="kpi-value text-primary mt-1.5">{formatINR(result.monthlyEmiPaise)}</div>
            </div>
            <div className="panel-card p-4">
              <div className="text-[11.5px] text-muted-foreground">Total Interest</div>
              <div className="kpi-value text-[24px] mt-1.5">{formatINR(result.totalInterestPaise)}</div>
            </div>
            <div className="panel-card p-4">
              <div className="text-[11.5px] text-muted-foreground">Total Repayment</div>
              <div className="kpi-value text-[24px] mt-1.5">{formatINR(result.totalRepaymentPaise)}</div>
            </div>
          </div>

          <div className="panel-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex justify-between items-center">
              <h3 className="font-display font-semibold text-[14.5px]">Amortisation Schedule (First 12 Months)</h3>
              <span className="text-[11px] text-muted-foreground">Principal: {formatINR(result.principalPaise)}</span>
            </div>
            <div className="overflow-x-auto max-h-[300px]">
              <table className="w-full text-[12.5px]">
                <thead className="bg-surface/70 border-b border-border sticky top-0">
                  <tr>
                    <th className="px-3.5 py-2 text-left">Month</th>
                    <th className="px-3.5 py-2 text-right">EMI</th>
                    <th className="px-3.5 py-2 text-right">Principal</th>
                    <th className="px-3.5 py-2 text-right">Interest</th>
                    <th className="px-3.5 py-2 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {result.schedule.slice(0, 12).map((row) => (
                    <tr key={row.month}>
                      <td className="px-3.5 py-2 font-code">#{row.month}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums">{formatINR(row.emiPaise)}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums">{formatINR(row.principalPaise)}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums">{formatINR(row.interestPaise)}</td>
                      <td className="px-3.5 py-2 text-right tabular-nums">{formatINR(row.balancePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-[11.5px] text-muted-foreground">{BRAND.emiDisclaimer} Not a lending offer.</p>
        </div>
      </div>
    </div>
  );
}

export function ExchangeCreditsPage() {
  const { simulatedStaffName, simulatedRole } = useAppStore();
  const credits = useLiveQuery(() => db.exchangeCredits.toArray(), []) ?? [];
  const invoices = (useLiveQuery(() => db.invoices.toArray(), []) ?? []).filter((i) => i.outstandingPaise > 0);
  const [target, setTarget] = useState<ExchangeCredit | null>(null);
  const [invoiceId, setInvoiceId] = useState('');

  const handleAllocate = async () => {
    if (!target || !invoiceId) return;
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const amt = Math.min(target.remainingBalancePaise, inv.outstandingPaise);
    try {
      await allocateExchangeCredit(target.id, inv.id, amt, { userName: simulatedStaffName, role: simulatedRole });
      toast.success(`Allocated ${formatINR(amt)} from ${target.creditRef} to ${inv.invoiceNumber}.`);
      setTarget(null);
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  return (
    <div className="space-y-4">
      <PageHeader title="Exchange Credit Register" subtitle="Track trade-in credits separately from cash receipts and prevent duplicate allocation" />
      <DataTable<ExchangeCredit>
        data={credits}
        exportFilename="exchange-credits"
        columns={[
          { key: 'creditRef', header: 'Credit Ref', render: (r) => <span className="font-code text-[12px] font-semibold">{r.creditRef}</span> },
          { key: 'exchangeRef', header: 'Exchange Ref', render: (r) => <span className="font-code text-[11.5px]">{r.exchangeRef}</span> },
          { key: 'customerName', header: 'Customer' },
          { key: 'approvedAmountPaise', header: 'Approved', align: 'right', render: (r) => formatINR(r.approvedAmountPaise) },
          { key: 'allocatedAmountPaise', header: 'Allocated', align: 'right', render: (r) => formatINR(r.allocatedAmountPaise) },
          { key: 'remainingBalancePaise', header: 'Remaining', align: 'right', render: (r) => <strong>{formatINR(r.remainingBalancePaise)}</strong> },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
          {
            key: 'act',
            header: 'Action',
            sortable: false,
            render: (r) =>
              r.remainingBalancePaise > 0 ? (
                <button type="button" onClick={() => { setTarget(r); setInvoiceId(invoices[0]?.id ?? ''); }} className="text-[11.5px] font-medium text-primary hover:underline">
                  Allocate
                </button>
              ) : null,
          },
        ]}
      />
      <Modal open={!!target} onClose={() => setTarget(null)} title={`Allocate Credit ${target?.creditRef ?? ''}`}>
        <div className="space-y-4 text-[13px]">
          <p className="text-muted-foreground">Available Balance: <strong className="text-foreground">{formatINR(target?.remainingBalancePaise ?? 0)}</strong></p>
          <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background">
            {invoices.map((i) => (
              <option key={i.id} value={i.id}>
                {i.invoiceNumber} — {i.customerName} (Balance: {formatINR(i.outstandingPaise)})
              </option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTarget(null)} className="h-9 px-4 rounded-md border border-border">Cancel</button>
            <button type="button" disabled={!invoiceId} onClick={handleAllocate} className="h-9 px-4 rounded-md bg-primary text-primary-foreground font-medium">Allocate Credit</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
