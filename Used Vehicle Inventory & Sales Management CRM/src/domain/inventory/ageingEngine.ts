import type { VehicleStock } from '@/types/models';
import { daysSince } from '@/utils/format';

export type AgeingBand = '0–15 Days' | '16–30 Days' | '31–60 Days' | '61–90 Days' | 'Over 90 Days';

export function getAgeingBand(days: number): AgeingBand {
  if (days <= 15) return '0–15 Days';
  if (days <= 30) return '16–30 Days';
  if (days <= 60) return '31–60 Days';
  if (days <= 90) return '61–90 Days';
  return 'Over 90 Days';
}

export function getVehicleAgeingInfo(vehicle: VehicleStock, refDate = new Date()) {
  const physicalAge = daysSince(vehicle.acquisitionDate, refDate);
  const marketReadyAge = vehicle.readyForSaleDate
    ? daysSince(vehicle.readyForSaleDate, refDate)
    : physicalAge;
  const band = getAgeingBand(physicalAge);

  const suggestions: string[] = [];
  if (physicalAge > 90) {
    suggestions.push('Review asking price and consider manager-approved revision');
    suggestions.push('Evaluate branch redistribution to higher-demand showroom');
  } else if (physicalAge > 60) {
    suggestions.push('Review interested buyer matches and refresh listing photos');
  }
  if (vehicle.enquiryCount === 0 && physicalAge > 20) {
    suggestions.push('Review listing visibility across showroom & digital channels');
  }
  if (vehicle.documentationStatus !== 'Complete — Demo') {
    suggestions.push('Complete pending documentation checklist items');
  }
  if (suggestions.length === 0) {
    suggestions.push('Tracking within healthy turnover window');
  }

  return {
    physicalAge,
    marketReadyAge,
    band,
    suggestions,
  };
}

export function findDuplicateIdentifier(
  vehicles: VehicleStock[],
  demoRegRef: string,
  demoVinRef: string,
  excludeId?: string
): string | null {
  const regNorm = demoRegRef.trim().toUpperCase();
  const vinNorm = demoVinRef.trim().toUpperCase();
  for (const v of vehicles) {
    if (excludeId && v.id === excludeId) continue;
    if (regNorm && v.demoRegRef.trim().toUpperCase() === regNorm) {
      return `Duplicate registration reference: ${v.demoRegRef} already exists on ${v.stockRef}`;
    }
    if (vinNorm && v.demoVinRef.trim().toUpperCase() === vinNorm) {
      return `Duplicate VIN/chassis reference: ${v.demoVinRef} already exists on ${v.stockRef}`;
    }
  }
  return null;
}

export function checkTestDriveConflict(
  existing: { vehicleId: string; consultantName: string; date: string; timeSlot: string; status: string; id?: string }[],
  candidate: { vehicleId: string; consultantName: string; date: string; timeSlot: string; excludeId?: string }
): string | null {
  for (const t of existing) {
    if (candidate.excludeId && t.id === candidate.excludeId) continue;
    if (t.status === 'Cancelled' || t.status === 'No Show' || t.status === 'Completed') continue;
    if (t.date === candidate.date && t.timeSlot === candidate.timeSlot) {
      if (t.vehicleId === candidate.vehicleId) {
        return `Vehicle is already booked for a test drive on ${t.date} at ${t.timeSlot}.`;
      }
      if (t.consultantName === candidate.consultantName) {
        return `Consultant ${t.consultantName} already has a test drive on ${t.date} at ${t.timeSlot}.`;
      }
    }
  }
  return null;
}
