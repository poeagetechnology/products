import { describe, it, expect } from 'vitest';
import {
  datesOverlap,
  hasCircularDependency,
  hasEquipmentConflict,
  hasLocationOverlap,
  calculateShootDayDurationMinutes,
  formatEighths,
} from './scheduling';
import type { EquipmentReservation, LocationReservation, ProductionMilestone } from '@/database/schema';

describe('Scheduling Validators', () => {
  it('detects date overlaps', () => {
    expect(datesOverlap('2026-01-01', '2026-01-05', '2026-01-04', '2026-01-08')).toBe(true);
    expect(datesOverlap('2026-01-01', '2026-01-03', '2026-01-04', '2026-01-08')).toBe(false);
  });

  it('detects equipment reservation conflicts', () => {
    const existing: EquipmentReservation[] = [
      { id: 'e1', projectId: 'p1', equipmentId: 'cam-1', quantity: 1, department: 'Camera', assignedTo: 'A', startDate: '2026-02-01', endDate: '2026-02-05', status: 'Reserved' },
    ];
    expect(hasEquipmentConflict('cam-1', '2026-02-03', '2026-02-06', existing)).not.toBeNull();
    expect(hasEquipmentConflict('cam-1', '2026-02-06', '2026-02-08', existing)).toBeNull();
  });

  it('detects location time overlaps', () => {
    const existing: LocationReservation[] = [
      { id: 'l1', projectId: 'p1', locationId: 'loc-1', date: '2026-03-10', startTime: '08:00', endTime: '14:00', rentalCost: 50000, deposit: 10000, permissionRef: 'P1', status: 'Confirmed — Demo' },
    ];
    expect(hasLocationOverlap('loc-1', '2026-03-10', '12:00', '18:00', existing)).not.toBeNull();
    expect(hasLocationOverlap('loc-1', '2026-03-10', '15:00', '20:00', existing)).toBeNull();
  });

  it('prevents circular milestone dependencies', () => {
    const ms: ProductionMilestone[] = [
      { id: 'm1', projectId: 'p1', category: 'Dev', title: 'M1', owner: 'A', startDate: '', targetDate: '', dependsOnIds: ['m2'], priority: 'High', status: 'Not Started' },
      { id: 'm2', projectId: 'p1', category: 'Dev', title: 'M2', owner: 'A', startDate: '', targetDate: '', dependsOnIds: [], priority: 'High', status: 'Not Started' },
    ];
    expect(hasCircularDependency('m2', ['m1'], ms)).toBe(true);
    expect(hasCircularDependency('m3', ['m1'], ms)).toBe(false);
  });

  it('calculates shoot duration and formats eighths', () => {
    expect(calculateShootDayDurationMinutes([{ estimatedMinutes: 45 }, { estimatedMinutes: 90 }])).toBe(135);
    expect(formatEighths(8)).toBe('1');
    expect(formatEighths(12)).toBe('1 4/8');
    expect(formatEighths(5)).toBe('5/8');
  });
});
