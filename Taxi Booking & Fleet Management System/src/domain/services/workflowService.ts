import { db, logActivity, nextReference } from '@/database/db';
import { validateAssignment } from '@/domain/validators/dispatchValidator';
import {
  calculateCashHandover,
  calculateDriverEarnings,
  calculateOdometerDistance,
  calculateTripDurationMinutes,
  computeInvoiceStatus,
  sumPaymentsForInvoice,
} from '@/domain/calculations/financials';
import type {
  Assignment,
  Booking,
  Driver,
  Invoice,
  PaymentMethod,
  Trip,
  TripProgressStatus,
  Vehicle,
  Vendor,
} from '@/types/models';
import { makeId } from '@/utils/format';

export async function assignResourcesToBooking(params: {
  bookingId: string;
  driverId?: string;
  vehicleId?: string;
  vendorId?: string;
  startDateTime: string;
  endDateTime: string;
  actor: string;
  notes?: string;
  overrideWarnings?: boolean;
}): Promise<{ assignment: Assignment; warnings: string[] }> {
  const booking = await db.bookings.get(params.bookingId);
  if (!booking) throw new Error('Booking not found.');

  const driver: Driver | undefined = params.driverId ? await db.drivers.get(params.driverId) : undefined;
  const vehicle: Vehicle | undefined = params.vehicleId ? await db.vehicles.get(params.vehicleId) : undefined;
  const vendor: Vendor | undefined = params.vendorId ? await db.vendors.get(params.vendorId) : undefined;

  const [existingAssignments, maintenanceRecords, leaveRequests, settings] = await Promise.all([
    db.assignments.toArray(),
    db.maintenanceRecords.toArray(),
    db.leaveRequests.toArray(),
    db.settings.get('default'),
  ]);

  const conflicts = validateAssignment({
    booking,
    driver,
    vehicle,
    vendor,
    startDateTime: params.startDateTime,
    endDateTime: params.endDateTime,
    existingAssignments,
    maintenanceRecords,
    leaveRequests,
    bufferMinutes: settings?.turnaroundBufferMinutes ?? 30,
  });

  const errors = conflicts.filter((c) => c.type === 'error');
  if (errors.length > 0) {
    throw new Error(errors.map((e) => e.message).join(' '));
  }

  const warnings = conflicts.filter((c) => c.type === 'warning').map((w) => w.message);
  const asnRef = await nextReference('assignment', 'ASN', true, 5);
  const ts = new Date().toISOString();
  const assignment: Assignment = {
    id: makeId('asn'),
    referenceNumber: asnRef,
    branchId: booking.branchId,
    bookingId: booking.id,
    bookingRef: booking.referenceNumber,
    driverId: driver?.id,
    driverName: driver?.name,
    vehicleId: vehicle?.id,
    vehicleIdentifier: vehicle?.vehicleIdentifier,
    vendorId: vendor?.id,
    vendorName: vendor?.companyName,
    startDateTime: params.startDateTime,
    endDateTime: params.endDateTime,
    pickupCity: booking.pickupCity,
    dropCity: booking.dropCity,
    status: 'Assigned',
    notes: params.notes,
    createdAt: ts,
    updatedAt: ts,
    createdBy: params.actor,
    updatedBy: params.actor,
    revision: 1,
  };

  await db.transaction('rw', [db.bookings, db.assignments, db.trips, db.drivers, db.vehicles], async () => {
    // Cancel any previous active assignments for this booking
    const prev = await db.assignments.where('bookingId').equals(booking.id).toArray();
    for (const p of prev) {
      if (p.status !== 'Cancelled' && p.status !== 'Completed') {
        await db.assignments.update(p.id, { status: 'Cancelled', updatedAt: ts, updatedBy: params.actor });
      }
    }

    await db.assignments.add(assignment);

    let tripId = booking.tripId;
    if (!tripId) {
      tripId = makeId('trip');
      const tripRef = await nextReference('trip', 'TRIP', true, 5);
      const newTrip: Trip = {
        id: tripId,
        referenceNumber: tripRef,
        branchId: booking.branchId,
        bookingId: booking.id,
        bookingRef: booking.referenceNumber,
        customerId: booking.customerId,
        customerName: booking.customerName,
        serviceTypeId: booking.serviceTypeId,
        serviceTypeName: booking.serviceTypeName,
        pickupCity: booking.pickupCity,
        dropCity: booking.dropCity,
        scheduledStart: params.startDateTime,
        scheduledEnd: params.endDateTime,
        driverId: driver?.id,
        driverName: driver?.name,
        vehicleId: vehicle?.id,
        vehicleIdentifier: vehicle?.vehicleIdentifier,
        vendorId: vendor?.id,
        vendorName: vendor?.companyName,
        startOdometerKm: vehicle?.currentOdometerKm,
        recordedDistanceKm: 0,
        recordedDurationMinutes: 0,
        waitingMinutes: 0,
        tollPaise: booking.tariffSnapshot.tollEstimatePaise,
        parkingPaise: booking.tariffSnapshot.parkingEstimatePaise,
        permitPaise: booking.tariffSnapshot.permitEstimatePaise,
        otherExtraPaise: 0,
        driverAllowancePaise: booking.tariffSnapshot.driverAllowancePaise,
        estimatedFarePaise: booking.estimatedFarePaise,
        finalFarePaise: 0,
        finalNetFarePaise: 0,
        finalTaxPaise: 0,
        progressStatus: 'Driver Assigned',
        statusHistory: [{ status: 'Driver Assigned', timestamp: ts, actor: params.actor, note: `Assigned ${driver?.name ?? ''} ${vehicle?.vehicleIdentifier ?? ''}`.trim() }],
        createdAt: ts,
        updatedAt: ts,
        createdBy: params.actor,
        updatedBy: params.actor,
        revision: 1,
      };
      await db.trips.add(newTrip);
    } else {
      await db.trips.update(tripId, {
        driverId: driver?.id,
        driverName: driver?.name,
        vehicleId: vehicle?.id,
        vehicleIdentifier: vehicle?.vehicleIdentifier,
        vendorId: vendor?.id,
        vendorName: vendor?.companyName,
        scheduledStart: params.startDateTime,
        scheduledEnd: params.endDateTime,
        updatedAt: ts,
        updatedBy: params.actor,
      });
    }

    await db.bookings.update(booking.id, {
      assignedDriverId: driver?.id,
      assignedDriverName: driver?.name,
      assignedVehicleId: vehicle?.id,
      assignedVehicleIdentifier: vehicle?.vehicleIdentifier,
      assignedVendorId: vendor?.id,
      assignedVendorName: vendor?.companyName,
      tripId,
      status: 'Assigned',
      isException: false,
      exceptionReason: undefined,
      history: [
        ...booking.history,
        {
          id: makeId('bh'),
          timestamp: ts,
          actor: params.actor,
          action: 'Assigned',
          note: `Assigned ${driver?.name ?? 'TBD'} / ${vehicle?.vehicleIdentifier ?? 'TBD'}${vendor ? ` (Vendor: ${vendor.companyName})` : ''}`,
        },
      ],
      updatedAt: ts,
      updatedBy: params.actor,
      revision: booking.revision + 1,
    });

    if (driver) await db.drivers.update(driver.id, { status: 'Assigned', updatedAt: ts });
    if (vehicle) await db.vehicles.update(vehicle.id, { status: 'Assigned', currentDriverId: driver?.id, updatedAt: ts });
  });

  await logActivity({
    branchId: booking.branchId,
    module: 'Dispatch',
    action: 'Assign Resources',
    recordRef: booking.referenceNumber,
    actor: params.actor,
    description: `Assigned ${driver?.name ?? 'N/A'} and ${vehicle?.vehicleIdentifier ?? 'N/A'} to ${booking.referenceNumber}.`,
  });

  return { assignment, warnings };
}

