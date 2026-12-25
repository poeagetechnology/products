import { describe, expect, it } from 'vitest';
import { calculateFare } from '@/domain/calculations/fareEngine';
import { validateAssignment } from '@/domain/validators/dispatchValidator';
import {
  calculateCashHandover,
  calculateFleetUtilization,
  calculateFullTankEfficiency,
  calculateInvoiceTotals,
  calculateNetDriverPayable,
  calculateOdometerDistance,
  calculateTripDurationMinutes,
} from '@/domain/calculations/financials';
import { validateBackupPayload } from '@/database/backup/backupService';
import { hasPermission } from '@/config/roles';
import type { Booking, Driver, MaintenanceRecord, ServiceType, Vehicle, VehicleCategory } from '@/types/models';

const sampleCat: VehicleCategory = {
  id: 'cat-sedan',
  code: 'SEDAN',
  name: 'Sedan',
  description: 'Dzire',
  seatingCapacity: 4,
  luggageDescription: '2 bags',
  acLabel: 'A/C',
  defaultOneWayRatePaise: 1400,
  defaultRoundTripRatePaise: 1300,
  driverAllowancePerDayPaise: 40000,
  minDailyKm: 250,
  active: true,
  displayOrder: 1,
};

const sampleOneWay: ServiceType = {
  id: 'srv-oneway',
  code: 'OW',
  name: 'One-Way Trip',
  description: 'Demo',
  fareMethod: 'distance_based',
  applicableCategoryIds: ['cat-sedan'],
  minChargePaise: 150000,
  includedKm: 130,
  includedHours: 0,
  cancellationFeePercent: 15,
  active: true,
  displayOrder: 1,
};

const sampleRound: ServiceType = { ...sampleOneWay, id: 'srv-round', code: 'RT', fareMethod: 'round_trip_daily' };
const sampleLocal: ServiceType = { ...sampleOneWay, id: 'srv-local', code: 'LHR', fareMethod: 'hourly_package' };

describe('Fare Calculation Engine', () => {
  it('enforces minimum billable distance for one-way trips', () => {
    const res = calculateFare({
      serviceType: sampleOneWay,
      category: sampleCat,
      estimatedKm: 80,
      estimatedHours: 2,
      rentalDays: 1,
    });
    expect(res.billableKm).toBe(130);
    expect(res.baseFarePaise).toBe(130 * 1400);
    expect(res.totalPaise).toBeGreaterThan(res.subtotalPaise);
  });

  it('calculates round-trip daily minimums and driver allowance', () => {
    const res = calculateFare({
      serviceType: sampleRound,
      category: sampleCat,
      estimatedKm: 300,
      estimatedHours: 12,
      rentalDays: 2,
    });
    expect(res.billableKm).toBe(500);
    expect(res.driverAllowancePaise).toBe(80000);
    expect(res.baseFarePaise).toBe(500 * 1300);
  });

  it('calculates local hourly rental extra km and extra hours', () => {
    const res = calculateFare({
      serviceType: sampleLocal,
      category: sampleCat,
      rentalPackage: {
        id: 'pkg-8-80',
        code: '8H80',
        name: '8h / 80km',
        vehicleCategoryId: 'cat-sedan',
        includedHours: 8,
        includedKm: 80,
        packageFarePaise: 200000,
        extraKmRatePaise: 1400,
        extraHourRatePaise: 15000,
        active: true,
      },
      estimatedKm: 95,
      estimatedHours: 10,
      rentalDays: 1,
    });
    expect(res.extraKm).toBe(15);
    expect(res.extraHours).toBe(2);
    expect(res.extraKmChargePaise).toBe(15 * 1400);
    expect(res.extraHourChargePaise).toBe(2 * 15000);
  });

  it('prevents discounts from exceeding subtotal', () => {
    const res = calculateFare({
      serviceType: sampleOneWay,
      category: sampleCat,
      estimatedKm: 100,
      estimatedHours: 2,
      rentalDays: 1,
      manualDiscountPaise: 99999999,
    });
    expect(res.discountPaise).toBe(res.subtotalPaise);
    expect(res.totalPaise).toBe(0);
  });
});

