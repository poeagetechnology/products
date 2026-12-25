import { db } from '../db';
import { createId, formatReferenceCode } from '../numbering';
import {
  CUSTOMER_CATEGORIES,
  CROP_TAGS,
  DEFAULT_APP_SETTINGS,
  EXPENSE_CATEGORIES,
  LEAD_SOURCES,
  LOCATIONS_TN,
  SERVICE_REQUEST_CATEGORIES,
  SPARE_PART_CATEGORIES,
} from '@/config/defaults';
import { daysAgoISO, daysFromNowISO, todayISO } from '@/utils/dates';
import { calculateDocumentTotals, calculateLineTotalPaise } from '@/domain/calculations';
import type {
  AMCContract,
  AttendanceRecord,
  Branch,
  Customer,
  CustomerEquipmentAsset,
  CustomerPayment,
  DeliveryRecord,
  DocumentRecord,
  Employee,
  EquipmentDemonstration,
  EquipmentReservation,
  ExchangeEnquiry,
  Expense,
  FarmProfile,
  FieldServiceWorkOrder,
  FinancingRecord,
  GoodsReceipt,
  InspectionRecord,
  InventoryBalance,
  Invoice,
  Lead,
  MachineryStockUnit,
  MaintenanceSchedule,
  MaterialIssue,
  MaterialRequest,
  MechanicStockAssignment,
  NotificationItem,
  OperatingHourRecord,
  Product,
  PurchaseOrder,
  PurchaseReturn,
  Quotation,
  RMARequest,
  SalesOrder,
  SeasonalPlan,
  ServicePackage,
  ServiceRequest,
  StockAdjustment,
  StockMovement,
  StockTransfer,
  SubsidyRecord,
  Supplier,
  SupplierPayment,
  Warehouse,
  WarrantyClaim,
  Workshop,
  WorkshopBay,
  WorkshopJobCard,
} from '@/types/erp';

// Deterministic pseudo-random generator for coherent repeatable seed data
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CUSTOMER_BASE_NAMES = [
  'Kumar Agricultural Farm',
  'Sri Murugan Farm Services',
  'Green Valley Agro Estate',
  'Kongu Farmers Collective',
  'Sunrise Agricultural Contractors',
  'Cauvery Farm Equipment Services',
  'Emerald Plantation',
  'Golden Harvest Agriculture',
  'Kongu Rural Machinery Services',
  'Sri Lakshmi Agro Farm',
  'Royal Agro Enterprises',
  'Western Hills Agricultural Estate',
  'Bhavani River Farms',
  'Sathy Agro Growers',
  'Nallur Organic Estates',
  'Kaveri Delta Farmers Co-op',
  'Palani Foothills Agro',
  'Noyyal Basin Farm Trust',
  'Thiruchengode Harvest Guild',
  'Amaravathi Agri Works',
];

const FIRST_NAMES = [
  'Karthik', 'Senthil', 'Murugan', 'Velu', 'Arun', 'Prakash', 'Suresh', 'Ramesh',
  'Dinesh', 'Vignesh', 'Sathish', 'Balaji', 'Manoj', 'Rajesh', 'Gopinath', 'Selvam',
  'Saravanan', 'Natraj', 'Shanmugam', 'Thirumalai', 'Palanisamy', 'Subramanian',
  'Kavitha', 'Lakshmi', 'Anitha', 'Priya', 'Meena', 'Revathi', 'Deepa', 'Geetha',
];

const LAST_NAMES = [
  'Rajan', 'Kumar', 'Gounder', 'Natarajan', 'Sundaram', 'Venkatesh', 'Pillai',
  'Selvaraj', 'Krishnan', 'Raman', 'Perumal', 'Murugesan', 'Balan', 'Vetrivel',
];

const MACHINERY_BRANDS = ['KisanKraft Demo', 'AgroPro Demo', 'FieldStar Demo', 'HarvestLine Demo', 'TerraDrive Demo'];

const MACHINERY_TEMPLATES = [
  { name: 'Compact 24 HP Tractor', category: 'Tractors', hp: 24, price: 465000, cost: 395000, engine: true, power: 'Diesel', drive: '4WD' },
  { name: '35 HP Agricultural Tractor', category: 'Tractors', hp: 35, price: 595000, cost: 505000, engine: true, power: 'Diesel', drive: '2WD' },
  { name: '45 HP Agricultural Tractor', category: 'Tractors', hp: 45, price: 740000, cost: 632000, engine: true, power: 'Diesel', drive: '2WD' },
  { name: '55 HP Agricultural Tractor', category: 'Tractors', hp: 55, price: 890000, cost: 760000, engine: true, power: 'Diesel', drive: '4WD' },
  { name: '65 HP Agricultural Tractor', category: 'Tractors', hp: 65, price: 1075000, cost: 915000, engine: true, power: 'Diesel', drive: '4WD' },
  { name: 'Mini 18 HP Orchard Tractor', category: 'Mini Tractors', hp: 18, price: 365000, cost: 310000, engine: true, power: 'Diesel', drive: '4WD' },
  { name: 'Power Tiller 12 HP', category: 'Power Tillers', hp: 12, price: 165000, cost: 138000, engine: true, power: 'Diesel', drive: 'Gear Drive' },
  { name: 'Power Tiller 15 HP', category: 'Power Tillers', hp: 15, price: 195000, cost: 164000, engine: true, power: 'Diesel', drive: 'Gear Drive' },
  { name: 'Mini Paddy Transplanter 4-Row', category: 'Paddy Transplanters', hp: 5, price: 285000, cost: 242000, engine: true, power: 'Petrol', drive: 'Self-Propelled' },
  { name: 'Agricultural Reaper 120 cm', category: 'Reapers', hp: 6, price: 125000, cost: 102000, engine: true, power: 'Diesel', drive: 'Self-Propelled' },
  { name: 'Combine Harvester Tracked', category: 'Combine Harvesters', hp: 75, price: 2250000, cost: 1930000, engine: true, power: 'Diesel', drive: 'Track Drive' },
  { name: 'Multi-Crop Thresher', category: 'Threshers', hp: undefined, price: 145000, cost: 120000, engine: false, power: 'PTO Driven', drive: undefined },
  { name: 'Brush Cutter Heavy Duty', category: 'Brush Cutters', hp: 2, price: 18500, cost: 14200, engine: true, power: 'Petrol', drive: undefined },
  { name: 'Solar Agricultural Pump 5 HP', category: 'Agricultural Pumps', hp: 5, price: 68000, cost: 55000, engine: false, power: 'Electric', drive: undefined },
  { name: 'Rectangular Hay Baler', category: 'Balers', hp: undefined, price: 325000, cost: 278000, engine: false, power: 'PTO Driven', drive: undefined },
];

const IMPLEMENT_TEMPLATES = [
  { name: 'Rotavator 6 Feet', category: 'Rotavators', price: 95000, cost: 79000 },
  { name: 'Rotavator 5 Feet', category: 'Rotavators', price: 82000, cost: 68000 },
  { name: 'Cultivator 9-Tyne Spring Loaded', category: 'Cultivators', price: 42000, cost: 34500 },
  { name: 'Cultivator 11-Tyne Rigid', category: 'Cultivators', price: 48000, cost: 39000 },
  { name: 'MB Plough 2-Bottom Hydraulic', category: 'Ploughs', price: 54000, cost: 44500 },
  { name: 'Disc Harrow 14-Disc Mounted', category: 'Disc Harrows', price: 68000, cost: 56000 },
  { name: 'Seed Drill 9-Row Zero-Till', category: 'Seed Drills', price: 78000, cost: 64500 },
  { name: 'Agricultural Trailer 5-Ton Tipping', category: 'Trailers', price: 115000, cost: 96000 },
  { name: 'Agricultural Trailer 3-Ton', category: 'Trailers', price: 89000, cost: 74000 },
  { name: 'Tractor Boom Sprayer 400L', category: 'Agricultural Sprayers', price: 32500, cost: 26000 },
];

const SPARE_PART_BASE = [
  { name: 'Engine Oil Filter', cat: 'Filters', price: 650, cost: 460 },
  { name: 'Air Filter Element', cat: 'Filters', price: 850, cost: 610 },
  { name: 'Fuel Filter Cartridge', cat: 'Filters', price: 450, cost: 310 },
  { name: 'Hydraulic Filter', cat: 'Filters', price: 1250, cost: 920 },
  { name: 'Drive Belt V-Type', cat: 'Belts', price: 950, cost: 670 },
  { name: 'Bearing Assembly 6308', cat: 'Bearings', price: 1850, cost: 1380 },
  { name: 'Hydraulic Hose High-Pressure', cat: 'Hydraulic Components', price: 1650, cost: 1190 },
  { name: 'Starter Motor Assembly', cat: 'Electrical Components', price: 8500, cost: 6600 },
  { name: 'Battery Unit 12V 88Ah', cat: 'Electrical Components', price: 6500, cost: 5100 },
  { name: 'Rotavator Tyne L-Type', cat: 'Blades and Tines', price: 480, cost: 330 },
  { name: 'Implement Bearing Housing', cat: 'Agricultural Implement Parts', price: 1150, cost: 840 },
  { name: 'Engine Oil 15W-40 (5L Can)', cat: 'Lubricants', price: 1450, cost: 1080 },
  { name: 'Transmission Oil (10L Can)', cat: 'Lubricants', price: 2400, cost: 1820 },
  { name: 'Radiator Fan Blade', cat: 'Cooling Components', price: 980, cost: 690 },
  { name: 'Front Tyre 6.00-16', cat: 'Tyres and Tubes', price: 5200, cost: 4100 },
  { name: 'Rear Tyre 13.6-28', cat: 'Tyres and Tubes', price: 18500, cost: 15200 },
  { name: 'Clutch Plate Assembly', cat: 'Transmission Components', price: 4200, cost: 3150 },
  { name: 'Alternator Assembly', cat: 'Electrical Components', price: 5600, cost: 4300 },
  { name: 'PTO Shaft Guard Kit', cat: 'Approved Replacement Accessories', price: 1950, cost: 1420 },
  { name: 'Fastener Bolt Kit M12', cat: 'Fasteners', price: 320, cost: 210 },
];

