import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { toast } from 'sonner';
import { Save, Calculator } from 'lucide-react';
import { db, logActivity, nextReference } from '@/database/db';
import { calculateFare, selectBestTariff } from '@/domain/calculations/fareEngine';
import { useAppStore } from '@/stores/appStore';
import { formatINR, makeId } from '@/utils/format';
import type { Booking, PaymentMethod } from '@/types/models';
import { Button, Card, PageHeader } from '@/components/shared/UIPrimitives';
import { InputField, inputCls, selectCls, textareaCls } from '@/components/shared/Modal';

export function NewBookingPage() {
  const navigate = useNavigate();
  const defaultBranch = useAppStore((s) => s.selectedBranchId);
  const actor = useAppStore((s) => s.activeUserName);

  const master = useLiveQuery(async () => {
    const [customers, branches, serviceTypes, categories, locations, routes, tariffs, packages, coupons] =
      await Promise.all([
        db.customers.where('status').equals('Active').toArray(),
        db.branches.toArray(),
        db.serviceTypes.where('active').equals(1 as any).toArray().catch(() => db.serviceTypes.toArray()),
        db.vehicleCategories.toArray(),
        db.serviceLocations.toArray(),
        db.routes.toArray(),
        db.tariffs.toArray(),
        db.rentalPackages.toArray(),
        db.coupons.toArray(),
      ]);
    return {
      customers,
      branches,
      serviceTypes: serviceTypes.filter((s) => s.active),
      categories: categories.filter((c) => c.active),
      locations: locations.filter((l) => l.active),
      routes: routes.filter((r) => r.active),
      tariffs,
      packages,
      coupons,
    };
  }, []);

  const [customerId, setCustomerId] = useState('');
  const [branchId, setBranchId] = useState(defaultBranch === 'all' ? 'br-erode' : defaultBranch);
  const [serviceTypeId, setServiceTypeId] = useState('srv-oneway');
  const [categoryId, setCategoryId] = useState('cat-sedan');
  const [pickupCity, setPickupCity] = useState('Erode');
  const [dropCity, setDropCity] = useState('Coimbatore');
  const [pickupAddress, setPickupAddress] = useState('');
  const [dropAddress, setDropAddress] = useState('');
  const [pickupDate, setPickupDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [pickupTime, setPickupTime] = useState('09:00');
  const [rentalDays, setRentalDays] = useState(1);
  const [passengers, setPassengers] = useState(3);
  const [manualKm, setManualKm] = useState<number>(100);
  const [couponCode, setCouponCode] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash — Demo');
  const [priority, setPriority] = useState<Booking['priority']>('Standard');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const matchedRoute = useMemo(() => {
    if (!master) return undefined;
    return master.routes.find(
      (r) =>
        (r.origin === pickupCity && r.destination === dropCity) ||
        (r.allowReverse && r.origin === dropCity && r.destination === pickupCity)
    );
  }, [master, pickupCity, dropCity]);

  const fare = useMemo(() => {
    if (!master) return null;
    const srv = master.serviceTypes.find((s) => s.id === serviceTypeId) ?? master.serviceTypes[0];
    const cat = master.categories.find((c) => c.id === categoryId) ?? master.categories[0];
    if (!srv || !cat) return null;
    const tariff = selectBestTariff(master.tariffs, srv.id, cat.id, matchedRoute?.id, branchId);
    const pkg = srv.fareMethod === 'hourly_package' ? master.packages.find((p) => p.vehicleCategoryId === cat.id) ?? master.packages[0] : undefined;
    const coupon = couponCode.trim()
      ? master.coupons.find((c) => c.code.toLowerCase() === couponCode.trim().toLowerCase())
      : undefined;
    const baseKm = matchedRoute ? matchedRoute.distanceKm : manualKm;
    const effectiveKm = srv.fareMethod === 'round_trip_daily' ? baseKm * 2 : baseKm;
    return calculateFare({
      serviceType: srv,
      category: cat,
      tariff,
      route: matchedRoute,
      rentalPackage: pkg,
      estimatedKm: effectiveKm,
      estimatedHours: 8,
      rentalDays,
      coupon,
    });
  }, [master, serviceTypeId, categoryId, matchedRoute, branchId, manualKm, rentalDays, couponCode]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!master || !fare) return;
    const cus = master.customers.find((c) => c.id === customerId) ?? master.customers[0];
    if (!cus) {
      toast.error('Please select or register a customer first.');
      return;
    }
    const cat = master.categories.find((c) => c.id === categoryId);
    const srv = master.serviceTypes.find((s) => s.id === serviceTypeId);
    if (cat && passengers > cat.seatingCapacity) {
      toast.error(`Passenger count (${passengers}) exceeds ${cat.name} seating capacity (${cat.seatingCapacity}).`);
      return;
    }

    setSaving(true);
    try {
      const ref = await nextReference('booking', 'BK', true, 5);
      const ts = new Date().toISOString();
      const pickupDt = new Date(`${pickupDate}T${pickupTime}:00`).toISOString();
      const bookingId = makeId('bk');

      const booking: Booking = {
        id: bookingId,
        referenceNumber: ref,
        branchId,
        customerId: cus.id,
        customerName: cus.name,
        customerContact: cus.contact,
        corporateAccountId: cus.corporateAccountId,
        serviceTypeId: srv?.id ?? serviceTypeId,
        serviceTypeName: srv?.name ?? 'One-Way Trip',
        pickupCity,
        pickupAddress: pickupAddress || `${pickupCity} Pickup Point (Demo)`,
        dropCity,
        dropAddress: dropAddress || `${dropCity} Drop Point (Demo)`,
        stops: [],
        pickupDateTime: pickupDt,
        estimatedDurationMinutes: matchedRoute ? matchedRoute.estimatedDurationMinutes * rentalDays : 180,
        rentalDays,
        passengers,
        vehicleCategoryId: cat?.id ?? categoryId,
        vehicleCategoryName: cat?.name ?? 'Sedan',
        acPreference: 'A/C',
        routeId: matchedRoute?.id,
        estimatedKm: fare.estimatedKm,
        tariffSnapshot: fare,
        estimatedFarePaise: fare.totalPaise,
        advanceRequiredPaise: Math.round(fare.totalPaise * 0.25),
        advancePaidPaise: 0,
        paymentMethodPreference: paymentMethod,
        billingArrangement: cus.corporateAccountId ? 'Corporate Credit' : 'Pay After Trip',
        source: 'Manual Entry — Demo',
        bookingExecutive: actor,
        priority,
        status: 'Pending Assignment',
        notes,
        history: [
          {
            id: makeId('bh'),
            timestamp: ts,
            actor,
            action: 'Booking Created',
            note: `Created booking ${ref} (${pickupCity} → ${dropCity}) with fare snapshot ${formatINR(fare.totalPaise)}.`,
          },
        ],
        createdAt: ts,
        updatedAt: ts,
        createdBy: actor,
        updatedBy: actor,
        revision: 1,
      };

      await db.bookings.add(booking);
      await logActivity({
        branchId,
        module: 'Bookings',
        action: 'Created',
        recordRef: ref,
        actor,
        description: `Created booking ${ref} for ${cus.name} (${pickupCity} → ${dropCity}).`,
      });
      toast.success(`Booking ${ref} created and sent to Dispatch queue.`);
      navigate(`/bookings/${bookingId}`);
    } catch (err: any) {
      toast.error(err.message || 'Failed to save booking.');
    } finally {
      setSaving(false);
    }
  };

  if (!master) return <div className="p-8 text-center text-[13px] text-muted-foreground">Loading booking form...</div>;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Create New Booking"
        subtitle="Create a fictional taxi booking with live tariff calculation and automatic dispatch queue routing."
      />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
        <Card className="lg:col-span-2 p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField label="Customer" required>
              <select value={customerId || master.customers[0]?.id || ''} onChange={(e) => setCustomerId(e.target.value)} className={selectCls}>
                {master.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.referenceNumber}) — {c.city}
                  </option>
                ))}
              </select>
            </InputField>

            <InputField label="Branch" required>
              <select value={branchId} onChange={(e) => setBranchId(e.target.value)} className={selectCls}>
                {master.branches.map((b) => (
                  <option key={b.id} value={b.id}>{b.name}</option>
                ))}
              </select>
            </InputField>

            <InputField label="Service Type" required>
              <select value={serviceTypeId} onChange={(e) => setServiceTypeId(e.target.value)} className={selectCls}>
                {master.serviceTypes.map((s) => (
                  <option key={s.id} value={s.id}>{s.name}</option>
                ))}
              </select>
            </InputField>

            <InputField label="Vehicle Category" required>
              <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={selectCls}>
                {master.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.seatingCapacity} pax) — {formatINR(c.defaultOneWayRatePaise)}/km
                  </option>
                ))}
              </select>
            </InputField>

            <InputField label="Pickup City" required>
              <select value={pickupCity} onChange={(e) => setPickupCity(e.target.value)} className={selectCls}>
                {master.locations.filter((l) => l.pickupEnabled).map((l) => (
                  <option key={l.id} value={l.city}>{l.city}</option>
                ))}
              </select>
            </InputField>

            <InputField label="Drop City" required>
              <select value={dropCity} onChange={(e) => setDropCity(e.target.value)} className={selectCls}>
                {master.locations.filter((l) => l.dropEnabled).map((l) => (
                  <option key={l.id} value={l.city}>{l.city}</option>
                ))}
              </select>
            </InputField>

            <InputField label="Pickup Address Placeholder">
              <input value={pickupAddress} onChange={(e) => setPickupAddress(e.target.value)} placeholder="Demo pickup landmark" className={inputCls} />
            </InputField>

            <InputField label="Drop Address Placeholder">
              <input value={dropAddress} onChange={(e) => setDropAddress(e.target.value)} placeholder="Demo drop landmark" className={inputCls} />
            </InputField>

            <InputField label="Pickup Date" required>
              <input type="date" value={pickupDate} onChange={(e) => setPickupDate(e.target.value)} className={inputCls} required />
            </InputField>

            <InputField label="Pickup Time" required>
              <input type="time" value={pickupTime} onChange={(e) => setPickupTime(e.target.value)} className={inputCls} required />
            </InputField>

            <InputField label="Passengers" required>
              <input type="number" min={1} max={45} value={passengers} onChange={(e) => setPassengers(Number(e.target.value))} className={inputCls} />
            </InputField>

            <InputField label="Rental Days">
              <input type="number" min={1} max={30} value={rentalDays} onChange={(e) => setRentalDays(Number(e.target.value))} className={inputCls} />
            </InputField>

            {!matchedRoute && (
              <InputField label="Manual Distance (km) — Demo">
                <input type="number" min={10} value={manualKm} onChange={(e) => setManualKm(Number(e.target.value))} className={inputCls} />
              </InputField>
            )}

            <InputField label="Payment Preference">
              <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)} className={selectCls}>
                <option>Cash — Demo</option>
                <option>UPI — Simulated</option>
                <option>Card — Simulated</option>
                <option>Bank Transfer — Simulated</option>
                <option>Corporate Credit</option>
              </select>
            </InputField>

            <InputField label="Priority">
              <select value={priority} onChange={(e) => setPriority(e.target.value as Booking['priority'])} className={selectCls}>
                <option>Standard</option>
                <option>High</option>
                <option>VIP — Demo</option>
              </select>
            </InputField>

            <InputField label="Coupon Code (optional)">
              <input value={couponCode} onChange={(e) => setCouponCode(e.target.value)} placeholder="e.g. PoeageDEMO10" className={inputCls} />
            </InputField>
          </div>

          <InputField label="Trip Notes">
            <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special instructions (fictional demo)" className={textareaCls} />
          </InputField>
        </Card>

        {/* Fare Snapshot Preview */}
        <Card className="p-5 space-y-3 lg:sticky lg:top-4">
          <h2 className="font-heading text-[17px] font-bold flex items-center gap-2">
            <Calculator className="h-4 w-4 text-primary" /> Estimated Fare Breakdown
          </h2>
          {fare && (
            <div className="space-y-2 text-[13px]">
              <div className="flex justify-between text-muted-foreground">
                <span>Source</span>
                <span className="font-medium text-foreground">{fare.sourceLabel}</span>
              </div>
              <div className="flex justify-between text-muted-foreground">
                <span>Est. / Billable Km</span>
                <span className="tabular-nums font-medium text-foreground">{fare.estimatedKm} / {fare.billableKm} km</span>
              </div>
              <div className="border-t border-border pt-2 space-y-1.5">
                <div className="flex justify-between"><span>Base Fare</span><span className="tabular-nums">{formatINR(fare.baseFarePaise)}</span></div>
                {fare.driverAllowancePaise > 0 && (
                  <div className="flex justify-between"><span>Driver Allowance</span><span className="tabular-nums">{formatINR(fare.driverAllowancePaise)}</span></div>
                )}
                {fare.tollEstimatePaise > 0 && (
                  <div className="flex justify-between"><span>Toll Estimate</span><span className="tabular-nums">{formatINR(fare.tollEstimatePaise)}</span></div>
                )}
                {fare.permitEstimatePaise > 0 && (
                  <div className="flex justify-between"><span>Permit Estimate</span><span className="tabular-nums">{formatINR(fare.permitEstimatePaise)}</span></div>
                )}
                {fare.discountPaise > 0 && (
                  <div className="flex justify-between text-[#16835D]"><span>Discount ({fare.couponCode ?? 'Applied'})</span><span className="tabular-nums">−{formatINR(fare.discountPaise)}</span></div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Configured Tax ({fare.taxRatePercent}%)</span>
                  <span className="tabular-nums">{formatINR(fare.taxPaise)}</span>
                </div>
              </div>
              <div className="flex justify-between border-t border-border pt-2.5 text-[16px] font-bold">
                <span>Estimated Total</span>
                <span className="tabular-nums text-primary">{formatINR(fare.totalPaise)}</span>
              </div>
              <p className="text-[11px] text-muted-foreground pt-1">
                25% Advance req.: <strong className="tabular-nums">{formatINR(Math.round(fare.totalPaise * 0.25))}</strong>. Demo tariff rates only.
              </p>
            </div>
          )}

          <div className="pt-2 space-y-2">
            <Button type="submit" className="w-full" disabled={saving}>
              <Save className="h-4 w-4" />
              {saving ? 'Saving...' : 'Confirm & Send to Dispatch'}
            </Button>
            <Button type="button" variant="outline" className="w-full" onClick={() => navigate('/bookings')}>
              Cancel
            </Button>
          </div>
        </Card>
      </form>
    </div>
  );
}
