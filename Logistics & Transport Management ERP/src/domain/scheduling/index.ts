import type { MaintenanceRecord, TransportTrip } from '@/types'

const ACTIVE_TRIP_STATUSES = new Set([
  'planned',
  'vehicle_assigned',
  'loading',
  'ready_for_dispatch',
  'dispatched',
  'in_transit',
  'at_intermediate_hub',
  'arrived',
  'unloading',
])

export function intervalsOverlap(
  startA: string | number,
  endA: string | number,
  startB: string | number,
  endB: string | number,
  bufferMinutes = 0
): boolean {
  const a1 = typeof startA === 'string' ? Date.parse(startA) : startA
  const a2 = typeof endA === 'string' ? Date.parse(endA) : endA
  const b1 = typeof startB === 'string' ? Date.parse(startB) : startB
  const b2 = typeof endB === 'string' ? Date.parse(endB) : endB
  const bufferMs = bufferMinutes * 60_000
  return a1 < b2 + bufferMs && b1 < a2 + bufferMs
}

export interface ConflictCheckResult {
  hasConflict: boolean
  reason?: string
  conflictingTripNo?: string
}

export function checkVehicleScheduleConflict(
  vehicleId: string,
  start: string,
  end: string,
  trips: Pick<TransportTrip, 'id' | 'tripNo' | 'vehicleId' | 'scheduledDeparture' | 'expectedArrival' | 'status'>[],
  maintenanceRecords: Pick<MaintenanceRecord, 'vehicleId' | 'scheduledDate' | 'expectedCompletion' | 'status'>[],
  options?: { excludeTripId?: string; turnaroundBufferMinutes?: number }
): ConflictCheckResult {
  const buffer = options?.turnaroundBufferMinutes ?? 90

  for (const trip of trips) {
    if (trip.id === options?.excludeTripId) continue
    if (trip.vehicleId !== vehicleId) continue
    if (!ACTIVE_TRIP_STATUSES.has(trip.status)) continue
    if (intervalsOverlap(start, end, trip.scheduledDeparture, trip.expectedArrival, buffer)) {
      return {
        hasConflict: true,
        conflictingTripNo: trip.tripNo,
        reason: `Vehicle overlaps with trip ${trip.tripNo} (including ${buffer} min turnaround buffer).`,
      }
    }
  }

  for (const m of maintenanceRecords) {
    if (m.vehicleId !== vehicleId) continue
    if (m.status === 'completed' || m.status === 'cancelled') continue
    if (intervalsOverlap(start, end, m.scheduledDate, m.expectedCompletion, 0)) {
      return {
        hasConflict: true,
        reason: `Vehicle has scheduled maintenance (${m.status.replace(/_/g, ' ')}) during this period.`,
      }
    }
  }

  return { hasConflict: false }
}

export function checkDriverScheduleConflict(
  driverId: string,
  start: string,
  end: string,
  trips: Pick<TransportTrip, 'id' | 'tripNo' | 'driverId' | 'scheduledDeparture' | 'expectedArrival' | 'status'>[],
  options?: { excludeTripId?: string; turnaroundBufferMinutes?: number }
): ConflictCheckResult {
  const buffer = options?.turnaroundBufferMinutes ?? 90

  for (const trip of trips) {
    if (trip.id === options?.excludeTripId) continue
    if (trip.driverId !== driverId) continue
    if (!ACTIVE_TRIP_STATUSES.has(trip.status)) continue
    if (intervalsOverlap(start, end, trip.scheduledDeparture, trip.expectedArrival, buffer)) {
      return {
        hasConflict: true,
        conflictingTripNo: trip.tripNo,
        reason: `Driver overlaps with trip ${trip.tripNo} (including ${buffer} min turnaround buffer).`,
      }
    }
  }

  return { hasConflict: false }
}