export async function advanceTripProgress(params: {
  tripId: string;
  nextStatus: TripProgressStatus;
  actor: string;
  startOdometerKm?: number;
  endOdometerKm?: number;
  note?: string;
}): Promise<void> {
  const trip = await db.trips.get(params.tripId);
  if (!trip) throw new Error('Trip not found.');
  const ts = new Date().toISOString();

  const patch: Partial<Trip> = {
    progressStatus: params.nextStatus,
    statusHistory: [
      ...trip.statusHistory,
      { status: params.nextStatus, timestamp: ts, actor: params.actor, note: params.note },
    ],
    updatedAt: ts,
    updatedBy: params.actor,
  };

  if (params.nextStatus === 'Trip Started') {
    patch.actualStart = trip.actualStart ?? ts;
    if (typeof params.startOdometerKm === 'number') {
      patch.startOdometerKm = params.startOdometerKm;
    }
  }

  if (params.nextStatus === 'Trip Completed') {
    if (!trip.actualStart) {
      throw new Error('Cannot complete trip before it has started.');
    }
    const startOdo = params.startOdometerKm ?? trip.startOdometerKm ?? 0;
    const endOdo = params.endOdometerKm ?? trip.endOdometerKm ?? startOdo + 10;
    const dist = calculateOdometerDistance(startOdo, endOdo);
    const dur = calculateTripDurationMinutes(trip.actualStart, ts);
    patch.actualEnd = ts;
    patch.startOdometerKm = startOdo;
    patch.endOdometerKm = endOdo;
    patch.recordedDistanceKm = dist;
    patch.recordedDurationMinutes = dur;
    patch.finalNetFarePaise = trip.finalNetFarePaise || Math.round(trip.estimatedFarePaise / 1.05);
    patch.finalTaxPaise = trip.finalTaxPaise || Math.round(patch.finalNetFarePaise * 0.05);
    patch.finalFarePaise = patch.finalNetFarePaise + patch.finalTaxPaise;
    patch.finalizedAt = ts;
  }

  await db.transaction('rw', [db.trips, db.bookings, db.drivers, db.vehicles, db.assignments], async () => {
    await db.trips.update(trip.id, patch);

    if (params.nextStatus === 'Trip Started') {
      await db.bookings.update(trip.bookingId, { status: 'Trip Started', updatedAt: ts });
      if (trip.driverId) await db.drivers.update(trip.driverId, { status: 'On Trip', updatedAt: ts });
      if (trip.vehicleId) await db.vehicles.update(trip.vehicleId, { status: 'On Trip', updatedAt: ts });
    } else if (params.nextStatus === 'Trip Completed') {
      await db.bookings.update(trip.bookingId, { status: 'Trip Completed', updatedAt: ts });
      if (trip.driverId) await db.drivers.update(trip.driverId, { status: 'Available', updatedAt: ts });
      if (trip.vehicleId) {
        await db.vehicles.update(trip.vehicleId, {
          status: 'Available',
          currentOdometerKm: patch.endOdometerKm ?? undefined,
          updatedAt: ts,
        });
      }
      const asns = await db.assignments.where('bookingId').equals(trip.bookingId).toArray();
      for (const a of asns) {
        if (a.status !== 'Cancelled') {
          await db.assignments.update(a.id, { status: 'Completed', updatedAt: ts });
        }
      }
    }
  });

  await logActivity({
    branchId: trip.branchId,
    module: 'Trips',
    action: params.nextStatus,
    recordRef: trip.referenceNumber,
    actor: params.actor,
    description: `Trip ${trip.referenceNumber} updated to "${params.nextStatus}".`,
  });
}

