import { subDays, addDays, format } from 'date-fns';
import { db } from './db';
import { calculateEMI, calculateOnRoadPrice, defaultPDIChecklist, scoreLeadPriority } from '@/domain/calculations';
import type {
  AccessoryProduct,
  AcquiredVehicle,
  ActivityLog,
  AppSettings,
  Booking,
  BookingCancellation,
  Branch,
  CashCounterSession,
  Customer,
  CustomerComplaint,
  CustomerFeedback,
  DeliveryRecord,
  DemoVehicle,
  DiscountApproval,
  DocumentSequence,
  Enquiry,
  ExchangeCredit,
  ExchangeEnquiry,
  ExchangeEvaluation,
  Expense,
  FinancePartner,
  FinanceRequest,
  FollowUp,
  IncomingVehicle,
  InsuranceRecord,
  LeadStage,
  LeadSource,
  LostReason,
  NotificationItem,
  PaymentMethod,
  PaymentRecord,
  PDIRecord,
  PurchaseInvoice,
  PurchaseOrder,
  PurchaseReturn,
  Quotation,
  RegistrationRecord,
  RetentionActivity,
  SalesInvoice,
  SalesLead,
  SalesOrder,
  SalesTarget,
  ServiceAppointment,
  ServiceReminder,
  Staff,
  StockAudit,
  Supplier,
  SupplierPayment,
  TestDrive,
  VehicleBrand,
  VehicleCategory,
  VehicleModel,
  VehicleMovement,
  VehiclePreparation,
  VehicleReceipt,
  VehicleStock,
  VehicleTransfer,
  VehicleVariant,
  WarrantyRecord,
  WorkshopJobCard,
} from '@/types/models';
import { toPaise } from '@/lib/utils';

const now = new Date();
const iso = (d: Date) => d.toISOString();
const day = (offsetDays: number) => format(offsetDays >= 0 ? addDays(now, offsetDays) : subDays(now, -offsetDays), 'yyyy-MM-dd');
const monthStr = format(now, 'yyyy-MM');

const pick = <T,>(arr: readonly T[], i: number): T => arr[i % arr.length];

// Category-matched SVG placeholder artwork fallback + clean Unsplash URLs
export const CATEGORY_IMAGES: Record<VehicleCategory, string> = {
  'Compact SUV': 'https://images.unsplash.com/photo-1519641471654-76ce0107ad1b?w=800&auto=format&fit=crop&q=75',
  SUV: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=800&auto=format&fit=crop&q=75',
  Hatchback: 'https://images.unsplash.com/photo-1549317661-bd32c8ce0db2?w=800&auto=format&fit=crop&q=75',
  Sedan: 'https://images.unsplash.com/photo-1555215695-3004980ad54e?w=800&auto=format&fit=crop&q=75',
  MPV: 'https://images.unsplash.com/photo-1580273916550-e323be2ae537?w=800&auto=format&fit=crop&q=75',
  'Electric Car': 'https://images.unsplash.com/photo-1560958089-b8a1929cea89?w=800&auto=format&fit=crop&q=75',
  'Luxury Car': 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=75',
  Motorcycle: 'https://images.unsplash.com/photo-1558981806-ec527fa84c39?w=800&auto=format&fit=crop&q=75',
  Scooter: 'https://images.unsplash.com/photo-1622185135505-2d795003994a?w=800&auto=format&fit=crop&q=75',
  'Electric Two-Wheeler': 'https://images.unsplash.com/photo-1558981403-c5f9899a28bc?w=800&auto=format&fit=crop&q=75',
  'Light Commercial Vehicle': 'https://images.unsplash.com/photo-1601584115197-04ecc0da31d7?w=800&auto=format&fit=crop&q=75',
};

const COLOURS = ['Graphite Grey', 'Pearl White', 'Midnight Blue', 'Obsidian Black', 'Silver Mist', 'Crimson Red', 'Forest Green', 'Titanium Bronze'];

const FIRST_NAMES = [
  'Aarav', 'Priya', 'Karthik', 'Divya', 'Suresh', 'Ananya', 'Ramesh', 'Lakshmi', 'Vignesh', 'Sneha',
  'Rajesh', 'Meera', 'Deepak', 'Kavitha', 'Senthil', 'Nithya', 'Arvind', 'Shruti', 'Balaji', 'Gayathri',
  'Manoj', 'Swathi', 'Prakash', 'Revathi', 'Naveen', 'Janani', 'Dinesh', 'Keerthi', 'Harish', 'Vidya',
  'Gokul', 'Bhavana', 'Sanjay', 'Aishwarya', 'Mohan', 'Pooja', 'Ashwin', 'Sandhya', 'Saravanan', 'Roshni',
];
const LAST_NAMES = [
  'Subramanian', 'Nair', 'Krishnan', 'Rajan', 'Patel', 'Reddy', 'Sundaram', 'Venkatesh', 'Iyer', 'Menon',
  'Murugan', 'Balakrishnan', 'Natarajan', 'Shankar', 'Gopal', 'Ramanathan', 'Pillai', 'Babu', 'Chandran', 'Das',
];
const CITIES = ['Erode', 'Salem', 'Coimbatore', 'Tiruppur', 'Namakkal', 'Karur', 'Perundurai', 'Pollachi'];

export async function ensureSeeded(): Promise<boolean> {
  const existing = await db.branches.count();
  if (existing > 0) return false;
  await seedDatabase();
  return true;
}

