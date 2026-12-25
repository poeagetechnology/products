import { subDays, addDays, formatISO } from 'date-fns';
import { db } from '@/database/db';
import { calculateConditionAssessment, DEFAULT_INSPECTION_TEMPLATE } from '@/domain/inspection/conditionEngine';
import { calculateEmi } from '@/domain/costing/profitabilityEngine';
import { getVehicleStudioThumbnail } from '@/utils/vehicleImages';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  Branch,
  Broker,
  Buyer,
  BuyerEnquiry,
  CashCounterSession,
  CommissionRecord,
  ComparableVehicle,
  ConditionGrade,
  ConsignmentAgreement,
  CustomerComplaint,
  DeliveryRecord,
  ExpenseRecord,
  FinanceRequest,
  FollowUp,
  FuelType,
  InspectionAppointment,
  InspectionChecklistItem,
  InsuranceRecord,
  ListingRecord,
  OwnershipTransfer,
  PaymentRecord,
  PriceRevision,
  PurchaseAgreement,
  PurchaseOffer,
  Quotation,
  SalesBooking,
  SalesInvoice,
  Seller,
  SellerCategory,
  SellerEnquiry,
  SellerPayment,
  SellerSource,
  ServiceRequest,
  Staff,
  StockAudit,
  StockTransfer,
  Stockyard,
  TestDrive,
  TransmissionType,
  UserRole,
  VehicleAcquisition,
  VehicleBrandMaster,
  VehicleCategory,
  VehicleCostEntry,
  VehicleInspection,
  VehicleMovement,
  VehicleReservation,
  VehicleStatus,
  VehicleStock,
  VehicleValuation,
  WarrantyRecord,
  WorkshopJob,
  WorkshopPartner,
} from '@/types/models';

const NOW = new Date();
const isoDate = (daysAgo: number) => formatISO(subDays(NOW, daysAgo), { representation: 'date' });
const futureDate = (daysAhead: number) => formatISO(addDays(NOW, daysAhead), { representation: 'date' });

const FIRST_NAMES = [
  'Aravind', 'Karthik', 'Priya', 'Divya', 'Senthil', 'Lakshmi', 'Vignesh', 'Meenakshi',
  'Suresh', 'Anitha', 'Prakash', 'Deepa', 'Rajesh', 'Kavitha', 'Murugan', 'Revathi',
  'Bala', 'Sangeetha', 'Saravanan', 'Gayathri', 'Naveen', 'Shobha', 'Mohan', 'Vidhya',
  'Gokul', 'Nandhini', 'Harish', 'Janani', 'Dinesh', 'Subha', 'Sathish', 'Padma',
  'Manoj', 'Preethi', 'Ashok', 'Rekha', 'Ramesh', 'Bhavani', 'Kiran', 'Sowmya',
];

const LAST_NAMES = [
  'Kumar', 'Subramanian', 'Natraj', 'Krishnan', 'Rajan', 'Venkat', 'Selvam', 'Sundaram',
  'Balasubramanian', 'Muthu', 'Ganesan', 'Palanisamy', 'Shanmugam', 'Narayanan', 'Iyer',
  'Prasad', 'Mani', 'Arumugam', 'Chandran', 'Pillai',
];

const TN_CITIES = ['Erode', 'Salem', 'Coimbatore', 'Tiruppur', 'Karur', 'Namakkal', 'Pollachi', 'Hosur'];

const COLORS = [
  'Pearl White', 'Graphite Grey', 'Obsidian Black', 'Deep Teal',
  'Silver Metallic', 'Copper Bronze', 'Midnight Blue', 'Crimson Red', 'Forest Green', 'Sand Beige',
];

const SOURCES: SellerSource[] = [
  'Direct Seller', 'Customer Referral', 'Existing Customer Exchange', 'Automobile Broker',
  'Fleet Operator', 'Dealer Network', 'Consignment Enquiry', 'Demonstration Online Listing',
];

const VEHICLE_MODELS: {
  brand: string;
  model: string;
  variant: string;
  category: VehicleCategory;
  fuelType: FuelType;
  transmission: TransmissionType;
  basePrice: number;
  engineSpec: string;
  seats: number;
}[] = [
  { brand: 'Maruti', model: 'Swift', variant: 'ZXi+ AMT', category: 'Hatchback', fuelType: 'Petrol', transmission: 'AMT', basePrice: 660000, engineSpec: '1.2L K-Series', seats: 5 },
  { brand: 'Hyundai', model: 'i20', variant: 'Asta (O) IVT', category: 'Hatchback', fuelType: 'Petrol', transmission: 'CVT', basePrice: 820000, engineSpec: '1.2L Kappa', seats: 5 },
  { brand: 'Hyundai', model: 'Creta', variant: 'SX(O) Diesel', category: 'Compact SUV', fuelType: 'Diesel', transmission: 'Automatic', basePrice: 1480000, engineSpec: '1.5L CRDi', seats: 5 },
  { brand: 'Kia', model: 'Seltos', variant: 'HTX+ IVT', category: 'Compact SUV', fuelType: 'Petrol', transmission: 'CVT', basePrice: 1360000, engineSpec: '1.5L Smartstream', seats: 5 },
  { brand: 'Honda', model: 'City', variant: 'VX CVT', category: 'Sedan', fuelType: 'Petrol', transmission: 'CVT', basePrice: 1120000, engineSpec: '1.5L i-VTEC', seats: 5 },
  { brand: 'Toyota', model: 'Innova Crysta', variant: '2.4 GX', category: 'MPV', fuelType: 'Diesel', transmission: 'Manual', basePrice: 1750000, engineSpec: '2.4L GD Diesel', seats: 7 },
  { brand: 'Mahindra', model: 'XUV700', variant: 'AX7 Luxury', category: 'SUV', fuelType: 'Diesel', transmission: 'Automatic', basePrice: 2050000, engineSpec: '2.2L mHawk', seats: 7 },
  { brand: 'Tata', model: 'Nexon EV', variant: 'Empowered+ LR', category: 'Electric Vehicle', fuelType: 'Electric', transmission: 'Automatic', basePrice: 1280000, engineSpec: '40.5 kWh Battery', seats: 5 },
  { brand: 'Skoda', model: 'Octavia', variant: 'L&K 2.0 TSI', category: 'Luxury Car', fuelType: 'Petrol', transmission: 'DCT', basePrice: 2150000, engineSpec: '2.0L TSI Turbo', seats: 5 },
  { brand: 'BMW', model: '3 Series', variant: '320d Luxury Line', category: 'Luxury Car', fuelType: 'Diesel', transmission: 'Automatic', basePrice: 3250000, engineSpec: '2.0L TwinPower', seats: 5 },
  { brand: 'Mercedes-Benz', model: 'C-Class', variant: 'C200 Progressive', category: 'Luxury Car', fuelType: 'Petrol', transmission: 'Automatic', basePrice: 3850000, engineSpec: '1.5L Turbo EQ', seats: 5 },
  { brand: 'Royal Enfield', model: 'Classic 350', variant: 'Halcyon Stealth', category: 'Motorcycle', fuelType: 'Petrol', transmission: 'Manual', basePrice: 185000, engineSpec: '349cc J-Series', seats: 2 },
  { brand: 'Honda', model: 'Activa 6G', variant: 'DLX H-Smart', category: 'Scooter', fuelType: 'Petrol', transmission: 'CVT', basePrice: 72000, engineSpec: '109.5cc HET', seats: 2 },
  { brand: 'Tata', model: 'Ace Gold', variant: 'CX Flatbed', category: 'Commercial Vehicle', fuelType: 'Diesel', transmission: 'Manual', basePrice: 460000, engineSpec: '0.8L DiCOR', seats: 2 },
  { brand: 'Maruti', model: 'Ertiga', variant: 'ZXi CNG', category: 'MPV', fuelType: 'CNG', transmission: 'Manual', basePrice: 990000, engineSpec: '1.5L Smart Hybrid', seats: 7 },
  { brand: 'Toyota', model: 'Fortuner', variant: '4x2 AT', category: 'SUV', fuelType: 'Diesel', transmission: 'Automatic', basePrice: 3150000, engineSpec: '2.8L GD Turbo', seats: 7 },
  { brand: 'Volkswagen', model: 'Virtus', variant: 'GT Plus DSG', category: 'Sedan', fuelType: 'Petrol', transmission: 'DCT', basePrice: 1450000, engineSpec: '1.5L TSI EVO', seats: 5 },
  { brand: 'Tata', model: 'Punch', variant: 'Creative AMT', category: 'Compact SUV', fuelType: 'Petrol', transmission: 'AMT', basePrice: 740000, engineSpec: '1.2L Revotron', seats: 5 },
];

const WORKSHOP_NAMES = [
  ['Sri Murugan Auto Works', 'Automobile Service Workshop'],
  ['Apex Body & Paint Studio', 'Bodywork Specialist'],
  ['Velvet Shield Detailing', 'Vehicle Detailing Centre'],
  ['Kovai Custom Upholstery', 'Upholstery Workshop'],
  ['SparkLine Auto Electricals', 'Automotive Electrical Workshop'],
  ['GripPro Tyre Care', 'Tyre Service Centre'],
  ['Kongu Motors Service Hub', 'Automobile Service Workshop'],
  ['Metro Shine Ceramic Lab', 'Vehicle Detailing Centre'],
  ['Precision Dent & Refinish', 'Bodywork Specialist'],
  ['Starline AC & Electrical', 'Automotive Electrical Workshop'],
] as const;