export async function generateInvoiceForTrip(tripId: string, actor: string): Promise<Invoice> {
  const trip = await db.trips.get(tripId);
  if (!trip) throw new Error('Trip not found.');

  // Prevent duplicate invoices for the same trip
  const existing = await db.invoices.where('tripId').equals(tripId).first();
  if (existing && existing.status !== 'Cancelled') {
    throw new Error(`An active invoice (${existing.referenceNumber}) already exists for this trip.`);
  }

  const booking = await db.bookings.get(trip.bookingId);
  const invRef = await nextReference('invoice', 'INV', true, 5);
  const ts = new Date().toISOString();
  const net = trip.finalNetFarePaise || Math.round(trip.estimatedFarePaise / 1.05);
  const tax = trip.finalTaxPaise || Math.round(net * 0.05);
  const total = net + tax;
  const due = new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10);

  const invoice: Invoice = {
    id: makeId('inv'),
    referenceNumber: invRef,
    branchId: trip.branchId,
    customerId: trip.customerId,
    customerName: trip.customerName,
    bookingId: trip.bookingId,
    bookingRef: trip.bookingRef,
    tripId: trip.id,
    tripRef: trip.referenceNumber,
    serviceTypeName: trip.serviceTypeName,
    invoiceDate: ts.slice(0, 10),
    dueDate: due,
    lines: [
      {
        id: makeId('il'),
        description: `${trip.serviceTypeName}: ${trip.pickupCity} → ${trip.dropCity} (${trip.recordedDistanceKm || booking?.estimatedKm || 0} km)`,
        quantity: 1,
        unitPricePaise: net,
        discountPaise: 0,
        amountPaise: net,
      },
    ],
    subtotalPaise: net,
    discountPaise: 0,
    taxRatePercent: 5,
    taxPaise: tax,
    totalPaise: total,
    paidPaise: 0,
    creditPaise: 0,
    outstandingPaise: total,
    status: 'Issued',
    createdAt: ts,
    updatedAt: ts,
    createdBy: actor,
    updatedBy: actor,
    revision: 1,
  };

  await db.transaction('rw', [db.invoices, db.trips, db.bookings], async () => {
    await db.invoices.add(invoice);
    await db.trips.update(trip.id, { invoiceId: invoice.id, progressStatus: 'Billing Completed', updatedAt: ts });
    if (booking) {
      await db.bookings.update(booking.id, { status: 'Closed', updatedAt: ts });
    }
  });

  await logActivity({
    branchId: trip.branchId,
    module: 'Billing',
    action: 'Invoice Generated',
    recordRef: invRef,
    actor,
    description: `Generated invoice ${invRef} for trip ${trip.referenceNumber}.`,
  });

  return invoice;
}

