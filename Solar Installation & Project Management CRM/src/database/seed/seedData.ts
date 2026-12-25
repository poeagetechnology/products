import { addDays, format, subDays, subMonths } from 'date-fns';
import { db } from '@/database/db';
import { DEFAULT_SETTINGS, REF_PREFIXES } from '@/config/defaults';
import { calculateSolarEstimate } from '@/domain/solar-estimation/calculations';
import type {
  ActivityLog,
  AMCContract,
  Appointment,
  AttendanceRecord,
  BomItem,
  Branch,
  CommissioningRecord,
  Customer,
  CustomerCategory,
  CustomerPayment,
  CustomerSite,
  DocumentRecord,
  ElectricityAssessment,
  Employee,
  EnergyPerformanceRecord,
  EngineeringDocument,
  EquipmentAsset,
  Expense,
  GoodsReceipt,
  InstallationProject,
  InstallationTeam,
  InstalledSolarSystem,
  InventoryBalance,
  Invoice,
  Lead,
  LeadFollowUp,
  LeadStatus,
  MaintenanceOccurrence,
  MaterialRequest,
  NotificationRecord,
  PaymentMilestone,
  Product,
  ProjectStatus,
  ProjectTask,
  PurchaseOrder,
  Quotation,
  RMARequest,
  SerializedEquipment,
  ServiceRequest,
  SiteSurvey,
  SolarSystemCategory,
  SolarSystemEstimate,
  StockMovement,
  StockTransfer,
  SubsidyApplication,
  Supplier,
  SupplierPayment,
  UtilityApplication,
  Warehouse,
  WarrantyRecord,
  WorkOrder,
} from '@/types/entities';

function makeRef(prefix: string, n: number) {
  return `${prefix}-${String(n).padStart(4, '0')}`;
}

function isoDate(d: Date) {
  return format(d, 'yyyy-MM-dd');
}

