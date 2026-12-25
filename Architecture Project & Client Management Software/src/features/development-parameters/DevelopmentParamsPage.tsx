import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { BRANDING } from '@/config/branding';
import { calculateDevelopmentParameters } from '@/services/calculations/architecture';
import { Badge, Card, Input, KPICard, Label, PageHeader } from '@/components/ui/primitives';
import { formatNumber } from '@/utils/format';

export const DevelopmentParamsPage: React.FC = () => {
  const [plotWidth, setPlotWidth] = useState(60);
  const [plotDepth, setPlotDepth] = useState(90);
  const [permissibleFsi, setPermissibleFsi] = useState(2.0);
  const [proposedFsiCountedArea, setProposedFsiCountedArea] = useState(9200);
  const [maxGroundCoveragePct, setMaxGroundCoveragePct] = useState(60);
  const [proposedFootprintArea, setProposedFootprintArea] = useState(2800);
  const [frontSetback, setFrontSetback] = useState(15);
  const [rearSetback, setRearSetback] = useState(10);
  const [leftSetback, setLeftSetback] = useState(8);
  const [rightSetback, setRightSetback] = useState(8);
  const [ruleSourceRef, setRuleSourceRef] = useState('Recorded Local Rule Ref — verify with authority');

  const plotArea = plotWidth * plotDepth;
  const result = useMemo(
    () =>
      calculateDevelopmentParameters({
        plotArea,
        permissibleFsi,
        proposedFsiCountedArea,
        maxGroundCoveragePct,
        proposedFootprintArea,
        plotWidth,
        plotDepth,
        frontSetback,
        rearSetback,
        leftSetback,
        rightSetback,
      }),
    [
      plotArea,
      permissibleFsi,
      proposedFsiCountedArea,
      maxGroundCoveragePct,
      proposedFootprintArea,
      plotWidth,
      plotDepth,
      frontSetback,
      rearSetback,
      leftSetback,
      rightSetback,
    ],
  );

  return (
    <div className="space-y-4">
      <PageHeader
        title="Preliminary Development Parameter Calculator"
        subtitle="Explicitly recorded FSI/FAR, ground coverage, and rectangular setback envelope calculations."
        badge="Preliminary Tool"
        disclaimer={BRANDING.regulatoryDisclaimer}
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KPICard
          label="Permissible FSI Area"
          value={`${formatNumber(result.permissibleFsiArea)} sq.ft`}
          sublabel={`Plot: ${formatNumber(plotArea)} sq.ft`}
          accent="navy"
        />
        <KPICard
          label="Proposed FSI"
          value={result.proposedFsi}
          sublabel={`Limit: ${permissibleFsi}`}
          accent={result.fsiExceeded ? 'danger' : 'success'}
        />
        <KPICard
          label="Ground Coverage"
          value={`${result.proposedGroundCoveragePct}%`}
          sublabel={`Max: ${maxGroundCoveragePct}% (${formatNumber(result.maxGroundCoverageArea)} sq.ft)`}
          accent={result.coverageExceeded ? 'danger' : 'success'}
        />
        <KPICard
          label="Setback Envelope"
          value={`${formatNumber(result.envelopeArea)} sq.ft`}
          sublabel={`${result.envelopeWidth} ft × ${result.envelopeDepth} ft`}
          accent="terracotta"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="p-4 lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <Label>Plot Width (ft)</Label>
            <Input type="number" value={plotWidth} onChange={(e) => setPlotWidth(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Plot Depth (ft)</Label>
            <Input type="number" value={plotDepth} onChange={(e) => setPlotDepth(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Recorded Permissible FSI / FAR</Label>
            <Input type="number" step="0.1" value={permissibleFsi} onChange={(e) => setPermissibleFsi(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Proposed FSI-Counted Area (sq.ft)</Label>
            <Input type="number" value={proposedFsiCountedArea} onChange={(e) => setProposedFsiCountedArea(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Recorded Max Ground Coverage (%)</Label>
            <Input type="number" value={maxGroundCoveragePct} onChange={(e) => setMaxGroundCoveragePct(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Proposed Building Footprint (sq.ft)</Label>
            <Input type="number" value={proposedFootprintArea} onChange={(e) => setProposedFootprintArea(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Front Setback (ft)</Label>
            <Input type="number" value={frontSetback} onChange={(e) => setFrontSetback(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Rear Setback (ft)</Label>
            <Input type="number" value={rearSetback} onChange={(e) => setRearSetback(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Left Setback (ft)</Label>
            <Input type="number" value={leftSetback} onChange={(e) => setLeftSetback(Math.max(0, Number(e.target.value)))} />
          </div>
          <div>
            <Label>Right Setback (ft)</Label>
            <Input type="number" value={rightSetback} onChange={(e) => setRightSetback(Math.max(0, Number(e.target.value)))} />
          </div>
          <div className="sm:col-span-2">
            <Label>Rule Source Reference (Required for traceability)</Label>
            <Input value={ruleSourceRef} onChange={(e) => setRuleSourceRef(e.target.value)} />
          </div>
        </Card>

        <Card className="p-4 flex flex-col gap-3">
          <h3 className="text-sm font-semibold">Setback Envelope Schematic</h3>
          <div className="blueprint-grid rounded-md border border-[var(--border)] p-4 flex items-center justify-center min-h-[200px]">
            <div
              className="relative border-2 border-[#243b53] dark:border-[#a9c5de] bg-[#243b53]/5 flex items-center justify-center"
              style={{ width: 200, height: 180 }}
            >
              <div
                className="border-2 border-dashed border-[#b85c38] bg-[#b85c38]/15 flex items-center justify-center text-center p-1"
                style={{
                  width: `${Math.max(15, (result.envelopeWidth / Math.max(1, plotWidth)) * 100)}%`,
                  height: `${Math.max(15, (result.envelopeDepth / Math.max(1, plotDepth)) * 100)}%`,
                }}
              >
                <span className="font-mono-tech text-[10px] font-semibold text-[#b85c38]">
                  {result.envelopeWidth}′ × {result.envelopeDepth}′
                </span>
              </div>
              <span className="absolute -bottom-5 text-[10px] font-mono-tech text-[var(--text-secondary)]">
                Front ({frontSetback}′) · Width {plotWidth}′
              </span>
            </div>
          </div>

          <div className="space-y-2 mt-2">
            {result.warnings.length === 0 ? (
              <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 rounded p-2.5">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>All proposed values are within recorded demonstration parameters.</span>
              </div>
            ) : (
              result.warnings.map((w, i) => (
                <div key={i} className="flex items-start gap-2 text-xs text-rose-700 dark:text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded p-2.5">
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{w}</span>
                </div>
              ))
            )}
            <Badge variant="mono" className="w-full justify-center py-1">
              Not statutory compliance certification
            </Badge>
          </div>
        </Card>
      </div>
    </div>
  );
};
