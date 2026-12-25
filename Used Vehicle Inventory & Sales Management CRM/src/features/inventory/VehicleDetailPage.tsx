import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ArrowLeft, Printer, ShieldAlert } from 'lucide-react';
import { db } from '@/database/db';
import { usePermission } from '@/stores/useAppStore';
import { calculateVehicleProfitability } from '@/domain/costing/profitabilityEngine';
import { getVehicleAgeingInfo } from '@/domain/inventory/ageingEngine';
import { DamageMap } from '@/components/vehicle-diagrams/DamageMap';
import {
  Badge, Button, Card, DemoNotice, GradeBadge, StatusBadge,
} from '@/components/ui/Primitives';
import { formatCurrency, formatDate, formatOdometer } from '@/utils/format';
import { cn } from '@/utils/cn';
import { toast } from 'sonner';

const TABS = [
  'Overview',
  'Inspection',
  'Damage Map',
  'Cost Ledger',
  'Price History',
  'Movements',
  'Documentation',
] as const;

export function VehicleDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const canViewCost = usePermission('viewAcquisitionCost');
  const [tab, setTab] = useState<(typeof TABS)[number]>('Overview');

  const vehicle = useLiveQuery(() => (id ? db.vehicles.get(id) : undefined), [id]);
  const branch = useLiveQuery(
    () => (vehicle ? db.branches.get(vehicle.branchId) : undefined),
    [vehicle?.branchId]
  );
  const stockyard = useLiveQuery(
    () => (vehicle ? db.stockyards.get(vehicle.stockyardId) : undefined),
    [vehicle?.stockyardId]
  );
  const costEntries = useLiveQuery(
    () => (id ? db.costEntries.where('vehicleId').equals(id).toArray() : []),
    [id]
  ) || [];
  const movements = useLiveQuery(
    () => (id ? db.movements.where('vehicleId').equals(id).toArray() : []),
    [id]
  ) || [];
  const priceRevisions = useLiveQuery(
    () => (id ? db.priceRevisions.where('vehicleId').equals(id).toArray() : []),
    [id]
  ) || [];
  const inspections = useLiveQuery(
    () => (id ? db.inspections.where('vehicleId').equals(id).toArray() : []),
    [id]
  ) || [];

  if (!vehicle) {
    return (
      <Card className="p-8 text-center space-y-3">
        <p className="text-sm text-muted-foreground">Vehicle record not found.</p>
        <Button size="sm" variant="outline" onClick={() => navigate('/inventory')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Vehicle Stock
        </Button>
      </Card>
    );
  }

  const prof = calculateVehicleProfitability(vehicle);
  const ageing = getVehicleAgeingInfo(vehicle);
  const primaryInspection = inspections[0];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 no-print">
        <Button size="sm" variant="outline" onClick={() => navigate('/inventory')}>
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Stock
        </Button>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => window.print()}>
            <Printer className="h-3.5 w-3.5" /> Print Spec Sheet
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              navigate('/quotations');
              toast.info(`Select ${vehicle.stockRef} in Quotations to build a quote.`);
            }}
          >
            Create Quotation
          </Button>
        </div>
      </div>

      {/* Hero Header */}
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          <div className="lg:col-span-4 bg-[#182226] flex items-center justify-center p-2">
            <img
              src={vehicle.thumbnailUrl}
              alt={`${vehicle.brand} ${vehicle.model}`}
              className="w-full h-56 lg:h-full object-cover rounded-md"
            />
          </div>
          <div className="lg:col-span-8 p-5 flex flex-col justify-between gap-4">
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="font-mono-id text-xs font-semibold px-2 py-0.5 rounded bg-surface-secondary text-foreground">
                    {vehicle.stockRef}
                  </span>
                  <StatusBadge status={vehicle.status} />
                  <GradeBadge grade={vehicle.conditionGrade} />
                  <Badge className="bg-surface-secondary text-muted-foreground border-border">
                    {vehicle.ownershipClass}
                  </Badge>
                </div>
                <h1 className="text-2xl font-heading font-bold text-foreground">
                  {vehicle.brand} {vehicle.model} {vehicle.variant}
                </h1>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {vehicle.manufacturingYear} • {vehicle.fuelType} • {vehicle.transmission} •{' '}
                  {formatOdometer(vehicle.odometerKm)} • {vehicle.ownershipCount} Owner • {vehicle.color}
                </p>
              </div>
              <div className="sm:text-right shrink-0">
                <div className="text-[11px] uppercase tracking-wide text-muted-foreground">Asking Price</div>
                <div className="text-2xl font-heading font-bold text-primary tabular-nums">
                  {formatCurrency(vehicle.askingPrice)}
                </div>
                <div className="text-[11px] text-muted-foreground">Stock Age: {ageing.physicalAge} days ({ageing.band})</div>
              </div>
            </div>

            {canViewCost ? (
              vehicle.ownershipClass === 'Dealership-Owned' ? (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-3 border-t border-border">
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Acquisition</div>
                    <div className="text-sm font-semibold tabular-nums">{formatCurrency(prof.acquisitionPrice)}</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Refurbishment</div>
                    <div className="text-sm font-semibold tabular-nums">{formatCurrency(prof.refurbishmentCost)}</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Other Capitalised</div>
                    <div className="text-sm font-semibold tabular-nums">{formatCurrency(prof.eligibleCapitalisedExtras)}</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Total Invested</div>
                    <div className="text-sm font-bold tabular-nums">{formatCurrency(prof.totalInvestedCost)}</div>
                  </div>
                  <div>
                    <div className="text-[10.5px] text-muted-foreground">Est. Gross Profit</div>
                    <div className={`text-sm font-bold tabular-nums ${prof.grossProfit >= 0 ? 'text-[#16834D] dark:text-[#5FD195]' : 'text-[#C84242]'}`}>
                      {formatCurrency(prof.grossProfit)} ({prof.grossMarginPct.toFixed(1)}%)
                    </div>
                  </div>
                </div>
              ) : (
                <div className="pt-3 border-t border-border text-xs text-muted-foreground">
                  Consignment-owned vehicle — excluded from dealership-owned inventory investment valuation.
                </div>
              )
            ) : (
              <div className="pt-3 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldAlert className="h-3.5 w-3.5 text-accent" />
                Acquisition cost &amp; margin details are hidden for your simulated role.
              </div>
            )}
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto border-b border-border pb-px no-print">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={cn(
              'px-3.5 py-2 text-xs font-medium border-b-2 transition-colors whitespace-nowrap',
              tab === t
                ? 'border-primary text-primary'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            )}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {tab === 'Overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Card className="p-4 lg:col-span-2 space-y-3">
            <h2 className="text-sm font-heading font-bold">Vehicle Specification &amp; Disclosure</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div><span className="text-muted-foreground block">Reg. Reference (Demo)</span><span className="font-mono-id font-medium">{vehicle.demoRegRef}</span></div>
              <div><span className="text-muted-foreground block">VIN / Chassis (Demo)</span><span className="font-mono-id font-medium">{vehicle.demoVinRef}</span></div>
              <div><span className="text-muted-foreground block">Branch</span><span className="font-medium">{branch?.name || '—'}</span></div>
              <div><span className="text-muted-foreground block">Stockyard</span><span className="font-medium">{stockyard?.name || '—'}</span></div>
              <div><span className="text-muted-foreground block">Source</span><span className="font-medium">{vehicle.source}</span></div>
              <div><span className="text-muted-foreground block">Acquisition Date</span><span className="font-medium">{formatDate(vehicle.acquisitionDate)}</span></div>
              <div><span className="text-muted-foreground block">Seller / Owner</span><span className="font-medium">{vehicle.sellerName || '—'}</span></div>
              <div><span className="text-muted-foreground block">Documentation</span><span className="font-medium">{vehicle.documentationStatus}</span></div>
              <div><span className="text-muted-foreground block">Assigned Staff</span><span className="font-medium">{vehicle.assignedStaffName || '—'}</span></div>
            </div>
            <div className="pt-3 border-t border-border">
              <div className="text-xs font-semibold mb-1">Recorded Condition Disclosure</div>
              <p className="text-xs text-muted-foreground">{vehicle.conditionDisclosure}</p>
            </div>
            <div className="pt-2">
              <div className="text-xs font-semibold mb-1.5">Features</div>
              <div className="flex flex-wrap gap-1.5">
                {vehicle.features.map((f) => (
                  <Badge key={f} className="bg-surface-secondary text-foreground border-border">{f}</Badge>
                ))}
              </div>
            </div>
          </Card>

          <Card className="p-4 space-y-3">
            <h2 className="text-sm font-heading font-bold">Ageing &amp; Review Suggestions</h2>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-2.5 rounded-md bg-surface-secondary/50">
                <div className="text-muted-foreground text-[10.5px]">Physical Age</div>
                <div className="text-lg font-heading font-bold">{ageing.physicalAge}d</div>
              </div>
              <div className="p-2.5 rounded-md bg-surface-secondary/50">
                <div className="text-muted-foreground text-[10.5px]">Enquiries / Drives</div>
                <div className="text-lg font-heading font-bold">{vehicle.enquiryCount} / {vehicle.testDriveCount}</div>
              </div>
            </div>
            <ul className="space-y-1.5 text-xs text-muted-foreground list-disc list-inside">
              {ageing.suggestions.map((s, i) => <li key={i}>{s}</li>)}
            </ul>
          </Card>
        </div>
      )}

      {tab === 'Inspection' && (
        <Card className="p-4 space-y-3">
          <DemoNotice text="Inspection records are fictional operational observations and do not certify mechanical safety, accident-free status, or roadworthiness." />
          {!primaryInspection ? (
            <p className="text-xs text-muted-foreground py-6 text-center">No completed inspection linked yet. Create one in Vehicle Inspections.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-sm font-semibold">
                  {primaryInspection.reference} — Evaluator: {primaryInspection.evaluatorName}
                </div>
                <div className="flex items-center gap-2">
                  <GradeBadge grade={primaryInspection.conditionGrade} />
                  <span className="text-xs font-mono-id font-semibold">
                    Score {primaryInspection.overallScore}/100 ({primaryInspection.completionPercent}% checked)
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                {Object.entries(primaryInspection.categoryScores).map(([k, v]) => (
                  <div key={k} className="p-2.5 rounded-md border border-border bg-surface-secondary/30">
                    <div className="capitalize text-muted-foreground">{k}</div>
                    <div className="text-lg font-heading font-bold">{v}%</div>
                  </div>
                ))}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-border text-muted-foreground uppercase text-[10.5px]">
                    <tr>
                      <th className="py-2 pr-3">Section</th>
                      <th className="py-2 px-2">Item</th>
                      <th className="py-2 pl-2">Observation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {primaryInspection.items.slice(0, 16).map((item) => (
                      <tr key={item.id}>
                        <td className="py-1.5 pr-3 text-muted-foreground">{item.section}</td>
                        <td className="py-1.5 px-2 font-medium">{item.label}</td>
                        <td className="py-1.5 pl-2"><StatusBadge status={item.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}

      {tab === 'Damage Map' && (
        <Card className="p-4">
          <DamageMap annotations={primaryInspection?.damageAnnotations || []} readOnly />
        </Card>
      )}

      {tab === 'Cost Ledger' && (
        <Card className="p-4">
          {!canViewCost ? (
            <p className="text-xs text-muted-foreground py-6 text-center">Cost ledger restricted for current role.</p>
          ) : (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <h2 className="text-sm font-heading font-bold">Per-Vehicle Cost Ledger</h2>
                <span className="font-mono-id font-bold text-primary">
                  Total Invested: {formatCurrency(prof.totalInvestedCost)}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs text-left">
                  <thead className="border-b border-border text-[10.5px] uppercase text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Date</th>
                      <th className="py-2 px-2">Category</th>
                      <th className="py-2 px-2">Classification</th>
                      <th className="py-2 px-2">Description</th>
                      <th className="py-2 px-2">Supplier</th>
                      <th className="py-2 px-2 text-right">Amount</th>
                      <th className="py-2 pl-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {costEntries.map((ce) => (
                      <tr key={ce.id}>
                        <td className="py-2 pr-3 whitespace-nowrap">{formatDate(ce.date)}</td>
                        <td className="py-2 px-2 font-medium">{ce.category}</td>
                        <td className="py-2 px-2">{ce.classification}</td>
                        <td className="py-2 px-2">{ce.description}</td>
                        <td className="py-2 px-2 text-muted-foreground">{ce.supplierName}</td>
                        <td className="py-2 px-2 text-right tabular-nums font-semibold">{formatCurrency(ce.amount)}</td>
                        <td className="py-2 pl-2"><StatusBadge status={ce.paymentStatus} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>
      )}

      {tab === 'Price History' && (
        <Card className="p-4">
          <h2 className="text-sm font-heading font-bold mb-3">Historical Price Revisions</h2>
          {priceRevisions.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4">No price revisions recorded for this vehicle.</p>
          ) : (
            <div className="space-y-2 text-xs">
              {priceRevisions.map((pr) => (
                <div key={pr.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-md border border-border">
                  <div>
                    <div className="font-medium">{formatCurrency(pr.previousPrice)} → {formatCurrency(pr.newPrice)}</div>
                    <div className="text-muted-foreground">{pr.reason} • {formatDate(pr.date)}</div>
                  </div>
                  <StatusBadge status={pr.status} />
                </div>
              ))}
            </div>
          )}
        </Card>
      )}

      {tab === 'Movements' && (
        <Card className="p-4">
          <h2 className="text-sm font-heading font-bold mb-3">Stock Movement History</h2>
          <div className="space-y-2 text-xs">
            {movements.map((m) => (
              <div key={m.id} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-md border border-border">
                <div>
                  <div className="font-semibold">{m.type} <span className="font-mono-id text-muted-foreground font-normal">({m.reference})</span></div>
                  <div className="text-muted-foreground">{m.origin} → {m.destination} • Staff: {m.staffName}</div>
                </div>
                <span className="text-muted-foreground">{formatDate(m.date)}</span>
              </div>
            ))}
          </div>
        </Card>
      )}

      {tab === 'Documentation' && (
        <Card className="p-4 space-y-3">
          <DemoNotice text="Fictional placeholder checklist only. Does not verify legal ownership or statutory compliance." />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            {[
              'Ownership declaration (Demo)',
              'Registration record availability',
              'Insurance record availability',
              'Recorded service history',
              'Existing finance declaration',
              'Key handover record (2 keys)',
            ].map((doc, idx) => (
              <div key={doc} className="flex items-center justify-between p-2.5 rounded-md border border-border">
                <span>{doc}</span>
                <StatusBadge status={vehicle.documentationStatus === 'Complete — Demo' || idx < 4 ? 'Completed — Demo' : 'Pending'} />
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
