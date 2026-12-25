import { db } from '@/database/db'
import { generateId } from '@/utils/format'
import { evaluateLoadPlan } from '@/domain/load-planning'
import { checkVehicleScheduleConflict, checkDriverScheduleConflict } from '@/domain/scheduling'
import type { ActivityLog } from '@/types'

export async function logActivity(entry: Omit<ActivityLog, 'id' | 'timestamp'>): Promise<void> {
  await db.activityLogs.add({
    ...entry,
    id: generateId(),
    timestamp: new Date().toISOString(),
  })
}

export async function dispatchTripTransaction(params: {
  tripId: string
  startOdometer: number
  userName: string
  userRole: string
  notes?: string
}): Promise<{ ok: boolean; error?: string }> {
  return db.transaction(
    'rw',
    [db.trips, db.vehicles, db.drivers, db.shipments, db.packages, db.manifests, db.trackingEvents, db.custodyEvents, db.maintenanceRecords, db.activityLogs],
    async () => {
      const trip = await db.trips.get(params.tripId)
      if (!trip) return { ok: false, error: 'Trip not found.' }
      if (['dispatched', 'in_transit', 'completed', 'closed', 'cancelled'].includes(trip.status)) {
        return { ok: false, error: `Trip is already ${trip.status.replace(/_/g, ' ')}.` }
      }

      const vehicle = await db.vehicles.get(trip.vehicleId)
      if (!vehicle) return { ok: false, error: 'Assigned vehicle not found.' }
      const driver = await db.drivers.get(trip.driverId)
      if (!driver) return { ok: false, error: 'Assigned driver not found.' }

      const allTrips = await db.trips.toArray()
      const maint = await db.maintenanceRecords.toArray()
      const vehConflict = checkVehicleScheduleConflict(
        trip.vehicleId,
        trip.scheduledDeparture,
        trip.expectedArrival,
        allTrips,
        maint,
        { excludeTripId: trip.id }
      )
      if (vehConflict.hasConflict) return { ok: false, error: vehConflict.reason }

      const drvConflict = checkDriverScheduleConflict(
        trip.driverId,
        trip.scheduledDeparture,
        trip.expectedArrival,
        allTrips,
        { excludeTripId: trip.id }
      )
      if (drvConflict.hasConflict) return { ok: false, error: drvConflict.reason }

      const tripShipments = await db.shipments.where('id').anyOf(trip.shipmentIds).toArray()
      if (tripShipments.length > 0) {
        const load = evaluateLoadPlan(vehicle, tripShipments)
        if (!load.canDispatch) {
          return { ok: false, error: load.warnings.join(' ') || 'Load validation failed.' }
        }
      }

      const now = new Date().toISOString()
      await db.trips.update(trip.id, {
        status: 'in_transit',
        actualDeparture: now,
        startOdometer: params.startOdometer,
      })
      await db.vehicles.update(vehicle.id, {
        status: 'in_transit',
        activeTripId: trip.id,
        odometerKm: Math.max(vehicle.odometerKm, params.startOdometer),
      })
      await db.drivers.update(driver.id, {
        availability: 'on_trip',
        currentTripId: trip.id,
      })

      for (const s of tripShipments) {
        await db.shipments.update(s.id, {
          status: 'in_transit',
          assignedTripId: trip.id,
          assignedVehicleId: vehicle.id,
          assignedDriverId: driver.id,
          currentLocation: `In Transit on ${vehicle.code} (${trip.tripNo})`,
          updatedAt: now,
        })
        await db.trackingEvents.add({
          id: generateId(),
          shipmentId: s.id,
          tripId: trip.id,
          eventType: 'dispatched',
          title: 'Trip Dispatched (Demo)',
          location: trip.originCity,
          description: `Dispatched on ${vehicle.code} under trip ${trip.tripNo}.`,
          recordedBy: params.userName,
          timestamp: now,
          isDemoEvent: true,
        })
        const pkgs = await db.packages.where('shipmentId').equals(s.id).toArray()
        for (const p of pkgs) {
          await db.packages.update(p.id, {
            status: 'in_transit',
            currentTripId: trip.id,
            currentHubId: undefined,
            currentLocation: `${vehicle.code} (In Transit)`,
            updatedAt: now,
          })
        }
      }

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        userName: params.userName,
        userRole: params.userRole,
        branchId: trip.branchId,
        action: 'Trip Dispatched',
        entityType: 'TransportTrip',
        entityId: trip.id,
        entityRef: trip.tripNo,
        previousValue: trip.status,
        newValue: 'in_transit',
        notes: params.notes,
      })

      return { ok: true }
    }
  )
}

export async function recordCustomerPaymentTransaction(params: {
  invoiceId: string
  amount: number
  paymentMethod: 'Cash' | 'UPI' | 'Debit Card' | 'Credit Card' | 'Bank Transfer' | 'Cheque'
  referenceDemo: string
  userName: string
  userRole: string
  notes?: string
}): Promise<{ ok: boolean; error?: string }> {
  return db.transaction(
    'rw',
    [db.invoices, db.customerPayments, db.activityLogs],
    async () => {
      const inv = await db.invoices.get(params.invoiceId)
      if (!inv) return { ok: false, error: 'Invoice not found.' }
      const outstanding = Math.max(0, inv.totalAmount - inv.amountPaid)
      if (params.amount <= 0) return { ok: false, error: 'Payment amount must be positive.' }
      if (params.amount > outstanding + 0.01) {
        return { ok: false, error: `Amount exceeds outstanding balance of ₹${outstanding.toFixed(2)}.` }
      }

      const now = new Date().toISOString()
      const newPaid = Math.min(inv.totalAmount, inv.amountPaid + params.amount)
      const newStatus = newPaid >= inv.totalAmount - 0.01 ? 'paid' : 'partially_paid'
      const count = await db.customerPayments.count()
      const receiptNo = `POEAGE-COLL-${String(count + 1).padStart(5, '0')}`

      await db.customerPayments.add({
        id: generateId(),
        receiptNo,
        customerId: inv.customerId,
        invoiceId: inv.id,
        branchId: inv.branchId,
        paymentDate: now,
        amount: params.amount,
        paymentMethod: params.paymentMethod,
        referenceDemo: params.referenceDemo || `DEMO-${Date.now().toString().slice(-6)}`,
        receivedBy: params.userName,
        notes: params.notes || 'Recorded in demonstration ledger.',
      })

      await db.invoices.update(inv.id, {
        amountPaid: Math.round(newPaid * 100) / 100,
        status: newStatus,
      })

      await db.activityLogs.add({
        id: generateId(),
        timestamp: now,
        userName: params.userName,
        userRole: params.userRole,
        branchId: inv.branchId,
        action: 'Customer Payment Recorded',
        entityType: 'FreightInvoice',
        entityId: inv.id,
        entityRef: inv.invoiceNo,
        previousValue: inv.status,
        newValue: newStatus,
        notes: `₹${params.amount} via ${params.paymentMethod}`,
      })

      return { ok: true }
    }
  )
}
