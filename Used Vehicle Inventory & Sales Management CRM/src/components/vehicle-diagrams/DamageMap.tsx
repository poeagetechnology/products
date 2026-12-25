import { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import type { DamageAnnotation } from '@/types/models';
import { Button, Field, Input, Select } from '@/components/ui/Primitives';
import { cn } from '@/utils/cn';
import { formatCurrency, generateId } from '@/utils/format';

const VIEWS: { id: DamageAnnotation['view']; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'rear', label: 'Rear' },
  { id: 'left', label: 'Left Side' },
  { id: 'right', label: 'Right Side' },
  { id: 'top', label: 'Top View' },
];

const SEVERITY_COLOR: Record<DamageAnnotation['severity'], string> = {
  Minor: '#A97018',
  Moderate: '#B66F2E',
  Major: '#C84242',
};

interface DamageMapProps {
  annotations: DamageAnnotation[];
  onChange?: (next: DamageAnnotation[]) => void;
  readOnly?: boolean;
}

function ViewSchematic({ view }: { view: DamageAnnotation['view'] }) {
  if (view === 'front' || view === 'rear') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full">
        <rect x="65" y="45" width="190" height="115" rx="22" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
        <path d="M88 45 L108 18 L212 18 L232 45" fill="none" stroke="currentColor" strokeWidth="2" opacity="0.45" />
        <rect x="92" y="54" width="136" height="36" rx="6" fill="currentColor" opacity="0.08" stroke="currentColor" strokeOpacity="0.3" />
        <rect x="78" y="106" width="38" height="16" rx="4" fill="currentColor" opacity="0.12" />
        <rect x="204" y="106" width="38" height="16" rx="4" fill="currentColor" opacity="0.12" />
        <rect x="118" y="132" width="84" height="18" rx="4" fill="none" stroke="currentColor" strokeOpacity="0.3" />
        <rect x="68" y="160" width="32" height="18" rx="4" fill="currentColor" opacity="0.35" />
        <rect x="220" y="160" width="32" height="18" rx="4" fill="currentColor" opacity="0.35" />
        <text x="160" y="118" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.45" fontWeight="600">
          {view === 'front' ? 'FRONT BUMPER / GRILLE' : 'REAR BUMPER / BOOT'}
        </text>
      </svg>
    );
  }
  if (view === 'top') {
    return (
      <svg viewBox="0 0 320 200" className="w-full h-full">
        <rect x="42" y="46" width="236" height="108" rx="26" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.5" />
        <rect x="108" y="58" width="110" height="84" rx="12" fill="currentColor" opacity="0.08" stroke="currentColor" strokeOpacity="0.3" />
        <line x1="163" y1="46" x2="163" y2="154" stroke="currentColor" strokeOpacity="0.2" strokeDasharray="4 4" />
        <text x="160" y="104" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.45" fontWeight="600">
          ROOF • BONNET • BOOT
        </text>
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 320 200" className="w-full h-full">
      <path
        d="M35 138 L52 138 C56 116 74 106 92 106 C110 106 126 116 130 138 L194 138 C198 116 216 106 234 106 C252 106 268 116 272 138 L290 138 L286 96 L246 86 L212 52 L106 52 L72 86 L36 96 Z"
        fill="currentColor"
        fillOpacity="0.05"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeOpacity="0.5"
      />
      <circle cx="92" cy="138" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeOpacity="0.45" />
      <circle cx="234" cy="138" r="20" fill="none" stroke="currentColor" strokeWidth="3" strokeOpacity="0.45" />
      <line x1="160" y1="54" x2="160" y2="132" stroke="currentColor" strokeOpacity="0.28" />
      <text x="160" y="178" textAnchor="middle" fontSize="11" fill="currentColor" opacity="0.45" fontWeight="600">
        {view === 'left' ? 'LEFT SIDE PROFILE' : 'RIGHT SIDE PROFILE'}
      </text>
    </svg>
  );
}