export async function recordCustomerPayment(params: {
  invoiceId: string;
  amountPaise: number;
  method: PaymentMethod;
  paymentDate: string;
  collectedBy: string;
  collectedByDriverId?: string;
  notes?: string;
  actor: string;
}): Promise<void> {
  const invoice = await db.invoices.get(params.invoiceId);
  if (!invoice) throw new Error('Invoice not found.');
  if (params.amountPaise <= 0) throw new Error('Payment amount must be greater than zero.');
  if (params.amountPaise > invoice.outstandingPaise) {
    throw new Error('Payment amount exceeds the outstanding invoice balance.');
  }

  const pRef = await nextReference('payment', 'RCT', true, 5);
  const ts = new Date().toISOString();
  const paymentId = makeId('pay');

  await db.transaction('rw', [db.payments, db.invoices, db.cashHandovers, db.drivers], async () => {
    await db.payments.add({
      id: paymentId,
      referenceNumber: pRef,
      branchId: invoice.branchId,
      customerId: invoice.customerId,
      customerName: invoice.customerName,
      bookingId: invoice.bookingId,
      bookingRef: invoice.bookingRef,
      invoiceId: invoice.id,
      invoiceRef: invoice.referenceNumber,
      amountPaise: params.amountPaise,
      paymentDate: params.paymentDate,
      method: params.method,
      collectedBy: params.collectedBy,
      collectedByDriverId: params.collectedByDriverId,
      transactionRef: `DEMO-TXN-${Date.now().toString().slice(-6)}`,
      notes: params.notes,
      status: 'Allocated',
      createdAt: ts,
      updatedAt: ts,
      createdBy: params.actor,
      updatedBy: params.actor,
      revision: 1,
    });

    const allInvPayments = await db.payments.where('invoiceId').equals(invoice.id).toArray();
    const totalPaid = sumPaymentsForInvoice(allInvPayments, invoice.id);
    const outstanding = Math.max(0, invoice.totalPaise - totalPaid - invoice.creditPaise);
    const newStatus = computeInvoiceStatus(invoice, totalPaid);

    await db.invoices.update(invoice.id, {
      paidPaise: totalPaid,
      outstandingPaise: outstanding,
      status: newStatus,
      updatedAt: ts,
      updatedBy: params.actor,
    });

    // If cash was collected by a driver, create a linked CashHandover entry (not a second payment)
    if (params.method === 'Cash — Demo' && params.collectedByDriverId) {
      const drv = await db.drivers.get(params.collectedByDriverId);
      const chRef = await nextReference('cashHandover', 'CH', true, 5);
      const { expectedHandoverPaise, variancePaise } = calculateCashHandover({
        collectedAmountPaise: params.amountPaise,
        approvedExpenseAdjPaise: 0,
        handedOverPaise: 0,
      });
      await db.cashHandovers.add({
        id: makeId('ch'),
        referenceNumber: chRef,
        branchId: invoice.branchId,
        driverId: params.collectedByDriverId,
        driverName: drv?.name ?? params.collectedBy,
        tripId: invoice.tripId,
        tripRef: invoice.tripRef,
        paymentId,
        paymentRef: pRef,
        collectedAmountPaise: params.amountPaise,
        approvedExpenseAdjPaise: 0,
        expectedHandoverPaise,
        handedOverPaise: 0,
        variancePaise,
        handoverDate: params.paymentDate,
        receivedBy: params.actor,
        status: 'Pending',
        createdAt: ts,
        updatedAt: ts,
        createdBy: params.actor,
        updatedBy: params.actor,
        revision: 1,
      });
    }
  });

  await logActivity({
    branchId: invoice.branchId,
    module: 'Payments',
    action: 'Payment Recorded',
    recordRef: pRef,
    actor: params.actor,
    description: `Recorded ${params.method} payment for invoice ${invoice.referenceNumber}.`,
  });
}

