import type {
  Coupon,
  FareBreakdownSnapshot,
  FareCalculationMethod,
  LocalRentalPackage,
  RouteRecord,
  ServiceType,
  Tariff,
  VehicleCategory,
} from '@/types/models';

export interface FareCalculationInput {
  serviceType: ServiceType;
  category: VehicleCategory;
  tariff?: Tariff;
  route?: RouteRecord;
  rentalPackage?: LocalRentalPackage;
  estimatedKm: number;
  estimatedHours: number;
  rentalDays: number;
  tollEstimatePaise?: number;
  parkingEstimatePaise?: number;
  permitEstimatePaise?: number;
  waitingMinutes?: number;
  waitingRatePerHourPaise?: number;
  applyNightCharge?: boolean;
  otherChargePaise?: number;
  manualDiscountPaise?: number;
  coupon?: Coupon;
  taxRatePercent?: number;
  sourceLabel?: string;
}

/**
 * Pure, deterministic fare calculation engine using integer paise arithmetic.
 * Zero floating-point drift on monetary totals.
 */
export function calculateFare(input: FareCalculationInput): FareBreakdownSnapshot {
  const method: FareCalculationMethod =
    input.tariff?.pricingMethod ?? input.serviceType.fareMethod ?? 'distance_based';

  const km = Math.max(0, Math.round(input.estimatedKm * 10) / 10);
  const hours = Math.max(0, Math.round(input.estimatedHours * 10) / 10);
  const days = Math.max(1, Math.round(input.rentalDays || 1));

  const perKmRatePaise =
    input.tariff?.perKmRatePaise ??
    (method === 'round_trip_daily' || method === 'multi_city'
      ? input.category.defaultRoundTripRatePaise
      : input.category.defaultOneWayRatePaise);

  const driverAllowancePerDay =
    input.tariff?.driverAllowancePaise ?? input.category.driverAllowancePerDayPaise;

  const minDailyKm = input.tariff?.minDailyKm ?? input.category.minDailyKm ?? 250;
  const minBillableKm =
    input.tariff?.minBillableKm ?? input.serviceType.includedKm ?? 100;
  const minFarePaise = Math.max(
    input.tariff?.minFarePaise ?? 0,
    input.serviceType.minChargePaise ?? 0,
    input.route?.minFarePaise ?? 0
  );

  let billableKm = km;
  let baseFarePaise = 0;
  let packageFarePaise = 0;
  let includedKm = input.serviceType.includedKm ?? 0;
  let includedHours = input.serviceType.includedHours ?? 0;
  let extraKm = 0;
  let extraHours = 0;
  let extraKmChargePaise = 0;
  let extraHourChargePaise = 0;
  let driverAllowancePaise = 0;

  if (method === 'hourly_package' && input.rentalPackage) {
    packageFarePaise = input.rentalPackage.packageFarePaise;
    includedKm = input.rentalPackage.includedKm;
    includedHours = input.rentalPackage.includedHours;
    extraKm = Math.max(0, km - includedKm);
    extraHours = Math.max(0, hours - includedHours);
    extraKmChargePaise = Math.round(extraKm * input.rentalPackage.extraKmRatePaise);
    extraHourChargePaise = Math.round(extraHours * input.rentalPackage.extraHourRatePaise);
    baseFarePaise = packageFarePaise;
    billableKm = Math.max(km, includedKm);
  } else if (method === 'fixed_route') {
    const fixed = input.tariff?.fixedFarePaise || Math.round(km * perKmRatePaise);
    baseFarePaise = Math.max(fixed, minFarePaise);
    billableKm = km;
    driverAllowancePaise = Math.round(driverAllowancePerDay * 0.5);
  } else if (method === 'round_trip_daily' || method === 'multi_city') {
    const minTotalKm = days * minDailyKm;
    billableKm = Math.max(km, minTotalKm);
    const distanceFare = Math.round(billableKm * perKmRatePaise);
    baseFarePaise = Math.max(distanceFare, minFarePaise);
    driverAllowancePaise = Math.round(driverAllowancePerDay * days);
  } else if (method === 'corporate_contract') {
    const fixed = input.tariff?.fixedFarePaise ?? 0;
    if (fixed > 0) {
      baseFarePaise = fixed;
      includedKm = input.tariff?.minBillableKm ?? 0;
      extraKm = Math.max(0, km - includedKm);
      extraKmChargePaise = Math.round(extraKm * (input.tariff?.extraKmRatePaise ?? perKmRatePaise));
    } else {
      billableKm = Math.max(km, minBillableKm);
      baseFarePaise = Math.max(Math.round(billableKm * perKmRatePaise), minFarePaise);
    }
    driverAllowancePaise = Math.round(driverAllowancePerDay * days);
  } else {
    // distance_based (One-way / Outstation)
    billableKm = Math.max(km, minBillableKm);
    const distanceFare = Math.round(billableKm * perKmRatePaise);
    baseFarePaise = Math.max(distanceFare, minFarePaise);
    driverAllowancePaise = km > 150 ? Math.round(driverAllowancePerDay * days) : Math.round(driverAllowancePerDay * 0.6);
  }

  const tollEstimatePaise = Math.max(
    0,
    input.tollEstimatePaise ?? input.route?.tollEstimatePaise ?? 0
  );
  const parkingEstimatePaise = Math.max(0, input.parkingEstimatePaise ?? 0);
  const permitEstimatePaise = Math.max(
    0,
    input.permitEstimatePaise ?? input.route?.permitEstimatePaise ?? 0
  );
  const nightChargePaise = input.applyNightCharge
    ? Math.max(0, input.tariff?.nightChargePaise ?? 30000)
    : 0;

  const waitMins = Math.max(0, input.waitingMinutes ?? 0);
  const waitingChargePaise =
    waitMins > 0
      ? Math.round((waitMins / 60) * (input.waitingRatePerHourPaise ?? 15000))
      : 0;

  const otherChargePaise = Math.max(0, input.otherChargePaise ?? 0);

  const subtotalPaise = Math.max(
    0,
    baseFarePaise +
      extraKmChargePaise +
      extraHourChargePaise +
      driverAllowancePaise +
      tollEstimatePaise +
      parkingEstimatePaise +
      permitEstimatePaise +
      nightChargePaise +
      waitingChargePaise +
      otherChargePaise
  );

  // Discount calculation (never exceeds subtotal)
  let discountPaise = Math.max(0, input.manualDiscountPaise ?? 0);
  let couponCode: string | undefined;

  if (input.coupon && input.coupon.active) {
    const now = new Date().toISOString().slice(0, 10);
    const validDates = now >= input.coupon.validFrom && now <= input.coupon.validTo;
    const validUsage = input.coupon.usedCount < input.coupon.usageLimit;
    const validMin = subtotalPaise >= input.coupon.minBookingValuePaise;
    if (validDates && validUsage && validMin) {
      let cDisc =
        input.coupon.discountType === 'fixed'
          ? input.coupon.value
          : Math.round((subtotalPaise * input.coupon.value) / 100);
      if (input.coupon.maxDiscountPaise > 0) {
        cDisc = Math.min(cDisc, input.coupon.maxDiscountPaise);
      }
      discountPaise += cDisc;
      couponCode = input.coupon.code;
    }
  }

  discountPaise = Math.min(discountPaise, subtotalPaise);
  const netPaise = Math.max(0, subtotalPaise - discountPaise);

  const taxRatePercent = input.taxRatePercent ?? input.tariff?.taxRatePercent ?? 5;
  const taxPaise = Math.round((netPaise * taxRatePercent) / 100);
  const totalPaise = netPaise + taxPaise;

  return {
    tariffId: input.tariff?.id,
    tariffCode: input.tariff?.code,
    pricingMethod: method,
    estimatedKm: km,
    billableKm,
    rentalDays: days,
    includedKm,
    includedHours,
    extraKm,
    extraHours,
    baseFarePaise,
    packageFarePaise,
    extraKmChargePaise,
    extraHourChargePaise,
    driverAllowancePaise,
    tollEstimatePaise,
    parkingEstimatePaise,
    permitEstimatePaise,
    nightChargePaise,
    waitingChargePaise,
    otherChargePaise,
    subtotalPaise,
    discountPaise,
    couponCode,
    taxRatePercent,
    taxPaise,
    totalPaise,
    ratePerKmPaise: perKmRatePaise,
    sourceLabel:
      input.sourceLabel ??
      (input.route ? `Static route (${input.route.code})` : 'Manual distance — Demo'),
    calculatedAt: new Date().toISOString(),
  };
}

export function selectBestTariff(
  tariffs: Tariff[],
  serviceTypeId: string,
  vehicleCategoryId: string,
  routeId?: string,
  branchId?: string
): Tariff | undefined {
  const active = tariffs.filter(
    (t) =>
      t.active &&
      t.serviceTypeId === serviceTypeId &&
      t.vehicleCategoryId === vehicleCategoryId
  );
  if (active.length === 0) return undefined;

  // Precedence: Route + Branch -> Route -> Branch -> General
  const exactRouteBranch = active.find((t) => t.routeId === routeId && t.branchId === branchId && routeId && branchId);
  if (exactRouteBranch) return exactRouteBranch;
  const exactRoute = active.find((t) => t.routeId === routeId && !!routeId);
  if (exactRoute) return exactRoute;
  const exactBranch = active.find((t) => t.branchId === branchId && !!branchId);
  if (exactBranch) return exactBranch;
  return active.find((t) => !t.routeId && !t.branchId) ?? active[0];
}