export async function seedDatabase(): Promise<void> {
  const rand = mulberry32(20261223);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const now = new Date().toISOString();

  // 1. Settings
  await db.settings.put({ ...DEFAULT_APP_SETTINGS, updatedAt: now });

  // 2. Branches (3), Warehouses (3), Workshops (4), Bays (12)
  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'BR-ERD',
      name: 'Erode Main Dealership',
      city: 'Erode',
      district: 'Erode',
      address: '142 Avinashi Road, Industrial Estate, Erode 638001',
      managerName: 'Senthil Rajan',
      phone: '+91 98XXX X1101',
      workingHours: '09:00 – 18:30',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'br-cbe',
      code: 'BR-CBE',
      name: 'Coimbatore West Branch',
      city: 'Coimbatore',
      district: 'Coimbatore',
      address: '78 Pollachi Main Road, Kurichi, Coimbatore 641021',
      managerName: 'Prakash Natarajan',
      phone: '+91 98XXX X1102',
      workingHours: '09:00 – 18:30',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'br-slm',
      code: 'BR-SLM',
      name: 'Salem Parts & Service Hub',
      city: 'Salem',
      district: 'Salem',
      address: '215 Five Roads Bypass, Salem 636004',
      managerName: 'Arun Sundaram',
      phone: '+91 98XXX X1103',
      workingHours: '09:00 – 18:30',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const warehouses: Warehouse[] = [
    {
      id: 'wh-erode',
      code: 'WH-ERD-01',
      name: 'Erode Machinery Showroom Stockyard',
      branchId: 'br-erode',
      city: 'Erode',
      type: 'Showroom Stockyard',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wh-cbe',
      code: 'WH-CBE-01',
      name: 'Coimbatore Agricultural Equipment Warehouse',
      branchId: 'br-cbe',
      city: 'Coimbatore',
      type: 'Equipment Warehouse',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'wh-slm',
      code: 'WH-SLM-01',
      name: 'Salem Spare Parts Distribution Centre',
      branchId: 'br-slm',
      city: 'Salem',
      type: 'Parts Distribution',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const workshops: Workshop[] = [
    { id: 'ws-erd-main', code: 'WS-ERD-1', name: 'Erode Tractor & Heavy Workshop', branchId: 'br-erode', address: 'Erode Stockyard Bay Block A', active: true, createdAt: now, updatedAt: now },
    { id: 'ws-erd-imp', code: 'WS-ERD-2', name: 'Erode Implements Service Shed', branchId: 'br-erode', address: 'Erode Stockyard Bay Block B', active: true, createdAt: now, updatedAt: now },
    { id: 'ws-cbe-main', code: 'WS-CBE-1', name: 'Coimbatore Agricultural Workshop', branchId: 'br-cbe', address: 'Kurichi Service Complex', active: true, createdAt: now, updatedAt: now },
    { id: 'ws-slm-main', code: 'WS-SLM-1', name: 'Salem Quick Service Workshop', branchId: 'br-slm', address: 'Salem Hub Service Wing', active: true, createdAt: now, updatedAt: now },
  ];

  // 3. Employees (28 total, 14 technicians)
  const employees: Employee[] = [];
  const deptSpecs: Array<{ dept: Employee['department']; role: Employee['role']; desig: string; count: number; isTech: boolean }> = [
    { dept: 'Administration', role: 'administrator', desig: 'Dealership Administrator', count: 2, isTech: false },
    { dept: 'Sales', role: 'sales_executive', desig: 'Sales Executive', count: 6, isTech: false },
    { dept: 'Delivery', role: 'delivery_coordinator', desig: 'Delivery Coordinator', count: 2, isTech: false },
    { dept: 'Inventory', role: 'stock_manager', desig: 'Stock Manager', count: 2, isTech: false },
    { dept: 'Procurement', role: 'purchase_manager', desig: 'Purchase Manager', count: 2, isTech: false },
    { dept: 'Accounts', role: 'accountant', desig: 'Accountant', count: 2, isTech: false },
    { dept: 'Workshop', role: 'workshop_manager', desig: 'Workshop Supervisor', count: 3, isTech: true },
    { dept: 'Workshop', role: 'field_technician', desig: 'Workshop Mechanic', count: 7, isTech: true },
    { dept: 'Field Service', role: 'field_technician', desig: 'Field Service Technician', count: 6, isTech: true },
  ];

  let empCounter = 1;
  for (const spec of deptSpecs) {
    for (let i = 0; i < spec.count; i++) {
      const br = branches[(empCounter - 1) % branches.length];
      const ws = workshops.find((w) => w.branchId === br.id) ?? workshops[0];
      const fn = FIRST_NAMES[(empCounter * 3) % FIRST_NAMES.length];
      const ln = LAST_NAMES[(empCounter * 5) % LAST_NAMES.length];
      const isTech = spec.isTech;
      employees.push({
        id: `emp-${empCounter}`,
        employeeId: `POEAGE-EMP-${String(empCounter).padStart(3, '0')}`,
        name: `${fn} ${ln}`,
        department: spec.dept,
        designation: spec.desig,
        role: spec.role,
        branchId: br.id,
        workshopId: isTech ? ws.id : undefined,
        phone: `+91 98XXX X${String(2000 + empCounter)}`,
        email: `${fn.toLowerCase()}.${ln.toLowerCase()}${empCounter}@example.com`,
        joiningDate: daysAgoISO(180 + Math.floor(rand() * 900)),
        isTechnician: isTech,
        specializations: isTech
          ? [pick(['Tractor Service', 'Agricultural Equipment Service', 'Implement Service', 'Field Service', 'Hydraulic Service Documentation', 'Electrical Equipment Service'])]
          : [],
        serviceLocalities: isTech ? [br.city, pick(LOCATIONS_TN).village] : [],
        experienceYears: 2 + Math.floor(rand() * 12),
        workingHours: '09:00 – 18:00',
        availability: rand() > 0.12 ? 'Available' : 'Busy',
        status: 'Active',
        createdAt: now,
        updatedAt: now,
      });
      empCounter++;
    }
  }

  const salesExecs = employees.filter((e) => e.role === 'sales_executive');
  const technicians = employees.filter((e) => e.isTechnician);
  const coordinators = employees.filter((e) => e.role === 'delivery_coordinator' || e.role === 'administrator');

  const workshopBays: WorkshopBay[] = [];
  let bayIdx = 1;
  for (const ws of workshops) {
    for (let b = 1; b <= 3; b++) {
      workshopBays.push({
        id: `bay-${bayIdx}`,
        code: `${ws.code}-B${b}`,
        workshopId: ws.id,
        branchId: ws.branchId,
        name: `${ws.name.split(' ')[0]} Bay ${b}`,
        supportedCategories: b === 3 ? ['Rotavators', 'Cultivators', 'Seed Drills', 'Trailers'] : ['Tractors', 'Mini Tractors', 'Power Tillers', 'Combine Harvesters'],
        capacity: b === 1 ? 2 : 1,
        assignedMechanicId: technicians[(bayIdx - 1) % technicians.length]?.id,
        status: 'Available',
        createdAt: now,
        updatedAt: now,
      });
      bayIdx++;
    }
  }

  // 4. Suppliers (18)
  const suppliers: Supplier[] = [];
  const supCategories = [
    'Tractor Supplier',
    'Agricultural Machinery Supplier',
    'Implements Manufacturer',
    'Spare Parts Distributor',
    'Lubricant Supplier',
    'Workshop Consumables Supplier',
    'Equipment Accessories Supplier',
  ];
  for (let i = 1; i <= 18; i++) {
    const loc = LOCATIONS_TN[(i * 2) % LOCATIONS_TN.length];
    suppliers.push({
      id: `sup-${i}`,
      supplierCode: formatReferenceCode('POEAGE-SUP', i),
      name: `${MACHINERY_BRANDS[i % MACHINERY_BRANDS.length].replace(' Demo', '')} ${['Industries', 'Distributors', 'Components', 'Supplies', 'Enterprises'][i % 5]} ${i}`,
      category: supCategories[i % supCategories.length],
      contactPerson: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]}`,
      phone: `+91 97XXX X${String(3000 + i)}`,
      email: `supplier${i}@example.com`,
      address: `${20 + i} Industrial Estate, ${loc.village}`,
      city: loc.village,
      taxRef: `33AABCS${String(1000 + i)}A1Z2`,
      paymentTerms: pick(['Net 30 Days', 'Net 15 Days', 'Net 45 Days']),
      leadTimeDays: 5 + Math.floor(rand() * 20),
      warrantySupport: 'Standard demo manufacturer support reference',
      preferred: i <= 6,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
  }

  // 5. Products (machinery + implements + spare parts)
  const products: Product[] = [];
  let prodIdx = 1;

  // Machinery models (30 variants across templates & brands)
  for (let i = 0; i < 30; i++) {
    const tpl = MACHINERY_TEMPLATES[i % MACHINERY_TEMPLATES.length];
    const brand = MACHINERY_BRANDS[i % MACHINERY_BRANDS.length];
    const series = `${brand.slice(0, 2).toUpperCase()}-${100 + i}`;
    const priceJitter = Math.round(((rand() - 0.5) * 0.08) * tpl.price);
    const sellRupees = i < MACHINERY_TEMPLATES.length ? tpl.price : Math.round((tpl.price + priceJitter) / 500) * 500;
    const costRupees = Math.round(sellRupees * (tpl.cost / tpl.price));
    products.push({
      id: `prod-mch-${prodIdx}`,
      sku: `MCH-${String(prodIdx).padStart(4, '0')}`,
      name: i < MACHINERY_TEMPLATES.length ? tpl.name : `${brand.replace(' Demo', '')} ${tpl.name}`,
      type: 'machinery',
      category: tpl.category,
      brand,
      model: series,
      horsepower: tpl.hp,
      capacity: tpl.hp ? `${tpl.hp} HP Class` : 'Standard Duty',
      powerType: tpl.power,
      driveType: tpl.drive,
      description: `Fictional demonstration specification for ${tpl.name}. Verify actual specifications with applicable manufacturer documentation.`,
      unit: 'Unit',
      purchasePricePaise: costRupees * 100,
      sellingPricePaise: sellRupees * 100,
      taxPercent: 12,
      warrantyMonths: tpl.category === 'Tractors' || tpl.category === 'Combine Harvesters' ? 24 : 12,
      serialTracked: true,
      requiresEngineChassis: tpl.engine,
      reorderLevel: 2,
      preferredSupplierId: suppliers[i % 6].id,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    prodIdx++;
  }

  // Implements (20)
  for (let i = 0; i < 20; i++) {
    const tpl = IMPLEMENT_TEMPLATES[i % IMPLEMENT_TEMPLATES.length];
    const brand = MACHINERY_BRANDS[(i + 2) % MACHINERY_BRANDS.length];
    products.push({
      id: `prod-imp-${prodIdx}`,
      sku: `IMP-${String(prodIdx).padStart(4, '0')}`,
      name: i < IMPLEMENT_TEMPLATES.length ? tpl.name : `${brand.replace(' Demo', '')} ${tpl.name} Pro`,
      type: 'implement',
      category: tpl.category,
      brand,
      model: `IMP-${200 + i}`,
      dimensions: `${4 + (i % 5)} ft working width (demo)`,
      attachmentSpec: '3-Point Hitch Reference (verify compatibility)',
      compatibleProductIds: [products[i % 5].id, products[(i + 1) % 5].id],
      description: `Agricultural implement catalogue record. Compatibility requires explicit maintained catalogue reference.`,
      unit: 'Unit',
      purchasePricePaise: tpl.cost * 100,
      sellingPricePaise: tpl.price * 100,
      taxPercent: 12,
      warrantyMonths: 12,
      serialTracked: true,
      requiresEngineChassis: false,
      reorderLevel: 3,
      preferredSupplierId: suppliers[6 + (i % 4)].id,
      active: true,
      createdAt: now,
      updatedAt: now,
    });
    prodIdx++;
  }

  // Spare parts (60)
  const sparePartProducts: Product[] = [];
  for (let i = 0; i < 60; i++) {
    const tpl = SPARE_PART_BASE[i % SPARE_PART_BASE.length];
    const variantSuffix = i < SPARE_PART_BASE.length ? '' : ` Mk-${Math.floor(i / SPARE_PART_BASE.length) + 1}`;
    const p: Product = {
      id: `prod-prt-${prodIdx}`,
      sku: `PRT-${String(prodIdx).padStart(4, '0')}`,
      name: `${tpl.name}${variantSuffix}`,
      type: 'spare_part',
      category: SPARE_PART_CATEGORIES[i % SPARE_PART_CATEGORIES.length] || tpl.cat,
      brand: MACHINERY_BRANDS[i % MACHINERY_BRANDS.length],
      model: `PN-${1000 + i * 7}`,
      compatibleProductIds: [products[i % 6].id],
      description: `Fictional spare part catalogue item. Confirm explicit equipment compatibility before issue.`,
      unit: tpl.name.includes('Can') ? 'Can' : tpl.name.includes('Kit') ? 'Kit' : 'Pcs',
      purchasePricePaise: tpl.cost * 100,
      sellingPricePaise: tpl.price * 100,
      taxPercent: 18,
      warrantyMonths: 6,
      serialTracked: false,
      requiresEngineChassis: false,
      reorderLevel: 8 + (i % 10),
      preferredSupplierId: suppliers[10 + (i % 8)].id,
      active: true,
      createdAt: now,
      updatedAt: now,
    };
    products.push(p);
    sparePartProducts.push(p);
    prodIdx++;
  }

  const machineryProducts = products.filter((p) => p.type === 'machinery' || p.type === 'implement');

  // 6. Customers (60) & Farm Profiles (75)
  const customers: Customer[] = [];
  const farmProfiles: FarmProfile[] = [];
  for (let i = 1; i <= 60; i++) {
    const loc = LOCATIONS_TN[i % LOCATIONS_TN.length];
    const exec = salesExecs[i % salesExecs.length];
    const br = branches[i % branches.length];
    const baseName = i <= CUSTOMER_BASE_NAMES.length
      ? CUSTOMER_BASE_NAMES[i - 1]
      : `${FIRST_NAMES[i % FIRST_NAMES.length]} ${pick(['Agro Farm', 'Farm Services', 'Plantation', 'Agri Works', 'Estates'])} ${i}`;
    const contact = `${FIRST_NAMES[(i * 2) % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`;
    const cust: Customer = {
      id: `cus-${i}`,
      customerCode: formatReferenceCode('POEAGE-CUS', i),
      name: baseName,
      businessName: i % 3 === 0 ? baseName : undefined,
      contactPerson: contact,
      phone: `+91 98XXX X${String(4000 + i)}`,
      email: `farmer${i}@example.com`,
      village: loc.village,
      taluk: loc.taluk,
      district: loc.district,
      state: 'Tamil Nadu',
      postalCode: `638${String(100 + (i % 80))}`,
      billingAddress: `${10 + i}, Main Road, ${loc.village}, ${loc.district}`,
      category: CUSTOMER_CATEGORIES[i % CUSTOMER_CATEGORIES.length],
      paymentTerms: pick(['Net 15 Days', 'Net 30 Days', 'Due on Delivery']),
      assignedExecutiveId: exec.id,
      branchId: br.id,
      notes: 'Fictional demonstration customer record.',
      status: 'Active',
      createdAt: daysAgoISO(120 + Math.floor(rand() * 300)),
      updatedAt: now,
    };
    customers.push(cust);

    const farmCount = i <= 15 ? 2 : 1;
    for (let f = 1; f <= farmCount; f++) {
      const fIdx = farmProfiles.length + 1;
      farmProfiles.push({
        id: `farm-${fIdx}`,
        farmRef: formatReferenceCode('POEAGE-FARM', fIdx),
        customerId: cust.id,
        farmName: `${cust.name.split(' ')[0]} ${f === 1 ? 'North Plot' : 'East Orchard'}`,
        village: loc.village,
        district: loc.district,
        landArea: Number((2.5 + rand() * 38).toFixed(1)),
        areaUnit: f % 4 === 0 ? 'Hectares' : 'Acres',
        crops: [pick(CROP_TAGS), pick(CROP_TAGS)].filter((v, idx, a) => a.indexOf(v) === idx),
        irrigationType: pick(['Canal', 'Borewell', 'Drip', 'Rainfed', 'Mixed']),
        existingEquipment: rand() > 0.4 ? '1× Legacy Tractor (Customer Reported)' : 'None reported',
        machineryRequirements: pick(['Land preparation', 'Harvesting window', 'Inter-cultivation', 'Haulage']),
        preferredLocality: loc.village,
        seasonalPeriods: pick(['June–Sept (Kharif)', 'Oct–Jan (Rabi)', 'Feb–May (Summer)']),
        createdAt: cust.createdAt,
        updatedAt: now,
      });
    }
  }

  // 7. Serialized Machinery Stock Units (110 units)
  const machineryStockUnits: MachineryStockUnit[] = [];
  for (let i = 1; i <= 110; i++) {
    const prod = machineryProducts[(i - 1) % machineryProducts.length];
    const wh = warehouses[(i - 1) % warehouses.length];
    const br = branches.find((b) => b.id === wh.branchId) ?? branches[0];
    const purchaseDate = daysAgoISO(15 + Math.floor(rand() * 340));
    const statusRoll = i <= 40 ? 'Available' : i <= 58 ? 'Sold and Delivered' : i <= 72 ? 'Reserved' : i <= 82 ? 'Demonstration Unit' : i <= 92 ? 'Ready for Delivery' : i <= 102 ? 'Inspection Pending' : 'Available';
    machineryStockUnits.push({
      id: `mch-${i}`,
      unitCode: formatReferenceCode('POEAGE-MCH', i),
      productId: prod.id,
      branchId: br.id,
      warehouseId: wh.id,
      serialNumber: `SER-POEAGE-26-${String(10000 + i)}`,
      engineNumber: prod.requiresEngineChassis ? `ENG-Poeage-${String(50000 + i * 3)}` : undefined,
      chassisNumber: prod.requiresEngineChassis ? `CHS-Poeage-${String(80000 + i * 7)}` : undefined,
      supplierId: prod.preferredSupplierId,
      purchaseDate,
      purchaseCostPaise: prod.purchasePricePaise,
      sellingPricePaise: prod.sellingPricePaise,
      condition: i > 105 ? 'Used Exchange' : statusRoll === 'Demonstration Unit' ? 'Demo Fleet' : 'New',
      status: statusRoll,
      createdAt: purchaseDate,
      updatedAt: now,
    });
  }

  // 8. Leads (55)
  const leads: Lead[] = [];
  const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Requirement Recorded', 'Demonstration Scheduled', 'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  for (let i = 1; i <= 55; i++) {
    const loc = LOCATIONS_TN[i % LOCATIONS_TN.length];
    const exec = salesExecs[i % salesExecs.length];
    const br = branches[i % branches.length];
    const cust = i <= 35 ? customers[i - 1] : undefined;
    const prod = machineryProducts[i % machineryProducts.length];
    const status = leadStatuses[i % leadStatuses.length];
    leads.push({
      id: `lead-${i}`,
      leadCode: formatReferenceCode('POEAGE-ALD', i),
      customerId: cust?.id,
      customerName: cust ? cust.name : `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[i % LAST_NAMES.length]} Farm`,
      phone: `+91 98XXX X${String(5000 + i)}`,
      village: loc.village,
      taluk: loc.taluk,
      district: loc.district,
      customerCategory: CUSTOMER_CATEGORIES[i % CUSTOMER_CATEGORIES.length],
      farmSizeReported: `${3 + (i % 25)} Acres`,
      primaryCrop: pick(CROP_TAGS),
      interestedCategory: prod.category,
      preferredModel: prod.name,
      estimatedValuePaise: prod.sellingPricePaise,
      existingMachinery: i % 3 === 0 ? 'Old 35HP Tractor (Customer Reported)' : undefined,
      exchangeEnquiry: i % 4 === 0,
      financingRequired: i % 3 === 0,
      preferredDemoDate: daysFromNowISO((i % 20) - 5),
      source: pick(LEAD_SOURCES),
      assignedExecutiveId: exec.id,
      branchId: br.id,
      nextFollowUp: daysFromNowISO((i % 14) - 2),
      status,
      notes: 'Simulated enquiry record for dealership pipeline.',
      followUps: [
        { id: createId(), date: daysAgoISO(3 + (i % 10)), note: 'Initial requirement call recorded.', by: exec.name },
      ],
      createdAt: daysAgoISO(5 + Math.floor(rand() * 90)),
      updatedAt: now,
    });
  }

  // 9. Equipment Demonstrations (32)
  const demoUnits = machineryStockUnits.filter((u) => u.status === 'Demonstration Unit');
  const demonstrations: EquipmentDemonstration[] = [];
  for (let i = 1; i <= 32; i++) {
    const cust = customers[i % customers.length];
    const farm = farmProfiles.find((f) => f.customerId === cust.id);
    const unit = demoUnits[i % demoUnits.length] ?? machineryStockUnits[0];
    const exec = salesExecs[i % salesExecs.length];
    const op = technicians[i % technicians.length];
    const isPast = i <= 18;
    demonstrations.push({
      id: `demo-${i}`,
      demoCode: formatReferenceCode('POEAGE-DEMO', i),
      customerId: cust.id,
      farmId: farm?.id,
      leadId: leads[i % leads.length]?.id,
      productId: unit.productId,
      machineryUnitId: unit.id,
      assignedExecutiveId: exec.id,
      operatorId: op.id,
      branchId: cust.branchId,
      demoDate: isPast ? daysAgoISO(2 + i * 2) : daysFromNowISO(1 + (i - 18)),
      windowStart: i % 2 === 0 ? '09:30' : '14:00',
      windowEnd: i % 2 === 0 ? '11:30' : '16:00',
      location: `${cust.village}, ${cust.district}`,
      requirements: 'Customer-requested field demonstration (administrative schedule only).',
      feedback: isPast ? 'Customer expressed positive interest in dealership package.' : undefined,
      followUpDate: isPast ? daysFromNowISO(2) : undefined,
      status: isPast ? 'Completed' : i % 3 === 0 ? 'Assigned' : 'Scheduled',
      createdAt: daysAgoISO(15 + i),
      updatedAt: now,
    });
  }

  // 10. Quotations (45), Sales Orders (36), Reservations (14), Inspections (26), Deliveries (18), Assets (42)
  const quotations: Quotation[] = [];
  const salesOrders: SalesOrder[] = [];
  const reservations: EquipmentReservation[] = [];
  const inspectionRecords: InspectionRecord[] = [];
  const deliveries: DeliveryRecord[] = [];
  const customerEquipment: CustomerEquipmentAsset[] = [];

  for (let i = 1; i <= 45; i++) {
    const cust = customers[(i - 1) % customers.length];
    const farm = farmProfiles.find((f) => f.customerId === cust.id);
    const prod = machineryProducts[(i - 1) % machineryProducts.length];
    const exec = salesExecs[i % salesExecs.length];
    const lineCalc = calculateLineTotalPaise(1, prod.sellingPricePaise, 0, prod.taxPercent);
    const items = [
      {
        id: createId(),
        productId: prod.id,
        description: `${prod.name} (${prod.model})`,
        quantity: 1,
        unitPricePaise: prod.sellingPricePaise,
        discountPaise: i % 5 === 0 ? 1500000 : 0,
        taxPercent: prod.taxPercent,
        totalPaise: lineCalc.totalPaise,
      },
    ];
    const totals = calculateDocumentTotals(items, 500000, 0, 0, 'nearest_rupee');
    const qDate = daysAgoISO(5 + i * 3);
    const status: Quotation['status'] =
      i <= 18 ? 'Converted' : i <= 26 ? 'Approved' : i <= 34 ? 'Issued' : i <= 40 ? 'Negotiation' : 'Draft';
    quotations.push({
      id: `qtn-${i}`,
      quotationCode: formatReferenceCode('POEAGE-QTN', i),
      revision: 1,
      type: prod.type === 'implement' ? 'Implements Package' : prod.category === 'Tractors' ? 'New Tractor Sale' : 'Agricultural Machinery Sale',
      customerId: cust.id,
      farmId: farm?.id,
      leadId: leads[i % leads.length]?.id,
      branchId: cust.branchId,
      quotationDate: qDate,
      validUntil: daysFromNowISO(30 - (i % 15)),
      assignedExecutiveId: exec.id,
      items,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: totals.discountPaise,
      taxPaise: totals.taxPaise,
      transportChargePaise: 500000,
      otherChargePaise: 0,
      exchangeAllowancePaise: 0,
      totalPaise: totals.totalPaise,
      paymentTerms: cust.paymentTerms,
      warrantySummary: `${prod.warrantyMonths} months indicative manufacturer warranty reference`,
      status,
      createdAt: qDate,
      updatedAt: now,
    });
  }

  const deliveredStockUnits = machineryStockUnits.filter((u) => u.status === 'Sold and Delivered');
  const reservedStockUnits = machineryStockUnits.filter((u) => u.status === 'Reserved');

  for (let i = 1; i <= 36; i++) {
    const qtn = quotations[i - 1];
    const cust = customers.find((c) => c.id === qtn.customerId) ?? customers[0];
    const wh = warehouses.find((w) => w.branchId === cust.branchId) ?? warehouses[0];
    const isDelivered = i <= deliveredStockUnits.length;
    const isReserved = !isDelivered && i - deliveredStockUnits.length <= reservedStockUnits.length;
    const unit = isDelivered
      ? deliveredStockUnits[i - 1]
      : isReserved
      ? reservedStockUnits[i - deliveredStockUnits.length - 1]
      : undefined;
    const soId = `so-${i}`;
    const soCode = formatReferenceCode('POEAGE-SO', i);
    const status: SalesOrder['status'] = isDelivered
      ? 'Delivered'
      : isReserved
      ? 'Machinery Reserved'
      : i % 2 === 0
      ? 'Confirmed'
      : 'Inspection Pending';

    salesOrders.push({
      id: soId,
      orderCode: soCode,
      customerId: cust.id,
      farmId: qtn.farmId,
      quotationId: qtn.id,
      branchId: cust.branchId,
      warehouseId: wh.id,
      orderDate: qtn.quotationDate,
      expectedDeliveryDate: isDelivered ? daysAgoISO(3 + i * 2) : daysFromNowISO(2 + i),
      assignedExecutiveId: qtn.assignedExecutiveId,
      items: qtn.items,
      allocatedUnitIds: unit ? [unit.id] : [],
      subtotalPaise: qtn.subtotalPaise,
      discountPaise: qtn.discountPaise,
      taxPaise: qtn.taxPaise,
      transportChargePaise: qtn.transportChargePaise,
      exchangeCreditPaise: 0,
      totalPaise: qtn.totalPaise,
      paymentTerms: qtn.paymentTerms,
      status,
      createdAt: qtn.quotationDate,
      updatedAt: now,
    });

    qtn.convertedOrderId = soId;

    if (unit) {
      unit.salesOrderId = soId;
      unit.customerId = cust.id;
    }

    if (isReserved && unit) {
      const resId = `res-${reservations.length + 1}`;
      reservations.push({
        id: resId,
        reservationCode: formatReferenceCode('POEAGE-RES', reservations.length + 1),
        customerId: cust.id,
        salesOrderId: soId,
        machineryUnitId: unit.id,
        warehouseId: unit.warehouseId,
        branchId: unit.branchId,
        reservationDate: daysAgoISO(2 + (i % 10)),
        expiryDate: daysFromNowISO(12 - (i % 10)),
        bookingAmountPaise: 2500000, // ₹25,000
        assignedExecutiveId: qtn.assignedExecutiveId,
        status: i % 5 === 0 ? 'Expiring Soon' : 'Active',
        createdAt: daysAgoISO(2),
        updatedAt: now,
      });
      unit.reservationId = resId;
    }

    if (unit && i <= 26) {
      const pdiId = `pdi-${inspectionRecords.length + 1}`;
      inspectionRecords.push({
        id: pdiId,
        pdiCode: formatReferenceCode('POEAGE-PDI', inspectionRecords.length + 1),
        salesOrderId: soId,
        machineryUnitId: unit.id,
        branchId: cust.branchId,
        inspectorId: coordinators[i % coordinators.length]?.id,
        inspectionDate: isDelivered ? daysAgoISO(5 + i * 2) : daysFromNowISO(1),
        checklist: [
          { label: 'Machinery identity confirmed', checked: true },
          { label: 'Required documentation recorded', checked: isDelivered || i % 2 === 0 },
          { label: 'Manufacturer checklist reference attached', checked: isDelivered },
          { label: 'Outstanding observations documented', checked: isDelivered },
          { label: 'Accessories reconciled', checked: isDelivered },
          { label: 'Professional review recorded', checked: isDelivered },
          { label: 'Customer delivery readiness reviewed', checked: isDelivered },
        ],
        observations: 'Administrative PDI documentation record (not a safety certification).',
        status: isDelivered ? 'Recorded Complete' : 'Scheduled',
        createdAt: daysAgoISO(5),
        updatedAt: now,
      });

      if (isDelivered) {
        const dlvId = `dlv-${deliveries.length + 1}`;
        const assetId = `ast-${customerEquipment.length + 1}`;
        const prod = products.find((p) => p.id === unit.productId) ?? machineryProducts[0];
        const dlvDate = daysAgoISO(10 + i * 6);
        deliveries.push({
          id: dlvId,
          deliveryCode: formatReferenceCode('POEAGE-DLV', deliveries.length + 1),
          salesOrderId: soId,
          customerId: cust.id,
          farmId: qtn.farmId,
          branchId: cust.branchId,
          machineryUnitId: unit.id,
          deliveryDate: dlvDate,
          coordinatorId: coordinators[i % coordinators.length]?.id,
          transportRef: `DEMO-TRN-${100 + i}`,
          pdiId,
          includedAccessories: 'Standard tool kit & owner documentation booklet',
          warrantyMonths: prod.warrantyMonths,
          handoverNotes: 'Handover recorded in demonstration environment.',
          status: 'Handover Recorded',
          assetId,
          createdAt: dlvDate,
          updatedAt: now,
        });

        unit.assetId = assetId;
        customerEquipment.push({
          id: assetId,
          assetCode: formatReferenceCode('POEAGE-AST', customerEquipment.length + 1),
          customerId: cust.id,
          farmId: qtn.farmId,
          productId: prod.id,
          machineryUnitId: unit.id,
          deliveryId: dlvId,
          branchId: cust.branchId,
          category: prod.category,
          brand: prod.brand,
          model: prod.model,
          serialNumber: unit.serialNumber,
          engineNumber: unit.engineNumber,
          chassisNumber: unit.chassisNumber,
          deliveryDate: dlvDate,
          recordedHours: 40 + i * 28,
          warrantyStart: dlvDate,
          warrantyExpiry: daysFromNowISO(prod.warrantyMonths * 30 - (10 + i * 6)),
          lastServiceDate: daysAgoISO(15 + (i % 45)),
          nextMaintenanceDate: daysFromNowISO((i % 60) - 10),
          nextMaintenanceHours: 100 + i * 28 + 150,
          status: i % 8 === 0 ? 'Under Service' : 'Active',
          createdAt: dlvDate,
          updatedAt: now,
        });
      }
    }
  }

  // Add additional historical customer equipment assets (total 42)
  for (let i = customerEquipment.length + 1; i <= 42; i++) {
    const cust = customers[i % customers.length];
    const prod = machineryProducts[i % machineryProducts.length];
    const dlvDate = daysAgoISO(120 + i * 8);
    customerEquipment.push({
      id: `ast-${i}`,
      assetCode: formatReferenceCode('POEAGE-AST', i),
      customerId: cust.id,
      farmId: farmProfiles.find((f) => f.customerId === cust.id)?.id,
      productId: prod.id,
      branchId: cust.branchId,
      category: prod.category,
      brand: prod.brand,
      model: prod.model,
      serialNumber: `SER-HIST-25-${String(20000 + i)}`,
      engineNumber: prod.requiresEngineChassis ? `ENG-HIST-${String(60000 + i)}` : undefined,
      chassisNumber: prod.requiresEngineChassis ? `CHS-HIST-${String(90000 + i)}` : undefined,
      deliveryDate: dlvDate,
      recordedHours: 180 + i * 35,
      warrantyStart: dlvDate,
      warrantyExpiry: daysFromNowISO(200 - i * 8),
      lastServiceDate: daysAgoISO(20 + (i % 50)),
      nextMaintenanceDate: daysFromNowISO((i % 40) - 12),
      nextMaintenanceHours: 300 + i * 35,
      status: 'Active',
      createdAt: dlvDate,
      updatedAt: now,
    });
  }

  // 11. Exchange Enquiries (10), Financing Records (16), Subsidy Records (14)
  const exchangeEnquiries: ExchangeEnquiry[] = [];
  for (let i = 1; i <= 10; i++) {
    const cust = customers[(i * 2) % customers.length];
    exchangeEnquiries.push({
      id: `ex-${i}`,
      exchangeCode: formatReferenceCode('POEAGE-EX', i),
      customerId: cust.id,
      branchId: cust.branchId,
      equipmentType: i % 3 === 0 ? 'Power Tiller' : 'Tractor',
      reportedBrand: 'Legacy Brand (Customer Reported)',
      reportedModel: `Model ${2015 + (i % 6)}`,
      year: 2015 + (i % 6),
      enginePlaceholder: `ENG-EX-XXXX${i}`,
      chassisPlaceholder: `CHS-EX-XXXX${i}`,
      recordedHours: 1200 + i * 450,
      reportedCondition: pick(['Good', 'Fair', 'Needs Work']),
      proposedAllowancePaise: (120000 + i * 15000) * 100,
      approvedAllowancePaise: i <= 5 ? (110000 + i * 15000) * 100 : 0,
      relatedQuotationId: quotations[i % quotations.length].id,
      creditPosted: i <= 2,
      status: i <= 2 ? 'Received' : i <= 5 ? 'Accepted' : i <= 8 ? 'Offer Prepared' : 'Assessment Pending',
      notes: 'Manual fictional exchange allowance estimate. Not a verified valuation.',
      createdAt: daysAgoISO(5 + i * 4),
      updatedAt: now,
    });
  }

  const financingRecords: FinancingRecord[] = [];
  for (let i = 1; i <= 16; i++) {
    const so = salesOrders[i % salesOrders.length];
    const reqAmt = Math.round(so.totalPaise * 0.7);
    financingRecords.push({
      id: `fin-${i}`,
      financingCode: formatReferenceCode('POEAGE-FIN', i),
      customerId: so.customerId,
      salesOrderId: so.id,
      branchId: so.branchId,
      machineryReference: so.orderCode,
      lenderName: pick(['Kaveri Rural Finance (Demo)', 'AgriTrust NBFC (Demo)', 'Regional Farm Bank (Demo)']),
      requestedAmountPaise: reqAmt,
      customerContributionPaise: so.totalPaise - reqAmt,
      applicationRef: `FIN-DEMO-${1000 + i}`,
      coordinatorId: coordinators[i % coordinators.length]?.id,
      applicationDate: so.orderDate,
      nextFollowUp: daysFromNowISO(2 + (i % 8)),
      checklist: [
        { item: 'Application form placeholder logged', done: true },
        { item: 'Customer quotation attached', done: i <= 12 },
        { item: 'KYC checklist confirmed (no real ID stored)', done: i <= 9 },
        { item: 'Outcome recorded', done: i <= 5 },
      ],
      status: i <= 4 ? 'Recorded Approval' : i <= 8 ? 'Under Review' : i <= 12 ? 'Submitted — Demo Record' : 'Documents Pending',
      notes: 'Simulated financing tracking record. No lender integration or credit decision.',
      createdAt: so.orderDate,
      updatedAt: now,
    });
  }

  const subsidyRecords: SubsidyRecord[] = [];
  for (let i = 1; i <= 14; i++) {
    const so = salesOrders[(i + 5) % salesOrders.length];
    subsidyRecords.push({
      id: `sub-${i}`,
      subsidyCode: formatReferenceCode('POEAGE-SUB', i),
      customerId: so.customerId,
      farmId: so.farmId,
      salesOrderId: so.id,
      branchId: so.branchId,
      machineryReference: so.orderCode,
      schemeName: pick(['Demo Farm Mechanisation Scheme A', 'Demo Small Farmer Support Track', 'Demo Implements Assistance Program']),
      hypotheticalAmountPaise: (45000 + (i % 5) * 20000) * 100,
      applicationRef: `SUB-DEMO-${2000 + i}`,
      eligibilityNotes: 'Customer-reported preliminary details only (fictional scheme).',
      coordinatorId: coordinators[i % coordinators.length]?.id,
      followUpDate: daysFromNowISO(3 + (i % 10)),
      checklist: [
        { item: 'Fictional scheme reference entered', done: true },
        { item: 'Quotation & machine details attached', done: i <= 10 },
        { item: 'Eligibility review logged', done: i <= 7 },
      ],
      status: i <= 3 ? 'Recorded Approval' : i <= 7 ? 'Under Review' : i <= 11 ? 'Submitted — Demo Record' : 'Documentation Pending',
      notes: 'Fictional subsidy tracking. Does not reduce customer receivables until separate payment is recorded.',
      createdAt: so.orderDate,
      updatedAt: now,
    });
  }

  // 12. Operating Hour Records (90)
  const operatingHours: OperatingHourRecord[] = [];
  for (const asset of customerEquipment) {
    const prev = Math.max(0, asset.recordedHours - 85);
    operatingHours.push({
      id: createId(),
      assetId: asset.id,
      recordedHours: prev,
      previousHours: Math.max(0, prev - 70),
      readingDate: daysAgoISO(45),
      sourceLabel: 'Fictional Customer Report',
      recordedBy: 'Demo Service Desk',
      isCorrection: false,
      createdAt: daysAgoISO(45),
      updatedAt: now,
    });
    operatingHours.push({
      id: createId(),
      assetId: asset.id,
      recordedHours: asset.recordedHours,
      previousHours: prev,
      readingDate: daysAgoISO(5),
      sourceLabel: 'Recorded Workshop Reading',
      recordedBy: 'Demo Technician',
      isCorrection: false,
      createdAt: daysAgoISO(5),
      updatedAt: now,
    });
  }

  // 13. Service Packages (5) & AMC Contracts (16)
  const servicePackages: ServicePackage[] = [
    { id: 'pkg-1', packageCode: 'POEAGE-PKG-0001', name: 'General Workshop Inspection Record', category: 'General Service', applicableCategories: ['Tractors', 'Mini Tractors', 'Power Tillers'], includedLabour: 'Standard administrative inspection record', coveredParts: 'Parts billed separately', exclusions: 'Accidental damage, consumables', includedVisits: 1, validityMonths: 1, pricePaise: 75000, terms: 'Indicative demo package', active: true, createdAt: now, updatedAt: now },
    { id: 'pkg-2', packageCode: 'POEAGE-PKG-0002', name: 'Tractor Periodic Service Package', category: 'Tractor Maintenance', applicableCategories: ['Tractors', 'Mini Tractors'], includedLabour: 'Standard periodic labour', coveredParts: 'Oil & filter kit allowance', exclusions: 'Major overhaul & tyres', includedVisits: 1, validityMonths: 3, pricePaise: 320000, terms: 'Indicative demo package', active: true, createdAt: now, updatedAt: now },
    { id: 'pkg-3', packageCode: 'POEAGE-PKG-0003', name: 'Power Tiller Seasonal Check', category: 'Power Tiller Maintenance', applicableCategories: ['Power Tillers'], includedLabour: 'Standard service labour', coveredParts: 'Basic fasteners', exclusions: 'Engine rebuild', includedVisits: 1, validityMonths: 3, pricePaise: 145000, terms: 'Indicative demo package', active: true, createdAt: now, updatedAt: now },
    { id: 'pkg-4', packageCode: 'POEAGE-PKG-0004', name: 'Field Service Visit Package', category: 'Field Visit Package', applicableCategories: ['Tractors', 'Combine Harvesters', 'Power Tillers'], includedLabour: 'On-site technician visit (within locality)', coveredParts: 'Parts billed separately', exclusions: 'Heavy workshop dismantling', includedVisits: 1, validityMonths: 1, pricePaise: 95000, terms: 'Indicative demo package', active: true, createdAt: now, updatedAt: now },
    { id: 'pkg-5', packageCode: 'POEAGE-PKG-0005', name: 'Standard Labour Service', category: 'General Service', applicableCategories: ['All'], includedLabour: 'Standard workshop labour unit', coveredParts: 'Excluded', exclusions: 'Third-party machining', includedVisits: 1, validityMonths: 1, pricePaise: 150000, terms: 'Indicative demo package', active: true, createdAt: now, updatedAt: now },
  ];

  const amcPlans: Array<{ name: AMCContract['planName']; price: number; visits: number; parts: number; labour: boolean }> = [
    { name: 'Essential Machinery Care', price: 499900, visits: 3, parts: 0, labour: true },
    { name: 'Professional Farm Care', price: 999900, visits: 4, parts: 350000, labour: true },
    { name: 'Agricultural Fleet Care', price: 2499900, visits: 8, parts: 1200000, labour: true },
    { name: 'Custom Equipment Care', price: 1499900, visits: 6, parts: 600000, labour: true },
  ];

  const amcContracts: AMCContract[] = [];
  for (let i = 1; i <= 16; i++) {
    const asset = customerEquipment[i - 1];
    const plan = amcPlans[(i - 1) % amcPlans.length];
    const isExpiring = i > 12;
    amcContracts.push({
      id: `amc-${i}`,
      amcCode: formatReferenceCode('POEAGE-AMC', i),
      customerId: asset.customerId,
      branchId: asset.branchId,
      assetIds: plan.name === 'Agricultural Fleet Care' ? [asset.id, customerEquipment[(i + 10) % customerEquipment.length].id] : [asset.id],
      planName: plan.name,
      startDate: daysAgoISO(isExpiring ? 345 : 90 + i * 5),
      expiryDate: isExpiring ? daysFromNowISO(18 - (i - 12) * 3) : daysFromNowISO(200 - i * 5),
      includedVisits: plan.visits,
      usedVisits: Math.min(plan.visits - 1, i % 3),
      labourCovered: plan.labour,
      partsAllowancePaise: plan.parts,
      usedPartsPaise: Math.round(plan.parts * 0.25),
      exclusions: 'Accidental damage, tyres, fuel, and unapproved third-party parts.',
      contractAmountPaise: plan.price,
      paymentTerms: 'Annual Advance',
      coordinatorId: coordinators[i % coordinators.length]?.id,
      status: isExpiring ? 'Expiring Soon' : 'Active',
      createdAt: daysAgoISO(90 + i * 5),
      updatedAt: now,
    });
  }

  // 14. Service Requests (40), Workshop Job Cards (48), Field Service Orders (24)
  const serviceRequests: ServiceRequest[] = [];
  const workshopJobCards: WorkshopJobCard[] = [];
  const fieldServiceOrders: FieldServiceWorkOrder[] = [];

  for (let i = 1; i <= 40; i++) {
    const asset = customerEquipment[(i - 1) % customerEquipment.length];
    const isField = i % 3 === 0;
    const srvId = `srv-${i}`;
    serviceRequests.push({
      id: srvId,
      ticketCode: formatReferenceCode('POEAGE-SRV', i),
      customerId: asset.customerId,
      assetId: asset.id,
      farmId: asset.farmId,
      branchId: asset.branchId,
      category: SERVICE_REQUEST_CATEGORIES[i % SERVICE_REQUEST_CATEGORIES.length],
      reportedConcern: `Customer-reported concern: ${SERVICE_REQUEST_CATEGORIES[i % SERVICE_REQUEST_CATEGORIES.length]}. Administrative intake record.`,
      priority: i % 7 === 0 ? 'Urgent' : i % 4 === 0 ? 'High' : 'Normal',
      recordedHours: asset.recordedHours,
      preferredDate: i <= 20 ? daysAgoISO(i % 14) : daysFromNowISO(i % 10),
      mode: isField ? 'Field Service' : 'Workshop',
      assignedCoordinatorId: coordinators[i % coordinators.length]?.id,
      amcContractId: amcContracts.find((a) => a.assetIds.includes(asset.id))?.id,
      estimatedChargePaise: (1800 + (i % 6) * 1200) * 100,
      status: i <= 16 ? 'Resolved' : i <= 28 ? 'In Progress' : i <= 34 ? 'Assigned' : 'Open',
      createdAt: daysAgoISO(2 + i),
      updatedAt: now,
    });
  }

  const jcStatuses: WorkshopJobCard['status'][] = [
    'Received', 'Assessment Pending', 'Estimate Prepared', 'Awaiting Approval',
    'Approved', 'In Progress', 'Awaiting Parts', 'Review Pending',
    'Ready for Collection', 'Delivered', 'Closed',
  ];

  for (let i = 1; i <= 48; i++) {
    const asset = customerEquipment[(i - 1) % customerEquipment.length];
    const ws = workshops.find((w) => w.branchId === asset.branchId) ?? workshops[0];
    const bay = workshopBays.find((b) => b.workshopId === ws.id);
    const tech = technicians[i % technicians.length];
    const status: WorkshopJobCard['status'] = i <= 18 ? 'Closed' : i <= 26 ? 'Delivered' : jcStatuses[i % 9];
    const estLabour = (1500 + (i % 5) * 600) * 100;
    const part = sparePartProducts[i % sparePartProducts.length];
    const partQty = 1 + (i % 3);
    const estParts = part.sellingPricePaise * partQty;
    const rcvDate = daysAgoISO(1 + (i % 55));
    const isCompleted = status === 'Closed' || status === 'Delivered' || status === 'Ready for Collection';
    workshopJobCards.push({
      id: `jc-${i}`,
      jobCode: formatReferenceCode('POEAGE-JC', i),
      customerId: asset.customerId,
      assetId: asset.id,
      serviceRequestId: i <= 40 ? serviceRequests[i - 1].id : undefined,
      branchId: asset.branchId,
      workshopId: ws.id,
      bayId: bay?.id,
      mechanicId: tech.id,
      receivedDate: rcvDate,
      expectedCompletionDate: isCompleted ? rcvDate : daysFromNowISO(1 + (i % 5)),
      completedDate: isCompleted ? daysAgoISO(i % 20) : undefined,
      recordedHours: asset.recordedHours,
      reportedComplaint: SERVICE_REQUEST_CATEGORIES[i % SERVICE_REQUEST_CATEGORIES.length],
      approvedWorkScope: 'Approved administrative workshop service scope.',
      estimatedLabourPaise: estLabour,
      estimatedPartsPaise: estParts,
      actualLabourPaise: isCompleted ? estLabour : 0,
      actualPartsPaise: isCompleted ? estParts : 0,
      warrantyCovered: i % 8 === 0,
      amcContractId: amcContracts.find((a) => a.assetIds.includes(asset.id))?.id,
      tasks: [
        { id: createId(), description: 'Initial equipment intake & documentation', assignedMechanicId: tech.id, status: isCompleted ? 'Completed' : 'In Progress', labourPaise: Math.round(estLabour * 0.4) },
        { id: createId(), description: 'Approved service scope execution', assignedMechanicId: tech.id, status: isCompleted ? 'Completed' : 'Pending', labourPaise: Math.round(estLabour * 0.6) },
      ],
      consumedParts: isCompleted ? [{ productId: part.id, quantity: partQty, unitCostPaise: part.purchasePricePaise, billable: i % 8 !== 0 }] : [],
      completionNotes: isCompleted ? 'Work completed and documented (not a safety certification).' : undefined,
      status,
      createdAt: rcvDate,
      updatedAt: now,
    });
  }

  for (let i = 1; i <= 24; i++) {
    const asset = customerEquipment[(i * 2) % customerEquipment.length];
    const cust = customers.find((c) => c.id === asset.customerId) ?? customers[0];
    const tech = technicians[(i + 3) % technicians.length];
    const isPast = i <= 12;
    fieldServiceOrders.push({
      id: `fwo-${i}`,
      fwoCode: formatReferenceCode('POEAGE-FWO', i),
      customerId: cust.id,
      assetId: asset.id,
      serviceRequestId: serviceRequests[(i * 2) % serviceRequests.length]?.id,
      branchId: cust.branchId,
      locality: `${cust.village}, ${cust.district}`,
      reportedConcern: SERVICE_REQUEST_CATEGORIES[(i + 2) % SERVICE_REQUEST_CATEGORIES.length],
      technicianId: tech.id,
      scheduledDate: isPast ? daysAgoISO(i * 2) : daysFromNowISO(i - 11),
      windowStart: i % 2 === 0 ? '10:00' : '14:30',
      windowEnd: i % 2 === 0 ? '12:00' : '16:30',
      workScope: 'Customer-site administrative service visit.',
      travelExpensePaise: (350 + (i % 4) * 150) * 100,
      estimatedChargePaise: (950 + (i % 4) * 500) * 100,
      consumedParts: isPast ? [{ productId: sparePartProducts[i % sparePartProducts.length].id, quantity: 1, unitCostPaise: sparePartProducts[i % sparePartProducts.length].purchasePricePaise }] : [],
      status: isPast ? 'Completed' : i % 3 === 0 ? 'In Progress' : 'Scheduled',
      createdAt: daysAgoISO(10 + i),
      updatedAt: now,
    });
  }

  // 15. Maintenance Schedules (30), Warranty Claims (12), RMA Requests (8)
  const maintenanceSchedules: MaintenanceSchedule[] = [];
  for (let i = 1; i <= 30; i++) {
    const asset = customerEquipment[i % customerEquipment.length];
    const daysOffset = (i % 40) - 10;
    maintenanceSchedules.push({
      id: `mnt-${i}`,
      planCode: formatReferenceCode('POEAGE-MNT', i),
      assetId: asset.id,
      planName: `Scheduled Review ${asset.category}`,
      branchId: asset.branchId,
      technicianId: technicians[i % technicians.length]?.id,
      manufacturerRef: `MFG-SCHED-DEMO-${100 + i}`,
      lastServiceDate: asset.lastServiceDate,
      lastServiceHours: Math.max(0, asset.recordedHours - 150),
      nextReviewDate: daysFromNowISO(daysOffset),
      nextReviewHours: asset.recordedHours + (daysOffset < 0 ? 0 : 120),
      reminderDays: 14,
      status: daysOffset < 0 ? 'Overdue Review' : daysOffset <= 10 ? 'Due for Review' : 'Upcoming',
      notes: 'Administrative maintenance reminder based on configured thresholds.',
      createdAt: daysAgoISO(30),
      updatedAt: now,
    });
  }

  const warrantyClaims: WarrantyClaim[] = [];
  for (let i = 1; i <= 12; i++) {
    const asset = customerEquipment[i % customerEquipment.length];
    warrantyClaims.push({
      id: `war-${i}`,
      claimCode: formatReferenceCode('POEAGE-WAR', i),
      customerId: asset.customerId,
      assetId: asset.id,
      jobCardId: workshopJobCards[i % workshopJobCards.length]?.id,
      supplierId: suppliers[i % 6].id,
      branchId: asset.branchId,
      warrantyCategory: i % 3 === 0 ? 'Engine Warranty' : i % 2 === 0 ? 'Hydraulic Warranty' === 'Hydraulic Warranty' ? 'Transmission Warranty' : 'Machinery Product Warranty' : 'Machinery Product Warranty',
      reportedConcern: 'Indicative warranty claim documentation review.',
      recordedHours: asset.recordedHours,
      claimDate: daysAgoISO(4 + i * 3),
      requestedResolution: i % 2 === 0 ? 'Component Replacement' : 'Repair Coverage Review',
      status: i <= 3 ? 'Recorded Approval' : i <= 6 ? 'Submitted — Demo Record' : i <= 9 ? 'Under Review' : 'Requested',
      notes: 'Eligibility checks are indicative only; not manufacturer approval.',
      createdAt: daysAgoISO(4 + i * 3),
      updatedAt: now,
    });
  }

  const rmaRequests: RMARequest[] = [];
  for (let i = 1; i <= 8; i++) {
    const wc = warrantyClaims[i - 1];
    rmaRequests.push({
      id: `rma-${i}`,
      rmaCode: formatReferenceCode('POEAGE-RMA', i),
      customerId: wc.customerId,
      assetId: wc.assetId,
      jobCardId: wc.jobCardId,
      warrantyClaimId: wc.id,
      supplierId: wc.supplierId,
      branchId: wc.branchId,
      originalItem: sparePartProducts[i % sparePartProducts.length].name,
      originalSerial: `CMP-OLD-${1000 + i}`,
      recordedIssue: 'Returned for supplier review (demo record).',
      requestedResolution: 'Replace with matched part reference',
      returnDate: daysAgoISO(i * 3),
      replacementItem: i <= 4 ? sparePartProducts[i % sparePartProducts.length].name : undefined,
      replacementSerial: i <= 4 ? `CMP-NEW-${2000 + i}` : undefined,
      status: i <= 2 ? 'Replacement Installed' : i <= 4 ? 'Replacement Received' : i <= 6 ? 'Returned to Supplier' : 'Review Pending',
      createdAt: daysAgoISO(i * 3),
      updatedAt: now,
    });
  }

  // 16. Inventory Balances (spare parts across 3 warehouses), Mechanic Stock, Requests, Issues, Transfers, Adjustments
  const inventoryBalances: InventoryBalance[] = [];
  const stockMovements: StockMovement[] = [];
  for (const part of sparePartProducts) {
    for (const wh of warehouses) {
      const lowStockRoll = rand() < 0.14;
      const qty = lowStockRoll ? Math.max(1, part.reorderLevel - 4) : part.reorderLevel + 5 + Math.floor(rand() * 35);
      const res = Math.min(2, Math.floor(qty * 0.08));
      inventoryBalances.push({
        id: `invb-${part.id}-${wh.id}`,
        productId: part.id,
        warehouseId: wh.id,
        branchId: wh.branchId,
        onHandQty: qty,
        reservedQty: res,
        workshopIssuedQty: Math.floor(rand() * 3),
        mechanicHeldQty: Math.floor(rand() * 2),
        inTransitQty: rand() < 0.1 ? 5 : 0,
        avgCostPaise: part.purchasePricePaise,
        lastMovementAt: daysAgoISO(Math.floor(rand() * 30)),
        createdAt: daysAgoISO(90),
        updatedAt: now,
      });
    }
    stockMovements.push({
      id: createId(),
      productId: part.id,
      warehouseId: warehouses[0].id,
      branchId: warehouses[0].branchId,
      movementType: 'Opening Stock',
      quantityDelta: 25,
      unitCostPaise: part.purchasePricePaise,
      referenceType: 'Opening',
      referenceCode: 'OPEN-2026',
      byUser: 'Demo Admin',
      createdAt: daysAgoISO(90),
      updatedAt: now,
    });
  }

  const mechanicStock: MechanicStockAssignment[] = [];
  for (let i = 0; i < 18; i++) {
    const tech = technicians[i % technicians.length];
    const part = sparePartProducts[i % 12];
    mechanicStock.push({
      id: `mstk-${i + 1}`,
      mechanicId: tech.id,
      productId: part.id,
      warehouseId: warehouses.find((w) => w.branchId === tech.branchId)?.id ?? warehouses[0].id,
      assignedQty: 6 + (i % 5),
      reservedQty: 1,
      consumedQty: 2 + (i % 3),
      returnedQty: i % 3 === 0 ? 1 : 0,
      lastReplenishmentAt: daysAgoISO(2 + (i % 12)),
      createdAt: daysAgoISO(20),
      updatedAt: now,
    });
  }

  const materialRequests: MaterialRequest[] = [];
  for (let i = 1; i <= 14; i++) {
    const jc = workshopJobCards[i % workshopJobCards.length];
    const part = sparePartProducts[i % sparePartProducts.length];
    materialRequests.push({
      id: `mr-${i}`,
      requestCode: formatReferenceCode('POEAGE-MR', i),
      referenceType: i % 3 === 0 ? 'Mechanic Replenishment' : 'Workshop Job',
      referenceId: jc.id,
      referenceCode: jc.jobCode,
      requestedById: jc.mechanicId ?? technicians[0].id,
      warehouseId: warehouses.find((w) => w.branchId === jc.branchId)?.id ?? warehouses[0].id,
      branchId: jc.branchId,
      productId: part.id,
      quantity: 2 + (i % 4),
      issuedQty: i <= 6 ? 2 + (i % 4) : i <= 10 ? 1 : 0,
      requiredDate: daysFromNowISO(i % 5),
      priority: i % 4 === 0 ? 'High' : 'Normal',
      status: i <= 6 ? 'Fulfilled' : i <= 10 ? 'Partially Fulfilled' : 'Submitted',
      createdAt: daysAgoISO(i),
      updatedAt: now,
    });
  }

  const materialIssues: MaterialIssue[] = [];
  for (let i = 1; i <= 12; i++) {
    const mr = materialRequests[i - 1];
    materialIssues.push({
      id: `mi-${i}`,
      issueCode: formatReferenceCode('POEAGE-MI', i),
      materialRequestId: mr.id,
      type: i % 5 === 0 ? 'Return' : 'Issue',
      warehouseId: mr.warehouseId,
      branchId: mr.branchId,
      productId: mr.productId,
      quantity: Math.max(1, mr.issuedQty || 1),
      targetType: 'Job Card',
      targetId: mr.referenceId ?? workshopJobCards[0].id,
      targetCode: mr.referenceCode ?? workshopJobCards[0].jobCode,
      issuedDate: daysAgoISO(i),
      byUser: 'Stock Manager (Demo)',
      createdAt: daysAgoISO(i),
      updatedAt: now,
    });
  }

  const stockTransfers: StockTransfer[] = [
    { id: 'trn-1', transferCode: 'POEAGE-TRN-0001', fromWarehouseId: 'wh-slm', toWarehouseId: 'wh-erode', productId: sparePartProducts[0].id, quantity: 15, dispatchDate: daysAgoISO(2), expectedReceiptDate: daysFromNowISO(1), status: 'In Transit', createdAt: daysAgoISO(2), updatedAt: now },
    { id: 'trn-2', transferCode: 'POEAGE-TRN-0002', fromWarehouseId: 'wh-erode', toWarehouseId: 'wh-cbe', productId: sparePartProducts[3].id, quantity: 8, dispatchDate: daysAgoISO(6), expectedReceiptDate: daysAgoISO(4), status: 'Received', createdAt: daysAgoISO(6), updatedAt: now },
    { id: 'trn-3', transferCode: 'POEAGE-TRN-0003', fromWarehouseId: 'wh-cbe', toWarehouseId: 'wh-slm', productId: sparePartProducts[6].id, quantity: 6, dispatchDate: daysFromNowISO(1), expectedReceiptDate: daysFromNowISO(3), status: 'Pending Approval', createdAt: now, updatedAt: now },
  ];

  const stockAdjustments: StockAdjustment[] = [
    { id: 'adj-1', adjustmentCode: 'POEAGE-ADJ-0001', warehouseId: 'wh-slm', branchId: 'br-slm', productId: sparePartProducts[2].id, quantityDelta: -2, reason: 'Damaged Equipment', approvedBy: 'Demo Admin', adjustmentDate: daysAgoISO(8), status: 'Approved', createdAt: daysAgoISO(8), updatedAt: now },
    { id: 'adj-2', adjustmentCode: 'POEAGE-ADJ-0002', warehouseId: 'wh-erode', branchId: 'br-erode', productId: sparePartProducts[5].id, quantityDelta: 3, reason: 'Physical Discrepancy', adjustmentDate: daysAgoISO(2), status: 'Pending', createdAt: daysAgoISO(2), updatedAt: now },
  ];

  // 17. Purchase Orders (22), Goods Receipts (18), Purchase Returns (4), Supplier Payments (14)
  const purchaseOrders: PurchaseOrder[] = [];
  const goodsReceipts: GoodsReceipt[] = [];
  const supplierPayments: SupplierPayment[] = [];
  for (let i = 1; i <= 22; i++) {
    const sup = suppliers[i % suppliers.length];
    const wh = warehouses[i % warehouses.length];
    const prod = i % 2 === 0 ? machineryProducts[i % machineryProducts.length] : sparePartProducts[i % sparePartProducts.length];
    const qty = prod.type === 'spare_part' ? 20 + (i % 15) : 1 + (i % 3);
    const sub = qty * prod.purchasePricePaise;
    const tax = Math.round((sub * prod.taxPercent) / 100);
    const isReceived = i <= 14;
    const poId = `po-${i}`;
    purchaseOrders.push({
      id: poId,
      poCode: formatReferenceCode('POEAGE-PO', i),
      supplierId: sup.id,
      warehouseId: wh.id,
      branchId: wh.branchId,
      orderDate: daysAgoISO(12 + i * 5),
      expectedDate: isReceived ? daysAgoISO(5 + i * 4) : daysFromNowISO(4 + (i % 10)),
      items: [{ productId: prod.id, quantity: qty, receivedQty: isReceived ? qty : 0, unitCostPaise: prod.purchasePricePaise, taxPercent: prod.taxPercent }],
      subtotalPaise: sub,
      taxPaise: tax,
      transportPaise: 350000,
      totalPaise: sub + tax + 350000,
      paymentTerms: sup.paymentTerms,
      status: isReceived ? 'Fully Received' : i <= 18 ? 'Ordered' : 'Approved',
      createdAt: daysAgoISO(12 + i * 5),
      updatedAt: now,
    });

    if (isReceived) {
      goodsReceipts.push({
        id: `grn-${i}`,
        grnCode: formatReferenceCode('POEAGE-GRN', i),
        purchaseOrderId: poId,
        supplierId: sup.id,
        warehouseId: wh.id,
        branchId: wh.branchId,
        receiptDate: daysAgoISO(5 + i * 4),
        supplierInvoiceRef: `SUP-INV-${500 + i}`,
        items: [{ productId: prod.id, orderedQty: qty, receivedQty: qty, acceptedQty: qty, rejectedQty: 0, unitCostPaise: prod.purchasePricePaise }],
        totalValuePaise: sub + tax,
        observations: 'Received and recorded cleanly in demo warehouse.',
        createdAt: daysAgoISO(5 + i * 4),
        updatedAt: now,
      });

      if (i <= 10) {
        supplierPayments.push({
          id: `spy-${i}`,
          paymentCode: formatReferenceCode('POEAGE-SPY', i),
          supplierId: sup.id,
          branchId: wh.branchId,
          paymentDate: daysAgoISO(2 + i * 3),
          amountPaise: Math.round((sub + tax) * (i % 3 === 0 ? 0.5 : 1)),
          method: i % 2 === 0 ? 'Bank Transfer' : 'Cheque',
          reference: `DEMO-UTR-${7000 + i}`,
          purchaseOrderId: poId,
          notes: 'Simulated supplier payment record.',
          createdAt: daysAgoISO(2 + i * 3),
          updatedAt: now,
        });
      }
    }
  }

  const purchaseReturns: PurchaseReturn[] = [
    { id: 'prn-1', returnCode: 'POEAGE-PRN-0001', goodsReceiptId: 'grn-1', supplierId: goodsReceipts[0].supplierId, warehouseId: goodsReceipts[0].warehouseId, productId: goodsReceipts[0].items[0].productId, quantity: 1, reason: 'Packaging damage on arrival', returnDate: daysAgoISO(12), creditAmountPaise: goodsReceipts[0].items[0].unitCostPaise, status: 'Credited', createdAt: daysAgoISO(12), updatedAt: now },
    { id: 'prn-2', returnCode: 'POEAGE-PRN-0002', goodsReceiptId: 'grn-3', supplierId: goodsReceipts[2].supplierId, warehouseId: goodsReceipts[2].warehouseId, productId: goodsReceipts[2].items[0].productId, quantity: 2, reason: 'Mismatched part reference', returnDate: daysAgoISO(4), creditAmountPaise: goodsReceipts[2].items[0].unitCostPaise * 2, status: 'Approved', createdAt: daysAgoISO(4), updatedAt: now },
  ];

  // 18. Invoices (54), Customer Payments (62), Expenses (48)
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  let payIdx = 1;

  // Machinery sale invoices from delivered sales orders
  for (let i = 0; i < Math.min(24, salesOrders.length); i++) {
    const so = salesOrders[i];
    const invDate = daysAgoISO(5 + i * 10);
    const dueDate = daysFromNowISO(15 - i * 4);
    const isPaid = i < 12;
    const isPartial = i >= 12 && i < 18;
    const paidPaise = isPaid ? so.totalPaise : isPartial ? Math.round(so.totalPaise * 0.55) : 0;
    const invId = `inv-${invoices.length + 1}`;
    const status: Invoice['status'] = isPaid ? 'Paid' : isPartial ? 'Partially Paid' : dueDate < todayISO() ? 'Overdue' : 'Unpaid';
    invoices.push({
      id: invId,
      invoiceCode: formatReferenceCode('POEAGE-INV', invoices.length + 1),
      type: 'Machinery Sale',
      customerId: so.customerId,
      branchId: so.branchId,
      sourceType: 'SalesOrder',
      sourceId: so.id,
      sourceCode: so.orderCode,
      invoiceDate: invDate,
      dueDate,
      items: so.items,
      subtotalPaise: so.subtotalPaise,
      discountPaise: so.discountPaise,
      taxPaise: so.taxPaise,
      exchangeCreditPaise: so.exchangeCreditPaise,
      roundOffPaise: 0,
      totalPaise: so.totalPaise,
      paidPaise,
      creditNotePaise: 0,
      paymentTerms: so.paymentTerms,
      status,
      createdAt: invDate,
      updatedAt: now,
    });
    if (paidPaise > 0) {
      customerPayments.push({
        id: `pay-${payIdx}`,
        paymentCode: formatReferenceCode('POEAGE-PAY', payIdx),
        customerId: so.customerId,
        branchId: so.branchId,
        paymentDate: daysAgoISO(Math.max(1, 3 + i * 9)),
        amountPaise: paidPaise,
        method: pick(['Bank Transfer', 'UPI', 'Cheque', 'Cash']),
        reference: `DEMO-TXN-${8000 + payIdx}`,
        isAdvance: false,
        allocations: [{ invoiceId: invId, amountPaise: paidPaise }],
        createdAt: daysAgoISO(Math.max(1, 3 + i * 9)),
        updatedAt: now,
      });
      payIdx++;
    }
  }

  // Service invoices from completed workshop jobs
  for (let i = 0; i < 20; i++) {
    const jc = workshopJobCards[i];
    const items = [
      { id: createId(), description: `Workshop Labour (${jc.jobCode})`, quantity: 1, unitPricePaise: jc.estimatedLabourPaise, discountPaise: 0, taxPercent: 18, totalPaise: Math.round(jc.estimatedLabourPaise * 1.18) },
      { id: createId(), description: 'Spare Parts Consumed', quantity: 1, unitPricePaise: jc.estimatedPartsPaise, discountPaise: 0, taxPercent: 18, totalPaise: Math.round(jc.estimatedPartsPaise * 1.18) },
    ];
    const totals = calculateDocumentTotals(items);
    const isPaid = i < 14;
    const paidPaise = isPaid ? totals.totalPaise : 0;
    const invDate = daysAgoISO(3 + i * 7);
    const dueDate = daysFromNowISO(10 - i * 3);
    const invId = `inv-${invoices.length + 1}`;
    invoices.push({
      id: invId,
      invoiceCode: formatReferenceCode('POEAGE-INV', invoices.length + 1),
      type: 'Workshop Service',
      customerId: jc.customerId,
      branchId: jc.branchId,
      sourceType: 'JobCard',
      sourceId: jc.id,
      sourceCode: jc.jobCode,
      invoiceDate: invDate,
      dueDate,
      items,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: totals.discountPaise,
      taxPaise: totals.taxPaise,
      exchangeCreditPaise: 0,
      roundOffPaise: totals.roundOffPaise,
      totalPaise: totals.totalPaise,
      paidPaise,
      creditNotePaise: 0,
      paymentTerms: 'Net 7 Days',
      status: isPaid ? 'Paid' : dueDate < todayISO() ? 'Overdue' : 'Unpaid',
      createdAt: invDate,
      updatedAt: now,
    });
    jc.invoicedId = invId;
    if (paidPaise > 0) {
      customerPayments.push({
        id: `pay-${payIdx}`,
        paymentCode: formatReferenceCode('POEAGE-PAY', payIdx),
        customerId: jc.customerId,
        branchId: jc.branchId,
        paymentDate: daysAgoISO(Math.max(1, 2 + i * 6)),
        amountPaise: paidPaise,
        method: pick(['UPI', 'Cash', 'Bank Transfer']),
        reference: `DEMO-SRV-${9000 + payIdx}`,
        isAdvance: false,
        allocations: [{ invoiceId: invId, amountPaise: paidPaise }],
        createdAt: daysAgoISO(Math.max(1, 2 + i * 6)),
        updatedAt: now,
      });
      payIdx++;
    }
  }

  // Expenses (40)
  const expenses: Expense[] = [];
  for (let i = 1; i <= 40; i++) {
    const br = branches[i % branches.length];
    expenses.push({
      id: `exp-${i}`,
      expenseCode: formatReferenceCode('POEAGE-EXP', i),
      date: daysAgoISO(i * 3),
      category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
      amountPaise: (1200 + Math.floor(rand() * 14000)) * 100,
      branchId: br.id,
      employeeId: employees[i % employees.length].id,
      paymentMethod: pick(['Cash', 'UPI', 'Bank Transfer', 'Reimbursement']),
      approvalStatus: i <= 34 ? 'Approved' : 'Pending',
      posted: i <= 34,
      notes: 'Fictional operating expense entry.',
      createdAt: daysAgoISO(i * 3),
      updatedAt: now,
    });
  }

  // 19. Attendance Records (last 5 days for all staff)
  const attendanceRecords: AttendanceRecord[] = [];
  for (let d = 0; d < 5; d++) {
    const dt = daysAgoISO(d);
    for (const emp of employees) {
      const r = rand();
      const status: AttendanceRecord['status'] = r > 0.1 ? 'Present' : r > 0.05 ? 'Leave' : 'Half Day';
      attendanceRecords.push({
        id: `att-${emp.id}-${dt}`,
        employeeId: emp.id,
        branchId: emp.branchId,
        date: dt,
        checkIn: status === 'Leave' ? undefined : '09:05',
        checkOut: status === 'Leave' ? undefined : status === 'Half Day' ? '13:30' : '18:10',
        status,
        workingHours: status === 'Leave' ? 0 : status === 'Half Day' ? 4.5 : 8.5,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // 20. Seasonal Plans (6)
  const seasonalPlans: SeasonalPlan[] = [
    { id: 'sea-1', planCode: 'POEAGE-SEA-0001', seasonName: 'Kharif Land Preparation 2027', startDate: '2027-05-15', endDate: '2027-07-31', branchId: 'br-erode', district: 'Erode', cropTag: 'Paddy', machineryCategory: 'Tractors', expectedDemoDemand: 28, historicalSalesRef: 19, targetStockQty: 22, requiredServiceStaff: 8, promotionalActivity: 'Village demo camp schedule (assumed planning input)', notes: 'Manual demonstration assumption; not a market prediction.', createdAt: now, updatedAt: now },
    { id: 'sea-2', planCode: 'POEAGE-SEA-0002', seasonName: 'Paddy Transplanting Window', startDate: '2027-06-01', endDate: '2027-08-31', branchId: 'br-erode', district: 'Erode', cropTag: 'Paddy', machineryCategory: 'Paddy Transplanters', expectedDemoDemand: 14, historicalSalesRef: 8, targetStockQty: 10, requiredServiceStaff: 4, promotionalActivity: 'FPO group demonstration sessions', createdAt: now, updatedAt: now },
    { id: 'sea-3', planCode: 'POEAGE-SEA-0003', seasonName: 'Sugarcane Inter-Cultivation', startDate: '2027-02-01', endDate: '2027-04-30', branchId: 'br-cbe', district: 'Coimbatore', cropTag: 'Sugarcane', machineryCategory: 'Power Tillers', expectedDemoDemand: 18, historicalSalesRef: 12, targetStockQty: 14, requiredServiceStaff: 5, createdAt: now, updatedAt: now },
    { id: 'sea-4', planCode: 'POEAGE-SEA-0004', seasonName: 'Coconut & Orchard Clearing', startDate: '2027-03-01', endDate: '2027-06-30', branchId: 'br-cbe', district: 'Tiruppur', cropTag: 'Coconut', machineryCategory: 'Mini Tractors', expectedDemoDemand: 12, historicalSalesRef: 7, targetStockQty: 9, requiredServiceStaff: 4, createdAt: now, updatedAt: now },
    { id: 'sea-5', planCode: 'POEAGE-SEA-0005', seasonName: 'Harvesting Fleet Support', startDate: '2027-01-05', endDate: '2027-03-15', branchId: 'br-slm', district: 'Salem', cropTag: 'Paddy', machineryCategory: 'Combine Harvesters', expectedDemoDemand: 8, historicalSalesRef: 4, targetStockQty: 4, requiredServiceStaff: 6, createdAt: now, updatedAt: now },
    { id: 'sea-6', planCode: 'POEAGE-SEA-0006', seasonName: 'Rabi Implements Campaign', startDate: '2026-10-01', endDate: '2027-01-31', branchId: 'br-slm', district: 'Namakkal', cropTag: 'Maize', machineryCategory: 'Rotavators', expectedDemoDemand: 20, historicalSalesRef: 15, targetStockQty: 16, requiredServiceStaff: 5, createdAt: now, updatedAt: now },
  ];

  // 21. Notifications (12)
  const notifications: NotificationItem[] = [
    { id: 'ntf-1', category: 'Sales', title: 'Lead follow-ups due today', message: 'Check open farmer enquiries awaiting callback in Erode and Coimbatore branches.', severity: 'info', read: false, dismissed: false, relatedPath: '/leads', dedupeKey: 'leads-due', createdAt: daysAgoISO(0), updatedAt: now },
    { id: 'ntf-2', category: 'Machinery', title: 'Reservations expiring soon', message: `${reservations.filter((r) => r.status === 'Expiring Soon').length} equipment reservations require customer confirmation.`, severity: 'warning', read: false, dismissed: false, relatedPath: '/reservations', dedupeKey: 'res-exp', createdAt: daysAgoISO(0), updatedAt: now },
    { id: 'ntf-3', category: 'Inventory', title: 'Low spare parts alert', message: 'Several filter and bearing items are below configured reorder levels.', severity: 'warning', read: false, dismissed: false, relatedPath: '/inventory', dedupeKey: 'low-parts', createdAt: daysAgoISO(0), updatedAt: now },
    { id: 'ntf-4', category: 'Service', title: 'Workshop jobs awaiting approval', message: 'Pending customer approvals on workshop service estimates.', severity: 'info', read: false, dismissed: false, relatedPath: '/workshop-jobs', dedupeKey: 'jc-appr', createdAt: daysAgoISO(1), updatedAt: now },
    { id: 'ntf-5', category: 'Finance', title: 'Overdue customer invoices', message: 'Review aging buckets in Outstanding Collections.', severity: 'critical', read: false, dismissed: false, relatedPath: '/collections', dedupeKey: 'inv-overdue', createdAt: daysAgoISO(1), updatedAt: now },
    { id: 'ntf-6', category: 'AMC', title: 'AMC contracts expiring soon', message: `${amcContracts.filter((a) => a.status === 'Expiring Soon').length} contracts are within 30 days of renewal.`, severity: 'warning', read: true, dismissed: false, relatedPath: '/amc-contracts', dedupeKey: 'amc-exp', createdAt: daysAgoISO(2), updatedAt: now },
    { id: 'ntf-7', category: 'Warranty', title: 'Warranty claims under review', message: 'Indicative demo warranty claims awaiting documentation updates.', severity: 'info', read: true, dismissed: false, relatedPath: '/warranty-claims', dedupeKey: 'war-rev', createdAt: daysAgoISO(3), updatedAt: now },
  ];

  // 22. Sample Documents (8)
  const documents: DocumentRecord[] = [
    { id: 'doc-1', docCode: 'POEAGE-DOC-0001', category: 'Machinery Quotation', title: `Quotation ${quotations[0].quotationCode}`, relatedType: 'Quotation', relatedCode: quotations[0].quotationCode, relatedPath: '/quotations', mimeType: 'application/pdf', sizeBytes: 142500, uploadedBy: 'Sales Executive', createdAt: now, updatedAt: now },
    { id: 'doc-2', docCode: 'POEAGE-DOC-0002', category: 'Sales Order', title: `Sales Order ${salesOrders[0].orderCode}`, relatedType: 'SalesOrder', relatedCode: salesOrders[0].orderCode, relatedPath: '/sales-orders', mimeType: 'application/pdf', sizeBytes: 128400, uploadedBy: 'Sales Executive', createdAt: now, updatedAt: now },
    { id: 'doc-3', docCode: 'POEAGE-DOC-0003', category: 'Pre-Delivery Inspection Record', title: `PDI ${inspectionRecords[0].pdiCode}`, relatedType: 'Inspection', relatedCode: inspectionRecords[0].pdiCode, relatedPath: '/inspection-records', mimeType: 'application/pdf', sizeBytes: 98200, uploadedBy: 'Delivery Coordinator', createdAt: now, updatedAt: now },
    { id: 'doc-4', docCode: 'POEAGE-DOC-0004', category: 'Delivery Document', title: `Delivery Handover ${deliveries[0].deliveryCode}`, relatedType: 'Delivery', relatedCode: deliveries[0].deliveryCode, relatedPath: '/deliveries', mimeType: 'application/pdf', sizeBytes: 164000, uploadedBy: 'Delivery Coordinator', createdAt: now, updatedAt: now },
    { id: 'doc-5', docCode: 'POEAGE-DOC-0005', category: 'Workshop Job Card', title: `Job Card ${workshopJobCards[0].jobCode}`, relatedType: 'JobCard', relatedCode: workshopJobCards[0].jobCode, relatedPath: '/workshop-jobs', mimeType: 'application/pdf', sizeBytes: 112300, uploadedBy: 'Workshop Manager', createdAt: now, updatedAt: now },
    { id: 'doc-6', docCode: 'POEAGE-DOC-0006', category: 'Invoice', title: `Invoice ${invoices[0].invoiceCode}`, relatedType: 'Invoice', relatedCode: invoices[0].invoiceCode, relatedPath: '/invoices', mimeType: 'application/pdf', sizeBytes: 135600, uploadedBy: 'Accountant', createdAt: now, updatedAt: now },
  ];

  // Number sequences positioned cleanly after seeded records
  const sequences = [
    { prefix: 'POEAGE-ALD', nextValue: leads.length + 1 },
    { prefix: 'POEAGE-CUS', nextValue: customers.length + 1 },
    { prefix: 'POEAGE-FARM', nextValue: farmProfiles.length + 1 },
    { prefix: 'POEAGE-DEMO', nextValue: demonstrations.length + 1 },
    { prefix: 'POEAGE-QTN', nextValue: quotations.length + 1 },
    { prefix: 'POEAGE-SO', nextValue: salesOrders.length + 1 },
    { prefix: 'POEAGE-EX', nextValue: exchangeEnquiries.length + 1 },
    { prefix: 'POEAGE-FIN', nextValue: financingRecords.length + 1 },
    { prefix: 'POEAGE-SUB', nextValue: subsidyRecords.length + 1 },
    { prefix: 'POEAGE-MCH', nextValue: machineryStockUnits.length + 1 },
    { prefix: 'POEAGE-RES', nextValue: reservations.length + 1 },
    { prefix: 'POEAGE-PDI', nextValue: inspectionRecords.length + 1 },
    { prefix: 'POEAGE-DLV', nextValue: deliveries.length + 1 },
    { prefix: 'POEAGE-AST', nextValue: customerEquipment.length + 1 },
    { prefix: 'POEAGE-SRV', nextValue: serviceRequests.length + 1 },
    { prefix: 'POEAGE-JC', nextValue: workshopJobCards.length + 1 },
    { prefix: 'POEAGE-FWO', nextValue: fieldServiceOrders.length + 1 },
    { prefix: 'POEAGE-MNT', nextValue: maintenanceSchedules.length + 1 },
    { prefix: 'POEAGE-PKG', nextValue: servicePackages.length + 1 },
    { prefix: 'POEAGE-AMC', nextValue: amcContracts.length + 1 },
    { prefix: 'POEAGE-WAR', nextValue: warrantyClaims.length + 1 },
    { prefix: 'POEAGE-RMA', nextValue: rmaRequests.length + 1 },
    { prefix: 'POEAGE-MR', nextValue: materialRequests.length + 1 },
    { prefix: 'POEAGE-MI', nextValue: materialIssues.length + 1 },
    { prefix: 'POEAGE-TRN', nextValue: stockTransfers.length + 1 },
    { prefix: 'POEAGE-ADJ', nextValue: stockAdjustments.length + 1 },
    { prefix: 'POEAGE-SUP', nextValue: suppliers.length + 1 },
    { prefix: 'POEAGE-PO', nextValue: purchaseOrders.length + 1 },
    { prefix: 'POEAGE-GRN', nextValue: goodsReceipts.length + 1 },
    { prefix: 'POEAGE-PRN', nextValue: purchaseReturns.length + 1 },
    { prefix: 'POEAGE-SPY', nextValue: supplierPayments.length + 1 },
    { prefix: 'POEAGE-INV', nextValue: invoices.length + 1 },
    { prefix: 'POEAGE-PAY', nextValue: customerPayments.length + 1 },
    { prefix: 'POEAGE-EXP', nextValue: expenses.length + 1 },
    { prefix: 'POEAGE-SEA', nextValue: seasonalPlans.length + 1 },
    { prefix: 'POEAGE-DOC', nextValue: documents.length + 1 },
  ];

  // Atomic bulk insert inside single transaction
  await db.transaction('rw', db.tables, async () => {
    await db.branches.bulkPut(branches);
    await db.warehouses.bulkPut(warehouses);
    await db.workshops.bulkPut(workshops);
    await db.workshopBays.bulkPut(workshopBays);
    await db.employees.bulkPut(employees);
    await db.attendanceRecords.bulkPut(attendanceRecords);
    await db.suppliers.bulkPut(suppliers);
    await db.products.bulkPut(products);
    await db.customers.bulkPut(customers);
    await db.farmProfiles.bulkPut(farmProfiles);
    await db.machineryStockUnits.bulkPut(machineryStockUnits);
    await db.leads.bulkPut(leads);
    await db.demonstrations.bulkPut(demonstrations);
    await db.quotations.bulkPut(quotations);
    await db.salesOrders.bulkPut(salesOrders);
    await db.reservations.bulkPut(reservations);
    await db.exchangeEnquiries.bulkPut(exchangeEnquiries);
    await db.financingRecords.bulkPut(financingRecords);
    await db.subsidyRecords.bulkPut(subsidyRecords);
    await db.inspectionRecords.bulkPut(inspectionRecords);
    await db.deliveries.bulkPut(deliveries);
    await db.customerEquipment.bulkPut(customerEquipment);
    await db.operatingHours.bulkPut(operatingHours);
    await db.servicePackages.bulkPut(servicePackages);
    await db.amcContracts.bulkPut(amcContracts);
    await db.serviceRequests.bulkPut(serviceRequests);
    await db.workshopJobCards.bulkPut(workshopJobCards);
    await db.fieldServiceOrders.bulkPut(fieldServiceOrders);
    await db.maintenanceSchedules.bulkPut(maintenanceSchedules);
    await db.warrantyClaims.bulkPut(warrantyClaims);
    await db.rmaRequests.bulkPut(rmaRequests);
    await db.inventoryBalances.bulkPut(inventoryBalances);
    await db.stockMovements.bulkPut(stockMovements);
    await db.mechanicStock.bulkPut(mechanicStock);
    await db.materialRequests.bulkPut(materialRequests);
    await db.materialIssues.bulkPut(materialIssues);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.stockAdjustments.bulkPut(stockAdjustments);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.purchaseReturns.bulkPut(purchaseReturns);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.expenses.bulkPut(expenses);
    await db.seasonalPlans.bulkPut(seasonalPlans);
    await db.notifications.bulkPut(notifications);
    await db.documents.bulkPut(documents);
    await db.numberSequences.bulkPut(sequences);
    await db.activityLogs.add({
      id: createId(),
      timestamp: now,
      user: 'System Seed',
      role: 'Administrator',
      module: 'System',
      action: 'Demo Data Initialized',
      description: `Seeded ${customers.length} customers, ${machineryStockUnits.length} machinery units, ${workshopJobCards.length} job cards, ${invoices.length} invoices.`,
      createdAt: now,
      updatedAt: now,
    });
  });
}
