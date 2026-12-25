import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Check, ChevronLeft, ChevronRight, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { generateNextRef, logActivity } from '@/database/repositories/core';
import { useAppStore } from '@/stores/appStore';
import { calculateSolarEstimate } from '@/domain/solar-estimation/calculations';
import type { SolarSystemCategory } from '@/types/entities';
import { PageHeader, DemoBanner } from '@/components/common/PageHeader';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Label, SelectNative } from '@/components/ui/input';
import { formatCapacity, formatEnergy, formatINR, formatRupeesToPaise, generateId, todayISO } from '@/utils/format';

const STEPS = ['Customer Requirements', 'Equipment Selection', 'Energy Assumptions', 'Commercial Estimate', 'Review & Save'];

export function SolarEstimateBuilderPage() {
  const navigate = useNavigate();
  const { currentRole } = useAppStore();
  const customers = useLiveQuery(() => db.customers.toArray(), []) ?? [];
  const sites = useLiveQuery(() => db.customerSites.toArray(), []) ?? [];
  const products = useLiveQuery(() => db.products.toArray(), []) ?? [];

  const moduleProducts = useMemo(() => products.filter((p) => p.ratedWatts && p.ratedWatts > 0), [products]);
  const inverterProducts = useMemo(() => products.filter((p) => p.ratedAcKw && p.ratedAcKw > 0), [products]);

  const [step, setStep] = useState(0);
  const [customerId, setCustomerId] = useState('cus-1');
  const [siteId, setSiteId] = useState('site-1');
  const [systemCategory, setSystemCategory] = useState<SolarSystemCategory>('Residential Solar');
  const [targetDescription, setTargetDescription] = useState('Illustrative rooftop solar offset estimate');
  const [moduleProductId, setModuleProductId] = useState('prod-2');
  const [moduleQty, setModuleQty] = useState(10);
  const [inverterProductId, setInverterProductId] = useState('prod-5');
  const [inverterQty, setInverterQty] = useState(1);

  const [sunHoursPerDay, setSunHoursPerDay] = useState(4.5);
  const [performanceFactor, setPerformanceFactor] = useState(0.78);
  const [selfConsumptionPct, setSelfConsumptionPct] = useState(65);
  const [exportPct, setExportPct] = useState(35);
  const [variableRateRupees, setVariableRateRupees] = useState(7.5);
  const [exportCreditRupees, setExportCreditRupees] = useState(3.0);

  const [labourRupees, setLabourRupees] = useState(25000);
  const [installRupees, setInstallRupees] = useState(15000);
  const [transportRupees, setTransportRupees] = useState(5000);
  const [docsRupees, setDocsRupees] = useState(4000);
  const [discountRupees, setDiscountRupees] = useState(0);
  const [demoTaxPct, setDemoTaxPct] = useState(12);
  const [acknowledged, setAcknowledged] = useState(false);

  const selectedMod = moduleProducts.find((p) => p.id === moduleProductId) || moduleProducts[0];
  const selectedInv = inverterProducts.find((p) => p.id === inverterProductId) || inverterProducts[0];

  const equipmentCostPaise =
    (selectedMod ? selectedMod.sellingPricePaise * moduleQty : 0) +
    (selectedInv ? selectedInv.sellingPricePaise * inverterQty : 0);

  const calc = useMemo(
    () =>
      calculateSolarEstimate({
        moduleWattage: selectedMod?.ratedWatts || 550,
        moduleQty,
        inverterAcKw: selectedInv?.ratedAcKw || 5,
        inverterQty,
        sunHoursPerDay,
        performanceFactor,
        operatingDaysPerMonth: 30,
        operatingDaysPerYear: 365,
        selfConsumptionPct,
        exportPct,
        variableRatePaise: formatRupeesToPaise(variableRateRupees),
        exportCreditPaise: formatRupeesToPaise(exportCreditRupees),
        equipmentCostPaise,
        labourCostPaise: formatRupeesToPaise(labourRupees),
        installationChargesPaise: formatRupeesToPaise(installRupees),
        transportCostPaise: formatRupeesToPaise(transportRupees),
        documentationChargesPaise: formatRupeesToPaise(docsRupees),
        maintenancePackagePaise: 0,
        discountPaise: formatRupeesToPaise(discountRupees),
        demoTaxPct,
      }),
    [selectedMod, selectedInv, moduleQty, inverterQty, sunHoursPerDay, performanceFactor, selfConsumptionPct, exportPct, variableRateRupees, exportCreditRupees, equipmentCostPaise, labourRupees, installRupees, transportRupees, docsRupees, discountRupees, demoTaxPct]
  );

  const handleSave = async (convertToQuotation = false) => {
    if (!acknowledged) {
      toast.error('Please acknowledge the demonstration estimate disclaimer before saving.');
      return;
    }
    const now = new Date().toISOString();
    const refNumber = await generateNextRef('estimate');
    const estId = generateId();
    const cus = customers.find((c) => c.id === customerId) || customers[0];
    const site = sites.find((s) => s.id === siteId) || sites.find((s) => s.customerId === cus?.id) || sites[0];

    await db.solarSystemEstimates.add({
      id: estId,
      refNumber,
      customerId: cus.id,
      siteId: site.id,
      systemCategory,
      targetDescription,
      budgetReferencePaise: calc.totalEstimatedCostPaise,
      moduleProductId: selectedMod.id,
      moduleName: selectedMod.name,
      moduleWattage: selectedMod.ratedWatts || 550,
      moduleQty,
      inverterProductId: selectedInv.id,
      inverterName: selectedInv.name,
      inverterAcKw: selectedInv.ratedAcKw || 5,
      inverterQty,
      mountingCategory: 'Anodized Aluminium Rooftop Structure',
      sunHoursPerDay,
      performanceFactor,
      operatingDaysPerMonth: 30,
      operatingDaysPerYear: 365,
      selfConsumptionPct: calc.normalizedSelfConsumptionPct,
      exportPct: calc.normalizedExportPct,
      variableRatePaise: formatRupeesToPaise(variableRateRupees),
      exportCreditPaise: formatRupeesToPaise(exportCreditRupees),
      dcCapacityKwp: calc.dcCapacityKwp,
      acCapacityKw: calc.acCapacityKw,
      dailyGenerationKwh: calc.dailyGenerationKwh,
      monthlyGenerationKwh: calc.monthlyGenerationKwh,
      annualGenerationKwh: calc.annualGenerationKwh,
      annualSelfConsumedKwh: calc.annualSelfConsumedKwh,
      annualExportedKwh: calc.annualExportedKwh,
      annualBillReductionPaise: calc.annualBillReductionPaise,
      annualExportCreditPaise: calc.annualExportCreditPaise,
      annualTotalBenefitPaise: calc.annualTotalBenefitPaise,
      simplePaybackYears: calc.simplePaybackYears,
      equipmentCostPaise,
      labourCostPaise: formatRupeesToPaise(labourRupees),
      installationChargesPaise: formatRupeesToPaise(installRupees),
      transportCostPaise: formatRupeesToPaise(transportRupees),
      documentationChargesPaise: formatRupeesToPaise(docsRupees),
      maintenancePackagePaise: 0,
      discountPaise: formatRupeesToPaise(discountRupees),
      demoTaxPct,
      taxPaise: calc.taxPaise,
      totalEstimatedCostPaise: calc.totalEstimatedCostPaise,
      disclaimerAcknowledged: true,
      status: convertToQuotation ? 'Converted' : 'Completed',
      createdAt: now,
      updatedAt: now,
    });

    if (convertToQuotation) {
      const qtnRef = await generateNextRef('quotation');
      await db.quotations.add({
        id: generateId(),
        refNumber: qtnRef,
        revision: 1,
        customerId: cus.id,
        siteId: site.id,
        estimateId: estId,
        branchId: cus.branchId,
        proposalDate: todayISO(),
        validUntilDate: todayISO(),
        systemCategory,
        proposedDcKwp: calc.dcCapacityKwp,
        proposedAcKw: calc.acCapacityKw,
        estimatedDurationDays: 14,
        items: [
          { id: generateId(), productId: selectedMod.id, description: selectedMod.name, sku: selectedMod.sku, quantity: moduleQty, unit: 'Nos', unitPricePaise: selectedMod.sellingPricePaise, discountPaise: 0, taxPct: demoTaxPct, lineTotalPaise: Math.round(selectedMod.sellingPricePaise * moduleQty * (1 + demoTaxPct / 100)) },
          { id: generateId(), productId: selectedInv.id, description: selectedInv.name, sku: selectedInv.sku, quantity: inverterQty, unit: 'Nos', unitPricePaise: selectedInv.sellingPricePaise, discountPaise: 0, taxPct: demoTaxPct, lineTotalPaise: Math.round(selectedInv.sellingPricePaise * inverterQty * (1 + demoTaxPct / 100)) },
        ],
        subtotalPaise: calc.subtotalPaise,
        discountPaise: formatRupeesToPaise(discountRupees),
        taxPaise: calc.taxPaise,
        totalPaise: calc.totalEstimatedCostPaise,
        commercialTerms: 'Demonstration terms: 20/40/30/10 milestone schedule.',
        scopeOfWork: 'Supply of solar modules, inverter, mounting hardware, documentation, and handover.',
        exclusions: 'Civil changes and external utility charges.',
        warrantyTerms: 'Manufacturer warranty terms recorded separately.',
        status: 'Draft',
        createdAt: now,
        updatedAt: now,
      });
      await logActivity({ role: currentRole, module: 'Quotations', action: 'Created', recordRef: qtnRef, description: `Generated draft quotation from estimate ${refNumber}.`, linkPath: '/quotations' });
      toast.success(`Estimate ${refNumber} & Draft Quotation ${qtnRef} saved.`);
      navigate('/quotations');
      return;
    }

    await logActivity({ role: currentRole, module: 'Estimates', action: 'Created', recordRef: refNumber, description: `Created ${calc.dcCapacityKwp} kWp illustrative solar estimate.`, linkPath: '/solar-estimates' });
    toast.success(`Estimate ${refNumber} saved.`);
    navigate('/solar-estimates');
  };

  return (
    <div className="space-y-4">
      <DemoBanner message="Illustrative Estimator Only — Outputs are hypothetical arithmetic based on user-entered assumptions. Not an engineering design or guaranteed savings." />
      <PageHeader
        title="Solar System Estimate Builder"
        description="Transparent multi-step solar estimation with distinct DC array capacity (kWp) and AC inverter capacity (kW)."
        breadcrumbs={[{ label: 'Dashboard', to: '/dashboard' }, { label: 'Solar Estimates', to: '/solar-estimates' }, { label: 'New Estimate' }]}
      />

      {/* Stepper */}
      <div className="flex flex-wrap gap-2">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            onClick={() => setStep(idx)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              step === idx ? 'bg-primary text-primary-foreground border-primary' : idx < step ? 'bg-secondary text-foreground border-border' : 'bg-card text-muted-foreground border-border'
            }`}
          >
            {idx < step ? <Check className="h-3.5 w-3.5" /> : <span>{idx + 1}.</span>}
            {label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Step {step + 1}: {STEPS[step]}</CardTitle>
            <CardDescription>All inputs are editable demonstration assumptions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {step === 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Customer</Label>
                  <SelectNative value={customerId} onChange={(e) => { setCustomerId(e.target.value); const firstSite = sites.find((s) => s.customerId === e.target.value); if (firstSite) setSiteId(firstSite.id); }}>
                    {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </SelectNative>
                </div>
                <div>
                  <Label>Site</Label>
                  <SelectNative value={siteId} onChange={(e) => setSiteId(e.target.value)}>
                    {sites.filter((s) => s.customerId === customerId).map((s) => <option key={s.id} value={s.id}>{s.siteName}</option>)}
                  </SelectNative>
                </div>
                <div>
                  <Label>System Category</Label>
                  <SelectNative value={systemCategory} onChange={(e) => setSystemCategory(e.target.value as SolarSystemCategory)}>
                    <option value="Residential Solar">Residential Solar</option>
                    <option value="Commercial Solar">Commercial Solar</option>
                    <option value="Industrial Solar">Industrial Solar</option>
                    <option value="Grid-Connected Rooftop Solar">Grid-Connected Rooftop Solar</option>
                    <option value="Hybrid Solar">Hybrid Solar</option>
                    <option value="Off-Grid Solar">Off-Grid Solar</option>
                  </SelectNative>
                </div>
                <div>
                  <Label>Target Description</Label>
                  <Input value={targetDescription} onChange={(e) => setTargetDescription(e.target.value)} />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label>Solar PV Module</Label>
                  <SelectNative value={moduleProductId} onChange={(e) => setModuleProductId(e.target.value)}>
                    {moduleProducts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.ratedWatts}W — {formatINR(p.sellingPricePaise)})</option>)}
                  </SelectNative>
                </div>
                <div>
                  <Label>Module Quantity</Label>
                  <Input type="number" min={1} value={moduleQty} onChange={(e) => setModuleQty(Math.max(1, Number(e.target.value)))} />
                </div>
                <div>
                  <Label>Inverter</Label>
                  <SelectNative value={inverterProductId} onChange={(e) => setInverterProductId(e.target.value)}>
                    {inverterProducts.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.ratedAcKw} kW AC — {formatINR(p.sellingPricePaise)})</option>)}
                  </SelectNative>
                </div>
                <div>
                  <Label>Inverter Quantity</Label>
                  <Input type="number" min={1} value={inverterQty} onChange={(e) => setInverterQty(Math.max(1, Number(e.target.value)))} />
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><Label>Equivalent Daily Sun-Hours (Assumption)</Label><Input type="number" step="0.1" min={0} max={12} value={sunHoursPerDay} onChange={(e) => setSunHoursPerDay(Number(e.target.value))} /></div>
                <div><Label>Performance Factor (0.1 – 1.0)</Label><Input type="number" step="0.01" min={0.1} max={1} value={performanceFactor} onChange={(e) => setPerformanceFactor(Number(e.target.value))} /></div>
                <div><Label>Self-Consumption (%)</Label><Input type="number" min={0} max={100} value={selfConsumptionPct} onChange={(e) => setSelfConsumptionPct(Number(e.target.value))} /></div>
                <div><Label>Grid Export (%)</Label><Input type="number" min={0} max={100} value={exportPct} onChange={(e) => setExportPct(Number(e.target.value))} /></div>
                <div><Label>Variable Electricity Rate (₹/kWh)</Label><Input type="number" step="0.1" min={0} value={variableRateRupees} onChange={(e) => setVariableRateRupees(Number(e.target.value))} /></div>
                <div><Label>Fictional Export Credit Rate (₹/kWh)</Label><Input type="number" step="0.1" min={0} value={exportCreditRupees} onChange={(e) => setExportCreditRupees(Number(e.target.value))} /></div>
              </div>
            )}

            {step === 3 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><Label>Equipment Subtotal (Auto)</Label><Input value={formatINR(equipmentCostPaise)} disabled /></div>
                <div><Label>Labour Cost (₹)</Label><Input type="number" min={0} value={labourRupees} onChange={(e) => setLabourRupees(Number(e.target.value))} /></div>
                <div><Label>Installation Charges (₹)</Label><Input type="number" min={0} value={installRupees} onChange={(e) => setInstallRupees(Number(e.target.value))} /></div>
                <div><Label>Transportation (₹)</Label><Input type="number" min={0} value={transportRupees} onChange={(e) => setTransportRupees(Number(e.target.value))} /></div>
                <div><Label>Documentation Charges (₹)</Label><Input type="number" min={0} value={docsRupees} onChange={(e) => setDocsRupees(Number(e.target.value))} /></div>
                <div><Label>Discount (₹)</Label><Input type="number" min={0} value={discountRupees} onChange={(e) => setDiscountRupees(Number(e.target.value))} /></div>
                <div><Label>Configurable Demo Tax (%)</Label><Input type="number" min={0} max={50} value={demoTaxPct} onChange={(e) => setDemoTaxPct(Number(e.target.value))} /></div>
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <div className="rounded-md warm-highlight border border-[#E9A82D]/40 p-3.5 text-xs text-[#5C410A] dark:text-[#F7C65C]">
                  <strong>Important Disclaimer:</strong> This simple model uses user-entered fictional assumptions and excludes financing, panel degradation, maintenance expenses, fixed electricity charges, and tariff changes. It is <strong>not</strong> an approved engineering design, safety certification, or guaranteed commercial outcome.
                </div>
                <label className="flex items-start gap-2.5 text-sm cursor-pointer">
                  <input type="checkbox" checked={acknowledged} onChange={(e) => setAcknowledged(e.target.checked)} className="mt-1 rounded border-input" />
                  <span>I acknowledge that this estimate is an illustrative demonstration scenario and not a guaranteed or certified engineering proposal.</span>
                </label>
                <div className="flex flex-wrap gap-2 pt-2">
                  <Button onClick={() => handleSave(false)} disabled={!acknowledged}>Save Estimate Only</Button>
                  <Button variant="accent" onClick={() => handleSave(true)} disabled={!acknowledged}>
                    <FileText className="h-4 w-4" /> Save &amp; Create Draft Quotation
                  </Button>
                </div>
              </div>
            )}

            <div className="flex justify-between pt-4 border-t">
              <Button variant="outline" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
                <ChevronLeft className="h-4 w-4" /> Previous
              </Button>
              {step < STEPS.length - 1 && (
                <Button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Live Summary Panel */}
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>Live Illustrative Summary</CardTitle>
            <CardDescription>Auto-calculated from entered assumptions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-md bg-secondary/50"><div className="text-[11px] text-muted-foreground">DC Array</div><div className="font-mono-tech font-semibold text-primary">{formatCapacity(calc.dcCapacityKwp, 'kWp')}</div></div>
              <div className="p-2.5 rounded-md bg-secondary/50"><div className="text-[11px] text-muted-foreground">AC Inverter</div><div className="font-mono-tech font-semibold">{formatCapacity(calc.acCapacityKw, 'kW')}</div></div>
            </div>
            <div className="space-y-1.5 border-t pt-2.5 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Daily Gen (illus.)</span><span className="font-mono-tech">{formatEnergy(calc.dailyGenerationKwh, 1)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Monthly Gen (illus.)</span><span className="font-mono-tech">{formatEnergy(calc.monthlyGenerationKwh, 0)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Annual Gen (illus.)</span><span className="font-mono-tech font-semibold">{formatEnergy(calc.annualGenerationKwh, 0)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Self-Consumed ({calc.normalizedSelfConsumptionPct}%)</span><span className="font-mono-tech">{formatEnergy(calc.annualSelfConsumedKwh, 0)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Exported ({calc.normalizedExportPct}%)</span><span className="font-mono-tech">{formatEnergy(calc.annualExportedKwh, 0)}</span></div>
            </div>
            <div className="space-y-1.5 border-t pt-2.5 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Annual Bill Reduction*</span><span className="tabular-nums">{formatINR(calc.annualBillReductionPaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Annual Export Credit*</span><span className="tabular-nums">{formatINR(calc.annualExportCreditPaise)}</span></div>
              <div className="flex justify-between font-medium"><span>Simple Payback*</span><span className="tabular-nums">{calc.simplePaybackYears !== null ? `${calc.simplePaybackYears} yrs` : 'Not available'}</span></div>
            </div>
            <div className="space-y-1 border-t pt-2.5">
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Subtotal</span><span className="tabular-nums">{formatINR(calc.subtotalPaise)}</span></div>
              <div className="flex justify-between text-xs"><span className="text-muted-foreground">Demo Tax ({demoTaxPct}%)</span><span className="tabular-nums">{formatINR(calc.taxPaise)}</span></div>
              <div className="flex justify-between font-heading text-base font-semibold pt-1"><span>Est. Total</span><span className="tabular-nums text-primary">{formatINR(calc.totalEstimatedCostPaise)}</span></div>
            </div>
            <p className="text-[10px] text-muted-foreground">*Hypothetical illustration only; excludes fixed charges, degradation &amp; financing.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
