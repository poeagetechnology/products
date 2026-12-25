import { useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { Plus, Trash2, Save, Grid3X3 } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { PageHeader, SectionCard } from '@/components/ui/primitives';
import { btnPrimary, btnSecondary, inputCls } from '@/components/ui/Modal';
import { uuid } from '@/utils/format';
import type { FloorPlanObject } from '@/types/erp';

const OBJECT_TYPES: FloorPlanObject['type'][] = [
  'Stage', 'LED Screen', 'Registration Desk', 'Guest Table', 'Seating Row',
  'Exhibition Booth', 'Buffet Counter', 'Audio Console', 'Lighting Console',
  'Entry', 'Exit', 'Equipment Zone',
];

const TYPE_COLORS: Record<string, string> = {
  Stage: '#4338CA',
  'LED Screen': '#1E1B4B',
  'Guest Table': '#0369A1',
  'Seating Row': '#7C3AED',
  'Registration Desk': '#D97706',
  'Buffet Counter': '#B45309',
  'Audio Console': '#334155',
  'Lighting Console': '#475569',
  Entry: '#15803D',
  Exit: '#B91C1C',
};

export function FloorPlansPage() {
  const plans = useLiveQuery(() => db.floorPlans.toArray(), []) ?? [];
  const plan = plans[0];
  const [objects, setObjects] = useState<FloorPlanObject[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [addType, setAddType] = useState<FloorPlanObject['type']>('Guest Table');

  const activeObjects = objects ?? plan?.objects ?? [];
  const selectedObj = activeObjects.find((o) => o.id === selectedId);
  const totalSeats = activeObjects.reduce((s, o) => s + (o.seatCount || 0), 0);

  const addObject = () => {
    const newObj: FloorPlanObject = {
      id: uuid(),
      type: addType,
      label: `${addType} ${activeObjects.length + 1}`,
      x: 40 + (activeObjects.length % 5) * 30,
      y: 120 + (activeObjects.length % 4) * 25,
      width: addType === 'Stage' ? 200 : addType === 'Seating Row' ? 180 : 100,
      height: addType === 'LED Screen' ? 20 : addType === 'Seating Row' ? 80 : 48,
      rotation: 0,
      seatCount: addType === 'Guest Table' ? 8 : addType === 'Seating Row' ? 40 : undefined,
    };
    setObjects([...activeObjects, newObj]);
    setSelectedId(newObj.id);
  };

  const updateSelected = (patch: Partial<FloorPlanObject>) => {
    if (!selectedId) return;
    setObjects(activeObjects.map((o) => (o.id === selectedId ? { ...o, ...patch } : o)));
  };

  const removeSelected = () => {
    if (!selectedId) return;
    setObjects(activeObjects.filter((o) => o.id !== selectedId));
    setSelectedId(null);
  };

  const savePlan = async () => {
    if (!plan) return;
    await db.floorPlans.update(plan.id, { objects: activeObjects, updatedAt: new Date().toISOString() });
    toast.success('Floor plan layout saved locally');
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Floor Plan & Layout Builder"
        description="Conceptual demonstration layouts only — not architectural drawings, certified capacity plans or evacuation plans."
        actions={
          <>
            <button type="button" onClick={() => setShowGrid((g) => !g)} className={btnSecondary}>
              <Grid3X3 className="h-4 w-4" /> Grid
            </button>
            <button type="button" onClick={savePlan} className={btnPrimary}>
              <Save className="h-4 w-4" /> Save Layout
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-9">
          <SectionCard title={plan?.name || 'Main Hall Layout'} subtitle={`Estimated configured seats: ${totalSeats}`}>
            <div className="overflow-x-auto">
              <svg
                viewBox={`0 0 ${plan?.canvasWidth ?? 900} ${plan?.canvasHeight ?? 560}`}
                className="w-full min-w-[600px] rounded border border-border bg-white dark:bg-slate-900"
              >
                {showGrid && (
                  <defs>
                    <pattern id="fp-grid" width="20" height="20" patternUnits="userSpaceOnUse">
                      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(100,116,139,0.18)" strokeWidth="0.8" />
                    </pattern>
                  </defs>
                )}
                {showGrid && <rect width="100%" height="100%" fill="url(#fp-grid)" />}
                {activeObjects.map((obj) => {
                  const isSel = obj.id === selectedId;
                  const fill = TYPE_COLORS[obj.type] ?? '#64748B';
                  return (
                    <g key={obj.id} onClick={() => setSelectedId(obj.id)} className="cursor-pointer">
                      <rect
                        x={obj.x}
                        y={obj.y}
                        width={obj.width}
                        height={obj.height}
                        rx={4}
                        fill={fill}
                        fillOpacity={0.85}
                        stroke={isSel ? '#F59E0B' : '#FFFFFF'}
                        strokeWidth={isSel ? 3 : 1}
                      />
                      <text
                        x={obj.x + obj.width / 2}
                        y={obj.y + obj.height / 2 + 4}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="11"
                        fontWeight="600"
                      >
                        {obj.label}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </SectionCard>
        </div>

        <div className="space-y-4 lg:col-span-3">
          <SectionCard title="Add Layout Object">
            <div className="space-y-2.5">
              <select value={addType} onChange={(e) => setAddType(e.target.value as FloorPlanObject['type'])} className={inputCls}>
                {OBJECT_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
              <button type="button" onClick={addObject} className={`w-full ${btnSecondary}`}>
                <Plus className="h-4 w-4" /> Add to Canvas
              </button>
            </div>
          </SectionCard>

          <SectionCard title="Selected Object Properties">
            {!selectedObj ? (
              <p className="text-xs text-muted-foreground">Click any object on the canvas to adjust its position, dimensions, or label.</p>
            ) : (
              <div className="space-y-2.5 text-xs">
                <label className="block font-medium">Label</label>
                <input className={inputCls} value={selectedObj.label} onChange={(e) => updateSelected({ label: e.target.value })} />
                <div className="grid grid-cols-2 gap-2">
                  <div><label className="block mb-1">X</label><input type="number" className={inputCls} value={selectedObj.x} onChange={(e) => updateSelected({ x: Number(e.target.value) })} /></div>
                  <div><label className="block mb-1">Y</label><input type="number" className={inputCls} value={selectedObj.y} onChange={(e) => updateSelected({ y: Number(e.target.value) })} /></div>
                  <div><label className="block mb-1">Width</label><input type="number" className={inputCls} value={selectedObj.width} onChange={(e) => updateSelected({ width: Math.max(20, Number(e.target.value)) })} /></div>
                  <div><label className="block mb-1">Height</label><input type="number" className={inputCls} value={selectedObj.height} onChange={(e) => updateSelected({ height: Math.max(16, Number(e.target.value)) })} /></div>
                </div>
                <button type="button" onClick={removeSelected} className="w-full inline-flex items-center justify-center gap-1 rounded-btn border border-red-300 bg-red-50 py-1.5 text-xs font-medium text-red-700 hover:bg-red-100">
                  <Trash2 className="h-3.5 w-3.5" /> Remove Object
                </button>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
