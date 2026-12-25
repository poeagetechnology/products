import { addDays, addHours, format, subDays } from 'date-fns';
import { db } from '@/database/db';
import { calculateFare } from '@/domain/calculations/fareEngine';
import type {
  AdditionalChargeRule,
  AppNotification,
  AppSettings,
  AppUser,
  Assignment,
  AttendanceRecord,
  Booking,
  Branch,
  CashHandover,
  CompanyProfile,
  CorporateAccount,
  CorporateContract,
  Coupon,
  Customer,
  CustomerEnquiry,
  CustomerFeedback,
  DocumentRecord,
  Driver,
  DriverSettlement,
  Employee,
  Expense,
  FareEstimate,
  FuelRecord,
  Invoice,
  LeaveRequest,
  LocalRentalPackage,
  MaintenanceRecord,
  OdometerRecord,
  Payment,
  PayrollRecord,
  Refund,
  RouteRecord,
  ServiceLocation,
  ServiceType,
  SupportTicket,
  Tariff,
  Trip,
  TripItinerary,
  TripSheet,
  Vehicle,
  VehicleCategory,
  Vendor,
  VendorSettlement,
} from '@/types/models';

const NOW = new Date();
const YEAR = NOW.getFullYear();

function seededRand(seed: number) {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const pick = <T,>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length)];
const pad = (n: number, len = 5) => String(n).padStart(len, '0');
const isoDay = (d: Date) => format(d, 'yyyy-MM-dd');

const FIRST_NAMES = [
  'Aravind', 'Karthik', 'Suresh', 'Murugan', 'Vignesh', 'Praveen', 'Senthil', 'Ramesh',
  'Balaji', 'Dinesh', 'Ganesh', 'Harish', 'Saravanan', 'Manoj', 'Deepak', 'Naveen',
  'Priya', 'Kavitha', 'Meena', 'Divya', 'Lakshmi', 'Anitha', 'Revathi', 'Deepa',
  'Nithya', 'Shanthi', 'Swathi', 'Pavithra', 'Janani', 'Suganya', 'Ramya', 'Sowmya',
  'Vetrivel', 'Thirumalai', 'Elango', 'Selvam', 'Kamaraj', 'Bharathi', 'Arjun', 'Vikram',
];

const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Natarajan', 'Ramasamy', 'Shanmugam', 'Palani', 'Sundaram',
  'Venkatesh', 'Rajendran', 'Gopal', 'Murugesan', 'Periyasamy', 'Selvaraj', 'Durairaj',
  'Kannan', 'Thangavel', 'Chelliah', 'Sivakumar', 'Mohan', 'Narayanan',
];

const TN_CITIES: Array<{ city: string; district: string; state: string; cat: ServiceLocation['category'] }> = [
  { city: 'Erode', district: 'Erode', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Salem', district: 'Salem', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Coimbatore', district: 'Coimbatore', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Chennai', district: 'Chennai', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Madurai', district: 'Madurai', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Kanchipuram', district: 'Kanchipuram', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Vellore', district: 'Vellore', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Hosur', district: 'Krishnagiri', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Krishnagiri', district: 'Krishnagiri', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Dharmapuri', district: 'Dharmapuri', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Tiruvannamalai', district: 'Tiruvannamalai', state: 'Tamil Nadu', cat: 'Tourist Spot' },
  { city: 'Villupuram', district: 'Villupuram', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Cuddalore', district: 'Cuddalore', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Puducherry', district: 'Puducherry', state: 'Puducherry', cat: 'Interstate' },
  { city: 'Namakkal', district: 'Namakkal', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Tiruchengode', district: 'Namakkal', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Gobichettipalayam', district: 'Erode', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Perundurai', district: 'Erode', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Bhavani', district: 'Erode', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Sivagiri', district: 'Erode', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Karur', district: 'Karur', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Tiruppur', district: 'Tiruppur', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Dindigul', district: 'Dindigul', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Theni', district: 'Theni', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Tiruchirappalli', district: 'Tiruchirappalli', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Thanjavur', district: 'Thanjavur', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Tirunelveli', district: 'Tirunelveli', state: 'Tamil Nadu', cat: 'City' },
  { city: 'Kanyakumari', district: 'Kanyakumari', state: 'Tamil Nadu', cat: 'Tourist Spot' },
  { city: 'Ooty', district: 'Nilgiris', state: 'Tamil Nadu', cat: 'Tourist Spot' },
  { city: 'Kodaikanal', district: 'Dindigul', state: 'Tamil Nadu', cat: 'Tourist Spot' },
  { city: 'Rameswaram', district: 'Ramanathapuram', state: 'Tamil Nadu', cat: 'Tourist Spot' },
  { city: 'Chennai Airport', district: 'Chennai', state: 'Tamil Nadu', cat: 'Airport' },
  { city: 'Coimbatore Airport', district: 'Coimbatore', state: 'Tamil Nadu', cat: 'Airport' },
  { city: 'Madurai Airport', district: 'Madurai', state: 'Tamil Nadu', cat: 'Airport' },
  { city: 'Trichy Airport', district: 'Tiruchirappalli', state: 'Tamil Nadu', cat: 'Airport' },
  { city: 'Erode Junction', district: 'Erode', state: 'Tamil Nadu', cat: 'Railway Station' },
  { city: 'Salem Junction', district: 'Salem', state: 'Tamil Nadu', cat: 'Railway Station' },
  { city: 'Chennai Central', district: 'Chennai', state: 'Tamil Nadu', cat: 'Railway Station' },
  { city: 'Bengaluru', district: 'Bengaluru Urban', state: 'Karnataka', cat: 'Interstate' },
  { city: 'Mysuru', district: 'Mysuru', state: 'Karnataka', cat: 'Interstate' },
  { city: 'Kochi', district: 'Ernakulam', state: 'Kerala', cat: 'Interstate' },
  { city: 'Palakkad', district: 'Palakkad', state: 'Kerala', cat: 'Interstate' },
];

const CORE_ROUTES: Array<[string, string, number, number, number, number, boolean]> = [
  ['Chennai', 'Salem', 345, 360, 45000, 0, true],
  ['Chennai', 'Coimbatore', 505, 510, 65000, 0, true],
  ['Chennai', 'Madurai', 462, 465, 58000, 0, true],
  ['Salem', 'Erode', 66, 85, 11000, 0, true],
  ['Erode', 'Coimbatore', 100, 120, 14000, 0, true],
  ['Erode', 'Ooty', 142, 230, 8500, 0, true],
  ['Salem', 'Bengaluru', 208, 255, 29500, 45000, true],
  ['Coimbatore', 'Madurai', 214, 240, 26000, 0, true],
  ['Theni', 'Chennai', 525, 540, 61000, 0, true],
  ['Madurai', 'Rameswaram', 173, 210, 18000, 0, true],
  ['Tiruchirappalli', 'Chennai', 332, 345, 42000, 0, true],
  ['Chennai Airport', 'Vellore', 138, 175, 19500, 0, true],
  ['Erode', 'Chennai', 395, 415, 52000, 0, false],
  ['Erode', 'Madurai', 195, 225, 24000, 0, false],
  ['Erode', 'Bengaluru', 274, 320, 39000, 45000, false],
  ['Coimbatore', 'Ooty', 86, 170, 0, 0, false],
  ['Coimbatore', 'Kochi', 188, 245, 26000, 50000, false],
  ['Coimbatore Airport', 'Erode', 95, 115, 14000, 0, false],
  ['Madurai', 'Kodaikanal', 118, 190, 9000, 0, false],
  ['Madurai', 'Kanyakumari', 245, 260, 29000, 0, false],
  ['Salem', 'Coimbatore', 168, 195, 24000, 0, false],
  ['Salem', 'Tiruchirappalli', 142, 165, 17500, 0, false],
  ['Chennai', 'Puducherry', 155, 180, 18000, 35000, false],
  ['Chennai', 'Kanchipuram', 72, 95, 9500, 0, false],
  ['Chennai', 'Tiruvannamalai', 195, 230, 19000, 0, false],
  ['Erode', 'Tiruppur', 56, 75, 7500, 0, false],
  ['Erode', 'Karur', 68, 85, 9000, 0, false],
  ['Erode', 'Namakkal', 55, 70, 6500, 0, false],
  ['Erode', 'Gobichettipalayam', 38, 55, 0, 0, false],
  ['Erode', 'Perundurai', 22, 35, 0, 0, false],
  ['Tiruchirappalli', 'Thanjavur', 58, 70, 8000, 0, false],
  ['Madurai', 'Tirunelveli', 162, 175, 22000, 0, false],
  ['Hosur', 'Bengaluru', 42, 70, 7500, 40000, false],
  ['Coimbatore', 'Palakkad', 55, 85, 8500, 40000, false],
  ['Coimbatore', 'Mysuru', 202, 290, 14000, 45000, false],
  ['Erode Junction', 'Salem Junction', 68, 90, 11000, 0, false],
];

export async function seedDatabaseIfNeeded(): Promise<boolean> {
  const existingBranches = await db.branches.count();
  if (existingBranches > 0) return false;
  await seedDatabase();
  return true;
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase();
}

