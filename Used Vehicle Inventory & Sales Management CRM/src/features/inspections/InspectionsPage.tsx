import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { calculateConditionAssessment } from '@/domain/inspection/conditionEngine';
import { DamageMap } from '@/components/vehicle-diagrams/DamageMap';
import { Button, Card, DemoNotice, GradeBadge, PageHeader, Select } from '@/components/ui/Primitives';
import { formatCurrency } from '@/utils/format';
import type { DamageAnnotation, InspectionChecklistItem, InspectionItemStatus } from '@/types/models';

export function InspectionsPage() {
  const inspections = useLiveQuery(() => db.inspections.toArray(), []) || [];
  const [selectedId, setSelectedId] = useState<string>('');
  const [activeSection, setActiveSection] = useState<'Checklist' | 'Damage Map'>('Checklist');

  const active = useMemo(
    () => inspections.find((i) => i.id === selectedId) || inspections[0],
    [inspections, selectedId]
  );

  const [draftItems, setDraftItems] = useState<InspectionChecklistItem[] | null>(null);
  const [draftAnnotations, setDraftAnnotations] = useState<DamageAnnotation[] | null>(null);

  const items = draftItems ?? active?.items ?? [];
  const annotations = draftAnnotations ?? active?.damageAnnotations ?? [];
  const assessment = useMemo(() => calculateConditionAssessment(items), [items]);
  const totalDamageEst = useMemo(
    () => annotations.reduce((s, a) => s + a.estimatedRepairAmount, 0),
    [annotations]
  );

  const selectInspection = (id: string) => {
    setSelectedId(id);
    setDraftItems(null);
    setDraftAnnotations(null);
  };

  const updateItemStatus = (itemId: string, status: InspectionItemStatus) => {
    const next = items.map((it) => (it.id === itemId ? { ...it, status } : it));
    setDraftItems(next);
  };

  const handleSave = async () => {
    if (!active) return;
    await db.inspections.update(active.id, {
      items,
      damageAnnotations: annotations,
      completionPercent: assessment.completionPercent,
      categoryScores: assessment.categoryScores,
      overallScore: assessment.overallScore,
      conditionGrade: assessment.conditionGrade,
      estimatedRefurbCost: Math.max(active.estimatedRefurbCost, totalDamageEst),
    });
    if (active.vehicleId) {
      await db.vehicles.update(active.vehicleId, { conditionGrade: assessment.conditionGrade });
    }
    setDraftItems(null);
    setDraftAnnotations(null);
    toast.success(`Saved inspection ${active.reference} — ${assessment.label}`);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title="Vehicle Inspections & Condition Assessment"
        description="Multi-section operational condition checklist, interactive schematic damage mapping, and live condition scoring."
        actions={
          <Button size="sm" onClick={handleSave} disabled={!active}>
            <Save className="h-3.5 w-3.5" /> Save Assessment
          </Button>
        }
      />

      <DemoNotice text="Inspection records are fictional operational observations. A high condition score does NOT certify mechanical safety, accident-free status, roadworthiness, or legal compliance." />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Sidebar list */}
        <Card className="lg:col-span-3 p-3 space-y-2 max-h-[75vh] overflow-y-auto">
          <div className="text-xs font-semibold text-muted-foreground uppercase px-1">
            Inspections ({inspections.length})
          </div>
          {inspections.map((insp) => {
            const isSel = active?.id === insp.id;
            return (
              <button
                key={insp.id}
                type="button"
                onClick={() => selectInspection(insp.id)}
                className={`w-full text-left p-2.5 rounded-lg border transition-colors ${
                  isSel
                    ? 'border-primary bg-primary/5'
                    : 'border-border hover:bg-surface-secondary/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono-id text-[11px] font-semibold">{insp.reference}</span>
                  <GradeBadge grade={insp.conditionGrade} />
                </div>
                <div className="text-xs font-medium text-foreground mt-0.5 truncate">
                  {insp.brand} {insp.model} ({insp.manufacturingYear})
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {insp.demoRegRef} • {insp.completionPercent}% checked
                </div>
              </button>
            );
          })}
        </Card>

        {/* Active Inspection Workspace */}
        <div className="lg:col-span-9 space-y-4">
          {active && (
            <>
              <Card className="p-4">
                <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                  <div>
                    <h2 className="text-base font-heading font-bold">
                      {active.brand} {active.model} {active.variant} ({active.manufacturingYear})
                    </h2>
                    <p className="text-xs text-muted-foreground">
                      {active.reference} • {active.demoRegRef} • Evaluator: {active.evaluatorName}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <GradeBadge grade={assessment.conditionGrade} />
                    <div className="text-right">
                      <div className="text-lg font-heading font-bold leading-none">
                        {assessment.conditionGrade === 'Incomplete' ? '—' : `${assessment.overallScore}/100`}
                      </div>
                      <div className="text-[10.5px] text-muted-foreground">{assessment.completionPercent}% complete</div>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                  {Object.entries(assessment.categoryScores).map(([k, v]) => (
                    <div key={k} className="p-2 rounded-md bg-surface-secondary/60">
                      <div className="capitalize text-[10.5px] text-muted-foreground">{k}</div>
                      <div className="text-sm font-bold tabular-nums">{v}%</div>
                    </div>
                  ))}
                  <div className="p-2 rounded-md bg-accent/10">
                    <div className="text-[10.5px] text-muted-foreground">Damage Est.</div>
                    <div className="text-sm font-bold tabular-nums text-accent">{formatCurrency(totalDamageEst)}</div>
                  </div>
                </div>
              </Card>

              <div className="flex gap-2">
                <Button size="sm" variant={activeSection === 'Checklist' ? 'primary' : 'outline'} onClick={() => setActiveSection('Checklist')}>
                  Inspection Checklist ({items.length})
                </Button>
                <Button size="sm" variant={activeSection === 'Damage Map' ? 'primary' : 'outline'} onClick={() => setActiveSection('Damage Map')}>
                  Interactive Damage Map ({annotations.length})
                </Button>
              </div>

              {activeSection === 'Checklist' ? (
                <Card className="p-4 space-y-4">
                  {(['Exterior', 'Interior', 'Mechanical', 'Documentation'] as const).map((section) => (
                    <div key={section} className="space-y-2">
                      <h3 className="text-xs font-heading font-bold uppercase tracking-wide text-primary border-b border-border pb-1">
                        {section} Observations
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                        {items
                          .filter((it) => it.section === section)
                          .map((it) => (
                            <div key={it.id} className="flex items-center justify-between gap-2 p-2 rounded-md border border-border/70">
                              <span className="text-xs text-foreground truncate">{it.label}</span>
                              <Select
                                value={it.status}
                                onChange={(e) => updateItemStatus(it.id, e.target.value as InspectionItemStatus)}
                                className="h-7 text-[11px] w-[170px] shrink-0"
                              >
                                <option value="Satisfactory Observation">Satisfactory Observation</option>
                                <option value="Attention Required">Attention Required</option>
                                <option value="Further Inspection Required">Further Inspection Required</option>
                                <option value="Not Checked">Not Checked</option>
                              </Select>
                            </div>
                          ))}
                      </div>
                    </div>
                  ))}
                </Card>
              ) : (
                <Card className="p-4">
                  <DamageMap
                    annotations={annotations}
                    onChange={(next) => setDraftAnnotations(next)}
                  />
                </Card>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
