import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calculator } from 'lucide-react';
import { DataTable } from '@/components/tables/DataTable';
import { Modal } from '@/components/common/Modal';
import { PageHeader } from '@/components/common/PageHeader';
import { StatusBadge } from '@/components/common/StatusBadge';
import { db } from '@/database/db';
import { estimateIncomeTax } from '@/services/calculation.service';
import { formatDate, formatINR, maskPAN } from '@/utils/format';

export function IncomeTaxPage() {
  const [calcOpen, setCalcOpen] = useState(false);
  const [grossIncome, setGrossIncome] = useState(1250000);
  const [oldDeductions, setOldDeductions] = useState(200000);

  const returns = useLiveQuery(() => db.incomeTaxReturns.filter((r) => !r.isArchived).toArray(), []) ?? [];
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const ruleSets = useLiveQuery(() => db.taxRuleSets.toArray(), []) ?? [];
  const clientMap = useMemo(() => new Map(clients.map((c) => [c.id, c])), [clients]);

  const newRule = ruleSets.find((r) => r.regime === 'New');
  const oldRule = ruleSets.find((r) => r.regime === 'Old');

  const newEst = estimateIncomeTax(Math.max(0, grossIncome - (newRule?.standardDeduction ?? 75000)), newRule);
  const oldEst = estimateIncomeTax(Math.max(0, grossIncome - (oldRule?.standardDeduction ?? 50000) - oldDeductions), oldRule);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Income Tax Returns (ITR)"
        description="Track ITR-1 to ITR-7 preparation, versioned assessment-year rule sets, and internal filing records. All estimates are demonstration calculations."
        badge="Demo Estimates"
        actions={
          <button type="button" onClick={() => setCalcOpen(true)} className="inline-flex items-center gap-1.5 rounded-md bg-navy px-3 py-1.5 text-xs font-semibold text-white hover:bg-tealbrand">
            <Calculator className="h-3.5 w-3.5" /> Regime Comparison
          </button>
        }
      />

      <DataTable
        data={returns}
        exportTitle="Income Tax Returns"
        exportFilename="poeage-ca-itr"
        columns={[
          { accessorKey: 'referenceNo', header: 'Ref' },
          { id: 'client', header: 'Client', cell: ({ row }) => clientMap.get(row.original.clientId)?.legalBusinessName || '—' },
          { id: 'pan', header: 'Masked PAN', cell: ({ row }) => <span className="font-mono text-xs">{maskPAN(clientMap.get(row.original.clientId)?.pan)}</span> },
          { accessorKey: 'assessmentYear', header: 'AY' },
          { accessorKey: 'returnCategory', header: 'Form' },
          { accessorKey: 'taxRegime', header: 'Regime' },
          { accessorKey: 'grossTotalIncome', header: 'GTI', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.grossTotalIncome)}</span> },
          { accessorKey: 'estimatedTaxLiability', header: 'Est. Tax', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.estimatedTaxLiability)}</span> },
          { accessorKey: 'dueDate', header: 'Due Date', cell: ({ row }) => formatDate(row.original.dueDate) },
          { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
        ]}
      />

      <Modal open={calcOpen} onClose={() => setCalcOpen(false)} title="Old vs New Regime Illustrative Comparison" subtitle="Uses configurable demo rule sets. Not a certified statutory tax computation.">
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div><label className="font-medium">Gross Total Income (INR)</label><input type="number" value={grossIncome} onChange={(e) => setGrossIncome(Number(e.target.value))} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
            <div><label className="font-medium">Old Regime Deductions (80C/80D/etc.)</label><input type="number" value={oldDeductions} onChange={(e) => setOldDeductions(Number(e.target.value))} className="mt-1 h-9 w-full rounded border border-input bg-background px-2.5 tabular-nums" /></div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-tealbrand/30 bg-tealbrand/5 p-4">
              <div className="font-heading text-sm font-bold text-tealbrand">New Regime (Demo Config)</div>
              <div className="mt-2 space-y-1 tabular-nums">
                <div>Tax before Cess: {formatINR(newEst.taxBeforeCess)}</div>
                <div>Cess (4%): {formatINR(newEst.cess)}</div>
                <div className="pt-1 border-t border-border text-sm font-bold">Total Est. Tax: {formatINR(newEst.totalTax)}</div>
              </div>
            </div>
            <div className="rounded-lg border border-border bg-muted/30 p-4">
              <div className="font-heading text-sm font-bold">Old Regime (Demo Config)</div>
              <div className="mt-2 space-y-1 tabular-nums">
                <div>Tax before Cess: {formatINR(oldEst.taxBeforeCess)}</div>
                <div>Cess (4%): {formatINR(oldEst.cess)}</div>
                <div className="pt-1 border-t border-border text-sm font-bold">Total Est. Tax: {formatINR(oldEst.totalTax)}</div>
              </div>
            </div>
          </div>
        </div>
      </Modal>
    </div>
  );
}
