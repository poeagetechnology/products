import type {
  Driver,
  DriverSettlement,
  FuelRecord,
  Invoice,
  Payment,
  Trip,
  VendorSettlement,
} from '@/types/models';
import { safePercent } from '@/utils/format';

export function calculateOdometerDistance(startKm: number, endKm: number): number {
  if (endKm < startKm) {
    throw new Error('Ending odometer reading cannot be lower than starting reading.');
  }
  return Math.round((endKm - startKm) * 10) / 10;
}

export function calculateTripDurationMinutes(startIso: string, endIso: string): number {
  const s = new Date(startIso).getTime();
  const e = new Date(endIso).getTime();
  if (Number.isNaN(s) || Number.isNaN(e)) return 0;
  if (e < s) {
    throw new Error('Trip end timestamp cannot precede start timestamp.');
  }
  return Math.round((e - s) / 60000);
}

export function calculateInvoiceTotals(
  lines: { quantity: number; unitPricePaise: number; discountPaise: number }[],
  taxRatePercent: number,
  paidPaise = 0,
  creditPaise = 0
) {
  let subtotalPaise = 0;
  let discountPaise = 0;
  for (const line of lines) {
    const raw = Math.round(line.quantity * line.unitPricePaise);
    const disc = Math.min(Math.max(0, line.discountPaise), raw);
    subtotalPaise += raw;
    discountPaise += disc;
  }
  const taxable = Math.max(0, subtotalPaise - discountPaise);
  const taxPaise = Math.round((taxable * taxRatePercent) / 100);
  const totalPaise = taxable + taxPaise;
  const outstandingPaise = Math.max(0, totalPaise - Math.max(0, paidPaise) - Math.max(0, creditPaise));
  return { subtotalPaise, discountPaise, taxPaise, totalPaise, outstandingPaise };
}

export function calculateDriverEarnings(trip: Trip, driver: Driver): number {
  if (trip.vendorId) return 0; // Vendor trips are settled via VendorSettlement
  switch (driver.paymentModel) {
    case 'fixed_trip':
      return driver.paymentRatePaise;
    case 'per_km':
      return Math.round((trip.recordedDistanceKm || 0) * driver.paymentRatePaise);
    case 'percentage':
      return Math.round(((trip.finalNetFarePaise || trip.estimatedFarePaise) * driver.paymentRatePaise) / 10000);
    case 'daily_allowance':
      return Math.max(driver.paymentRatePaise, trip.driverAllowancePaise);
    case 'salaried_incentive':
      return Math.round(((trip.recordedDistanceKm || 0) * 150) + (trip.driverAllowancePaise || 0));
    default:
      return 0;
  }
}

export function calculateNetDriverPayable(params: {
  earningsPaise: number;
  reimbursementsPaise: number;
  advancesAllocatedPaise: number;
  deductionsPaise: number;
}): number {
  return Math.max(
    0,
    params.earningsPaise +
      params.reimbursementsPaise -
      params.advancesAllocatedPaise -
      params.deductionsPaise
  );
}

export function calculateCashHandover(params: {
  collectedAmountPaise: number;
  approvedExpenseAdjPaise: number;
  handedOverPaise: number;
}) {
  const expectedHandoverPaise = Math.max(0, params.collectedAmountPaise - params.approvedExpenseAdjPaise);
  const variancePaise = params.handedOverPaise - expectedHandoverPaise;
  return { expectedHandoverPaise, variancePaise };
}

export function calculateFullTankEfficiency(records: FuelRecord[]): number | null {
  const fullFills = records
    .filter((r) => r.fullTank && r.quantityLiters > 0)
    .sort((a, b) => a.odometerKm - b.odometerKm);
  if (fullFills.length < 2) return null;
  let totalDist = 0;
  let totalLiters = 0;
  for (let i = 1; i < fullFills.length; i++) {
    const dist = fullFills[i].odometerKm - fullFills[i - 1].odometerKm;
    if (dist > 0) {
      totalDist += dist;
      totalLiters += fullFills[i].quantityLiters;
    }
  }
  if (totalLiters <= 0) return null;
  return Math.round((totalDist / totalLiters) * 100) / 100;
}

export function calculateTripProfitability(params: {
  trip: Trip;
  driverSettlements: DriverSettlement[];
  vendorSettlements: VendorSettlement[];
  directExpensesPaise: number;
}) {
  const { trip, driverSettlements, vendorSettlements, directExpensesPaise } = params;
  const revenuePaise = trip.finalNetFarePaise || trip.estimatedFarePaise;
  const isVendorTrip = !!trip.vendorId;
  const vendorCostPaise = vendorSettlements
    .filter((v) => v.tripId === trip.id && v.status !== 'Cancelled')
    .reduce((sum, v) => sum + v.netPayablePaise, 0);
  const driverCostPaise = isVendorTrip
    ? 0
    : driverSettlements
        .filter((d) => d.tripId === trip.id && d.status !== 'Cancelled')
        .reduce((sum, d) => sum + d.netPayablePaise, 0);
  const totalCostPaise = vendorCostPaise + driverCostPaise + directExpensesPaise;
  const grossProfitPaise = revenuePaise - totalCostPaise;
  const marginPercent = safePercent(grossProfitPaise, revenuePaise);
  const costComplete = isVendorTrip ? vendorCostPaise > 0 : driverCostPaise > 0;
  return {
    revenuePaise,
    driverCostPaise,
    vendorCostPaise,
    directExpensesPaise,
    totalCostPaise,
    grossProfitPaise,
    marginPercent,
    costComplete,
  };
}

export function calculateFleetUtilization(
  totalVehicles: number,
  busyVehicleCount: number
): number {
  return safePercent(busyVehicleCount, totalVehicles);
}

export function computeInvoiceStatus(invoice: Invoice, paidPaise: number): Invoice['status'] {
  if (invoice.status === 'Cancelled' || invoice.status === 'Credited') return invoice.status;
  const outstanding = Math.max(0, invoice.totalPaise - paidPaise - invoice.creditPaise);
  if (outstanding <= 0 && invoice.totalPaise > 0) return 'Paid';
  if (paidPaise > 0) return 'Partially Paid';
  if (invoice.dueDate && invoice.dueDate < new Date().toISOString().slice(0, 10) && invoice.status !== 'Draft') {
    return 'Overdue';
  }
  return invoice.status;
}

export function sumPaymentsForInvoice(payments: Payment[], invoiceId: string): number {
  return payments
    .filter((p) => p.invoiceId === invoiceId && p.status !== 'Refunded')
    .reduce((sum, p) => sum + p.amountPaise, 0);
}
