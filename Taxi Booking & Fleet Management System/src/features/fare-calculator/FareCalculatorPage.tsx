import { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Calculator, Download, Save } from 'lucide-react';
import { db, nextReference } from '@/database/db';
import { calculateFare, selectBestTariff } from '@/domain/calculations/fareEngine';
import { exportDocumentToPdf } from '@/database/backup/backupService';
import { useAppStore } from '@/stores/appStore';
import { formatINR, makeId } from '@/utils/format';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';
import { InputField, inputCls, selectCls } from '@/components/shared/Modal';

export function FareCalculatorPage() {
  const actor = useAppStore((s) => s.activeUserName);
  const master = useLiveQuery(async () => {
    const [serviceTypes, categories, locations, routes, tariffs, packages, coupons] = await Promise.all([
      db.serviceTypes.toArray(),
      db.vehicleCategories.toArray(),
      db.serviceLocations.toArray(),
      db.routes.toArray(),
      db.tariffs.toArray(),
      db.rentalPackages.toArray(),
      db.coupons.toArray(),
    ]);
    return { serviceTypes, categories, locations, routes, tariffs, packages, coupons };
  }, []);

  const [serviceTypeId, setServiceTypeId] = useState('srv-oneway');
  const [pickupCity, setPickupCity] = useState('Chennai');
  const [dropCity, setDropCity] = useState('Coimbatore');
  const [categoryId, setCategoryId] = useState('cat-sedan');
  const [manualKm, setManualKm] = useState(250);
  const [rentalDays, setRentalDays] = useState(1);
  const [packageId, setPackageId] = useState('pkg-8-80-sed');
  const [hours, setHours] = useState(8);
  const [parkingRupees, setParkingRupees] = useState(0);
  const [nightCharge, setNightCharge] = useState(false);
  const [couponCode, setCouponCode] = useState('');

  const route = useMemo(
    () =>
      master?.routes.find(
        (r) =>
          (r.origin === pickupCity && r.destination === dropCity) ||
          (r.allowReverse && r.origin === dropCity && r.destination === pickupCity)
      ),
    [master, pickupCity, dropCity]
  );

  const calc = useMemo(() => {
    if (!master) return null;
    const srv = master.serviceTypes.find((s) => s.id === serviceTypeId) ?? master.serviceTypes[0];
    const cat = master.categories.find((c) => c.id === categoryId) ?? master.categories[0];
    if (!srv || !cat) return null;
    const tariff = selectBestTariff(master.tariffs, srv.id, cat.id, route?.id);
    const pkg = master.packages.find((p) => p.id === packageId);
    const coupon = couponCode ? master.coupons.find((c) => c.code.toLowerCase() === couponCode.trim().toLowerCase()) : undefined;
    const baseKm = route ? route.distanceKm : manualKm;
    const estKm = srv.fareMethod === 'round_trip_daily' ? baseKm * 2 : baseKm;
    return {
      srv,
      cat,
      breakdown: calculateFare({
        serviceType: srv,
        category: cat,
        tariff,
        route,
        rentalPackage: pkg,
        estimatedKm: estKm,
        estimatedHours: hours,
        rentalDays,
        parkingEstimatePaise: parkingRupees * 100,
        applyNightCharge: nightCharge,
        coupon,
      }),
    };
  }, [master, serviceTypeId, categoryId, route, manualKm, rentalDays, packageId, hours, parkingRupees, nightCharge, couponCode]);

  const compareList = useMemo(() => {
    if (!master || !calc) return [];
    return master.categories.slice(0, 6).map((cat) => {
      const tariff = selectBestTariff(master.tariffs, calc.srv.id, cat.id, route?.id);
      const baseKm = route ? route.distanceKm : manualKm;
      const b = calculateFare({
        serviceType: calc.srv,
        category: cat,
        tariff,
        route,
        estimatedKm: calc.srv.fareMethod === 'round_trip_daily' ? baseKm * 2 : baseKm,
        estimatedHours: hours,
        rentalDays,
      });
      return { cat, total: b.totalPaise, perKm: b.ratePerKmPaise };
    });
  }, [master, calc, route, manualKm, hours, rentalDays]);

  const saveEstimate = async () => {
    if (!calc) return;
    const ref = await nextReference('estimate', 'EST', true, 5);
    await db.fareEstimates.add({
      id: makeId('est'),
      referenceNumber: ref,
      branchId: 'br-erode',
      customerName: 'Walk-in Demo Enquiry',
      serviceTypeId: calc.srv.id,
      vehicleCategoryId: calc.cat.id,
      pickupLocation: pickupCity,
      dropLocation: dropCity,
      stops: [],
      pickupDate: new Date().toISOString().slice(0, 10),
      pickupTime: '09:00',
      passengers: Math.min(4, calc.cat.seatingCapacity),
      estimatedKm: calc.breakdown.estimatedKm,
      estimatedHours: hours,
      rentalDays,
      breakdown: calc.breakdown,
      status: 'Draft',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: actor,
      updatedBy: actor,
      revision: 1,
    });
    toast.success(`Fare estimate ${ref} saved.`);
  };

  const downloadPdf = () => {
    if (!calc) return;
    const b = calc.breakdown;
    exportDocumentToPdf({
      title: 'Fare Estimate & Quotation — Demo',
      subtitle: `${calc.srv.name} · ${calc.cat.name}`,
      reference: `EST-${new Date().getFullYear()}-DEMO`,
      meta: [
        ['Route', `${pickupCity} → ${dropCity}`],
        ['Distance Source', b.sourceLabel],
        ['Billable Distance', `${b.billableKm} km`],
        ['Rental Days', String(rentalDays)],
      ],
      columns: ['Component', 'Amount (INR)'],
      rows: [
        ['Base / Package Fare', (b.baseFarePaise / 100).toFixed(2)],
        ['Extra Km / Hour Charges', ((b.extraKmChargePaise + b.extraHourChargePaise) / 100).toFixed(2)],
        ['Driver Allowance', (b.driverAllowancePaise / 100).toFixed(2)],
        ['Tolls / Parking / Permit', ((b.tollEstimatePaise + b.parkingEstimatePaise + b.permitEstimatePaise) / 100).toFixed(2)],
        ['Night Charge', (b.nightChargePaise / 100).toFixed(2)],
        ['Discount', `-${(b.discountPaise / 100).toFixed(2)}`],
        [`Configured Tax (${b.taxRatePercent}%)`, (b.taxPaise / 100).toFixed(2)],
      ],
      totals: [['Estimated Total', formatINR(b.totalPaise, true)]],
      filename: `poeage-fare-estimate-${pickupCity}-${dropCity}.pdf`,
    });
  };

  if (!master || !calc) return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading fare engine...</div>;

  const b = calc.breakdown;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Fare Calculator & Quotation"
        subtitle="Centralized integer-paise fare engine driven by configured static routes, tariffs, and rental packages (Demo)."
        actions={
          <>
            <Button variant="outline" size="sm" onClick={saveEstimate}><Save className="h-4 w-4" /> Save Estimate</Button>
            <Button size="sm" onClick={downloadPdf}><Download className="h-4 w-4" /> Export PDF</Button>
          </>
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="lg:col-span-2 p-5 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField label="Service Type">
              <select value={serviceTypeId} onChange={(e) => setServiceTypeId(e.target.value)} className={selectCls}>
                {master.serviceTypes.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </InputField>
            <InputField label="Vehicle Category">
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectCls}>
                {master.categories.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.seatingCapacity} pax)</option>)}
              </select>
            </InputField>
            <InputField label="Pickup City">
              <select value={pickupCity} onChange={(e) => setPickupCity(e.target.value)} className={selectCls}>
                {master.locations.map((l) => <option key={l.id} value={l.city}>{l.city}</option>)}
              </select>
            </InputField>
            <InputField label="Drop City">
              <select value={dropCity} onChange={(e) => setDropCity(e.target.value)} className={selectCls}>
                {master.locations.map((l) => <option key={l.id} value={l.city}>{l.city}</option>)}
              </select>
            </InputField>
            <InputField label={route ? `Route Distance (${route.code})` : 'Manual Distance (km)'}>
              <input
                type="number"
                value={route ? route.distanceKm : manualKm}
                onChange={(e) => setManualKm(Number(e.target.value))}
                disabled={!!route}
                className={inputCls}
              />
            </InputField>
            <InputField label="Rental Days">
              <input type="number" min={1} max={30} value={rentalDays} onChange={(e) => setRentalDays(Number(e.target.value))} className={inputCls} />
            </InputField>
            {calc.srv.fareMethod === 'hourly_package' && (
              <>
                <InputField label="Rental Package">
                  <select value={packageId} onChange={(e) => setPackageId(e.target.value)} className={selectCls}>
                    {master.packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.packageFarePaise)})</option>)}
                  </select>
                </InputField>
                <InputField label="Estimated Hours">
                  <input type="number" min={1} value={hours} onChange={(e) => setHours(Number(e.target.value))} className={inputCls} />
                </InputField>
              </>
            )}
            <InputField label="Parking Estimate (₹)">
              <input type="number" min={0} value={parkingRupees} onChange={(e) => setParkingRupees(Number(e.target.value))} className={inputCls} />
            </InputField>
            <InputField label="Coupon Code (Demo)">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="PoeageDEMO10 / AIRPORT250" className={inputCls} />
            </InputField>
          </div>
          <label className="inline-flex items-center gap-2 text-[13px] cursor-pointer">
            <input type="checkbox" checked={nightCharge} onChange={(e) => setNightCharge(e.target.checked)} className="rounded border-input" />
            Apply night driving allowance (10 PM – 5 AM)
          </label>

          <div className="border-t border-border pt-4">
            <h3 className="font-heading text-[15px] font-bold mb-2.5">Compare Eligible Vehicle Categories</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {compareList.map((item) => (
                <button
                  key={item.cat.id}
                  onClick={() => setCategoryId(item.cat.id)}
                  className={`rounded-lg border p-3 text-left transition-colors ${
                    item.cat.id === categoryId ? 'border-primary bg-[#FEF3C7]/40 dark:bg-[#35280D]/40' : 'border-border hover:bg-muted/50'
                  }`}
                >
                  <p className="text-[12.5px] font-semibold text-foreground">{item.cat.name}</p>
                  <p className="text-[11px] text-muted-foreground">{formatINR(item.perKm)}/km · {item.cat.seatingCapacity} pax</p>
                  <p className="mt-1 font-heading text-[17px] font-bold text-primary tabular-nums">{formatINR(item.total)}</p>
                </button>
              ))}
            </div>
          </div>
        </Card>

        <Card className="p-5 space-y-2.5">
          <h2 className="font-heading text-[17px] font-bold flex items-center gap-2 border-b border-border pb-2">
            <Calculator className="h-4 w-4 text-primary" /> Fare Breakdown
          </h2>
          <div className="space-y-1.5 text-[13px]">
            <div className="flex justify-between text-muted-foreground"><span>Source</span><span className="text-foreground font-medium">{b.sourceLabel}</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Estimated Km</span><span className="tabular-nums text-foreground">{b.estimatedKm} km</span></div>
            <div className="flex justify-between text-muted-foreground"><span>Billable Km</span><span className="tabular-nums text-foreground font-medium">{b.billableKm} km</span></div>
            <div className="border-t border-border pt-2 space-y-1.5">
              <div className="flex justify-between"><span>Base / Package Fare</span><span className="tabular-nums">{formatINR(b.baseFarePaise)}</span></div>
              {(b.extraKmChargePaise + b.extraHourChargePaise) > 0 && (
                <div className="flex justify-between"><span>Extra Km / Hr</span><span className="tabular-nums">{formatINR(b.extraKmChargePaise + b.extraHourChargePaise)}</span></div>
              )}
              <div className="flex justify-between"><span>Driver Allowance</span><span className="tabular-nums">{formatINR(b.driverAllowancePaise)}</span></div>
              <div className="flex justify-between"><span>Toll Estimate</span><span className="tabular-nums">{formatINR(b.tollEstimatePaise)}</span></div>
              <div className="flex justify-between"><span>Parking Estimate</span><span className="tabular-nums">{formatINR(b.parkingEstimatePaise)}</span></div>
              <div className="flex justify-between"><span>Permit Estimate</span><span className="tabular-nums">{formatINR(b.permitEstimatePaise)}</span></div>
              {b.nightChargePaise > 0 && <div className="flex justify-between"><span>Night Charge</span><span className="tabular-nums">{formatINR(b.nightChargePaise)}</span></div>}
              {b.discountPaise > 0 && <div className="flex justify-between text-[#16835D]"><span>Discount ({b.couponCode})</span><span className="tabular-nums">−{formatINR(b.discountPaise)}</span></div>}
              <div className="flex justify-between text-muted-foreground"><span>Tax ({b.taxRatePercent}%)</span><span className="tabular-nums">{formatINR(b.taxPaise)}</span></div>
            </div>
            <div className="flex justify-between border-t border-border pt-3 text-[18px] font-bold">
              <span>Estimated Total</span>
              <span className="tabular-nums text-primary">{formatINR(b.totalPaise)}</span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground pt-2">
            All rates, tolls, and distances are fictional demonstration configurations, not live navigation or verified operator quotes.
          </p>
        </Card>
      </div>
    </div>
  );
}