export async function seedDatabase(): Promise<void> {
  const ts = iso(now);

  const settings: AppSettings = {
    id: 'default',
    dealershipName: 'Poeage AutoDrive Dealership Network',
    tagline: 'Accelerate Sales. Drive Customer Relationships.',
    defaultTaxRatePct: 28,
    defaultRegistrationPct: 10,
    defaultInsurancePct: 3.2,
    discountApprovalThresholdPct: 3,
    defaultBookingAdvancePaise: toPaise(25000),
    cancellationDeductionPct: 0,
    stockAgeingWarningDays: 60,
    stockAgeingCriticalDays: 120,
    quotationValidityDays: 14,
    defaultEmiRatePct: 8.9,
    defaultEmiTenureMonths: 60,
    updatedAt: ts,
  };

  const branches: Branch[] = [
    {
      id: 'br_erode', code: 'ERD', name: 'Poeage AutoDrive — Erode Main Showroom', shortName: 'Erode Main',
      city: 'Erode', address: '142 Perundurai Main Road, Erode (Demo Address)', managerName: 'Meenakshi Sundaram',
      phone: '+91 90000 10001', email: 'erode.demo@poeageautodrive.local', businessHours: '09:30 AM – 08:00 PM',
      categories: ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MPV', 'Electric Car', 'Scooter', 'Motorcycle'],
      stockyards: ['Yard A — Main', 'Yard B — EV Zone'], deliveryBays: ['Bay 1', 'Bay 2'],
      serviceAvailable: true, invoicePrefix: 'INV-ERD', active: true, createdAt: ts, updatedAt: ts,
    },
    {
      id: 'br_salem', code: 'SLM', name: 'Poeage AutoDrive — Salem Automobile Centre', shortName: 'Salem Centre',
      city: 'Salem', address: '88 Omalur Main Road, Five Roads, Salem (Demo Address)', managerName: 'Prakash Narayanan',
      phone: '+91 90000 10002', email: 'salem.demo@poeageautodrive.local', businessHours: '09:30 AM – 08:00 PM',
      categories: ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'Light Commercial Vehicle', 'Motorcycle', 'Electric Two-Wheeler'],
      stockyards: ['Salem Central Yard'], deliveryBays: ['Bay S1', 'Bay S2'],
      serviceAvailable: true, invoicePrefix: 'INV-SLM', active: true, createdAt: ts, updatedAt: ts,
    },
    {
      id: 'br_cbe', code: 'CBE', name: 'Poeage AutoDrive — Coimbatore Premium Showroom', shortName: 'Coimbatore Premium',
      city: 'Coimbatore', address: '210 Avinashi Road, Peelamedu, Coimbatore (Demo Address)', managerName: 'Vikramaditya Rao',
      phone: '+91 90000 10003', email: 'cbe.demo@poeageautodrive.local', businessHours: '10:00 AM – 08:30 PM',
      categories: ['Sedan', 'Compact SUV', 'SUV', 'MPV', 'Electric Car', 'Luxury Car'],
      stockyards: ['CBE Premium Yard', 'Covered Bay Yard'], deliveryBays: ['Lounge Bay 1', 'Lounge Bay 2'],
      serviceAvailable: true, invoicePrefix: 'INV-CBE', active: true, createdAt: ts, updatedAt: ts,
    },
  ];

  const staffSpecs: Array<[string, Staff['role'], string, string, string]> = [
    ['Arjun Karthik', 'admin', 'System Administrator', 'br_erode', 'IT & Admin'],
    ['Vikramaditya Rao', 'owner', 'Managing Director', 'br_cbe', 'Executive'],
    ['Meenakshi Sundaram', 'gm', 'General Manager', 'br_erode', 'Operations'],
    ['Prakash Narayanan', 'sales_manager', 'Sales Manager', 'br_salem', 'Sales'],
    ['Karthikeyan Velu', 'sales_manager', 'Senior Sales Manager', 'br_erode', 'Sales'],
    ['Shilpa Menon', 'sales_manager', 'Premium Sales Manager', 'br_cbe', 'Sales'],
    ['Kavya Ramesh', 'sales_consultant', 'Sales Consultant', 'br_erode', 'Sales'],
    ['Vigneshwaran S', 'sales_consultant', 'Senior Sales Consultant', 'br_erode', 'Sales'],
    ['Rohit Krishnan', 'sales_consultant', 'Sales Consultant', 'br_erode', 'Sales'],
    ['Ananya Iyer', 'sales_consultant', 'EV Sales Specialist', 'br_erode', 'Sales'],
    ['Dinesh Babu', 'sales_consultant', 'Sales Consultant', 'br_salem', 'Sales'],
    ['Priyadharshini K', 'sales_consultant', 'Sales Consultant', 'br_salem', 'Sales'],
    ['Surya Prakash', 'sales_consultant', 'Fleet Sales Consultant', 'br_salem', 'Sales'],
    ['Nikhil Rao', 'sales_consultant', 'Luxury Sales Consultant', 'br_cbe', 'Sales'],
    ['Meghna Pillai', 'sales_consultant', 'Sales Consultant', 'br_cbe', 'Sales'],
    ['Adithya Menon', 'sales_consultant', 'EV Sales Specialist', 'br_cbe', 'Sales'],
    ['Senthil Murugan', 'inventory_manager', 'Inventory Manager', 'br_erode', 'Inventory'],
    ['Mohanraj K', 'inventory_manager', 'Stockyard Supervisor', 'br_salem', 'Inventory'],
    ['Divya Krishnan', 'fi_executive', 'Finance & Insurance Executive', 'br_erode', 'F&I'],
    ['Saranya Devi', 'fi_executive', 'Finance Executive', 'br_cbe', 'F&I'],
    ['Harish Balaji', 'delivery_coordinator', 'Delivery Coordinator', 'br_erode', 'Delivery'],
    ['Aravindhan P', 'delivery_coordinator', 'Handover Executive', 'br_salem', 'Delivery'],
    ['Nandhini Raj', 'after_sales', 'After-Sales Executive', 'br_erode', 'After-Sales'],
    ['Ganesh Moorthy', 'after_sales', 'Service Advisor', 'br_cbe', 'After-Sales'],
    ['Raghavendra Iyer', 'accountant', 'Senior Accountant', 'br_erode', 'Accounts'],
  ];

  const staff: Staff[] = staffSpecs.map(([name, role, designation, branchId, department], idx) => ({
    id: `stf_${idx + 1}`,
    employeeId: `POEAGE-EMP-${String(idx + 1).padStart(3, '0')}`,
    name, role, designation, branchId, department,
    phone: `+91 90010 ${String(10000 + idx).slice(-5)}`,
    email: `${name.toLowerCase().replace(/[^a-z]/g, '.')}@poeageautodrive.local`,
    joiningDate: day(-(180 + idx * 35)),
    monthlyUnitTarget: role === 'sales_consultant' ? 6 + (idx % 3) : 0,
    monthlyRevenueTargetPaise: role === 'sales_consultant' ? toPaise(7500000 + (idx % 3) * 1500000) : 0,
    active: true, createdAt: ts, updatedAt: ts,
  }));

  const consultants = staff.filter((s) => s.role === 'sales_consultant');

  const brandNames: Array<[string, string, VehicleCategory[]]> = [
    ['Maruti Suzuki', 'MSZ', ['Hatchback', 'Compact SUV', 'MPV', 'Sedan']],
    ['Hyundai', 'HYN', ['Hatchback', 'Compact SUV', 'SUV', 'Sedan', 'Electric Car']],
    ['Tata Motors', 'TTM', ['Hatchback', 'Compact SUV', 'SUV', 'Electric Car', 'Light Commercial Vehicle']],
    ['Mahindra', 'MHD', ['Compact SUV', 'SUV', 'Electric Car', 'Light Commercial Vehicle']],
    ['Toyota', 'TYT', ['MPV', 'SUV', 'Sedan']],
    ['Kia', 'KIA', ['Compact SUV', 'SUV', 'MPV']],
    ['Honda', 'HND', ['Sedan', 'Compact SUV', 'Scooter']],
    ['BMW', 'BMW', ['Luxury Car', 'Sedan', 'SUV']],
    ['Mercedes-Benz', 'MBZ', ['Luxury Car', 'SUV', 'Electric Car']],
    ['MG', 'MGM', ['Electric Car', 'SUV', 'Compact SUV']],
    ['Royal Enfield', 'REN', ['Motorcycle']],
    ['TVS', 'TVS', ['Scooter', 'Electric Two-Wheeler', 'Motorcycle']],
  ];

  const brands: VehicleBrand[] = brandNames.map(([name, code, categories], i) => ({
    id: `brd_${i + 1}`, name, code, categories,
    manufacturerRef: `DEMO-MFR-${code}`,
    defaultWarrantyMonths: 36,
    defaultServiceIntervalMonths: 12,
    active: true, createdAt: ts, updatedAt: ts,
  }));

  const modelSpecs: Array<[number, string, string, VehicleCategory, number, number]> = [
    // [brandIdx, name, code, category, seats, basePriceRupees]
    [1, 'Urban X Compact SUV', 'URBX', 'Compact SUV', 5, 1149000],
    [0, 'Metro Glide Hatchback', 'MTGL', 'Hatchback', 5, 699000],
    [6, 'Horizon Executive Sedan', 'HRZN', 'Sedan', 5, 1349000],
    [3, 'Terra Adventure SUV', 'TERA', 'SUV', 7, 1799000],
    [4, 'GrandTour Seven-Seater MPV', 'GRTR', 'MPV', 7, 1989000],
    [2, 'Volt Edge Electric SUV', 'VLTG', 'Electric Car', 5, 1599000],
    [9, 'Volt City Electric Hatchback', 'VLTC', 'Electric Car', 5, 999000],
    [7, 'Apex Premium Sedan', 'APXP', 'Luxury Car', 5, 4850000],
    [8, 'Sovereign Luxury SUV', 'SVRG', 'Luxury Car', 5, 6450000],
    [5, 'Vector Sport Compact SUV', 'VCTR', 'Compact SUV', 5, 1299000],
    [1, 'Aurora Hybrid Sedan', 'AROR', 'Sedan', 5, 1549000],
    [2, 'Summit Pro SUV', 'SMMT', 'SUV', 7, 1899000],
    [3, 'TrailMax Utility Vehicle', 'TRMX', 'Light Commercial Vehicle', 2, 875000],
    [2, 'CargoPro LCV', 'CRGP', 'Light Commercial Vehicle', 2, 745000],
    [10, 'Thunder 350 Motorcycle', 'THND', 'Motorcycle', 2, 198000],
    [11, 'SwiftRide Urban Scooter', 'SWFT', 'Scooter', 2, 92000],
    [11, 'EcoMotion Electric Scooter', 'ECOM', 'Electric Two-Wheeler', 2, 129000],
    [0, 'CityPulse Hatchback', 'CTPL', 'Hatchback', 5, 589000],
    [5, 'Voyager Family MPV', 'VYGR', 'MPV', 7, 1449000],
    [9, 'CloudMax EV SUV', 'CLMX', 'Electric Car', 5, 2249000],
  ];

  const models: VehicleModel[] = [];
  const variants: VehicleVariant[] = [];

  modelSpecs.forEach(([brandIdx, name, code, category, seats, basePrice], mIdx) => {
    const brand = brands[brandIdx];
    const isEV = category === 'Electric Car' || category === 'Electric Two-Wheeler';
    const is2W = category === 'Motorcycle' || category === 'Scooter' || category === 'Electric Two-Wheeler';
    const modelId = `mdl_${mIdx + 1}`;
    const img = CATEGORY_IMAGES[category];
    models.push({
      id: modelId, brandId: brand.id, name, code, category,
      modelYear: now.getFullYear(), bodyType: category,
      fuelTypes: isEV ? ['Electric'] : is2W ? ['Petrol'] : ['Petrol', 'Diesel'],
      seatingCapacity: seats,
      transmissions: isEV ? ['Single-Speed'] : is2W ? ['Manual'] : ['Manual', 'Automatic'],
      description: `Fictional demonstration ${category.toLowerCase()} showcase model configured for Poeage AutoDrive workflows.`,
      imageUrl: img, gallery: [img], active: true, createdAt: ts, updatedAt: ts,
    });

    const vTiers: Array<[string, string, number, VehicleVariant['transmission']]> = is2W
      ? [
          ['Standard', 'STD', 0, isEV ? 'Single-Speed' : 'Manual'],
          ['Deluxe', 'DLX', 14000, isEV ? 'Single-Speed' : 'Manual'],
        ]
      : [
          ['Base', 'BASE', 0, isEV ? 'Single-Speed' : 'Manual'],
          ['Mid Smart', 'MID', 110000, isEV ? 'Single-Speed' : 'Manual'],
          ['Premium Automatic', 'PRM', 235000, isEV ? 'Single-Speed' : 'Automatic'],
        ];

    vTiers.forEach(([vName, vCode, delta, trans], vIdx) => {
      const exPrice = basePrice + delta;
      const acqCost = Math.round(exPrice * 0.885);
      variants.push({
        id: `var_${mIdx + 1}_${vIdx + 1}`,
        modelId, brandId: brand.id,
        name: vName, code: `${code}-${vCode}`,
        fuelType: isEV ? 'Electric' : vIdx === 1 && !is2W ? 'Diesel' : 'Petrol',
        transmission: trans,
        engineSpec: isEV ? 'Demo PMSM Electric Motor' : is2W ? 'Demo Single-Cylinder Air-Cooled' : 'Demo 4-Cylinder Engine',
        batteryCapacity: isEV ? (category === 'Electric Car' ? '45 kWh (Demo)' : '3.2 kWh (Demo)') : undefined,
        seatingCapacity: seats,
        dimensions: is2W ? '1,840 × 700 × 1,140 mm (Demo)' : '4,320 × 1,800 × 1,620 mm (Demo)',
        bootSpace: is2W ? '22 L under-seat (Demo)' : '415 L (Demo)',
        colours: [COLOURS[vIdx % COLOURS.length], COLOURS[(vIdx + 2) % COLOURS.length], COLOURS[(vIdx + 4) % COLOURS.length]],
        exShowroomPricePaise: toPaise(exPrice),
        acquisitionCostPaise: toPaise(acqCost),
        warrantyMonths: category === 'Luxury Car' ? 48 : 36,
        features: isEV
          ? ['Connected Display (Demo)', 'Regenerative Braking Config', 'Digital Cluster']
          : ['Touchscreen Infotainment (Demo)', 'Climate Control', 'Keyless Entry'],
        safetyFeatures: ['Dual/Multiple Airbags (Demo Config)', 'ABS/EBD Config', 'Rear Camera (Demo)'],
        comfortFeatures: ['Adjustable Seating', 'Power Windows', 'Rear AC Vents (Demo)'],
        active: true, createdAt: ts, updatedAt: ts,
      });
    });
  });

  // Suppliers (15)
  const suppliers: Supplier[] = brands.map((b, i) => ({
    id: `sup_${i + 1}`, code: `SUP-${b.code}`, name: `${b.name} Regional Distribution (Demo)`,
    type: i < 8 ? 'Vehicle Manufacturer' : 'Regional Distributor',
    supportedBrands: [b.name], contactPerson: `Demo Rep ${i + 1}`,
    phone: `+91 90020 ${String(20000 + i).slice(-5)}`, email: `dispatch.${b.code.toLowerCase()}@demo.local`,
    city: pick(['Chennai', 'Hosur', 'Bengaluru', 'Pune', 'Coimbatore'], i),
    paymentTermsDays: 30, leadTimeDays: 10 + (i % 7),
    openingBalancePaise: 0, active: true, createdAt: ts, updatedAt: ts,
  }));
  for (let i = 12; i < 15; i++) {
    suppliers.push({
      id: `sup_${i + 1}`, code: `SUP-ACC-${i}`, name: `AutoParts & Accessories Hub ${i - 11} (Demo)`,
      type: i === 14 ? 'Spare-Part Supplier' : 'Accessory Supplier',
      supportedBrands: ['Multi-Brand'], contactPerson: `Accessory Mgr ${i - 11}`,
      phone: `+91 90020 ${String(20000 + i).slice(-5)}`, email: `acc${i}@demo.local`,
      city: pick(CITIES, i), paymentTermsDays: 15, leadTimeDays: 5,
      openingBalancePaise: 0, active: true, createdAt: ts, updatedAt: ts,
    });
  }

  // Vehicle Stock (140 tracked physical units)
  const vehicleStock: VehicleStock[] = [];
  const vehicleMovements: VehicleMovement[] = [];
  for (let i = 0; i < 140; i++) {
    const v = pick(variants, i * 3 + (i % 5));
    const branch = pick(branches, i);
    const recvDaysAgo = 5 + ((i * 11) % 195);
    const colour = pick(v.colours, i);
    const stockId = `stk_${i + 1}`;
    const vin = `DEMO${v.code.replace(/[^A-Z0-9]/g, '').slice(0, 6).padEnd(6, 'X')}${String(10001 + i)}`;
    const chassis = `CHDEM${String(800001 + i)}`;
    const status: VehicleStock['status'] =
      i < 46 ? 'Available'
      : i < 60 ? 'Reserved'
      : i < 75 ? 'Allocated'
      : i < 120 ? 'Delivered'
      : i < 128 ? 'Ready for Delivery'
      : i < 134 ? 'Awaiting Inspection'
      : i < 138 ? 'In Transit'
      : 'Quarantined';

    vehicleStock.push({
      id: stockId,
      stockNumber: `STK-${branch.code}-${String(1001 + i)}`,
      brandId: v.brandId, modelId: v.modelId, variantId: v.id,
      colour, modelYear: now.getFullYear(), manufacturingMonth: format(subDays(now, recvDaysAgo + 20), 'MMM yyyy'),
      demoVin: vin, demoChassis: chassis, demoEngine: `ENGDEM${String(500001 + i)}`,
      manufacturerRef: `MFR-${String(9000 + i)}`,
      supplierId: pick(suppliers.slice(0, 12), i).id,
      acquisitionCostPaise: v.acquisitionCostPaise,
      sellingPricePaise: v.exShowroomPricePaise,
      receivingDate: day(-recvDaysAgo),
      branchId: branch.id,
      stockyardLocation: branch.stockyards[i % branch.stockyards.length],
      condition: status === 'Quarantined' ? 'Minor Defect' : i % 9 === 0 ? 'Good' : 'Excellent',
      odometerKm: 12 + (i % 35),
      keyCount: 2,
      status,
      notes: 'Fictional demonstration vehicle stock unit.',
      createdAt: iso(subDays(now, recvDaysAgo)), updatedAt: ts,
    });

    vehicleMovements.push({
      id: `mov_init_${i + 1}`, movementRef: `MOV-${String(10001 + i)}`,
      stockId, demoVin: vin, type: 'Opening Stock',
      destinationBranchId: branch.id, referenceDoc: `RCPT-${String(1001 + (i % 30))}`,
      staffName: 'Senthil Murugan', notes: 'Initial demonstration stock registration',
      createdAt: iso(subDays(now, recvDaysAgo)), updatedAt: iso(subDays(now, recvDaysAgo)),
    });
  }

  // Demo Vehicles (12)
  const demoVehicles: DemoVehicle[] = [];
  for (let i = 0; i < 12; i++) {
    const m = models[i % models.length];
    const v = variants.find((vr) => vr.modelId === m.id) ?? variants[0];
    const br = branches[i % branches.length];
    demoVehicles.push({
      id: `demo_${i + 1}`, brandId: m.brandId, modelId: m.id, variantId: v.id,
      colour: v.colours[0], branchId: br.id,
      demoRegRef: `DEMO-${br.code}-TD${String(i + 1).padStart(2, '0')}`,
      odometerKm: 1200 + i * 640,
      serviceStatus: i === 10 ? 'Due Soon' : 'OK',
      status: i === 11 ? 'Under Service' : 'Available',
      conditionNotes: 'Dedicated showroom test-drive demonstration unit.',
      createdAt: ts, updatedAt: ts,
    });
  }

  // Customers (100)
  const customers: Customer[] = [];
  for (let i = 0; i < 100; i++) {
    const name = `${pick(FIRST_NAMES, i)} ${pick(LAST_NAMES, i * 3 + 1)}`;
    const br = pick(branches, i);
    customers.push({
      id: `cust_${i + 1}`,
      customerCode: `CUS-${String(1001 + i)}`,
      name,
      phone: `+91 98${String(40000000 + i * 137).slice(0, 8)}`,
      email: `${name.toLowerCase().replace(/\s+/g, '.')}${i}@example.demo`,
      city: pick(CITIES, i),
      address: `${12 + i} Demo Street, ${pick(CITIES, i)}`,
      category: i % 12 === 0 ? 'Corporate Customer' : i % 8 === 0 ? 'Existing Customer' : i % 10 === 0 ? 'Referral Customer' : 'Individual Buyer',
      preferredBrandId: pick(brands, i).id,
      communicationPreference: pick(['Phone', 'Email', 'Showroom Visit'] as const, i),
      branchId: br.id,
      notes: 'Fictional demonstration customer record.',
      active: true, createdAt: iso(subDays(now, 120 - (i % 100))), updatedAt: ts,
    });
  }

  // Enquiries (180)
  const SOURCES: LeadSource[] = [
    'Showroom Walk-in', 'Website Enquiry', 'Telephone Enquiry', 'Customer Referral',
    'Social Media Campaign', 'Automobile Exhibition', 'Corporate Enquiry', 'Existing Customer',
  ];
  const TIMELINES: SalesLead['purchaseTimeline'][] = ['Immediate', 'Within 1 Month', '1-3 Months', '3-6 Months', 'Exploring'];
  const enquiries: Enquiry[] = [];
  for (let i = 0; i < 180; i++) {
    const c = pick(customers, i);
    const v = pick(variants, i * 2);
    const m = models.find((md) => md.id === v.modelId) ?? models[0];
    const cons = pick(consultants, i);
    const dAgo = i % 118;
    enquiries.push({
      id: `enq_${i + 1}`,
      enquiryNumber: `ENQ-${String(1001 + i)}`,
      customerId: c.id, customerName: c.name, phone: c.phone, email: c.email,
      enquiryDate: day(-dAgo), vehicleCategory: m.category,
      brandId: m.brandId, modelId: m.id, variantId: v.id,
      preferredColour: pick(v.colours, i),
      fuelPreference: v.fuelType, transmissionPreference: v.transmission,
      budgetPaise: Math.round(v.exShowroomPricePaise * 1.18),
      purchaseTimeline: pick(TIMELINES, i),
      paymentPreference: pick(['Cash', 'Finance', 'Exchange + Finance'] as const, i),
      exchangeRequired: i % 4 === 0,
      testDriveRequested: i % 2 === 0,
      source: pick(SOURCES, i), consultantId: cons.id, branchId: cons.branchId,
      priority: i % 3 === 0 ? 'Hot' : i % 3 === 1 ? 'Warm' : 'Cold',
      status: i < 150 ? 'Converted to Lead' : i < 168 ? 'Open' : 'Follow-up',
      linkedLeadId: i < 150 ? `lead_${i + 1}` : undefined,
      nextFollowUpDate: day((i % 7) - 2),
      notes: 'Demonstration showroom enquiry.',
      createdAt: iso(subDays(now, dAgo)), updatedAt: ts,
    });
  }

  // Leads (150)
  const LOST_REASONS: LostReason[] = [
    'Price Concern', 'Selected Competitor', 'Finance Not Proceeding',
    'Vehicle Unavailable', 'Purchase Postponed', 'Follow-up Unsuccessful',
  ];
  const leads: SalesLead[] = [];
  for (let i = 0; i < 150; i++) {
    const enq = enquiries[i];
    const v = variants.find((vr) => vr.id === enq.variantId) ?? variants[0];
    const stage: LeadStage =
      i < 16 ? 'New'
      : i < 30 ? 'Contacted'
      : i < 45 ? 'Qualified'
      : i < 58 ? 'Test Drive Scheduled'
      : i < 70 ? 'Test Drive Completed'
      : i < 84 ? 'Quotation Provided'
      : i < 96 ? 'Negotiation'
      : i < 112 ? 'Booking Confirmed'
      : i < 132 ? 'Vehicle Delivered'
      : 'Lost';

    const scoring = scoreLeadPriority({
      purchaseTimeline: enq.purchaseTimeline,
      budgetPaise: enq.budgetPaise,
      vehiclePricePaise: v.exShowroomPricePaise,
      stage,
      hasTestDrive: i >= 45 && i < 132,
    });

    leads.push({
      id: `lead_${i + 1}`,
      leadRef: `LD-${String(2001 + i)}`,
      customerId: enq.customerId, customerName: enq.customerName, enquiryId: enq.id,
      brandId: enq.brandId, modelId: enq.modelId, variantId: v.id,
      preferredColour: enq.preferredColour, budgetPaise: enq.budgetPaise,
      purchaseTimeline: enq.purchaseTimeline, source: enq.source,
      consultantId: enq.consultantId, branchId: enq.branchId,
      priority: scoring.priority, priorityScore: scoring.score, priorityReasons: scoring.reasons,
      stage, stageChangedAt: iso(subDays(now, i % 30)),
      nextFollowUpDate: stage === 'Lost' || stage === 'Vehicle Delivered' ? undefined : day((i % 9) - 3),
      lastInteractionAt: iso(subDays(now, i % 12)),
      estimatedValuePaise: Math.round(v.exShowroomPricePaise * 1.15),
      probabilityPct: stage === 'Vehicle Delivered' ? 100 : stage === 'Booking Confirmed' ? 95 : stage === 'Negotiation' ? 75 : stage === 'Quotation Provided' ? 60 : stage === 'Lost' ? 0 : 30,
      lostReason: stage === 'Lost' ? pick(LOST_REASONS, i) : undefined,
      lostDate: stage === 'Lost' ? day(-(i % 45)) : undefined,
      competitorNote: stage === 'Lost' && i % 2 === 0 ? 'Compared with competing showroom offer (Demo)' : undefined,
      retentionPossible: stage === 'Lost' ? i % 2 === 0 : undefined,
      notes: 'Interconnected demonstration sales lead.',
      createdAt: enq.createdAt, updatedAt: ts,
    });
  }

  // Follow-ups (250)
  const followUps: FollowUp[] = [];
  for (let i = 0; i < 250; i++) {
    const ld = pick(leads, i);
    const offset = (i % 16) - 6;
    const status: FollowUp['status'] =
      i % 3 === 0 ? 'Completed' : offset < 0 ? 'Overdue' : offset === 0 ? 'Due Today' : 'Scheduled';
    followUps.push({
      id: `fup_${i + 1}`, leadId: ld.id, customerId: ld.customerId, customerName: ld.customerName,
      consultantId: ld.consultantId, branchId: ld.branchId,
      date: day(offset), time: `${String(10 + (i % 8)).padStart(2, '0')}:30`,
      type: pick(['Phone Call', 'Showroom Visit', 'Quotation Discussion', 'Test Drive Follow-up', 'Finance Discussion', 'Booking Follow-up'] as const, i),
      priority: ld.priority,
      purpose: `Follow up on ${ld.leadRef} vehicle interest`,
      outcome: status === 'Completed' ? 'Customer requested next step update' : undefined,
      nextAction: status === 'Completed' ? 'Schedule quotation / showroom visit' : 'Call customer',
      status, notes: 'Simulated follow-up task.', createdAt: ts, updatedAt: ts,
    });
  }

  // Test Drives (70)
  const testDrives: TestDrive[] = [];
  for (let i = 0; i < 70; i++) {
    const ld = leads[(i + 45) % leads.length];
    const dm = pick(demoVehicles, i);
    const offset = (i % 24) - 14;
    const status: TestDrive['status'] =
      offset < -2 ? 'Completed' : offset < 0 ? 'No Show' : offset === 0 ? 'Confirmed' : 'Scheduled';
    testDrives.push({
      id: `td_${i + 1}`, testDriveRef: `TD-${String(3001 + i)}`,
      customerId: ld.customerId, customerName: ld.customerName, leadId: ld.id,
      modelId: dm.modelId, variantId: dm.variantId, demoVehicleId: dm.id,
      consultantId: ld.consultantId, branchId: dm.branchId,
      date: day(offset), time: `${String(10 + (i % 7)).padStart(2, '0')}:00`,
      durationMins: 45, status, acknowledgementChecked: true,
      feedback: status === 'Completed' ? 'Smooth drive experience noted by customer (Demo).' : undefined,
      purchaseLikelihood: status === 'Completed' ? pick(['High', 'Medium', 'Low'] as const, i) : undefined,
      quotationRequested: status === 'Completed' && i % 2 === 0,
      notes: 'Demonstration test-drive appointment.', createdAt: ts, updatedAt: ts,
    });
  }

  // Quotations (100)
  const quotations: Quotation[] = [];
  for (let i = 0; i < 100; i++) {
    const ld = pick(leads.filter((l) => l.stage !== 'Lost'), i);
    const v = variants.find((vr) => vr.id === ld.variantId) ?? variants[0];
    const disc = i % 3 === 0 ? toPaise(25000) : 0;
    const reg = Math.round(v.exShowroomPricePaise * 0.1);
    const ins = Math.round(v.exShowroomPricePaise * 0.032);
    const acc = i % 2 === 0 ? toPaise(18000) : 0;
    const war = i % 4 === 0 ? toPaise(15000) : 0;
    const calc = calculateOnRoadPrice({
      exShowroomPaise: v.exShowroomPricePaise,
      dealerDiscountPaise: disc,
      registrationChargePaise: reg,
      insuranceEstimatePaise: ins,
      accessoriesPaise: acc,
      extendedWarrantyPaise: war,
      additionalChargesPaise: 0,
      taxRatePct: 28,
    });
    const status: Quotation['status'] =
      i < 45 ? 'Converted to Booking'
      : i < 65 ? 'Issued'
      : i < 80 ? 'Under Negotiation'
      : i < 90 ? 'Accepted'
      : 'Draft';

    quotations.push({
      id: `quo_${i + 1}`, quotationNumber: `QT-${String(4001 + i)}`, revision: 1,
      customerId: ld.customerId, customerName: ld.customerName, leadId: ld.id,
      brandId: v.brandId, modelId: v.modelId, variantId: v.id, colour: ld.preferredColour,
      branchId: ld.branchId, consultantId: ld.consultantId,
      exShowroomPaise: v.exShowroomPricePaise, dealerDiscountPaise: disc,
      registrationChargePaise: reg, insuranceEstimatePaise: ins,
      accessoriesPaise: acc, extendedWarrantyPaise: war, additionalChargesPaise: 0,
      taxPaise: calc.taxPaise, exchangeCreditEstimatePaise: 0,
      onRoadPricePaise: calc.grossOnRoadPaise,
      validUntil: day(14 - (i % 10)), estimatedDeliveryDays: 14 + (i % 15),
      paymentPreference: pick(['Cash', 'Finance', 'Exchange + Finance'] as const, i),
      status, accessoryIds: [], terms: 'Demonstration pricing. Not an official manufacturer offer.',
      notes: 'Generated quote snapshot.', createdAt: iso(subDays(now, i % 60)), updatedAt: ts,
    });
  }

  // Discount Approvals (16)
  const discountApprovals: DiscountApproval[] = quotations.slice(0, 16).map((q, i) => ({
    id: `dap_${i + 1}`, approvalRef: `DAP-${String(101 + i)}`,
    customerId: q.customerId, customerName: q.customerName, leadId: q.leadId,
    quotationId: q.id, quotationNumber: q.quotationNumber,
    type: pick(['Dealer discount', 'Promotional discount', 'Complimentary accessory', 'Corporate customer pricing'] as const, i),
    requestedAmountPaise: toPaise(25000 + (i % 4) * 10000),
    thresholdPaise: toPaise(20000),
    estimatedMarginImpactPct: 1.8 + (i % 3) * 0.6,
    requestedBy: pick(consultants, i).name,
    approverName: i < 11 ? 'Meenakshi Sundaram' : undefined,
    reason: 'Competitive retention request (Demo)',
    branchId: q.branchId,
    status: i < 9 ? 'Approved' : i < 11 ? 'Rejected' : 'Pending',
    createdAt: iso(subDays(now, i * 2)), updatedAt: ts,
  }));

  // Bookings (90), Invoices (60), Sales Orders (60), Deliveries (60), Warranties (60), Payments (160+)
  const bookings: Booking[] = [];
  const cancellations: BookingCancellation[] = [];
  const salesOrders: SalesOrder[] = [];
  const invoices: SalesInvoice[] = [];
  const payments: PaymentRecord[] = [];
  const pdiRecords: PDIRecord[] = [];
  const preparations: VehiclePreparation[] = [];
  const deliveries: DeliveryRecord[] = [];
  const warranties: WarrantyRecord[] = [];

  for (let i = 0; i < 90; i++) {
    const q = quotations[i % quotations.length];
    const bId = `bkg_${i + 1}`;
    const bNum = `BK-${String(5001 + i)}`;
    const isDelivered = i < 45;
    const isCancelled = i >= 78;
    const isAllocated = i >= 45 && i < 75;
    const stock = isDelivered ? vehicleStock[75 + i] : isAllocated ? vehicleStock[60 + (i - 45) % 15] : undefined;
    const bDate = day(-(i + 3));
    const adv = toPaise(25000 + (i % 3) * 25000);

    const status: Booking['status'] =
      isDelivered ? 'Delivered'
      : isCancelled ? 'Cancelled'
      : i >= 70 ? 'Ready for Delivery'
      : i >= 55 ? 'Vehicle Allocated'
      : i >= 45 ? 'Confirmed'
      : 'Awaiting Vehicle Allocation';

    if (stock && !isDelivered && !isCancelled) {
      stock.allocatedBookingId = bId;
    }

    bookings.push({
      id: bId, bookingNumber: bNum, customerId: q.customerId, customerName: q.customerName,
      leadId: q.leadId, quotationId: q.id, brandId: q.brandId, modelId: q.modelId,
      variantId: q.variantId, colour: q.colour, branchId: q.branchId, consultantId: q.consultantId,
      bookingDate: bDate, expectedDeliveryDate: day(isDelivered ? -(i % 20) : 7 + (i % 15)),
      agreedOnRoadPaise: q.onRoadPricePaise, bookingAmountPaise: adv, advancePaidPaise: adv,
      paymentMethod: pick(['UPI', 'Bank Transfer', 'Debit Card', 'Cheque', 'Cash'] as PaymentMethod[], i),
      financeRequired: i % 3 !== 0, exchangeRequired: i % 5 === 0,
      allocatedStockId: stock?.id, allocatedDemoVin: stock?.demoVin,
      status, specialRequirements: 'Standard showroom delivery pack.',
      createdAt: iso(subDays(now, i + 3)), updatedAt: ts,
    });

    // Advance payment
    payments.push({
      id: `pay_adv_${i + 1}`, paymentRef: `PAY-ADV-${String(1001 + i)}`,
      customerId: q.customerId, customerName: q.customerName, bookingId: bId,
      branchId: q.branchId, date: bDate,
      method: pick(['UPI', 'Bank Transfer', 'Cash', 'Credit Card'] as PaymentMethod[], i),
      kind: 'Booking Advance', amountPaise: adv,
      transactionRef: `DEMO-TXN-ADV-${1000 + i}`, receivedBy: 'Raghavendra Iyer',
      notes: `Booking advance for ${bNum}`, createdAt: iso(subDays(now, i + 3)), updatedAt: ts,
    });

    if (isCancelled) {
      cancellations.push({
        id: `can_${i - 77}`, cancellationRef: `CAN-${String(101 + (i - 78))}`,
        bookingId: bId, bookingNumber: bNum, customerId: q.customerId, customerName: q.customerName,
        branchId: q.branchId, cancellationDate: day(-(i % 15)),
        reason: pick(['Finance Not Proceeding', 'Purchase Postponed', 'Variant Wait Time'] as const, i),
        originalAmountPaise: adv, policyDeductionPaise: 0, refundAmountPaise: adv,
        refundMethod: 'Bank Transfer', approvedBy: 'Prakash Narayanan', status: 'Approved',
        notes: 'Full demonstration advance refunded.', createdAt: ts, updatedAt: ts,
      });
    }

    if (i < 60) {
      const stk = vehicleStock[75 + (i % 45)];
      const netSales = q.exShowroomPaise - q.dealerDiscountPaise + q.accessoriesPaise + q.extendedWarrantyPaise;
      const total = q.onRoadPricePaise;
      const paid = i < 45 ? total - adv : Math.round((total - adv) * 0.6);
      const outstanding = Math.max(0, total - adv - paid);
      const invDate = day(-Math.max(1, (i * 2) % 110));

      salesOrders.push({
        id: `so_${i + 1}`, orderNumber: `SO-${String(6001 + i)}`,
        bookingId: bId, customerId: q.customerId, customerName: q.customerName,
        branchId: q.branchId, consultantId: q.consultantId,
        stockId: stk.id, demoVin: stk.demoVin, modelId: q.modelId, variantId: q.variantId,
        approvedTotalPaise: total, accessoriesTotalPaise: q.accessoriesPaise, warrantyPaise: q.extendedWarrantyPaise,
        exchangeCreditPaise: 0, advanceAdjustedPaise: adv, expectedDeliveryDate: day(isDelivered ? -(i % 15) : 5),
        status: isDelivered ? 'Delivered' : 'Financial Clearance',
        createdAt: iso(subDays(now, (i * 2) % 110)), updatedAt: ts,
      });

      const invId = `inv_${i + 1}`;
      invoices.push({
        id: invId, invoiceNumber: `INV-${q.branchId.slice(3, 6).toUpperCase()}-${String(7001 + i)}`,
        salesOrderId: `so_${i + 1}`, bookingId: bId, customerId: q.customerId, customerName: q.customerName,
        branchId: q.branchId, consultantId: q.consultantId, stockId: stk.id, demoVin: stk.demoVin,
        modelId: q.modelId, variantId: q.variantId, colour: q.colour,
        invoiceDate: invDate, dueDate: day(10 - (i % 25)),
        exShowroomPaise: q.exShowroomPaise, discountPaise: q.dealerDiscountPaise,
        accessoriesPaise: q.accessoriesPaise, registrationPaise: q.registrationChargePaise,
        insurancePaise: q.insuranceEstimatePaise, warrantyPaise: q.extendedWarrantyPaise,
        netSalesPaise: netSales, taxPaise: q.taxPaise, totalPaise: total,
        acquisitionCostPaise: stk.acquisitionCostPaise,
        advanceAllocatedPaise: adv, exchangeCreditAllocatedPaise: 0,
        amountPaidPaise: paid, outstandingPaise: outstanding,
        status: outstanding === 0 ? 'Paid' : i % 3 === 0 ? 'Overdue' : 'Partially Paid',
        notes: 'DEMONSTRATION — NOT A VALID TAX INVOICE',
        createdAt: iso(subDays(now, (i * 2) % 110)), updatedAt: ts,
      });

      payments.push({
        id: `pay_inv_${i + 1}`, paymentRef: `PAY-INV-${String(2001 + i)}`,
        customerId: q.customerId, customerName: q.customerName, invoiceId: invId, bookingId: bId,
        branchId: q.branchId, date: invDate,
        method: i % 3 !== 0 ? 'Recorded Finance Disbursement' : 'Bank Transfer',
        kind: i % 3 !== 0 ? 'Finance Settlement' : 'Customer Payment',
        amountPaise: paid, transactionRef: `DEMO-SETTLE-${2000 + i}`, receivedBy: 'Raghavendra Iyer',
        notes: 'Invoice settlement (Demo)', createdAt: iso(subDays(now, (i * 2) % 110)), updatedAt: ts,
      });

      pdiRecords.push({
        id: `pdi_${i + 1}`, pdiNumber: `PDI-${String(8001 + i)}`,
        stockId: stk.id, bookingId: bId, demoVin: stk.demoVin, branchId: q.branchId,
        inspectionDate: invDate, inspectorName: 'Harish Balaji', odometerKm: 18 + (i % 20),
        checklist: defaultPDIChecklist(),
        defectNotes: i === 58 ? 'Minor swirl mark noted on bumper — polish queued.' : '',
        status: i < 55 ? 'Passed' : i === 58 ? 'Defect Identified' : 'In Progress',
        createdAt: ts, updatedAt: ts,
      });

      preparations.push({
        id: `prep_${i + 1}`, prepRef: `PRP-${String(101 + i)}`,
        stockId: stk.id, bookingId: bId, demoVin: stk.demoVin, branchId: q.branchId,
        assignedStaff: 'Harish Balaji', deliveryBay: pick(['Bay 1', 'Bay 2'], i),
        plannedDate: day(isDelivered ? -((i * 2) % 90) : i % 6),
        tasks: [
          { name: 'Exterior & interior cleaning', done: isDelivered || i % 2 === 0 },
          { name: 'Accessory fitting', done: isDelivered },
          { name: 'Document pack preparation', done: isDelivered || i < 52 },
          { name: 'Key verification (2 keys)', done: isDelivered || i < 50 },
          { name: 'Final visual inspection', done: isDelivered },
        ],
        status: isDelivered ? 'Completed' : i < 52 ? 'In Progress' : 'Pending',
        notes: 'Standard delivery bay checklist.', createdAt: ts, updatedAt: ts,
      });

      const delDate = isDelivered ? day(-Math.max(1, (i * 2) % 100)) : day(1 + (i % 14));
      deliveries.push({
        id: `del_${i + 1}`, deliveryRef: `DEL-${String(9001 + i)}`,
        bookingId: bId, customerId: q.customerId, customerName: q.customerName,
        stockId: stk.id, demoVin: stk.demoVin, modelId: q.modelId, variantId: q.variantId,
        invoiceId: invId, branchId: q.branchId, coordinatorName: 'Harish Balaji',
        consultantId: q.consultantId, deliveryBay: pick(['Bay 1', 'Bay 2'], i),
        scheduledDate: delDate, scheduledTime: `${String(10 + (i % 6)).padStart(2, '0')}:30`,
        actualDeliveryDate: isDelivered ? delDate : undefined,
        odometerKm: isDelivered ? 24 + (i % 18) : undefined,
        keyCountHandedOver: isDelivered ? 2 : undefined,
        acknowledgementChecked: isDelivered,
        status: isDelivered ? 'Delivered' : i < 52 ? 'Ready' : 'Scheduled',
        notes: 'Demonstration handover workflow.', createdAt: ts, updatedAt: ts,
      });

      if (isDelivered) {
        warranties.push({
          id: `war_${i + 1}`, warrantyRef: `WAR-${String(3001 + i)}`,
          customerId: q.customerId, customerName: q.customerName,
          stockId: stk.id, demoVin: stk.demoVin, modelId: q.modelId, invoiceId: invId,
          branchId: q.branchId, provider: 'Poeage Demo Standard Warranty',
          startDate: delDate, endDate: day(1095 - (i % 60)), extended: q.extendedWarrantyPaise > 0,
          coverageTerms: 'Illustrative 3-year demonstration warranty terms.',
          status: i % 15 === 0 ? 'Claim Registered' : 'Active',
          createdAt: ts, updatedAt: ts,
        });
      }
    }
  }

  // Finance Partners (5) & Requests (50)
  const financePartners: FinancePartner[] = [
    { id: 'fp_1', code: 'FIN-APEX', name: 'Apex Auto Finance (Demo)', category: 'NBFC', contactPerson: 'Demo Desk A', phone: '+91 90030 11001', supportedCategories: ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MPV'], indicativeRatePct: 8.85, tenureOptionsMonths: [36, 48, 60, 72], notes: 'Fictional demo lending partner.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'fp_2', code: 'FIN-CRES', name: 'Crestline Vehicle Bank (Demo)', category: 'Bank', contactPerson: 'Demo Desk B', phone: '+91 90030 11002', supportedCategories: ['Sedan', 'SUV', 'Luxury Car', 'Electric Car'], indicativeRatePct: 8.5, tenureOptionsMonths: [36, 48, 60, 84], notes: 'Fictional demo lending partner.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'fp_3', code: 'FIN-GREN', name: 'GreenDrive EV Finance (Demo)', category: 'EV Specialist', contactPerson: 'Demo Desk C', phone: '+91 90030 11003', supportedCategories: ['Electric Car', 'Electric Two-Wheeler'], indicativeRatePct: 8.2, tenureOptionsMonths: [24, 36, 48, 60], notes: 'Fictional EV demo finance partner.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'fp_4', code: 'FIN-MOTO', name: 'RapidWheel Two-Wheeler Finance (Demo)', category: 'Two-Wheeler', contactPerson: 'Demo Desk D', phone: '+91 90030 11004', supportedCategories: ['Motorcycle', 'Scooter', 'Electric Two-Wheeler'], indicativeRatePct: 10.5, tenureOptionsMonths: [12, 24, 36], notes: 'Fictional demo partner.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'fp_5', code: 'FIN-COMM', name: 'Titan Commercial Finance (Demo)', category: 'Commercial', contactPerson: 'Demo Desk E', phone: '+91 90030 11005', supportedCategories: ['Light Commercial Vehicle', 'SUV'], indicativeRatePct: 9.4, tenureOptionsMonths: [24, 36, 48, 60], notes: 'Fictional demo partner.', active: true, createdAt: ts, updatedAt: ts },
  ];

  const financeRequests: FinanceRequest[] = bookings.slice(0, 50).map((b, i) => {
    const partner = pick(financePartners, i);
    const down = Math.round(b.agreedOnRoadPaise * 0.25);
    const loan = b.agreedOnRoadPaise - down;
    const emi = calculateEMI(loan, partner.indicativeRatePct, 60);
    return {
      id: `fin_${i + 1}`, requestRef: `FIN-${String(4001 + i)}`,
      customerId: b.customerId, customerName: b.customerName, bookingId: b.id,
      partnerId: partner.id, branchId: b.branchId,
      vehiclePricePaise: b.agreedOnRoadPaise, downPaymentPaise: down, loanAmountPaise: loan,
      interestRatePct: partner.indicativeRatePct, tenureMonths: 60,
      estimatedEmiPaise: emi.monthlyEmiPaise, applicationDate: b.bookingDate,
      docsComplete: i < 38, executiveName: 'Divya Krishnan',
      status: i < 28 ? 'Disbursement Recorded' : i < 36 ? 'Demonstration Approval Recorded' : i < 44 ? 'Under Review' : 'Documentation Pending',
      notes: 'Simulated finance coordination record.', createdAt: ts, updatedAt: ts,
    };
  });

  // Insurance (45) & Registration (50)
  const insuranceRecords: InsuranceRecord[] = bookings.slice(0, 45).map((b, i) => ({
    id: `ins_${i + 1}`, policyRef: `INS-DEMO-${String(5001 + i)}`,
    customerId: b.customerId, customerName: b.customerName, bookingId: b.id,
    modelId: b.modelId, variantId: b.variantId, branchId: b.branchId,
    providerName: pick(['ShieldGuard General (Demo)', 'Horizon Cover India (Demo)', 'SafeRoad Mutual (Demo)'], i),
    coverageCategory: i % 2 === 0 ? 'Zero-Depreciation (Demo)' : 'Comprehensive',
    quotedPremiumPaise: Math.round(b.agreedOnRoadPaise * 0.03),
    addOns: 'Return-to-invoice placeholder, Engine cover placeholder',
    quotationDate: b.bookingDate, startDate: day(-i), expiryDate: day(365 - i),
    executiveName: 'Divya Krishnan',
    status: i < 32 ? 'Demonstration Policy Recorded' : i < 40 ? 'Customer Selection Recorded' : 'Quotation Recorded',
    notes: 'Fictional insurance demonstration record.', createdAt: ts, updatedAt: ts,
  }));

  const registrationRecords: RegistrationRecord[] = bookings.slice(0, 50).map((b, i) => ({
    id: `reg_${i + 1}`, regRef: `REG-DEMO-${String(6001 + i)}`,
    customerId: b.customerId, customerName: b.customerName, bookingId: b.id,
    stockId: b.allocatedStockId, demoChassis: `CHDEM${String(800001 + i)}`,
    branchId: b.branchId, feeEstimatePaise: Math.round(b.agreedOnRoadPaise * 0.09),
    coordinatorName: 'Harish Balaji', checklistComplete: i < 35,
    demoRegNumber: i < 30 ? `DEMO-REG-${String(1000 + i)}` : undefined,
    expectedCompletionDate: day(5 - (i % 10)),
    status: i < 30 ? 'Completed — Demo' : i < 38 ? 'Processing — Demo' : i < 44 ? 'Submitted — Demo' : 'Documents Pending',
    notes: 'No real government portal connection.', createdAt: ts, updatedAt: ts,
  }));

  // Exchange Enquiries (35), Evaluations (25), Acquired (15), Credits (15)
  const exchangeEnquiries: ExchangeEnquiry[] = Array.from({ length: 35 }, (_, i) => {
    const c = pick(customers, i + 10);
    return {
      id: `exq_${i + 1}`, exchangeRef: `EXQ-${String(7001 + i)}`,
      customerId: c.id, customerName: c.name, desiredModelId: pick(models, i).id,
      existingBrand: pick(['Maruti Suzuki', 'Hyundai', 'Honda', 'Tata Motors'], i),
      existingModel: pick(['Swift Demo', 'i20 Demo', 'City Demo', 'Nexon Demo'], i),
      existingVariant: 'Mid', year: 2018 + (i % 6), fuelType: 'Petrol',
      transmission: i % 3 === 0 ? 'Automatic' : 'Manual',
      odometerKm: 28000 + i * 2100, ownerCount: 1 + (i % 2),
      condition: pick(['Excellent', 'Good', 'Average'] as const, i),
      expectedValuePaise: toPaise(380000 + (i % 8) * 65000),
      evaluationDate: day(-(i % 25)), evaluatorName: 'Senthil Murugan', branchId: c.branchId,
      status: i < 15 ? 'Approved' : i < 25 ? 'Evaluated' : 'Scheduled',
      notes: 'Demonstration exchange enquiry.', createdAt: ts, updatedAt: ts,
    };
  });

  const exchangeEvaluations: ExchangeEvaluation[] = exchangeEnquiries.slice(0, 25).map((ex, i) => {
    const base = ex.expectedValuePaise + toPaise(25000);
    const ageAdj = toPaise(30000);
    const condAdj = toPaise(15000);
    const refurb = toPaise(18000);
    const approved = Math.max(toPaise(100000), base - ageAdj - condAdj - refurb);
    return {
      id: `exv_${i + 1}`, evaluationRef: `EVL-${String(8001 + i)}`,
      exchangeEnquiryId: ex.id, customerId: ex.customerId, customerName: ex.customerName,
      vehicleLabel: `${ex.year} ${ex.existingBrand} ${ex.existingModel}`,
      branchId: ex.branchId, baselineValuePaise: base, ageAdjustmentPaise: ageAdj,
      conditionAdjustmentPaise: condAdj, refurbishmentEstimatePaise: refurb,
      approvedValuePaise: approved,
      exteriorGrade: pick(['A', 'B', 'C'] as const, i), interiorGrade: pick(['A', 'B'] as const, i),
      tyreCondition: 'Good (Demo observation)', serviceHistoryAvailable: i % 2 === 0,
      evaluatorName: 'Senthil Murugan', managerApproved: i < 15,
      evaluationDate: day(-(i % 20)), status: i < 15 ? 'Approved' : 'Pending',
      notes: 'Manually recorded demonstration valuation.', createdAt: ts, updatedAt: ts,
    };
  });

  const acquiredVehicles: AcquiredVehicle[] = exchangeEvaluations.slice(0, 15).map((ev, i) => {
    const ex = exchangeEnquiries[i];
    return {
      id: `acq_${i + 1}`, exchangeRef: ex.exchangeRef, customerId: ex.customerId,
      brand: ex.existingBrand, model: ex.existingModel, variant: ex.existingVariant,
      year: ex.year, demoIdentifier: `ACQ-DEMO-${String(100 + i)}`,
      acquisitionValuePaise: ev.approvedValuePaise,
      conditionGrade: ev.exteriorGrade, refurbishmentEstimatePaise: ev.refurbishmentEstimatePaise,
      branchId: ex.branchId, disposition: i % 3 === 0 ? 'Wholesale Disposal' : 'Retail Resale',
      status: i < 6 ? 'Ready for Resale' : i < 10 ? 'Awaiting Refurbishment' : 'Acquired',
      createdAt: ts, updatedAt: ts,
    };
  });

  const exchangeCredits: ExchangeCredit[] = acquiredVehicles.map((av, i) => {
    const allocated = i < 7 ? av.acquisitionValuePaise : 0;
    return {
      id: `exc_${i + 1}`, creditRef: `EXCR-${String(9001 + i)}`,
      customerId: av.customerId, customerName: exchangeEnquiries[i].customerName,
      exchangeRef: av.exchangeRef, acquiredVehicleId: av.id,
      approvedAmountPaise: av.acquisitionValuePaise, allocatedAmountPaise: allocated,
      remainingBalancePaise: av.acquisitionValuePaise - allocated,
      allocatedInvoiceId: i < 7 ? invoices[i]?.id : undefined,
      branchId: av.branchId,
      status: allocated > 0 ? 'Fully Allocated' : 'Available',
      createdAt: ts, updatedAt: ts,
    };
  });

  // Accessories (60)
  const accNames = [
    'All-Weather Floor Mats', 'Premium Seat Covers', 'Body Vehicle Cover', 'Mud Flap Kit',
    'Dual Dash Camera', 'Touch Infotainment Upgrade', 'Rear Parking Sensor Kit', 'Magnetic Mobile Holder',
    'Car Care Detailing Kit', 'Paint Protection Film Strip', 'Full-Face Touring Helmet', 'Riding Gloves Set',
    'Home EV Wall Charger', 'Boot Organiser Tray', 'Door Visor Set', 'Chrome Garnish Pack',
    'Wireless Charger Pad', 'Tyre Inflator (12V)', 'Trunk Mat Waterproof', 'Sunshade Set',
  ];
  const accessories: AccessoryProduct[] = Array.from({ length: 60 }, (_, i) => {
    const name = `${pick(accNames, i)} ${i >= 20 ? `Series ${Math.floor(i / 20) + 1}` : ''}`.trim();
    const cost = toPaise(800 + (i % 15) * 950);
    return {
      id: `acc_${i + 1}`, sku: `ACC-${String(1001 + i)}`, name,
      category: i % 5 === 0 ? 'Safety & Tech' : i % 5 === 1 ? 'Interior' : i % 5 === 2 ? 'Exterior' : i % 5 === 3 ? 'EV & Charging' : 'Care & Riding',
      compatibleCategories: i % 5 === 4 ? ['Motorcycle', 'Scooter', 'Electric Two-Wheeler'] : ['Hatchback', 'Sedan', 'Compact SUV', 'SUV', 'MPV', 'Electric Car'],
      purchaseCostPaise: cost, sellingPricePaise: Math.round(cost * 1.38),
      quantity: 8 + (i % 25), branchId: pick(branches, i).id,
      warehouse: 'Showroom Accessory Store', warrantyMonths: 12, active: true,
      createdAt: ts, updatedAt: ts,
    };
  });

  // Sales Targets (for current month)
  const salesTargets: SalesTarget[] = consultants.map((c, i) => ({
    id: `tgt_${i + 1}`, month: monthStr, branchId: c.branchId, consultantId: c.id,
    unitTarget: c.monthlyUnitTarget || 6,
    revenueTargetPaise: c.monthlyRevenueTargetPaise || toPaise(8000000),
    accessoryTargetPaise: toPaise(150000),
    notes: 'Monthly demonstration sales target.', createdAt: ts, updatedAt: ts,
  }));

  // After-Sales: Service Appointments (50), Job Cards (35), Reminders (40), Complaints (20), Feedbacks (50), Retention (30)
  const serviceAppointments: ServiceAppointment[] = Array.from({ length: 50 }, (_, i) => {
    const del = deliveries[i % deliveries.length];
    const offset = (i % 20) - 8;
    return {
      id: `srv_${i + 1}`, appointmentRef: `SRV-${String(1001 + i)}`,
      customerId: del.customerId, customerName: del.customerName,
      stockId: del.stockId, demoVin: del.demoVin, modelId: del.modelId, branchId: del.branchId,
      category: pick(['Scheduled Maintenance', 'General Inspection', 'Accessory Inspection', 'Warranty Assessment'] as const, i),
      date: day(offset), time: `${String(9 + (i % 7)).padStart(2, '0')}:30`,
      advisorName: 'Ganesh Moorthy', reportedConcerns: 'Routine check-up requested (Demo).',
      status: offset < -1 ? 'Completed' : offset === 0 ? 'Checked In' : 'Scheduled',
      createdAt: ts, updatedAt: ts,
    };
  });

  const jobCards: WorkshopJobCard[] = serviceAppointments.slice(0, 35).map((sa, i) => {
    const parts = toPaise(1200 + (i % 6) * 800);
    const labour = toPaise(900 + (i % 4) * 500);
    return {
      id: `jc_${i + 1}`, jobCardRef: `JC-${String(2001 + i)}`,
      appointmentId: sa.id, customerId: sa.customerId, customerName: sa.customerName,
      demoVin: sa.demoVin, modelId: sa.modelId, branchId: sa.branchId,
      technicianName: pick(['Tech Kumar', 'Tech Ravi', 'Tech Bala'], i),
      reportedConcern: sa.reportedConcerns, observations: 'Routine demonstration observations logged.',
      partsCostPaise: parts, labourCostPaise: labour, estimatedTotalPaise: parts + labour,
      completionDate: sa.status === 'Completed' ? sa.date : undefined,
      status: sa.status === 'Completed' ? 'Completed' : i % 3 === 0 ? 'In Progress' : 'Estimate Prepared',
      createdAt: ts, updatedAt: ts,
    };
  });

  const serviceReminders: ServiceReminder[] = warranties.slice(0, 40).map((w, i) => {
    const offset = (i % 24) - 6;
    return {
      id: `rem_${i + 1}`, reminderRef: `REM-${String(3001 + i)}`,
      customerId: w.customerId, customerName: w.customerName,
      demoVin: w.demoVin, modelId: w.modelId, branchId: w.branchId,
      lastServiceDate: day(-180), nextServiceDate: day(offset),
      assignedStaff: 'Nandhini Raj',
      status: offset < 0 ? 'Overdue' : offset === 0 ? 'Due Today' : 'Upcoming',
      createdAt: ts, updatedAt: ts,
    };
  });

  const complaints: CustomerComplaint[] = Array.from({ length: 20 }, (_, i) => {
    const del = deliveries[i % deliveries.length];
    return {
      id: `cmp_${i + 1}`, complaintNumber: `CMP-${String(4001 + i)}`,
      customerId: del.customerId, customerName: del.customerName, demoVin: del.demoVin,
      branchId: del.branchId,
      category: pick(['Delivery Delay', 'Documentation', 'Accessory Issue', 'Service Experience', 'Sales Communication'] as const, i),
      description: 'Demonstration customer concern logged for resolution tracking.',
      reportedDate: day(-(i + 1)), priority: i % 3 === 0 ? 'Hot' : 'Warm',
      assignedExecutive: 'Nandhini Raj', targetResolutionDate: day(3 - (i % 6)),
      resolutionNotes: i < 10 ? 'Resolved and confirmed with customer (Demo).' : undefined,
      status: i < 10 ? 'Resolved' : i < 15 ? 'Under Review' : 'Open',
      createdAt: ts, updatedAt: ts,
    };
  });

  const feedbacks: CustomerFeedback[] = deliveries.slice(0, 50).map((d, i) => ({
    id: `fbk_${i + 1}`, feedbackRef: `FBK-${String(5001 + i)}`,
    customerId: d.customerId, customerName: d.customerName, modelId: d.modelId, branchId: d.branchId,
    salesRating: 4 + (i % 2), testDriveRating: 4 + ((i + 1) % 2),
    deliveryRating: i % 5 === 0 ? 3 : 5, serviceRating: 4 + (i % 2),
    comments: 'Smooth showroom experience (Demonstration Feedback).',
    feedbackDate: day(-(i % 45)), createdAt: ts, updatedAt: ts,
  }));

  const retentionActivities: RetentionActivity[] = customers.slice(0, 30).map((c, i) => ({
    id: `ret_${i + 1}`, activityRef: `RET-${String(6001 + i)}`,
    customerId: c.id, customerName: c.name, branchId: c.branchId,
    type: pick(['Post-delivery follow-up', 'Service reminder', 'Warranty expiry reminder', 'Vehicle anniversary', 'Upgrade enquiry', 'Referral opportunity'] as const, i),
    dueDate: day((i % 20) - 4), assignedStaff: 'Nandhini Raj',
    status: i < 10 ? 'Completed' : i < 14 ? 'Overdue' : 'Scheduled',
    notes: 'Scheduled retention touchpoint (Demo).', createdAt: ts, updatedAt: ts,
  }));

  // Procurement: POs (35), Incoming (60 units across 20 records), Receipts (30), Purchase Invoices (30), Supplier Payments (20), Returns (4)
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 35 }, (_, i) => {
    const v = pick(variants, i * 2);
    const br = pick(branches, i);
    const qty = 2 + (i % 3);
    const freight = toPaise(15000 * qty);
    const sub = v.acquisitionCostPaise * qty;
    const tax = Math.round(sub * 0.28);
    return {
      id: `po_${i + 1}`, poNumber: `PO-${String(1001 + i)}`,
      supplierId: pick(suppliers.slice(0, 12), i).id, branchId: br.id,
      brandId: v.brandId, modelId: v.modelId, variantId: v.id,
      colour: pick(v.colours, i), quantity: qty, receivedQty: i < 20 ? qty : i < 26 ? 1 : 0,
      unitCostPaise: v.acquisitionCostPaise, freightPaise: freight, taxPaise: tax,
      totalPaise: sub + freight + tax,
      orderDate: day(-(i * 3 + 5)), expectedDate: day(i < 20 ? -(i % 10) : 6 + (i % 12)),
      status: i < 20 ? 'Fully Received' : i < 26 ? 'Partially Received' : 'Issued Locally',
      notes: 'Demonstration vehicle purchase order.', createdAt: ts, updatedAt: ts,
    };
  });

  const incomingVehicles: IncomingVehicle[] = purchaseOrders.slice(15, 35).map((po, i) => ({
    id: `inc_${i + 1}`, purchaseOrderId: po.id, poNumber: po.poNumber,
    brandId: po.brandId, modelId: po.modelId, variantId: po.variantId,
    colour: po.colour, orderedQty: 3, receivedQty: i < 5 ? 1 : 0,
    expectedDispatchDate: day(-2 + (i % 5)), expectedArrivalDate: day(2 + (i % 14)),
    allocationRef: `MFR-ALC-${String(200 + i)}`, branchId: po.branchId,
    status: i % 6 === 0 ? 'Delayed' : i < 8 ? 'In Transit' : i < 14 ? 'Dispatched' : 'Confirmed',
    notes: 'Incoming shipment tracked separately from sellable stock.', createdAt: ts, updatedAt: ts,
  }));

  const vehicleReceipts: VehicleReceipt[] = Array.from({ length: 30 }, (_, i) => {
    const po = purchaseOrders[i % purchaseOrders.length];
    const stk = vehicleStock[i];
    return {
      id: `rcpt_${i + 1}`, receiptNumber: `RCPT-${String(1001 + i)}`,
      purchaseOrderId: po.id, supplierId: po.supplierId, branchId: po.branchId,
      receiptDate: day(-(i + 2)), modelId: po.modelId, variantId: po.variantId,
      colour: po.colour, demoVin: stk.demoVin, demoChassis: stk.demoChassis,
      acquisitionCostPaise: po.unitCostPaise, condition: 'Accepted', stockId: stk.id,
      notes: 'Received into demonstration stockyard.', createdAt: ts, updatedAt: ts,
    };
  });

  const purchaseInvoices: PurchaseInvoice[] = Array.from({ length: 30 }, (_, i) => {
    const po = purchaseOrders[i % purchaseOrders.length];
    const paid = i < 18 ? po.totalPaise : i < 24 ? Math.round(po.totalPaise * 0.5) : 0;
    const out = po.totalPaise - paid;
    return {
      id: `pinv_${i + 1}`, invoiceNumber: `PINV-${String(2001 + i)}`,
      supplierId: po.supplierId, supplierInvoiceRef: `SUP-BILL-${3000 + i}`,
      receiptRef: vehicleReceipts[i]?.receiptNumber, branchId: po.branchId,
      invoiceDate: day(-(i * 2 + 4)), dueDate: day(20 - (i % 35)),
      amountPaise: po.totalPaise - po.taxPaise, taxPaise: po.taxPaise,
      totalPaise: po.totalPaise, paidPaise: paid, outstandingPaise: out,
      status: out === 0 ? 'Paid' : i % 4 === 0 ? 'Overdue' : paid > 0 ? 'Partially Paid' : 'Open',
      createdAt: ts, updatedAt: ts,
    };
  });

  const supplierPayments: SupplierPayment[] = purchaseInvoices.slice(0, 22).map((pi, i) => ({
    id: `spay_${i + 1}`, paymentRef: `SPAY-${String(3001 + i)}`,
    supplierId: pi.supplierId, purchaseInvoiceId: pi.id, branchId: pi.branchId,
    date: day(-(i + 1)), method: 'Bank Transfer',
    amountPaise: pi.paidPaise || Math.round(pi.totalPaise * 0.5),
    reference: `DEMO-NEFT-${5000 + i}`, notes: 'Demonstration supplier settlement.',
    createdAt: ts, updatedAt: ts,
  }));

  const purchaseReturns: PurchaseReturn[] = [
    {
      id: 'pret_1', returnRef: 'PRET-0001', supplierId: suppliers[0].id,
      stockId: vehicleStock[138].id, demoVin: vehicleStock[138].demoVin,
      branchId: vehicleStock[138].branchId, returnDate: day(-5),
      reason: 'Transit cosmetic dent noted during receiving check (Demo)',
      adjustmentPaise: vehicleStock[138].acquisitionCostPaise,
      approvedBy: 'Meenakshi Sundaram', status: 'Approved', createdAt: ts, updatedAt: ts,
    },
  ];

  // Transfers (15) & Audits (6)
  const transfers: VehicleTransfer[] = Array.from({ length: 15 }, (_, i) => {
    const stk = vehicleStock[i + 5];
    const dest = branches[(branches.findIndex((b) => b.id === stk.branchId) + 1) % branches.length];
    return {
      id: `trf_${i + 1}`, transferRef: `TRF-${String(101 + i)}`,
      stockId: stk.id, demoVin: stk.demoVin,
      sourceBranchId: stk.branchId, destinationBranchId: dest.id,
      transferDate: day(-(i * 2 + 1)), expectedReceiptDate: day(2 - (i % 5)),
      responsibleStaff: 'Senthil Murugan',
      reason: 'Branch demand rebalancing (Demo)',
      status: i < 8 ? 'Received' : i < 12 ? 'In Transit' : 'Approved',
      createdAt: ts, updatedAt: ts,
    };
  });

  const audits: StockAudit[] = branches.flatMap((br, bi) => [0, 1].map((n) => ({
    id: `aud_${bi * 2 + n + 1}`, auditNumber: `AUD-${br.code}-${n + 1}`,
    branchId: br.id, stockyard: br.stockyards[0],
    auditDate: day(-(n * 30 + bi * 5)), staffName: 'Senthil Murugan',
    expectedCount: 38 + bi * 5, verifiedCount: 38 + bi * 5 - (n === 0 && bi === 1 ? 1 : 0),
    missingCount: n === 0 && bi === 1 ? 1 : 0,
    discrepancyNotes: n === 0 && bi === 1 ? '1 unit moved to demo bay — log review pending.' : 'All verified.',
    status: n === 1 ? 'Approved' : 'Completed', createdAt: ts, updatedAt: ts,
  })));

  // Expenses (40)
  const EXP_CATS: Expense['category'][] = [
    'Showroom Rent', 'Staff Salaries', 'Electricity', 'Marketing', 'Vehicle Transportation',
    'Vehicle Preparation', 'Showroom Maintenance', 'Office Expenses', 'Demo Vehicle Expenses', 'Customer Hospitality',
  ];
  const expenses: Expense[] = Array.from({ length: 40 }, (_, i) => ({
    id: `exp_${i + 1}`, expenseRef: `EXP-${String(1001 + i)}`,
    branchId: pick(branches, i).id, date: day(-(i * 2 + 1)),
    category: pick(EXP_CATS, i),
    description: `${pick(EXP_CATS, i)} — Monthly operational expense (Demo)`,
    amountPaise: toPaise(i % 10 === 0 ? 185000 : i % 10 === 1 ? 420000 : 18000 + (i % 7) * 9500),
    method: i % 4 === 0 ? 'Cash' : 'Bank Transfer',
    payee: `Vendor ${i + 1} (Demo)`, approved: true, notes: 'Demonstration operating expense.',
    createdAt: ts, updatedAt: ts,
  }));

  // Cash Counter Sessions
  const cashSessions: CashCounterSession[] = branches.map((br, i) => ({
    id: `csh_${i + 1}`, sessionRef: `CSH-${br.code}-${format(now, 'ddMM')}`,
    branchId: br.id, date: day(0), cashierName: 'Raghavendra Iyer',
    openingBalancePaise: toPaise(50000),
    cashReceiptsPaise: toPaise(75000 + i * 25000),
    cashRefundsPaise: toPaise(0),
    cashExpensesPaise: toPaise(12000 + i * 3500),
    expectedClosingPaise: toPaise(50000 + 75000 + i * 25000 - (12000 + i * 3500)),
    status: 'Open', notes: 'Physical cash counter session (excludes bank/card/finance).',
    createdAt: ts, updatedAt: ts,
  }));

  // Notifications
  const notifications: NotificationItem[] = [
    { id: 'ntf_1', category: 'Follow-ups', priority: 'Hot', title: 'Overdue Customer Follow-ups', message: 'Several high-priority leads have follow-ups overdue.', linkTo: '/follow-ups', branchId: 'all', dedupeKey: 'overdue-fup', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_2', category: 'Test Drives', priority: 'Warm', title: 'Upcoming Test Drives Today', message: 'Check demo vehicle availability and consultant schedule.', linkTo: '/test-drives', branchId: 'all', dedupeKey: 'td-today', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_3', category: 'Bookings', priority: 'Hot', title: 'Bookings Awaiting Allocation', message: 'Confirmed customer bookings are ready for VIN allocation.', linkTo: '/allocations', branchId: 'all', dedupeKey: 'alloc-pending', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_4', category: 'Inventory', priority: 'Warm', title: 'Stock Ageing Review Suggested', message: 'Vehicles exceeding 90 days in stockyard require demand review.', linkTo: '/stock-ageing', branchId: 'all', dedupeKey: 'stock-age', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_5', category: 'Deliveries', priority: 'Hot', title: 'Deliveries Scheduled This Week', message: 'Ensure PDI and preparation checklists are signed off.', linkTo: '/deliveries', branchId: 'all', dedupeKey: 'del-week', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_6', category: 'After-Sales', priority: 'Warm', title: 'Customer Complaints Awaiting Review', message: 'Open complaints need executive response within target SLA.', linkTo: '/complaints', branchId: 'all', dedupeKey: 'cmp-open', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'ntf_7', category: 'Accounts', priority: 'Warm', title: 'Open Cash Counter Sessions', message: '3 branch cash counters are currently open for today.', linkTo: '/cash-counter', branchId: 'all', dedupeKey: 'cash-open', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
  ];

  // Initial activity log
  const activityLogs: ActivityLog[] = [
    { id: 'act_seed_1', userName: 'Arjun Karthik', role: 'admin', action: 'Initialized Demo Workspace', module: 'System', reference: 'SEED-V1', branchId: 'all', notes: 'Loaded coherent interconnected demonstration dataset.', createdAt: ts, updatedAt: ts },
  ];

  const sequences: DocumentSequence[] = [
    { prefix: 'ENQ', nextNumber: 1181 },
    { prefix: 'LD', nextNumber: 2151 },
    { prefix: 'TD', nextNumber: 3071 },
    { prefix: 'QT', nextNumber: 4101 },
    { prefix: 'BK', nextNumber: 5091 },
    { prefix: 'SO', nextNumber: 6061 },
    { prefix: 'INV', nextNumber: 7061 },
    { prefix: 'PAY', nextNumber: 2061 },
    { prefix: 'DEL', nextNumber: 9061 },
    { prefix: 'PDI', nextNumber: 8061 },
    { prefix: 'STK', nextNumber: 1141 },
    { prefix: 'PO', nextNumber: 1036 },
    { prefix: 'EXQ', nextNumber: 7036 },
    { prefix: 'SRV', nextNumber: 1051 },
    { prefix: 'CMP', nextNumber: 4021 },
    { prefix: 'CUS', nextNumber: 1101 },
    { prefix: 'TRF', nextNumber: 116 },
    { prefix: 'EXP', nextNumber: 1041 },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings);
    await db.sequences.bulkPut(sequences);
    await db.branches.bulkPut(branches);
    await db.staff.bulkPut(staff);
    await db.brands.bulkPut(brands);
    await db.models.bulkPut(models);
    await db.variants.bulkPut(variants);
    await db.suppliers.bulkPut(suppliers);
    await db.customers.bulkPut(customers);
    await db.enquiries.bulkPut(enquiries);
    await db.leads.bulkPut(leads);
    await db.followUps.bulkPut(followUps);
    await db.vehicleStock.bulkPut(vehicleStock);
    await db.vehicleMovements.bulkPut(vehicleMovements);
    await db.demoVehicles.bulkPut(demoVehicles);
    await db.testDrives.bulkPut(testDrives);
    await db.quotations.bulkPut(quotations);
    await db.discountApprovals.bulkPut(discountApprovals);
    await db.bookings.bulkPut(bookings);
    await db.cancellations.bulkPut(cancellations);
    await db.salesOrders.bulkPut(salesOrders);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.accessories.bulkPut(accessories);
    await db.salesTargets.bulkPut(salesTargets);
    await db.financePartners.bulkPut(financePartners);
    await db.financeRequests.bulkPut(financeRequests);
    await db.insuranceRecords.bulkPut(insuranceRecords);
    await db.registrationRecords.bulkPut(registrationRecords);
    await db.exchangeEnquiries.bulkPut(exchangeEnquiries);
    await db.exchangeEvaluations.bulkPut(exchangeEvaluations);
    await db.acquiredVehicles.bulkPut(acquiredVehicles);
    await db.exchangeCredits.bulkPut(exchangeCredits);
    await db.pdiRecords.bulkPut(pdiRecords);
    await db.preparations.bulkPut(preparations);
    await db.deliveries.bulkPut(deliveries);
    await db.warranties.bulkPut(warranties);
    await db.serviceAppointments.bulkPut(serviceAppointments);
    await db.jobCards.bulkPut(jobCards);
    await db.serviceReminders.bulkPut(serviceReminders);
    await db.complaints.bulkPut(complaints);
    await db.feedbacks.bulkPut(feedbacks);
    await db.retentionActivities.bulkPut(retentionActivities);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.incomingVehicles.bulkPut(incomingVehicles);
    await db.vehicleReceipts.bulkPut(vehicleReceipts);
    await db.purchaseInvoices.bulkPut(purchaseInvoices);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.purchaseReturns.bulkPut(purchaseReturns);
    await db.transfers.bulkPut(transfers);
    await db.audits.bulkPut(audits);
    await db.expenses.bulkPut(expenses);
    await db.cashSessions.bulkPut(cashSessions);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });
}

export async function resetDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase();
}
