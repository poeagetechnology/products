import type {
  Assignment,
  Booking,
  Driver,
  LeaveRequest,
  MaintenanceRecord,
  Vehicle,
  Vendor,
} from '@/types/models';
import { intervalsOverlap } from '@/utils/format';

export interface AssignmentConflict {
  type: 'error' | 'warning';
  code: string;
  message: string;
}

export function validateAssignment(params: {
  booking: Booking;
  driver?: Driver;
  vehicle?: Vehicle;
  vendor?: Vendor;
  startDateTime: string;
  endDateTime: string;
  existingAssignments: Assignment[];
  maintenanceRecords: MaintenanceRecord[];
  leaveRequests: LeaveRequest[];
  bufferMinutes?: number;
}): AssignmentConflict[] {
  const conflicts: AssignmentConflict[] = [];
  const {
    booking,
    driver,
    vehicle,
    vendor,
    startDateTime,
    endDateTime,
    existingAssignments,
    maintenanceRecords,
    leaveRequests,
    bufferMinutes = 30,
  } = params;

  if (new Date(endDateTime).getTime() <= new Date(startDateTime).getTime()) {
    conflicts.push({
      type: 'error',
      code: 'INVALID_WINDOW',
      message: 'Assignment end time must be after the start time.',
    });
  }

  const activeOthers = existingAssignments.filter(
    (a) =>
      a.bookingId !== booking.id &&
      a.status !== 'Cancelled' &&
      a.status !== 'Completed'
  );

  if (driver) {
    if (driver.status === 'Inactive' || driver.status === 'Administratively Unavailable') {
      conflicts.push({
        type: 'error',
        code: 'DRIVER_INACTIVE',
        message: `Driver ${driver.name} is currently ${driver.status}.`,
      });
    }
    if (driver.status === 'On Leave') {
      conflicts.push({
        type: 'error',
        code: 'DRIVER_ON_LEAVE',
        message: `Driver ${driver.name} is marked On Leave.`,
      });
    }
    const overlapDriver = activeOthers.find(
      (a) =>
        a.driverId === driver.id &&
        intervalsOverlap(startDateTime, endDateTime, a.startDateTime, a.endDateTime, bufferMinutes)
    );
    if (overlapDriver) {
      conflicts.push({
        type: 'error',
        code: 'DRIVER_OVERLAP',
        message: `Driver ${driver.name} has an overlapping assignment (${overlapDriver.bookingRef}).`,
      });
    }
    const overlappingLeave = leaveRequests.find(
      (lr) =>
        lr.personType === 'driver' &&
        lr.personId === driver.id &&
        lr.status === 'Approved' &&
        intervalsOverlap(
          startDateTime,
          endDateTime,
          `${lr.startDate}T00:00:00.000Z`,
          `${lr.endDate}T23:59:59.000Z`
        )
    );
    if (overlappingLeave) {
      conflicts.push({
        type: 'error',
        code: 'DRIVER_APPROVED_LEAVE',
        message: `Driver ${driver.name} has approved leave (${overlappingLeave.startDate} to ${overlappingLeave.endDate}).`,
      });
    }
    if (
      driver.supportedCategoryIds.length > 0 &&
      !driver.supportedCategoryIds.includes(booking.vehicleCategoryId)
    ) {
      conflicts.push({
        type: 'warning',
        code: 'DRIVER_CATEGORY_MISMATCH',
        message: `Driver ${driver.name} does not list ${booking.vehicleCategoryName} as a preferred category.`,
      });
    }
  }

  if (vehicle) {
    if (
      vehicle.status === 'Inactive' ||
      vehicle.status === 'Retired' ||
      vehicle.status === 'Administratively Blocked'
    ) {
      conflicts.push({
        type: 'error',
        code: 'VEHICLE_INELIGIBLE',
        message: `Vehicle ${vehicle.vehicleIdentifier} is ${vehicle.status} and cannot be assigned.`,
      });
    }
    if (vehicle.status === 'Maintenance') {
      conflicts.push({
        type: 'error',
        code: 'VEHICLE_MAINTENANCE',
        message: `Vehicle ${vehicle.vehicleIdentifier} is currently under Maintenance.`,
      });
    }
    if (vehicle.seatingCapacity < booking.passengers) {
      conflicts.push({
        type: 'error',
        code: 'VEHICLE_CAPACITY',
        message: `Vehicle capacity (${vehicle.seatingCapacity}) is less than passengers (${booking.passengers}).`,
      });
    }
    if (vehicle.categoryId !== booking.vehicleCategoryId) {
      conflicts.push({
        type: 'warning',
        code: 'VEHICLE_CATEGORY_UPGRADE',
        message: `Vehicle ${vehicle.vehicleIdentifier} differs from requested category (${booking.vehicleCategoryName}).`,
      });
    }
    const overlapVehicle = activeOthers.find(
      (a) =>
        a.vehicleId === vehicle.id &&
        intervalsOverlap(startDateTime, endDateTime, a.startDateTime, a.endDateTime, bufferMinutes)
    );
    if (overlapVehicle) {
      conflicts.push({
        type: 'error',
        code: 'VEHICLE_OVERLAP',
        message: `Vehicle ${vehicle.vehicleIdentifier} has an overlapping assignment (${overlapVehicle.bookingRef}).`,
      });
    }
    const maintConflict = maintenanceRecords.find(
      (m) =>
        m.vehicleId === vehicle.id &&
        m.blockVehicle &&
        m.status !== 'Completed' &&
        m.status !== 'Closed' &&
        m.status !== 'Cancelled' &&
        intervalsOverlap(
          startDateTime,
          endDateTime,
          `${m.startDate}T00:00:00.000Z`,
          `${m.expectedCompletionDate}T23:59:59.000Z`
        )
    );
    if (maintConflict) {
      conflicts.push({
        type: 'error',
        code: 'MAINTENANCE_BLOCK',
        message: `Vehicle ${vehicle.vehicleIdentifier} has a maintenance block (${maintConflict.referenceNumber}: ${maintConflict.category}).`,
      });
    }
  }

  if (vendor && vendor.status !== 'Active') {
    conflicts.push({
      type: 'error',
      code: 'VENDOR_INACTIVE',
      message: `Vendor ${vendor.companyName} is ${vendor.status}.`,
    });
  }

  return conflicts;
}