export async function seedDatabase(): Promise<void> {
  const r = seededRand(20261221);
  const ts = NOW.toISOString();

  const companyProfile: CompanyProfile = {
    id: 'default',
    companyName: 'Poeage Cabs & Fleet Services — Demo',
    companyType: 'Multi-City Taxi, Outstation & Corporate Fleet Operator',
    address: 'No. 48, Perundurai Road, Near Collectorate (Demo Address)',
    city: 'Erode',
    district: 'Erode',
    state: 'Tamil Nadu',
    pinCode: '638011',
    contact: '+91 98XXX XXXXX',
    email: 'operations@poeagecabs-demo.example.com',
    invoiceDisplayName: 'Poeage Cabs & Fleet Services — Demo',
    gstPlaceholder: '33XXXXX0000X1Z5 (Demo)',
    updatedAt: ts,
  };

  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'Erode HQ',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: 'Perundurai Road, Erode (Demo)',
      contact: '+91 424-2XX-XXXX',
      workingHours: '24 × 7 Dispatch Operations',
      active: true,
      isPrimary: true,
    },
    {
      id: 'br-salem',
      code: 'SLM',
      name: 'Salem Branch',
      city: 'Salem',
      state: 'Tamil Nadu',
      address: 'Five Roads, Salem (Demo)',
      contact: '+91 427-2XX-XXXX',
      workingHours: '06:00 AM – 11:00 PM',
      active: true,
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Coimbatore Branch',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: 'Avinashi Road, Coimbatore (Demo)',
      contact: '+91 422-2XX-XXXX',
      workingHours: '24 × 7 Dispatch Operations',
      active: true,
    },
    {
      id: 'br-chn',
      code: 'CHN',
      name: 'Chennai Branch',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: 'Guindy Industrial Area, Chennai (Demo)',
      contact: '+91 44-2XXX-XXXX',
      workingHours: '24 × 7 Dispatch Operations',
      active: true,
    },
    {
      id: 'br-mdu',
      code: 'MDU',
      name: 'Madurai Branch',
      city: 'Madurai',
      state: 'Tamil Nadu',
      address: 'KK Nagar, Madurai (Demo)',
      contact: '+91 452-2XX-XXXX',
      workingHours: '06:00 AM – 11:00 PM',
      active: true,
    },
  ];

  const users: AppUser[] = [
    { id: 'u-1', name: 'Karthik Rajendran', email: 'admin@poeagecabs-demo.example.com', roleId: 'super_admin', branchId: 'br-erode', active: true, department: 'Administration' },
    { id: 'u-2', name: 'Senthil Kumar', email: 'owner@poeagecabs-demo.example.com', roleId: 'company_owner', branchId: 'br-erode', active: true, department: 'Administration' },
    { id: 'u-3', name: 'Priya Natarajan', email: 'dispatch@poeagecabs-demo.example.com', roleId: 'dispatcher', branchId: 'br-erode', active: true, department: 'Dispatch' },
    { id: 'u-4', name: 'Murugan Selvam', email: 'fleet@poeagecabs-demo.example.com', roleId: 'fleet_manager', branchId: 'br-cbe', active: true, department: 'Fleet' },
    { id: 'u-5', name: 'Kavitha Mohan', email: 'accounts@poeagecabs-demo.example.com', roleId: 'accountant', branchId: 'br-erode', active: true, department: 'Finance' },
  ];

  const vehicleCategories: VehicleCategory[] = [
    { id: 'cat-hatch', code: 'HATCH', name: 'Hatchback', description: 'Swift / Celerio or Similar', seatingCapacity: 4, luggageDescription: '2 small bags', acLabel: 'A/C', defaultOneWayRatePaise: 1200, defaultRoundTripRatePaise: 1100, driverAllowancePerDayPaise: 40000, minDailyKm: 250, active: true, displayOrder: 1 },
    { id: 'cat-sedan', code: 'SEDAN', name: 'Sedan', description: 'Dzire / Etios or Similar', seatingCapacity: 4, luggageDescription: '2–3 medium bags', acLabel: 'A/C', defaultOneWayRatePaise: 1400, defaultRoundTripRatePaise: 1300, driverAllowancePerDayPaise: 40000, minDailyKm: 250, active: true, displayOrder: 2 },
    { id: 'cat-suv', code: 'SUV', name: 'SUV', description: 'Ertiga / XL6 or Similar', seatingCapacity: 6, luggageDescription: '3–4 medium bags', acLabel: 'A/C', defaultOneWayRatePaise: 1800, defaultRoundTripRatePaise: 1700, driverAllowancePerDayPaise: 50000, minDailyKm: 250, active: true, displayOrder: 3 },
    { id: 'cat-mpv', code: 'MPV', name: 'Premium SUV / MPV', description: 'Innova Crysta or Similar', seatingCapacity: 6, luggageDescription: '4–5 bags', acLabel: 'Dual A/C', defaultOneWayRatePaise: 2200, defaultRoundTripRatePaise: 2000, driverAllowancePerDayPaise: 55000, minDailyKm: 250, active: true, displayOrder: 4 },
    { id: 'cat-van', code: 'VAN', name: 'Premium Van', description: 'Urbania-Type Executive Van', seatingCapacity: 8, luggageDescription: '6–8 bags', acLabel: 'A/C', defaultOneWayRatePaise: 2600, defaultRoundTripRatePaise: 2400, driverAllowancePerDayPaise: 65000, minDailyKm: 250, active: true, displayOrder: 5 },
    { id: 'cat-tt12', code: 'TT12', name: 'Tempo Traveller', description: '12-Seater Traveller', seatingCapacity: 12, luggageDescription: '10 bags + carrier', acLabel: 'A/C', defaultOneWayRatePaise: 2800, defaultRoundTripRatePaise: 2600, driverAllowancePerDayPaise: 70000, minDailyKm: 300, active: true, displayOrder: 6 },
    { id: 'cat-tt17', code: 'TT17', name: 'Large Traveller', description: '17-Seater Traveller', seatingCapacity: 17, luggageDescription: '14 bags + carrier', acLabel: 'A/C', defaultOneWayRatePaise: 3200, defaultRoundTripRatePaise: 3000, driverAllowancePerDayPaise: 80000, minDailyKm: 300, active: true, displayOrder: 7 },
    { id: 'cat-mini', code: 'MINI', name: 'Mini Bus', description: '25-Seater Group Coach', seatingCapacity: 25, luggageDescription: 'Underbody bay', acLabel: 'A/C', defaultOneWayRatePaise: 4200, defaultRoundTripRatePaise: 3800, driverAllowancePerDayPaise: 100000, minDailyKm: 300, active: true, displayOrder: 8 },
    { id: 'cat-bus', code: 'BUS', name: 'Large Bus', description: '40-Seater Tourist Coach', seatingCapacity: 40, luggageDescription: 'Large luggage bay', acLabel: 'A/C', defaultOneWayRatePaise: 5800, defaultRoundTripRatePaise: 5200, driverAllowancePerDayPaise: 120000, minDailyKm: 300, active: true, displayOrder: 9 },
    { id: 'cat-slp', code: 'SLP', name: 'Sleeper Coach', description: 'A/C Sleeper Tourist Bus', seatingCapacity: 30, luggageDescription: 'Large luggage bay', acLabel: 'A/C Sleeper', defaultOneWayRatePaise: 6500, defaultRoundTripRatePaise: 6000, driverAllowancePerDayPaise: 140000, minDailyKm: 350, active: true, displayOrder: 10 },
  ];
  const allCatIds = vehicleCategories.map((c) => c.id);

  const serviceTypes: ServiceType[] = [
    { id: 'srv-oneway', code: 'OW', name: 'One-Way Trip', description: 'Point-to-point single direction outstation or intercity transfer.', fareMethod: 'distance_based', applicableCategoryIds: allCatIds, minChargePaise: 150000, includedKm: 130, includedHours: 0, cancellationFeePercent: 15, active: true, displayOrder: 1 },
    { id: 'srv-round', code: 'RT', name: 'Round Trip', description: 'Outstation return journey with daily minimum kilometers and driver allowance.', fareMethod: 'round_trip_daily', applicableCategoryIds: allCatIds, minChargePaise: 250000, includedKm: 250, includedHours: 0, cancellationFeePercent: 15, active: true, displayOrder: 2 },
    { id: 'srv-local', code: 'LHR', name: 'Local Hourly Rental', description: 'City rental packages (4h/40km, 6h/60km, 8h/80km, 12h/120km).', fareMethod: 'hourly_package', applicableCategoryIds: allCatIds.slice(0, 6), minChargePaise: 100000, includedKm: 80, includedHours: 8, cancellationFeePercent: 10, active: true, displayOrder: 3 },
    { id: 'srv-air-pick', code: 'AP', name: 'Airport Pickup', description: 'Scheduled airport arrival transfer with configured waiting allowance.', fareMethod: 'fixed_route', applicableCategoryIds: allCatIds.slice(0, 6), minChargePaise: 85000, includedKm: 35, includedHours: 2, cancellationFeePercent: 20, active: true, displayOrder: 4 },
    { id: 'srv-air-drop', code: 'AD', name: 'Airport Drop', description: 'Scheduled airport departure transfer at fixed or distance-based fare.', fareMethod: 'fixed_route', applicableCategoryIds: allCatIds.slice(0, 6), minChargePaise: 85000, includedKm: 35, includedHours: 2, cancellationFeePercent: 20, active: true, displayOrder: 5 },
    { id: 'srv-out', code: 'OUT', name: 'Outstation Trip', description: 'Long-distance highway travel billed by recorded kilometers.', fareMethod: 'distance_based', applicableCategoryIds: allCatIds, minChargePaise: 220000, includedKm: 150, includedHours: 0, cancellationFeePercent: 15, active: true, displayOrder: 6 },
    { id: 'srv-multi', code: 'MC', name: 'Multi-City Trip', description: 'Multi-day itinerary covering multiple cities with overnight halts.', fareMethod: 'multi_city', applicableCategoryIds: allCatIds, minChargePaise: 450000, includedKm: 250, includedHours: 0, cancellationFeePercent: 20, active: true, displayOrder: 7 },
    { id: 'srv-corp', code: 'CORP', name: 'Corporate Transportation', description: 'Contracted employee commute, executive travel, and monthly billing.', fareMethod: 'corporate_contract', applicableCategoryIds: allCatIds.slice(0, 7), minChargePaise: 120000, includedKm: 100, includedHours: 8, cancellationFeePercent: 10, active: true, displayOrder: 8 },
    { id: 'srv-rail', code: 'RLY', name: 'Railway Station Transfer', description: 'Pickup or drop connecting to configured railway junction stations.', fareMethod: 'fixed_route', applicableCategoryIds: allCatIds.slice(0, 5), minChargePaise: 55000, includedKm: 20, includedHours: 1.5, cancellationFeePercent: 10, active: true, displayOrder: 9 },
    { id: 'srv-pilgrim', code: 'PLG', name: 'Pilgrimage Travel', description: 'Temple tour and spiritual destination packages across Tamil Nadu.', fareMethod: 'round_trip_daily', applicableCategoryIds: allCatIds, minChargePaise: 300000, includedKm: 250, includedHours: 0, cancellationFeePercent: 15, active: true, displayOrder: 10 },
    { id: 'srv-group', code: 'GRP', name: 'Group Transportation', description: 'Travellers, mini buses, and coaches for events and group outings.', fareMethod: 'round_trip_daily', applicableCategoryIds: allCatIds.slice(5), minChargePaise: 650000, includedKm: 300, includedHours: 0, cancellationFeePercent: 25, active: true, displayOrder: 11 },
    { id: 'srv-monthly', code: 'MCR', name: 'Monthly Contract Rental', description: 'Dedicated monthly vehicle and driver deployment agreement.', fareMethod: 'corporate_contract', applicableCategoryIds: allCatIds.slice(0, 8), minChargePaise: 3500000, includedKm: 2500, includedHours: 240, cancellationFeePercent: 10, active: true, displayOrder: 12 },
  ];

  const allBranchIds = branches.map((b) => b.id);
  const allServiceIds = serviceTypes.map((s) => s.id);

  const serviceLocations: ServiceLocation[] = TN_CITIES.map((c, idx) => ({
    id: `loc-${idx + 1}`,
    code: `LOC-${pad(idx + 1, 3)}`,
    city: c.city,
    district: c.district,
    state: c.state,
    category: c.cat,
    pickupEnabled: true,
    dropEnabled: true,
    branchIds: allBranchIds,
    serviceTypeIds: allServiceIds,
    active: true,
  }));

  const routes: RouteRecord[] = CORE_ROUTES.map(([origin, dest, dist, dur, toll, permit, popular], idx) => ({
    id: `rt-${idx + 1}`,
    code: `RT-${pad(idx + 1, 3)}`,
    origin,
    destination: dest,
    distanceKm: dist,
    estimatedDurationMinutes: dur,
    intermediateCities: [],
    tollEstimatePaise: toll,
    permitEstimatePaise: permit,
    minFarePaise: Math.round(Math.max(dist, 80) * 1100),
    allowReverse: true,
    applicableCategoryIds: allCatIds,
    isPopular: popular,
    notes: 'Fictional demonstration static route.',
    active: true,
    sourceLabel: 'Static route — Demo',
  }));

  // Tariffs
  const tariffs: Tariff[] = [];
  let tIdx = 1;
  for (const cat of vehicleCategories) {
    tariffs.push({
      id: `trf-${tIdx++}`,
      code: `TRF-OW-${cat.code}`,
      name: `${cat.name} One-Way Standard`,
      serviceTypeId: 'srv-oneway',
      vehicleCategoryId: cat.id,
      effectiveFrom: `${YEAR}-01-01`,
      pricingMethod: 'distance_based',
      perKmRatePaise: cat.defaultOneWayRatePaise,
      fixedFarePaise: 0,
      minBillableKm: 130,
      minFarePaise: Math.round(130 * cat.defaultOneWayRatePaise),
      minDailyKm: cat.minDailyKm,
      driverAllowancePaise: cat.driverAllowancePerDayPaise,
      extraKmRatePaise: cat.defaultOneWayRatePaise,
      extraHourRatePaise: 15000,
      nightChargePaise: 30000,
      taxRatePercent: 5,
      active: true,
    });
    tariffs.push({
      id: `trf-${tIdx++}`,
      code: `TRF-RT-${cat.code}`,
      name: `${cat.name} Round Trip Standard`,
      serviceTypeId: 'srv-round',
      vehicleCategoryId: cat.id,
      effectiveFrom: `${YEAR}-01-01`,
      pricingMethod: 'round_trip_daily',
      perKmRatePaise: cat.defaultRoundTripRatePaise,
      fixedFarePaise: 0,
      minBillableKm: cat.minDailyKm,
      minFarePaise: Math.round(cat.minDailyKm * cat.defaultRoundTripRatePaise),
      minDailyKm: cat.minDailyKm,
      driverAllowancePaise: cat.driverAllowancePerDayPaise,
      extraKmRatePaise: cat.defaultRoundTripRatePaise,
      extraHourRatePaise: 15000,
      nightChargePaise: 30000,
      taxRatePercent: 5,
      active: true,
    });
  }

  const rentalPackages: LocalRentalPackage[] = [
    { id: 'pkg-4-40-sed', code: '4H40-SED', name: '4 Hours / 40 km — Sedan', vehicleCategoryId: 'cat-sedan', includedHours: 4, includedKm: 40, packageFarePaise: 110000, extraKmRatePaise: 1400, extraHourRatePaise: 15000, active: true },
    { id: 'pkg-6-60-sed', code: '6H60-SED', name: '6 Hours / 60 km — Sedan', vehicleCategoryId: 'cat-sedan', includedHours: 6, includedKm: 60, packageFarePaise: 155000, extraKmRatePaise: 1400, extraHourRatePaise: 15000, active: true },
    { id: 'pkg-8-80-sed', code: '8H80-SED', name: '8 Hours / 80 km — Sedan', vehicleCategoryId: 'cat-sedan', includedHours: 8, includedKm: 80, packageFarePaise: 200000, extraKmRatePaise: 1400, extraHourRatePaise: 15000, active: true },
    { id: 'pkg-12-120-sed', code: '12H120-SED', name: '12 Hours / 120 km — Sedan', vehicleCategoryId: 'cat-sedan', includedHours: 12, includedKm: 120, packageFarePaise: 280000, extraKmRatePaise: 1400, extraHourRatePaise: 15000, active: true },
    { id: 'pkg-8-80-suv', code: '8H80-SUV', name: '8 Hours / 80 km — SUV', vehicleCategoryId: 'cat-suv', includedHours: 8, includedKm: 80, packageFarePaise: 260000, extraKmRatePaise: 1800, extraHourRatePaise: 20000, active: true },
    { id: 'pkg-8-80-mpv', code: '8H80-MPV', name: '8 Hours / 80 km — Innova Crysta', vehicleCategoryId: 'cat-mpv', includedHours: 8, includedKm: 80, packageFarePaise: 320000, extraKmRatePaise: 2200, extraHourRatePaise: 25000, active: true },
  ];

  const additionalCharges: AdditionalChargeRule[] = [
    { id: 'ac-toll', code: 'TOLL', name: 'Highway Toll (Estimated / Actual)', basis: 'fixed', amountPaise: 0, requiresApproval: false, active: true },
    { id: 'ac-park', code: 'PARK', name: 'Parking Charges', basis: 'fixed', amountPaise: 10000, requiresApproval: false, active: true },
    { id: 'ac-permit', code: 'PRMT', name: 'Interstate Permit Estimate', basis: 'fixed', amountPaise: 45000, requiresApproval: true, active: true },
    { id: 'ac-night', code: 'NGHT', name: 'Night Driving Allowance (10 PM – 5 AM)', basis: 'fixed', amountPaise: 30000, requiresApproval: false, active: true },
    { id: 'ac-wait', code: 'WAIT', name: 'Waiting Charge (beyond grace period)', basis: 'per_hour', amountPaise: 15000, requiresApproval: false, active: true },
    { id: 'ac-stop', code: 'STOP', name: 'Additional Intermediate Stop', basis: 'fixed', amountPaise: 20000, requiresApproval: false, active: true },
    { id: 'ac-clean', code: 'CLN', name: 'Cleaning Fee — Demo', basis: 'fixed', amountPaise: 25000, requiresApproval: true, active: true },
  ];

  const coupons: Coupon[] = [
    { id: 'cpn-1', code: 'PoeageDEMO10', description: '10% off up to ₹500 on bookings above ₹2,000 (Demo)', discountType: 'percentage', value: 10, maxDiscountPaise: 50000, minBookingValuePaise: 200000, validFrom: `${YEAR}-01-01`, validTo: `${YEAR + 1}-12-31`, usageLimit: 500, usedCount: 42, active: true },
    { id: 'cpn-2', code: 'AIRPORT250', description: 'Flat ₹250 off on Airport Transfers (Demo)', discountType: 'fixed', value: 25000, maxDiscountPaise: 25000, minBookingValuePaise: 120000, validFrom: `${YEAR}-01-01`, validTo: `${YEAR + 1}-12-31`, usageLimit: 200, usedCount: 19, active: true },
    { id: 'cpn-3', code: 'CORPFLEET5', description: '5% off Corporate Outstation Trips (Demo)', discountType: 'percentage', value: 5, maxDiscountPaise: 100000, minBookingValuePaise: 300000, validFrom: `${YEAR}-01-01`, validTo: `${YEAR + 1}-12-31`, usageLimit: 1000, usedCount: 108, active: true },
  ];

  // Vendors (16)
  const vendorNames = [
    'Kongu Fleet Associates — Demo', 'Cauvery Motors & Travels — Demo', 'Nilgiri Cab Partners — Demo',
    'Cheran Highway Fleet — Demo', 'Pallava Executive Cars — Demo', 'Vaigai Tourist Carriers — Demo',
    'Kovai Ride Solutions — Demo', 'Bharathi Travels Partner — Demo', 'Marutham Fleet Hub — Demo',
    'Vellore Express Partners — Demo', 'Dakshina Coach Lines — Demo', 'Starline Cab Aggregators — Demo',
    'Noyyal Mobility Group — Demo', 'Thamirabarani Travels — Demo', 'Hosur Tech Commute — Demo',
    'Madras City Transfers — Demo',
  ];
  const vendors: Vendor[] = vendorNames.map((name, i) => {
    const br = branches[i % branches.length];
    return {
      id: `vnd-${i + 1}`,
      referenceNumber: `VND-${pad(i + 1)}`,
      branchId: br.id,
      companyName: name,
      contactPerson: `${pick(FIRST_NAMES, r)} ${pick(LAST_NAMES, r)}`,
      contact: '+91 97XXX XXXXX',
      email: `vendor${i + 1}@example.com`,
      city: br.city,
      serviceLocations: [br.city, 'Chennai', 'Coimbatore'],
      supportedCategoryIds: allCatIds.slice(0, 4 + (i % 6)),
      settlementModel: pick(['fixed', 'per_km', 'percentage', 'fixed_plus_extras'], r),
      commissionPercent: 10 + (i % 6),
      ratePaise: 1200 + (i % 4) * 200,
      paymentTermsDays: pick([7, 15, 30], r),
      status: i === 15 ? 'Inactive' : 'Active',
      notes: 'Fictional fleet partner record for demonstration.',
      createdAt: subDays(NOW, 120 - i * 3).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Corporate accounts (15)
  const corpNames = [
    'Kongu Textiles Pvt Ltd — Demo', 'Kovai Precision Engineering — Demo', 'Erode Agro Exports — Demo',
    'Cauvery Healthcare Systems — Demo', 'Salem Steel Fabricators — Demo', 'Madras SoftTech Labs — Demo',
    'Madurai Heritage Hotels — Demo', 'Tiruppur Apparel Corp — Demo', 'Hosur Auto Components — Demo',
    'Vellore Institute Services — Demo', 'Trichy Energy Solutions — Demo', 'Coimbatore IT Park Ops — Demo',
    'Chennai Port Logistics — Demo', 'Nilgiri Tea Estates — Demo', 'Karur Home Furnishings — Demo',
  ];
  const corporateAccounts: CorporateAccount[] = corpNames.map((name, i) => {
    const br = branches[i % branches.length];
    return {
      id: `corp-${i + 1}`,
      referenceNumber: `CORP-${pad(i + 1)}`,
      branchId: br.id,
      companyName: name,
      contactPerson: `${pick(FIRST_NAMES, r)} ${pick(LAST_NAMES, r)}`,
      contact: '+91 96XXX XXXXX',
      email: `corp${i + 1}@example.com`,
      city: br.city,
      accountManager: pick(['Karthik Rajendran', 'Priya Natarajan', 'Kavitha Mohan'], r),
      creditLimitPaise: (200000 + (i % 5) * 100000) * 100,
      billingCycle: pick(['Monthly', 'Fortnightly', 'Per-Trip'], r),
      paymentTermsDays: pick([15, 30, 45], r),
      status: 'Active',
      notes: 'Fictional corporate client account.',
      createdAt: subDays(NOW, 180 - i * 4).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  const corporateContracts: CorporateContract[] = corporateAccounts.slice(0, 12).map((corp, i) => ({
    id: `cc-${i + 1}`,
    referenceNumber: `CTR-${YEAR}-${pad(i + 1)}`,
    branchId: corp.branchId,
    corporateAccountId: corp.id,
    contractType: pick([
      'Employee Pickup and Drop',
      'Monthly Vehicle Rental',
      'Executive Transportation',
      'Airport Transfer Contract',
      'Corporate Outstation Contract',
      'Per-Trip Corporate Rate',
    ], r),
    startDate: isoDay(subDays(NOW, 90)),
    endDate: isoDay(addDays(NOW, 275)),
    monthlyIncludedTrips: 20 + (i % 4) * 10,
    monthlyIncludedKm: 2000 + (i % 4) * 500,
    fixedMonthlyPaise: (45000 + (i % 4) * 15000) * 100,
    perKmRatePaise: 1300 + (i % 3) * 200,
    perTripRatePaise: 180000 + (i % 3) * 40000,
    extraKmRatePaise: 1500,
    billingCycle: corp.billingCycle,
    status: 'Active',
    createdAt: subDays(NOW, 90).toISOString(),
    updatedAt: ts,
    createdBy: 'Karthik Rajendran',
    updatedBy: 'Karthik Rajendran',
    revision: 1,
  }));

  // Customers (160 interconnected fictional records)
  const customers: Customer[] = Array.from({ length: 160 }, (_, i) => {
    const br = branches[i % branches.length];
    const isCorp = i < 20;
    const corp = isCorp ? corporateAccounts[i % corporateAccounts.length] : undefined;
    const fname = FIRST_NAMES[i % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    return {
      id: `cus-${i + 1}`,
      referenceNumber: `CUS-${pad(i + 1, 6)}`,
      branchId: br.id,
      name: `${fname} ${lname}`,
      contact: `+91 98XXX XX${pad(100 + (i % 899), 3)}`,
      email: `customer${i + 1}@example.com`,
      city: br.city,
      district: br.city,
      state: 'Tamil Nadu',
      preferredLanguage: pick(['Tamil', 'English', 'Tamil / English'], r),
      preferredCategoryId: pick(allCatIds.slice(0, 6), r),
      category: isCorp
        ? 'Corporate Customer'
        : pick(['Individual', 'Family', 'Repeat Customer', 'Travel Agent', 'Hotel Partner', 'Group Travel Organizer'], r),
      corporateAccountId: corp?.id,
      status: i === 159 ? 'Archived' : 'Active',
      notes: isCorp ? `Linked to ${corp?.companyName}` : undefined,
      createdAt: subDays(NOW, 200 - Math.floor(i * 1.1)).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Drivers (60)
  const driverStatuses: Driver['status'][] = [
    'Available', 'Available', 'Available', 'Available',
    'Reserved', 'Assigned', 'On Trip', 'Off Duty', 'On Leave', 'Inactive',
  ];
  const drivers: Driver[] = Array.from({ length: 60 }, (_, i) => {
    const br = branches[i % branches.length];
    const isVendor = i >= 42;
    const vendor = isVendor ? vendors[i % (vendors.length - 1)] : undefined;
    const empType: Driver['employmentType'] = isVendor
      ? 'Vendor Driver'
      : i < 24
        ? 'Company Employee'
        : i < 34
          ? 'Contract Driver'
          : 'Independent Partner';
    const paymentModel: Driver['paymentModel'] =
      empType === 'Company Employee'
        ? 'salaried_incentive'
        : empType === 'Contract Driver'
          ? 'per_km'
          : empType === 'Independent Partner'
            ? 'percentage'
            : 'fixed_trip';
    const paymentRatePaise =
      paymentModel === 'per_km'
        ? 300
        : paymentModel === 'percentage'
          ? 2000 // 20%
          : paymentModel === 'fixed_trip'
            ? 80000
            : 45000;
    const fname = FIRST_NAMES[(i + 5) % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 3 + 2) % LAST_NAMES.length];
    return {
      id: `drv-${i + 1}`,
      referenceNumber: `DRV-${pad(i + 1)}`,
      branchId: br.id,
      name: `${fname} ${lname}`,
      contact: `+91 94XXX XX${pad(200 + (i % 799), 3)}`,
      email: `driver${i + 1}@example.com`,
      city: br.city,
      employmentType: empType,
      vendorId: vendor?.id,
      supportedCategoryIds: allCatIds.slice(0, 4 + (i % 5)),
      preferredCategoryId: allCatIds[i % 4],
      experienceDescription: `${3 + (i % 12)} years driving experience (Demo)`,
      preferredAreas: [br.city, 'Outstation', 'Airport'],
      shift: pick(['Morning', 'Evening', 'Night', 'Flexible'], r),
      paymentModel,
      paymentRatePaise,
      emergencyContactPlaceholder: '+91 90XXX XXXXX (Demo)',
      status: i < 5 ? 'Available' : driverStatuses[i % driverStatuses.length],
      ratingAvg: Math.round((4.1 + r() * 0.9) * 10) / 10,
      createdAt: subDays(NOW, 300 - i * 3).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Vehicles (50)
  const makeModels: Record<string, Array<[string, string]>> = {
    'cat-hatch': [['Maruti', 'Swift'], ['Hyundai', 'i10 Nios']],
    'cat-sedan': [['Maruti', 'Dzire'], ['Toyota', 'Etios'], ['Hyundai', 'Aura']],
    'cat-suv': [['Maruti', 'Ertiga'], ['Kia', 'Carens']],
    'cat-mpv': [['Toyota', 'Innova Crysta'], ['Toyota', 'Innova Hycross']],
    'cat-van': [['Force', 'Urbania']],
    'cat-tt12': [['Force', 'Tempo Traveller 12S']],
    'cat-tt17': [['Force', 'Tempo Traveller 17S']],
    'cat-mini': [['BharatBenz', 'Mini Coach 25S']],
    'cat-bus': [['Ashok Leyland', 'Tourist Coach 40S']],
    'cat-slp': [['Volvo', 'A/C Sleeper Demo']],
  };
  const branchPlates: Record<string, string> = {
    'br-erode': 'TN-33',
    'br-salem': 'TN-30',
    'br-cbe': 'TN-37',
    'br-chn': 'TN-01',
    'br-mdu': 'TN-58',
  };
  const vehStatuses: Vehicle['status'][] = [
    'Available', 'Available', 'Available', 'Available',
    'Reserved', 'Assigned', 'On Trip', 'Maintenance', 'Inactive',
  ];
  const vehicles: Vehicle[] = Array.from({ length: 50 }, (_, i) => {
    const br = branches[i % branches.length];
    const cat = i < 30 ? vehicleCategories[i % 4] : vehicleCategories[i % vehicleCategories.length];
    const [make, model] = pick(makeModels[cat.id] ?? [['Maruti', 'Dzire']], r);
    const isVendor = i >= 35;
    const vendor = isVendor ? vendors[i % (vendors.length - 1)] : undefined;
    const assignedDrv = drivers[i % drivers.length];
    return {
      id: `veh-${i + 1}`,
      referenceNumber: `VEH-${pad(i + 1)}`,
      fleetId: `POEAGE-FL-${pad(i + 1, 3)}`,
      vehicleIdentifier: `${branchPlates[br.id]}-DM-${pad(1000 + i * 17, 4)}`,
      branchId: br.id,
      categoryId: cat.id,
      make,
      model,
      year: 2021 + (i % 5),
      seatingCapacity: cat.seatingCapacity,
      fuelType: cat.id === 'cat-hatch' ? 'Petrol' : pick(['Diesel', 'Diesel', 'CNG', 'Hybrid'], r),
      acLabel: cat.acLabel,
      ownershipType: isVendor
        ? 'Vendor Vehicle'
        : i < 25
          ? 'Company Owned'
          : i < 31
            ? 'Leased Vehicle'
            : 'Contracted Vehicle',
      vendorId: vendor?.id,
      currentOdometerKm: 18500 + i * 2450,
      operatingCostPerKmPaise: 650 + (i % 4) * 150,
      purchaseDate: isoDay(subDays(NOW, 400 + i * 10)),
      currentDriverId: assignedDrv?.id,
      status: i < 5 ? 'Available' : vehStatuses[i % vehStatuses.length],
      notes: 'Fictional demonstration vehicle identifier.',
      createdAt: subDays(NOW, 320 - i * 4).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Documents (drivers + vehicles)
  const documents: DocumentRecord[] = [];
  let docSeq = 1;
  vehicles.slice(0, 20).forEach((v, i) => {
    const due = i % 5 === 0 ? addDays(NOW, 12) : i % 7 === 0 ? subDays(NOW, 4) : addDays(NOW, 180 + i * 5);
    const status: DocumentRecord['status'] =
      due < NOW ? 'Renewal Due' : due < addDays(NOW, 30) ? 'Approaching Renewal' : 'Recorded — Demo';
    documents.push({
      id: `doc-${docSeq}`,
      referenceNumber: `DOC-${pad(docSeq++)}`,
      branchId: v.branchId,
      entityType: 'vehicle',
      entityId: v.id,
      entityName: `${v.vehicleIdentifier} (${v.make} ${v.model})`,
      category: pick(['Registration Status Placeholder', 'Insurance Status Placeholder', 'Permit Status Placeholder', 'Fitness Record Placeholder'], r),
      fictionalRef: `DEMO-V-${pad(i + 1, 4)}`,
      dateRecorded: isoDay(subDays(NOW, 120)),
      renewalDueDate: isoDay(due),
      status,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Murugan Selvam',
      updatedBy: 'Murugan Selvam',
      revision: 1,
    });
  });
  drivers.slice(0, 20).forEach((d, i) => {
    const due = i % 6 === 0 ? addDays(NOW, 14) : i % 8 === 0 ? subDays(NOW, 2) : addDays(NOW, 220 + i * 4);
    const status: DocumentRecord['status'] =
      due < NOW ? 'Renewal Due' : due < addDays(NOW, 30) ? 'Approaching Renewal' : 'Recorded — Demo';
    documents.push({
      id: `doc-${docSeq}`,
      referenceNumber: `DOC-${pad(docSeq++)}`,
      branchId: d.branchId,
      entityType: 'driver',
      entityId: d.id,
      entityName: `${d.name} (${d.referenceNumber})`,
      category: pick(['Driving License Status Placeholder', 'Identity Documentation Placeholder', 'Employment Agreement Record'], r),
      fictionalRef: `DEMO-D-${pad(i + 1, 4)}`,
      dateRecorded: isoDay(subDays(NOW, 150)),
      renewalDueDate: isoDay(due),
      status,
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    });
  });

  // Enquiries (40)
  const enqStatuses: CustomerEnquiry['status'][] = [
    'New', 'Contacted', 'Fare Estimate Prepared', 'Awaiting Confirmation', 'Converted to Booking', 'Lost',
  ];
  const enquiries: CustomerEnquiry[] = Array.from({ length: 40 }, (_, i) => {
    const cus = customers[i % customers.length];
    const rt = routes[i % routes.length];
    const cat = vehicleCategories[i % 5];
    const srv = serviceTypes[i % 6];
    return {
      id: `enq-${i + 1}`,
      referenceNumber: `ENQ-${YEAR}-${pad(i + 1)}`,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      contact: cus.contact,
      pickupCity: rt.origin,
      dropCity: rt.destination,
      serviceTypeId: srv.id,
      travelDate: isoDay(addDays(NOW, (i % 15) - 3)),
      vehicleCategoryId: cat.id,
      passengers: 1 + (i % Math.min(cat.seatingCapacity, 6)),
      budgetPaise: (2500 + (i % 8) * 750) * 100,
      assignedExecutive: pick(['Priya Natarajan', 'Karthik Rajendran', 'Kavitha Mohan'], r),
      source: pick(['Phone Enquiry — Demo', 'WhatsApp Enquiry — Demo', 'Website Enquiry — Demo', 'Walk-in', 'Existing Customer', 'Corporate Client', 'Referral'], r),
      followUpDate: isoDay(addDays(NOW, i % 5)),
      status: enqStatuses[i % enqStatuses.length],
      notes: 'Fictional customer enquiry for demonstration.',
      createdAt: subDays(NOW, 20 - (i % 18)).toISOString(),
      updatedAt: ts,
      createdBy: 'Priya Natarajan',
      updatedBy: 'Priya Natarajan',
      revision: 1,
    };
  });

  // Bookings, Assignments, Trips, TripSheets, Invoices, Payments, Settlements
  const bookings: Booking[] = [];
  const assignments: Assignment[] = [];
  const trips: Trip[] = [];
  const tripSheets: TripSheet[] = [];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const driverSettlements: DriverSettlement[] = [];
  const vendorSettlements: VendorSettlement[] = [];
  const cashHandovers: CashHandover[] = [];
  const refunds: Refund[] = [];
  const odometerRecords: OdometerRecord[] = [];
  const fareEstimates: FareEstimate[] = [];

  const totalBookings = 180;
  let invSeq = 1;
  let paySeq = 1;
  let dsSeq = 1;
  let vsSeq = 1;
  let chSeq = 1;
  let refSeq = 1;
  let odoSeq = 1;

  for (let i = 0; i < totalBookings; i++) {
    const cus = customers[i % customers.length];
    const rt = routes[i % routes.length];
    const srv = serviceTypes[i % 8];
    const cat = vehicleCategories[i % 6];
    const drv = drivers[i % 45];
    const veh = vehicles[i % 40];
    const isVendorTrip = i % 5 === 0;
    const vnd = isVendorTrip ? vendors[i % (vendors.length - 1)] : undefined;

    const rentalDays = srv.id === 'srv-round' || srv.id === 'srv-multi' ? 1 + (i % 3) : 1;
    const breakdown = calculateFare({
      serviceType: srv,
      category: cat,
      route: rt,
      estimatedKm: srv.id === 'srv-round' ? rt.distanceKm * 2 : rt.distanceKm,
      estimatedHours: Math.max(2, Math.round(rt.estimatedDurationMinutes / 60)),
      rentalDays,
      parkingEstimatePaise: i % 3 === 0 ? 10000 : 0,
      applyNightCharge: i % 7 === 0,
      sourceLabel: `Static route (${rt.code})`,
    });

    // Distribute lifecycle realistically around NOW
    let status: Booking['status'];
    let pickupDt: Date;
    if (i < 105) {
      status = i < 85 ? 'Closed' : 'Trip Completed';
      pickupDt = addHours(subDays(NOW, 1 + (i % 55)), 7 + (i % 10));
    } else if (i < 118) {
      status = 'Trip Started';
      pickupDt = addHours(NOW, -(i % 4));
    } else if (i < 138) {
      status = 'Pending Assignment';
      pickupDt = addHours(NOW, 2 + (i % 72));
    } else if (i < 160) {
      status = i % 2 === 0 ? 'Confirmed' : 'Assigned';
      pickupDt = addHours(NOW, 4 + (i % 240));
    } else {
      status = i < 176 ? 'Cancelled' : 'Billing Pending';
      pickupDt = addHours(subDays(NOW, (i % 15) + 1), 9);
    }

    const endDt = addHours(pickupDt, Math.max(2, Math.round((rt.estimatedDurationMinutes * rentalDays) / 60)));
    const bRef = `BK-${YEAR}-${pad(i + 1)}`;
    const bId = `bk-${i + 1}`;
    const hasAssignment =
      status === 'Closed' ||
      status === 'Trip Completed' ||
      status === 'Trip Started' ||
      status === 'Assigned' ||
      status === 'Billing Pending';

    const booking: Booking = {
      id: bId,
      referenceNumber: bRef,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      customerContact: cus.contact,
      corporateAccountId: cus.corporateAccountId,
      serviceTypeId: srv.id,
      serviceTypeName: srv.name,
      pickupCity: rt.origin,
      pickupAddress: `${rt.origin} Main Point (Demo Address)`,
      dropCity: rt.destination,
      dropAddress: `${rt.destination} Drop Point (Demo Address)`,
      stops: rt.intermediateCities,
      pickupDateTime: pickupDt.toISOString(),
      returnDateTime: srv.id === 'srv-round' ? endDt.toISOString() : undefined,
      estimatedDurationMinutes: rt.estimatedDurationMinutes * rentalDays,
      rentalDays,
      passengers: 1 + (i % Math.min(cat.seatingCapacity, 5)),
      vehicleCategoryId: cat.id,
      vehicleCategoryName: cat.name,
      acPreference: 'A/C',
      routeId: rt.id,
      estimatedKm: breakdown.estimatedKm,
      tariffSnapshot: breakdown,
      estimatedFarePaise: breakdown.totalPaise,
      advanceRequiredPaise: Math.round(breakdown.totalPaise * 0.25),
      advancePaidPaise: status !== 'Cancelled' && status !== 'Pending Assignment' ? Math.round(breakdown.totalPaise * 0.25) : 0,
      paymentMethodPreference: pick(['Cash — Demo', 'UPI — Simulated', 'Card — Simulated', 'Bank Transfer — Simulated', 'Corporate Credit'], r),
      billingArrangement: cus.corporateAccountId ? 'Corporate Credit' : 'Pay After Trip',
      source: pick(['Phone Enquiry — Demo', 'WhatsApp Enquiry — Demo', 'Website Enquiry — Demo', 'Walk-in', 'Existing Customer'], r),
      bookingExecutive: pick(['Priya Natarajan', 'Karthik Rajendran', 'Kavitha Mohan'], r),
      priority: i % 11 === 0 ? 'VIP — Demo' : i % 5 === 0 ? 'High' : 'Standard',
      assignedDriverId: hasAssignment ? drv.id : undefined,
      assignedDriverName: hasAssignment ? drv.name : undefined,
      assignedVehicleId: hasAssignment ? veh.id : undefined,
      assignedVehicleIdentifier: hasAssignment ? veh.vehicleIdentifier : undefined,
      assignedVendorId: hasAssignment && vnd ? vnd.id : undefined,
      assignedVendorName: hasAssignment && vnd ? vnd.companyName : undefined,
      status,
      notes: 'Fictional demonstration booking.',
      isException: i === 112 || i === 124,
      exceptionReason: i === 112 ? 'Delayed pickup coordination — Demo' : i === 124 ? 'Driver reassignment pending' : undefined,
      history: [
        {
          id: `bh-${i}-1`,
          timestamp: subDays(pickupDt, 1).toISOString(),
          actor: 'Priya Natarajan',
          action: 'Booking Created',
          note: `Booking ${bRef} created for ${rt.origin} → ${rt.destination}.`,
        },
      ],
      createdAt: subDays(pickupDt, 1).toISOString(),
      updatedAt: ts,
      createdBy: 'Priya Natarajan',
      updatedBy: 'Priya Natarajan',
      revision: 1,
    };

    if (hasAssignment) {
      const asnId = `asn-${i + 1}`;
      assignments.push({
        id: asnId,
        referenceNumber: `ASN-${YEAR}-${pad(i + 1)}`,
        branchId: booking.branchId,
        bookingId: bId,
        bookingRef: bRef,
        driverId: drv.id,
        driverName: drv.name,
        vehicleId: veh.id,
        vehicleIdentifier: veh.vehicleIdentifier,
        vendorId: vnd?.id,
        vendorName: vnd?.companyName,
        startDateTime: pickupDt.toISOString(),
        endDateTime: endDt.toISOString(),
        pickupCity: rt.origin,
        dropCity: rt.destination,
        agreedVendorFarePaise: vnd ? Math.round(breakdown.subtotalPaise * 0.78) : undefined,
        status:
          status === 'Closed' || status === 'Trip Completed' || status === 'Billing Pending'
            ? 'Completed'
            : status === 'Trip Started'
              ? 'In Progress'
              : 'Assigned',
        createdAt: booking.createdAt,
        updatedAt: ts,
        createdBy: 'Priya Natarajan',
        updatedBy: 'Priya Natarajan',
        revision: 1,
      });

      const tId = `trip-${i + 1}`;
      const tRef = `TRIP-${YEAR}-${pad(i + 1)}`;
      booking.tripId = tId;

      const isDone = status === 'Closed' || status === 'Trip Completed' || status === 'Billing Pending';
      const startOdo = veh.currentOdometerKm - 1500 + i * 12;
      const actualKm = isDone ? Math.round(breakdown.estimatedKm * (0.97 + r() * 0.12)) : 0;
      const endOdo = isDone ? startOdo + actualKm : undefined;
      const finalNet = isDone ? breakdown.subtotalPaise - breakdown.discountPaise : 0;
      const finalTax = isDone ? breakdown.taxPaise : 0;
      const finalTotal = isDone ? finalNet + finalTax : 0;

      const progressStatus: Trip['progressStatus'] =
        status === 'Closed'
          ? 'Billing Completed'
          : status === 'Trip Completed'
            ? 'Trip Completed'
            : status === 'Billing Pending'
              ? 'Final Fare Pending'
              : status === 'Trip Started'
                ? 'Trip in Progress — Demo'
                : 'Driver Assigned';

      const trip: Trip = {
        id: tId,
        referenceNumber: tRef,
        branchId: booking.branchId,
        bookingId: bId,
        bookingRef: bRef,
        customerId: cus.id,
        customerName: cus.name,
        serviceTypeId: srv.id,
        serviceTypeName: srv.name,
        pickupCity: rt.origin,
        dropCity: rt.destination,
        scheduledStart: pickupDt.toISOString(),
        scheduledEnd: endDt.toISOString(),
        actualStart: isDone || status === 'Trip Started' ? pickupDt.toISOString() : undefined,
        actualEnd: isDone ? endDt.toISOString() : undefined,
        driverId: drv.id,
        driverName: drv.name,
        vehicleId: veh.id,
        vehicleIdentifier: veh.vehicleIdentifier,
        vendorId: vnd?.id,
        vendorName: vnd?.companyName,
        startOdometerKm: startOdo,
        endOdometerKm: endOdo,
        recordedDistanceKm: actualKm,
        recordedDurationMinutes: isDone ? Math.round(rt.estimatedDurationMinutes * rentalDays * (0.95 + r() * 0.15)) : 0,
        waitingMinutes: isDone && i % 4 === 0 ? 45 : 0,
        tollPaise: breakdown.tollEstimatePaise,
        parkingPaise: breakdown.parkingEstimatePaise,
        permitPaise: breakdown.permitEstimatePaise,
        otherExtraPaise: 0,
        driverAllowancePaise: breakdown.driverAllowancePaise,
        estimatedFarePaise: breakdown.totalPaise,
        finalFarePaise: finalTotal,
        finalNetFarePaise: finalNet,
        finalTaxPaise: finalTax,
        finalizedAt: isDone ? endDt.toISOString() : undefined,
        progressStatus,
        hasException: booking.isException,
        exceptionNote: booking.exceptionReason,
        statusHistory: [
          { status: 'Driver Assigned', timestamp: booking.createdAt, actor: 'Priya Natarajan' },
          ...(status === 'Trip Started' || isDone
            ? [{ status: 'Trip Started' as const, timestamp: pickupDt.toISOString(), actor: drv.name }]
            : []),
          ...(isDone
            ? [{ status: progressStatus, timestamp: endDt.toISOString(), actor: 'Karthik Rajendran' }]
            : []),
        ],
        createdAt: booking.createdAt,
        updatedAt: ts,
        createdBy: 'Priya Natarajan',
        updatedBy: 'Karthik Rajendran',
        revision: 1,
      };
      trips.push(trip);

      if (isDone) {
        tripSheets.push({
          id: `ts-${i + 1}`,
          referenceNumber: `TS-${YEAR}-${pad(i + 1)}`,
          branchId: booking.branchId,
          tripId: tId,
          tripRef: tRef,
          bookingId: bId,
          bookingRef: bRef,
          driverId: drv.id,
          driverName: drv.name,
          vehicleId: veh.id,
          vehicleIdentifier: veh.vehicleIdentifier,
          startDateTime: pickupDt.toISOString(),
          endDateTime: endDt.toISOString(),
          startOdometerKm: startOdo,
          endOdometerKm: endOdo,
          recordedDistanceKm: actualKm,
          recordedHours: Math.round((trip.recordedDurationMinutes / 60) * 10) / 10,
          waitingMinutes: trip.waitingMinutes,
          tollPaise: trip.tollPaise,
          parkingPaise: trip.parkingPaise,
          permitPaise: trip.permitPaise,
          fuelExpensePaise: 0,
          driverAllowancePaise: trip.driverAllowancePaise,
          routeSummary: `${rt.origin} → ${rt.destination}`,
          status: status === 'Closed' ? 'Verified' : 'Completed',
          createdAt: endDt.toISOString(),
          updatedAt: ts,
          createdBy: drv.name,
          updatedBy: 'Karthik Rajendran',
          revision: 1,
        });

        if (odoSeq <= 60) {
          odometerRecords.push({
            id: `odo-${odoSeq}`,
            referenceNumber: `ODO-${YEAR}-${pad(odoSeq++)}`,
            branchId: booking.branchId,
            vehicleId: veh.id,
            vehicleIdentifier: veh.vehicleIdentifier,
            tripId: tId,
            readingKm: endOdo!,
            previousReadingKm: startOdo,
            type: 'Trip End',
            recordedDate: isoDay(endDt),
            createdAt: endDt.toISOString(),
            updatedAt: ts,
            createdBy: drv.name,
            updatedBy: drv.name,
            revision: 1,
          });
        }

        // Invoice for completed/closed trips
        if (status === 'Closed' || status === 'Trip Completed') {
          const invId = `inv-${invSeq}`;
          const invRef = `INV-${YEAR}-${pad(invSeq++)}`;
          trip.invoiceId = invId;
          const isFullyPaid = status === 'Closed' && i % 6 !== 0;
          const isPartial = status === 'Closed' && i % 6 === 0;
          const paidPaise = isFullyPaid
            ? finalTotal
            : isPartial
              ? Math.round(finalTotal * 0.5)
              : 0;
          const invStatus: Invoice['status'] = isFullyPaid
            ? 'Paid'
            : isPartial
              ? 'Partially Paid'
              : endDt < subDays(NOW, 15)
                ? 'Overdue'
                : 'Issued';

          invoices.push({
            id: invId,
            referenceNumber: invRef,
            branchId: booking.branchId,
            customerId: cus.id,
            customerName: cus.name,
            bookingId: bId,
            bookingRef: bRef,
            tripId: tId,
            tripRef: tRef,
            serviceTypeName: srv.name,
            invoiceDate: isoDay(endDt),
            dueDate: isoDay(addDays(endDt, 15)),
            lines: [
              {
                id: `il-${invId}-1`,
                description: `${srv.name}: ${rt.origin} → ${rt.destination} (${actualKm} km)`,
                quantity: 1,
                unitPricePaise: breakdown.baseFarePaise,
                discountPaise: 0,
                amountPaise: breakdown.baseFarePaise,
              },
              ...(breakdown.driverAllowancePaise > 0
                ? [
                    {
                      id: `il-${invId}-2`,
                      description: `Driver Allowance (${rentalDays} day)`,
                      quantity: 1,
                      unitPricePaise: breakdown.driverAllowancePaise,
                      discountPaise: 0,
                      amountPaise: breakdown.driverAllowancePaise,
                    },
                  ]
                : []),
              ...(breakdown.tollEstimatePaise + breakdown.parkingEstimatePaise > 0
                ? [
                    {
                      id: `il-${invId}-3`,
                      description: 'Tolls, Parking & Permits (Demo)',
                      quantity: 1,
                      unitPricePaise: breakdown.tollEstimatePaise + breakdown.parkingEstimatePaise + breakdown.permitEstimatePaise,
                      discountPaise: 0,
                      amountPaise: breakdown.tollEstimatePaise + breakdown.parkingEstimatePaise + breakdown.permitEstimatePaise,
                    },
                  ]
                : []),
            ],
            subtotalPaise: breakdown.subtotalPaise,
            discountPaise: breakdown.discountPaise,
            taxRatePercent: breakdown.taxRatePercent,
            taxPaise: finalTax,
            totalPaise: finalTotal,
            paidPaise,
            creditPaise: 0,
            outstandingPaise: Math.max(0, finalTotal - paidPaise),
            status: invStatus,
            createdAt: endDt.toISOString(),
            updatedAt: ts,
            createdBy: 'Kavitha Mohan',
            updatedBy: 'Kavitha Mohan',
            revision: 1,
          });

          if (paidPaise > 0) {
            const pId = `pay-${paySeq}`;
            const pRef = `RCT-${YEAR}-${pad(paySeq++)}`;
            const method = booking.paymentMethodPreference;
            const collectedByDriver = method === 'Cash — Demo' && i % 3 === 0;
            payments.push({
              id: pId,
              referenceNumber: pRef,
              branchId: booking.branchId,
              customerId: cus.id,
              customerName: cus.name,
              bookingId: bId,
              bookingRef: bRef,
              invoiceId: invId,
              invoiceRef: invRef,
              amountPaise: paidPaise,
              paymentDate: isoDay(addDays(endDt, i % 3)),
              method,
              collectedBy: collectedByDriver ? drv.name : 'Kavitha Mohan',
              collectedByDriverId: collectedByDriver ? drv.id : undefined,
              transactionRef: `DEMO-TXN-${pad(paySeq + 1000, 6)}`,
              status: 'Allocated',
              createdAt: addDays(endDt, i % 3).toISOString(),
              updatedAt: ts,
              createdBy: 'Kavitha Mohan',
              updatedBy: 'Kavitha Mohan',
              revision: 1,
            });

            if (collectedByDriver && chSeq <= 30) {
              const adj = i % 2 === 0 ? Math.min(30000, Math.round(paidPaise * 0.1)) : 0;
              const expected = paidPaise - adj;
              const handed = i % 4 === 0 ? 0 : expected;
              cashHandovers.push({
                id: `ch-${chSeq}`,
                referenceNumber: `CH-${YEAR}-${pad(chSeq++)}`,
                branchId: booking.branchId,
                driverId: drv.id,
                driverName: drv.name,
                tripId: tId,
                tripRef: tRef,
                paymentId: pId,
                paymentRef: pRef,
                collectedAmountPaise: paidPaise,
                approvedExpenseAdjPaise: adj,
                expectedHandoverPaise: expected,
                handedOverPaise: handed,
                variancePaise: handed - expected,
                handoverDate: isoDay(addDays(endDt, 1)),
                receivedBy: 'Kavitha Mohan',
                status: handed === 0 ? 'Pending' : 'Reconciled',
                createdAt: addDays(endDt, 1).toISOString(),
                updatedAt: ts,
                createdBy: 'Kavitha Mohan',
                updatedBy: 'Kavitha Mohan',
                revision: 1,
              });
            }
          }
        }

        // Settlements (prevent double-counting vendor vs company driver)
        if (vnd && vsSeq <= 55) {
          const agreed = Math.round(finalNet * 0.78);
          const extras = trip.tollPaise + trip.parkingPaise;
          const comm = Math.round((agreed * vnd.commissionPercent) / 100);
          const net = agreed + extras - comm;
          const paid = vsSeq % 3 === 0 ? 0 : net;
          vendorSettlements.push({
            id: `vs-${vsSeq}`,
            referenceNumber: `VS-${YEAR}-${pad(vsSeq++)}`,
            branchId: booking.branchId,
            vendorId: vnd.id,
            vendorName: vnd.companyName,
            tripId: tId,
            tripRef: tRef,
            periodStart: isoDay(pickupDt),
            periodEnd: isoDay(endDt),
            agreedFarePaise: agreed,
            approvedExtrasPaise: extras,
            commissionDeductionPaise: comm,
            netPayablePaise: net,
            paidPaise: paid,
            status: paid === 0 ? 'Pending Review' : 'Recorded Paid — Demo',
            createdAt: endDt.toISOString(),
            updatedAt: ts,
            createdBy: 'Kavitha Mohan',
            updatedBy: 'Kavitha Mohan',
            revision: 1,
          });
        } else if (!vnd && dsSeq <= 75) {
          const earnings = Math.round(actualKm * 320) + trip.driverAllowancePaise;
          const reimb = trip.parkingPaise;
          const adv = i % 5 === 0 ? 50000 : 0;
          const net = Math.max(0, earnings + reimb - adv);
          const paid = dsSeq % 4 === 0 ? 0 : net;
          driverSettlements.push({
            id: `ds-${dsSeq}`,
            referenceNumber: `DS-${YEAR}-${pad(dsSeq++)}`,
            branchId: booking.branchId,
            driverId: drv.id,
            driverName: drv.name,
            tripId: tId,
            tripRef: tRef,
            periodStart: isoDay(pickupDt),
            periodEnd: isoDay(endDt),
            paymentModel: drv.paymentModel,
            eligibleBasePaise: finalNet,
            earningsPaise: earnings,
            reimbursementsPaise: reimb,
            advancesAllocatedPaise: adv,
            deductionsPaise: 0,
            netPayablePaise: net,
            paidPaise: paid,
            status: paid === 0 ? 'Pending Review' : 'Recorded Paid — Demo',
            createdAt: endDt.toISOString(),
            updatedAt: ts,
            createdBy: 'Kavitha Mohan',
            updatedBy: 'Kavitha Mohan',
            revision: 1,
          });
        }
      }
    } else if (status === 'Cancelled' && refSeq <= 12) {
      const paidAmt = Math.round(breakdown.totalPaise * 0.25);
      const charge = Math.round(paidAmt * 0.2);
      refunds.push({
        id: `ref-${refSeq}`,
        referenceNumber: `RFD-${YEAR}-${pad(refSeq++)}`,
        branchId: booking.branchId,
        customerId: cus.id,
        customerName: cus.name,
        bookingId: bId,
        bookingRef: bRef,
        cancellationReason: pick(['Schedule change', 'Flight rescheduled', 'Plan postponed', 'Booked alternate date'], r),
        recordedPaymentPaise: paidAmt,
        cancellationChargePaise: charge,
        refundAmountPaise: paidAmt - charge,
        requestDate: isoDay(subDays(NOW, refSeq)),
        status: refSeq % 3 === 0 ? 'Requested' : 'Recorded — Demo',
        createdAt: subDays(NOW, refSeq).toISOString(),
        updatedAt: ts,
        createdBy: 'Priya Natarajan',
        updatedBy: 'Kavitha Mohan',
        revision: 1,
      });
    }

    bookings.push(booking);

    if (i < 30) {
      fareEstimates.push({
        id: `est-${i + 1}`,
        referenceNumber: `EST-${YEAR}-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        customerName: cus.name,
        serviceTypeId: srv.id,
        vehicleCategoryId: cat.id,
        pickupLocation: rt.origin,
        dropLocation: rt.destination,
        stops: [],
        pickupDate: isoDay(addDays(NOW, i % 10)),
        pickupTime: '09:00',
        passengers: booking.passengers,
        estimatedKm: breakdown.estimatedKm,
        estimatedHours: 4,
        rentalDays,
        breakdown,
        status: i % 3 === 0 ? 'Converted' : i % 2 === 0 ? 'Sent — Demo' : 'Draft',
        createdAt: subDays(NOW, 15 - (i % 12)).toISOString(),
        updatedAt: ts,
        createdBy: 'Priya Natarajan',
        updatedBy: 'Priya Natarajan',
        revision: 1,
      });
    }
  }

  // Fuel records (65)
  const fuelRecords: FuelRecord[] = Array.from({ length: 65 }, (_, i) => {
    const veh = vehicles[i % 30];
    const drv = drivers[i % 30];
    const qty = Math.round((25 + r() * 35) * 10) / 10;
    const unit = veh.fuelType === 'Petrol' ? 10200 : veh.fuelType === 'CNG' ? 8600 : 9400;
    return {
      id: `fuel-${i + 1}`,
      referenceNumber: `FUEL-${YEAR}-${pad(i + 1)}`,
      branchId: veh.branchId,
      vehicleId: veh.id,
      vehicleIdentifier: veh.vehicleIdentifier,
      driverId: drv.id,
      driverName: drv.name,
      fuelDate: isoDay(subDays(NOW, i % 60)),
      fuelType: veh.fuelType === 'Hybrid' ? 'Petrol' : veh.fuelType,
      quantityLiters: qty,
      unitPricePaise: unit,
      totalAmountPaise: Math.round(qty * unit),
      odometerKm: veh.currentOdometerKm - (i % 8) * 380,
      fullTank: i % 2 === 0,
      stationPlaceholder: `${veh.branchId === 'br-erode' ? 'Erode' : 'Highway'} Fuel Station (Demo)`,
      receiptRef: `RCPT-F-${pad(i + 1, 4)}`,
      createdAt: subDays(NOW, i % 60).toISOString(),
      updatedAt: ts,
      createdBy: 'Murugan Selvam',
      updatedBy: 'Murugan Selvam',
      revision: 1,
    };
  });

  // Maintenance records (32)
  const mntCats: MaintenanceRecord['category'][] = [
    'Routine Service', 'Engine Service', 'Tyre Replacement', 'Brake Service',
    'Electrical Work', 'Air Conditioning', 'Battery Replacement', 'General Repair',
  ];
  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 32 }, (_, i) => {
    const veh = vehicles[i % 32];
    const isActive = i < 6;
    const start = isActive ? subDays(NOW, 1 + (i % 2)) : subDays(NOW, 10 + i * 2);
    const end = isActive ? addDays(NOW, 2 + (i % 3)) : addDays(start, 2);
    const cost = (2800 + (i % 8) * 1400) * 100;
    return {
      id: `mnt-${i + 1}`,
      referenceNumber: `MNT-${YEAR}-${pad(i + 1)}`,
      branchId: veh.branchId,
      vehicleId: veh.id,
      vehicleIdentifier: veh.vehicleIdentifier,
      category: mntCats[i % mntCats.length],
      issueDescription: `${mntCats[i % mntCats.length]} scheduled for ${veh.make} ${veh.model} (Demo)`,
      odometerKm: veh.currentOdometerKm - (isActive ? 0 : 1200 + i * 150),
      workshopName: pick(['Kongu Auto Care (Demo)', 'Highway Motors Service (Demo)', 'Metro Fleet Workshop (Demo)'], r),
      startDate: isoDay(start),
      expectedCompletionDate: isoDay(end),
      completedDate: isActive ? undefined : isoDay(end),
      estimatedCostPaise: cost,
      finalCostPaise: isActive ? 0 : Math.round(cost * (0.95 + r() * 0.12)),
      blockVehicle: isActive,
      status: isActive ? (i % 2 === 0 ? 'In Progress' : 'Scheduled') : 'Completed',
      createdAt: start.toISOString(),
      updatedAt: ts,
      createdBy: 'Murugan Selvam',
      updatedBy: 'Murugan Selvam',
      revision: 1,
    };
  });

  // Multi-city itineraries (8)
  const itineraries: TripItinerary[] = Array.from({ length: 8 }, (_, i) => {
    const cus = customers[i];
    const start = addDays(NOW, 3 + i * 4);
    const segs = [
      { id: `seg-${i}-1`, order: 1, date: isoDay(start), startCity: 'Erode', destinationCity: 'Ooty', intermediateStops: 'Mettupalayam', distanceKm: 142, durationMinutes: 230, overnightLocation: 'Ooty' },
      { id: `seg-${i}-2`, order: 2, date: isoDay(addDays(start, 1)), startCity: 'Ooty', destinationCity: 'Mysuru', intermediateStops: 'Bandipur', distanceKm: 126, durationMinutes: 210, overnightLocation: 'Mysuru' },
      { id: `seg-${i}-3`, order: 3, date: isoDay(addDays(start, 2)), startCity: 'Mysuru', destinationCity: 'Erode', intermediateStops: 'Sathyamangalam', distanceKm: 238, durationMinutes: 310 },
    ];
    const totalKm = segs.reduce((s, x) => s + x.distanceKm, 0);
    return {
      id: `itin-${i + 1}`,
      referenceNumber: `ITIN-${YEAR}-${pad(i + 1)}`,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      startingCity: 'Erode',
      startDate: isoDay(start),
      endDate: isoDay(addDays(start, 2)),
      vehicleCategoryId: i % 2 === 0 ? 'cat-mpv' : 'cat-suv',
      driverId: drivers[i].id,
      plannedDays: 3,
      totalDistanceKm: totalKm,
      estimatedFarePaise: Math.max(totalKm, 750) * 1900 + 3 * 55000,
      segments: segs,
      status: i < 4 ? 'Confirmed' : 'Draft',
      notes: 'Fictional multi-city hill-station demo itinerary.',
      createdAt: ts,
      updatedAt: ts,
      createdBy: 'Priya Natarajan',
      updatedBy: 'Priya Natarajan',
      revision: 1,
    };
  });

  // Expenses (60)
  const expCats: Expense['category'][] = [
    'Fuel', 'Toll', 'Parking', 'Driver Allowance', 'Vehicle Maintenance',
    'Office Rent', 'Salaries', 'Marketing', 'Communication', 'Other Operating Expenses',
  ];
  const expenses: Expense[] = Array.from({ length: 60 }, (_, i) => {
    const scope: Expense['scope'] = i < 30 ? 'Trip' : 'General';
    const cat = scope === 'Trip' ? expCats[i % 4] : expCats[4 + (i % 6)];
    return {
      id: `exp-${i + 1}`,
      referenceNumber: `EXP-${YEAR}-${pad(i + 1)}`,
      branchId: branches[i % branches.length].id,
      scope,
      category: cat,
      tripId: scope === 'Trip' && trips[i] ? trips[i].id : undefined,
      expenseDate: isoDay(subDays(NOW, i % 45)),
      amountPaise: (scope === 'Trip' ? 350 + (i % 8) * 180 : 4500 + (i % 6) * 3200) * 100,
      paymentMethod: pick(['Cash — Demo', 'UPI — Simulated', 'Bank Transfer — Simulated'], r),
      receiptRef: `EXP-R-${pad(i + 1, 4)}`,
      status: i % 6 === 0 ? 'Pending Approval' : i % 5 === 0 ? 'Approved' : 'Paid',
      notes: 'Fictional expense record for demonstration.',
      createdAt: subDays(NOW, i % 45).toISOString(),
      updatedAt: ts,
      createdBy: 'Kavitha Mohan',
      updatedBy: 'Kavitha Mohan',
      revision: 1,
    };
  });

  // Support tickets (24)
  const tktCats: SupportTicket['category'][] = [
    'Booking Modification', 'Driver Reassignment', 'Pickup Coordination',
    'Fare Clarification', 'Payment Query', 'General Customer Complaint', 'Lost Item',
  ];
  const supportTickets: SupportTicket[] = Array.from({ length: 24 }, (_, i) => {
    const bk = bookings[i % bookings.length];
    return {
      id: `tkt-${i + 1}`,
      referenceNumber: `TKT-${YEAR}-${pad(i + 1)}`,
      branchId: bk.branchId,
      customerId: bk.customerId,
      customerName: bk.customerName,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      category: tktCats[i % tktCats.length],
      description: `Demo support query regarding ${bk.referenceNumber} (${bk.pickupCity} → ${bk.dropCity}).`,
      assignedEmployee: pick(['Priya Natarajan', 'Karthik Rajendran', 'Kavitha Mohan'], r),
      priority: pick(['Low', 'Medium', 'High', 'Urgent'], r),
      dueDate: isoDay(addDays(NOW, (i % 5) - 1)),
      status: i < 8 ? 'Open' : i < 14 ? 'In Progress' : 'Resolved',
      createdAt: subDays(NOW, i % 14).toISOString(),
      updatedAt: ts,
      createdBy: 'Priya Natarajan',
      updatedBy: 'Priya Natarajan',
      revision: 1,
    };
  });

  // Employees (28)
  const depts: Employee['department'][] = [
    'Booking', 'Dispatch', 'Operations', 'Fleet', 'Driver Coordination',
    'Vendor Management', 'Finance', 'Customer Support', 'Administration',
  ];
  const employees: Employee[] = Array.from({ length: 28 }, (_, i) => {
    const br = branches[i % branches.length];
    const dept = depts[i % depts.length];
    const fname = FIRST_NAMES[(i + 11) % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 5 + 3) % LAST_NAMES.length];
    return {
      id: `emp-${i + 1}`,
      referenceNumber: `EMP-${pad(i + 1)}`,
      branchId: br.id,
      name: `${fname} ${lname}`,
      designation: i < 5 ? `${dept} Manager` : `${dept} Executive`,
      department: dept,
      employmentType: i % 8 === 0 ? 'Contract' : 'Full-Time',
      joiningDate: isoDay(subDays(NOW, 180 + i * 25)),
      contact: `+91 95XXX XX${pad(300 + i, 3)}`,
      email: `staff${i + 1}@example.com`,
      shift: pick(['General', 'Morning', 'Evening', 'Night'], r),
      basicSalaryPaise: (18000 + (i % 6) * 6000) * 100,
      allowancesPaise: (3500 + (i % 4) * 1500) * 100,
      status: 'Active',
      createdAt: subDays(NOW, 200).toISOString(),
      updatedAt: ts,
      createdBy: 'Karthik Rajendran',
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Attendance (last 7 days for employees & 12 drivers)
  const attendance: AttendanceRecord[] = [];
  for (let d = 0; d < 7; d++) {
    const dayStr = isoDay(subDays(NOW, d));
    employees.slice(0, 18).forEach((emp, i) => {
      attendance.push({
        id: `att-e-${emp.id}-${dayStr}`,
        personType: 'employee',
        personId: emp.id,
        personName: emp.name,
        branchId: emp.branchId,
        date: dayStr,
        shift: emp.shift,
        checkIn: '09:00',
        checkOut: '18:00',
        status: (i + d) % 13 === 0 ? 'Absent' : (i + d) % 9 === 0 ? 'Approved Leave' : 'Present',
      });
    });
    drivers.slice(0, 15).forEach((drv, i) => {
      attendance.push({
        id: `att-d-${drv.id}-${dayStr}`,
        personType: 'driver',
        personId: drv.id,
        personName: drv.name,
        branchId: drv.branchId,
        date: dayStr,
        shift: drv.shift,
        checkIn: '06:30',
        checkOut: '19:00',
        status: (i + d) % 11 === 0 ? 'Weekly Off' : (i + d) % 8 === 0 ? 'Approved Leave' : 'Present',
      });
    });
  }

  // Leave Requests (10)
  const leaveRequests: LeaveRequest[] = Array.from({ length: 10 }, (_, i) => {
    const isDrv = i < 5;
    const p = isDrv ? drivers[i + 20] : employees[i];
    const start = addDays(NOW, (i % 6) - 1);
    return {
      id: `lv-${i + 1}`,
      referenceNumber: `LV-${YEAR}-${pad(i + 1)}`,
      branchId: p.branchId,
      personType: isDrv ? 'driver' : 'employee',
      personId: p.id,
      personName: p.name,
      leaveType: pick(['Casual Leave', 'Sick Leave', 'Planned Leave'], r),
      startDate: isoDay(start),
      endDate: isoDay(addDays(start, 1 + (i % 2))),
      reason: 'Personal commitment (Demo)',
      reviewer: 'Karthik Rajendran',
      status: i < 4 ? 'Pending' : 'Approved',
      createdAt: subDays(NOW, 3).toISOString(),
      updatedAt: ts,
      createdBy: p.name,
      updatedBy: 'Karthik Rajendran',
      revision: 1,
    };
  });

  // Payroll (current month)
  const curMonth = format(NOW, 'yyyy-MM');
  const payrollRecords: PayrollRecord[] = employees.slice(0, 18).map((emp, i) => {
    const inc = i % 3 === 0 ? 250000 : 0;
    const ded = i % 4 === 0 ? 180000 : 0;
    const gross = emp.basicSalaryPaise + emp.allowancesPaise + inc;
    return {
      id: `pr-${i + 1}`,
      referenceNumber: `PAY-${curMonth}-${pad(i + 1, 3)}`,
      branchId: emp.branchId,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      month: curMonth,
      basicSalaryPaise: emp.basicSalaryPaise,
      allowancesPaise: emp.allowancesPaise,
      incentivesPaise: inc,
      deductionsPaise: ded,
      grossPayPaise: gross,
      netPayPaise: gross - ded,
      status: i < 12 ? 'Recorded Paid — Demo' : 'Approved',
      paidDate: i < 12 ? isoDay(subDays(NOW, 2)) : undefined,
      createdAt: subDays(NOW, 5).toISOString(),
      updatedAt: ts,
      createdBy: 'Kavitha Mohan',
      updatedBy: 'Kavitha Mohan',
      revision: 1,
    };
  });

  // Feedback (36)
  const fbCats: CustomerFeedback['category'][] = [
    'Booking Experience', 'Pickup Coordination', 'Vehicle Comfort',
    'Driver Communication', 'Trip Experience', 'Fare Transparency', 'Overall Service',
  ];
  const fbTexts = [
    'Clean vehicle and timely pickup recorded in this demo journey.',
    'Smooth highway ride and clear fare breakdown shared beforehand.',
    'Courteous driver communication during airport pickup.',
    'Comfortable Innova Crysta for our family outstation trip.',
    'Good coordination by the dispatch desk on return timing.',
  ];
  const feedback: CustomerFeedback[] = trips.slice(0, 36).map((trip, i) => ({
    id: `fb-${i + 1}`,
    referenceNumber: `FB-${YEAR}-${pad(i + 1)}`,
    branchId: trip.branchId,
    customerId: trip.customerId,
    customerName: trip.customerName,
    tripId: trip.id,
    tripRef: trip.referenceNumber,
    driverId: trip.driverId,
    driverName: trip.driverName,
    vehicleId: trip.vehicleId,
    rating: i % 9 === 0 ? 3 : i % 3 === 0 ? 4 : 5,
    category: fbCats[i % fbCats.length],
    feedbackText: `${fbTexts[i % fbTexts.length]} (Demo)`,
    reviewer: 'Priya Natarajan',
    status: i < 8 ? 'New' : 'Reviewed',
    createdAt: trip.actualEnd ?? ts,
    updatedAt: ts,
    createdBy: trip.customerName,
    updatedBy: 'Priya Natarajan',
    revision: 1,
  }));

  // Notifications
  const notifications: AppNotification[] = [
    {
      id: 'ntf-1',
      dedupeKey: 'pending-assign',
      category: 'Dispatch',
      severity: 'warning',
      title: 'Pending Driver Assignments',
      message: `${bookings.filter((b) => b.status === 'Pending Assignment').length} bookings require driver & vehicle allocation.`,
      targetRoute: '/dispatch',
      createdAt: ts,
      read: false,
      dismissed: false,
    },
    {
      id: 'ntf-2',
      dedupeKey: 'maint-active',
      category: 'Fleet',
      severity: 'info',
      title: 'Active Maintenance Blocks',
      message: `${maintenanceRecords.filter((m) => m.blockVehicle).length} vehicles are currently blocked for maintenance.`,
      targetRoute: '/maintenance',
      createdAt: subDays(NOW, 0).toISOString(),
      read: false,
      dismissed: false,
    },
    {
      id: 'ntf-3',
      dedupeKey: 'doc-renewal',
      category: 'Document',
      severity: 'danger',
      title: 'Document Renewal Reminders',
      message: `${documents.filter((d) => d.status === 'Renewal Due' || d.status === 'Approaching Renewal').length} demo document records approaching renewal.`,
      targetRoute: '/vehicle-documents',
      createdAt: subDays(NOW, 0).toISOString(),
      read: false,
      dismissed: false,
    },
    {
      id: 'ntf-4',
      dedupeKey: 'cash-pending',
      category: 'Finance',
      severity: 'warning',
      title: 'Pending Driver Cash Handover',
      message: `${cashHandovers.filter((c) => c.status === 'Pending').length} cash collection handovers awaiting reconciliation.`,
      targetRoute: '/cash-handover',
      createdAt: subDays(NOW, 0).toISOString(),
      read: false,
      dismissed: false,
    },
    {
      id: 'ntf-5',
      dedupeKey: 'open-tickets',
      category: 'Support',
      severity: 'info',
      title: 'Open Support Tickets',
      message: `${supportTickets.filter((t) => t.status === 'Open').length} help desk tickets awaiting executive response.`,
      targetRoute: '/help-desk',
      createdAt: subDays(NOW, 0).toISOString(),
      read: true,
      dismissed: false,
    },
  ];

  const settings: AppSettings = {
    id: 'default',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    distanceUnit: 'km',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
    defaultTaxRatePercent: 5,
    pickupBufferMinutes: 30,
    turnaroundBufferMinutes: 30,
    defaultAdvancePercent: 25,
    allowConflictOverride: false,
    autoGenerateNotifications: true,
    updatedAt: ts,
  };

  await db.transaction('rw', db.tables, async () => {
    await db.companyProfile.put(companyProfile);
    await db.branches.bulkPut(branches);
    await db.users.bulkPut(users);
    await db.vehicleCategories.bulkPut(vehicleCategories);
    await db.serviceTypes.bulkPut(serviceTypes);
    await db.serviceLocations.bulkPut(serviceLocations);
    await db.routes.bulkPut(routes);
    await db.tariffs.bulkPut(tariffs);
    await db.rentalPackages.bulkPut(rentalPackages);
    await db.additionalCharges.bulkPut(additionalCharges);
    await db.coupons.bulkPut(coupons);
    await db.vendors.bulkPut(vendors);
    await db.corporateAccounts.bulkPut(corporateAccounts);
    await db.corporateContracts.bulkPut(corporateContracts);
    await db.customers.bulkPut(customers);
    await db.drivers.bulkPut(drivers);
    await db.vehicles.bulkPut(vehicles);
    await db.documents.bulkPut(documents);
    await db.enquiries.bulkPut(enquiries);
    await db.fareEstimates.bulkPut(fareEstimates);
    await db.bookings.bulkPut(bookings);
    await db.assignments.bulkPut(assignments);
    await db.trips.bulkPut(trips);
    await db.tripSheets.bulkPut(tripSheets);
    await db.odometerRecords.bulkPut(odometerRecords);
    await db.fuelRecords.bulkPut(fuelRecords);
    await db.maintenanceRecords.bulkPut(maintenanceRecords);
    await db.itineraries.bulkPut(itineraries);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.refunds.bulkPut(refunds);
    await db.driverSettlements.bulkPut(driverSettlements);
    await db.vendorSettlements.bulkPut(vendorSettlements);
    await db.cashHandovers.bulkPut(cashHandovers);
    await db.expenses.bulkPut(expenses);
    await db.supportTickets.bulkPut(supportTickets);
    await db.employees.bulkPut(employees);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payrollRecords.bulkPut(payrollRecords);
    await db.feedback.bulkPut(feedback);
    await db.notifications.bulkPut(notifications);
    await db.settings.put(settings);
    await db.activityLogs.add({
      id: 'act-seed-1',
      timestamp: ts,
      branchId: 'br-erode',
      module: 'System',
      action: 'Database Initialized',
      recordRef: 'DEMO-SEED',
      actor: 'System',
      description: `Initialized ${bookings.length} bookings, ${drivers.length} drivers, ${vehicles.length} vehicles, ${customers.length} customers, and linked financial records.`,
    });
    await db.counters.bulkPut([
      { key: 'customer', prefix: 'CUS', seq: customers.length, padLength: 6 },
      { key: 'enquiry', prefix: 'ENQ', year: YEAR, seq: enquiries.length, padLength: 5 },
      { key: 'estimate', prefix: 'EST', year: YEAR, seq: fareEstimates.length, padLength: 5 },
      { key: 'booking', prefix: 'BK', year: YEAR, seq: bookings.length, padLength: 5 },
      { key: 'trip', prefix: 'TRIP', year: YEAR, seq: trips.length, padLength: 5 },
      { key: 'driver', prefix: 'DRV', seq: drivers.length, padLength: 5 },
      { key: 'vehicle', prefix: 'VEH', seq: vehicles.length, padLength: 5 },
      { key: 'vendor', prefix: 'VND', seq: vendors.length, padLength: 5 },
      { key: 'assignment', prefix: 'ASN', year: YEAR, seq: assignments.length, padLength: 5 },
      { key: 'tripSheet', prefix: 'TS', year: YEAR, seq: tripSheets.length, padLength: 5 },
      { key: 'invoice', prefix: 'INV', year: YEAR, seq: invSeq - 1, padLength: 5 },
      { key: 'payment', prefix: 'RCT', year: YEAR, seq: paySeq - 1, padLength: 5 },
      { key: 'driverSettlement', prefix: 'DS', year: YEAR, seq: dsSeq - 1, padLength: 5 },
      { key: 'vendorSettlement', prefix: 'VS', year: YEAR, seq: vsSeq - 1, padLength: 5 },
      { key: 'cashHandover', prefix: 'CH', year: YEAR, seq: chSeq - 1, padLength: 5 },
      { key: 'refund', prefix: 'RFD', year: YEAR, seq: refSeq - 1, padLength: 5 },
      { key: 'fuel', prefix: 'FUEL', year: YEAR, seq: fuelRecords.length, padLength: 5 },
      { key: 'maintenance', prefix: 'MNT', year: YEAR, seq: maintenanceRecords.length, padLength: 5 },
      { key: 'ticket', prefix: 'TKT', year: YEAR, seq: supportTickets.length, padLength: 5 },
      { key: 'employee', prefix: 'EMP', seq: employees.length, padLength: 5 },
      { key: 'expense', prefix: 'EXP', year: YEAR, seq: expenses.length, padLength: 5 },
      { key: 'document', prefix: 'DOC', seq: docSeq - 1, padLength: 5 },
      { key: 'itinerary', prefix: 'ITIN', year: YEAR, seq: itineraries.length, padLength: 5 },
      { key: 'corporate', prefix: 'CORP', seq: corporateAccounts.length, padLength: 5 },
      { key: 'leave', prefix: 'LV', year: YEAR, seq: leaveRequests.length, padLength: 5 },
      { key: 'payroll', prefix: 'PAY', seq: payrollRecords.length, padLength: 3 },
      { key: 'feedback', prefix: 'FB', year: YEAR, seq: feedback.length, padLength: 5 },
      { key: 'odometer', prefix: 'ODO', year: YEAR, seq: odoSeq - 1, padLength: 5 },
    ]);
  });
}
