import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import type { ColumnDef } from '@tanstack/react-table';
import { Plus } from 'lucide-react';
import { db, nextDocNumber, logActivity } from '@/database/db';
import { useUIStore } from '@/stores/uiStore';
import { calculateOldGoldExchange } from '@/domain/exchange';
import { gramsToMg } from '@/domain/weights';
import { rupeesToPaise } from '@/domain/pricing';
import { formatINR, formatGrams, formatDate } from '@/utils/format';
import { createId } from '@/utils/id';
import type { GoldExchange } from '@/types';
import {
  PageHeader,
  Button,
  Badge,
  Modal,
  Label,
  Input,
  Select,
  statusToBadgeTone,
  StatCard,
} from '@/components/ui/primitives';
import { DataTable } from '@/components/tables/DataTable';
import { toast } from 'sonner';

export const GoldExchangePage: React.FC = () => {
  const { selectedBranchId, activeUserName, activeRoleId } = useUIStore();
  const [modalOpen, setModalOpen] = useState(false);
  const [customerId, setCustomerId] = useState('cust-001');
  const [description, setDescription] = useState('Old 22K Gold Chain');
  const [grossGrams, setGrossGrams] = useState('14.500');
  const [impurityGrams, setImpurityGrams] = useState('0.350');
  const [fineness, setFineness] = useState('916');
  const [basis, setBasis] = useState<'FINE_24K' | 'ASSESSED_PURITY'>('FINE_24K');
  const [rateRupees, setRateRupees] = useState('7850');
  const [deductionPct, setDeductionPct] = useState('2');

  const exchanges = useLiveQuery(() => db.goldExchanges.toArray(), [], []);
  const customers = useLiveQuery(() => db.customers.toArray(), [], []);

  const scoped = useMemo(
    () =>
      exchanges
        .filter((e) => selectedBranchId === 'ALL' || e.branchId === selectedBranchId)
        .sort((a, b) => b.exchangeDate.localeCompare(a.exchangeDate)),
    [exchanges, selectedBranchId]
  );

  const preview = useMemo(
    () =>
      calculateOldGoldExchange({
        grossWeightMg: gramsToMg(Number(grossGrams) || 0),
        nonMetalWeightMg: gramsToMg(Number(impurityGrams) || 0),
        assessedFineness: Number(fineness) || 916,
        ratePurityBasis: basis,
        buyingRatePerGramPaise: rupeesToPaise(Number(rateRupees) || 0),
        deductionPercent: Number(deductionPct) || 0,
      }),
    [grossGrams, impurityGrams, fineness, basis, rateRupees, deductionPct]
  );

  const totalAvailCredit = scoped.reduce((s, e) => s + e.availableCreditPaise, 0);
  const totalNetWeight = scoped.reduce((s, e) => s + e.acceptedNetWeightMg, 0);

  const columns = useMemo<ColumnDef<GoldExchange>[]>(
    () => [
      { header: 'Exchange #', accessorKey: 'exchangeNumber', cell: ({ getValue }) => <span className="font-semibold text-primary">{getValue<string>()}</span> },
      { header: 'Date', accessorKey: 'exchangeDate', cell: ({ getValue }) => formatDate(getValue<string>()) },
      { header: 'Customer', accessorKey: 'customerName' },
      { header: 'Description', accessorKey: 'description' },
      { header: 'Purity', accessorKey: 'assessedPurityLabel' },
      { header: 'Net Wt', accessorKey: 'acceptedNetWeightMg', cell: ({ getValue }) => <span className="tabular-nums">{formatGrams(getValue<number>())}</span> },
      { header: 'Fine Wt', accessorKey: 'fineWeightMg', cell: ({ getValue }) => <span className="tabular-nums text-muted-foreground">{formatGrams(getValue<number>())}</span> },
      { header: 'Approved Value', accessorKey: 'approvedValuePaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums">{formatINR(getValue<number>())}</span> },
      { header: 'Avail. Credit', accessorKey: 'availableCreditPaise', cell: ({ getValue }) => <span className="font-semibold tabular-nums text-[var(--poeage-success)]">{formatINR(getValue<number>())}</span> },
      { header: 'Status', accessorKey: 'status', cell: ({ getValue }) => <Badge tone={statusToBadgeTone(getValue<string>())}>{getValue<string>().replace('_', ' ')}</Badge> },
    ],
    []
  );

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!preview.valid) {
      toast.error(preview.error ?? 'Invalid exchange calculation.');
      return;
    }
    const cust = customers.find((c) => c.id === customerId);
    const num = await nextDocNumber('EXCHANGE', 'POEAGE-EXG', 5);
    const now = new Date().toISOString();
    const record: GoldExchange = {
      id: createId(),
      exchangeNumber: num,
      exchangeDate: now,
      customerId: cust?.id ?? 'walk-in',
      customerName: cust?.name ?? 'Walk-in Customer',
      branchId: selectedBranchId === 'ALL' ? 'br-erode' : selectedBranchId,
      description,
      metal: 'GOLD',
      claimedPurityLabel: `${fineness}`,
      assessedPurityLabel: `Assessed / ${fineness}`,
      assessedFineness: Number(fineness),
      grossWeightMg: gramsToMg(Number(grossGrams)),
      nonMetalWeightMg: gramsToMg(Number(impurityGrams) || 0),
      acceptedNetWeightMg: preview.acceptedNetWeightMg,
      fineWeightMg: preview.fineWeightMg,
      ratePurityBasis: basis,
      buyingRatePerGramPaise: rupeesToPaise(Number(rateRupees)),
      grossValuationPaise: preview.grossValuationPaise,
      deductionPercent: Number(deductionPct) || 0,
      deductionAmountPaise: preview.deductionAmountPaise,
      additionalChargePaise: 0,
      calculatedValuePaise: preview.calculatedValuePaise,
      approvedValuePaise: preview.calculatedValuePaise,
      allocatedAmountPaise: 0,
      availableCreditPaise: preview.calculatedValuePaise,
      evaluatorName: activeUserName,
      condition: 'Demo assessment',
      status: 'CREDIT_AVAILABLE',
      createdAt: now,
      updatedAt: now,
    };
    await db.goldExchanges.add(record);
    await logActivity({
      userName: activeUserName,
      roleId: activeRoleId,
      action: 'CREATE_GOLD_EXCHANGE',
      module: 'Old Gold Exchange',
      entityRef: num,
      branchId: record.branchId,
      updatedSummary: `Approved exchange credit ${formatINR(record.approvedValuePaise)}`,
    });
    setModalOpen(false);
    toast.success(`Old gold exchange ${num} created & credit made available in POS.`);
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Old Gold Exchange"
        subtitle="Consistent purity-basis valuation preventing double purity deduction. Credits settle invoices separately from cash."
        actions={
          <Button size="sm" onClick={() => setModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" /> New Exchange Evaluation
          </Button>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <StatCard label="Total Evaluations" value={String(scoped.length)} tone="primary" />
        <StatCard label="Accepted Old Gold (Net)" value={formatGrams(totalNetWeight)} tone="gold" />
        <StatCard label="Unused Exchange Credits" value={formatINR(totalAvailCredit)} tone="success" />
      </div>

      <DataTable
        data={scoped}
        columns={columns}
        searchPlaceholder="Search exchange # or customer…"
        exportTitle="Old Gold Exchanges"
        exportHeaders={['Exchange #', 'Date', 'Customer', 'Purity', 'Net (g)', 'Approved (₹)', 'Avail Credit (₹)', 'Status']}
        exportRowMapper={(e) => [e.exchangeNumber, formatDate(e.exchangeDate), e.customerName, e.assessedPurityLabel, formatGrams(e.acceptedNetWeightMg, false), (e.approvedValuePaise / 100).toFixed(2), (e.availableCreditPaise / 100).toFixed(2), e.status]}
      />

      <Modal open={modalOpen} onOpenChange={setModalOpen} title="Evaluate Old Gold Jewellery" size="md">
        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <Label required>Customer</Label>
            <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.city})</option>)}
            </Select>
          </div>
          <div>
            <Label required>Item Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} required />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div><Label required>Gross Wt (g)</Label><Input type="number" step="0.001" value={grossGrams} onChange={(e) => setGrossGrams(e.target.value)} /></div>
            <div><Label>Impurity (g)</Label><Input type="number" step="0.001" value={impurityGrams} onChange={(e) => setImpurityGrams(e.target.value)} /></div>
            <div><Label required>Fineness</Label><Input type="number" min="1" max="1000" value={fineness} onChange={(e) => setFineness(e.target.value)} /></div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Rate Basis</Label>
              <Select value={basis} onChange={(e) => setBasis(e.target.value as any)}>
                <option value="FINE_24K">Pure 24K (Fine Wt)</option>
                <option value="ASSESSED_PURITY">Assessed (Net Wt)</option>
              </Select>
            </div>
            <div><Label required>Buying Rate (₹/g)</Label><Input type="number" value={rateRupees} onChange={(e) => setRateRupees(e.target.value)} /></div>
            <div><Label>Deduction (%)</Label><Input type="number" step="0.5" value={deductionPct} onChange={(e) => setDeductionPct(e.target.value)} /></div>
          </div>
          <div className="rounded-lg bg-champagne p-3 text-xs space-y-1 tabular-nums border border-border">
            <div className="flex justify-between"><span>Accepted Net Weight</span><span className="font-semibold">{formatGrams(preview.acceptedNetWeightMg)}</span></div>
            <div className="flex justify-between"><span>Evaluated Fine Weight</span><span>{formatGrams(preview.fineWeightMg)}</span></div>
            <div className="flex justify-between"><span>Gross Valuation</span><span>{formatINR(preview.grossValuationPaise)}</span></div>
            <div className="flex justify-between text-[var(--poeage-danger)]"><span>Deduction</span><span>-{formatINR(preview.deductionAmountPaise)}</span></div>
            <div className="flex justify-between font-bold text-primary border-t border-border pt-1"><span>Exchange Credit</span><span>{formatINR(preview.calculatedValuePaise)}</span></div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" disabled={!preview.valid}>Approve &amp; Issue Credit</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