describe('Dispatch Conflict Validation', () => {
  const baseBooking: Booking = {
    id: 'bk-1',
    referenceNumber: 'BK-2026-00001',
    branchId: 'br-erode',
    customerId: 'cus-1',
    customerName: 'Test Customer',
    customerContact: '+91 98XXX XXXXX',
    serviceTypeId: 'srv-oneway',
    serviceTypeName: 'One-Way Trip',
    pickupCity: 'Erode',
    pickupAddress: 'Demo',
    dropCity: 'Salem',
    dropAddress: 'Demo',
    stops: [],
    pickupDateTime: '2026-12-25T09:00:00.000Z',
    estimatedDurationMinutes: 120,
    rentalDays: 1,
    passengers: 5,
    vehicleCategoryId: 'cat-suv',
    vehicleCategoryName: 'SUV',
    acPreference: 'A/C',
    estimatedKm: 66,
    tariffSnapshot: {} as any,
    estimatedFarePaise: 250000,
    advanceRequiredPaise: 50000,
    advancePaidPaise: 0,
    paymentMethodPreference: 'Cash — Demo',
    billingArrangement: 'Pay After Trip',
    source: 'Demo',
    bookingExecutive: 'Admin',
    priority: 'Standard',
    status: 'Pending Assignment',
    history: [],
    createdAt: '',
    updatedAt: '',
    createdBy: '',
    updatedBy: '',
    revision: 1,
  };

  it('flags vehicle capacity and maintenance conflicts', () => {
    const veh: Vehicle = {
      id: 'v-1',
      referenceNumber: 'VEH-00001',
      fleetId: 'FL-1',
      vehicleIdentifier: 'TN-33-DM-0001',
      branchId: 'br-erode',
      categoryId: 'cat-sedan',
      make: 'Maruti',
      model: 'Dzire',
      year: 2024,
      seatingCapacity: 4,
      fuelType: 'Diesel',
      acLabel: 'A/C',
      ownershipType: 'Company Owned',
      currentOdometerKm: 10000,
      operatingCostPerKmPaise: 700,
      status: 'Maintenance',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
      revision: 1,
    };
    const mnt: MaintenanceRecord = {
      id: 'm-1',
      referenceNumber: 'MNT-2026-00001',
      branchId: 'br-erode',
      vehicleId: 'v-1',
      vehicleIdentifier: veh.vehicleIdentifier,
      category: 'Routine Service',
      issueDescription: 'Service',
      odometerKm: 10000,
      workshopName: 'Demo',
      startDate: '2026-12-24',
      expectedCompletionDate: '2026-12-26',
      estimatedCostPaise: 500000,
      finalCostPaise: 0,
      blockVehicle: true,
      status: 'In Progress',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
      revision: 1,
    };

    const conflicts = validateAssignment({
      booking: baseBooking,
      vehicle: veh,
      startDateTime: '2026-12-25T09:00:00.000Z',
      endDateTime: '2026-12-25T12:00:00.000Z',
      existingAssignments: [],
      maintenanceRecords: [mnt],
      leaveRequests: [],
    });

    const codes = conflicts.map((c) => c.code);
    expect(codes).toContain('VEHICLE_CAPACITY');
    expect(codes).toContain('VEHICLE_MAINTENANCE');
    expect(codes).toContain('MAINTENANCE_BLOCK');
  });

  it('prevents overlapping driver assignments', () => {
    const driver: Driver = {
      id: 'd-1',
      referenceNumber: 'DRV-00001',
      branchId: 'br-erode',
      name: 'Suresh',
      contact: '',
      email: '',
      city: 'Erode',
      employmentType: 'Company Employee',
      supportedCategoryIds: ['cat-suv'],
      experienceDescription: '5y',
      preferredAreas: [],
      shift: 'Morning',
      paymentModel: 'per_km',
      paymentRatePaise: 300,
      emergencyContactPlaceholder: '',
      status: 'Available',
      createdAt: '',
      updatedAt: '',
      createdBy: '',
      updatedBy: '',
      revision: 1,
    };
    const conflicts = validateAssignment({
      booking: baseBooking,
      driver,
      startDateTime: '2026-12-25T09:00:00.000Z',
      endDateTime: '2026-12-25T11:00:00.000Z',
      existingAssignments: [
        {
          id: 'a-other',
          referenceNumber: 'ASN-1',
          branchId: 'br-erode',
          bookingId: 'bk-other',
          bookingRef: 'BK-2026-00099',
          driverId: 'd-1',
          startDateTime: '2026-12-25T10:00:00.000Z',
          endDateTime: '2026-12-25T13:00:00.000Z',
          pickupCity: 'Erode',
          dropCity: 'Coimbatore',
          status: 'Assigned',
          createdAt: '',
          updatedAt: '',
          createdBy: '',
          updatedBy: '',
          revision: 1,
        },
      ],
      maintenanceRecords: [],
      leaveRequests: [],
    });
    expect(conflicts.some((c) => c.code === 'DRIVER_OVERLAP')).toBe(true);
  });
});

