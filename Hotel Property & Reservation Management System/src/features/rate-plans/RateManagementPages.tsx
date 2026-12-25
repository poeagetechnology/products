import { useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from '@/database/db';
import { usePropertyScope } from '@/hooks/usePropertyScope';
import { calculateNightlyRates } from '@/domain/calculations/hospitality';
import { PageHeader } from '@/components/shared/PagePrimitives';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { DataTable, type SimpleColumn } from '@/components/data-table/DataTable';
import { Card, CardContent, CardHeader, CardTitle, Badge } from '@/components/ui/primitives';
import { addISODays, formatDate, formatINR, formatShortDate } from '@/utils/format';
import type { PackageOffer, RatePlan, SeasonalRate } from '@/types/models';

export function RatePlansPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.ratePlans.toArray() : await db.ratePlans.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<RatePlan>[] = [
    { key: 'code', header: 'Code', className: 'font-mono font-semibold' },
    { key: 'name', header: 'Rate Plan Name' },
    { key: 'mealPlan', header: 'Meal Inclusion' },
    { key: 'modifierPercent', header: 'Modifier', align: 'right', render: (r) => `${r.modifierPercent >= 0 ? '+' : ''}${r.modifierPercent}%` },
    { key: 'minStay', header: 'Min Stay', align: 'right' },
    { key: 'depositPercent', header: 'Deposit %', align: 'right', render: (r) => `${r.depositPercent}%` },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Rate Plan Catalogue" description="Flexible pricing plans, meal inclusions, modifiers, and cancellation policies." />
      <DataTable data={rows} columns={cols} exportTitle="Rate Plans" exportFilename="poeage-rate-plans" />
    </div>
  );
}

export function SeasonalRatesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.seasonalRates.toArray() : await db.seasonalRates.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  const cols: SimpleColumn<SeasonalRate>[] = [
    { key: 'name', header: 'Season Name', className: 'font-medium' },
    { key: 'seasonType', header: 'Type', render: (s) => <StatusBadge status={s.seasonType} /> },
    { key: 'startDate', header: 'Start', render: (s) => formatDate(s.startDate) },
    { key: 'endDate', header: 'End', render: (s) => formatDate(s.endDate) },
    { key: 'adjustmentPercent', header: 'Adjustment', align: 'right', render: (s) => `${s.adjustmentPercent >= 0 ? '+' : ''}${s.adjustmentPercent}%` },
    { key: 'priority', header: 'Precedence', align: 'right' },
    { key: 'status', header: 'Status', render: (s) => <StatusBadge status={s.status} /> },
  ];

  return (
    <div className="space-y-4">
      <PageHeader title="Seasonal Rate Rules" description="Priority-based seasonal tariff adjustments applied deterministically per night." />
      <DataTable data={rows} columns={cols} exportTitle="Seasonal Rates" exportFilename="poeage-seasonal-rates" />
    </div>
  );
}

export function RateCalendarPage() {
  const { propertyId, businessDate, isAllProperties } = usePropertyScope();
  const activePropId = isAllProperties ? 'prop-poeage-erode' : propertyId;
  const data = useLiveQuery(async () => {
    const [roomTypes, seasonalRates, ratePlans] = await Promise.all([
      db.roomTypes.where('propertyId').equals(activePropId).toArray(),
      db.seasonalRates.where('propertyId').equals(activePropId).toArray(),
      db.ratePlans.where('propertyId').equals(activePropId).toArray(),
    ]);
    return { roomTypes, seasonalRates, barPlan: ratePlans.find((r) => r.code === 'BAR') };
  }, [activePropId]);

  const dates = useMemo(() => Array.from({ length: 14 }).map((_, i) => addISODays(businessDate, i)), [businessDate]);

  return (
    <div className="space-y-4">
      <PageHeader title="Interactive Rate Calendar (14 Days)" description="Effective nightly rates computed from Base Rate + Seasonal Rule precedence." />
      <div className="surface-card overflow-x-auto">
        <table className="w-full border-collapse text-[12px]">
          <thead>
            <tr className="border-b border-border bg-surface-secondary">
              <th className="px-3 py-2.5 text-left font-semibold text-muted-foreground min-w-[160px]">Room Type</th>
              {dates.map((d) => (
                <th key={d} className="px-2 py-2.5 text-right font-semibold text-muted-foreground tabular-nums min-w-[82px]">
                  {formatShortDate(d)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {(data?.roomTypes ?? []).map((rt) => (
              <tr key={rt.id} className="hover:bg-surface-secondary/40">
                <td className="px-3 py-2.5 font-medium text-foreground">
                  <div>{rt.name}</div>
                  <div className="text-[10.5px] text-muted-foreground">Base: {formatINR(rt.baseRate)}</div>
                </td>
                {dates.map((d) => {
                  const res = calculateNightlyRates(rt, data?.barPlan, data?.seasonalRates ?? [], d, addISODays(d, 1), rt.defaultOccupancy, 0);
                  const eff = res.nightlyRates[0]?.effectiveRate ?? rt.baseRate;
                  const higher = eff > rt.baseRate;
                  return (
                    <td key={d} className={`px-2 py-2.5 text-right tabular-nums font-medium ${higher ? 'text-warning' : 'text-foreground'}`}>
                      {formatINR(eff)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PackagesPage() {
  const { propertyId, isAllProperties } = usePropertyScope();
  const rows = useLiveQuery(async () => {
    const all = isAllProperties ? await db.packages.toArray() : await db.packages.where('propertyId').equals(propertyId).toArray();
    return all;
  }, [propertyId, isAllProperties]) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader title="Packages & Offers" description="Curated stay packages and add-on inclusions." />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {rows.map((p: PackageOffer) => (
          <Card key={p.id}>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <CardTitle>{p.name}</CardTitle>
                <Badge variant="champagne">{formatINR(p.priceAddon)}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-2 text-[13px]">
              <p className="text-muted-foreground">{p.description}</p>
              <ul className="list-disc pl-4 text-[12px] space-y-0.5 text-foreground/90">
                {p.inclusions.map((inc) => <li key={inc}>{inc}</li>)}
              </ul>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export function BookingPoliciesPage() {
  return (
    <div className="space-y-4">
      <PageHeader title="Booking & Cancellation Policies" description="Standard demonstration pricing precedence and stay policies." />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
        <Card>
          <CardHeader><CardTitle>Pricing Precedence Rules</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-muted-foreground">
            <p>1. Room Type Base Nightly Rate</p>
            <p>2. Highest-priority active Seasonal Rate overlapping the stay night</p>
            <p>3. Selected Rate Plan percentage modifier (e.g., B&amp;B +12%, Corporate −8%)</p>
            <p>4. Extra adult fee when occupancy exceeds default room capacity</p>
            <p>5. Configured fictional accommodation tax percentage</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Inventory &amp; Turnover Rules</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-muted-foreground">
            <p>• Stay intervals use arrival-inclusive, departure-exclusive dates: <code>[checkIn, checkOut)</code>.</p>
            <p>• Same-day check-out and later check-in on the same room are permitted.</p>
            <p>• Confirmed bookings snapshot nightly rates so future tariff edits do not reprice existing bookings.</p>
            <p>• Cancelling a booking releases applicable room-type availability immediately.</p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