function pick<T>(arr: T[], idx: number): T {
  return arr[idx % arr.length];
}

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const existingCount = await db.branches.count();
  if (existingCount > 0) return false;

  const now = new Date();
  const nowIso = now.toISOString();

  // 1. Branches (3)
  const branches: Branch[] = [
    { id: 'br-cbe', code: 'CBE', name: 'Coimbatore Headquarters', city: 'Coimbatore', managerName: 'Senthil Nathan', workingHours: '09:00–18:00', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'br-erd', code: 'ERD', name: 'Erode Operations Branch', city: 'Erode', managerName: 'Karthik Raj', workingHours: '09:00–18:00', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'br-slm', code: 'SLM', name: 'Salem Service Branch', city: 'Salem', managerName: 'Meera Sundaram', workingHours: '09:00–18:00', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 2. Warehouses (3)
  const warehouses: Warehouse[] = [
    { id: 'wh-erd', code: 'WH-ERD', name: 'Erode Central Solar Warehouse', branchId: 'br-erd', city: 'Erode', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'wh-cbe', code: 'WH-CBE', name: 'Coimbatore Project Equipment Store', branchId: 'br-cbe', city: 'Coimbatore', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'wh-slm', code: 'WH-SLM', name: 'Salem Service Stock Centre', branchId: 'br-slm', city: 'Salem', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 3. Employees (20 realistic demo staff)
  const empData: Array<{ name: string; desig: Employee['designation']; role: Employee['role']; branch: string; dept: string; team?: string; exp: number }> = [
    { name: 'Aravind Karthik', desig: 'Administrator', role: 'administrator', branch: 'br-cbe', dept: 'Operations', exp: 9 },
    { name: 'Meenakshi Sundaram', desig: 'Project Manager', role: 'business_owner', branch: 'br-cbe', dept: 'Executive', exp: 14 },
    { name: 'Priya Dharshini', desig: 'Sales Executive', role: 'sales_executive', branch: 'br-cbe', dept: 'Sales', exp: 5 },
    { name: 'Vigneshwaran S', desig: 'Sales Executive', role: 'sales_executive', branch: 'br-erd', dept: 'Sales', exp: 4 },
    { name: 'Ananya Krishnan', desig: 'Sales Executive', role: 'sales_executive', branch: 'br-slm', dept: 'Sales', exp: 3 },
    { name: 'Senthil Nathan', desig: 'Project Manager', role: 'project_manager', branch: 'br-cbe', dept: 'Projects', exp: 8 },
    { name: 'Prakash Mohan', desig: 'Project Manager', role: 'project_manager', branch: 'br-erd', dept: 'Projects', exp: 7 },
    { name: 'Kavitha Rajan', desig: 'Solar Engineer', role: 'solar_engineer', branch: 'br-cbe', dept: 'Engineering', exp: 6 },
    { name: 'Dinesh Babu', desig: 'Solar Engineer', role: 'solar_engineer', branch: 'br-erd', dept: 'Engineering', exp: 5 },
    { name: 'Murugan Vel', desig: 'Installation Supervisor', role: 'installation_supervisor', branch: 'br-cbe', dept: 'Field Ops', team: 'tm-1', exp: 10 },
    { name: 'Selvam P', desig: 'Installation Supervisor', role: 'installation_supervisor', branch: 'br-erd', dept: 'Field Ops', team: 'tm-2', exp: 8 },
    { name: 'Balaji R', desig: 'Installation Technician', role: 'installation_supervisor', branch: 'br-cbe', dept: 'Field Ops', team: 'tm-1', exp: 4 },
    { name: 'Manoj Kumar', desig: 'Installation Technician', role: 'installation_supervisor', branch: 'br-erd', dept: 'Field Ops', team: 'tm-2', exp: 3 },
    { name: 'Surya Prakash', desig: 'Installation Technician', role: 'installation_supervisor', branch: 'br-slm', dept: 'Field Ops', team: 'tm-3', exp: 5 },
    { name: 'Divya Bharathi', desig: 'Service Technician', role: 'service_coordinator', branch: 'br-slm', dept: 'Service', team: 'tm-4', exp: 6 },
    { name: 'Harish K', desig: 'Service Technician', role: 'service_coordinator', branch: 'br-cbe', dept: 'Service', team: 'tm-4', exp: 4 },
    { name: 'Rajesh Kumar', desig: 'Inventory Executive', role: 'inventory_manager', branch: 'br-erd', dept: 'Inventory', exp: 7 },
    { name: 'Suresh Babu', desig: 'Purchase Executive', role: 'purchase_manager', branch: 'br-cbe', dept: 'Procurement', exp: 6 },
    { name: 'Lakshmi Narayanan', desig: 'Accountant', role: 'accountant', branch: 'br-cbe', dept: 'Finance', exp: 11 },
    { name: 'Deepak Nair', desig: 'Service Technician', role: 'service_coordinator', branch: 'br-erd', dept: 'Service', team: 'tm-3', exp: 4 },
  ];

  const employees: Employee[] = empData.map((e, i) => ({
    id: `emp-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.employee, i + 1),
    name: e.name,
    phoneMasked: `+91 98XXX ${String(41000 + i * 137).slice(0, 5)}`,
    email: `${e.name.toLowerCase().replace(/[^a-z]/g, '.')}@example.com`,
    department: e.dept,
    designation: e.desig,
    role: e.role,
    branchId: e.branch,
    teamId: e.team,
    joiningDate: isoDate(subMonths(now, 12 + i * 2)),
    skills: e.dept === 'Engineering' ? ['Site Assessment', 'System Documentation'] : e.dept === 'Field Ops' ? ['Rooftop Mounting', 'Module Handling'] : ['CRM Operations', 'Customer Coordination'],
    experienceYears: e.exp,
    workingHours: '09:00–18:00',
    status: i === 19 ? 'On Leave' : 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // 4. Installation Teams (4)
  const teams: InstallationTeam[] = [
    { id: 'tm-1', refNumber: makeRef(REF_PREFIXES.team, 1), name: 'Helios Alpha Crew', branchId: 'br-cbe', leaderId: 'emp-10', memberIds: ['emp-10', 'emp-12'], specializations: ['Residential Rooftop', 'Hybrid Solar'], workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], workingHours: '09:00–18:00', maxParallelProjects: 3, availability: 'Available', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'tm-2', refNumber: makeRef(REF_PREFIXES.team, 2), name: 'Solaris Commercial Team', branchId: 'br-erd', leaderId: 'emp-11', memberIds: ['emp-11', 'emp-13'], specializations: ['Commercial Rooftop', 'Industrial Solar'], workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], workingHours: '09:00–18:00', maxParallelProjects: 2, availability: 'Busy', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'tm-3', refNumber: makeRef(REF_PREFIXES.team, 3), name: 'Apex Ground Crew', branchId: 'br-slm', leaderId: 'emp-14', memberIds: ['emp-14', 'emp-20'], specializations: ['Ground-Mounted Solar', 'Industrial Solar'], workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], workingHours: '09:00–18:00', maxParallelProjects: 2, availability: 'Available', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
    { id: 'tm-4', refNumber: makeRef(REF_PREFIXES.team, 4), name: 'Vanguard O&M Team', branchId: 'br-cbe', leaderId: 'emp-15', memberIds: ['emp-15', 'emp-16'], specializations: ['Preventive Maintenance', 'Warranty Service'], workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], workingHours: '09:00–18:00', maxParallelProjects: 5, availability: 'Available', status: 'Active', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 5. Suppliers (10)
  const supplierNames = [
    ['SunCore Modules India (Demo)', 'Coimbatore', ['Solar PV Modules', 'Bifacial Modules']],
    ['VoltGrid Inverters Pvt Ltd (Demo)', 'Chennai', ['On-Grid Inverters', 'Hybrid Inverters']],
    ['GreenCell Storage Systems (Demo)', 'Bengaluru', ['Battery Storage']],
    ['TitanMount Structures (Demo)', 'Erode', ['Mounting Structures']],
    ['Kaveri Solar Cables (Demo)', 'Tiruppur', ['Cables', 'Connectors']],
    ['Apex Energy Distributors (Demo)', 'Madurai', ['Solar PV Modules', 'On-Grid Inverters']],
    ['ProtectPro Electricals (Demo)', 'Salem', ['Electrical Protection Equipment', 'Earthing Equipment']],
    ['HelioTrack Accessories (Demo)', 'Coimbatore', ['Monitoring Accessories']],
    ['Deccan Solar Components (Demo)', 'Karur', ['Installation Consumables', 'Cables']],
    ['Western Ghats Renewables Supply (Demo)', 'Pollachi', ['Off-Grid Inverters', 'Battery Storage']],
  ] as const;

  const suppliers: Supplier[] = supplierNames.map(([name, city, cats], i) => ({
    id: `sup-${i + 1}`,
    name,
    contactPerson: ['Ramesh K', 'Sathish M', 'Nandhini R', 'Vijay P', 'Gopal T', 'Saravanan B', 'Preethi S', 'Naveen V', 'Anand J', 'Revathi N'][i],
    phoneMasked: `+91 94XXX ${String(21000 + i * 313).slice(0, 5)}`,
    email: `supplier${i + 1}@example.com`,
    address: `${12 + i * 5}, Industrial Estate Road, ${city}`,
    city,
    categories: [...cats],
    taxReference: `33SUPP${String(1000 + i)}A1Z${i % 9}`,
    paymentTermsDays: [15, 30, 30, 45][i % 4],
    leadTimeDays: [5, 7, 10, 14][i % 4],
    warrantySupport: 'Manufacturer terms recorded per invoice (demo)',
    isPreferred: i < 5,
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // 6. Products (18 core solar catalogue items matching prompt sample prices)
  const productSeeds: Array<Omit<Product, 'id' | 'createdAt' | 'updatedAt'>> = [
    { sku: 'SOL-MOD-440', name: '440W Solar PV Module', category: 'Monocrystalline Modules', brand: 'HelioCore', model: 'HC-M440', description: 'Fictional 440W mono PERC solar module for rooftop installations.', ratedWatts: 440, unit: 'Nos', purchasePricePaise: 850000, sellingPricePaise: 1050000, taxPct: 12, warrantyMonths: 144, serialTracked: true, minStock: 40, preferredSupplierId: 'sup-1', status: 'Active' },
    { sku: 'SOL-MOD-550', name: '550W Solar PV Module', category: 'Monocrystalline Modules', brand: 'HelioCore', model: 'HC-M550', description: 'Fictional 550W high-efficiency mono solar module.', ratedWatts: 550, unit: 'Nos', purchasePricePaise: 1020000, sellingPricePaise: 1250000, taxPct: 12, warrantyMonths: 144, serialTracked: true, minStock: 60, preferredSupplierId: 'sup-1', status: 'Active' },
    { sku: 'SOL-MOD-580', name: '580W Bifacial Solar PV Module', category: 'Bifacial Modules', brand: 'SunNova', model: 'SN-BF580', description: 'Fictional 580W bifacial module for commercial & industrial projects.', ratedWatts: 580, unit: 'Nos', purchasePricePaise: 1140000, sellingPricePaise: 1380000, taxPct: 12, warrantyMonths: 180, serialTracked: true, minStock: 50, preferredSupplierId: 'sup-1', status: 'Active' },
    { sku: 'INV-OG-3KW', name: '3kW On-Grid Inverter', category: 'On-Grid Inverters', brand: 'VoltGrid', model: 'VG-OG3', description: 'Fictional 3kW single-phase grid-connected string inverter.', ratedAcKw: 3, unit: 'Nos', purchasePricePaise: 2550000, sellingPricePaise: 3200000, taxPct: 12, warrantyMonths: 60, serialTracked: true, minStock: 10, preferredSupplierId: 'sup-2', status: 'Active' },
    { sku: 'INV-OG-5KW', name: '5kW On-Grid Inverter', category: 'On-Grid Inverters', brand: 'VoltGrid', model: 'VG-OG5', description: 'Fictional 5kW grid-connected solar inverter.', ratedAcKw: 5, unit: 'Nos', purchasePricePaise: 3800000, sellingPricePaise: 4800000, taxPct: 12, warrantyMonths: 60, serialTracked: true, minStock: 12, preferredSupplierId: 'sup-2', status: 'Active' },
    { sku: 'INV-OG-10KW', name: '10kW On-Grid Inverter', category: 'On-Grid Inverters', brand: 'VoltGrid', model: 'VG-OG10', description: 'Fictional 10kW three-phase commercial inverter.', ratedAcKw: 10, unit: 'Nos', purchasePricePaise: 6400000, sellingPricePaise: 7900000, taxPct: 12, warrantyMonths: 60, serialTracked: true, minStock: 6, preferredSupplierId: 'sup-2', status: 'Active' },
    { sku: 'INV-OG-25KW', name: '25kW Commercial Inverter', category: 'On-Grid Inverters', brand: 'VoltGrid', model: 'VG-C25', description: 'Fictional 25kW three-phase industrial/commercial inverter.', ratedAcKw: 25, unit: 'Nos', purchasePricePaise: 11800000, sellingPricePaise: 14500000, taxPct: 12, warrantyMonths: 60, serialTracked: true, minStock: 5, preferredSupplierId: 'sup-2', status: 'Active' },
    { sku: 'INV-HY-5KW', name: '5kW Hybrid Inverter', category: 'Hybrid Inverters', brand: 'VoltGrid', model: 'VG-HY5', description: 'Fictional 5kW hybrid inverter with battery interface.', ratedAcKw: 5, unit: 'Nos', purchasePricePaise: 5200000, sellingPricePaise: 6400000, taxPct: 12, warrantyMonths: 60, serialTracked: true, minStock: 6, preferredSupplierId: 'sup-2', status: 'Active' },
    { sku: 'BAT-5KWH', name: '5kWh Battery Storage Unit', category: 'Battery Storage', brand: 'GreenCell', model: 'GC-LFP5', description: 'Fictional 5kWh nominal LFP solar battery unit.', nominalKwh: 5, unit: 'Nos', purchasePricePaise: 7800000, sellingPricePaise: 9500000, taxPct: 18, warrantyMonths: 84, serialTracked: true, minStock: 8, preferredSupplierId: 'sup-3', status: 'Active' },
    { sku: 'MNT-SET-STD', name: 'Mounting Equipment Set', category: 'Mounting Structures', brand: 'TitanMount', model: 'TM-RF01', description: 'Fictional anodized aluminium mounting kit per bay.', unit: 'Set', purchasePricePaise: 650000, sellingPricePaise: 850000, taxPct: 18, warrantyMonths: 120, serialTracked: false, minStock: 25, preferredSupplierId: 'sup-4', status: 'Active' },
    { sku: 'MON-ACC-01', name: 'Monitoring Accessory', category: 'Monitoring Accessories', brand: 'HelioTrack', model: 'HT-DL02', description: 'Fictional data-logger placeholder accessory (no live telemetry).', unit: 'Nos', purchasePricePaise: 320000, sellingPricePaise: 450000, taxPct: 18, warrantyMonths: 24, serialTracked: true, minStock: 15, preferredSupplierId: 'sup-8', status: 'Active' },
    { sku: 'CBL-DC-ROLL', name: 'Solar DC Cable Roll (100m)', category: 'Cables', brand: 'Kaveri', model: 'KV-DC4', description: 'Fictional 4 sq mm solar cable roll.', unit: 'Roll', purchasePricePaise: 490000, sellingPricePaise: 650000, taxPct: 18, warrantyMonths: 24, serialTracked: false, minStock: 20, preferredSupplierId: 'sup-5', status: 'Active' },
    { sku: 'CON-MC4-PK', name: 'Connector Pack (10 Pairs)', category: 'Connectors', brand: 'Kaveri', model: 'KV-MC4', description: 'Fictional weather-sealed connector pack.', unit: 'Pack', purchasePricePaise: 60000, sellingPricePaise: 85000, taxPct: 18, warrantyMonths: 12, serialTracked: false, minStock: 50, preferredSupplierId: 'sup-5', status: 'Active' },
    { sku: 'PRT-ASM-01', name: 'Equipment Protection Assembly', category: 'Electrical Protection Equipment', brand: 'ProtectPro', model: 'PP-DB01', description: 'Fictional AC/DC combiner protection enclosure.', unit: 'Set', purchasePricePaise: 410000, sellingPricePaise: 550000, taxPct: 18, warrantyMonths: 24, serialTracked: false, minStock: 18, preferredSupplierId: 'sup-7', status: 'Active' },
    { sku: 'ERT-KIT-01', name: 'Earthing Equipment Kit', category: 'Earthing Equipment', brand: 'ProtectPro', model: 'PP-ER03', description: 'Fictional standard earthing kit reference.', unit: 'Set', purchasePricePaise: 290000, sellingPricePaise: 420000, taxPct: 18, warrantyMonths: 24, serialTracked: false, minStock: 20, preferredSupplierId: 'sup-7', status: 'Active' },
    { sku: 'SVC-SURVEY', name: 'Site Survey Service', category: 'Installation Services', brand: 'Poeage', model: 'SVC-SS', description: 'Scheduled site observation & documentation visit.', unit: 'Visit', purchasePricePaise: 50000, sellingPricePaise: 150000, taxPct: 18, warrantyMonths: 0, serialTracked: false, minStock: 0, status: 'Active' },
    { sku: 'SVC-MAINT', name: 'Standard Maintenance Visit', category: 'Maintenance Services', brand: 'Poeage', model: 'SVC-PM', description: 'Routine administrative preventive maintenance visit.', unit: 'Visit', purchasePricePaise: 45000, sellingPricePaise: 120000, taxPct: 18, warrantyMonths: 0, serialTracked: false, minStock: 0, status: 'Active' },
    { sku: 'AMC-PROF', name: 'Professional Solar Care AMC', category: 'AMC Packages', brand: 'Poeage', model: 'AMC-PRO', description: 'Four scheduled annual maintenance visits.', unit: 'Year', purchasePricePaise: 250000, sellingPricePaise: 799900, taxPct: 18, warrantyMonths: 12, serialTracked: false, minStock: 0, status: 'Active' },
  ];

  const products: Product[] = productSeeds.map((p, i) => ({
    ...p,
    id: `prod-${i + 1}`,
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // 7. Inventory Balances (all 3 warehouses, with a few intentional low-stock alerts)
  const inventoryBalances: InventoryBalance[] = [];
  const stockMovements: StockMovement[] = [];
  products.forEach((prod, pi) => {
    if (prod.category.includes('Service') || prod.category.includes('AMC')) return;
    warehouses.forEach((wh, wi) => {
      const isLowAlert = (pi === 1 && wi === 1) || (pi === 5 && wi === 0) || (pi === 8 && wi === 2);
      const onHand = isLowAlert ? Math.max(2, Math.floor(prod.minStock * 0.35)) : prod.minStock + 15 + ((pi * 7 + wi * 11) % 60);
      const reserved = isLowAlert ? 2 : Math.min(10, Math.floor(onHand * 0.15));
      inventoryBalances.push({
        id: `inv-${prod.id}-${wh.id}`,
        productId: prod.id,
        warehouseId: wh.id,
        onHandQty: onHand,
        reservedQty: reserved,
        projectIssuedQty: (pi + wi) % 8,
        inTransitQty: isLowAlert ? 12 : 0,
        avgUnitCostPaise: prod.purchasePricePaise,
        lastMovementDate: isoDate(subDays(now, (pi + wi * 3) % 25)),
        createdAt: nowIso,
        updatedAt: nowIso,
      });
      stockMovements.push({
        id: `sm-init-${prod.id}-${wh.id}`,
        productId: prod.id,
        warehouseId: wh.id,
        type: 'Opening Stock',
        qtyDelta: onHand,
        unitCostPaise: prod.purchasePricePaise,
        referenceType: 'Seed',
        referenceNumber: 'OPENING-2026',
        notes: 'Initial demonstration warehouse stock',
        createdAt: subDays(now, 60).toISOString(),
        updatedAt: subDays(now, 60).toISOString(),
      });
    });
  });

  // 8. Customers (18 flagship fictional accounts including all named sample customers)
  const customerSeeds: Array<{ name: string; company?: string; cat: CustomerCategory; city: string; branch: string }> = [
    { name: 'Green Horizon Residence', cat: 'Residential Homeowner', city: 'Coimbatore', branch: 'br-cbe' },
    { name: 'Royal Pearl Residency', cat: 'Residential Homeowner', city: 'Erode', branch: 'br-erd' },
    { name: 'Sunrise Apartment Association', company: 'Sunrise Welfare Association', cat: 'Apartment Association', city: 'Coimbatore', branch: 'br-cbe' },
    { name: 'Kongu Commercial Complex', company: 'Kongu Estates', cat: 'Commercial Office', city: 'Erode', branch: 'br-erd' },
    { name: 'Emerald Educational Campus', company: 'Emerald Trust', cat: 'Educational Institution', city: 'Salem', branch: 'br-slm' },
    { name: 'Golden Leaf Textiles', company: 'Golden Leaf Exports', cat: 'Industrial Facility', city: 'Tiruppur', branch: 'br-erd' },
    { name: 'Western Valley Warehouse', company: 'Western Valley Logistics', cat: 'Warehouse', city: 'Coimbatore', branch: 'br-cbe' },
    { name: 'Bluecrest Engineering Industries', company: 'Bluecrest Engineering Pvt Ltd', cat: 'Industrial Facility', city: 'Coimbatore', branch: 'br-cbe' },
    { name: 'Sri Murugan Industrial Works', company: 'Sri Murugan Works', cat: 'Industrial Facility', city: 'Salem', branch: 'br-slm' },
    { name: 'Evergreen Business Park', company: 'Evergreen Properties', cat: 'Commercial Office', city: 'Chennai', branch: 'br-cbe' },
    { name: 'Silver Oak Agro Estates', company: 'Silver Oak Farms', cat: 'Agricultural Business', city: 'Pollachi', branch: 'br-cbe' },
    { name: 'Lotus Hospitality Centre', company: 'Lotus Hotels Group', cat: 'Hospitality Business', city: 'Madurai', branch: 'br-slm' },
    { name: 'Kaveri Diagnostics Hospital', company: 'Kaveri Healthcare', cat: 'Hospital', city: 'Karur', branch: 'br-erd' },
    { name: 'Vellore Retail Mart', company: 'Vellore Traders', cat: 'Retail Business', city: 'Namakkal', branch: 'br-slm' },
    { name: 'Narmada Residency Villa', cat: 'Residential Homeowner', city: 'Gobichettipalayam', branch: 'br-erd' },
    { name: 'Orchid Meadows Home', cat: 'Residential Homeowner', city: 'Coimbatore', branch: 'br-cbe' },
    { name: 'Saffron Spices Mill', company: 'Saffron Foods', cat: 'Industrial Facility', city: 'Erode', branch: 'br-erd' },
    { name: 'Crescent Academy School', company: 'Crescent Education Society', cat: 'Educational Institution', city: 'Salem', branch: 'br-slm' },
  ];

  const customers: Customer[] = customerSeeds.map((c, i) => ({
    id: `cus-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.customer, i + 1),
    name: c.name,
    companyName: c.company,
    contactPerson: ['Rajan S', 'Kavya M', 'Prabhu N', 'Sangeetha R', 'Mohan K', 'Tharun V', 'Nithya P', 'Ashok B', 'Vinoth G'][i % 9],
    phoneMasked: `+91 97XXX ${String(10200 + i * 421).slice(0, 5)}`,
    email: `contact.${c.name.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12)}@example.com`,
    billingAddress: `${40 + i * 7}, Fictional Solar Lane, ${c.city}`,
    city: c.city,
    state: 'Tamil Nadu',
    postalCode: `6${String(41001 + i * 37).slice(0, 5)}`,
    category: c.cat,
    taxReference: c.cat === 'Residential Homeowner' ? undefined : `33DEMO${String(2000 + i)}B1Z${i % 9}`,
    paymentTermsDays: [15, 30][i % 2],
    assignedExecutiveId: employees[2 + (i % 3)].id,
    branchId: c.branch,
    notes: 'Fictional demonstration customer record.',
    status: 'Active',
    createdAt: subDays(now, 120 - i * 4).toISOString(),
    updatedAt: nowIso,
  }));

  // 9. Customer Sites (24 sites across the 18 customers)
  const customerSites: CustomerSite[] = [];
  customers.forEach((cus, i) => {
    const propCat: CustomerSite['propertyCategory'] =
      cus.category === 'Residential Homeowner' ? 'Residential Rooftop'
        : cus.category === 'Industrial Facility' || cus.category === 'Warehouse' ? 'Industrial Rooftop'
          : cus.category === 'Educational Institution' ? 'Institutional Property'
            : cus.category === 'Agricultural Business' ? 'Agricultural Property'
              : 'Commercial Rooftop';

    customerSites.push({
      id: `site-${i + 1}`,
      refNumber: makeRef(REF_PREFIXES.site, i + 1),
      customerId: cus.id,
      siteName: `${cus.name} — Main Site`,
      propertyCategory: propCat,
      address: cus.billingAddress,
      city: cus.city,
      siteContact: cus.contactPerson,
      buildingType: propCat === 'Residential Rooftop' ? 'Independent House' : 'Multi-Bay Structure',
      roofType: i % 3 === 0 ? 'RCC Flat Roof' : i % 3 === 1 ? 'Metal Sheet Shed' : 'Tiled / Mixed Roof',
      availableAreaSqFt: 450 + (i % 8) * 600,
      areaCount: 1 + (i % 3),
      preferredWorkHours: '09:00–17:30',
      existingSolarKw: 0,
      utilityRefMasked: `EB-XXXX-${String(1000 + i * 73)}`,
      authorizationNotes: 'Customer-reported site access notes (demo).',
      status: 'Active',
      createdAt: cus.createdAt,
      updatedAt: nowIso,
    });
  });

  // 10. Leads (18 diverse solar enquiries)
  const leadStatuses: LeadStatus[] = ['New', 'Contacted', 'Assessment Pending', 'Site Survey Required', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  const leadSources: Lead['source'][] = ['Customer referral', 'Direct enquiry', 'Website enquiry', 'Showroom visit', 'Social media', 'Local advertisement', 'Dealer referral', 'Commercial enquiry'];
  const leads: Lead[] = customerSeeds.map((c, i) => ({
    id: `lead-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.lead, i + 1),
    customerName: i < 10 ? c.name : `${c.name} Phase II`,
    companyName: c.company,
    phoneMasked: `+91 96XXX ${String(30100 + i * 293).slice(0, 5)}`,
    email: `lead${i + 1}@example.com`,
    city: c.city,
    branchId: c.branch,
    propertyType: c.cat === 'Residential Homeowner' ? 'Residential' : 'Commercial/Industrial',
    customerCategory: c.cat,
    connectionCategory: c.cat === 'Residential Homeowner' ? 'LT Domestic (Demo)' : 'LT/HT Commercial (Demo)',
    monthlyConsumptionKwh: 350 + (i % 7) * 900,
    monthlyExpensePaise: (2800 + (i % 7) * 7600) * 100,
    preferredSystemType: pick<SolarSystemCategory>(['Residential Solar', 'Commercial Solar', 'Industrial Solar', 'Hybrid Solar', 'Grid-Connected Rooftop Solar'], i),
    estimatedBudgetPaise: (220000 + (i % 6) * 450000) * 100,
    estimatedValuePaise: (210000 + (i % 6) * 480000) * 100,
    reportedRoofAreaSqFt: 400 + (i % 6) * 550,
    preferredPeriod: i % 2 === 0 ? 'Next 30 Days' : 'Next Quarter',
    source: pick(leadSources, i),
    assignedExecutiveId: employees[2 + (i % 3)].id,
    followUpDate: isoDate(addDays(now, (i % 10) - 3)),
    status: i < 8 ? 'Won' : pick(leadStatuses, i),
    notes: 'Fictional solar enquiry record.',
    convertedCustomerId: i < 8 ? customers[i].id : undefined,
    convertedSiteId: i < 8 ? customerSites[i].id : undefined,
    createdAt: subDays(now, 45 - i).toISOString(),
    updatedAt: nowIso,
  }));

  // 11. Follow-ups (12)
  const leadFollowUps: LeadFollowUp[] = leads.slice(0, 12).map((lead, i) => ({
    id: `fu-${i + 1}`,
    leadId: lead.id,
    customerId: lead.convertedCustomerId,
    assignedExecutiveId: lead.assignedExecutiveId || 'emp-3',
    followUpDate: isoDate(addDays(now, i - 3)),
    purpose: ['Proposal review', 'Site survey confirmation', 'Electricity bill follow-up', 'Pricing clarification'][i % 4],
    contactMethod: pick(['Phone Call (Demo)', 'Site Visit', 'Email (Demo)', 'In-Person Meeting'] as const, i),
    previousSummary: 'Customer requested illustrative energy and cost summary.',
    nextAction: 'Share updated proposal PDF and confirm preferred schedule.',
    status: i < 2 ? 'Overdue' : i < 5 ? 'Upcoming' : i < 9 ? 'Completed' : 'Rescheduled',
    createdAt: subDays(now, 10).toISOString(),
    updatedAt: nowIso,
  }));

  // 12. Electricity Assessments (10 with 12 monthly records each)
  const months = Array.from({ length: 12 }, (_, idx) => format(subMonths(now, 11 - idx), 'MMM yyyy'));
  const electricityAssessments: ElectricityAssessment[] = customers.slice(0, 10).map((cus, i) => {
    const baseKwh = cus.category === 'Residential Homeowner' ? 380 : cus.category === 'Industrial Facility' ? 6800 : 2100;
    const monthlyRecords = months.map((m, mi) => {
      const seasonal = mi >= 2 && mi <= 5 ? 1.2 : mi >= 9 ? 0.92 : 1.0;
      const kwh = Math.round(baseKwh * seasonal * (0.94 + ((i + mi) % 5) * 0.03));
      const expensePaise = Math.round(kwh * 750 + 25000);
      return { month: m, kwh, expensePaise };
    });
    const totalConsumptionKwh = monthlyRecords.reduce((s, r) => s + r.kwh, 0);
    const totalExpensePaise = monthlyRecords.reduce((s, r) => s + r.expensePaise, 0);
    return {
      id: `ea-${i + 1}`,
      refNumber: makeRef(REF_PREFIXES.assessment, i + 1),
      customerId: cus.id,
      siteId: customerSites[i].id,
      assessmentPeriod: `${months[0]} – ${months[11]}`,
      variableRatePaise: 750,
      fixedChargesPaise: 25000,
      existingSolarKw: 0,
      usagePattern: cus.category === 'Residential Homeowner' ? 'Morning & evening residential load' : 'Daytime operational load',
      totalConsumptionKwh,
      avgMonthlyConsumptionKwh: Math.round(totalConsumptionKwh / 12),
      peakConsumptionKwh: Math.max(...monthlyRecords.map((r) => r.kwh)),
      lowestConsumptionKwh: Math.min(...monthlyRecords.map((r) => r.kwh)),
      totalExpensePaise,
      monthlyRecords,
      notes: 'Fictional 12-month historical consumption record.',
      createdAt: subDays(now, 30 - i).toISOString(),
      updatedAt: nowIso,
    };
  });

  // 13. Site Surveys (10)
  const siteSurveys: SiteSurvey[] = customers.slice(0, 10).map((cus, i) => ({
    id: `ss-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.survey, i + 1),
    customerId: cus.id,
    siteId: customerSites[i].id,
    leadId: leads[i].id,
    surveyDate: isoDate(subDays(now, 25 - i * 2)),
    assignedEngineerId: employees[7 + (i % 2)].id,
    statedRequirement: `Customer reported interest in offset solar array.`,
    roofCategory: customerSites[i].roofType,
    availableAreaSqFt: customerSites[i].availableAreaSqFt,
    shadingObservations: i % 3 === 0 ? 'Minor morning parapet shadow reported' : 'Minimal obstruction reported',
    electricalSystemSummary: 'Customer-reported distribution board location documented.',
    utilityConnectionCategory: cus.category === 'Residential Homeowner' ? 'Single-phase LT (Demo)' : 'Three-phase LT/HT (Demo)',
    accessConsiderations: 'Standard staircase / ladder access noted.',
    customerAuthorized: true,
    reviewRequired: i % 2 === 0,
    estimatedDurationDays: cus.category === 'Residential Homeowner' ? 3 : 12,
    generalObservations: 'Observations recorded for demonstration only. Not an engineering certification.',
    status: i < 7 ? 'Completed' : i === 7 ? 'Submitted for Review' : 'Scheduled',
    createdAt: subDays(now, 26 - i).toISOString(),
    updatedAt: nowIso,
  }));

  // 14. Flagship Sample Projects (8 named in prompt) + 4 more = 12 projects
  const flagshipProjects: Array<{
    name: string;
    cusIdx: number;
    dcKwp: number;
    acKw: number;
    modProdIdx: number;
    invProdIdx: number;
    status: ProjectStatus;
    cat: SolarSystemCategory;
    contractRupees: number;
    startOffsetDays: number;
    targetOffsetDays: number;
    matReady: InstallationProject['materialReadiness'];
    docReady: InstallationProject['documentationReadiness'];
  }> = [
    { name: 'Green Horizon Residential Solar', cusIdx: 0, dcKwp: 3.3, acKw: 3, modProdIdx: 1, invProdIdx: 3, status: 'Completed', cat: 'Residential Solar', contractRupees: 215000, startOffsetDays: -95, targetOffsetDays: -80, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Royal Pearl Rooftop Project', cusIdx: 1, dcKwp: 5.5, acKw: 5, modProdIdx: 1, invProdIdx: 4, status: 'Completed', cat: 'Residential Solar', contractRupees: 345000, startOffsetDays: -75, targetOffsetDays: -60, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Sunrise Apartment Solar Project', cusIdx: 2, dcKwp: 15.4, acKw: 15, modProdIdx: 1, invProdIdx: 5, status: 'Completed', cat: 'Grid-Connected Rooftop Solar', contractRupees: 860000, startOffsetDays: -65, targetOffsetDays: -42, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Kongu Commercial Rooftop', cusIdx: 3, dcKwp: 20.3, acKw: 20, modProdIdx: 2, invProdIdx: 5, status: 'Installation In Progress', cat: 'Commercial Solar', contractRupees: 1120000, startOffsetDays: -12, targetOffsetDays: 10, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Emerald Educational Campus', cusIdx: 4, dcKwp: 30.2, acKw: 25, modProdIdx: 2, invProdIdx: 6, status: 'Scheduled', cat: 'Commercial Solar', contractRupees: 1650000, startOffsetDays: 4, targetOffsetDays: 28, matReady: 'Ready', docReady: 'In Review' },
    { name: 'Golden Leaf Textile Solar Project', cusIdx: 5, dcKwp: 50.5, acKw: 50, modProdIdx: 2, invProdIdx: 6, status: 'Material Planning', cat: 'Industrial Solar', contractRupees: 2680000, startOffsetDays: 10, targetOffsetDays: 45, matReady: 'Partial', docReady: 'In Review' },
    { name: 'Western Valley Warehouse', cusIdx: 6, dcKwp: 75.4, acKw: 75, modProdIdx: 2, invProdIdx: 6, status: 'Documentation Review', cat: 'Industrial Solar', contractRupees: 3850000, startOffsetDays: 18, targetOffsetDays: 60, matReady: 'Not Ready', docReady: 'Pending' },
    { name: 'Bluecrest Industrial Solar Project', cusIdx: 7, dcKwp: 100.3, acKw: 100, modProdIdx: 2, invProdIdx: 6, status: 'Approved', cat: 'Industrial Solar', contractRupees: 5150000, startOffsetDays: 25, targetOffsetDays: 80, matReady: 'Not Ready', docReady: 'Pending' },
    { name: 'Sri Murugan Industrial Works Phase I', cusIdx: 8, dcKwp: 25.5, acKw: 25, modProdIdx: 2, invProdIdx: 6, status: 'Completed', cat: 'Industrial Solar', contractRupees: 1380000, startOffsetDays: -115, targetOffsetDays: -90, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Evergreen Business Park Array', cusIdx: 9, dcKwp: 10.4, acKw: 10, modProdIdx: 1, invProdIdx: 5, status: 'Completed', cat: 'Commercial Solar', contractRupees: 590000, startOffsetDays: -50, targetOffsetDays: -32, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Silver Oak Agro Hybrid Setup', cusIdx: 10, dcKwp: 5.5, acKw: 5, modProdIdx: 1, invProdIdx: 7, status: 'Handover Pending', cat: 'Hybrid Solar', contractRupees: 480000, startOffsetDays: -18, targetOffsetDays: 3, matReady: 'Ready', docReady: 'Ready' },
    { name: 'Lotus Hospitality Rooftop', cusIdx: 11, dcKwp: 12.1, acKw: 10, modProdIdx: 1, invProdIdx: 5, status: 'Completed', cat: 'Commercial Solar', contractRupees: 685000, startOffsetDays: -38, targetOffsetDays: -18, matReady: 'Ready', docReady: 'Ready' },
  ];

  const estimates: SolarSystemEstimate[] = [];
  const quotations: Quotation[] = [];
  const projects: InstallationProject[] = [];
  const bomItems: BomItem[] = [];
  const projectTasks: ProjectTask[] = [];
  const engineeringDocuments: EngineeringDocument[] = [];
  const paymentMilestones: PaymentMilestone[] = [];
  const utilityApplications: UtilityApplication[] = [];
  const subsidyApplications: SubsidyApplication[] = [];
  const commissioningRecords: CommissioningRecord[] = [];
  const installedSystems: InstalledSolarSystem[] = [];
  const equipmentAssets: EquipmentAsset[] = [];
  const serializedEquipment: SerializedEquipment[] = [];
  const warrantyRecords: WarrantyRecord[] = [];
  const energyRecords: EnergyPerformanceRecord[] = [];

  flagshipProjects.forEach((fp, i) => {
    const cus = customers[fp.cusIdx];
    const site = customerSites[fp.cusIdx];
    const mod = products[fp.modProdIdx];
    const inv = products[fp.invProdIdx];
    const modQty = Math.max(2, Math.round((fp.dcKwp * 1000) / (mod.ratedWatts || 550)));
    const invQty = Math.max(1, Math.round(fp.acKw / (inv.ratedAcKw || 5)));

    const eqCost = modQty * mod.sellingPricePaise + invQty * inv.sellingPricePaise + 2500000;
    const labCost = Math.round(fp.contractRupees * 0.14 * 100);
    const estCalc = calculateSolarEstimate({
      moduleWattage: mod.ratedWatts || 550,
      moduleQty: modQty,
      inverterAcKw: inv.ratedAcKw || 5,
      inverterQty: invQty,
      sunHoursPerDay: 4.5,
      performanceFactor: 0.78,
      operatingDaysPerMonth: 30,
      operatingDaysPerYear: 365,
      selfConsumptionPct: 65,
      exportPct: 35,
      variableRatePaise: 750,
      exportCreditPaise: 300,
      equipmentCostPaise: eqCost,
      labourCostPaise: labCost,
      installationChargesPaise: 1500000,
      transportCostPaise: 600000,
      documentationChargesPaise: 500000,
      maintenancePackagePaise: 0,
      discountPaise: 0,
      demoTaxPct: 12,
    });

    const estId = `est-${i + 1}`;
    estimates.push({
      id: estId,
      refNumber: makeRef(REF_PREFIXES.estimate, i + 1),
      customerId: cus.id,
      siteId: site.id,
      surveyId: i < 10 ? siteSurveys[i].id : undefined,
      systemCategory: fp.cat,
      targetDescription: `Illustrative ${fp.dcKwp} kWp array proposal for ${cus.name}`,
      budgetReferencePaise: fp.contractRupees * 100,
      moduleProductId: mod.id,
      moduleName: mod.name,
      moduleWattage: mod.ratedWatts || 550,
      moduleQty: modQty,
      inverterProductId: inv.id,
      inverterName: inv.name,
      inverterAcKw: inv.ratedAcKw || 5,
      inverterQty: invQty,
      mountingCategory: 'Anodized Aluminium Rooftop Structure',
      sunHoursPerDay: 4.5,
      performanceFactor: 0.78,
      operatingDaysPerMonth: 30,
      operatingDaysPerYear: 365,
      selfConsumptionPct: 65,
      exportPct: 35,
      variableRatePaise: 750,
      exportCreditPaise: 300,
      dcCapacityKwp: estCalc.dcCapacityKwp,
      acCapacityKw: estCalc.acCapacityKw,
      dailyGenerationKwh: estCalc.dailyGenerationKwh,
      monthlyGenerationKwh: estCalc.monthlyGenerationKwh,
      annualGenerationKwh: estCalc.annualGenerationKwh,
      annualSelfConsumedKwh: estCalc.annualSelfConsumedKwh,
      annualExportedKwh: estCalc.annualExportedKwh,
      annualBillReductionPaise: estCalc.annualBillReductionPaise,
      annualExportCreditPaise: estCalc.annualExportCreditPaise,
      annualTotalBenefitPaise: estCalc.annualTotalBenefitPaise,
      simplePaybackYears: estCalc.simplePaybackYears,
      equipmentCostPaise: eqCost,
      labourCostPaise: labCost,
      installationChargesPaise: 1500000,
      transportCostPaise: 600000,
      documentationChargesPaise: 500000,
      maintenancePackagePaise: 0,
      discountPaise: 0,
      demoTaxPct: 12,
      taxPaise: estCalc.taxPaise,
      totalEstimatedCostPaise: estCalc.totalEstimatedCostPaise,
      disclaimerAcknowledged: true,
      status: 'Converted',
      createdAt: subDays(now, 40 - i).toISOString(),
      updatedAt: nowIso,
    });

    const qtnId = `qtn-${i + 1}`;
    const qtnSub = Math.round(fp.contractRupees * 100 / 1.12);
    const qtnTax = fp.contractRupees * 100 - qtnSub;
    quotations.push({
      id: qtnId,
      refNumber: makeRef(REF_PREFIXES.quotation, i + 1),
      revision: 1,
      customerId: cus.id,
      siteId: site.id,
      leadId: i < leads.length ? leads[i].id : undefined,
      surveyId: i < 10 ? siteSurveys[i].id : undefined,
      estimateId: estId,
      branchId: cus.branchId,
      proposalDate: isoDate(subDays(now, Math.abs(fp.startOffsetDays) + 12)),
      validUntilDate: isoDate(addDays(now, 15 - (i % 5))),
      salesExecutiveId: employees[2 + (i % 3)].id,
      systemCategory: fp.cat,
      proposedDcKwp: fp.dcKwp,
      proposedAcKw: fp.acKw,
      estimatedDurationDays: fp.dcKwp > 25 ? 30 : 12,
      items: [
        { id: `qi-${i}-1`, productId: mod.id, description: mod.name, sku: mod.sku, quantity: modQty, unit: 'Nos', unitPricePaise: mod.sellingPricePaise, discountPaise: 0, taxPct: 12, lineTotalPaise: Math.round(modQty * mod.sellingPricePaise * 1.12) },
        { id: `qi-${i}-2`, productId: inv.id, description: inv.name, sku: inv.sku, quantity: invQty, unit: 'Nos', unitPricePaise: inv.sellingPricePaise, discountPaise: 0, taxPct: 12, lineTotalPaise: Math.round(invQty * inv.sellingPricePaise * 1.12) },
      ],
      subtotalPaise: qtnSub,
      discountPaise: 0,
      taxPaise: qtnTax,
      totalPaise: fp.contractRupees * 100,
      commercialTerms: 'Demonstration payment terms: 20% confirmation, 40% readiness, 30% installation progress, 10% handover.',
      scopeOfWork: 'Supply of solar modules, inverter, mounting accessories, documentation coordination, and handover record.',
      exclusions: 'Civil modifications, external utility fees, and unapproved site structural changes.',
      warrantyTerms: 'Manufacturer warranty terms recorded separately upon equipment registration.',
      status: fp.status === 'Approved' ? 'Approved' : 'Converted',
      createdAt: subDays(now, Math.abs(fp.startOffsetDays) + 10).toISOString(),
      updatedAt: nowIso,
    });

    const prjId = `prj-${i + 1}`;
    const isCompleted = fp.status === 'Completed';
    const progressPct = isCompleted ? 100 : fp.status === 'Handover Pending' ? 90 : fp.status === 'Installation In Progress' ? 68 : fp.status === 'Scheduled' ? 45 : fp.status === 'Material Planning' ? 30 : 15;

    const milestones = [
      { id: `ms-${i}-1`, name: 'Customer requirements confirmed', weight: 10, status: 'Completed' as const, dueDate: isoDate(addDays(now, fp.startOffsetDays)), completedDate: isoDate(addDays(now, fp.startOffsetDays)) },
      { id: `ms-${i}-2`, name: 'Site survey & proposal approved', weight: 15, status: 'Completed' as const, dueDate: isoDate(addDays(now, fp.startOffsetDays + 2)) },
      { id: `ms-${i}-3`, name: 'Required documents recorded', weight: 15, status: (progressPct >= 30 ? 'Completed' : 'In Progress') as 'Completed' | 'In Progress', dueDate: isoDate(addDays(now, fp.startOffsetDays + 5)) },
      { id: `ms-${i}-4`, name: 'Material list & equipment allocated', weight: 20, status: (progressPct >= 45 ? 'Completed' : progressPct >= 30 ? 'In Progress' : 'Pending') as 'Completed' | 'In Progress' | 'Pending', dueDate: isoDate(addDays(now, fp.startOffsetDays + 8)) },
      { id: `ms-${i}-5`, name: 'Installation task records submitted', weight: 25, status: (progressPct >= 80 ? 'Completed' : progressPct >= 60 ? 'In Progress' : 'Pending') as 'Completed' | 'In Progress' | 'Pending', dueDate: isoDate(addDays(now, fp.targetOffsetDays - 3)) },
      { id: `ms-${i}-6`, name: 'Handover & asset registry completed', weight: 15, status: (isCompleted ? 'Completed' : 'Pending') as 'Completed' | 'Pending', dueDate: isoDate(addDays(now, fp.targetOffsetDays)) },
    ];

    projects.push({
      id: prjId,
      refNumber: makeRef(REF_PREFIXES.project, i + 1),
      name: fp.name,
      customerId: cus.id,
      siteId: site.id,
      quotationId: qtnId,
      branchId: cus.branchId,
      systemCategory: fp.cat,
      plannedDcKwp: fp.dcKwp,
      plannedAcKw: fp.acKw,
      projectManagerId: employees[5 + (i % 2)].id,
      assignedEngineerId: employees[7 + (i % 2)].id,
      assignedTeamId: teams[i % 3].id,
      plannedStartDate: isoDate(addDays(now, fp.startOffsetDays)),
      targetCompletionDate: isoDate(addDays(now, fp.targetOffsetDays)),
      scheduledInstallDate: fp.status !== 'Approved' && fp.status !== 'Documentation Review' ? isoDate(addDays(now, fp.startOffsetDays + 3)) : undefined,
      actualCompletionDate: isCompleted ? isoDate(addDays(now, fp.targetOffsetDays)) : undefined,
      contractValuePaise: fp.contractRupees * 100,
      estimatedMaterialCostPaise: Math.round(fp.contractRupees * 0.62 * 100),
      estimatedLabourCostPaise: Math.round(fp.contractRupees * 0.12 * 100),
      estimatedOtherCostPaise: Math.round(fp.contractRupees * 0.06 * 100),
      materialReadiness: fp.matReady,
      documentationReadiness: fp.docReady,
      progressPct,
      status: fp.status,
      milestones,
      scope: `${fp.dcKwp} kWp DC / ${fp.acKw} kW AC demonstration solar project.`,
      notes: 'Fictional project record for demonstration.',
      createdAt: subDays(now, Math.abs(fp.startOffsetDays) + 5).toISOString(),
      updatedAt: nowIso,
    });

    // BOM items
    bomItems.push(
      {
        id: `bom-${i}-1`,
        projectId: prjId,
        productId: mod.id,
        productName: mod.name,
        sku: mod.sku,
        category: mod.category,
        requiredQty: modQty,
        reservedQty: isCompleted ? 0 : fp.matReady === 'Ready' ? modQty : Math.floor(modQty * 0.5),
        issuedQty: isCompleted || fp.status === 'Installation In Progress' ? modQty : 0,
        consumedQty: isCompleted ? modQty : 0,
        returnedQty: 0,
        unitCostPaise: mod.purchasePricePaise,
        createdAt: nowIso,
        updatedAt: nowIso,
      },
      {
        id: `bom-${i}-2`,
        projectId: prjId,
        productId: inv.id,
        productName: inv.name,
        sku: inv.sku,
        category: inv.category,
        requiredQty: invQty,
        reservedQty: isCompleted ? 0 : fp.matReady === 'Ready' ? invQty : 0,
        issuedQty: isCompleted || fp.status === 'Installation In Progress' ? invQty : 0,
        consumedQty: isCompleted ? invQty : 0,
        returnedQty: 0,
        unitCostPaise: inv.purchasePricePaise,
        createdAt: nowIso,
        updatedAt: nowIso,
      }
    );

    // Project Tasks
    projectTasks.push(
      { id: `tsk-${i}-1`, projectId: prjId, milestoneId: milestones[2].id, title: 'Verify customer & site document pack', assignedEmployeeId: employees[7].id, priority: 'High', startDate: isoDate(addDays(now, fp.startOffsetDays)), dueDate: isoDate(addDays(now, fp.startOffsetDays + 4)), status: progressPct >= 30 ? 'Completed' : 'In Progress', createdAt: nowIso, updatedAt: nowIso },
      { id: `tsk-${i}-2`, projectId: prjId, milestoneId: milestones[3].id, title: 'Allocate solar modules and inverter stock', assignedEmployeeId: employees[16].id, priority: 'High', startDate: isoDate(addDays(now, fp.startOffsetDays + 3)), dueDate: isoDate(addDays(now, fp.startOffsetDays + 8)), status: progressPct >= 45 ? 'Completed' : 'Pending', createdAt: nowIso, updatedAt: nowIso },
      { id: `tsk-${i}-3`, projectId: prjId, milestoneId: milestones[4].id, title: 'Record installation progress updates', assignedEmployeeId: employees[9 + (i % 2)].id, priority: 'Medium', startDate: isoDate(addDays(now, fp.startOffsetDays + 7)), dueDate: isoDate(addDays(now, fp.targetOffsetDays - 2)), status: isCompleted ? 'Completed' : fp.status === 'Installation In Progress' ? 'In Progress' : 'Pending', createdAt: nowIso, updatedAt: nowIso }
    );

    // Engineering Documents
    engineeringDocuments.push({
      id: `edoc-${i}-1`,
      projectId: prjId,
      category: 'Equipment Proposal',
      title: `${fp.name} — Approved Equipment List`,
      revision: 'Rev 1.0',
      preparedBy: 'Kavitha Rajan',
      reviewedBy: isCompleted ? 'Senthil Nathan' : undefined,
      submissionDate: isoDate(addDays(now, fp.startOffsetDays + 2)),
      status: isCompleted ? 'Reviewed' : 'Review Required',
      comments: 'Demonstration reference document only.',
      fileName: `POEAGE-EQ-${i + 1}.pdf`,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // Payment Milestones (20/40/30/10)
    const msDef = [
      { name: 'Project Confirmation', pct: 20, trigger: 'Upon approved quotation' },
      { name: 'Equipment Readiness', pct: 40, trigger: 'Upon material allocation' },
      { name: 'Installation Progress', pct: 30, trigger: 'Upon recorded installation progress' },
      { name: 'Handover', pct: 10, trigger: 'Upon handover documentation' },
    ];
    msDef.forEach((m, mi) => {
      paymentMilestones.push({
        id: `pm-${i}-${mi + 1}`,
        projectId: prjId,
        name: m.name,
        percentage: m.pct,
        amountPaise: Math.round((fp.contractRupees * 100 * m.pct) / 100),
        triggerDescription: m.trigger,
        plannedDate: isoDate(addDays(now, fp.startOffsetDays + mi * 7)),
        status: isCompleted ? 'Paid' : mi === 0 ? 'Invoiced' : 'Pending',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    });

    // Utility Application (simulated manual record)
    utilityApplications.push({
      id: `ua-${i + 1}`,
      refNumber: makeRef(REF_PREFIXES.utilityApplication, i + 1),
      customerId: cus.id,
      siteId: site.id,
      projectId: prjId,
      applicationType: fp.cat === 'Residential Solar' ? 'Net Metering Record (Demo)' : 'Commercial Interconnection Record (Demo)',
      utilityRefMasked: site.utilityRefMasked,
      utilityProviderName: 'Regional Electricity Board (Demo Text)',
      applicationDate: isoDate(addDays(now, fp.startOffsetDays + 1)),
      requiredDocuments: ['Site Survey Record', 'Equipment Datasheet', 'Customer Authorization'],
      coordinatorId: employees[5].id,
      status: isCompleted ? 'Recorded Approval' : i % 2 === 0 ? 'Submitted — Demo Record' : 'Documents Pending',
      nextFollowUpDate: isCompleted ? undefined : isoDate(addDays(now, 5 + i)),
      notes: 'Simulated manual tracking record — not submitted to any real utility.',
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    // Subsidy Application (fictional tracking)
    if (fp.dcKwp <= 30) {
      subsidyApplications.push({
        id: `sub-${subsidyApplications.length + 1}`,
        refNumber: makeRef(REF_PREFIXES.subsidyApplication, subsidyApplications.length + 1),
        customerId: cus.id,
        siteId: site.id,
        projectId: prjId,
        schemeName: 'Illustrative Rooftop Incentive Scheme (Fictional)',
        fictionalRef: `DEMO-SUB-2026-${100 + i}`,
        eligibilityNotes: 'Hypothetical demonstration eligibility note — not verified.',
        hypotheticalAmountPaise: fp.cat === 'Residential Solar' ? 7800000 : 0,
        requiredDocuments: ['Application Form (Demo)', 'Equipment List', 'Completion Record'],
        applicationDate: isoDate(addDays(now, fp.startOffsetDays + 3)),
        responsibleEmployeeId: employees[5].id,
        status: isCompleted ? 'Recorded Disbursement' : 'Under Review',
        followUpDate: isCompleted ? undefined : isoDate(addDays(now, 7 + i)),
        notes: 'Separate from customer receivables. Not a real government application.',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }

    // Completed projects generate Commissioning, Installed System, Equipment Assets, Serials, Warranties, and Energy Records
    if (isCompleted) {
      const sysId = `sys-${installedSystems.length + 1}`;
      commissioningRecords.push({
        id: `com-${commissioningRecords.length + 1}`,
        refNumber: makeRef(REF_PREFIXES.commissioning, commissioningRecords.length + 1),
        projectId: prjId,
        customerId: cus.id,
        siteId: site.id,
        completionDate: isoDate(addDays(now, fp.targetOffsetDays)),
        supervisorId: employees[9].id,
        installedDcKwp: fp.dcKwp,
        installedAcKw: fp.acKw,
        verificationDocRef: `VER-DEMO-${100 + i}`,
        outstandingObservations: 'None recorded at handover (demo).',
        handoverNotes: 'Demonstration completion record — not an electrical safety certificate.',
        checklist: [
          { item: 'Approved project scope reviewed', completed: true },
          { item: 'Applicable project tasks recorded', completed: true },
          { item: 'Material reconciliation completed', completed: true },
          { item: 'Equipment serial numbers recorded', completed: true },
          { item: 'Professional verification documents attached', completed: true },
          { item: 'Customer handover information recorded', completed: true },
        ],
        status: 'Completed',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      installedSystems.push({
        id: sysId,
        refNumber: makeRef(REF_PREFIXES.installedSystem, installedSystems.length + 1),
        customerId: cus.id,
        siteId: site.id,
        projectId: prjId,
        systemCategory: fp.cat,
        installedDcKwp: fp.dcKwp,
        installedAcKw: fp.acKw,
        moduleCount: modQty,
        installationDate: isoDate(addDays(now, fp.startOffsetDays + 5)),
        handoverDate: isoDate(addDays(now, fp.targetOffsetDays)),
        amcStatus: installedSystems.length % 3 === 0 ? 'Expiring Soon' : 'Active',
        warrantySummary: 'Module 12 yrs / Inverter 5 yrs (recorded demo terms)',
        recordedCondition: installedSystems.length === 2 ? 'Attention Required' : 'Good',
        notes: 'No live monitoring connected. Records are manually entered.',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      // Serialized inverter asset
      const invSerial = `INV-SN-2026-${String(1000 + i * 17)}`;
      serializedEquipment.push({
        id: `ser-inv-${i + 1}`,
        serialNumber: invSerial,
        productId: inv.id,
        model: inv.model,
        supplierId: inv.preferredSupplierId,
        warehouseId: warehouses[i % 3].id,
        installedSystemId: sysId,
        customerId: cus.id,
        siteId: site.id,
        warrantyExpiry: isoDate(addDays(now, 1800)),
        status: 'Installed',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      const invAssetId = `ast-inv-${i + 1}`;
      equipmentAssets.push({
        id: invAssetId,
        refNumber: makeRef(REF_PREFIXES.asset, equipmentAssets.length + 1),
        productId: inv.id,
        assetType: 'Inverter',
        serialNumber: invSerial,
        customerId: cus.id,
        siteId: site.id,
        installedSystemId: sysId,
        projectId: prjId,
        installationDate: isoDate(addDays(now, fp.targetOffsetDays)),
        ratedLabel: `${inv.ratedAcKw} kW AC`,
        supplierId: inv.preferredSupplierId,
        warrantyStart: isoDate(addDays(now, fp.targetOffsetDays)),
        warrantyExpiry: isoDate(addDays(now, i === 0 ? 18 : 1800)),
        state: 'Installed',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      warrantyRecords.push({
        id: `war-${warrantyRecords.length + 1}`,
        refNumber: makeRef(REF_PREFIXES.warranty, warrantyRecords.length + 1),
        assetId: invAssetId,
        installedSystemId: sysId,
        productName: inv.name,
        serialNumber: invSerial,
        supplierId: inv.preferredSupplierId,
        category: 'Inverter Warranty',
        startDate: isoDate(addDays(now, fp.targetOffsetDays)),
        expiryDate: isoDate(addDays(now, i === 0 ? 18 : 1800)),
        coverageTerms: 'Recorded demonstration manufacturer terms.',
        status: i === 0 ? 'Expiring Soon' : 'Active',
        createdAt: nowIso,
        updatedAt: nowIso,
      });

      // Add a couple of serialized solar module samples per completed project
      for (let m = 0; m < Math.min(4, modQty); m++) {
        const modSerial = `PV-MOD-${String(260000 + i * 100 + m)}`;
        serializedEquipment.push({
          id: `ser-mod-${i}-${m}`,
          serialNumber: modSerial,
          productId: mod.id,
          model: mod.model,
          supplierId: mod.preferredSupplierId,
          warehouseId: warehouses[i % 3].id,
          installedSystemId: sysId,
          customerId: cus.id,
          siteId: site.id,
          warrantyExpiry: isoDate(addDays(now, 4300)),
          status: 'Installed',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      // Manually entered energy performance records (last 6 months)
      for (let m = 5; m >= 0; m--) {
        const monthStr = format(subMonths(now, m), 'MMM yyyy');
        const estKwh = Math.round(fp.dcKwp * 4.5 * 0.78 * 30);
        const recKwh = Math.round(estKwh * (0.9 + ((i + m) % 5) * 0.04));
        energyRecords.push({
          id: `enr-${energyRecords.length + 1}`,
          refNumber: makeRef(REF_PREFIXES.energyRecord, energyRecords.length + 1),
          installedSystemId: sysId,
          month: monthStr,
          recordedKwh: recKwh,
          sourceLabel: m % 2 === 0 ? 'Fictional Meter Record' : 'Sample Customer Report',
          selfConsumptionKwh: Math.round(recKwh * 0.65),
          exportKwh: Math.round(recKwh * 0.35),
          observation: 'Manually entered demonstration record — no live inverter telemetry.',
          enteredBy: 'Divya Bharathi',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }
    }
  });

  // Extra in-stock serial numbers for inventory traceability
  for (let s = 1; s <= 16; s++) {
    const prod = products[s % 6];
    serializedEquipment.push({
      id: `ser-stk-${s}`,
      serialNumber: `POEAGE-STK-2026-${String(5000 + s)}`,
      productId: prod.id,
      model: prod.model,
      supplierId: prod.preferredSupplierId,
      warehouseId: warehouses[s % 3].id,
      status: s <= 3 ? 'Reserved' : 'In Stock',
      reservedProjectId: s <= 3 ? projects[3].id : undefined,
      warrantyExpiry: isoDate(addDays(now, prod.warrantyMonths * 30)),
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  // 15. Material Requests (5)
  const materialRequests: MaterialRequest[] = projects.slice(3, 8).map((p, i) => ({
    id: `mr-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.materialRequest, i + 1),
    projectId: p.id,
    warehouseId: warehouses[i % 3].id,
    requiredDate: isoDate(addDays(now, 3 + i * 2)),
    requestedBy: employees[5].name,
    items: [{ productId: products[2].id, productName: products[2].name, qty: 20 + i * 10 }],
    priority: i === 0 ? 'Critical' : 'High',
    status: i === 0 ? 'Approved' : i === 1 ? 'Submitted' : 'Under Review',
    notes: 'Demo project material requirement request.',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // 16. Stock Transfers (3)
  const stockTransfers: StockTransfer[] = [
    { id: 'st-1', refNumber: makeRef(REF_PREFIXES.stockTransfer, 1), sourceWarehouseId: 'wh-erd', destinationWarehouseId: 'wh-cbe', productId: 'prod-2', qty: 25, requestedDate: isoDate(subDays(now, 4)), approvedBy: 'Rajesh Kumar', transportRef: 'DEMO-TRN-01', status: 'In Transit', createdAt: nowIso, updatedAt: nowIso },
    { id: 'st-2', refNumber: makeRef(REF_PREFIXES.stockTransfer, 2), sourceWarehouseId: 'wh-cbe', destinationWarehouseId: 'wh-slm', productId: 'prod-5', qty: 4, requestedDate: isoDate(subDays(now, 10)), approvedBy: 'Rajesh Kumar', transportRef: 'DEMO-TRN-02', status: 'Received', createdAt: nowIso, updatedAt: nowIso },
    { id: 'st-3', refNumber: makeRef(REF_PREFIXES.stockTransfer, 3), sourceWarehouseId: 'wh-erd', destinationWarehouseId: 'wh-slm', productId: 'prod-12', qty: 10, requestedDate: isoDate(now), status: 'Pending Approval', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 17. Purchase Orders (6) & Goods Receipts (3) & Supplier Payments (3)
  const purchaseOrders: PurchaseOrder[] = [0, 1, 2, 3, 4, 5].map((i) => {
    const sup = suppliers[i];
    const prod = products[i % 7];
    const qty = 20 + i * 10;
    const sub = qty * prod.purchasePricePaise;
    const tax = Math.round(sub * 0.12);
    return {
      id: `po-${i + 1}`,
      refNumber: makeRef(REF_PREFIXES.purchaseOrder, i + 1),
      supplierId: sup.id,
      warehouseId: warehouses[i % 3].id,
      projectId: projects[i + 2]?.id,
      orderDate: isoDate(subDays(now, 20 - i * 2)),
      expectedDeliveryDate: isoDate(addDays(now, i < 2 ? -2 : 5 + i)),
      items: [{ productId: prod.id, productName: prod.name, orderedQty: qty, receivedQty: i < 3 ? qty : 0, unitPricePaise: prod.purchasePricePaise, taxPct: 12 }],
      subtotalPaise: sub,
      taxPaise: tax,
      transportPaise: 450000,
      totalPaise: sub + tax + 450000,
      status: i < 3 ? 'Fully Received' : i === 3 ? 'Ordered' : 'Pending Approval',
      notes: 'Demonstration purchase order record.',
      createdAt: subDays(now, 20 - i * 2).toISOString(),
      updatedAt: nowIso,
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 3).map((po, i) => ({
    id: `grn-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.goodsReceipt, i + 1),
    purchaseOrderId: po.id,
    supplierId: po.supplierId,
    warehouseId: po.warehouseId,
    receiptDate: isoDate(subDays(now, 10 - i * 2)),
    supplierInvoiceRef: `SUP-INV-${20260 + i}`,
    items: po.items.map((it) => ({ productId: it.productId, productName: it.productName, receivedQty: it.orderedQty, acceptedQty: it.orderedQty, rejectedQty: 0, unitCostPaise: it.unitPricePaise })),
    totalValuePaise: po.totalPaise,
    status: 'Posted',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const supplierPayments: SupplierPayment[] = goodsReceipts.map((grn, i) => ({
    id: `spay-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.supplierPayment, i + 1),
    supplierId: grn.supplierId,
    paymentDate: isoDate(subDays(now, 6 - i)),
    amountPaise: Math.round(grn.totalValuePaise * (i === 0 ? 1 : 0.6)),
    method: 'Bank Transfer',
    referencePlaceholder: `DEMO-UTR-${9000 + i}`,
    notes: 'Simulated supplier payment record.',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  // 18. Appointments (8)
  const appointments: Appointment[] = [
    { id: 'appt-1', customerId: customers[3].id, siteId: customerSites[3].id, projectId: projects[3].id, type: 'Installation Work', title: 'Kongu Commercial Rooftop — Phase II', teamId: 'tm-2', employeeIds: ['emp-11', 'emp-13'], date: isoDate(now), startTime: '09:30', endTime: '17:00', priority: 'High', status: 'In Progress', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-2', customerId: customers[4].id, siteId: customerSites[4].id, projectId: projects[4].id, type: 'Equipment Delivery', title: 'Emerald Campus Material Dispatch', teamId: 'tm-1', employeeIds: ['emp-10', 'emp-12'], date: isoDate(addDays(now, 1)), startTime: '10:00', endTime: '13:00', priority: 'High', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-3', customerId: customers[10].id, siteId: customerSites[10].id, projectId: projects[10].id, type: 'Customer Handover', title: 'Silver Oak Agro Handover Walk', teamId: 'tm-1', employeeIds: ['emp-10'], date: isoDate(addDays(now, 2)), startTime: '11:00', endTime: '12:30', priority: 'Medium', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-4', customerId: customers[0].id, siteId: customerSites[0].id, type: 'Preventive Maintenance', title: 'Green Horizon Quarterly Maintenance', teamId: 'tm-4', employeeIds: ['emp-15'], date: isoDate(addDays(now, 3)), startTime: '10:00', endTime: '12:00', priority: 'Low', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-5', customerId: customers[5].id, siteId: customerSites[5].id, projectId: projects[5].id, type: 'Project Review', title: 'Golden Leaf BOM Review Meeting', teamId: 'tm-2', employeeIds: ['emp-6', 'emp-8'], date: isoDate(addDays(now, 4)), startTime: '14:00', endTime: '15:30', priority: 'High', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-6', customerId: customers[12].id, siteId: customerSites[12].id, type: 'Site Survey', title: 'Kaveri Diagnostics Initial Survey', teamId: 'tm-3', employeeIds: ['emp-8'], date: isoDate(addDays(now, 5)), startTime: '10:30', endTime: '13:00', priority: 'Medium', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-7', customerId: customers[1].id, siteId: customerSites[1].id, type: 'Corrective Maintenance', title: 'Royal Pearl Inverter Check', teamId: 'tm-4', employeeIds: ['emp-16'], date: isoDate(addDays(now, 2)), startTime: '14:00', endTime: '16:00', priority: 'High', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'appt-8', customerId: customers[6].id, siteId: customerSites[6].id, projectId: projects[6].id, type: 'Documentation Visit', title: 'Western Valley Document Collection', teamId: 'tm-3', employeeIds: ['emp-14'], date: isoDate(addDays(now, 6)), startTime: '09:30', endTime: '11:30', priority: 'Medium', status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 19. AMC Contracts (6) & Maintenance Occurrences (12)
  const amcContracts: AMCContract[] = installedSystems.map((sys, i) => ({
    id: `amc-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.amc, i + 1),
    customerId: sys.customerId,
    siteId: sys.siteId,
    installedSystemId: sys.id,
    planName: sys.installedDcKwp >= 20 ? 'Commercial Solar Care' : sys.installedDcKwp >= 5 ? 'Professional Solar Care' : 'Essential Solar Care',
    contractType: sys.installedDcKwp >= 20 ? 'Commercial Solar Maintenance' : 'Scheduled Preventive Maintenance',
    startDate: isoDate(subDays(now, i === 0 ? 345 : 120)),
    expiryDate: isoDate(addDays(now, i === 0 ? 20 : 245)),
    contractValuePaise: (sys.installedDcKwp >= 20 ? 24999 : sys.installedDcKwp >= 5 ? 7999 : 3999) * 100,
    includedVisits: sys.installedDcKwp >= 20 ? 6 : 4,
    completedVisits: i % 3 + 1,
    partsCovered: sys.installedDcKwp >= 20,
    labourCovered: true,
    paymentFrequency: 'Annual',
    coordinatorId: employees[14].id,
    status: i === 0 ? 'Expiring Soon' : 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const maintenanceOccurrences: MaintenanceOccurrence[] = amcContracts.flatMap((amc, i) => [
    { id: `mo-${i}-1`, amcId: amc.id, installedSystemId: amc.installedSystemId, customerId: amc.customerId, scheduledDate: isoDate(subDays(now, 30 - i * 2)), frequency: 'Quarterly', assignedTeamId: 'tm-4', status: 'Completed', notes: 'Routine administrative visit recorded.', createdAt: nowIso, updatedAt: nowIso },
    { id: `mo-${i}-2`, amcId: amc.id, installedSystemId: amc.installedSystemId, customerId: amc.customerId, scheduledDate: isoDate(addDays(now, 5 + i * 7)), frequency: 'Quarterly', assignedTeamId: 'tm-4', status: 'Scheduled', notes: 'Upcoming scheduled preventive visit.', createdAt: nowIso, updatedAt: nowIso },
  ]);

  // 20. Service Requests (8) & Work Orders (8) & RMA (3)
  const serviceRequests: ServiceRequest[] = [
    { id: 'srv-1', refNumber: makeRef(REF_PREFIXES.serviceRequest, 1), customerId: customers[0].id, siteId: customerSites[0].id, installedSystemId: installedSystems[0]?.id, category: 'Reduced Generation Reported', reportedIssue: 'Customer reported slightly lower monthly meter reading compared to prior quarter.', priority: 'Medium', receivedDate: isoDate(subDays(now, 3)), assignedCoordinatorId: 'emp-15', assignedTechnicianId: 'emp-16', warrantyCovered: true, amcCovered: true, estimatedChargePaise: 0, status: 'Scheduled', createdAt: nowIso, updatedAt: nowIso },
    { id: 'srv-2', refNumber: makeRef(REF_PREFIXES.serviceRequest, 2), customerId: customers[1].id, siteId: customerSites[1].id, installedSystemId: installedSystems[1]?.id, category: 'Inverter Fault Reported', reportedIssue: 'Customer reported an amber indicator light on inverter display.', priority: 'High', receivedDate: isoDate(subDays(now, 1)), assignedCoordinatorId: 'emp-15', assignedTechnicianId: 'emp-16', warrantyCovered: true, amcCovered: true, estimatedChargePaise: 0, status: 'Open', createdAt: nowIso, updatedAt: nowIso },
    { id: 'srv-3', refNumber: makeRef(REF_PREFIXES.serviceRequest, 3), customerId: customers[2].id, siteId: customerSites[2].id, installedSystemId: installedSystems[2]?.id, category: 'Customer Maintenance Request', reportedIssue: 'Requested scheduled maintenance documentation visit.', priority: 'Low', receivedDate: isoDate(subDays(now, 5)), assignedCoordinatorId: 'emp-15', assignedTechnicianId: 'emp-15', warrantyCovered: false, amcCovered: true, estimatedChargePaise: 0, status: 'In Progress', createdAt: nowIso, updatedAt: nowIso },
    { id: 'srv-4', refNumber: makeRef(REF_PREFIXES.serviceRequest, 4), customerId: customers[8].id, siteId: customerSites[8].id, installedSystemId: installedSystems[3]?.id, category: 'Monitoring Record Issue', reportedIssue: 'Manual meter entry sheet requires review.', priority: 'Low', receivedDate: isoDate(subDays(now, 8)), assignedCoordinatorId: 'emp-15', assignedTechnicianId: 'emp-20', warrantyCovered: false, amcCovered: true, estimatedChargePaise: 120000, status: 'Resolved', resolutionNotes: 'Updated manual record sheet with customer.', createdAt: nowIso, updatedAt: nowIso },
    { id: 'srv-5', refNumber: makeRef(REF_PREFIXES.serviceRequest, 5), customerId: customers[9].id, siteId: customerSites[9].id, installedSystemId: installedSystems[4]?.id, category: 'Warranty Request', reportedIssue: 'Submitted documentation check for inverter warranty term.', priority: 'Medium', receivedDate: isoDate(subDays(now, 4)), assignedCoordinatorId: 'emp-15', assignedTechnicianId: 'emp-16', warrantyCovered: true, amcCovered: true, estimatedChargePaise: 0, status: 'Awaiting Equipment', createdAt: nowIso, updatedAt: nowIso },
    { id: 'srv-6', refNumber: makeRef(REF_PREFIXES.serviceRequest, 6), customerId: customers[11].id, siteId: customerSites[11].id, installedSystemId: installedSystems[5]?.id, category: 'General Service Enquiry', reportedIssue: 'Enquiry regarding AMC upgrade to Commercial Solar Care.', priority: 'Low', receivedDate: isoDate(subDays(now, 2)), assignedCoordinatorId: 'emp-15', warrantyCovered: false, amcCovered: true, estimatedChargePaise: 0, status: 'Awaiting Assignment', createdAt: nowIso, updatedAt: nowIso },
  ];

  const workOrders: WorkOrder[] = serviceRequests.map((sr, i) => ({
    id: `wo-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.workOrder, i + 1),
    serviceRequestId: sr.id,
    customerId: sr.customerId,
    siteId: sr.siteId,
    installedSystemId: sr.installedSystemId,
    type: i === 2 ? 'Preventive Maintenance' : i === 4 ? 'Warranty Service' : 'Corrective Maintenance',
    assignedTechnicianId: sr.assignedTechnicianId || 'emp-16',
    assignedTeamId: 'tm-4',
    scheduledDate: isoDate(addDays(now, i - 1)),
    plannedHours: 2,
    workScope: sr.reportedIssue,
    status: sr.status === 'Resolved' ? 'Completed' : sr.status === 'In Progress' ? 'In Progress' : 'Scheduled',
    createdAt: nowIso,
    updatedAt: nowIso,
  }));

  const rmaRequests: RMARequest[] = [
    { id: 'rma-1', refNumber: makeRef(REF_PREFIXES.rma, 1), customerId: customers[9].id, siteId: customerSites[9].id, assetId: equipmentAssets[4]?.id, originalSerial: equipmentAssets[4]?.serialNumber || 'INV-SN-2026-1153', productName: '10kW On-Grid Inverter', supplierId: 'sup-2', serviceRequestId: 'srv-5', issue: 'Warranty review requested based on reported fault indicator.', requestDate: isoDate(subDays(now, 4)), status: 'Review Pending', createdAt: nowIso, updatedAt: nowIso },
    { id: 'rma-2', refNumber: makeRef(REF_PREFIXES.rma, 2), customerId: customers[1].id, siteId: customerSites[1].id, assetId: equipmentAssets[1]?.id, originalSerial: equipmentAssets[1]?.serialNumber || 'INV-SN-2026-1017', productName: '5kW On-Grid Inverter', supplierId: 'sup-2', serviceRequestId: 'srv-2', issue: 'Returned for demonstration inspection.', requestDate: isoDate(subDays(now, 12)), replacementSerial: 'INV-REPL-2026-8801', status: 'Replacement Received', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 21. Invoices (12) & Customer Payments (14) — fully coherent balances
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  projects.forEach((p, i) => {
    const isCompleted = p.status === 'Completed';
    const invDate = isoDate(addDays(now, p.plannedStartDate ? Math.max(-110, -90 + i * 7) : -30));
    const dueDate = isoDate(addDays(now, isCompleted ? -15 + i * 5 : i === 3 ? -12 : 18));
    const totalPaise = isCompleted ? p.contractValuePaise : Math.round(p.contractValuePaise * 0.6);
    const subPaise = Math.round(totalPaise / 1.12);
    const taxPaise = totalPaise - subPaise;

    const paidPaise = isCompleted
      ? (i === 1 ? Math.round(totalPaise * 0.7) : totalPaise)
      : i === 3
        ? Math.round(totalPaise * 0.4)
        : 0;

    const invStatus: Invoice['status'] = paidPaise >= totalPaise ? 'Paid' : paidPaise > 0 ? 'Partially Paid' : i === 3 || i === 5 ? 'Overdue' : 'Unpaid';
    const invId = `inv-${i + 1}`;

    invoices.push({
      id: invId,
      refNumber: makeRef(REF_PREFIXES.invoice, i + 1),
      customerId: p.customerId,
      siteId: p.siteId,
      projectId: p.id,
      branchId: p.branchId,
      invoiceDate: invDate,
      dueDate,
      items: [
        { id: `ii-${i}-1`, description: `${p.name} — Solar System Package (${p.plannedDcKwp} kWp)`, quantity: 1, unitPricePaise: subPaise, discountPaise: 0, taxPct: 12, lineTotalPaise: totalPaise },
      ],
      subtotalPaise: subPaise,
      discountPaise: 0,
      taxPaise,
      roundOffPaise: 0,
      totalPaise,
      paidPaise,
      creditPaise: 0,
      status: invStatus,
      notes: 'Demonstration invoice record — no real financial transaction.',
      createdAt: invDate + 'T10:00:00.000Z',
      updatedAt: nowIso,
    });

    if (paidPaise > 0) {
      customerPayments.push({
        id: `pay-${customerPayments.length + 1}`,
        refNumber: makeRef(REF_PREFIXES.payment, customerPayments.length + 1),
        customerId: p.customerId,
        paymentDate: isoDate(subDays(now, Math.max(1, 20 - i))),
        amountPaise: paidPaise,
        method: pick(['Bank Transfer', 'UPI', 'Cheque'] as const, i),
        allocations: [{ invoiceId: invId, amountPaise: paidPaise }],
        transactionRef: `DEMO-PAY-${4000 + i}`,
        notes: 'Simulated customer payment allocation.',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    }
  });

  // 22. Expenses (12)
  const expCats: Expense['category'][] = ['Installation Labour', 'Project Transportation', 'Equipment Handling', 'Site Travel', 'Engineering Documentation', 'Warehouse Expenses'];
  const expenses: Expense[] = Array.from({ length: 12 }, (_, i) => ({
    id: `exp-${i + 1}`,
    refNumber: makeRef(REF_PREFIXES.expense, i + 1),
    date: isoDate(subDays(now, i * 4)),
    category: pick(expCats, i),
    amountPaise: (8500 + (i % 5) * 14500) * 100,
    branchId: branches[i % 3].id,
    projectId: projects[i % projects.length].id,
    employeeId: employees[5 + (i % 4)].id,
    paymentMethod: 'Bank Transfer',
    description: `Demonstration ${pick(expCats, i).toLowerCase()} expense record.`,
    status: i < 9 ? 'Posted' : 'Pending Approval',
    createdAt: subDays(now, i * 4).toISOString(),
    updatedAt: nowIso,
  }));

  // 23. Attendance (recent 3 days for active employees)
  const attendanceRecords: AttendanceRecord[] = [];
  for (let d = 0; d < 3; d++) {
    const dt = isoDate(subDays(now, d));
    employees.slice(0, 12).forEach((emp, ei) => {
      attendanceRecords.push({
        id: `att-${d}-${ei}`,
        employeeId: emp.id,
        date: dt,
        checkIn: ei === 11 ? undefined : '09:05',
        checkOut: ei === 11 ? undefined : '18:00',
        hoursWorked: ei === 11 ? 0 : 8.9,
        status: ei === 11 ? 'Leave' : ei === 7 && d === 1 ? 'Half Day' : 'Present',
        createdAt: nowIso,
        updatedAt: nowIso,
      });
    });
  }

  // 24. Notifications (seeded from real state)
  const notifications: NotificationRecord[] = [
    { id: 'ntf-1', category: 'Inventory', priority: 'Critical', title: 'Low stock: 550W Solar PV Module', message: 'Coimbatore Project Equipment Store is below minimum stock threshold.', linkPath: '/inventory', isRead: false, dedupeKey: 'low-stock-prod-2-wh-cbe', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ntf-2', category: 'AMC', priority: 'High', title: 'AMC expiring within 30 days', message: `${amcContracts[0]?.refNumber} for ${customers[0].name} is expiring soon.`, linkPath: '/amc-contracts', isRead: false, dedupeKey: 'amc-expiring-amc-1', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ntf-3', category: 'Warranty', priority: 'Medium', title: 'Inverter warranty expiring soon', message: `Warranty ${warrantyRecords[0]?.refNumber} expires within 30 days.`, linkPath: '/warranties', isRead: false, dedupeKey: 'war-expiring-war-1', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ntf-4', category: 'Finance', priority: 'High', title: 'Overdue invoice attention', message: 'One or more project invoices have passed their due date.', linkPath: '/collections', isRead: false, dedupeKey: 'inv-overdue-1', createdAt: nowIso, updatedAt: nowIso },
    { id: 'ntf-5', category: 'Sales', priority: 'Medium', title: 'Overdue sales follow-ups', message: 'Two customer enquiries have follow-ups past today.', linkPath: '/follow-ups', isRead: true, dedupeKey: 'fu-overdue-1', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 25. Documents (6)
  const documents: DocumentRecord[] = [
    { id: 'doc-1', category: 'Solar Proposal', title: 'Bluecrest Industrial 100 kWp Proposal', referenceNumber: quotations[7].refNumber, relatedPath: `/quotations/${quotations[7].id}`, fileName: 'POEAGE-QTN-0008.pdf', fileSizeBytes: 245760, mimeType: 'application/pdf', createdAt: nowIso, updatedAt: nowIso },
    { id: 'doc-2', category: 'Site Survey', title: 'Kongu Commercial Rooftop Survey Record', referenceNumber: siteSurveys[3].refNumber, relatedPath: '/site-surveys', fileName: 'POEAGE-SS-0004.pdf', fileSizeBytes: 184320, mimeType: 'application/pdf', createdAt: nowIso, updatedAt: nowIso },
    { id: 'doc-3', category: 'Handover Report', title: 'Green Horizon Residential Handover', referenceNumber: commissioningRecords[0].refNumber, relatedPath: '/handover', fileName: 'POEAGE-COM-0001.pdf', fileSizeBytes: 312400, mimeType: 'application/pdf', createdAt: nowIso, updatedAt: nowIso },
    { id: 'doc-4', category: 'Maintenance Agreement', title: 'Commercial Solar Care AMC Terms', referenceNumber: amcContracts[0].refNumber, relatedPath: '/amc-contracts', fileName: 'POEAGE-AMC-0001.pdf', fileSizeBytes: 198200, mimeType: 'application/pdf', createdAt: nowIso, updatedAt: nowIso },
  ];

  // 26. Activity Logs
  const activityLogs: ActivityLog[] = [
    { id: 'act-1', userName: 'Aravind Karthik', userRole: 'Administrator', module: 'System', action: 'Initialized', recordRef: 'SEED-V1', description: 'Poeage SolarFlow demonstration database initialized with coherent fictional records.', createdAt: subDays(now, 1).toISOString(), updatedAt: nowIso },
    { id: 'act-2', userName: 'Senthil Nathan', userRole: 'Project Manager', module: 'Projects', action: 'Updated', recordRef: projects[3].refNumber, description: `${projects[3].name} moved to Installation In Progress.`, linkPath: `/projects/${projects[3].id}`, createdAt: subDays(now, 2).toISOString(), updatedAt: nowIso },
    { id: 'act-3', userName: 'Lakshmi Narayanan', userRole: 'Accountant', module: 'Finance', action: 'Payment Recorded', recordRef: customerPayments[0]?.refNumber || 'POEAGE-PAY-0001', description: 'Customer payment allocated against project invoice.', linkPath: '/payments', createdAt: subDays(now, 3).toISOString(), updatedAt: nowIso },
    { id: 'act-4', userName: 'Rajesh Kumar', userRole: 'Inventory Executive', module: 'Inventory', action: 'Goods Receipt Posted', recordRef: goodsReceipts[0].refNumber, description: 'Warehouse stock and weighted-average cost updated from PO.', linkPath: '/goods-receipts', createdAt: subDays(now, 4).toISOString(), updatedAt: nowIso },
  ];

  // 27. Number Sequences
  const sequences = Object.entries(REF_PREFIXES).map(([key, prefix]) => {
    const startMap: Record<string, number> = {
      lead: leads.length + 1,
      customer: customers.length + 1,
      site: customerSites.length + 1,
      assessment: electricityAssessments.length + 1,
      survey: siteSurveys.length + 1,
      estimate: estimates.length + 1,
      quotation: quotations.length + 1,
      project: projects.length + 1,
      materialRequest: materialRequests.length + 1,
      stockTransfer: stockTransfers.length + 1,
      utilityApplication: utilityApplications.length + 1,
      subsidyApplication: subsidyApplications.length + 1,
      commissioning: commissioningRecords.length + 1,
      installedSystem: installedSystems.length + 1,
      asset: equipmentAssets.length + 1,
      serviceRequest: serviceRequests.length + 1,
      workOrder: workOrders.length + 1,
      amc: amcContracts.length + 1,
      warranty: warrantyRecords.length + 1,
      rma: rmaRequests.length + 1,
      purchaseOrder: purchaseOrders.length + 1,
      goodsReceipt: goodsReceipts.length + 1,
      supplierPayment: supplierPayments.length + 1,
      invoice: invoices.length + 1,
      payment: customerPayments.length + 1,
      expense: expenses.length + 1,
      energyRecord: energyRecords.length + 1,
      employee: employees.length + 1,
      team: teams.length + 1,
    };
    return { key, prefix, nextValue: startMap[key] ?? 1 };
  });

  // Persist everything in a single transaction
  await db.transaction('rw', db.tables, async () => {
    await db.branches.bulkPut(branches);
    await db.warehouses.bulkPut(warehouses);
    await db.employees.bulkPut(employees);
    await db.installationTeams.bulkPut(teams);
    await db.suppliers.bulkPut(suppliers);
    await db.products.bulkPut(products);
    await db.inventoryBalances.bulkPut(inventoryBalances);
    await db.stockMovements.bulkPut(stockMovements);
    await db.customers.bulkPut(customers);
    await db.customerSites.bulkPut(customerSites);
    await db.leads.bulkPut(leads);
    await db.leadFollowUps.bulkPut(leadFollowUps);
    await db.electricityAssessments.bulkPut(electricityAssessments);
    await db.siteSurveys.bulkPut(siteSurveys);
    await db.solarSystemEstimates.bulkPut(estimates);
    await db.quotations.bulkPut(quotations);
    await db.installationProjects.bulkPut(projects);
    await db.bomItems.bulkPut(bomItems);
    await db.projectTasks.bulkPut(projectTasks);
    await db.engineeringDocuments.bulkPut(engineeringDocuments);
    await db.paymentMilestones.bulkPut(paymentMilestones);
    await db.utilityApplications.bulkPut(utilityApplications);
    await db.subsidyApplications.bulkPut(subsidyApplications);
    await db.commissioningRecords.bulkPut(commissioningRecords);
    await db.installedSolarSystems.bulkPut(installedSystems);
    await db.equipmentAssets.bulkPut(equipmentAssets);
    await db.serializedEquipment.bulkPut(serializedEquipment);
    await db.warrantyRecords.bulkPut(warrantyRecords);
    await db.energyPerformanceRecords.bulkPut(energyRecords);
    await db.materialRequests.bulkPut(materialRequests);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.appointments.bulkPut(appointments);
    await db.amcContracts.bulkPut(amcContracts);
    await db.maintenanceOccurrences.bulkPut(maintenanceOccurrences);
    await db.serviceRequests.bulkPut(serviceRequests);
    await db.workOrders.bulkPut(workOrders);
    await db.rmaRequests.bulkPut(rmaRequests);
    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.expenses.bulkPut(expenses);
    await db.attendanceRecords.bulkPut(attendanceRecords);
    await db.notifications.bulkPut(notifications);
    await db.documents.bulkPut(documents);
    await db.activityLogs.bulkPut(activityLogs);
    await db.numberSequences.bulkPut(sequences);
    await db.settings.put({
      id: 'default',
      businessName: DEFAULT_SETTINGS.businessName,
      contactEmail: DEFAULT_SETTINGS.contactEmail,
      contactPhone: DEFAULT_SETTINGS.contactPhone,
      address: DEFAULT_SETTINGS.address,
      taxReference: DEFAULT_SETTINGS.taxReference,
      currency: DEFAULT_SETTINGS.currency,
      defaultPaymentTermsDays: DEFAULT_SETTINGS.defaultPaymentTermsDays,
      website: DEFAULT_SETTINGS.website,
      defaultSunHoursPerDay: DEFAULT_SETTINGS.defaultSunHoursPerDay,
      defaultPerformanceFactor: DEFAULT_SETTINGS.defaultPerformanceFactor,
      defaultOperatingDaysPerMonth: DEFAULT_SETTINGS.defaultOperatingDaysPerMonth,
      defaultOperatingDaysPerYear: DEFAULT_SETTINGS.defaultOperatingDaysPerYear,
      defaultSelfConsumptionPct: DEFAULT_SETTINGS.defaultSelfConsumptionPct,
      defaultExportPct: DEFAULT_SETTINGS.defaultExportPct,
      defaultVariableRatePaise: DEFAULT_SETTINGS.defaultVariableRatePaise,
      defaultExportCreditPaise: DEFAULT_SETTINGS.defaultExportCreditPaise,
      defaultDemoTaxPct: DEFAULT_SETTINGS.defaultDemoTaxPct,
      workingHoursStart: DEFAULT_SETTINGS.workingHoursStart,
      workingHoursEnd: DEFAULT_SETTINGS.workingHoursEnd,
      updatedAt: nowIso,
    });
  });

  return true;
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabaseIfEmpty();
}