export async function generateDriverSettlementForTrip(tripId: string, actor: string): Promise<void> {
  const trip = await db.trips.get(tripId);
  if (!trip) throw new Error('Trip not found.');
  if (!trip.driverId) throw new Error('No driver assigned to this trip.');
  if (trip.vendorId) throw new Error('Vendor trips are settled under Vendor Settlements.');

  const existing = await db.driverSettlements.where('tripId').equals(tripId).first();
  if (existing && existing.status !== 'Cancelled') {
    throw new Error(`Driver settlement (${existing.referenceNumber}) already exists for this trip.`);
  }

  const driver = await db.drivers.get(trip.driverId);
  if (!driver) throw new Error('Driver record not found.');

  const earnings = calculateDriverEarnings(trip, driver);
  const dsRef = await nextReference('driverSettlement', 'DS', true, 5);
  const ts = new Date().toISOString();

  await db.driverSettlements.add({
    id: makeId('ds'),
    referenceNumber: dsRef,
    branchId: trip.branchId,
    driverId: driver.id,
    driverName: driver.name,
    tripId: trip.id,
    tripRef: trip.referenceNumber,
    periodStart: trip.scheduledStart.slice(0, 10),
    periodEnd: (trip.actualEnd ?? trip.scheduledEnd).slice(0, 10),
    paymentModel: driver.paymentModel,
    eligibleBasePaise: trip.finalNetFarePaise || trip.estimatedFarePaise,
    earningsPaise: earnings,
    reimbursementsPaise: trip.parkingPaise,
    advancesAllocatedPaise: 0,
    deductionsPaise: 0,
    netPayablePaise: earnings + trip.parkingPaise,
    paidPaise: 0,
    status: 'Pending Review',
    createdAt: ts,
    updatedAt: ts,
    createdBy: actor,
    updatedBy: actor,
    revision: 1,
  });

  await logActivity({
    branchId: trip.branchId,
    module: 'Driver Settlements',
    action: 'Settlement Created',
    recordRef: dsRef,
    actor,
    description: `Generated driver settlement ${dsRef} for ${driver.name} (${trip.referenceNumber}).`,
  });
}

export async function cancelBookingAndRelease(bookingId: string, reason: string, actor: string): Promise<void> {
  const booking = await db.bookings.get(bookingId);
  if (!booking) throw new Error('Booking not found.');
  if (booking.status === 'Cancelled') return;
  const ts = new Date().toISOString();

  await db.transaction('rw', [db.bookings, db.assignments, db.drivers, db.vehicles], async () => {
    await db.bookings.update(booking.id, {
      status: 'Cancelled',
      history: [
        ...booking.history,
        { id: makeId('bh'), timestamp: ts, actor, action: 'Cancelled', note: reason },
      ],
      updatedAt: ts,
      updatedBy: actor,
    });

    const asns = await db.assignments.where('bookingId').equals(booking.id).toArray();
    for (const a of asns) {
      if (a.status !== 'Completed' && a.status !== 'Cancelled') {
        await db.assignments.update(a.id, { status: 'Cancelled', updatedAt: ts });
      }
    }

    if (booking.assignedDriverId) {
      await db.drivers.update(booking.assignedDriverId, { status: 'Available', updatedAt: ts });
    }
    if (booking.assignedVehicleId) {
      await db.vehicles.update(booking.assignedVehicleId, { status: 'Available', updatedAt: ts });
    }
  });

  await logActivity({
    branchId: booking.branchId,
    module: 'Bookings',
    action: 'Booking Cancelled',
    recordRef: booking.referenceNumber,
    actor,
    description: `Cancelled ${booking.referenceNumber}: ${reason}`,
  });
}
