import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { allocateExchangeCredit } from '@/database/transactions';
import { useAppStore } from '@/stores/appStore';
import { PageHeader } from '@/components/ui/Primitives';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/dialogs/Modal';
import { calculateEMI } from '@/domain/calculations';
import { BRAND } from '@/config/brand';
import { formatDate, formatINR, toPaise } from '@/lib/utils';
import type { ExchangeCredit } from '@/types/models';

export function EMICalculatorPage() {
  const [price, setPrice] = useState(1250000);
  const [down, setDown] = useState(250000);
  const [rate, setRate] = useState(8.9);
  const [tenure, setTenure] = useState(60);

  const principalPaise = toPaise(Math.max(0, price - down));
  const result = useMemo(() => calculateEMI(principalPaise, rate, tenure), [principalPaise, rate, tenure]);

  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle EMI Calculator" subtitle={BRAND.emiDisclaimer} />
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="panel-card p-5 space-y-4">
          <h2 className="section-title">Illustrative Parameters</h2>
          <div>
            <label className="text-[12px] font-medium block mb-1">Vehicle On-Road Price (₹)</label>
            <input type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-medium block mb-1">Down Payment (₹)</label>
            <input type="number" value={down} onChange={(e) => setDown(Number(e.target.value))} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-medium block mb-1">Annual Interest Rate (%) — supports 0%</label>
            <input type="number" step="0.1" value={rate} onChange={(e) => setRate(Number(e.target.value))} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
          <div>
            <label className="text-[12px] font-medium block mb-1">Tenure (Months)</label>
            <input type="number" min="1" max="120" value={tenure} onChange={(e) => setTenure(Math.max(1, Number(e.target.value)))} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]" />
          </div>
        </div>

        <div className="lg:col-span-2 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
            <div className="panel-card p-4">
              <div className="text-[12px] text-muted-foreground">Estimated Monthly EMI</div>
              <div className="kpi-value text-primary mt-1.5">{formatINR(result.monthlyEmiPaise)}</div>
            </div>
            <div className="panel-card p-4">
              <div className="text-[12px] text-muted-foreground">Total Est. Interest</div>
              <div className="kpi-value mt-1.5">{formatINR(result.totalInterestPaise)}</div>
            </div>
            <div className="panel-card p-4">
              <div className="text-[12px] text-muted-foreground">Total Repayment</div>
              <div className="kpi-value mt-1.5">{formatINR(result.totalRepaymentPaise)}</div>
            </div>
          </div>

          <div className="panel-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <h3 className="font-display font-semibold text-[14px]">Sample Amortisation Schedule (First 24 Months)</h3>
              <span className="text-[11px] text-amber-700 dark:text-amber-300 font-medium">{BRAND.emiDisclaimer}</span>
            </div>
            <div className="overflow-x-auto max-h-[340px]">
              <table className="w-full text-[12.5px]">
                <thead className="bg-surface sticky top-0 border-b border-border">
                  <tr>
                    <th className="px-3 py-2 text-left">Month</th>
                    <th className="px-3 py-2 text-right">EMI</th>
                    <th className="px-3 py-2 text-right">Principal</th>
                    <th className="px-3 py-2 text-right">Interest</th>
                    <th className="px-3 py-2 text-right">Remaining Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/70">
                  {result.schedule.slice(0, 24).map((r) => (
                    <tr key={r.month}>
                      <td className="px-3 py-2 font-code">{r.month}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.emiPaise)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.principalPaise)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.interestPaise)}</td>
                      <td className="px-3 py-2 text-right tabular-nums font-medium">{formatINR(r.balancePaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function FinanceRequestsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const reqs = useLiveQuery(() => db.financeRequests.toArray(), []) ?? [];
  const partners = useLiveQuery(() => db.financePartners.toArray(), []) ?? [];
  const rows = branchId === 'all' ? reqs : reqs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Finance Coordination Requests" subtitle="Locally recorded demonstration financing workflows (no real lending or credit checks)" />
      <DataTable
        data={rows}
        exportFilename="finance-requests"
        columns={[
          { key: 'requestRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.requestRef}</span>, accessor: (r) => r.requestRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'partner', header: 'Partner (Demo)', accessor: (r) => partners.find((p) => p.id === r.partnerId)?.name ?? '—' },
          { key: 'loanAmountPaise', header: 'Loan Amt.', align: 'right', render: (r) => formatINR(r.loanAmountPaise), accessor: (r) => r.loanAmountPaise },
          { key: 'estimatedEmiPaise', header: 'Est. EMI', align: 'right', render: (r) => formatINR(r.estimatedEmiPaise), accessor: (r) => r.estimatedEmiPaise },
          { key: 'tenureMonths', header: 'Tenure', align: 'center', accessor: (r) => `${r.tenureMonths}m` },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function FinancePartnersPage() {
  const partners = useLiveQuery(() => db.financePartners.toArray(), []) ?? [];
  return (
    <div className="space-y-5">
      <PageHeader title="Finance Partners" subtitle="Fictional demonstration financing institutions and illustrative rate bands" />
      <DataTable
        data={partners}
        exportFilename="finance-partners"
        columns={[
          { key: 'code', header: 'Code', render: (p) => <span className="font-code text-[12px]">{p.code}</span>, accessor: (p) => p.code },
          { key: 'name', header: 'Partner Name', accessor: (p) => p.name },
          { key: 'category', header: 'Category', accessor: (p) => p.category },
          { key: 'indicativeRatePct', header: 'Illustrative Rate', align: 'right', render: (p) => `${p.indicativeRatePct}%`, accessor: (p) => p.indicativeRatePct },
          { key: 'contactPerson', header: 'Contact', accessor: (p) => p.contactPerson },
        ]}
      />
    </div>
  );
}

export function InsurancePage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.insuranceRecords.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Insurance Quotations & Policies" subtitle="Simulated demonstration insurance records (no live policy issuance)" />
      <DataTable
        data={rows}
        exportFilename="insurance-records"
        columns={[
          { key: 'policyRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.policyRef}</span>, accessor: (r) => r.policyRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'providerName', header: 'Provider (Demo)', accessor: (r) => r.providerName },
          { key: 'coverageCategory', header: 'Coverage', accessor: (r) => r.coverageCategory },
          { key: 'quotedPremiumPaise', header: 'Est. Premium', align: 'right', render: (r) => formatINR(r.quotedPremiumPaise), accessor: (r) => r.quotedPremiumPaise },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function RegistrationPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.registrationRecords.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Registration Coordination" subtitle="Local administrative checklist tracker (no government portal integration)" />
      <DataTable
        data={rows}
        exportFilename="registration-records"
        columns={[
          { key: 'regRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.regRef}</span>, accessor: (r) => r.regRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'demoChassis', header: 'Demo Chassis', render: (r) => <span className="font-code text-[11px]">{r.demoChassis}</span>, accessor: (r) => r.demoChassis },
          { key: 'demoRegNumber', header: 'Demo Reg #', render: (r) => <span className="font-code text-[11px]">{r.demoRegNumber ?? 'Pending'}</span>, accessor: (r) => r.demoRegNumber ?? '' },
          { key: 'feeEstimatePaise', header: 'Fee Est.', align: 'right', render: (r) => formatINR(r.feeEstimatePaise), accessor: (r) => r.feeEstimatePaise },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function ExchangeEnquiriesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.exchangeEnquiries.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Vehicle Exchange Enquiries" subtitle="Trade-in enquiries linked to customer upgrades and evaluations" />
      <DataTable
        data={rows}
        exportFilename="exchange-enquiries"
        columns={[
          { key: 'exchangeRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.exchangeRef}</span>, accessor: (r) => r.exchangeRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'vehicle', header: 'Existing Vehicle', accessor: (r) => `${r.year} ${r.existingBrand} ${r.existingModel}` },
          { key: 'odometerKm', header: 'Odo (km)', align: 'right', accessor: (r) => r.odometerKm.toLocaleString() },
          { key: 'condition', header: 'Condition', accessor: (r) => r.condition },
          { key: 'expectedValuePaise', header: 'Expected', align: 'right', render: (r) => formatINR(r.expectedValuePaise), accessor: (r) => r.expectedValuePaise },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function ExchangeEvaluationsPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.exchangeEvaluations.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Exchange Vehicle Evaluations" subtitle="Manual demonstration assessment breakdown (baseline, age, condition, refurbishment)" />
      <DataTable
        data={rows}
        exportFilename="exchange-evaluations"
        columns={[
          { key: 'evaluationRef', header: 'Ref', render: (r) => <span className="font-code text-[12px]">{r.evaluationRef}</span>, accessor: (r) => r.evaluationRef },
          { key: 'customerName', header: 'Customer', accessor: (r) => r.customerName },
          { key: 'vehicleLabel', header: 'Vehicle', accessor: (r) => r.vehicleLabel },
          { key: 'baselineValuePaise', header: 'Baseline', align: 'right', render: (r) => formatINR(r.baselineValuePaise), accessor: (r) => r.baselineValuePaise },
          { key: 'refurbishmentEstimatePaise', header: 'Refurb. Est.', align: 'right', render: (r) => formatINR(r.refurbishmentEstimatePaise), accessor: (r) => r.refurbishmentEstimatePaise },
          { key: 'approvedValuePaise', header: 'Approved Val.', align: 'right', render: (r) => formatINR(r.approvedValuePaise), accessor: (r) => r.approvedValuePaise },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function AcquiredVehiclesPage() {
  const branchId = useAppStore((s) => s.selectedBranchId);
  const recs = useLiveQuery(() => db.acquiredVehicles.toArray(), []) ?? [];
  const rows = branchId === 'all' ? recs : recs.filter((r) => r.branchId === branchId);
  return (
    <div className="space-y-5">
      <PageHeader title="Acquired Exchange Vehicles" subtitle="Trade-in inventory kept strictly separate from new dealership vehicle stock" />
      <DataTable
        data={rows}
        exportFilename="acquired-vehicles"
        columns={[
          { key: 'demoIdentifier', header: 'ID', render: (r) => <span className="font-code text-[12px]">{r.demoIdentifier}</span>, accessor: (r) => r.demoIdentifier },
          { key: 'vehicle', header: 'Vehicle', accessor: (r) => `${r.year} ${r.brand} ${r.model}` },
          { key: 'conditionGrade', header: 'Grade', align: 'center', accessor: (r) => r.conditionGrade },
          { key: 'acquisitionValuePaise', header: 'Acq. Value', align: 'right', render: (r) => formatINR(r.acquisitionValuePaise), accessor: (r) => r.acquisitionValuePaise },
          { key: 'disposition', header: 'Disposition', accessor: (r) => r.disposition },
          { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} />, accessor: (r) => r.status },
        ]}
      />
    </div>
  );
}

export function ExchangeCreditsPage() {
  const { selectedBranchId: branchId, simulatedRole, simulatedStaffName } = useAppStore();
  const [allocCredit, setAllocCredit] = useState<ExchangeCredit | null>(null);
  const [invoiceId, setInvoiceId] = useState('');
  const credits = useLiveQuery(() => db.exchangeCredits.toArray(), []) ?? [];
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? [];
  const rows = branchId === 'all' ? credits : credits.filter((c) => c.branchId === branchId);

  const handleAllocate = async () => {
    if (!allocCredit || !invoiceId) return;
    const inv = invoices.find((i) => i.id === invoiceId);
    if (!inv) return;
    const amt = Math.min(allocCredit.remainingBalancePaise, inv.outstandingPaise);
    try {
      await allocateExchangeCredit(allocCredit.id, inv.id, amt, { userName: simulatedStaffName, role: simulatedRole });
      toast.success(`Allocated ${formatINR(amt)} to ${inv.invoiceNumber}`);
      setAllocCredit(null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to allocate');
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Exchange Credit Register" subtitle="Prevents duplicate allocation of exchange credits to sales invoices" />
      <DataTable
        data={rows}
        exportFilename="exchange-credits"
        columns={[
          { key: 'creditRef', header: 'Credit Ref', render: (c) => <span className="font-code text-[12px]">{c.creditRef}</span>, accessor: (c) => c.creditRef },
          { key: 'customerName', header: 'Customer', accessor: (c) => c.customerName },
          { key: 'approvedAmountPaise', header: 'Approved', align: 'right', render: (c) => formatINR(c.approvedAmountPaise), accessor: (c) => c.approvedAmountPaise },
          { key: 'allocatedAmountPaise', header: 'Allocated', align: 'right', render: (c) => formatINR(c.allocatedAmountPaise), accessor: (c) => c.allocatedAmountPaise },
          { key: 'remainingBalancePaise', header: 'Remaining', align: 'right', render: (c) => formatINR(c.remainingBalancePaise), accessor: (c) => c.remainingBalancePaise },
          { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} />, accessor: (c) => c.status },
          {
            key: 'act', header: 'Action', sortable: false,
            render: (c) => c.remainingBalancePaise > 0 ? (
              <button onClick={() => setAllocCredit(c)} className="text-[11.5px] font-medium text-primary hover:underline">Allocate</button>
            ) : <span className="text-[11px] text-muted-foreground">Used</span>,
          },
        ]}
      />
      <Modal open={!!allocCredit} onClose={() => setAllocCredit(null)} title={`Allocate Credit ${allocCredit?.creditRef ?? ''}`}>
        <div className="space-y-3">
          <p className="text-[12.5px]">Available Balance: <strong>{allocCredit ? formatINR(allocCredit.remainingBalancePaise) : ''}</strong></p>
          <select value={invoiceId} onChange={(e) => setInvoiceId(e.target.value)} className="w-full h-9 px-3 rounded-md border border-input bg-background text-[13px]">
            <option value="">Select open sales invoice…</option>
            {invoices.filter((i) => i.outstandingPaise > 0).map((i) => (
              <option key={i.id} value={i.id}>{i.invoiceNumber} — {i.customerName} (Due {formatINR(i.outstandingPaise)})</option>
            ))}
          </select>
          <div className="flex justify-end gap-2">
            <button onClick={() => setAllocCredit(null)} className="h-9 px-4 rounded-md border border-border text-[13px]">Cancel</button>
            <button onClick={handleAllocate} disabled={!invoiceId} className="h-9 px-4 rounded-md bg-primary text-primary-foreground text-[13px] font-medium disabled:opacity-40">Apply Credit</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