export function DamageMap({ annotations, onChange, readOnly = false }: DamageMapProps) {
  const [activeView, setActiveView] = useState<DamageAnnotation['view']>('front');
  const [zone, setZone] = useState('Front Bumper');
  const [issueType, setIssueType] = useState<DamageAnnotation['issueType']>('Scratch');
  const [severity, setSeverity] = useState<DamageAnnotation['severity']>('Minor');
  const [cost, setCost] = useState(2500);
  const [note, setNote] = useState('');

  const viewMarkers = annotations.filter((a) => a.view === activeView);

  const handleSvgClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (readOnly || !onChange) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 100);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 100);
    onChange([
      ...annotations,
      {
        id: generateId(),
        view: activeView,
        x,
        y,
        zone: zone || `${activeView} panel`,
        issueType,
        severity,
        estimatedRepairAmount: cost,
        note: note || `${severity} ${issueType.toLowerCase()} observed.`,
      },
    ]);
    setNote('');
  };

  const handleAddForm = () => {
    if (readOnly || !onChange) return;
    onChange([
      ...annotations,
      {
        id: generateId(),
        view: activeView,
        x: 35 + ((annotations.length * 13) % 35),
        y: 45 + ((annotations.length * 9) % 30),
        zone,
        issueType,
        severity,
        estimatedRepairAmount: cost,
        note: note || `${severity} ${issueType.toLowerCase()} recorded.`,
      },
    ]);
    setNote('');
  };

  const remove = (id: string) => {
    onChange?.(annotations.filter((a) => a.id !== id));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {VIEWS.map((v) => {
          const count = annotations.filter((a) => a.view === v.id).length;
          return (
            <button
              key={v.id}
              type="button"
              onClick={() => setActiveView(v.id)}
              className={cn(
                'px-3 py-1.5 rounded-md text-xs font-medium border transition-colors',
                activeView === v.id
                  ? 'bg-primary text-primary-foreground border-primary'
                  : 'bg-card border-border text-foreground hover:bg-surface-secondary'
              )}
            >
              {v.label} {count > 0 && <span className="ml-1 opacity-80">({count})</span>}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
        <div
          onClick={handleSvgClick}
          className={cn(
            'lg:col-span-3 relative aspect-[16/10] rounded-lg border border-border bg-surface-secondary/40 text-foreground overflow-hidden select-none',
            !readOnly && 'cursor-crosshair'
          )}
          title={readOnly ? 'Condition markers' : 'Click diagram to drop a condition marker'}
        >
          <ViewSchematic view={activeView} />
          {viewMarkers.map((m) => {
            const globalIndex = annotations.findIndex((a) => a.id === m.id) + 1;
            return (
              <div
                key={m.id}
                style={{
                  left: `${m.x}%`,
                  top: `${m.y}%`,
                  backgroundColor: SEVERITY_COLOR[m.severity],
                }}
                className="absolute -translate-x-1/2 -translate-y-1/2 h-6 w-6 rounded-full text-white text-[11px] font-bold flex items-center justify-center shadow-md ring-2 ring-white"
                title={`${m.zone}: ${m.issueType} (${m.severity}) — ${formatCurrency(m.estimatedRepairAmount)}`}
              >
                {globalIndex}
              </div>
            );
          })}
          {!readOnly && (
            <div className="absolute bottom-2 left-3 text-[10.5px] text-muted-foreground">
              Click anywhere on the schematic to add a marker (or use the accessible form).
            </div>
          )}
        </div>

        <div className="lg:col-span-2 space-y-3">
          {!readOnly && (
            <div className="rounded-lg border border-border bg-card p-3 space-y-2.5">
              <div className="text-xs font-semibold text-foreground">Add Condition Observation</div>
              <div className="grid grid-cols-2 gap-2">
                <Field label="Zone">
                  <Input value={zone} onChange={(e) => setZone(e.target.value)} className="h-8 text-xs" />
                </Field>
                <Field label="Issue">
                  <Select value={issueType} onChange={(e) => setIssueType(e.target.value as any)} className="h-8 text-xs">
                    <option value="Dent">Dent</option>
                    <option value="Scratch">Scratch</option>
                    <option value="Paint Damage">Paint Damage</option>
                    <option value="Corrosion">Corrosion</option>
                    <option value="Crack">Crack</option>
                    <option value="Other">Other</option>
                  </Select>
                </Field>
                <Field label="Severity">
                  <Select value={severity} onChange={(e) => setSeverity(e.target.value as any)} className="h-8 text-xs">
                    <option value="Minor">Minor</option>
                    <option value="Moderate">Moderate</option>
                    <option value="Major">Major</option>
                  </Select>
                </Field>
                <Field label="Est. Repair (₹)">
                  <Input
                    type="number"
                    value={cost}
                    onChange={(e) => setCost(Number(e.target.value))}
                    className="h-8 text-xs"
                  />
                </Field>
              </div>
              <Field label="Evaluator Note">
                <Input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Describe observation…" className="h-8 text-xs" />
              </Field>
              <Button size="sm" onClick={handleAddForm} className="w-full">
                <Plus className="h-3.5 w-3.5" /> Add Marker to {VIEWS.find((v) => v.id === activeView)?.label}
              </Button>
            </div>
          )}

          <div className="rounded-lg border border-border bg-card p-3 space-y-2 max-h-[240px] overflow-y-auto">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>Legend ({annotations.length})</span>
              <span className="font-mono-id text-muted-foreground">
                {formatCurrency(annotations.reduce((s, a) => s + a.estimatedRepairAmount, 0))}
              </span>
            </div>
            {annotations.length === 0 ? (
              <p className="text-[11px] text-muted-foreground py-3 text-center">No condition observations recorded.</p>
            ) : (
              annotations.map((m, idx) => (
                <div key={m.id} className="flex items-start justify-between gap-2 text-[11.5px] border-t border-border/60 pt-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <span
                      className="h-5 w-5 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                      style={{ backgroundColor: SEVERITY_COLOR[m.severity] }}
                    >
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">
                        {m.zone} — {m.issueType}
                      </div>
                      <div className="text-muted-foreground text-[10.5px]">
                        {m.view.toUpperCase()} • {m.severity} • {formatCurrency(m.estimatedRepairAmount)}
                      </div>
                    </div>
                  </div>
                  {!readOnly && (
                    <button
                      type="button"
                      onClick={() => remove(m.id)}
                      className="text-muted-foreground hover:text-[#C84242] p-0.5"
                      aria-label="Remove marker"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
