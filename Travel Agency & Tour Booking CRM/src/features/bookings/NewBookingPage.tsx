import React, { useMemo, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { useNavigate } from 'react-router-dom';
import { db } from '@/database/db';
import { nextReference } from '@/database/referenceService';
import { logActivity } from '@/domain/services/activityService';
import { checkDepartureCapacity, isValidDateRange } from '@/domain/validators/rules';
import { useAppStore } from '@/stores/useAppStore';
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Label, PageHeader, Select, Textarea } from '@/components/ui/primitives';
import { addDaysISO, formatINR, roundMoney, toISODate } from '@/utils/format';
import { uid } from '@/utils/cn';
import { toast } from 'sonner';

export const NewBookingPage: React.FC = () => {
  const navigate = useNavigate();
  const branchId = useAppStore((s) => s.selectedBranchId);
  const customers = useLiveQuery(() => db.customers.toArray(), []) || [];
  const packages = useLiveQuery(() => db.packages.toArray(), []) || [];
  const departures = useLiveQuery(() => db.departures.toArray(), []) || [];
  const employees = useLiveQuery(() => db.employees.toArray(), []) || [];

  const [form, setForm] = useState({
    customerId: 'cus-1',
    packageId: 'pkg-1',
    departureId: '',
    departureDate: addDaysISO(toISODate(), 21),
    returnDate: addDaysISO(toISODate(), 24),
    adults: 2,
    children: 0,
    infants: 0,
    discount: 0,
    assignedConsultantId: 'emp-7',
    assignedCoordinatorId: 'emp-17',
    specialRequirements: '',
  });

  const pkg = packages.find((p) => p.id === form.packageId);
  const pricing = useMemo(() => {
    if (!pkg) return { gross: 0, net: 0, tax: 0, total: 0, deposit: 0, estCost: 0 };
    const gross = roundMoney(pkg.adultPrice * form.adults + pkg.childPrice * form.children + pkg.infantPrice * form.infants);
    const discount = Math.min(gross, Math.max(0, form.discount));
    const net = roundMoney(gross - discount);
    const tax = roundMoney(net * 0.05);
    const total = roundMoney(net + tax);
    return {
      gross,
      net,
      tax,
      total,
      deposit: roundMoney(total * 0.25),
      estCost: roundMoney(pkg.baseEstimatedCost * (form.adults + form.children * 0.7)),
    };
  }, [pkg, form.adults, form.children, form.infants, form.discount]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cus = customers.find((c) => c.id === form.customerId);
    if (!cus || !pkg) return toast.error('Select valid customer and package.');
    if (!isValidDateRange(form.departureDate, form.returnDate)) {
      return toast.error('Return date must be on or after departure date.');
    }
    const totalPax = form.adults + form.children + form.infants;
    if (totalPax <= 0) return toast.error('Total travelers must be at least 1.');

    if (form.departureId) {
      const dep = departures.find((d) => d.id === form.departureId);
      if (dep) {
        const cap = checkDepartureCapacity(dep, totalPax);
        if (!cap.allowed) return toast.error(cap.reason || 'Capacity exceeded.');
        await db.departures.update(dep.id, {
          confirmedTravelers: dep.confirmedTravelers + totalPax,
          availableCapacity: Math.max(0, dep.totalCapacity - (dep.confirmedTravelers + totalPax) - dep.tentativeTravelers),
          updatedAt: new Date().toISOString(),
        });
      }
    }

    const bkRef = await nextReference('booking');
    const invRef = await nextReference('invoice');
    const now = new Date().toISOString();
    const bkId = uid('bk');

    await db.bookings.add({
      id: bkId,
      referenceNumber: bkRef,
      branchId: branchId === 'all' ? cus.branchId : branchId,
      customerId: cus.id,
      customerName: cus.name,
      packageId: pkg.id,
      packageName: pkg.name,
      departureId: form.departureId || undefined,
      destinationName: pkg.destinationName,
      scope: pkg.scope,
      travelCategory: pkg.category,
      bookingDate: toISODate(),
      departureDate: form.departureDate,
      returnDate: form.returnDate,
      adults: form.adults,
      children: form.children,
      infants: form.infants,
      totalTravelers: totalPax,
      grossSellingAmount: pricing.gross,
      discount: form.discount,
      netSellingAmount: pricing.net,
      taxAmount: pricing.tax,
      totalBookingValue: pricing.total,
      depositRequired: pricing.deposit,
      amountPaid: 0,
      outstandingAmount: pricing.total,
      estimatedSupplierCost: pricing.estCost,
      confirmedSupplierCost: 0,
      directExpenses: 0,
      assignedConsultantId: form.assignedConsultantId,
      assignedCoordinatorId: form.assignedCoordinatorId,
      supplierStatus: 'Pending',
      specialRequirements: form.specialRequirements,
      status: 'Pending Deposit',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });

    await db.invoices.add({
      id: uid('inv'),
      referenceNumber: invRef,
      branchId: branchId === 'all' ? cus.branchId : branchId,
      customerId: cus.id,
      customerName: cus.name,
      bookingId: bkId,
      bookingRef: bkRef,
      destinationName: pkg.destinationName,
      invoiceDate: toISODate(),
      dueDate: addDaysISO(form.departureDate, -7),
      lines: [{ id: uid('inl'), category: 'Tour Package', description: `${pkg.name} (${totalPax} Pax)`, quantity: 1, unitPrice: pricing.gross, discount: form.discount, taxRate: 5, lineTotal: pricing.net, taxAmount: pricing.tax }],
      subtotal: pricing.gross,
      discountTotal: form.discount,
      taxTotal: pricing.tax,
      totalAmount: pricing.total,
      amountPaid: 0,
      creditAdjusted: 0,
      outstandingAmount: pricing.total,
      paymentTerms: '25% deposit on confirmation (demo).',
      notes: 'Generated on booking creation.',
      status: 'Issued',
      createdAt: now,
      updatedAt: now,
      createdBy: 'System',
      updatedBy: 'System',
    });

    await logActivity({
      module: 'Bookings',
      action: 'Booking Created',
      relatedRef: bkRef,
      description: `Created demo booking ${bkRef} for ${cus.name} (${pkg.name}).`,
    });

    toast.success(`Booking ${bkRef} created with Invoice ${invRef}.`);
    navigate('/bookings');
  };

  return (
    <div className="space-y-5">
      <PageHeader title="Create New Booking" subtitle="Create a fictional local booking record with automatic invoice generation and departure capacity validation." />

      <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-5 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader><CardTitle>Booking Details</CardTitle></CardHeader>
          <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label>Customer *</Label>
              <Select value={form.customerId} onChange={(e) => setForm({ ...form, customerId: e.target.value })}>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.referenceNumber})</option>)}
              </Select>
            </div>
            <div>
              <Label>Tour Package *</Label>
              <Select
                value={form.packageId}
                onChange={(e) => {
                  const p = packages.find((x) => x.id === e.target.value);
                  setForm({
                    ...form,
                    packageId: e.target.value,
                    returnDate: p ? addDaysISO(form.departureDate, p.days - 1) : form.returnDate,
                  });
                }}
              >
                {packages.map((p) => <option key={p.id} value={p.id}>{p.name} ({formatINR(p.adultPrice)}/adult)</option>)}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Optional Fixed Departure Batch</Label>
              <Select value={form.departureId} onChange={(e) => setForm({ ...form, departureId: e.target.value })}>
                <option value="">Customized / Private Departure (No batch limit)</option>
                {departures.filter((d) => d.status !== 'Cancelled' && d.status !== 'Completed').map((d) => (
                  <option key={d.id} value={d.id}>{d.referenceNumber} — {d.packageName} ({d.departureDate}) · {d.availableCapacity} seat(s) left</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Departure Date *</Label>
              <Input type="date" value={form.departureDate} onChange={(e) => setForm({ ...form, departureDate: e.target.value })} required />
            </div>
            <div>
              <Label>Return Date *</Label>
              <Input type="date" value={form.returnDate} onChange={(e) => setForm({ ...form, returnDate: e.target.value })} required />
            </div>
            <div>
              <Label>Adults</Label>
              <Input type="number" min={1} value={form.adults} onChange={(e) => setForm({ ...form, adults: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Children</Label>
              <Input type="number" min={0} value={form.children} onChange={(e) => setForm({ ...form, children: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Discount (INR)</Label>
              <Input type="number" min={0} value={form.discount} onChange={(e) => setForm({ ...form, discount: Number(e.target.value) })} />
            </div>
            <div>
              <Label>Assigned Coordinator</Label>
              <Select value={form.assignedCoordinatorId} onChange={(e) => setForm({ ...form, assignedCoordinatorId: e.target.value })}>
                {employees.filter((e) => e.department === 'Tour Operations').map((e) => (
                  <option key={e.id} value={e.id}>{e.name}</option>
                ))}
              </Select>
            </div>
            <div className="sm:col-span-2">
              <Label>Special Administrative Requirements</Label>
              <Textarea rows={2} value={form.specialRequirements} onChange={(e) => setForm({ ...form, specialRequirements: e.target.value })} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Commercial Summary</CardTitle></CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Gross Amount</span><span>{formatINR(pricing.gross)}</span></div>
            <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Discount</span><span className="text-success">-{formatINR(form.discount)}</span></div>
            <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Net Selling</span><span>{formatINR(pricing.net)}</span></div>
            <div className="flex justify-between tabular-nums"><span className="text-muted-foreground">Demo Tax (5%)</span><span>{formatINR(pricing.tax)}</span></div>
            <div className="flex justify-between border-t border-border pt-2.5 font-heading text-base font-bold tabular-nums">
              <span>Total Value</span>
              <span className="text-primary">{formatINR(pricing.total)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>Deposit Required (25%)</span>
              <span className="font-semibold text-foreground">{formatINR(pricing.deposit)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground tabular-nums">
              <span>Est. Gross Profit</span>
              <span className="font-semibold text-success">{formatINR(pricing.net - pricing.estCost)}</span>
            </div>
            <div className="pt-3 space-y-2">
              <Button type="submit" className="w-full">Confirm Demo Booking</Button>
              <Button type="button" variant="outline" className="w-full" onClick={() => navigate('/bookings')}>Cancel</Button>
            </div>
          </CardContent>
        </Card>
      </form>
    </div>
  );
};
