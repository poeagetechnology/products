import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Calculator, FileText, Save } from 'lucide-react';
import { db, nextReference } from '@/database/db';
import { BUILDING_TYPES, DEFAULT_PAYMENT_SCHEDULE } from '@/config/constants';
import { calculateProfessionalFeeEstimate } from '@/services/calculations/architecture';
import { exportDocumentPDF } from '@/services/export/exportService';
import { logActivity } from '@/services/activity';
import { Badge, Button, Card, Input, KPICard, Label, PageHeader, Select } from '@/components/ui/primitives';
import { formatINR, formatPercent, generateId } from '@/utils/format';

export const FeeEstimatorPage: React.FC = () => {
  const navigate = useNavigate();
  const clients = useLiveQuery(() => db.clients.toArray(), []) ?? [];
  const savedEstimates = useLiveQuery(() => db.feeEstimates.toArray(), []) ?? [];

  const [clientName, setClientName] = useState('New Prospective Client');
  const [projectName, setProjectName] = useState('Contemporary Courtyard Villa');
  const [buildingType, setBuildingType] = useState<string>(BUILDING_TYPES[1]);
  const [method, setMethod] = useState<'Fixed' | 'Percentage' | 'Area-based' | 'Time-based' | 'Hybrid'>('Percentage');
  const [constructionBudget, setConstructionBudget] = useState(35000000);
  const [feePercentage, setFeePercentage] = useState(6.0);
  const [fixedFee, setFixedFee] = useState(1800000);
  const [designArea, setDesignArea] = useState(8500);
  const [areaRate, setAreaRate] = useState(210);
  const [hours, setHours] = useState(720);
  const [hourlyBillingRate, setHourlyBillingRate] = useState(2600);
  const [internalHourlyCost, setInternalHourlyCost] = useState(950);
  const [consultantCost, setConsultantCost] = useState(350000);
  const [siteVisitsCount, setSiteVisitsCount] = useState(16);
  const [siteVisitFee, setSiteVisitFee] = useState(15000);
  const [overheadPct, setOverheadPct] = useState(15);
  const [discount, setDiscount] = useState(0);
  const [taxRate, setTaxRate] = useState(18);

  const result = useMemo(
    () =>
      calculateProfessionalFeeEstimate({
        method,
        fixedFee,
        constructionBudget,
        feePercentage,
        designArea,
        areaRate,
        hours,
        hourlyBillingRate,
        consultantCost,
        siteVisitsCount,
        siteVisitFee,
        internalHourlyCost,
        overheadPct,
        discount,
        taxRate,
      }),
    [
      method,
      fixedFee,
      constructionBudget,
      feePercentage,
      designArea,
      areaRate,
      hours,
      hourlyBillingRate,
      consultantCost,
      siteVisitsCount,
      siteVisitFee,
      internalHourlyCost,
      overheadPct,
      discount,
      taxRate,
    ],
  );

  async function saveEstimate() {
    const ref = await nextReference('EST');
    const now = new Date().toISOString();
    const id = generateId();
    await db.feeEstimates.add({
      id,
      estimateNumber: ref,
      clientName,
      projectName,
      buildingType,
      method,
      plotArea: 6000,
      builtUpArea: designArea,
      constructionBudget,
      feePercentage,
      areaRate,
      estimatedHours: hours,
      internalDesignCost: result.internalDesignCost,
      consultantCost: result.consultantCost,
      travelAndOverhead: result.overhead,
      totalEstimatedCost: result.totalEstimatedCost,
      proposedFee: result.netFee,
      grossProfit: result.grossProfit,
      grossMarginPct: result.grossMarginPct,
      taxRate: result.taxRate,
      finalFeeWithTax: result.finalFeeWithTax,
      status: 'Reviewed',
      createdAt: now,
      updatedAt: now,
    });
    await logActivity({
      action: 'Fee Estimate Saved',
      entityType: 'FeeEstimate',
      entityId: id,
      entityRef: ref,
      description: `Calculated ${method} fee estimate for ${projectName} (${formatINR(result.netFee)}).`,
    });
    toast.success(`Saved fee estimate ${ref}`);
  }

  async function convertToProposal() {
    const propRef = await nextReference('AP');
    const now = new Date().toISOString();
    const matchedClient = clients[0];
    const id = generateId();
    await db.proposals.add({
      id,
      proposalNumber: `${propRef}-R00`,
      baseNumber: propRef,
      revision: 'R00',
      clientId: matchedClient?.id ?? 'clt-1',
      clientName: clientName || matchedClient?.name || 'Client',
      projectName,
      buildingType,
      location: 'Coimbatore, Tamil Nadu',
      template: 'Architectural Signature',
      pricingMethod: method,
      constructionBudget,
      baseFee: result.baseFee,
      additionalServiceFees: 0,
      discount: result.discount,
      taxRate: result.taxRate,
      taxAmount: result.taxAmount,
      professionalFee: result.netFee,
      internalEstimatedCost: result.totalEstimatedCost,
      expectedMarginPct: result.grossMarginPct,
      proposalDate: now.slice(0, 10),
      validityDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      preparedBy: 'Ar. Karthik Subramanian',
      scopeItems: ['Site analysis', 'Concept design', 'Schematic design', 'Design development', 'Construction documentation'],
      deliverables: ['Concept presentation', 'Architectural floor plans', 'Elevations & sections', 'GFC set'],
      inclusions: ['2 revisions per stage', 'Periodic site reviews'],
      exclusions: ['Statutory fees', 'Soil investigation'],
      paymentSchedule: DEFAULT_PAYMENT_SCHEDULE.map((s) => ({
        stage: s.stage,
        percentage: s.percentage,
        amount: Math.round((result.netFee * s.percentage) / 100),
      })),
      includedRevisions: 2,
      includedSiteVisits: siteVisitsCount,
      isCurrentVersion: true,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
    });
    toast.success(`Proposal ${propRef}-R00 created from estimate!`);
    navigate('/proposals');
  }

  function downloadPDF() {
    exportDocumentPDF({
      filename: `fee-estimate-${projectName.toLowerCase().replace(/\s+/g, '-')}`,
      docType: 'Architectural Professional Fee Estimate',
      reference: 'EST-DRAFT',
      title: projectName,
      meta: [
        { label: 'Client', value: clientName },
        { label: 'Building Type', value: buildingType },
        { label: 'Pricing Method', value: method },
        { label: 'Est. Construction Budget (Ref)', value: formatINR(constructionBudget) },
      ],
      sections: [
        {
          heading: 'Fee Summary',
          content: `Base Professional Fee: ${formatINR(result.baseFee)} | Discount: ${formatINR(result.discount)} | Net Professional Fee: ${formatINR(result.netFee)} | Configured GST (${result.taxRate}%): ${formatINR(result.taxAmount)} | Final Proposed Fee (incl. tax): ${formatINR(result.finalFeeWithTax)}. Note: All fee percentages and rates are configurable fictional demonstration values.`,
        },
      ],
      table: {
        columns: ['Stage Milestone', 'Allocation %', 'Fee Amount (INR)'],
        rows: DEFAULT_PAYMENT_SCHEDULE.map((s) => [
          s.stage,
          `${s.percentage}%`,
          formatINR(Math.round((result.netFee * s.percentage) / 100)),
        ]),
      },
    });
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Architectural Professional Fee Estimator"
        subtitle="Configurable 5-method fee engine separating client construction budgets from studio fee revenue."
        badge="5 Pricing Methods"
        disclaimer="All fee percentages, hourly rates, and tax defaults are editable fictional demonstration values — not mandatory professional fee scales."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={downloadPDF}>
              <FileText className="h-3.5 w-3.5" /> PDF Summary
            </Button>
            <Button variant="outline" size="sm" onClick={saveEstimate}>
              <Save className="h-3.5 w-3.5" /> Save Estimate
            </Button>
            <Button variant="primary" size="sm" onClick={convertToProposal}>
              <Calculator className="h-3.5 w-3.5" /> Convert to Proposal
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard label="Proposed Net Fee" value={formatINR(result.netFee)} sublabel={`Base: ${formatINR(result.baseFee)}`} accent="navy" />
        <KPICard label="Total Est. Cost" value={formatINR(result.totalEstimatedCost)} sublabel="Internal + consultant + overhead" accent="warning" />
        <KPICard
          label="Gross Profit / Margin"
          value={`${formatINR(result.grossProfit)}`}
          sublabel={`Margin: ${formatPercent(result.grossMarginPct)}`}
          accent={result.grossMarginPct >= 25 ? 'success' : 'danger'}
        />
        <KPICard label="Final Fee (incl. GST)" value={formatINR(result.finalFeeWithTax)} sublabel={`GST (${result.taxRate}%): ${formatINR(result.taxAmount)}`} accent="terracotta" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Inputs */}
        <Card className="p-4 lg:col-span-2 space-y-4">
          <div className="flex items-center justify-between border-b border-[var(--border)] pb-2.5">
            <h3 className="text-sm font-semibold">Estimation Parameters</h3>
            <div className="flex gap-1 flex-wrap">
              {(['Fixed', 'Percentage', 'Area-based', 'Time-based', 'Hybrid'] as const).map((m) => (
                <Button
                  key={m}
                  variant={method === m ? 'primary' : 'outline'}
                  size="sm"
                  onClick={() => setMethod(m)}
                >
                  {m}
                </Button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <Label>Client Name</Label>
              <Input value={clientName} onChange={(e) => setClientName(e.target.value)} />
            </div>
            <div>
              <Label>Project Title</Label>
              <Input value={projectName} onChange={(e) => setProjectName(e.target.value)} />
            </div>
            <div>
              <Label>Building Type</Label>
              <Select value={buildingType} onChange={(e) => setBuildingType(e.target.value)}>
                {BUILDING_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Ref. Construction Budget (INR — not fee revenue)</Label>
              <Input type="number" value={constructionBudget} onChange={(e) => setConstructionBudget(Number(e.target.value))} />
            </div>

            {method === 'Fixed' && (
              <div>
                <Label>Agreed Fixed Professional Fee (INR)</Label>
                <Input type="number" value={fixedFee} onChange={(e) => setFixedFee(Number(e.target.value))} />
              </div>
            )}
            {method === 'Percentage' && (
              <div>
                <Label>Professional Fee Percentage (%)</Label>
                <Input type="number" step="0.1" value={feePercentage} onChange={(e) => setFeePercentage(Number(e.target.value))} />
              </div>
            )}
            {method === 'Area-based' && (
              <>
                <div>
                  <Label>Eligible Design Area (sq.ft)</Label>
                  <Input type="number" value={designArea} onChange={(e) => setDesignArea(Number(e.target.value))} />
                </div>
                <div>
                  <Label>Rate per sq.ft (INR)</Label>
                  <Input type="number" value={areaRate} onChange={(e) => setAreaRate(Number(e.target.value))} />
                </div>
              </>
            )}
            {method === 'Time-based' && (
              <>
                <div>
                  <Label>Estimated Studio Hours</Label>
                  <Input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
                </div>
                <div>
                  <Label>Avg. Hourly Billing Rate (INR)</Label>
                  <Input type="number" value={hourlyBillingRate} onChange={(e) => setHourlyBillingRate(Number(e.target.value))} />
                </div>
              </>
            )}
            {method === 'Hybrid' && (
              <>
                <div>
                  <Label>Base Fixed Design Fee (INR)</Label>
                  <Input type="number" value={fixedFee} onChange={(e) => setFixedFee(Number(e.target.value))} />
                </div>
                <div>
                  <Label>Included Site Visits × Fee</Label>
                  <div className="flex gap-2">
                    <Input type="number" value={siteVisitsCount} onChange={(e) => setSiteVisitsCount(Number(e.target.value))} />
                    <Input type="number" value={siteVisitFee} onChange={(e) => setSiteVisitFee(Number(e.target.value))} />
                  </div>
                </div>
              </>
            )}

            <div>
              <Label>Estimated Internal Team Hours</Label>
              <Input type="number" value={hours} onChange={(e) => setHours(Number(e.target.value))} />
            </div>
            <div>
              <Label>Avg. Internal Cost Rate / Hr (INR)</Label>
              <Input type="number" value={internalHourlyCost} onChange={(e) => setInternalHourlyCost(Number(e.target.value))} />
            </div>
            <div>
              <Label>External Consultant Cost Allowance (INR)</Label>
              <Input type="number" value={consultantCost} onChange={(e) => setConsultantCost(Number(e.target.value))} />
            </div>
            <div>
              <Label>Overhead Allocation (%)</Label>
              <Input type="number" value={overheadPct} onChange={(e) => setOverheadPct(Number(e.target.value))} />
            </div>
            <div>
              <Label>Commercial Discount (INR)</Label>
              <Input type="number" value={discount} onChange={(e) => setDiscount(Number(e.target.value))} />
            </div>
            <div>
              <Label>Configured GST Rate (%)</Label>
              <Input type="number" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))} />
            </div>
          </div>
        </Card>

        {/* Stage Payment Schedule Preview */}
        <Card className="p-4">
          <h3 className="text-sm font-semibold mb-1">Stage-wise Fee Schedule</h3>
          <p className="text-[11px] text-[var(--text-secondary)] mb-3">
            Configurable default billing milestones
          </p>
          <div className="divide-y divide-[var(--border)]">
            {DEFAULT_PAYMENT_SCHEDULE.map((s) => (
              <div key={s.stage} className="py-2 flex items-center justify-between text-xs">
                <div>
                  <div className="font-medium">{s.stage}</div>
                  <div className="text-[10px] text-[var(--text-secondary)] font-mono-tech">{s.percentage}%</div>
                </div>
                <span className="font-mono-tech font-semibold tabular-nums">
                  {formatINR(Math.round((result.netFee * s.percentage) / 100))}
                </span>
              </div>
            ))}
          </div>
          <div className="mt-4 pt-3 border-t border-[var(--border)] flex justify-between text-xs font-bold">
            <span>Saved Estimates</span>
            <Badge>{savedEstimates.length}</Badge>
          </div>
        </Card>
      </div>
    </div>
  );
};
