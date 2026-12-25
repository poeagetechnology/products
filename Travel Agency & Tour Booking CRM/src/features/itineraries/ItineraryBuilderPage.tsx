import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import {
  ArrowDown,
  ArrowUp,
  Copy,
  FileText,
  Hotel,
  MapPin,
  Plus,
  Printer,
  Save,
  Trash2,
  Utensils,
} from 'lucide-react';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { calculateProfitability, calculateTotalSupplierCost } from '@/domain/calculations/tourMath';
import { PrintableDocumentHeader, PoweredByPoeage } from '@/components/branding/BrandLogo';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Label,
  Modal,
  PageHeader,
  Select,
  StatusBadge,
} from '@/components/ui/primitives';
import { addDaysISO, formatDate, formatINR, formatPercent, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import type { CostComponent, Itinerary, ItineraryActivity, ItineraryDay } from '@/types/models';
import { toast } from 'sonner';

const TEMPLATE_ACTIVITIES: { title: string; type: ItineraryActivity['type']; duration: string; unitCost: number }[] = [
  { title: 'Airport / Station Pickup Transfer', type: 'Transfer', duration: '1.5 hrs', unitCost: 1500 },
  { title: 'Signature City Sightseeing Tour', type: 'Sightseeing', duration: '4 hrs', unitCost: 900 },
  { title: 'Scenic Viewpoint & Photo Stop', type: 'Sightseeing', duration: '2 hrs', unitCost: 500 },
  { title: 'Hotel Check-in & Leisure', type: 'Accommodation', duration: 'Evening', unitCost: 0 },
  { title: 'Curated Local Cuisine Dinner', type: 'Meal', duration: '2 hrs', unitCost: 650 },
  { title: 'Optional Adventure / Boat Excursion', type: 'Excursion', duration: '3 hrs', unitCost: 1400 },
];

export const ItineraryBuilderPage: React.FC = () => {
  const navigate = useNavigate();
  const itineraries = useLiveQuery(() => db.itineraries.toArray(), []) || [];
  const destinations = useLiveQuery(() => db.destinations.toArray(), []) || [];
  const [selectedId, setSelectedId] = useState<string>('');
  const [draft, setDraft] = useState<Itinerary | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const active = useMemo(() => {
    if (draft) return draft;
    if (selectedId) return itineraries.find((i) => i.id === selectedId) || null;
    return itineraries[0] || null;
  }, [draft, selectedId, itineraries]);

  const selectItinerary = (itn: Itinerary) => {
    setSelectedId(itn.id);
    setDraft(structuredClone(itn));
  };

  const ensureDraft = (): Itinerary | null => {
    if (draft) return draft;
    if (active) {
      const cloned = structuredClone(active);
      setDraft(cloned);
      return cloned;
    }
    return null;
  };

  const syncDayDates = (days: ItineraryDay[], startDate: string): ItineraryDay[] =>
    days.map((d, idx) => ({
      ...d,
      dayNumber: idx + 1,
      date: addDaysISO(startDate, idx),
    }));

  const addDay = () => {
    const curr = ensureDraft();
    if (!curr) return;
    const newDay: ItineraryDay = {
      id: uid('day'),
      dayNumber: curr.days.length + 1,
      date: addDaysISO(curr.startDate, curr.days.length),
      location: curr.destinationName,
      title: `Day ${curr.days.length + 1} — ${curr.destinationName} Exploration`,
      description: 'Planning estimate — customize activities and hotel stay.',
      arrivalNotes: '',
      departureNotes: '',
      hotelName: '',
      mealInclusions: 'Breakfast & Dinner',
      notes: '',
      activities: [],
    };
    const days = syncDayDates([...curr.days, newDay], curr.startDate);
    setDraft({ ...curr, days, endDate: days[days.length - 1].date });
  };

  const moveDay = (index: number, dir: -1 | 1) => {
    const curr = ensureDraft();
    if (!curr) return;
    const target = index + dir;
    if (target < 0 || target >= curr.days.length) return;
    const days = [...curr.days];
    [days[index], days[target]] = [days[target], days[index]];
    setDraft({ ...curr, days: syncDayDates(days, curr.startDate) });
  };

  const duplicateDay = (index: number) => {
    const curr = ensureDraft();
    if (!curr) return;
    const copy = structuredClone(curr.days[index]);
    copy.id = uid('day');
    copy.title = `${copy.title} (Copy)`;
    const days = [...curr.days];
    days.splice(index + 1, 0, copy);
    setDraft({ ...curr, days: syncDayDates(days, curr.startDate) });
  };

  const removeDay = (index: number) => {
    const curr = ensureDraft();
    if (!curr || curr.days.length <= 1) {
      toast.warning('An itinerary must have at least one day.');
      return;
    }
    const days = curr.days.filter((_, i) => i !== index);
    const synced = syncDayDates(days, curr.startDate);
    setDraft({ ...curr, days: synced, endDate: synced[synced.length - 1].date });
  };

  const addActivityToDay = (dayIdx: number, tpl: (typeof TEMPLATE_ACTIVITIES)[number]) => {
    const curr = ensureDraft();
    if (!curr) return;
    const act: ItineraryActivity = {
      id: uid('act'),
      title: tpl.title,
      location: curr.destinationName,
      suggestedTime: '10:00',
      description: 'Planning estimate.',
      duration: tpl.duration,
      type: tpl.type,
      costBasis: 'Per Person',
      unitCost: tpl.unitCost,
      applicableCount: curr.adults + curr.children,
      included: true,
    };
    const days = curr.days.map((d, i) =>
      i === dayIdx ? { ...d, activities: [...d.activities, act] } : d,
    );
    setDraft({ ...curr, days });
    toast.success(`Added "${tpl.title}" to Day ${dayIdx + 1}`);
  };

  const removeActivity = (dayIdx: number, actId: string) => {
    const curr = ensureDraft();
    if (!curr) return;
    const days = curr.days.map((d, i) =>
      i === dayIdx ? { ...d, activities: d.activities.filter((a) => a.id !== actId) } : d,
    );
    setDraft({ ...curr, days });
  };

  const addCostComponent = () => {
    const curr = ensureDraft();
    if (!curr) return;
    const comp: CostComponent = {
      id: uid('cc'),
      itineraryId: curr.id,
      category: 'Sightseeing',
      supplierName: 'Local Partner — Demo',
      description: 'New estimated cost item',
      quantity: curr.adults + curr.children,
      unitCost: 1000,
      durationMultiplier: 1,
      currency: 'INR',
      exchangeRate: 1,
      costBasis: 'Per Person',
      isOptional: false,
      notes: '',
    };
    setDraft({ ...curr, costComponents: [...curr.costComponents, comp] });
  };

  const handleSave = async () => {
    if (!active) return;
    const updated = { ...active, updatedAt: new Date().toISOString() };
    await db.itineraries.put(updated);
    setDraft(null);
    toast.success(`Itinerary ${active.referenceNumber} saved to IndexedDB.`);
  };

  const handleCreateQuotation = async () => {
    if (!active) return;
    const totalCost = calculateTotalSupplierCost(active.costComponents);
    const subtotal = active.proposedSellingPrice;
    const taxRate = 5;
    const taxAmount = Math.round(subtotal * (taxRate / 100));
    const totalAmount = subtotal + taxAmount;
    const ref = await nextReference('quotation');
    const now = new Date().toISOString();
    await db.quotations.add({
      id: uid('quo'),
      referenceNumber: ref,
      version: 1,
      branchId: active.branchId,
      customerId: active.customerId || 'cus-1',
      customerName: active.customerName || 'Walk-in Demo Customer',
      enquiryId: active.enquiryId,
      itineraryId: active.id,
      packageId: active.packageId,
      destinationName: active.destinationName,
      title: `${active.name} Quotation`,
      travelStartDate: active.startDate,
      travelEndDate: active.endDate,
      adults: active.adults,
      children: active.children,
      infants: active.infants,
      accommodationOption: active.accommodationPreference,
      estimatedSupplierCost: totalCost,
      subtotal,
      discount: 0,
      taxRate,
      taxAmount,
      totalAmount,
      depositRequired: Math.round(totalAmount * 0.25),
      validUntil: addDaysISO(toISODate(), 7),
      paymentTerms: '25% deposit on confirmation (demo).',
      cancellationConditions: 'Standard demo cancellation policy.',
      inclusions: ['Accommodation as per itinerary', 'Daily meals as noted', 'Sightseeing transfers'],
      exclusions: ['Personal expenses', 'Optional excursions'],
      notes: 'Generated from Itinerary Builder.',
      assignedConsultantId: active.assignedConsultantId,
      itinerarySnapshot: active.days,
      status: 'Draft',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });
    toast.success(`Quotation ${ref} created from itinerary!`);
    navigate('/quotations');
  };

  if (!active) {
    return (
      <div className="py-16 text-center text-sm text-muted-foreground">
        No itineraries found.
      </div>
    );
  }

  const totalCost = calculateTotalSupplierCost(active.costComponents);
  const profit = calculateProfitability(active.proposedSellingPrice, totalCost);

  return (
    <div className="space-y-4">
      <PageHeader
        title="Interactive Itinerary Builder"
        subtitle="Build, reorder, cost, and preview multi-day travel itineraries with live profitability calculations."
        actions={
          <>
            <Button variant="outline" onClick={() => setPreviewOpen(true)}>
              <Printer className="h-4 w-4" /> Preview / Print
            </Button>
            <Button variant="outline" onClick={handleCreateQuotation}>
              <FileText className="h-4 w-4" /> Generate Quotation
            </Button>
            <Button onClick={handleSave}>
              <Save className="h-4 w-4" /> Save Changes
            </Button>
          </>
        }
      />

      {/* 3-Panel Flagship Workspace */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Left Panel: Saved Itineraries & Activity Templates */}
        <div className="space-y-4 xl:col-span-3">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Itineraries</CardTitle>
            </CardHeader>
            <CardContent className="p-2 max-h-60 overflow-y-auto space-y-1">
              {itineraries.slice(0, 15).map((itn) => (
                <button
                  key={itn.id}
                  type="button"
                  onClick={() => selectItinerary(itn)}
                  className={`w-full rounded-lg px-2.5 py-2 text-left text-xs transition-colors ${
                    active.id === itn.id
                      ? 'bg-primary text-white'
                      : 'hover:bg-surface-secondary text-foreground'
                  }`}
                >
                  <div className="font-semibold truncate">{itn.name}</div>
                  <div className={`text-[10px] tabular-nums ${active.id === itn.id ? 'text-sky-100' : 'text-muted-foreground'}`}>
                    {itn.referenceNumber} · {itn.days.length}D · {itn.destinationName}
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Activity Templates</CardTitle>
            </CardHeader>
            <CardContent className="p-2.5 space-y-1.5">
              <p className="px-1 text-[11px] text-muted-foreground">
                Quickly insert into Day 1 or use day actions:
              </p>
              {TEMPLATE_ACTIVITIES.map((tpl) => (
                <button
                  key={tpl.title}
                  type="button"
                  onClick={() => addActivityToDay(0, tpl)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg border border-border px-2.5 py-2 text-left text-xs hover:border-primary/50 hover:bg-surface-secondary/60"
                >
                  <div className="min-w-0">
                    <div className="font-medium truncate">{tpl.title}</div>
                    <div className="text-[10px] text-muted-foreground">{tpl.type} · {tpl.duration}</div>
                  </div>
                  <Plus className="h-3.5 w-3.5 shrink-0 text-primary" />
                </button>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Center Panel: Day-by-Day Editor */}
        <div className="space-y-4 xl:col-span-6">
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <Label>Itinerary Title</Label>
                  <Input
                    value={active.name}
                    onChange={(e) => setDraft({ ...(ensureDraft() || active), name: e.target.value })}
                  />
                </div>
                <div>
                  <Label>Destination</Label>
                  <Select
                    value={active.destinationName}
                    onChange={(e) => setDraft({ ...(ensureDraft() || active), destinationName: e.target.value })}
                  >
                    {destinations.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
                  </Select>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <div className="text-xs text-muted-foreground tabular-nums">
                  {active.referenceNumber} · {formatDate(active.startDate)} – {formatDate(active.endDate)} · {active.days.length} Days / {Math.max(0, active.days.length - 1)} Nights
                </div>
                <Button size="sm" variant="outline" onClick={addDay}>
                  <Plus className="h-3.5 w-3.5" /> Add Day
                </Button>
              </div>
            </CardContent>
          </Card>

          <div className="space-y-3">
            {active.days.map((day, idx) => (
              <Card key={day.id}>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-secondary/40 px-4 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="rounded-md bg-primary px-2 py-0.5 text-[11px] font-bold text-white tabular-nums">
                      Day {day.dayNumber}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">{formatDate(day.date)}</span>
                    <span className="text-sm font-semibold text-foreground truncate">{day.title}</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button size="sm" variant="ghost" onClick={() => moveDay(idx, -1)} disabled={idx === 0} title="Move day up">
                      <ArrowUp className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => moveDay(idx, 1)} disabled={idx === active.days.length - 1} title="Move day down">
                      <ArrowDown className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => duplicateDay(idx)} title="Duplicate day">
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => removeDay(idx)} title="Remove day">
                      <Trash2 className="h-3.5 w-3.5 text-danger" />
                    </Button>
                  </div>
                </div>
                <CardContent className="p-4 space-y-3">
                  <Input
                    value={day.title}
                    onChange={(e) => {
                      const curr = ensureDraft() || active;
                      const days = curr.days.map((d, i) => (i === idx ? { ...d, title: e.target.value } : d));
                      setDraft({ ...curr, days });
                    }}
                    className="font-medium"
                  />
                  <div className="flex flex-wrap gap-3 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><Hotel className="h-3.5 w-3.5 text-primary" /> {day.hotelName || 'Hotel TBD'}</span>
                    <span className="inline-flex items-center gap-1"><Utensils className="h-3.5 w-3.5 text-accent" /> {day.mealInclusions || 'Meals TBD'}</span>
                    <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5 text-success" /> {day.location}</span>
                  </div>
                  <div className="space-y-1.5">
                    {day.activities.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-xs">
                        <div className="min-w-0">
                          <div className="font-medium text-foreground">{a.suggestedTime} — {a.title}</div>
                          <div className="text-[11px] text-muted-foreground">{a.type} · {a.duration} · {a.costBasis}</div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <span className="tabular-nums font-medium">{formatINR(a.unitCost)}</span>
                          <button type="button" onClick={() => removeActivity(idx, a.id)} className="text-danger hover:opacity-80" aria-label="Remove activity">
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button size="sm" variant="ghost" onClick={() => addActivityToDay(idx, TEMPLATE_ACTIVITIES[1])}>
                    <Plus className="h-3.5 w-3.5" /> Add Activity to Day {day.dayNumber}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Right Panel: Trip Summary & Costing Engine */}
        <div className="space-y-4 xl:col-span-3">
          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Trip &amp; Profitability Summary</CardTitle>
            </CardHeader>
            <CardContent className="p-4 space-y-3 text-xs">
              <div className="flex justify-between"><span className="text-muted-foreground">Status</span><StatusBadge status={active.status} /></div>
              <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Travelers</span><span className="font-semibold">{active.adults}A + {active.children}C</span></div>
              <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Duration</span><span className="font-semibold">{active.days.length}D / {Math.max(0, active.days.length - 1)}N</span></div>
              <div className="border-t border-border pt-3 space-y-2">
                <div className="flex justify-between tabular-nums">
                  <span className="text-muted-foreground">Est. Supplier Cost</span>
                  <span className="font-semibold text-foreground">{formatINR(totalCost)}</span>
                </div>
                <div>
                  <Label>Proposed Selling Price (INR)</Label>
                  <Input
                    type="number"
                    min={0}
                    value={active.proposedSellingPrice}
                    onChange={(e) => setDraft({ ...(ensureDraft() || active), proposedSellingPrice: Number(e.target.value) })}
                    className="tabular-nums font-semibold"
                  />
                </div>
                <div className="flex justify-between tabular-nums pt-1">
                  <span className="text-muted-foreground">Est. Gross Profit</span>
                  <span className={`font-bold ${profit.grossProfit >= 0 ? 'text-success' : 'text-danger'}`}>
                    {formatINR(profit.grossProfit)}
                  </span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-muted-foreground">Gross Margin</span>
                  <span className="font-semibold text-primary">{formatPercent(profit.grossMarginPercent)}</span>
                </div>
                <div className="flex justify-between tabular-nums">
                  <span className="text-muted-foreground">Markup %</span>
                  <span className="font-semibold">{formatPercent(profit.markupPercent)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="py-3 px-4">
              <CardTitle className="text-sm">Cost Components</CardTitle>
              <Button size="sm" variant="ghost" onClick={addCostComponent}>
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </CardHeader>
            <CardContent className="p-3 space-y-2">
              {active.costComponents.map((cc) => (
                <div key={cc.id} className="rounded-lg border border-border p-2.5 text-xs space-y-1">
                  <div className="flex justify-between font-medium">
                    <span className="truncate">{cc.category}</span>
                    <span className="tabular-nums">{formatINR(cc.quantity * cc.unitCost * cc.durationMultiplier * cc.exchangeRate)}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground truncate">{cc.description}</div>
                  <div className="text-[10px] text-subtle-foreground tabular-nums">
                    {cc.quantity} × {formatINR(cc.unitCost)} × {cc.durationMultiplier} ({cc.costBasis})
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Printable Preview Modal */}
      <Modal
        open={previewOpen}
        onClose={() => setPreviewOpen(false)}
        title="Customer-Facing Itinerary Preview"
        size="xl"
        footer={
          <>
            <Button variant="outline" onClick={() => setPreviewOpen(false)}>Close</Button>
            <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> Print / Save PDF</Button>
          </>
        }
      >
        <div className="print-document rounded-lg bg-white p-6 text-slate-900">
          <PrintableDocumentHeader
            title="Customized Tour Itinerary"
            reference={active.referenceNumber}
            dateLabel={`${formatDate(active.startDate)} – ${formatDate(active.endDate)}`}
          />
          <h3 className="font-heading text-xl font-bold text-slate-900">{active.name}</h3>
          <p className="text-sm text-slate-600 mt-1">
            {active.destinationName} · {active.days.length} Days / {Math.max(0, active.days.length - 1)} Nights · {active.adults} Adults{active.children ? `, ${active.children} Children` : ''}
          </p>
          <div className="mt-5 space-y-4">
            {active.days.map((d) => (
              <div key={d.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between">
                  <div className="font-heading font-bold text-[#185A9D]">Day {d.dayNumber}: {d.title}</div>
                  <div className="text-xs text-slate-500">{formatDate(d.date)}</div>
                </div>
                <p className="mt-1 text-xs text-slate-600">{d.description}</p>
                <div className="mt-2 text-xs text-slate-700">
                  <strong>Stay:</strong> {d.hotelName || 'To be arranged'} | <strong>Meals:</strong> {d.mealInclusions || 'As specified'}
                </div>
                <ul className="mt-2 list-disc pl-5 text-xs text-slate-700 space-y-1">
                  {d.activities.map((a) => (
                    <li key={a.id}><strong>{a.suggestedTime}</strong> — {a.title} ({a.duration})</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <div className="mt-6 border-t border-slate-200 pt-3 flex items-center justify-between text-xs text-slate-500">
            <span>Demonstration estimate — not a confirmed booking.</span>
            <PoweredByPoeage />
          </div>
        </div>
      </Modal>
    </div>
  );
};
