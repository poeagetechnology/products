import React, { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { CheckCircle2, ChevronLeft, ChevronRight, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import { db } from '@/database/db';
import { logActivity, nextRef } from '@/database/helpers';
import { Button, Card, Input, Label, PageHeader, Select, StatusBadge, Textarea } from '@/components/ui/primitives';
import { formatDate, formatINR, newId, toPaise, todayISO } from '@/utils/format';
import {
  buildDefaultMilestones,
  calcBookingTotals,
  checkHallAvailability,
  resolveBaseRate,
} from '@/domain/calculations';
import type { Booking, BookingSession, BookingStatus, FunctionCategory, PaymentMethod } from '@/types/models';

const STEPS = [
  'Customer',
  'Function',
  'Hall & Schedule',
  'Package & Services',
  'Pricing',
  'Payment Schedule',
  'Review & Confirm',
];

const FUNCTION_CATEGORIES: FunctionCategory[] = [
  'Wedding', 'Wedding Reception', 'Engagement', 'Muhurtham', 'Seemantham',
  'Naming Ceremony', 'Ayush Homam', 'Birthday Celebration', 'Anniversary',
  'Family Gathering', 'Corporate Function', 'Religious Function',
  'Educational Event', 'Community Event', 'Exhibition', 'Other Private Function',
];

export const NewBookingWizardPage: React.FC = () => {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [step, setStep] = useState(0);

  const [customerId, setCustomerId] = useState('');
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerCity, setNewCustomerCity] = useState('Erode');

  const [functionName, setFunctionName] = useState('');
  const [functionType, setFunctionType] = useState<FunctionCategory>('Wedding');
  const [brideName, setBrideName] = useState('');
  const [groomName, setGroomName] = useState('');
  const [expectedGuests, setExpectedGuests] = useState(400);

  const [hallId, setHallId] = useState(params.get('hallId') ?? '');
  const [functionDate, setFunctionDate] = useState(params.get('date') ?? todayISO());
  const [session, setSession] = useState<BookingSession>((params.get('session') as BookingSession) || 'Full Day');

  const [packageId, setPackageId] = useState('');
  const [additionalServicesRs, setAdditionalServicesRs] = useState(0);
  const [discountRs, setDiscountRs] = useState(0);
  const [depositRs, setDepositRs] = useState(25000);
  const [advanceRs, setAdvanceRs] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('UPI Recorded');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const data = useLiveQuery(async () => {
    const [customers, halls, packages, tariffs, specialDates, bookings, holds, maintenance] = await Promise.all([
      db.customers.toArray(),
      db.halls.toArray(),
      db.bookingPackages.toArray(),
      db.hallTariffs.toArray(),
      db.specialDates.toArray(),
      db.bookings.toArray(),
      db.bookingHolds.toArray(),
      db.maintenanceRecords.toArray(),
    ]);
    return { customers, halls, packages, tariffs, specialDates, bookings, holds, maintenance };
  }, []);

  const activeHall = useMemo(
    () => data?.halls.find((h) => h.id === hallId) ?? data?.halls[0],
    [data, hallId]
  );
  const effectiveHallId = hallId || activeHall?.id || '';

  const selectedPackage = useMemo(
    () => data?.packages.find((p) => p.id === packageId),
    [data, packageId]
  );

  const availability = useMemo(() => {
    if (!data || !effectiveHallId) return null;
    const start = session === 'Evening Session' ? `${functionDate}T15:00:00` : `${functionDate}T06:00:00`;
    const end = session === 'Morning Session' ? `${functionDate}T14:00:00` : `${functionDate}T23:55:00`;
    return checkHallAvailability({
      hallId: effectiveHallId,
      intervalStart: start,
      intervalEnd: end,
      bookings: data.bookings,
      holds: data.holds,
      maintenance: data.maintenance,
    });
  }, [data, effectiveHallId, functionDate, session]);

  const rateInfo = useMemo(() => {
    if (!data || !activeHall) return null;
    return resolveBaseRate({
      hallId: activeHall.id,
      hallBaseRentalPaise: activeHall.baseRentalPaise,
      date: functionDate,
      session,
      specialDates: data.specialDates,
      tariffs: data.tariffs,
      selectedPackage,
    });
  }, [data, activeHall, functionDate, session, selectedPackage]);

  const totals = useMemo(() => {
    return calcBookingTotals({
      baseAmountPaise: rateInfo?.baseAmountPaise ?? 0,
      servicesAmountPaise: toPaise(additionalServicesRs),
      extraHoursPaise: 0,
      discountPaise: toPaise(discountRs),
      taxPercent: rateInfo?.taxPercent ?? 18,
    });
  }, [rateInfo, additionalServicesRs, discountRs]);

  const milestones = useMemo(() => buildDefaultMilestones(totals.totalPaise), [totals.totalPaise]);

  if (!data) return null;

  const selectedCustomer = data.customers.find((c) => c.id === customerId);

  const handleSave = async (targetStatus: BookingStatus) => {
    if (!activeHall) return toast.error('Please select a marriage hall.');
    if (!customerId && !newCustomerName.trim()) {
      return toast.error('Please select an existing customer or enter a new customer name.');
    }
    if (!functionName.trim()) {
      return toast.error('Please enter a function name.');
    }

    // Revalidate availability inside commit path
    const start = session === 'Evening Session' ? `${functionDate}T15:00:00` : `${functionDate}T06:00:00`;
    const end = session === 'Morning Session' ? `${functionDate}T14:00:00` : `${functionDate}T23:55:00`;
    const latestBookings = await db.bookings.toArray();
    const latestHolds = await db.bookingHolds.toArray();
    const latestMaint = await db.maintenanceRecords.toArray();
    const check = checkHallAvailability({
      hallId: activeHall.id,
      intervalStart: start,
      intervalEnd: end,
      bookings: latestBookings,
      holds: latestHolds,
      maintenance: latestMaint,
    });

    if (targetStatus === 'Confirmed' && check.hasConflict) {
      return toast.error(`Cannot confirm booking: ${check.status} (${[...check.conflictingBookingRefs, ...check.conflictingHoldRefs, ...check.conflictingMaintenanceRefs].join(', ')})`);
    }

    setSubmitting(true);
    try {
      const now = new Date().toISOString();
      let finalCustomerId = customerId;
      let finalCustomerName = selectedCustomer?.name ?? newCustomerName.trim();

      if (!finalCustomerId) {
        finalCustomerId = newId();
        const cRef = await nextRef('CUS', false);
        await db.customers.put({
          id: finalCustomerId,
          refNo: cRef,
          branchId: activeHall.branchId,
          name: finalCustomerName,
          type: 'Family',
          contactPerson: finalCustomerName,
          phone: newCustomerPhone.trim() || 'XXXXX-0000',
          email: 'customer@example.com',
          address: newCustomerCity,
          city: newCustomerCity,
          state: 'Tamil Nadu',
          postalCode: '638001',
          preferredMethod: 'Phone',
          status: 'Active',
          createdAt: now,
          updatedAt: now,
          createdBy: 'Demo User',
          updatedBy: 'Demo User',
        });
      }

      const bId = newId();
      const bRef = await nextRef('BKG');
      const advancePaise = toPaise(advanceRs);
      const depositPaise = toPaise(depositRs);
      const requiredAdvancePaise = Math.round(totals.totalPaise * 0.25);

      const booking: Booking = {
        id: bId,
        refNo: bRef,
        branchId: activeHall.branchId,
        customerId: finalCustomerId,
        customerName: finalCustomerName,
        hallId: activeHall.id,
        packageId: selectedPackage?.id,
        packageName: selectedPackage?.name,
        functionName: functionName.trim(),
        functionType,
        brideName: brideName.trim() || undefined,
        groomName: groomName.trim() || undefined,
        session,
        functionDate,
        setupStart: start,
        handoverAt: `${functionDate}T08:00:00`,
        functionStart: `${functionDate}T09:00:00`,
        functionEnd: `${functionDate}T21:00:00`,
        checkoutAt: `${functionDate}T22:00:00`,
        cleaningEnd: end,
        expectedGuests,
        assignedManager: 'Suresh Kumar',
        rentalAmountPaise: rateInfo?.isPackage ? 0 : (rateInfo?.baseAmountPaise ?? 0),
        packageAmountPaise: rateInfo?.isPackage ? (rateInfo?.baseAmountPaise ?? 0) : 0,
        servicesAmountPaise: toPaise(additionalServicesRs),
        extraHoursPaise: 0,
        discountPaise: toPaise(discountRs),
        taxPercent: rateInfo?.taxPercent ?? 18,
        taxAmountPaise: totals.taxAmountPaise,
        totalPaise: totals.totalPaise,
        requiredAdvancePaise,
        requiredDepositPaise: depositPaise,
        recordedAdvancePaise: advancePaise,
        paidAmountPaise: advancePaise,
        balancePaise: Math.max(0, totals.totalPaise - advancePaise),
        paymentStatus: advancePaise >= totals.totalPaise ? 'Paid' : advancePaise > 0 ? 'Partially Paid' : 'Unpaid',
        readinessScore: 0,
        notes: notes.trim() || undefined,
        status: targetStatus,
        version: 1,
        createdAt: now,
        updatedAt: now,
        createdBy: 'Demo User',
        updatedBy: 'Demo User',
      };

      await db.transaction('rw', [db.bookings, db.bookingPaymentMilestones, db.customerPayments, db.securityDeposits, db.functionChecklists, db.bookingHolds, db.housekeepingTasks], async () => {
        await db.bookings.put(booking);

        // Save payment milestones
        for (let i = 0; i < milestones.length; i++) {
          const m = milestones[i];
          const mRef = await nextRef('MLS');
          await db.bookingPaymentMilestones.put({
            id: newId(),
            refNo: mRef,
            branchId: activeHall.branchId,
            bookingId: bId,
            name: m.name,
            percent: m.percent,
            amountPaise: m.amountPaise,
            dueDate: functionDate,
            paidPaise: i === 0 ? Math.min(advancePaise, m.amountPaise) : 0,
            balancePaise: Math.max(0, m.amountPaise - (i === 0 ? Math.min(advancePaise, m.amountPaise) : 0)),
            status: i === 0 && advancePaise >= m.amountPaise ? 'Fulfilled' : i === 0 && advancePaise > 0 ? 'Partially Fulfilled' : 'Pending',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          });
        }

        // Record local advance payment if entered
        if (advancePaise > 0) {
          const pRef = await nextRef('PMT');
          await db.customerPayments.put({
            id: newId(),
            refNo: pRef,
            branchId: activeHall.branchId,
            customerId: finalCustomerId,
            customerName: finalCustomerName,
            bookingId: bId,
            paymentType: 'Advance',
            paymentDate: todayISO(),
            amountPaise: advancePaise,
            allocatedPaise: 0,
            method: paymentMethod,
            txRef: `DEMO-ADV-${pRef}`,
            receivedBy: 'Demo Administrator',
            purpose: 'Initial Booking Advance',
            status: 'Recorded',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          });
        }

        // Create deposit ledger entry (separate from revenue)
        if (depositPaise > 0) {
          const dRef = await nextRef('DEP');
          await db.securityDeposits.put({
            id: newId(),
            refNo: dRef,
            branchId: activeHall.branchId,
            bookingId: bId,
            customerId: finalCustomerId,
            customerName: finalCustomerName,
            requiredPaise: depositPaise,
            receivedPaise: 0,
            deductionsPaise: 0,
            refundedPaise: 0,
            balancePaise: 0,
            purpose: 'Refundable Hall & Equipment Security Deposit',
            status: 'Pending Collection',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          });
        }

        // Tentative Hold entry if requested
        if (targetStatus === 'Tentative Hold') {
          const hRef = await nextRef('HLD');
          await db.bookingHolds.put({
            id: newId(),
            refNo: hRef,
            branchId: activeHall.branchId,
            bookingId: bId,
            customerId: finalCustomerId,
            customerName: finalCustomerName,
            hallId: activeHall.id,
            functionType,
            functionDate,
            session,
            intervalStart: start,
            intervalEnd: end,
            createdAtISO: now,
            expiresAt: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
            quotationValuePaise: totals.totalPaise,
            advanceRequiredPaise: requiredAdvancePaise,
            assignedTo: 'Booking Executive',
            status: 'Active Hold',
            createdAt: now,
            updatedAt: now,
            createdBy: 'Demo User',
            updatedBy: 'Demo User',
          });
        }

        // Auto-generate readiness checklist & housekeeping task for confirmed booking
        if (targetStatus === 'Confirmed') {
          for (const [title, cat] of [
            ['Main Hall Deep Cleaning', 'Hall Cleaning'],
            ['Stage & Lighting Check', 'Stage Preparation'],
            ['Dining & Kitchen Inspection', 'Dining Hall Setup'],
          ]) {
            await db.functionChecklists.put({
              id: newId(),
              refNo: await nextRef('CHK', false),
              branchId: activeHall.branchId,
              bookingId: bId,
              hallId: activeHall.id,
              title,
              category: cat,
              assignedTo: 'Operations Coordinator',
              dueDate: functionDate,
              dueTime: '07:00',
              priority: 'High',
              mandatory: true,
              weight: 10,
              status: 'Pending',
              createdAt: now,
              updatedAt: now,
              createdBy: 'System',
              updatedBy: 'System',
            });
          }
          await db.housekeepingTasks.put({
            id: newId(),
            refNo: await nextRef('HSK'),
            branchId: activeHall.branchId,
            bookingId: bId,
            hallId: activeHall.id,
            targetName: `${activeHall.name} — Pre-Event Turnover`,
            category: 'Main Hall Cleaning',
            assignedStaff: 'Housekeeping Supervisor',
            scheduledDate: functionDate,
            dueTime: '06:30',
            durationMinutes: 120,
            status: 'Scheduled',
            createdAt: now,
            updatedAt: now,
            createdBy: 'System',
            updatedBy: 'System',
          });
        }
      });

      await logActivity({
        module: 'Bookings',
        action: `CREATE_${targetStatus.toUpperCase().replace(/\s+/g, '_')}`,
        recordRef: bRef,
        summary: `Created ${targetStatus} booking "${functionName}" for ${finalCustomerName} at ${activeHall.name}.`,
        branchId: activeHall.branchId,
      });

      toast.success(`Booking ${bRef} saved as ${targetStatus}!`);
      navigate(`/bookings/${bId}`);
    } catch (e) {
      toast.error((e as Error).message || 'Failed to save booking.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5 max-w-5xl mx-auto">
      <PageHeader
        title="New Marriage Hall Booking"
        description="Guided 7-step reservation wizard with real-time availability validation and transparent pricing."
      />

      {/* Stepper */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {STEPS.map((label, idx) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(idx)}
            className={`px-3 py-2 rounded-[7px] text-xs font-semibold whitespace-nowrap border transition-colors ${
              idx === step
                ? 'bg-primary text-primary-foreground border-primary'
                : idx < step
                  ? 'bg-gold-bg text-gold border-gold/40'
                  : 'bg-surface text-muted border-border hover:text-foreground'
            }`}
          >
            {idx + 1}. {label}
          </button>
        ))}
      </div>

      <Card className="p-6">
        {step === 0 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 1: Customer Information</h2>
            <div>
              <Label>Select Existing Customer</Label>
              <Select value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
                <option value="">-- Or create a new fictional customer below --</option>
                {data.customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.refNo} — {c.name} ({c.city})
                  </option>
                ))}
              </Select>
            </div>
            {!customerId && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-border">
                <div>
                  <Label>New Customer Name *</Label>
                  <Input value={newCustomerName} onChange={(e) => setNewCustomerName(e.target.value)} placeholder="e.g., Sundar Raj" />
                </div>
                <div>
                  <Label>Phone (Masked Demo)</Label>
                  <Input value={newCustomerPhone} onChange={(e) => setNewCustomerPhone(e.target.value)} placeholder="XXXXX-1234" />
                </div>
                <div>
                  <Label>City</Label>
                  <Input value={newCustomerCity} onChange={(e) => setNewCustomerCity(e.target.value)} />
                </div>
              </div>
            )}
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 2: Function Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Function Name *</Label>
                <Input value={functionName} onChange={(e) => setFunctionName(e.target.value)} placeholder="e.g., Aravind & Dharani Wedding" />
              </div>
              <div>
                <Label>Function Category</Label>
                <Select value={functionType} onChange={(e) => setFunctionType(e.target.value as FunctionCategory)}>
                  {FUNCTION_CATEGORIES.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Bride Name (Optional, Fictional)</Label>
                <Input value={brideName} onChange={(e) => setBrideName(e.target.value)} />
              </div>
              <div>
                <Label>Groom Name (Optional, Fictional)</Label>
                <Input value={groomName} onChange={(e) => setGroomName(e.target.value)} />
              </div>
              <div>
                <Label>Expected Guest Count</Label>
                <Input type="number" min={20} step={25} value={expectedGuests} onChange={(e) => setExpectedGuests(Number(e.target.value) || 0)} />
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 3: Hall Selection & Availability</h2>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <Label>Marriage Hall</Label>
                <Select value={effectiveHallId} onChange={(e) => setHallId(e.target.value)}>
                  {data.halls.map((h) => (
                    <option key={h.id} value={h.id}>
                      {h.name} ({h.seatingCapacity} seats)
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label>Function Date</Label>
                <Input type="date" value={functionDate} onChange={(e) => setFunctionDate(e.target.value)} />
              </div>
              <div>
                <Label>Session</Label>
                <Select value={session} onChange={(e) => setSession(e.target.value as BookingSession)}>
                  <option value="Full Day">Full Day</option>
                  <option value="Morning Session">Morning Session</option>
                  <option value="Evening Session">Evening Session</option>
                  <option value="Half Day">Half Day</option>
                  <option value="Multi-Day">Multi-Day</option>
                </Select>
              </div>
            </div>
            {availability && (
              <div className={`p-4 rounded-[8px] border flex items-center justify-between gap-3 ${availability.hasConflict ? 'bg-danger/10 border-danger/30' : 'bg-success/10 border-success/30'}`}>
                <div className="flex items-center gap-2.5">
                  {availability.hasConflict ? <ShieldAlert className="w-5 h-5 text-danger" /> : <CheckCircle2 className="w-5 h-5 text-success" />}
                  <div>
                    <div className="text-sm font-bold">{availability.status}</div>
                    <div className="text-xs text-foreground-secondary">
                      {availability.hasConflict
                        ? `Conflicts detected: ${[...availability.conflictingBookingRefs, ...availability.conflictingHoldRefs, ...availability.conflictingMaintenanceRefs].join(', ')}`
                        : `${activeHall?.name} is completely free on ${formatDate(functionDate)} (${session}).`}
                    </div>
                  </div>
                </div>
                <StatusBadge status={availability.status} />
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 4: Booking Package & Additional Services</h2>
            <div>
              <Label>Booking Package (Optional — replaces base rental to avoid double-billing)</Label>
              <Select value={packageId} onChange={(e) => setPackageId(e.target.value)}>
                <option value="">No Package (Use Applicable Hall Tariff)</option>
                {data.packages.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {formatINR(p.basePricePaise)} ({p.includedGuestRooms} rooms, {p.includedHours}h)
                  </option>
                ))}
              </Select>
            </div>
            {selectedPackage && (
              <div className="p-3 rounded-[8px] bg-gold-bg/60 border border-border text-xs">
                <strong>Included:</strong> {selectedPackage.includedServices.join(', ')} • {selectedPackage.includedGuestRooms} Guest Rooms
              </div>
            )}
            <div>
              <Label>Additional Services Estimate (₹)</Label>
              <Input type="number" min={0} value={additionalServicesRs} onChange={(e) => setAdditionalServicesRs(Number(e.target.value) || 0)} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 5: Transparent Pricing Breakdown</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Discount (₹)</Label>
                <Input type="number" min={0} value={discountRs} onChange={(e) => setDiscountRs(Number(e.target.value) || 0)} />
              </div>
              <div>
                <Label>Refundable Security Deposit (₹ — Held Separately)</Label>
                <Input type="number" min={0} value={depositRs} onChange={(e) => setDepositRs(Number(e.target.value) || 0)} />
              </div>
            </div>
            <div className="rounded-[8px] border border-border p-4 space-y-2 text-sm bg-surface-secondary/50">
              <div className="flex justify-between"><span className="text-foreground-secondary">{rateInfo?.source}</span><span className="font-semibold tabular-nums">{formatINR(rateInfo?.baseAmountPaise ?? 0)}</span></div>
              <div className="flex justify-between"><span className="text-foreground-secondary">Additional Services</span><span className="tabular-nums">{formatINR(toPaise(additionalServicesRs))}</span></div>
              <div className="flex justify-between"><span className="text-foreground-secondary">Discount</span><span className="text-danger tabular-nums">- {formatINR(toPaise(discountRs))}</span></div>
              <div className="flex justify-between"><span className="text-foreground-secondary">Illustrative Tax ({rateInfo?.taxPercent ?? 18}%)</span><span className="tabular-nums">{formatINR(totals.taxAmountPaise)}</span></div>
              <div className="flex justify-between pt-2 border-t border-border text-base font-bold text-primary">
                <span>Total Booking Value</span>
                <span className="tabular-nums">{formatINR(totals.totalPaise)}</span>
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 6: Payment Schedule & Initial Advance (Demo)</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label>Record Initial Advance Now (₹)</Label>
                <Input type="number" min={0} value={advanceRs} onChange={(e) => setAdvanceRs(Number(e.target.value) || 0)} />
              </div>
              <div>
                <Label>Recorded Payment Method</Label>
                <Select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}>
                  <option>UPI Recorded</option>
                  <option>Bank Transfer Recorded</option>
                  <option>Cash Recorded</option>
                  <option>Cheque Recorded</option>
                  <option>Card Payment Recorded</option>
                </Select>
              </div>
            </div>
            <div className="rounded-[8px] border border-border overflow-hidden">
              <table className="w-full text-xs">
                <thead className="bg-surface-secondary">
                  <tr>
                    <th className="px-4 py-2 text-left">Milestone</th>
                    <th className="px-4 py-2 text-right">Share</th>
                    <th className="px-4 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {milestones.map((m) => (
                    <tr key={m.name}>
                      <td className="px-4 py-2.5 font-medium">{m.name}</td>
                      <td className="px-4 py-2.5 text-right">{m.percent}%</td>
                      <td className="px-4 py-2.5 text-right font-semibold tabular-nums">{formatINR(m.amountPaise)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h2 className="text-base font-bold">Step 7: Review & Save Reservation</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm bg-surface-secondary/50 p-4 rounded-[8px] border border-border">
              <div><span className="text-muted text-xs block">Customer</span><strong>{selectedCustomer?.name ?? newCustomerName ?? '—'}</strong></div>
              <div><span className="text-muted text-xs block">Function</span><strong>{functionName || '—'} ({functionType})</strong></div>
              <div><span className="text-muted text-xs block">Hall & Date</span><strong>{activeHall?.name} • {formatDate(functionDate)}</strong></div>
              <div><span className="text-muted text-xs block">Availability</span>{availability && <StatusBadge status={availability.status} />}</div>
              <div><span className="text-muted text-xs block">Total Booking Value</span><strong className="text-primary tabular-nums">{formatINR(totals.totalPaise)}</strong></div>
              <div><span className="text-muted text-xs block">Initial Advance Recorded</span><strong className="text-success tabular-nums">{formatINR(toPaise(advanceRs))}</strong></div>
            </div>
            <div>
              <Label>Booking Notes</Label>
              <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special instructions, stage notes, dining requirements..." />
            </div>
            <div className="flex flex-wrap gap-2 pt-2">
              <Button variant="outline" disabled={submitting} onClick={() => handleSave('Draft')}>
                Save Draft
              </Button>
              <Button variant="secondary" disabled={submitting} onClick={() => handleSave('Tentative Hold')}>
                Create Tentative Hold (48h)
              </Button>
              <Button disabled={submitting || !!availability?.hasConflict} onClick={() => handleSave('Confirmed')}>
                Confirm Booking
              </Button>
            </div>
          </div>
        )}

        {/* Footer Nav */}
        <div className="flex items-center justify-between pt-5 mt-6 border-t border-border">
          <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => s - 1)}>
            <ChevronLeft className="w-4 h-4" /> Previous
          </Button>
          <span className="text-xs text-muted">Step {step + 1} of {STEPS.length}</span>
          {step < STEPS.length - 1 ? (
            <Button onClick={() => setStep((s) => s + 1)}>
              Next <ChevronRight className="w-4 h-4" />
            </Button>
          ) : (
            <span />
          )}
        </div>
      </Card>
    </div>
  );
};
