import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Calculator, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateVehicleValuation } from '@/domain/valuation/valuationEngine';
import { usePermission } from '@/stores/useAppStore';
import { Button, Card, DemoNotice, Field, Input, PageHeader, Select, StatusBadge } from '@/components/ui/Primitives';
import { formatCurrency, generateId } from '@/utils/format';
import type { ConditionGrade } from '@/types/models';

export function ValuationsPage() {
  const canApprove = usePermission('approveValuations');
  const comparables = useLiveQuery(() => db.comparables.toArray(), []) || [];
  const valuations = useLiveQuery(() => db.valuations.toArray(), []) || [];

  const [brandFilter, setBrandFilter] = useState('Hyundai');
  const [manufacturingYear, setYear] = useState(2021);
  const [odometerKm, setOdo] = useState(40000);
  const [conditionGrade, setGrade] = useState<ConditionGrade>('B');
  const [refurbCost, setRefurb] = useState(20000);
  const [sellingExp, setSellingExp] = useState(12000);
  const [targetMarginPct, setMarginPct] = useState(12);
  const [sellerExpected, setSellerExpected] = useState(1220000);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const matchingComps = useMemo(
    () => comparables.filter((c) => !brandFilter || c.brand === brandFilter),
    [comparables, brandFilter]
  );

  const selectedComps = useMemo(() => {
    const picked = comparables.filter((c) => selectedIds.includes(c.id));
    return picked.length > 0 ? picked : matchingComps.slice(0, 3);
  }, [comparables, selectedIds, matchingComps]);

  const result = useMemo(
    () =>
      calculateVehicleValuation({
        manufacturingYear,
        odometerKm,
        conditionGrade,
        comparables: selectedComps,
        estimatedRefurbishmentCost: refurbCost,
        estimatedSellingExpenses: sellingExp,
        targetGrossMarginPct: targetMarginPct,
        sellerExpectedPrice: sellerExpected,
      }),
    [manufacturingYear, odometerKm, conditionGrade, selectedComps, refurbCost, sellingExp, targetMarginPct, sellerExpected]
  );

  const toggleComp = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleSaveValuation = async () => {
    if (!result.hasSufficientData) {
      toast.error('Select at least one comparable record first.');
      return;
    }
    const ref = `VAL-${701 + valuations.length + 1}`;
    await db.valuations.add({
      id: generateId(),
      reference: ref,
      brand: brandFilter,
      model: selectedComps[0]?.model || 'Model',
      variant: selectedComps[0]?.variant || 'Standard',
      manufacturingYear,
      odometerKm,
      conditionGrade,
      selectedComparableIds: selectedComps.map((c) => c.id),
      baselineComparableValue: result.baselineComparableValue,
      ageAdjustment: result.ageAdjustment,
      odometerAdjustment: result.odometerAdjustment,
      conditionAdjustment: result.conditionAdjustment,
      estimatedRefurbishmentCost: refurbCost,
      estimatedSellingExpenses: sellingExp,
      targetGrossMargin: result.targetGrossMarginAmount,
      sellerExpectedPrice: sellerExpected,
      indicativeResaleValue: result.indicativeResaleValue,
      suggestedAcquisitionCeiling: result.suggestedAcquisitionCeiling,
      proposedPurchaseOffer: result.proposedPurchaseOffer,
      estimatedTotalInvestment: result.estimatedTotalInvestment,
      estimatedGrossProfit: result.estimatedGrossProfit,
      explanation: result.explanation,
      status: 'Awaiting Approval',
      createdAt: new Date().toISOString().slice(0, 10),
    });
    toast.success(`Saved valuation ${ref} for approval.`);
  };

  const approveValuation = async (id: string) => {
    if (!canApprove) {
      toast.error('Role lacks valuation approval permission.');
      return;
    }
    await db.valuations.update(id, { status: 'Approved', approvedBy: 'Demo Approver' });
    toast.success('Valuation approved.');
  };

  const uniqueBrands = Array.from(new Set(comparables.map((c) => c.brand))).sort();

  return (
    <div className="space-y-4">
      <PageHeader
        title="Used Vehicle Valuation Engine"
        description="Explainable local comparable-based valuation calculator. Explicit refurbishment costs are separated from condition desirability adjustments to avoid double-counting."
        actions={
          <Button size="sm" onClick={handleSaveValuation}>
            <Calculator className="h-3.5 w-3.5" /> Save Valuation Record
          </Button>
        }
      />

      <DemoNotice text="All valuation figures are illustrative internal demonstration estimates derived from fictional local comparables. No live market pricing APIs are used." />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        <Card className="xl:col-span-5 p-4 space-y-3">
          <h2 className="text-sm font-heading font-bold">Valuation Inputs</h2>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Brand (Filter Comparables)">
              <Select value={brandFilter} onChange={(e) => { setBrandFilter(e.target.value); setSelectedIds([]); }}>
                {uniqueBrands.map((b) => <option key={b} value={b}>{b}</option>)}
              </Select>
            </Field>
            <Field label="Manufacturing Year">
              <Input type="number" value={manufacturingYear} onChange={(e) => setYear(Number(e.target.value))} />
            </Field>
            <Field label="Odometer (km)">
              <Input type="number" value={odometerKm} onChange={(e) => setOdo(Number(e.target.value))} />
            </Field>
            <Field label="Observed Grade">
              <Select value={conditionGrade} onChange={(e) => setGrade(e.target.value as ConditionGrade)}>
                <option value="A">Grade A (+3%)</option>
                <option value="B">Grade B (Baseline)</option>
                <option value="C">Grade C (-2.5%)</option>
                <option value="D">Grade D (-6%)</option>
              </Select>
            </Field>
            <Field label="Est. Refurbishment (₹)">
              <Input type="number" value={refurbCost} onChange={(e) => setRefurb(Number(e.target.value))} />
            </Field>
            <Field label="Est. Selling Expenses (₹)">
              <Input type="number" value={sellingExp} onChange={(e) => setSellingExp(Number(e.target.value))} />
            </Field>
            <Field label="Target Margin (%)">
              <Input type="number" value={targetMarginPct} onChange={(e) => setMarginPct(Number(e.target.value))} />
            </Field>
            <Field label="Seller Expected (₹)">
              <Input type="number" value={sellerExpected} onChange={(e) => setSellerExpected(Number(e.target.value))} />
            </Field>
          </div>

          <div className="pt-2 border-t border-border">
            <div className="text-xs font-semibold mb-2">
              Select Local Comparables ({selectedComps.length} active)
            </div>
            <div className="max-h-48 overflow-y-auto space-y-1.5">
              {matchingComps.map((c) => {
                const checked = selectedIds.length === 0 ? selectedComps.some((sc) => sc.id === c.id) : selectedIds.includes(c.id);
                return (
                  <label key={c.id} className="flex items-center justify-between gap-2 text-xs p-2 rounded border border-border cursor-pointer hover:bg-surface-secondary/50">
                    <span className="flex items-center gap-2 min-w-0">
                      <input type="checkbox" checked={checked} onChange={() => toggleComp(c.id)} />
                      <span className="truncate">{c.brand} {c.model} {c.manufacturingYear} • {c.city}</span>
                    </span>
                    <span className="font-mono-id shrink-0">
                      {formatCurrency(c.completedSalePrice ?? c.askingPrice, true)}
                      {c.completedSalePrice ? ' (Sold)' : ' (Ask)'}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </Card>

        <div className="xl:col-span-7 space-y-4">
          <Card className="p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-heading font-bold">Calculated Breakdown</h2>
              <span className="text-[11px] text-muted-foreground">{result.dataSufficiencyNote}</span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-surface-secondary/60">
                <div className="text-[11px] text-muted-foreground">Comparable Median</div>
                <div className="text-lg font-heading font-bold tabular-nums">{formatCurrency(result.baselineComparableValue)}</div>
              </div>
              <div className="p-3 rounded-lg bg-primary/10">
                <div className="text-[11px] text-primary font-medium">Indicative Resale</div>
                <div className="text-lg font-heading font-bold tabular-nums text-primary">{formatCurrency(result.indicativeResaleValue)}</div>
              </div>
              <div className="p-3 rounded-lg bg-accent/10">
                <div className="text-[11px] text-accent font-medium">Acquisition Ceiling</div>
                <div className="text-lg font-heading font-bold tabular-nums text-accent">{formatCurrency(result.suggestedAcquisitionCeiling)}</div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs border-t border-border pt-3">
              <div><span className="text-muted-foreground block">Age Adj.</span><span className="font-mono-id font-semibold">{formatCurrency(result.ageAdjustment)}</span></div>
              <div><span className="text-muted-foreground block">Odometer Adj.</span><span className="font-mono-id font-semibold">{formatCurrency(result.odometerAdjustment)}</span></div>
              <div><span className="text-muted-foreground block">Grade Desirability</span><span className="font-mono-id font-semibold">{formatCurrency(result.conditionAdjustment)}</span></div>
              <div><span className="text-muted-foreground block">Est. Gross Profit</span><span className="font-mono-id font-bold text-[#16834D]">{formatCurrency(result.estimatedGrossProfit)}</span></div>
            </div>

            <p className="text-xs text-muted-foreground bg-surface-secondary/40 rounded-md p-3 leading-relaxed">
              {result.explanation}
            </p>
          </Card>

          <Card className="p-4 space-y-2.5">
            <h3 className="text-sm font-heading font-bold">Saved Valuation Records ({valuations.length})</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="border-b border-border text-[10.5px] uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-2">Ref</th>
                    <th className="py-2 px-2">Vehicle</th>
                    <th className="py-2 px-2">Ceiling</th>
                    <th className="py-2 px-2">Proposed</th>
                    <th className="py-2 px-2">Status</th>
                    <th className="py-2 pl-2">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {valuations.slice(0, 10).map((val) => (
                    <tr key={val.id}>
                      <td className="py-2 pr-2 font-mono-id font-semibold">{val.reference}</td>
                      <td className="py-2 px-2">{val.brand} {val.model} {val.manufacturingYear}</td>
                      <td className="py-2 px-2 tabular-nums">{formatCurrency(val.suggestedAcquisitionCeiling)}</td>
                      <td className="py-2 px-2 tabular-nums font-medium">{formatCurrency(val.proposedPurchaseOffer)}</td>
                      <td className="py-2 px-2"><StatusBadge status={val.status} /></td>
                      <td className="py-2 pl-2">
                        {val.status === 'Awaiting Approval' && (
                          <Button size="xs" variant="outline" onClick={() => approveValuation(val.id)}>
                            <CheckCircle2 className="h-3 w-3" /> Approve
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
