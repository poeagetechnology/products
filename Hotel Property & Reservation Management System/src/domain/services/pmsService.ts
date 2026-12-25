import { db, type PoeageHotelDatabase } from '@/database/db';
import { nextReference } from '@/database/referenceCounter';
import {
  hasRoomConflict,
  computeFolioTotals,
  getAvailableRoomCount,
  calculateNightlyRates,
  calculateCashierReconciliation,
} from '@/domain/calculations/hospitality';
import { generateId } from '@/utils/id';
import { addISODays, calcNights, roundCurrency, todayISODate, toPaise, fromPaise } from '@/utils/format';
import type {
  Reservation,
  FolioChargeCategory,
  PaymentMethod,
  RoomTransfer,
  PurchaseOrder,
} from '@/types/models';

export async function logActivity(
  params: {
    propertyId: string;
    businessDate?: string;
    module: string;
    action: string;
    reference: string;
    demoUser?: string;
    description: string;
    linkPath?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<void> {
  const now = new Date().toISOString();
  await database.activityLogs.add({
    id: generateId(),
    propertyId: params.propertyId,
    businessDate: params.businessDate ?? todayISODate(),
    module: params.module,
    action: params.action,
    reference: params.reference,
    demoUser: params.demoUser ?? 'Super Administrator (Demo)',
    description: params.description,
    linkPath: params.linkPath,
    createdAt: now,
    updatedAt: now,
  });
}

export async function recalculateFolio(
  folioId: string,
  database: PoeageHotelDatabase = db
): Promise<void> {
  const folio = await database.folios.get(folioId);
  if (!folio) return;
  const charges = await database.folioCharges.where('folioId').equals(folioId).toArray();
  const payments = await database.payments.where('folioId').equals(folioId).toArray();
  const depAllocs = await database.depositAllocations.where('folioId').equals(folioId).toArray();
  const depSum = fromPaise(depAllocs.reduce((acc, d) => acc + toPaise(d.amount), 0));

  const totals = computeFolioTotals(charges, payments, depSum);
  await database.folios.update(folioId, {
    ...totals,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Idempotent folio charge posting: prevents duplicate charges for the same (folioId, sourceType, sourceId).
 */
export async function postFolioCharge(
  params: {
    folioId: string;
    propertyId: string;
    businessDate: string;
    category: FolioChargeCategory;
    sourceType: string;
    sourceId: string;
    description: string;
    quantity: number;
    unitAmount: number;
    taxRate: number;
    isCredit?: boolean;
    recordedBy?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<{ posted: boolean; duplicate?: boolean; chargeId?: string }> {
  const existing = await database.folioCharges
    .where('[folioId+sourceType+sourceId]')
    .equals([params.folioId, params.sourceType, params.sourceId])
    .first();

  if (existing) {
    return { posted: false, duplicate: true, chargeId: existing.id };
  }

  const now = new Date().toISOString();
  const linePaise = Math.round(toPaise(params.unitAmount) * params.quantity);
  const taxPaise = Math.round(linePaise * (params.taxRate / 100));
  const totalAmount = fromPaise(linePaise + taxPaise);
  const chargeId = generateId();

  await database.transaction('rw', [database.folioCharges, database.folios, database.payments, database.depositAllocations], async () => {
    await database.folioCharges.add({
      id: chargeId,
      folioId: params.folioId,
      propertyId: params.propertyId,
      chargeDate: now.slice(0, 10),
      businessDate: params.businessDate,
      category: params.category,
      sourceType: params.sourceType,
      sourceId: params.sourceId,
      description: params.description,
      quantity: params.quantity,
      unitAmount: roundCurrency(params.unitAmount),
      taxRate: params.taxRate,
      taxAmount: fromPaise(taxPaise),
      totalAmount,
      isCredit: Boolean(params.isCredit),
      recordedBy: params.recordedBy ?? 'Demo Staff',
      createdAt: now,
      updatedAt: now,
    });
    await recalculateFolio(params.folioId, database);
  });

  return { posted: true, chargeId };
}

export async function createReservationWorkflow(
  params: {
    propertyId: string;
    guestId: string;
    roomTypeId: string;
    assignedRoomId?: string;
    ratePlanId: string;
    checkInDate: string;
    checkOutDate: string;
    expectedArrivalTime?: string;
    adults: number;
    children: number;
    roomsCount?: number;
    bookingSource: Reservation['bookingSource'];
    status?: Reservation['status'];
    depositAmount?: number;
    specialRequests?: string;
    corporateAccountId?: string;
    travelAgentId?: string;
    groupBookingId?: string;
    notes?: string;
    actor?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<Reservation> {
  const nights = calcNights(params.checkInDate, params.checkOutDate);
  if (nights <= 0) {
    throw new Error('Check-out date must be later than check-in date.');
  }

  const [guest, roomType, ratePlan, seasonalRates, rooms, allRes, blocks, settings] =
    await Promise.all([
      database.guests.get(params.guestId),
      database.roomTypes.get(params.roomTypeId),
      database.ratePlans.get(params.ratePlanId),
      database.seasonalRates.where('propertyId').equals(params.propertyId).toArray(),
      database.rooms.where('propertyId').equals(params.propertyId).toArray(),
      database.reservations.where('propertyId').equals(params.propertyId).toArray(),
      database.roomBlocks.where('propertyId').equals(params.propertyId).toArray(),
      database.settings.get('default'),
    ]);

  if (!guest) throw new Error('Selected guest record was not found.');
  if (!roomType) throw new Error('Selected room type was not found.');
  if (params.adults + params.children > roomType.maxOccupancy * (params.roomsCount ?? 1)) {
    throw new Error(`Guest count exceeds maximum capacity (${roomType.maxOccupancy}) for ${roomType.name}.`);
  }

  // Revalidate room-type availability
  const avail = getAvailableRoomCount(
    params.roomTypeId,
    params.checkInDate,
    params.checkOutDate,
    rooms,
    allRes,
    blocks
  );
  if (avail.availableCount < (params.roomsCount ?? 1)) {
    throw new Error(`Insufficient availability for ${roomType.name}. Only ${avail.availableCount} room(s) available.`);
  }

  // Validate assigned room conflict
  if (params.assignedRoomId) {
    const targetRoom = rooms.find((r) => r.id === params.assignedRoomId);
    if (!targetRoom) throw new Error('Selected room does not belong to this property.');
    const conflict = hasRoomConflict(
      params.assignedRoomId,
      params.checkInDate,
      params.checkOutDate,
      allRes,
      blocks
    );
    if (conflict.conflict) {
      throw new Error(conflict.reason ?? 'Selected room has an overlapping reservation or block.');
    }
  }

  const taxRate = settings?.defaultTaxRate ?? 12;
  const pricing = calculateNightlyRates(
    roomType,
    ratePlan,
    seasonalRates,
    params.checkInDate,
    params.checkOutDate,
    params.adults,
    taxRate
  );
  const roomsCount = Math.max(1, params.roomsCount ?? 1);
  const now = new Date().toISOString();
  const ref = await nextReference('RES', Number(params.checkInDate.slice(0, 4)), database);
  const status: Reservation['status'] =
    params.status ?? (params.assignedRoomId ? 'room_assigned' : 'confirmed');

  const reservation: Reservation = {
    id: generateId(),
    referenceNumber: ref,
    propertyId: params.propertyId,
    guestId: guest.id,
    guestName: guest.fullName,
    groupBookingId: params.groupBookingId,
    corporateAccountId: params.corporateAccountId,
    travelAgentId: params.travelAgentId,
    roomTypeId: roomType.id,
    assignedRoomId: params.assignedRoomId,
    ratePlanId: params.ratePlanId,
    checkInDate: params.checkInDate,
    checkOutDate: params.checkOutDate,
    nights,
    expectedArrivalTime: params.expectedArrivalTime ?? '14:00',
    adults: params.adults,
    children: params.children,
    roomsCount,
    bookingSource: params.bookingSource,
    status,
    paymentGuaranteeStatus:
      (params.depositAmount ?? 0) > 0 ? 'guaranteed_demo' : 'deposit_pending',
    depositAmount: roundCurrency(params.depositAmount ?? 0),
    taxRate,
    subtotalAmount: roundCurrency(pricing.subtotal * roomsCount),
    taxAmount: roundCurrency(pricing.taxAmount * roomsCount),
    totalAmount: roundCurrency(pricing.totalAmount * roomsCount),
    nightlyRates: pricing.nightlyRates,
    specialRequests: params.specialRequests,
    notes: params.notes,
    createdAt: now,
    updatedAt: now,
  };

  await database.transaction(
    'rw',
    [database.reservations, database.reservationHistory, database.activityLogs],
    async () => {
      await database.reservations.add(reservation);
      await database.reservationHistory.add({
        id: generateId(),
        reservationId: reservation.id,
        propertyId: reservation.propertyId,
        action: 'created',
        newStatus: reservation.status,
        description: `Reservation ${ref} created for ${guest.fullName} (${nights} nights, ${roomType.name}).`,
        actor: params.actor ?? 'Super Administrator (Demo)',
        createdAt: now,
        updatedAt: now,
      });
      await logActivity(
        {
          propertyId: reservation.propertyId,
          businessDate: params.checkInDate,
          module: 'Reservations',
          action: 'Create Reservation',
          reference: ref,
          demoUser: params.actor,
          description: `Created ${status} reservation for ${guest.fullName} (${params.checkInDate} → ${params.checkOutDate}).`,
          linkPath: `/reservations`,
        },
        database
      );
    }
  );

  return reservation;
}

export async function checkInWorkflow(
  params: {
    reservationId: string;
    roomId: string;
    adults?: number;
    children?: number;
    identityVerificationDemo?: 'recorded_demo' | 'pending_demo';
    additionalGuests?: string;
    notes?: string;
    actor?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<{ stayId: string; folioId: string; stayRef: string }> {
  const reservation = await database.reservations.get(params.reservationId);
  if (!reservation) throw new Error('Reservation not found.');
  if (reservation.status === 'checked_in') {
    throw new Error('This reservation is already checked in.');
  }
  if (['cancelled', 'no_show', 'checked_out'].includes(reservation.status)) {
    throw new Error(`Reservation in status "${reservation.status}" cannot be checked in.`);
  }

  const existingStay = await database.stays
    .where('reservationId')
    .equals(reservation.id)
    .filter((s) => s.status === 'active')
    .first();
  if (existingStay) {
    throw new Error(`An active stay (${existingStay.referenceNumber}) already exists for this reservation.`);
  }

  const [room, property, allStays, allRes, blocks] = await Promise.all([
    database.rooms.get(params.roomId),
    database.properties.get(reservation.propertyId),
    database.stays.where('propertyId').equals(reservation.propertyId).toArray(),
    database.reservations.where('propertyId').equals(reservation.propertyId).toArray(),
    database.roomBlocks.where('propertyId').equals(reservation.propertyId).toArray(),
  ]);

  if (!room || room.propertyId !== reservation.propertyId) {
    throw new Error('Selected room is invalid for this property.');
  }
  if (room.maintenanceStatus !== 'operational') {
    throw new Error(`Room ${room.roomNumber} is currently ${room.maintenanceStatus.replace(/_/g, ' ')}.`);
  }
  if (allStays.some((s) => s.roomId === room.id && s.status === 'active')) {
    throw new Error(`Room ${room.roomNumber} is already occupied.`);
  }

  const conflict = hasRoomConflict(
    room.id,
    reservation.checkInDate,
    reservation.checkOutDate,
    allRes,
    blocks,
    reservation.id
  );
  if (conflict.conflict) {
    throw new Error(conflict.reason ?? `Room ${room.roomNumber} has a conflicting booking.`);
  }

  const now = new Date().toISOString();
  const businessDate = property?.businessDate ?? todayISODate();
  const year = Number(businessDate.slice(0, 4));
  const [stayRef, folioRef] = await Promise.all([
    nextReference('STY', year, database),
    nextReference('FOL', year, database),
  ]);

  const stayId = generateId();
  const folioId = generateId();
  const nightlyRate =
    reservation.nightlyRates[0]?.effectiveRate ??
    roundCurrency(reservation.subtotalAmount / Math.max(1, reservation.nights));

  await database.transaction(
    'rw',
    [database.stays, database.folios, database.folioCharges, database.reservations, database.reservationHistory, database.activityLogs],
    async () => {
      await database.folios.add({
        id: folioId,
        referenceNumber: folioRef,
        propertyId: reservation.propertyId,
        folioType: 'guest',
        stayId,
        reservationId: reservation.id,
        groupBookingId: reservation.groupBookingId,
        corporateAccountId: reservation.corporateAccountId,
        guestId: reservation.guestId,
        guestName: reservation.guestName,
        roomNumber: room.roomNumber,
        totalCharges: 0,
        totalCredits: 0,
        totalPayments: 0,
        appliedDeposits: 0,
        balance: 0,
        status: 'open',
        createdAt: now,
        updatedAt: now,
      });

      await database.stays.add({
        id: stayId,
        referenceNumber: stayRef,
        propertyId: reservation.propertyId,
        reservationId: reservation.id,
        guestId: reservation.guestId,
        guestName: reservation.guestName,
        roomId: room.id,
        roomNumber: room.roomNumber,
        roomTypeId: room.roomTypeId,
        folioId,
        checkInAt: now,
        checkInDate: reservation.checkInDate,
        expectedCheckOutDate: reservation.checkOutDate,
        nights: reservation.nights,
        adults: params.adults ?? reservation.adults,
        children: params.children ?? reservation.children,
        nightlyRate,
        identityVerificationDemo: params.identityVerificationDemo ?? 'recorded_demo',
        additionalGuests: params.additionalGuests,
        specialRequests: reservation.specialRequests,
        notes: params.notes,
        status: 'active',
        createdAt: now,
        updatedAt: now,
      });

      await database.reservations.update(reservation.id, {
        status: 'checked_in',
        assignedRoomId: room.id,
        updatedAt: now,
      });

      await database.reservationHistory.add({
        id: generateId(),
        reservationId: reservation.id,
        propertyId: reservation.propertyId,
        action: 'check_in',
        previousStatus: reservation.status,
        newStatus: 'checked_in',
        description: `Checked in to Room ${room.roomNumber}. Stay ${stayRef}, Folio ${folioRef}.`,
        actor: params.actor ?? 'Front Office (Demo)',
        createdAt: now,
        updatedAt: now,
      });

      await logActivity(
        {
          propertyId: reservation.propertyId,
          businessDate,
          module: 'Front Office',
          action: 'Guest Check-in',
          reference: stayRef,
          demoUser: params.actor,
          description: `${reservation.guestName} checked into Room ${room.roomNumber} (${reservation.referenceNumber}).`,
          linkPath: `/in-house`,
        },
        database
      );
    }
  );

  // Post first night accommodation charge safely (idempotent)
  await postFolioCharge(
    {
      folioId,
      propertyId: reservation.propertyId,
      businessDate,
      category: 'accommodation',
      sourceType: 'room_night',
      sourceId: `${stayId}_${businessDate}`,
      description: `Room Night Charge — Room ${room.roomNumber} (${businessDate})`,
      quantity: 1,
      unitAmount: nightlyRate,
      taxRate: reservation.taxRate,
      recordedBy: params.actor ?? 'Front Office (Demo)',
    },
    database
  );

  return { stayId, folioId, stayRef };
}

export async function roomTransferWorkflow(
  params: {
    stayId: string;
    toRoomId: string;
    reason: RoomTransfer['reason'];
    newRate?: number;
    notes?: string;
    actor?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<RoomTransfer> {
  const stay = await database.stays.get(params.stayId);
  if (!stay || stay.status !== 'active') throw new Error('Active stay not found.');
  if (stay.roomId === params.toRoomId) throw new Error('Destination room must differ from current room.');

  const [fromRoom, toRoom, property, activeStays, reservations, blocks] = await Promise.all([
    database.rooms.get(stay.roomId),
    database.rooms.get(params.toRoomId),
    database.properties.get(stay.propertyId),
    database.stays.where('propertyId').equals(stay.propertyId).toArray(),
    database.reservations.where('propertyId').equals(stay.propertyId).toArray(),
    database.roomBlocks.where('propertyId').equals(stay.propertyId).toArray(),
  ]);

  if (!fromRoom || !toRoom) throw new Error('Room record not found.');
  if (toRoom.maintenanceStatus !== 'operational') {
    throw new Error(`Room ${toRoom.roomNumber} is not operational.`);
  }
  if (activeStays.some((s) => s.roomId === toRoom.id && s.status === 'active')) {
    throw new Error(`Room ${toRoom.roomNumber} is currently occupied.`);
  }

  const businessDate = property?.businessDate ?? todayISODate();
  const conflict = hasRoomConflict(
    toRoom.id,
    businessDate,
    stay.expectedCheckOutDate,
    reservations,
    blocks,
    stay.reservationId
  );
  if (conflict.conflict) {
    throw new Error(conflict.reason ?? `Room ${toRoom.roomNumber} has a conflicting reservation.`);
  }

  const now = new Date().toISOString();
  const hkRef = await nextReference('HK', Number(businessDate.slice(0, 4)), database);
  const transfer: RoomTransfer = {
    id: generateId(),
    propertyId: stay.propertyId,
    stayId: stay.id,
    guestId: stay.guestId,
    guestName: stay.guestName,
    fromRoomId: fromRoom.id,
    fromRoomNumber: fromRoom.roomNumber,
    toRoomId: toRoom.id,
    toRoomNumber: toRoom.roomNumber,
    transferDate: now,
    reason: params.reason,
    previousRate: stay.nightlyRate,
    newRate: params.newRate ?? stay.nightlyRate,
    authorizedBy: params.actor ?? 'Front Office Manager (Demo)',
    notes: params.notes,
    createdAt: now,
    updatedAt: now,
  };

  await database.transaction(
    'rw',
    [database.stays, database.reservations, database.rooms, database.folios, database.roomTransfers, database.housekeepingTasks, database.activityLogs],
    async () => {
      await database.stays.update(stay.id, {
        roomId: toRoom.id,
        roomNumber: toRoom.roomNumber,
        roomTypeId: toRoom.roomTypeId,
        nightlyRate: transfer.newRate,
        updatedAt: now,
      });
      await database.reservations.update(stay.reservationId, {
        assignedRoomId: toRoom.id,
        updatedAt: now,
      });
      await database.folios.update(stay.folioId, {
        roomNumber: toRoom.roomNumber,
        updatedAt: now,
      });
      await database.rooms.update(fromRoom.id, {
        housekeepingStatus: 'dirty',
        updatedAt: now,
      });
      await database.roomTransfers.add(transfer);
      await database.housekeepingTasks.add({
        id: generateId(),
        referenceNumber: hkRef,
        propertyId: stay.propertyId,
        roomId: fromRoom.id,
        roomNumber: fromRoom.roomNumber,
        floorNumber: fromRoom.floorNumber,
        category: 'Departure Turnover',
        priority: 'high',
        scheduledDate: businessDate,
        dueTime: '16:00',
        checklist: ['Strip bed linen', 'Sanitize bathroom', 'Restock toiletries', 'Vacuum & mop floor'],
        notes: `Auto-generated after room transfer from ${fromRoom.roomNumber} to ${toRoom.roomNumber}.`,
        status: 'pending',
        createdAt: now,
        updatedAt: now,
      });
      await logActivity(
        {
          propertyId: stay.propertyId,
          businessDate,
          module: 'Room Transfers',
          action: 'Transfer Room',
          reference: stay.referenceNumber,
          demoUser: params.actor,
          description: `Transferred ${stay.guestName} from Room ${fromRoom.roomNumber} to Room ${toRoom.roomNumber} (${params.reason}).`,
          linkPath: `/room-transfers`,
        },
        database
      );
    }
  );

  return transfer;
}

export async function checkOutWorkflow(
  params: {
    stayId: string;
    paymentAmount?: number;
    paymentMethod?: PaymentMethod;
    actor?: string;
    notes?: string;
  },
  database: PoeageHotelDatabase = db
): Promise<{ invoiceRef: string; folioBalance: number }> {
  const stay = await database.stays.get(params.stayId);
  if (!stay || stay.status !== 'active') throw new Error('Active stay not found.');

  const [property, folio, room, reservation, settings] = await Promise.all([
    database.properties.get(stay.propertyId),
    database.folios.get(stay.folioId),
    database.rooms.get(stay.roomId),
    database.reservations.get(stay.reservationId),
    database.settings.get('default'),
  ]);
  if (!folio || !room || !reservation) throw new Error('Linked stay records are incomplete.');

  const now = new Date().toISOString();
  const businessDate = property?.businessDate ?? todayISODate();
  const year = Number(businessDate.slice(0, 4));

  // Optional settlement payment
  if ((params.paymentAmount ?? 0) > 0) {
    const rctRef = await nextReference('RCT', year, database);
    await database.payments.add({
      id: generateId(),
      referenceNumber: rctRef,
      propertyId: stay.propertyId,
      folioId: folio.id,
      reservationId: reservation.id,
      guestId: stay.guestId,
      payerName: stay.guestName,
      paymentType: 'payment',
      method: params.paymentMethod ?? 'UPI — Simulated',
      amount: roundCurrency(params.paymentAmount!),
      paymentDate: businessDate,
      businessDate,
      counterName: 'Front Desk Main',
      receivedBy: params.actor ?? 'Receptionist (Demo)',
      allocated: true,
      notes: 'Settlement recorded at check-out (demo).',
      createdAt: now,
      updatedAt: now,
    });
  }

  await recalculateFolio(folio.id, database);
  const updatedFolio = await database.folios.get(folio.id);
  const charges = await database.folioCharges.where('folioId').equals(folio.id).toArray();

  // Generate final invoice from folio charges
  const invRef = await nextReference('INV', year, database);
  const lines = charges.map((c) => {
    const lineSub = roundCurrency(c.unitAmount * c.quantity);
    return {
      description: c.description,
      category: c.category,
      quantity: c.quantity,
      unitPrice: c.unitAmount,
      discount: c.isCredit ? lineSub : 0,
      taxRate: c.taxRate,
      taxAmount: c.taxAmount,
      lineTotal: c.isCredit ? -c.totalAmount : c.totalAmount,
    };
  });
  const subtotal = roundCurrency(charges.filter((c) => !c.isCredit).reduce((s, c) => s + c.unitAmount * c.quantity, 0));
  const discountAmount = roundCurrency(charges.filter((c) => c.isCredit).reduce((s, c) => s + c.totalAmount, 0));
  const taxAmount = roundCurrency(charges.filter((c) => !c.isCredit).reduce((s, c) => s + c.taxAmount, 0));
  const totalAmount = roundCurrency(Math.max(0, subtotal - discountAmount + taxAmount));
  const paidAmount = roundCurrency((updatedFolio?.totalPayments ?? 0) + (updatedFolio?.appliedDeposits ?? 0));
  const outstandingAmount = roundCurrency(Math.max(0, totalAmount - paidAmount));

  const hkRef = await nextReference('HK', year, database);

  await database.transaction(
    'rw',
    [database.stays, database.reservations, database.rooms, database.folios, database.invoices, database.housekeepingTasks, database.guests, database.activityLogs],
    async () => {
      await database.invoices.add({
        id: generateId(),
        referenceNumber: invRef,
        propertyId: stay.propertyId,
        folioId: folio.id,
        reservationId: reservation.id,
        guestId: stay.guestId,
        billedToName: stay.guestName,
        invoiceDate: businessDate,
        dueDate: businessDate,
        lines,
        subtotal,
        discountAmount,
        taxAmount,
        totalAmount,
        paidAmount,
        outstandingAmount,
        status: outstandingAmount === 0 ? 'paid' : paidAmount > 0 ? 'partially_paid' : 'issued',
        notes: params.notes,
        createdAt: now,
        updatedAt: now,
      });

      await database.stays.update(stay.id, {
        status: 'checked_out',
        actualCheckOutAt: now,
        updatedAt: now,
      });

      await database.reservations.update(reservation.id, {
        status: 'checked_out',
        updatedAt: now,
      });

      await database.folios.update(folio.id, {
        status: outstandingAmount === 0 ? 'settled' : 'open',
        updatedAt: now,
      });

      await database.rooms.update(room.id, {
        housekeepingStatus: 'dirty',
        updatedAt: now,
      });

      const guest = await database.guests.get(stay.guestId);
      if (guest) {
        await database.guests.update(guest.id, {
          totalStays: (guest.totalStays ?? 0) + 1,
          lastStayDate: businessDate,
          updatedAt: now,
        });
      }

      if (settings?.autoTurnoverOnCheckout !== false) {
        const existingTask = await database.housekeepingTasks
          .where('roomId')
          .equals(room.id)
          .filter((t) => t.category === 'Departure Turnover' && t.status !== 'completed')
          .first();
        if (!existingTask) {
          await database.housekeepingTasks.add({
            id: generateId(),
            referenceNumber: hkRef,
            propertyId: stay.propertyId,
            roomId: room.id,
            roomNumber: room.roomNumber,
            floorNumber: room.floorNumber,
            category: 'Departure Turnover',
            priority: 'high',
            scheduledDate: businessDate,
            dueTime: '14:30',
            checklist: ['Strip bed linen', 'Replace towels & toiletries', 'Clean bathroom', 'Inspect minibar & fixtures'],
            notes: `Auto-generated after check-out of ${stay.guestName}.`,
            status: 'pending',
            createdAt: now,
            updatedAt: now,
          });
        }
      }

      await logActivity(
        {
          propertyId: stay.propertyId,
          businessDate,
          module: 'Front Office',
          action: 'Guest Check-out',
          reference: invRef,
          demoUser: params.actor,
          description: `${stay.guestName} checked out of Room ${room.roomNumber}. Invoice ${invRef} generated.`,
          linkPath: `/invoices`,
        },
        database
      );
    }
  );

  return { invoiceRef: invRef, folioBalance: outstandingAmount };
}

export async function runNightAuditWorkflow(
  propertyId: string,
  actor = 'Night Auditor (Demo)',
  database: PoeageHotelDatabase = db
) {
  const property = await database.properties.get(propertyId);
  if (!property) throw new Error('Property not found.');

  const businessDate = property.businessDate;
  const existingAudit = await database.nightAudits
    .where('propertyId')
    .equals(propertyId)
    .filter((a) => a.businessDate === businessDate)
    .first();

  if (existingAudit) {
    throw new Error(`Night audit ${existingAudit.referenceNumber} has already been completed for ${businessDate}.`);
  }

  const [activeStays, openCashiers, reservations, settings] = await Promise.all([
    database.stays.where('propertyId').equals(propertyId).filter((s) => s.status === 'active').toArray(),
    database.cashierSessions.where('propertyId').equals(propertyId).filter((c) => c.status === 'open').toArray(),
    database.reservations.where('propertyId').equals(propertyId).toArray(),
    database.settings.get('default'),
  ]);

  const taxRate = settings?.defaultTaxRate ?? 12;
  let chargesPostedCount = 0;
  let roomRevenuePosted = 0;

  for (const stay of activeStays) {
    const res = await postFolioCharge(
      {
        folioId: stay.folioId,
        propertyId,
        businessDate,
        category: 'accommodation',
        sourceType: 'room_night',
        sourceId: `${stay.id}_${businessDate}`,
        description: `Nightly Room Charge — Room ${stay.roomNumber} (${businessDate})`,
        quantity: 1,
        unitAmount: stay.nightlyRate,
        taxRate,
        recordedBy: actor,
      },
      database
    );
    if (res.posted) {
      chargesPostedCount += 1;
      roomRevenuePosted = roundCurrency(roomRevenuePosted + stay.nightlyRate * (1 + taxRate / 100));
    }
  }

  const unprocessedArrivals = reservations.filter(
    (r) =>
      r.checkInDate === businessDate &&
      (r.status === 'confirmed' || r.status === 'room_assigned')
  );
  const pendingDepartures = activeStays.filter((s) => s.expectedCheckOutDate <= businessDate);
  const exceptions: string[] = [];
  if (openCashiers.length > 0) exceptions.push(`${openCashiers.length} cashier session(s) remain open.`);
  if (unprocessedArrivals.length > 0) exceptions.push(`${unprocessedArrivals.length} expected arrival(s) not checked in.`);
  if (pendingDepartures.length > 0) exceptions.push(`${pendingDepartures.length} departure(s) pending check-out.`);

  const nextBusinessDate = addISODays(businessDate, 1);
  const now = new Date().toISOString();
  const auditRef = await nextReference('NA', Number(businessDate.slice(0, 4)), database);

  const auditRecord = {
    id: generateId(),
    referenceNumber: auditRef,
    propertyId,
    businessDate,
    nextBusinessDate,
    executedAt: now,
    executedBy: actor,
    activeStaysCount: activeStays.length,
    chargesPostedCount,
    roomRevenuePosted,
    openCashierCount: openCashiers.length,
    unprocessedArrivalsCount: unprocessedArrivals.length,
    pendingDeparturesCount: pendingDepartures.length,
    exceptions,
    status: 'completed' as const,
    createdAt: now,
    updatedAt: now,
  };

  await database.transaction('rw', [database.nightAudits, database.properties, database.activityLogs], async () => {
    await database.nightAudits.add(auditRecord);
    await database.properties.update(propertyId, {
      businessDate: nextBusinessDate,
      updatedAt: now,
    });
    await logActivity(
      {
        propertyId,
        businessDate: nextBusinessDate,
        module: 'Night Audit',
        action: 'Close Business Date',
        reference: auditRef,
        demoUser: actor,
        description: `Completed Night Audit for ${businessDate}. Posted ${chargesPostedCount} room-night charge(s). Advanced business date to ${nextBusinessDate}.`,
        linkPath: `/night-audit`,
      },
      database
    );
  });

  return auditRecord;
}

export async function receivePurchaseOrderGoods(
  poId: string,
  receivedQuantities: Record<string, number>,
  actor = 'Store Manager (Demo)',
  database: PoeageHotelDatabase = db
): Promise<void> {
  const po = await database.purchaseOrders.get(poId);
  if (!po) throw new Error('Purchase order not found.');
  if (['cancelled', 'rejected', 'closed'].includes(po.status)) {
    throw new Error(`Cannot receive goods for PO in status "${po.status}".`);
  }

  const now = new Date().toISOString();
  let allReceived = true;
  let anyReceived = false;

  const updatedLines = po.lines.map((line) => {
    const qtyToReceive = Math.max(0, Math.floor(receivedQuantities[line.itemId] ?? 0));
    const remaining = line.orderedQty - line.receivedQty;
    if (qtyToReceive > remaining) {
      throw new Error(`Cannot receive ${qtyToReceive} of ${line.itemName}; only ${remaining} remaining.`);
    }
    if (qtyToReceive > 0) anyReceived = true;
    const nextRec = line.receivedQty + qtyToReceive;
    if (nextRec < line.orderedQty) allReceived = false;
    return { ...line, receivedQty: nextRec };
  });

  if (!anyReceived) throw new Error('Enter at least one quantity greater than 0 to receive.');

  await database.transaction(
    'rw',
    [database.purchaseOrders, database.inventoryItems, database.stockMovements, database.activityLogs],
    async () => {
      for (const line of po.lines) {
        const delta = Math.max(0, Math.floor(receivedQuantities[line.itemId] ?? 0));
        if (delta <= 0) continue;
        const item = await database.inventoryItems.get(line.itemId);
        if (!item) continue;
        const newQty = item.quantity + delta;
        await database.inventoryItems.update(item.id, {
          quantity: newQty,
          status: newQty <= 0 ? 'out_of_stock' : newQty <= item.reorderLevel ? 'low_stock' : 'in_stock',
          updatedAt: now,
        });
        await database.stockMovements.add({
          id: generateId(),
          propertyId: po.propertyId,
          itemId: item.id,
          itemName: item.name,
          movementType: 'receipt',
          quantityDelta: delta,
          previousQty: item.quantity,
          newQty,
          reference: po.referenceNumber,
          department: po.storeLocation,
          reason: `Goods receipt against ${po.referenceNumber}`,
          actor,
          createdAt: now,
          updatedAt: now,
        });
      }

      await database.purchaseOrders.update(po.id, {
        lines: updatedLines,
        status: allReceived ? 'received' : 'partially_received',
        updatedAt: now,
      });

      await logActivity(
        {
          propertyId: po.propertyId,
          module: 'Procurement',
          action: 'Goods Receipt',
          reference: po.referenceNumber,
          demoUser: actor,
          description: `Recorded goods receipt for ${po.referenceNumber} (${allReceived ? 'fully received' : 'partially received'}).`,
          linkPath: `/purchase-orders`,
        },
        database
      );
    }
  );
}
