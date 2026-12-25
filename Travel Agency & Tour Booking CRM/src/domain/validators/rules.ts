import type { PipelineStage } from '@/config/constants';
import type {
  Departure,
  GuideAssignment,
  RoomingGroup,
  VehicleAssignment,
} from '@/types/models';

export function datesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  if (!aStart || !aEnd || !bStart || !bEnd) return false;
  return aStart <= bEnd && bStart <= aEnd;
}

export function isValidDateRange(startDate: string, endDate: string): boolean {
  if (!startDate || !endDate) return false;
  return startDate <= endDate;
}

export function checkDepartureCapacity(
  departure: Pick<Departure, 'totalCapacity' | 'confirmedTravelers' | 'tentativeTravelers'>,
  requestedTravelers: number,
  includeTentative = true,
): { allowed: boolean; available: number; reason?: string } {
  const used = departure.confirmedTravelers + (includeTentative ? departure.tentativeTravelers : 0);
  const available = Math.max(0, departure.totalCapacity - used);
  if (requestedTravelers <= 0) {
    return { allowed: false, available, reason: 'Traveler count must be at least 1.' };
  }
  if (requestedTravelers > available) {
    return {
      allowed: false,
      available,
      reason: `Only ${available} seat(s) available on this departure (${departure.totalCapacity} total capacity).`,
    };
  }
  return { allowed: true, available };
}

export function checkVehicleConflict(
  existing: VehicleAssignment[],
  candidate: {
    id?: string;
    vehicleId: string;
    driverId: string;
    startDate: string;
    endDate: string;
  },
): { conflict: boolean; reason?: string } {
  const active = existing.filter(
    (a) => a.status !== 'Cancelled' && a.status !== 'Completed' && a.id !== candidate.id,
  );
  for (const item of active) {
    if (!datesOverlap(item.startDate, item.endDate, candidate.startDate, candidate.endDate)) {
      continue;
    }
    if (item.vehicleId === candidate.vehicleId) {
      return {
        conflict: true,
        reason: `Vehicle is already assigned to ${item.bookingRef} (${item.startDate} to ${item.endDate}).`,
      };
    }
    if (candidate.driverId && item.driverId === candidate.driverId) {
      return {
        conflict: true,
        reason: `Driver is already assigned to ${item.bookingRef} (${item.startDate} to ${item.endDate}).`,
      };
    }
  }
  return { conflict: false };
}

export function checkGuideConflict(
  existing: GuideAssignment[],
  candidate: {
    id?: string;
    guideId: string;
    startDate: string;
    endDate: string;
  },
): { conflict: boolean; reason?: string } {
  const active = existing.filter(
    (a) => a.status !== 'Cancelled' && a.status !== 'Completed' && a.id !== candidate.id,
  );
  for (const item of active) {
    if (
      item.guideId === candidate.guideId &&
      datesOverlap(item.startDate, item.endDate, candidate.startDate, candidate.endDate)
    ) {
      return {
        conflict: true,
        reason: `Guide is already assigned to ${item.bookingRef} (${item.startDate} to ${item.endDate}).`,
      };
    }
  }
  return { conflict: false };
}

export function checkRoomingCapacity(
  group: Pick<RoomingGroup, 'capacity' | 'travelerIds'>,
  newTravelerId: string,
): { allowed: boolean; reason?: string } {
  if (group.travelerIds.includes(newTravelerId)) {
    return { allowed: false, reason: 'Traveler is already assigned to this room group.' };
  }
  if (group.travelerIds.length >= group.capacity) {
    return {
      allowed: false,
      reason: `Room group has reached its configured capacity of ${group.capacity}.`,
    };
  }
  return { allowed: true };
}

export function validateLeadStageTransition(
  _from: PipelineStage,
  to: PipelineStage,
  context: { hasLostReason?: boolean; hasEnquiryOrNotes?: boolean } = {},
): { allowed: boolean; message?: string } {
  if (to === 'Lost' && !context.hasLostReason) {
    return { allowed: false, message: 'Please provide a lost-lead reason before moving to Lost.' };
  }
  return { allowed: true };
}

export function detectDuplicateLead(
  existingLeads: { id: string; customerName: string; phone: string; destinationInterest: string; status: string }[],
  candidate: { id?: string; customerName: string; phone: string; destinationInterest: string },
): boolean {
  const name = candidate.customerName.trim().toLowerCase();
  const dest = candidate.destinationInterest.trim().toLowerCase();
  const phone = candidate.phone.replace(/\s+/g, '').toLowerCase();
  return existingLeads.some((l) => {
    if (l.id === candidate.id || l.status === 'Archived') return false;
    const sameNameAndDest =
      l.customerName.trim().toLowerCase() === name &&
      l.destinationInterest.trim().toLowerCase() === dest;
    const samePhone = phone.length >= 6 && l.phone.replace(/\s+/g, '').toLowerCase() === phone;
    return sameNameAndDest || (samePhone && l.destinationInterest.trim().toLowerCase() === dest);
  });
}