describe('Financial, Odometer & Fuel Calculations', () => {
  it('computes odometer distance and rejects negative delta', () => {
    expect(calculateOdometerDistance(12000, 12185)).toBe(185);
    expect(() => calculateOdometerDistance(12000, 11900)).toThrow();
  });

  it('computes trip duration in minutes', () => {
    expect(calculateTripDurationMinutes('2026-12-25T09:00:00Z', '2026-12-25T11:30:00Z')).toBe(150);
  });

  it('computes invoice totals and partial balance accurately', () => {
    const res = calculateInvoiceTotals(
      [{ quantity: 1, unitPricePaise: 200000, discountPaise: 20000 }],
      5,
      100000
    );
    expect(res.subtotalPaise).toBe(200000);
    expect(res.taxPaise).toBe(9000);
    expect(res.totalPaise).toBe(189000);
    expect(res.outstandingPaise).toBe(89000);
  });

  it('computes net driver payable and cash handover variance', () => {
    expect(calculateNetDriverPayable({ earningsPaise: 150000, reimbursementsPaise: 20000, advancesAllocatedPaise: 50000, deductionsPaise: 0 })).toBe(120000);
    const ch = calculateCashHandover({ collectedAmountPaise: 100000, approvedExpenseAdjPaise: 10000, handedOverPaise: 85000 });
    expect(ch.expectedHandoverPaise).toBe(90000);
    expect(ch.variancePaise).toBe(-5000);
  });

  it('computes full-tank fuel efficiency ignoring partial fills', () => {
    const eff = calculateFullTankEfficiency([
      { id: '1', fullTank: true, odometerKm: 10000, quantityLiters: 40 } as any,
      { id: '2', fullTank: false, odometerKm: 10200, quantityLiters: 10 } as any,
      { id: '3', fullTank: true, odometerKm: 10600, quantityLiters: 30 } as any,
    ]);
    expect(eff).toBe(20);
  });

  it('calculates fleet utilization percentage', () => {
    expect(calculateFleetUtilization(50, 20)).toBe(40);
  });

  it('rejects invalid backup payloads', () => {
    expect(validateBackupPayload(null).valid).toBe(false);
    expect(validateBackupPayload({ schemaVersion: 99, tables: {} }).valid).toBe(false);
  });

  it('checks role permissions correctly', () => {
    expect(hasPermission('super_admin', 'manage_settings')).toBe(true);
    expect(hasPermission('driver', 'manage_settings')).toBe(false);
  });
});