function fullName(idx: number) {
  return `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[(idx * 3) % LAST_NAMES.length]}`;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export async function seedDatabaseIfEmpty(forceReset = false) {
  const existingCount = await db.branches.count();
  if (existingCount > 0 && !forceReset) {
    return false;
  }

  if (forceReset) {
    await Promise.all(db.tables.map((t) => t.clear()));
  }

  const settings: AppSettings = {
    id: 'default',
    companyName: 'Poeage AutoVault',
    businessTagline: 'Every Vehicle. Every Transaction. Complete Control.',
    contactEmail: 'demo@poeagetechnology.com',
    contactPhone: '+91 98400 00000 (Demo)',
    demoTaxRate: 12,
    targetGrossMarginPct: 12,
    purchaseApprovalThreshold: 800000,
    minMarginApprovalPct: 8,
    reservationDurationDays: 5,
    ageingWarningDays: 45,
    ageingCriticalDays: 75,
    stockRefPrefix: 'POEAGE-UV-',
    invoicePrefix: 'INV-Poeage-',
    currencySymbol: '₹',
    dateFormat: 'dd MMM yyyy',
  };

  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'BRD-ERD',
      name: 'Poeage AutoVault — Erode Main Showroom',
      city: 'Erode',
      address: '42 Perundurai Road, Erode, Tamil Nadu 638011 (Demo)',
      managerName: 'Senthil Subramanian',
      contactPhone: '+91 98420 11001',
      contactEmail: 'erode.demo@poeageautovault.in',
      businessHours: '09:30 AM – 08:00 PM',
      invoicePrefix: 'ERD',
      active: true,
    },
    {
      id: 'br-salem',
      code: 'BRD-SLM',
      name: 'Poeage AutoVault — Salem Pre-Owned Centre',
      city: 'Salem',
      address: '118 Omalur Main Road, Salem, Tamil Nadu 636004 (Demo)',
      managerName: 'Priya Krishnan',
      contactPhone: '+91 98420 22002',
      contactEmail: 'salem.demo@poeageautovault.in',
      businessHours: '09:30 AM – 07:30 PM',
      invoicePrefix: 'SLM',
      active: true,
    },
    {
      id: 'br-cbe',
      code: 'BRD-CBE',
      name: 'Poeage AutoVault — Coimbatore Premium Cars',
      city: 'Coimbatore',
      address: '75 Avinashi Road, Peelamedu, Coimbatore, TN 641004 (Demo)',
      managerName: 'Aravind Natraj',
      contactPhone: '+91 98420 33003',
      contactEmail: 'cbe.demo@poeageautovault.in',
      businessHours: '10:00 AM – 08:30 PM',
      invoicePrefix: 'CBE',
      active: true,
    },
  ];

  const stockyards: Stockyard[] = [
    { id: 'sy-erode-main', code: 'SY-E01', name: 'Erode Main Showroom', branchId: 'br-erode', type: 'Showroom', capacity: 36, responsibleStaffName: 'Bala Sundaram', address: 'Perundurai Rd, Erode', active: true },
    { id: 'sy-erode-refurb', code: 'SY-E02', name: 'Erode Refurbishment Yard', branchId: 'br-erode', type: 'Refurbishment Yard', capacity: 20, responsibleStaffName: 'Saravanan Mani', address: 'Thindal Ring Rd, Erode', active: true },
    { id: 'sy-salem-main', code: 'SY-S01', name: 'Salem Pre-Owned Showroom', branchId: 'br-salem', type: 'Showroom', capacity: 32, responsibleStaffName: 'Deepa Rajan', address: 'Omalur Rd, Salem', active: true },
    { id: 'sy-cbe-prem', code: 'SY-C01', name: 'Coimbatore Premium Vehicle Yard', branchId: 'br-cbe', type: 'Premium Vault', capacity: 28, responsibleStaffName: 'Gokul Prasad', address: 'Avinashi Rd, Coimbatore', active: true },
    { id: 'sy-cbe-open', code: 'SY-C02', name: 'Coimbatore Transit Stockyard', branchId: 'br-cbe', type: 'Open Stockyard', capacity: 40, responsibleStaffName: 'Dinesh Iyer', address: 'Neelambur Bypass, Coimbatore', active: true },
  ];

  const roleList: { role: UserRole; designation: string; dept: string; spec: string }[] = [
    { role: 'administrator', designation: 'System Administrator', dept: 'Administration', spec: 'Platform & Governance' },
    { role: 'business_owner', designation: 'Managing Director', dept: 'Executive', spec: 'Strategy & Profitability' },
    { role: 'showroom_manager', designation: 'Showroom Manager', dept: 'Operations', spec: 'Showroom & Team Lead' },
    { role: 'showroom_manager', designation: 'Branch Showroom Manager', dept: 'Operations', spec: 'Salem Operations' },
    { role: 'acquisition_executive', designation: 'Sr. Acquisition Executive', dept: 'Acquisition', spec: 'Direct Seller Sourcing' },
    { role: 'acquisition_executive', designation: 'Acquisition Executive', dept: 'Acquisition', spec: 'Dealer & Broker Network' },
    { role: 'acquisition_executive', designation: 'Acquisition Executive', dept: 'Acquisition', spec: 'Exchange & Fleet' },
    { role: 'vehicle_evaluator', designation: 'Lead Vehicle Evaluator', dept: 'Evaluation', spec: 'SUVs & Luxury Cars' },
    { role: 'vehicle_evaluator', designation: 'Vehicle Evaluator', dept: 'Evaluation', spec: 'Hatchbacks & Sedans' },
    { role: 'inventory_manager', designation: 'Inventory Manager', dept: 'Inventory', spec: 'Stock Audits & Yards' },
    { role: 'inventory_manager', designation: 'Stockyard Supervisor', dept: 'Inventory', spec: 'Transfers & Logistics' },
    { role: 'refurbishment_coordinator', designation: 'Refurbishment Coordinator', dept: 'Workshop', spec: 'Body & Detailing' },
    { role: 'refurbishment_coordinator', designation: 'Workshop Liaison', dept: 'Workshop', spec: 'Mechanical & Parts' },
    { role: 'sales_consultant', designation: 'Sr. Sales Consultant', dept: 'Sales', spec: 'Luxury & SUV Segment' },
    { role: 'sales_consultant', designation: 'Sales Consultant', dept: 'Sales', spec: 'Hatchbacks & Sedans' },
    { role: 'sales_consultant', designation: 'Sales Consultant', dept: 'Sales', spec: 'EV & Compact SUV' },
    { role: 'sales_consultant', designation: 'Sales Consultant', dept: 'Sales', spec: 'Commercial & MPV' },
    { role: 'documentation_executive', designation: 'Documentation Executive', dept: 'Documentation', spec: 'Transfer Coordination' },
    { role: 'documentation_executive', designation: 'Finance & Insurance Exec', dept: 'Documentation', spec: 'Loan & Policy Desk' },
    { role: 'accountant', designation: 'Senior Accountant', dept: 'Finance', spec: 'Payables & Profitability' },
  ];

  const staff: Staff[] = roleList.map((r, i) => ({
    id: `st-${String(i + 1).padStart(2, '0')}`,
    employeeId: `POEAGE-EMP-${String(101 + i)}`,
    name: fullName(i + 2),
    role: r.role,
    designation: r.designation,
    branchId: branches[i % 3].id,
    department: r.dept,
    specialisation: r.spec,
    phone: `+91 98430 ${String(10000 + i * 137).slice(0, 5)}`,
    email: `${FIRST_NAMES[(i + 2) % FIRST_NAMES.length].toLowerCase()}.${i + 1}@poeageautovault.in`,
    active: true,
  }));

  const vehicleMasters: VehicleBrandMaster[] = VEHICLE_MODELS.map((m, i) => ({
    id: `vm-${i + 1}`,
    brand: m.brand,
    model: m.model,
    variant: m.variant,
    category: m.category,
    year: 2018 + (i % 6),
    fuelType: m.fuelType,
    transmission: m.transmission,
    engineSpec: m.engineSpec,
    seatingCapacity: m.seats,
    bodyType: m.category,
    availableColors: COLORS.slice(0, 5),
    notes: 'Illustrative demonstration vehicle specification.',
  }));

  // Sellers
  const sellerCats: SellerCategory[] = [
    'Individual Owner', 'Individual Owner', 'Individual Owner', 'Fleet Owner',
    'Automobile Dealer', 'Broker', 'Corporate Seller', 'Consignment Owner',
  ];
  const sellers: Seller[] = Array.from({ length: 48 }, (_, i) => ({
    id: `sel-${String(i + 1).padStart(3, '0')}`,
    code: `SEL-${String(1001 + i)}`,
    name: fullName(i + 5),
    category: sellerCats[i % sellerCats.length],
    phone: `+91 97890 ${String(20000 + i * 421).slice(0, 5)}`,
    email: `seller${i + 1}.demo@example.in`,
    city: TN_CITIES[i % TN_CITIES.length],
    address: `${12 + i} Main Street, ${TN_CITIES[i % TN_CITIES.length]}, TN (Demo)`,
    preferredPaymentMode: i % 3 === 0 ? 'Bank Transfer' : i % 3 === 1 ? 'Cheque' : 'Mixed',
    active: true,
    createdAt: isoDate(120 - (i % 100)),
  }));

  // Buyers
  const buyers: Buyer[] = Array.from({ length: 55 }, (_, i) => {
    const model = VEHICLE_MODELS[i % VEHICLE_MODELS.length];
    return {
      id: `buy-${String(i + 1).padStart(3, '0')}`,
      code: `BUY-${String(2001 + i)}`,
      name: fullName(i + 14),
      phone: `+91 96550 ${String(30000 + i * 313).slice(0, 5)}`,
      email: `buyer${i + 1}.demo@example.in`,
      city: TN_CITIES[(i + 1) % TN_CITIES.length],
      address: `${24 + i} Cross Road, ${TN_CITIES[(i + 1) % TN_CITIES.length]}, TN (Demo)`,
      budgetMin: Math.round(model.basePrice * 0.7),
      budgetMax: Math.round(model.basePrice * 1.15),
      preferredCategories: [model.category],
      preferredBrands: i % 2 === 0 ? [model.brand] : [],
      preferredFuel: [model.fuelType],
      preferredTransmission: i % 3 === 0 ? [model.transmission] : [],
      minYear: 2017 + (i % 5),
      maxOdometerKm: 65000 + (i % 4) * 15000,
      minConditionGrade: i % 3 === 0 ? 'B' : undefined,
      preferredBranchId: branches[i % 3].id,
      financeRequired: i % 2 === 0,
      exchangeRequired: i % 5 === 0,
      createdAt: isoDate(110 - (i % 90)),
    };
  });

  // Workshop Partners
  const workshopPartners: WorkshopPartner[] = WORKSHOP_NAMES.map(([name, category], i) => ({
    id: `wk-${i + 1}`,
    code: `WKP-${String(101 + i)}`,
    name,
    category,
    city: TN_CITIES[i % 3],
    contactName: fullName(i + 9),
    phone: `+91 94430 ${String(41000 + i * 211).slice(0, 5)}`,
    paymentTerms: i % 2 === 0 ? 'Net 15 Days' : 'Upon Completion',
    active: true,
    notes: 'Demo service partner profile.',
  }));

  // Brokers
  const brokers: Broker[] = Array.from({ length: 8 }, (_, i) => ({
    id: `brk-${i + 1}`,
    code: `BRK-${String(101 + i)}`,
    name: `${fullName(i + 22)} Motors`,
    category: (['Vehicle Sourcing Broker', 'Buyer Referral Broker', 'Consignment Broker', 'Dealer Network Partner'] as const)[i % 4],
    city: TN_CITIES[i % 5],
    phone: `+91 98940 ${String(51000 + i * 331).slice(0, 5)}`,
    defaultCommissionType: i % 2 === 0 ? 'Percentage' : 'Fixed',
    defaultCommissionValue: i % 2 === 0 ? 1.5 : 15000,
    active: true,
  }));

  // Local Comparables (48 realistic records)
  const comparables: ComparableVehicle[] = [];
  VEHICLE_MODELS.forEach((m, mi) => {
    for (let k = 0; k < 3; k++) {
      const year = 2019 + k + (mi % 2);
      const odoMid = 28000 + k * 14000;
      const ask = Math.round(m.basePrice * (0.88 + k * 0.06));
      comparables.push({
        id: `cmp-${mi * 3 + k + 1}`,
        brand: m.brand,
        model: m.model,
        variant: m.variant,
        manufacturingYear: year,
        odometerRange: `${Math.max(10, Math.round((odoMid - 5000) / 1000))}k–${Math.round((odoMid + 5000) / 1000)}k km`,
        odometerMid: odoMid,
        fuelType: m.fuelType,
        transmission: m.transmission,
        conditionGrade: (['A', 'B', 'C'] as const)[k],
        city: TN_CITIES[(mi + k) % TN_CITIES.length],
        askingPrice: ask,
        completedSalePrice: k !== 2 ? Math.round(ask * 0.95) : undefined,
        observationDate: isoDate(5 + mi * 2 + k * 4),
        sourceDescription: k === 0 ? 'Internal Completed Sale (Demo)' : 'Local Market Observation (Demo)',
      });
    }
  });

  // --- Vehicles (60 rich interconnected lifecycle records, starting with exact fixture POEAGE-UV-0001) ---
  const vehicles: VehicleStock[] = [];
  const acquisitions: VehicleAcquisition[] = [];
  const sellerPayments: SellerPayment[] = [];
  const costEntries: VehicleCostEntry[] = [];
  const movements: VehicleMovement[] = [];
  const consignments: ConsignmentAgreement[] = [];
  const listings: ListingRecord[] = [];
  const priceRevisions: PriceRevision[] = [];

  // Exact deterministic fixture: POEAGE-UV-0001
  const fixtureId = 'veh-0001';
  const fixtureThumb = getVehicleStudioThumbnail(
    'Hatchback',
    'Pearl White',
    'Urban Premium Automatic',
    '2021 • Petrol • Automatic'
  );
  vehicles.push({
    id: fixtureId,
    stockRef: 'POEAGE-UV-0001',
    brand: 'Urban',
    model: 'Premium Automatic',
    variant: 'ZX AT',
    category: 'Hatchback',
    manufacturingYear: 2021,
    registrationYear: 2021,
    color: 'Pearl White',
    fuelType: 'Petrol',
    transmission: 'Automatic',
    odometerKm: 42500,
    ownershipCount: 1,
    demoRegRef: 'TN33-DEMO-0001',
    demoVinRef: 'MA3POEAGEDEMO000001',
    ownershipClass: 'Dealership-Owned',
    status: 'Ready for Sale',
    source: 'Direct Seller',
    sellerId: sellers[0].id,
    sellerName: sellers[0].name,
    acquisitionId: 'acq-0001',
    acquisitionRef: 'ACQ-0101',
    acquisitionDate: isoDate(18),
    readyForSaleDate: isoDate(11),
    branchId: 'br-erode',
    stockyardId: 'sy-erode-main',
    conditionGrade: 'B',
    acquisitionCost: 520000,
    brokerageCost: 0,
    refurbishmentCost: 24000,
    otherAttributableCosts: 6000,
    expectedSellingExpenses: 8000,
    askingPrice: 625000,
    minApprovedPrice: 600000,
    documentationStatus: 'Complete — Demo',
    thumbnailUrl: fixtureThumb,
    photos: [
      { id: 'ph-1', category: 'Front Three-Quarter', url: fixtureThumb, isPrimary: true, label: 'Studio Front 3/4 (Demo)' },
      { id: 'ph-2', category: 'Dashboard', url: fixtureThumb, label: 'Interior Overview (Demo)' },
    ],
    features: ['Automatic Transmission', 'Touchscreen Infotainment', 'Rear Camera', 'Climate Control', 'Dual Airbags (Demo)'],
    conditionDisclosure: 'Grade B observed condition. Minor bumper scuff refinished during workshop prep. Fictional demonstration record.',
    enquiryCount: 6,
    testDriveCount: 3,
    assignedStaffName: staff[13].name,
    isFeaturedFixture: true,
    notes: 'Deterministic profitability calculation fixture.',
  });

  acquisitions.push({
    id: 'acq-0001',
    reference: 'ACQ-0101',
    sellerId: sellers[0].id,
    sellerName: sellers[0].name,
    vehicleId: fixtureId,
    branchId: 'br-erode',
    stockyardId: 'sy-erode-main',
    agreedAmount: 520000,
    brokerageAmount: 0,
    initialDirectExpenses: 6000,
    amountPaid: 520000,
    acquisitionDate: isoDate(18),
    physicalReceiptDate: isoDate(18),
    documentationStatus: 'Complete — Demo',
    conditionGrade: 'B',
    source: 'Direct Seller',
  });

  sellerPayments.push({
    id: 'sp-0001',
    voucherRef: 'SPV-1001',
    sellerId: sellers[0].id,
    sellerName: sellers[0].name,
    acquisitionId: 'acq-0001',
    acquisitionRef: 'ACQ-0101',
    amount: 520000,
    paymentDate: isoDate(17),
    paymentMethod: 'Bank Transfer',
    demoTransactionRef: 'DEMO-NEFT-88001',
  });

  costEntries.push(
    { id: 'ce-0001a', vehicleId: fixtureId, stockRef: 'POEAGE-UV-0001', date: isoDate(18), category: 'Acquisition Purchase', classification: 'Capitalised', description: 'Vehicle purchase price (ACQ-0101)', amount: 520000, supplierName: sellers[0].name, paymentStatus: 'Paid' },
    { id: 'ce-0001b', vehicleId: fixtureId, stockRef: 'POEAGE-UV-0001', date: isoDate(18), category: 'Transportation', classification: 'Capitalised', description: 'Eligible acquisition logistics & inspection', amount: 6000, supplierName: 'Kongu Transit Services', paymentStatus: 'Paid' },
    { id: 'ce-0001c', vehicleId: fixtureId, stockRef: 'POEAGE-UV-0001', date: isoDate(13), category: 'Detailing', classification: 'Capitalised', description: 'Exterior paint correction & full interior detailing', amount: 14000, supplierName: workshopPartners[2].name, paymentStatus: 'Paid' },
    { id: 'ce-0001d', vehicleId: fixtureId, stockRef: 'POEAGE-UV-0001', date: isoDate(12), category: 'Labour', classification: 'Capitalised', description: 'Scheduled service check & bumper touch-up', amount: 10000, supplierName: workshopPartners[1].name, paymentStatus: 'Paid' }
  );

  movements.push({
    id: 'mov-0001',
    reference: 'MOV-1001',
    vehicleId: fixtureId,
    stockRef: 'POEAGE-UV-0001',
    date: isoDate(18),
    origin: sellers[0].name,
    destination: 'Erode Main Showroom',
    type: 'Acquisition Receipt',
    documentRef: 'ACQ-0101',
    staffName: staff[9].name,
  });

  listings.push({
    id: 'lst-0001',
    vehicleId: fixtureId,
    stockRef: 'POEAGE-UV-0001',
    vehicleLabel: 'Urban Premium Automatic 2021',
    channel: 'Showroom Display',
    preparedDate: isoDate(11),
    demoListingRef: 'DEMO-LST-0001',
    enquiryCount: 6,
    status: 'Marked Published — Demo',
  });

  // Remaining 59 vehicles
  const statusPool: VehicleStatus[] = [
    'Ready for Sale', 'Ready for Sale', 'Ready for Sale', 'Ready for Sale',
    'Under Refurbishment', 'Under Refurbishment',
    'Awaiting Inspection', 'Under Inspection',
    'Reserved', 'Sold', 'Sold', 'Sold',
    'Awaiting Quality Review', 'Ready for Photography', 'In Transit',
  ];

  for (let i = 2; i <= 60; i++) {
    const m = VEHICLE_MODELS[(i - 2) % VEHICLE_MODELS.length];
    const r = seededRand(i);
    const branch = branches[i % 3];
    const branchYards = stockyards.filter((s) => s.branchId === branch.id);
    const yard = branchYards[i % branchYards.length];
    const year = 2018 + (i % 6);
    const color = COLORS[i % COLORS.length];
    const isConsignment = i >= 48 && i <= 56;
    const status: VehicleStatus = isConsignment
      ? i % 3 === 0 ? 'Sold' : 'Ready for Sale'
      : statusPool[i % statusPool.length];
    const stockRef = `POEAGE-UV-${String(i).padStart(4, '0')}`;
    const vid = `veh-${String(i).padStart(4, '0')}`;
    const ageDays = status === 'Sold' ? 14 + (i % 65) : 4 + (i % 105);
    const acqDate = isoDate(ageDays);
    const grade: ConditionGrade = (['A', 'B', 'B', 'C', 'A', 'D'] as const)[i % 6];

    const acqCost = isConsignment
      ? 0
      : Math.round(m.basePrice * (0.72 + (year - 2018) * 0.03 + r * 0.06) / 1000) * 1000;
    const refurbCost = isConsignment
      ? 0
      : status === 'Awaiting Inspection'
      ? 0
      : Math.round((12000 + r * 38000) / 500) * 500;
    const brokerage = isConsignment ? 0 : i % 4 === 0 ? 12000 : 0;
    const otherCosts = isConsignment ? 0 : 4000 + (i % 5) * 1500;
    const baseInvested = isConsignment ? m.basePrice : acqCost + refurbCost + brokerage + otherCosts;
    const askingPrice = Math.round((baseInvested * (1.1 + r * 0.08)) / 1000) * 1000;
    const seller = sellers[i % sellers.length];

    const thumb = getVehicleStudioThumbnail(
      m.category,
      color,
      `${m.brand} ${m.model}`,
      `${year} • ${m.fuelType} • ${m.transmission}`
    );

    const v: VehicleStock = {
      id: vid,
      stockRef,
      brand: m.brand,
      model: m.model,
      variant: m.variant,
      category: m.category,
      manufacturingYear: year,
      registrationYear: year,
      color,
      fuelType: m.fuelType,
      transmission: m.transmission,
      odometerKm: Math.round((14000 + r * 72000) / 500) * 500,
      ownershipCount: 1 + (i % 3 === 0 ? 1 : 0),
      demoRegRef: `TN${33 + (i % 3)}-DEMO-${String(1000 + i)}`,
      demoVinRef: `MA3POEAGEDEMO${String(100000 + i)}`,
      ownershipClass: isConsignment ? 'Consignment-Owned' : 'Dealership-Owned',
      status,
      source: isConsignment ? 'Consignment Enquiry' : SOURCES[i % SOURCES.length],
      sellerId: seller.id,
      sellerName: seller.name,
      acquisitionId: isConsignment ? undefined : `acq-${String(i).padStart(4, '0')}`,
      acquisitionRef: isConsignment ? undefined : `ACQ-${String(100 + i).padStart(4, '0')}`,
      acquisitionDate: acqDate,
      readyForSaleDate: status === 'Ready for Sale' || status === 'Sold' || status === 'Reserved' ? isoDate(Math.max(1, ageDays - 8)) : undefined,
      soldDate: status === 'Sold' ? isoDate(Math.max(1, (i * 3) % 55)) : undefined,
      branchId: branch.id,
      stockyardId: yard.id,
      conditionGrade: grade,
      acquisitionCost: acqCost,
      brokerageCost: brokerage,
      refurbishmentCost: refurbCost,
      otherAttributableCosts: otherCosts,
      expectedSellingExpenses: Math.round(askingPrice * 0.015),
      askingPrice,
      minApprovedPrice: Math.round(askingPrice * 0.93),
      documentationStatus: i % 5 === 0 ? 'Pending' : i % 4 === 0 ? 'In Progress' : 'Complete — Demo',
      thumbnailUrl: thumb,
      photos: [{ id: `ph-${i}-1`, category: 'Front Three-Quarter', url: thumb, isPrimary: true }],
      features: ['Air Conditioning', 'Power Windows', 'ABS (Demo)', 'Infotainment System'],
      conditionDisclosure: `Grade ${grade} recorded condition. Fictional demonstration record.`,
      enquiryCount: Math.floor(r * 9),
      testDriveCount: Math.floor(r * 4),
      assignedStaffName: staff[13 + (i % 4)].name,
      consignmentAgreementId: isConsignment ? `con-${i}` : undefined,
    };
    vehicles.push(v);

    if (isConsignment) {
      consignments.push({
        id: `con-${i}`,
        reference: `CON-${String(300 + i)}`,
        ownerId: seller.id,
        ownerName: seller.name,
        vehicleId: vid,
        stockRef,
        vehicleLabel: `${m.brand} ${m.model} ${year}`,
        agreementDate: acqDate,
        expiryDate: futureDate(60 - (i % 40)),
        ownerExpectedNet: Math.round(askingPrice * 0.91),
        approvedListingPrice: askingPrice,
        commissionMethod: i % 2 === 0 ? 'Percentage' : 'Fixed',
        commissionValue: i % 2 === 0 ? 4 : 35000,
        reimbursableExpenses: 5000,
        status: status === 'Sold' ? 'Settlement Pending' : 'Listed',
      });
      movements.push({
        id: `mov-${i}`,
        reference: `MOV-${1000 + i}`,
        vehicleId: vid,
        stockRef,
        date: acqDate,
        origin: seller.name,
        destination: yard.name,
        type: 'Consignment Receipt',
        documentRef: `CON-${String(300 + i)}`,
        staffName: staff[9].name,
      });
    } else {
      const paidRatio = i % 6 === 0 ? 0.6 : i % 8 === 0 ? 0.75 : 1;
      const amountPaid = Math.round(acqCost * paidRatio);
      const acqRef = `ACQ-${String(100 + i).padStart(4, '0')}`;
      acquisitions.push({
        id: `acq-${String(i).padStart(4, '0')}`,
        reference: acqRef,
        sellerId: seller.id,
        sellerName: seller.name,
        vehicleId: vid,
        branchId: branch.id,
        stockyardId: yard.id,
        agreedAmount: acqCost,
        brokerageAmount: brokerage,
        initialDirectExpenses: otherCosts,
        amountPaid,
        acquisitionDate: acqDate,
        physicalReceiptDate: acqDate,
        documentationStatus: v.documentationStatus,
        conditionGrade: grade,
        source: v.source,
      });

      if (amountPaid > 0) {
        sellerPayments.push({
          id: `sp-${String(i).padStart(4, '0')}`,
          voucherRef: `SPV-${1000 + i}`,
          sellerId: seller.id,
          sellerName: seller.name,
          acquisitionId: `acq-${String(i).padStart(4, '0')}`,
          acquisitionRef: acqRef,
          amount: amountPaid,
          paymentDate: acqDate,
          paymentMethod: i % 3 === 0 ? 'Cheque' : 'Bank Transfer',
          demoTransactionRef: `DEMO-NEFT-${88000 + i}`,
        });
      }

      costEntries.push({
        id: `ce-${i}-acq`,
        vehicleId: vid,
        stockRef,
        date: acqDate,
        category: 'Acquisition Purchase',
        classification: 'Capitalised',
        description: `Purchase price (${acqRef})`,
        amount: acqCost,
        supplierName: seller.name,
        paymentStatus: paidRatio === 1 ? 'Paid' : 'Posted',
      });
      if (refurbCost > 0) {
        costEntries.push({
          id: `ce-${i}-ref`,
          vehicleId: vid,
          stockRef,
          date: isoDate(Math.max(1, ageDays - 5)),
          category: 'Detailing',
          classification: 'Capitalised',
          description: `Standard preparation & refurbishment for ${stockRef}`,
          amount: refurbCost,
          supplierName: workshopPartners[i % workshopPartners.length].name,
          paymentStatus: 'Paid',
        });
      }

      movements.push({
        id: `mov-${i}`,
        reference: `MOV-${1000 + i}`,
        vehicleId: vid,
        stockRef,
        date: acqDate,
        origin: seller.name,
        destination: yard.name,
        type: 'Acquisition Receipt',
        documentRef: acqRef,
        staffName: staff[9].name,
      });
    }

    if (status === 'Ready for Sale' || status === 'Reserved') {
      listings.push({
        id: `lst-${i}`,
        vehicleId: vid,
        stockRef,
        vehicleLabel: `${m.brand} ${m.model} ${year}`,
        channel: (['Showroom Display', 'Company Website', 'Classified Marketplace', 'Social Media'] as const)[i % 4],
        preparedDate: isoDate(Math.max(1, ageDays - 7)),
        demoListingRef: `DEMO-LST-${String(i).padStart(4, '0')}`,
        enquiryCount: v.enquiryCount,
        status: i % 5 === 0 ? 'Ready for Publishing' : 'Marked Published — Demo',
      });
    }

    if (i % 4 === 0) {
      priceRevisions.push({
        id: `pr-${i}`,
        vehicleId: vid,
        stockRef,
        vehicleLabel: `${m.brand} ${m.model} ${year}`,
        date: isoDate(Math.max(1, Math.floor(ageDays / 2))),
        previousPrice: askingPrice + 15000,
        newPrice: askingPrice,
        reason: ageDays > 50 ? 'Stock ageing review adjustment' : 'Local comparable alignment',
        requestedBy: staff[13].name,
        approvedBy: i % 8 === 0 ? undefined : staff[2].name,
        status: i % 8 === 0 ? 'Pending Approval' : 'Approved',
      });
    }
  }

  // Seller Enquiries (40 records across pipeline stages)
  const enquiryStages: SellerEnquiry['status'][] = [
    'New', 'Contacted', 'Vehicle Details Collected', 'Inspection Scheduled',
    'Inspection Completed', 'Valuation Prepared', 'Offer Issued', 'Negotiation',
    'Accepted', 'Acquired', 'Acquired', 'On Hold',
  ];
  const sellerEnquiries: SellerEnquiry[] = Array.from({ length: 40 }, (_, i) => {
    const m = VEHICLE_MODELS[i % VEHICLE_MODELS.length];
    const s = sellers[i % sellers.length];
    const st = enquiryStages[i % enquiryStages.length];
    const expected = Math.round(m.basePrice * 0.8);
    return {
      id: `senq-${String(i + 1).padStart(3, '0')}`,
      reference: `SENQ-${String(5001 + i)}`,
      sellerId: s.id,
      sellerName: s.name,
      branchId: branches[i % 3].id,
      enquiryDate: isoDate(40 - (i % 35)),
      city: s.city,
      brand: m.brand,
      model: m.model,
      variant: m.variant,
      category: m.category,
      manufacturingYear: 2019 + (i % 5),
      registrationYear: 2019 + (i % 5),
      fuelType: m.fuelType,
      transmission: m.transmission,
      odometerKm: 24000 + (i % 8) * 7500,
      ownershipCount: 1 + (i % 2),
      expectedPrice: expected,
      proposedOffer: st !== 'New' && st !== 'Contacted' ? Math.round(expected * 0.91) : undefined,
      conditionDescription: 'Single owner, regular showroom checks reported (demo).',
      reasonForSelling: i % 2 === 0 ? 'Upgrading to SUV' : 'Relocation',
      preferredEvaluationDate: futureDate(i % 7),
      source: SOURCES[i % SOURCES.length],
      assignedExecutiveId: staff[4 + (i % 3)].id,
      assignedExecutiveName: staff[4 + (i % 3)].name,
      priority: i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low',
      status: st,
      nextFollowUp: futureDate(1 + (i % 5)),
      stageHistory: [{ stage: 'New', date: isoDate(40 - (i % 35)) }, { stage: st, date: isoDate(Math.max(0, 10 - (i % 10))) }],
      createdAt: isoDate(40 - (i % 35)),
    };
  });

  // Inspections & Appointments
  const inspectionAppointments: InspectionAppointment[] = sellerEnquiries.slice(0, 18).map((e, i) => ({
    id: `iapp-${i + 1}`,
    reference: `INSA-${String(401 + i)}`,
    enquiryId: e.id,
    sellerName: e.sellerName,
    vehicleLabel: `${e.brand} ${e.model} ${e.manufacturingYear}`,
    branchId: e.branchId,
    date: i < 6 ? futureDate(i) : isoDate(i),
    timeSlot: (['10:00 AM', '11:30 AM', '02:00 PM', '04:00 PM'] as const)[i % 4],
    location: i % 2 === 0 ? 'Showroom Evaluation Bay' : `${e.city} Customer Location (Demo)`,
    evaluatorId: staff[7 + (i % 2)].id,
    evaluatorName: staff[7 + (i % 2)].name,
    type: i % 2 === 0 ? 'Showroom Evaluation' : 'Home Visit',
    status: i < 6 ? 'Scheduled' : 'Completed',
  }));

  const inspections: VehicleInspection[] = vehicles.slice(0, 20).map((v, i) => {
    const items: InspectionChecklistItem[] = DEFAULT_INSPECTION_TEMPLATE.map((tpl, ti) => ({
      ...tpl,
      status:
        (i + ti) % 9 === 0
          ? 'Attention Required'
          : (i + ti) % 17 === 0
          ? 'Further Inspection Required'
          : 'Satisfactory Observation',
      estimatedRepairCost: (i + ti) % 9 === 0 ? 3500 : 0,
    }));
    const assessment = calculateConditionAssessment(items);
    return {
      id: `insp-${i + 1}`,
      reference: `INSP-${String(601 + i)}`,
      vehicleId: v.id,
      enquiryId: sellerEnquiries[i]?.id,
      branchId: v.branchId,
      evaluatorName: staff[7 + (i % 2)].name,
      inspectionDate: v.acquisitionDate,
      brand: v.brand,
      model: v.model,
      variant: v.variant,
      manufacturingYear: v.manufacturingYear,
      registrationYear: v.registrationYear,
      fuelType: v.fuelType,
      transmission: v.transmission,
      demoRegRef: v.demoRegRef,
      demoVinRef: v.demoVinRef,
      odometerKm: v.odometerKm,
      ownershipCount: v.ownershipCount,
      keyCount: 2,
      items,
      damageAnnotations: [
        {
          id: `dmg-${i}-1`,
          view: 'front',
          x: 42,
          y: 62,
          zone: 'Front Bumper (Left)',
          issueType: 'Scratch',
          severity: 'Minor',
          estimatedRepairAmount: 2500,
          note: 'Light surface scuff observed (demo).',
        },
        ...(i % 2 === 0
          ? [{
              id: `dmg-${i}-2`,
              view: 'left' as const,
              x: 56,
              y: 55,
              zone: 'Rear Door Panel',
              issueType: 'Dent' as const,
              severity: 'Moderate' as const,
              estimatedRepairAmount: 5500,
              note: 'Small parking dent noted (demo).',
            }]
          : []),
      ],
      completionPercent: assessment.completionPercent,
      categoryScores: assessment.categoryScores,
      overallScore: assessment.overallScore,
      conditionGrade: v.conditionGrade,
      estimatedRefurbCost: v.refurbishmentCost || 12000,
      recommendation: v.conditionGrade === 'D' ? 'Acquire with Discount' : 'Acquire',
      evaluatorNotes: 'Fictional operational assessment — does not certify safety or roadworthiness.',
      status: 'Completed',
    };
  });

  // Valuations, Offers, Agreements
  const valuations: VehicleValuation[] = sellerEnquiries.slice(0, 16).map((e, i) => {
    const indicative = Math.round(e.expectedPrice * 1.16);
    const refurb = 18000;
    const sellExp = 12000;
    const margin = Math.round(indicative * 0.12);
    const ceiling = indicative - refurb - sellExp - margin;
    const offer = Math.min(ceiling, Math.round(e.expectedPrice * 0.94));
    return {
      id: `val-${i + 1}`,
      reference: `VAL-${String(701 + i)}`,
      enquiryId: e.id,
      inspectionId: inspections[i]?.id,
      brand: e.brand,
      model: e.model,
      variant: e.variant,
      manufacturingYear: e.manufacturingYear,
      odometerKm: e.odometerKm,
      conditionGrade: (['A', 'B', 'B', 'C'] as const)[i % 4],
      selectedComparableIds: comparables.slice(i % 6, (i % 6) + 3).map((c) => c.id),
      baselineComparableValue: indicative,
      ageAdjustment: 0,
      odometerAdjustment: -8000,
      conditionAdjustment: 0,
      estimatedRefurbishmentCost: refurb,
      estimatedSellingExpenses: sellExp,
      targetGrossMargin: margin,
      sellerExpectedPrice: e.expectedPrice,
      indicativeResaleValue: indicative,
      suggestedAcquisitionCeiling: ceiling,
      proposedPurchaseOffer: offer,
      estimatedTotalInvestment: offer + refurb,
      estimatedGrossProfit: indicative - (offer + refurb),
      explanation: 'Illustrative local comparable-based valuation estimate (demo).',
      status: i < 4 ? 'Awaiting Approval' : 'Approved',
      approvedBy: i < 4 ? undefined : staff[1].name,
      createdAt: isoDate(20 - (i % 15)),
    };
  });

  const purchaseOffers: PurchaseOffer[] = valuations.map((val, i) => ({
    id: `poff-${i + 1}`,
    reference: `POF-${String(801 + i)}`,
    enquiryId: val.enquiryId!,
    sellerId: sellerEnquiries[i].sellerId,
    sellerName: sellerEnquiries[i].sellerName,
    inspectionId: val.inspectionId,
    valuationId: val.id,
    vehicleLabel: `${val.brand} ${val.model} ${val.manufacturingYear}`,
    sellerExpectedPrice: val.sellerExpectedPrice,
    initialOfferAmount: val.proposedPurchaseOffer - 15000,
    revisedOfferAmount: val.proposedPurchaseOffer,
    estimatedRefurbishment: val.estimatedRefurbishmentCost,
    expectedSellingPrice: val.indicativeResaleValue,
    estimatedMargin: val.estimatedGrossProfit,
    validityDate: futureDate(7),
    status: i < 3 ? 'Awaiting Approval' : i < 7 ? 'Negotiation' : i < 12 ? 'Accepted' : 'Converted to Acquisition',
    revisions: [{ date: isoDate(10), amount: val.proposedPurchaseOffer - 15000, by: staff[4].name, note: 'Initial offer' }],
    createdAt: isoDate(12 - (i % 10)),
  }));

  const purchaseAgreements: PurchaseAgreement[] = purchaseOffers.slice(7).map((po, i) => ({
    id: `pag-${i + 1}`,
    reference: `PAG-${String(901 + i)}`,
    offerId: po.id,
    sellerId: po.sellerId,
    sellerName: po.sellerName,
    vehicleLabel: po.vehicleLabel,
    agreedAmount: po.revisedOfferAmount,
    paymentSchedule: '50% on vehicle handover, 50% on documentation checklist completion (Demo)',
    handoverDate: futureDate(i + 2),
    includedAccessories: '2 keys, spare wheel, floor mats',
    status: po.status === 'Converted to Acquisition' ? 'Converted' : 'Acknowledged',
    createdAt: isoDate(5),
  }));

  // Workshop Jobs
  const workshopJobs: WorkshopJob[] = vehicles
    .filter((v) => v.ownershipClass === 'Dealership-Owned')
    .slice(0, 28)
    .map((v, i) => {
      const wk = workshopPartners[i % workshopPartners.length];
      const estParts = 6000 + (i % 6) * 2500;
      const estLabour = 4500 + (i % 4) * 2000;
      const isDone = v.status === 'Ready for Sale' || v.status === 'Sold' || v.status === 'Reserved';
      return {
        id: `wjob-${i + 1}`,
        reference: `JOB-${String(2101 + i)}`,
        vehicleId: v.id,
        stockRef: v.stockRef,
        vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
        branchId: v.branchId,
        workshopId: wk.id,
        workshopName: wk.name,
        coordinatorName: staff[11 + (i % 2)].name,
        workCategory: wk.category,
        description: `Pre-sale inspection prep, ${wk.category.toLowerCase()} review & detailing (demo).`,
        plannedStartDate: isoDate(20 - (i % 12)),
        expectedCompletionDate: isDone ? isoDate(10 - (i % 8)) : futureDate(2 + (i % 5)),
        actualCompletionDate: isDone ? isoDate(10 - (i % 8)) : undefined,
        estimatedPartsCost: estParts,
        estimatedLabourCost: estLabour,
        estimatedCost: estParts + estLabour,
        actualCost: isDone ? estParts + estLabour + (i % 3 === 0 ? 1800 : -500) : 0,
        status: isDone ? 'Completed' : i % 3 === 0 ? 'In Progress' : i % 3 === 1 ? 'Awaiting Parts' : 'Quality Review',
        postedToCostLedger: isDone,
      };
    });

  // Buyer Enquiries & Follow-ups
  const bStatuses: BuyerEnquiry['status'][] = [
    'New', 'Contacted', 'Qualified', 'Vehicles Suggested', 'Test Drive Scheduled',
    'Negotiation', 'Quotation Issued', 'Reserved', 'Booked', 'Sold', 'Lost',
  ];
  const buyerEnquiries: BuyerEnquiry[] = buyers.slice(0, 48).map((b, i) => {
    const m = VEHICLE_MODELS[i % VEHICLE_MODELS.length];
    return {
      id: `benq-${String(i + 1).padStart(3, '0')}`,
      reference: `BENQ-${String(7001 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      branchId: branches[i % 3].id,
      enquiryDate: isoDate(35 - (i % 30)),
      budgetMin: b.budgetMin,
      budgetMax: b.budgetMax,
      preferredBrand: m.brand,
      preferredModel: m.model,
      category: m.category,
      preferredFuel: i % 3 === 0 ? 'Any' : m.fuelType,
      preferredTransmission: i % 2 === 0 ? 'Any' : m.transmission,
      minYear: b.minYear || 2018,
      maxOdometerKm: b.maxOdometerKm || 70000,
      financeRequired: b.financeRequired,
      exchangeRequired: b.exchangeRequired,
      purchaseTimeline: (['Immediate', 'Within 15 Days', 'Within 30 Days', '1-3 Months'] as const)[i % 4],
      leadSource: (['Walk-in', 'Referral', 'Website (Demo)', 'Broker', 'Social Media'] as const)[i % 5],
      assignedConsultantName: staff[13 + (i % 4)].name,
      followUpDate: futureDate(i % 6),
      status: bStatuses[i % bStatuses.length],
      interestedVehicleId: vehicles[i % 30].id,
    };
  });

  const followUps: FollowUp[] = buyerEnquiries.slice(0, 24).map((be, i) => ({
    id: `fu-${i + 1}`,
    entityType: 'Buyer',
    entityId: be.buyerId,
    entityName: be.buyerName,
    vehicleLabel: `${be.preferredBrand} ${be.preferredModel}`,
    consultantName: be.assignedConsultantName,
    date: i < 10 ? futureDate(i % 5) : isoDate(i % 10),
    type: (['Call', 'Showroom Visit', 'Video Call', 'Delivery Check'] as const)[i % 4],
    priority: i % 3 === 0 ? 'High' : 'Medium',
    completed: i >= 12,
    outcome: i >= 12 ? 'Interested; requested quotation comparison.' : undefined,
    nextAction: i < 12 ? 'Confirm test drive slot' : 'Close booking',
  }));

  // Test Drives
  const readyVehicles = vehicles.filter((v) => v.status === 'Ready for Sale' || v.status === 'Reserved');
  const testDrives: TestDrive[] = Array.from({ length: 18 }, (_, i) => {
    const v = readyVehicles[i % readyVehicles.length];
    const b = buyers[i % buyers.length];
    return {
      id: `td-${i + 1}`,
      reference: `TD-${String(3001 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      branchId: v.branchId,
      consultantName: staff[13 + (i % 4)].name,
      date: i < 7 ? futureDate(i % 5) : isoDate(i % 14),
      timeSlot: (['10:30 AM', '12:00 PM', '03:00 PM', '05:00 PM'] as const)[i % 4],
      durationMinutes: 30,
      status: i < 7 ? 'Scheduled' : 'Completed',
      purchaseInterest: i >= 7 ? (['High', 'Medium', 'Low'] as const)[i % 3] : undefined,
      feedback: i >= 7 ? 'Comfortable cabin and smooth city drive (demo feedback).' : undefined,
    };
  });

  // Quotations, Reservations, Bookings, Invoices, Payments
  const quotations: Quotation[] = Array.from({ length: 20 }, (_, i) => {
    const v = vehicles[i % 25];
    const b = buyers[i % buyers.length];
    const discount = i % 3 === 0 ? 20000 : 10000;
    const addl = 8500;
    const taxRate = 12;
    const taxable = v.askingPrice - discount + addl;
    const tax = Math.round(taxable * (taxRate / 100));
    return {
      id: `qt-${i + 1}`,
      reference: `QTN-${String(4001 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      branchId: v.branchId,
      consultantName: staff[13 + (i % 4)].name,
      date: isoDate(15 - (i % 12)),
      validityDate: futureDate(7),
      askingPrice: v.askingPrice,
      negotiatedPrice: v.askingPrice - discount,
      discount,
      additionalCharges: addl,
      accessoryCharges: 3500,
      warrantyCharge: 5000,
      transferEstimate: 4500,
      exchangeCreditEstimate: 0,
      demoTaxRate: taxRate,
      demoTaxAmount: tax,
      finalQuotedAmount: taxable + tax,
      status: i < 5 ? 'Issued' : i < 10 ? 'Negotiation' : i < 14 ? 'Accepted' : 'Converted',
      approvalRequired: discount >= 20000,
      approvalStatus: discount >= 20000 ? (i < 4 ? 'Pending' : 'Approved') : undefined,
    };
  });

  const reservedVehicles = vehicles.filter((v) => v.status === 'Reserved');
  const reservations: VehicleReservation[] = reservedVehicles.map((v, i) => ({
    id: `res-${i + 1}`,
    reference: `RES-${String(1201 + i)}`,
    buyerId: buyers[i].id,
    buyerName: buyers[i].name,
    vehicleId: v.id,
    stockRef: v.stockRef,
    vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
    reservationDate: isoDate(2),
    expiryDate: futureDate(3),
    reservationAmount: 25000,
    agreedPrice: v.askingPrice - 10000,
    consultantName: staff[13 + (i % 4)].name,
    status: 'Active',
  }));

  const soldVehicles = vehicles.filter((v) => v.status === 'Sold');
  const bookings: SalesBooking[] = [];
  const invoices: SalesInvoice[] = [];
  const payments: PaymentRecord[] = [];
  const deliveries: DeliveryRecord[] = [];
  const ownershipTransfers: OwnershipTransfer[] = [];
  const warranties: WarrantyRecord[] = [];

  soldVehicles.forEach((v, i) => {
    const b = buyers[(i + 5) % buyers.length];
    const discount = 10000 + (i % 3) * 5000;
    const agreed = v.askingPrice - discount;
    const adv = 50000;
    const tax = Math.round(agreed * 0.12);
    const total = agreed + tax;
    const paidRatio = i % 5 === 0 ? 0.8 : 1;
    const paid = Math.round((total - adv) * paidRatio);
    const balance = Math.max(0, total - adv - paid);
    const invNo = `INV-Poeage-${String(1001 + i).padStart(4, '0')}`;
    const soldDate = v.soldDate || isoDate(10 + i * 2);

    bookings.push({
      id: `bk-${i + 1}`,
      reference: `BKG-${String(5101 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      branchId: v.branchId,
      bookingDate: isoDate(Math.min(100, 14 + i * 3)),
      agreedSellingPrice: agreed,
      bookingAdvance: adv,
      financePreference: i % 2 === 0 ? 'Loan Required' : 'Cash',
      exchangeRequired: i % 6 === 0,
      expectedDeliveryDate: soldDate,
      consultantName: staff[13 + (i % 4)].name,
      status: 'Delivered',
    });

    invoices.push({
      id: `inv-${i + 1}`,
      invoiceNumber: invNo,
      buyerId: b.id,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      branchId: v.branchId,
      bookingId: `bk-${i + 1}`,
      invoiceDate: soldDate,
      sellingAmount: v.askingPrice,
      discount,
      additionalCharges: 0,
      demoTaxAmount: tax,
      invoiceTotal: total,
      allocatedCredits: adv,
      amountPaid: paid,
      outstandingBalance: balance,
      acquisitionCostSnapshot: v.acquisitionCost,
      capitalisedCostSnapshot: v.brokerageCost + v.refurbishmentCost + v.otherAttributableCosts,
      directSellingExpenseSnapshot: v.expectedSellingExpenses,
      conditionDisclosureSnapshot: v.conditionDisclosure,
      ownershipClassSnapshot: v.ownershipClass,
      status: balance === 0 ? 'Paid' : 'Partially Paid',
    });

    payments.push({
      id: `pay-inv-${i + 1}`,
      reference: `RCP-${String(6101 + i)}`,
      direction: 'Incoming',
      partyType: 'Buyer',
      partyId: b.id,
      partyName: b.name,
      relatedRef: invNo,
      relatedId: `inv-${i + 1}`,
      branchId: v.branchId,
      date: soldDate,
      amount: paid,
      method: i % 2 === 0 ? 'Finance Settlement' : 'Bank Transfer',
      category: 'Invoice Payment',
    });

    deliveries.push({
      id: `del-${i + 1}`,
      reference: `DEL-${String(7101 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      invoiceRef: invNo,
      branchId: v.branchId,
      deliveryDate: i < 2 ? futureDate(i + 1) : soldDate,
      timeSlot: i % 2 === 0 ? '11:00 AM' : '04:00 PM',
      coordinatorName: staff[17].name,
      odometerAtHandover: v.odometerKm,
      keysHandedOver: 2,
      includedAccessories: 'Mats, Tool Kit, First Aid Box (Demo)',
      status: i < 2 ? 'Scheduled' : 'Delivered',
    });

    ownershipTransfers.push({
      id: `otr-${i + 1}`,
      reference: `OTR-${String(8101 + i)}`,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      originalSellerName: v.sellerName || 'Previous Owner (Demo)',
      buyerName: b.name,
      invoiceRef: invNo,
      demoRegRef: v.demoRegRef,
      coordinatorName: staff[17].name,
      initiationDate: soldDate,
      expectedCompletionDate: futureDate(15 + i * 2),
      completedDate: i > 6 ? isoDate(2) : undefined,
      pendingItems: i <= 6 ? ['Transfer Form Acknowledgement (Demo)', 'Insurance Endorsement Placeholder'] : [],
      status: i > 6 ? 'Completed — Demo' : i % 2 === 0 ? 'Processing — Demo' : 'Documentation Pending',
    });

    warranties.push({
      id: `war-${i + 1}`,
      reference: `WAR-${String(9101 + i)}`,
      buyerName: b.name,
      vehicleId: v.id,
      stockRef: v.stockRef,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      invoiceRef: invNo,
      category: 'Limited Powertrain Demo Plan',
      durationMonths: 6,
      startDate: soldDate,
      expiryDate: futureDate(150),
      coverageDescription: 'Illustrative 6-month limited demo warranty covering engine & transmission internals.',
      status: 'Active',
    });
  });

  // Add seller outgoing payments to main payments ledger
  sellerPayments.forEach((sp, i) => {
    payments.push({
      id: `pay-sel-${i + 1}`,
      reference: sp.voucherRef,
      direction: 'Outgoing',
      partyType: 'Seller',
      partyId: sp.sellerId,
      partyName: sp.sellerName,
      relatedRef: sp.acquisitionRef,
      relatedId: sp.acquisitionId,
      branchId: branches[i % 3].id,
      date: sp.paymentDate,
      amount: sp.amount,
      method: sp.paymentMethod === 'UPI (Demo)' ? 'UPI (Demo)' : sp.paymentMethod,
      category: 'Seller Payment',
    });
  });

  // Finance & Insurance
  const financeRequests: FinanceRequest[] = buyers.slice(0, 12).map((b, i) => {
    const v = vehicles[i % 20];
    const dp = Math.round(v.askingPrice * 0.25);
    const reqAmt = v.askingPrice - dp;
    const rate = 9.5 + (i % 3) * 0.5;
    const tenure = 48 + (i % 2) * 12;
    const emi = calculateEmi(reqAmt, rate, tenure);
    return {
      id: `fin-${i + 1}`,
      reference: `FIN-${String(1401 + i)}`,
      buyerId: b.id,
      buyerName: b.name,
      vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
      partnerName: (['Apex Auto FinCorp (Demo)', 'Southern Credit Bank (Demo)', 'Metro Wheels Finance (Demo)'] as const)[i % 3],
      sellingAmount: v.askingPrice,
      downPayment: dp,
      requestedAmount: reqAmt,
      annualInterestRate: rate,
      tenureMonths: tenure,
      estimatedEmi: emi.monthlyEmi,
      status: i < 4 ? 'Under Review — Demo' : i < 8 ? 'Approval Recorded — Demo' : 'Documentation Pending',
      assignedExecutive: staff[18].name,
    };
  });

  const insuranceRecords: InsuranceRecord[] = vehicles.slice(0, 14).map((v, i) => ({
    id: `ins-${i + 1}`,
    reference: `INS-${String(1601 + i)}`,
    buyerName: buyers[i].name,
    vehicleId: v.id,
    stockRef: v.stockRef,
    vehicleLabel: `${v.brand} ${v.model} ${v.manufacturingYear}`,
    providerName: (['SafeDrive General (Demo)', 'ShieldCover India (Demo)', 'Horizon Assurance (Demo)'] as const)[i % 3],
    policyCategory: i % 2 === 0 ? 'Comprehensive' : 'Zero-Dep (Demo)',
    premium: 14500 + (i % 5) * 3200,
    quotationDate: isoDate(12 - (i % 10)),
    startDate: isoDate(8),
    expiryDate: futureDate(355),
    status: i % 3 === 0 ? 'Documentation Pending' : 'Demonstration Policy Recorded',
  }));

  // Commissions
  const commissions: CommissionRecord[] = brokers.map((brk, i) => ({
    id: `com-${i + 1}`,
    reference: `COM-${String(1801 + i)}`,
    recipientType: i % 2 === 0 ? 'Broker' : 'Sales Consultant',
    recipientName: i % 2 === 0 ? brk.name : staff[13 + (i % 4)].name,
    relatedRef: i % 2 === 0 ? `ACQ-${102 + i}` : `INV-Poeage-${1001 + i}`,
    commissionType: i % 2 === 0 ? 'Acquisition' : 'Sales',
    basisAmount: 650000 + i * 75000,
    commissionAmount: 12000 + i * 2500,
    earnedDate: isoDate(5 + i * 3),
    approvalStatus: i < 3 ? 'Pending' : 'Approved',
    paymentStatus: i < 5 ? 'Unpaid' : 'Paid',
  }));

  // Stock Transfers & Audits
  const stockTransfers: StockTransfer[] = [
    {
      id: 'trf-1',
      reference: 'TRF-201',
      vehicleId: vehicles[6].id,
      stockRef: vehicles[6].stockRef,
      vehicleLabel: `${vehicles[6].brand} ${vehicles[6].model}`,
      sourceBranchId: 'br-erode',
      destinationBranchId: 'br-cbe',
      transferDate: isoDate(2),
      expectedReceiptDate: futureDate(1),
      responsibleStaff: staff[10].name,
      conditionBefore: 'Grade B — ready for showroom display',
      transferExpense: 4200,
      status: 'In Transit',
    },
    {
      id: 'trf-2',
      reference: 'TRF-202',
      vehicleId: vehicles[12].id,
      stockRef: vehicles[12].stockRef,
      vehicleLabel: `${vehicles[12].brand} ${vehicles[12].model}`,
      sourceBranchId: 'br-salem',
      destinationBranchId: 'br-erode',
      transferDate: isoDate(12),
      expectedReceiptDate: isoDate(10),
      responsibleStaff: staff[9].name,
      conditionBefore: 'Grade A — verified',
      conditionAtReceipt: 'Grade A — received intact',
      transferExpense: 3600,
      status: 'Received',
    },
  ];

  const stockAudits: StockAudit[] = [
    {
      id: 'aud-1',
      reference: 'AUD-301',
      branchId: 'br-erode',
      stockyardId: 'sy-erode-main',
      auditDate: isoDate(10),
      auditorName: staff[9].name,
      expectedCount: 22,
      verifiedCount: 22,
      missingCount: 0,
      discrepancyCount: 0,
      status: 'Approved',
      notes: 'Monthly physical stock verification completed (demo).',
    },
    {
      id: 'aud-2',
      reference: 'AUD-302',
      branchId: 'br-salem',
      stockyardId: 'sy-salem-main',
      auditDate: isoDate(4),
      auditorName: staff[10].name,
      expectedCount: 18,
      verifiedCount: 17,
      missingCount: 0,
      discrepancyCount: 1,
      status: 'Completed',
      notes: 'One vehicle parked temporarily at detailing bay (demo).',
    },
  ];

  // After-sales: Service Requests & Complaints
  const serviceRequests: ServiceRequest[] = warranties.slice(0, 6).map((w, i) => ({
    id: `srv-${i + 1}`,
    reference: `SRV-${String(2201 + i)}`,
    customerName: w.buyerName,
    vehicleLabel: w.vehicleLabel,
    stockRef: w.stockRef,
    reportedConcern: i % 2 === 0 ? 'AC cooling efficiency check requested' : 'Infotainment software reset',
    requestDate: isoDate(4 + i),
    assignedStaff: staff[11].name,
    warrantyRef: w.reference,
    status: i < 2 ? 'Under Review' : i < 4 ? 'In Service' : 'Resolved',
  }));

  const complaints: CustomerComplaint[] = [
    {
      id: 'cmp-c1',
      reference: 'CMP-501',
      customerName: buyers[6].name,
      vehicleLabel: `${soldVehicles[0]?.brand || 'Hyundai'} ${soldVehicles[0]?.model || 'Creta'}`,
      category: 'Documentation Delay',
      priority: 'High',
      reportedDate: isoDate(3),
      assignedStaff: staff[17].name,
      resolutionDeadline: futureDate(4),
      status: 'Investigating',
      resolutionNotes: 'Awaiting regional office acknowledgement (demo).',
    },
    {
      id: 'cmp-c2',
      reference: 'CMP-502',
      customerName: buyers[8].name,
      vehicleLabel: `${soldVehicles[1]?.brand || 'Honda'} ${soldVehicles[1]?.model || 'City'}`,
      category: 'Delivery Experience',
      priority: 'Low',
      reportedDate: isoDate(9),
      assignedStaff: staff[2].name,
      resolutionDeadline: isoDate(2),
      status: 'Resolved',
      resolutionNotes: 'Complimentary detailing voucher issued (demo).',
    },
  ];

  // Operating Expenses & Cash Counters
  const expenses: ExpenseRecord[] = [
    { id: 'exp-1', reference: 'EXP-401', date: isoDate(15), branchId: 'br-erode', category: 'Showroom Rent', description: 'Monthly showroom lease — Erode', amount: 145000, paymentMethod: 'Bank Transfer', payee: 'Kongu Properties (Demo)', classification: 'Operating', approvalStatus: 'Approved' },
    { id: 'exp-2', reference: 'EXP-402', date: isoDate(12), branchId: 'br-salem', category: 'Showroom Rent', description: 'Monthly showroom lease — Salem', amount: 110000, paymentMethod: 'Bank Transfer', payee: 'Salem Arcade Trust (Demo)', classification: 'Operating', approvalStatus: 'Approved' },
    { id: 'exp-3', reference: 'EXP-403', date: isoDate(10), branchId: 'br-cbe', category: 'Electricity', description: 'Showroom & detailing bay power bill', amount: 34500, paymentMethod: 'Bank Transfer', payee: 'TANGEDCO (Demo)', classification: 'Operating', approvalStatus: 'Approved' },
    { id: 'exp-4', reference: 'EXP-404', date: isoDate(6), branchId: 'br-erode', category: 'Marketing', description: 'Digital listing campaign (Demo)', amount: 28000, paymentMethod: 'Bank Transfer', payee: 'Local Media Agency (Demo)', classification: 'Operating', approvalStatus: 'Approved' },
    { id: 'exp-5', reference: 'EXP-405', date: isoDate(4), branchId: 'br-cbe', category: 'Vehicle Photography', description: 'Studio shoot package for 12 units', amount: 18000, paymentMethod: 'Cash', payee: 'FrameCraft Studio (Demo)', classification: 'Direct Selling', approvalStatus: 'Approved' },
    { id: 'exp-6', reference: 'EXP-406', date: isoDate(2), branchId: 'br-erode', category: 'Office Expenses', description: 'Showroom hospitality & stationery', amount: 9500, paymentMethod: 'Cash', payee: 'City Mart (Demo)', classification: 'Operating', approvalStatus: 'Approved' },
  ];

  const cashCounters: CashCounterSession[] = branches.map((b, i) => ({
    id: `cc-${i + 1}`,
    branchId: b.id,
    cashierName: staff[19].name,
    date: isoDate(0),
    openingCash: 45000 + i * 10000,
    cashCollections: 25000,
    cashAdvances: 20000,
    cashSellerPayments: 0,
    cashWorkshopPayments: 8000,
    cashExpenses: 4500,
    cashRefunds: 0,
    expectedClosingCash: 45000 + i * 10000 + 25000 + 20000 - 8000 - 4500,
    status: 'Open',
  }));

  // Notifications
  const notifications: AppNotification[] = [
    { id: 'n-1', title: '4 Pending Valuation Approvals', description: 'Proposed purchase offers exceed threshold and await owner review.', priority: 'High', category: 'Acquisition', route: '/valuations', createdAt: isoDate(0), read: false, dismissed: false },
    { id: 'n-2', title: 'Ageing Inventory Alert', description: 'Several owned vehicles have exceeded 60 days in stock. Review asking prices.', priority: 'High', category: 'Inventory', route: '/stock-ageing', createdAt: isoDate(0), read: false, dismissed: false },
    { id: 'n-3', title: 'Ownership Transfers Pending', description: 'Documentation follow-up required on recently delivered vehicles.', priority: 'Medium', category: 'Documentation', route: '/ownership-transfer', createdAt: isoDate(1), read: false, dismissed: false },
    { id: 'n-4', title: 'Upcoming Test Drives Today', description: 'Confirm showroom vehicle readiness for scheduled buyer appointments.', priority: 'Medium', category: 'Sales', route: '/test-drives', createdAt: isoDate(0), read: true, dismissed: false },
    { id: 'n-5', title: 'Workshop Jobs Awaiting Parts', description: 'Refurbishment delays recorded on active stockyard units.', priority: 'Low', category: 'Refurbishment', route: '/workshop-jobs', createdAt: isoDate(1), read: true, dismissed: false },
  ];

  // Activity Log
  const activityLogs: ActivityLog[] = [
    { id: 'log-1', timestamp: new Date().toISOString(), actorName: staff[0].name, actorRole: 'administrator', module: 'System', action: 'Demo Database Initialised', details: 'Loaded coherent Poeage AutoVault demonstration dataset across 3 branches.' },
    { id: 'log-2', timestamp: subDays(NOW, 1).toISOString(), actorName: staff[13].name, actorRole: 'sales_consultant', module: 'Quotations', action: 'Quotation Issued', entityRef: 'QTN-4001', details: 'Issued quotation for POEAGE-UV-0001 (Urban Premium Automatic).' },
    { id: 'log-3', timestamp: subDays(NOW, 2).toISOString(), actorName: staff[11].name, actorRole: 'refurbishment_coordinator', module: 'Refurbishment', action: 'Workshop Cost Posted', entityRef: 'JOB-2101', details: 'Posted ₹24,000 capitalised refurbishment to POEAGE-UV-0001.' },
    { id: 'log-4', timestamp: subDays(NOW, 4).toISOString(), actorName: staff[7].name, actorRole: 'vehicle_evaluator', module: 'Inspections', action: 'Inspection Completed', entityRef: 'INSP-601', details: 'Recorded Grade B condition assessment for POEAGE-UV-0001.' },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.stockyards.bulkPut(stockyards);
    await db.staff.bulkPut(staff);
    await db.vehicleMasters.bulkPut(vehicleMasters);
    await db.sellers.bulkPut(sellers);
    await db.sellerEnquiries.bulkPut(sellerEnquiries);
    await db.inspectionAppointments.bulkPut(inspectionAppointments);
    await db.inspections.bulkPut(inspections);
    await db.comparables.bulkPut(comparables);
    await db.valuations.bulkPut(valuations);
    await db.purchaseOffers.bulkPut(purchaseOffers);
    await db.purchaseAgreements.bulkPut(purchaseAgreements);
    await db.acquisitions.bulkPut(acquisitions);
    await db.sellerPayments.bulkPut(sellerPayments);
    await db.vehicles.bulkPut(vehicles);
    await db.movements.bulkPut(movements);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.stockAudits.bulkPut(stockAudits);
    await db.workshopPartners.bulkPut(workshopPartners);
    await db.workshopJobs.bulkPut(workshopJobs);
    await db.costEntries.bulkPut(costEntries);
    await db.priceRevisions.bulkPut(priceRevisions);
    await db.listings.bulkPut(listings);
    await db.buyers.bulkPut(buyers);
    await db.buyerEnquiries.bulkPut(buyerEnquiries);
    await db.followUps.bulkPut(followUps);
    await db.testDrives.bulkPut(testDrives);
    await db.quotations.bulkPut(quotations);
    await db.reservations.bulkPut(reservations);
    await db.bookings.bulkPut(bookings);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.financeRequests.bulkPut(financeRequests);
    await db.insuranceRecords.bulkPut(insuranceRecords);
    await db.ownershipTransfers.bulkPut(ownershipTransfers);
    await db.consignments.bulkPut(consignments);
    await db.brokers.bulkPut(brokers);
    await db.commissions.bulkPut(commissions);
    await db.deliveries.bulkPut(deliveries);
    await db.warranties.bulkPut(warranties);
    await db.serviceRequests.bulkPut(serviceRequests);
    await db.complaints.bulkPut(complaints);
    await db.expenses.bulkPut(expenses);
    await db.cashCounters.bulkPut(cashCounters);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });

  return true;
}
