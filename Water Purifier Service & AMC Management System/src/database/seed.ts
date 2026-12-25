import { addDays, subDays } from 'date-fns';
import { db } from './db';
import type {
  ActivityLog,
  AMCContract,
  AppDocument,
  AppNotification,
  Appointment,
  AppSettings,
  AttendanceRecord,
  Branch,
  Customer,
  CustomerCategory,
  CustomerLocation,
  CustomerPayment,
  Expense,
  GoodsReceipt,
  InstallationRequest,
  InstalledPurifier,
  InventoryBalance,
  Invoice,
  Lead,
  MaintenanceOccurrence,
  MaterialIssueReturn,
  Product,
  PurchaseOrder,
  PurchaseReturn,
  PurifierComponent,
  Quotation,
  RMARequest,
  SalesOrder,
  SerializedEquipment,
  ServiceObservation,
  ServicePackage,
  ServiceRequest,
  StaffMember,
  StockAdjustment,
  StockMovement,
  StockTransfer,
  Subscription,
  Supplier,
  SupplierPayment,
  TechnicianStock,
  Warehouse,
  WarrantyRecord,
  WaterSource,
  WorkOrder,
} from '@/types/entities';
import { nowISO, uid } from '@/utils/format';

function dateOffset(days: number): string {
  const base = new Date();
  const d = days >= 0 ? addDays(base, days) : subDays(base, -days);
  return d.toISOString().slice(0, 10);
}

function ref(prefix: string, n: number): string {
  return `${prefix}-${String(n).padStart(4, '0')}`;
}

export async function seedDatabase(force = false): Promise<void> {
  if (!force) {
    const count = await db.branches.count();
    if (count > 0) return;
  }

  const ts = nowISO();

  // 1. Settings
  const settings: AppSettings = {
    id: 'default',
    businessName: 'Poeage AquaCare Demo Enterprises',
    businessAddress: '42 Demo Tech Park, Erode Main Road, Gobichettipalayam, TN 638452 (Fictional)',
    businessPhone: '+91 90000 00100',
    businessEmail: 'care@example.com',
    taxRef: 'DEMO-TAX-33AAAAA0000A1Z5',
    website: 'https://poeagetechnology.com',
    currency: 'INR',
    defaultTaxPercent: 18,
    defaultPaymentTerms: 'Net 15 Days',
    workingHoursStart: '09:00',
    workingHoursEnd: '18:30',
    defaultFilterReminderDays: 180,
    amcRenewalLeadDays: 30,
    dateFormat: 'dd MMM yyyy',
    timeFormat: '12h',
    tableDensity: 'compact',
  };

  // 2. Branches
  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'BR-ERD',
      name: 'Erode & Gobichettipalayam Hub',
      city: 'Erode',
      address: '18 Perundurai Road, Erode (Fictional)',
      phone: '+91 90000 01001',
      managerName: 'Karthik Subramanian',
      workingHours: '09:00 - 18:30',
      localities: ['Gobichettipalayam', 'Erode', 'Perundurai', 'Bhavani', 'Sathyamangalam'],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'br-cbe',
      code: 'BR-CBE',
      name: 'Coimbatore Service Centre',
      city: 'Coimbatore',
      address: '104 Avinashi Road, Peelamedu, Coimbatore (Fictional)',
      phone: '+91 90000 01002',
      managerName: 'Priya Venkatesh',
      workingHours: '09:00 - 18:30',
      localities: ['Coimbatore', 'Pollachi', 'Gandhipuram', 'RS Puram', 'Peelamedu'],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'br-tpr',
      code: 'BR-TPR',
      name: 'Tiruppur & Salem Operations',
      city: 'Tiruppur',
      address: '56 Kumaran Road, Tiruppur (Fictional)',
      phone: '+91 90000 01003',
      managerName: 'Senthil Murugan',
      workingHours: '09:00 - 18:30',
      localities: ['Tiruppur', 'Salem', 'Karur', 'Namakkal', 'Madurai'],
      active: true,
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // 3. Warehouses
  const warehouses: Warehouse[] = [
    { id: 'wh-erode', code: 'WH-ERD', name: 'Erode Central Purifier Warehouse', branchId: 'br-erode', city: 'Erode', managerName: 'Ramesh Babu', active: true, createdAt: ts, updatedAt: ts },
    { id: 'wh-cbe', code: 'WH-CBE', name: 'Coimbatore Spare Parts Centre', branchId: 'br-cbe', city: 'Coimbatore', managerName: 'Deepa Krishnan', active: true, createdAt: ts, updatedAt: ts },
    { id: 'wh-tpr', code: 'WH-TPR', name: 'Tiruppur Service Stock Centre', branchId: 'br-tpr', city: 'Tiruppur', managerName: 'Manoj Kumar', active: true, createdAt: ts, updatedAt: ts },
  ];

  // 4. Staff & Technicians
  const techNames = [
    ['Arun Prasad', 'br-erode', ['Residential Purifier Installation', 'RO Equipment Service'], ['Gobichettipalayam', 'Bhavani']],
    ['Balamurugan S', 'br-erode', ['Filter Replacement', 'Preventive Maintenance'], ['Erode', 'Perundurai']],
    ['Chandrasekar R', 'br-erode', ['Commercial Purifier Service', 'RO Equipment Service'], ['Erode', 'Sathyamangalam']],
    ['Dinesh Kumar', 'br-cbe', ['Residential Purifier Installation', 'Filter Replacement'], ['Coimbatore', 'Peelamedu']],
    ['Elangovan M', 'br-cbe', ['Commercial Purifier Service', 'Equipment Replacement'], ['Coimbatore', 'RS Puram']],
    ['Gopinath V', 'br-cbe', ['Preventive Maintenance', 'Filter Replacement'], ['Pollachi', 'Gandhipuram']],
    ['Hariharan P', 'br-tpr', ['RO Equipment Service', 'Residential Purifier Installation'], ['Tiruppur', 'Karur']],
    ['Ilavarasan K', 'br-tpr', ['Filter Replacement', 'Preventive Maintenance'], ['Salem', 'Namakkal']],
    ['Jagadeesh N', 'br-tpr', ['Commercial Purifier Service', 'Equipment Replacement'], ['Madurai', 'Tiruppur']],
    ['Kalaiyarasan T', 'br-erode', ['RO Equipment Service', 'Filter Replacement'], ['Gobichettipalayam', 'Erode']],
  ] as const;

  const staff: StaffMember[] = [
    { id: 'st-admin', employeeId: 'EMP-0001', name: 'Vetri Selvan (Demo)', department: 'Management', designation: 'System Administrator', branchId: 'br-erode', phone: '+91 90000 02001', email: 'admin@example.com', joiningDate: dateOffset(-700), reportingManager: 'Director', workingHours: '09:00-18:30', role: 'admin', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-owner', employeeId: 'EMP-0002', name: 'Lakshmi Narayanan', department: 'Executive', designation: 'Business Owner', branchId: 'br-erode', phone: '+91 90000 02002', email: 'owner@example.com', joiningDate: dateOffset(-900), reportingManager: 'Board', workingHours: '09:00-18:30', role: 'owner', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-sales1', employeeId: 'EMP-0003', name: 'Kavitha Sundaram', department: 'Sales', designation: 'Senior Sales Executive', branchId: 'br-erode', phone: '+91 90000 02003', email: 'kavitha@example.com', joiningDate: dateOffset(-420), reportingManager: 'Lakshmi Narayanan', workingHours: '09:00-18:30', role: 'sales', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-sales2', employeeId: 'EMP-0004', name: 'Praveen Raj', department: 'Sales', designation: 'Sales Executive', branchId: 'br-cbe', phone: '+91 90000 02004', email: 'praveen@example.com', joiningDate: dateOffset(-310), reportingManager: 'Priya Venkatesh', workingHours: '09:00-18:30', role: 'sales', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-coord1', employeeId: 'EMP-0005', name: 'Anitha Moorthy', department: 'Service', designation: 'Service Coordinator', branchId: 'br-erode', phone: '+91 90000 02005', email: 'anitha@example.com', joiningDate: dateOffset(-500), reportingManager: 'Karthik Subramanian', workingHours: '09:00-18:30', role: 'coordinator', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-inv1', employeeId: 'EMP-0006', name: 'Ramesh Babu', department: 'Inventory', designation: 'Inventory Manager', branchId: 'br-erode', phone: '+91 90000 02006', email: 'ramesh@example.com', joiningDate: dateOffset(-620), reportingManager: 'Karthik Subramanian', workingHours: '09:00-18:30', role: 'inventory', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-pur1', employeeId: 'EMP-0007', name: 'Divya Bharathi', department: 'Procurement', designation: 'Purchase Manager', branchId: 'br-cbe', phone: '+91 90000 02007', email: 'divya@example.com', joiningDate: dateOffset(-480), reportingManager: 'Lakshmi Narayanan', workingHours: '09:00-18:30', role: 'purchase', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
    { id: 'st-acc1', employeeId: 'EMP-0008', name: 'Saravanan K', department: 'Finance', designation: 'Senior Accountant', branchId: 'br-erode', phone: '+91 90000 02008', email: 'saravanan@example.com', joiningDate: dateOffset(-550), reportingManager: 'Lakshmi Narayanan', workingHours: '09:00-18:30', role: 'accountant', status: 'Active', isTechnician: false, createdAt: ts, updatedAt: ts },
  ];

  const technicians: StaffMember[] = techNames.map(([name, br, specs, locs], i) => ({
    id: `tech-${i + 1}`,
    employeeId: `EMP-${String(10 + i).padStart(4, '0')}`,
    name,
    department: 'Field Service',
    designation: i % 3 === 0 ? 'Senior Service Technician' : 'Field Service Technician',
    branchId: br,
    phone: `+91 90000 030${String(i + 10)}`,
    email: `tech${i + 1}@example.com`,
    joiningDate: dateOffset(-180 - i * 45),
    reportingManager: 'Anitha Moorthy',
    workingHours: '09:00-18:30',
    workingDays: 'Mon–Sat',
    role: 'technician',
    status: 'Active',
    isTechnician: true,
    specializations: [...specs],
    localities: [...locs],
    experienceYears: 2 + (i % 6),
    availabilityStatus: i === 2 ? 'On Job' : 'Available',
    createdAt: ts,
    updatedAt: ts,
  }));
  staff.push(...technicians);

  // 5. Suppliers
  const supplierData = [
    ['Aquapure Systems India (Demo)', 'Water Purifier Manufacturer', 'Coimbatore'],
    ['ClearFlow Filtration Co (Demo)', 'Filter Supplier', 'Erode'],
    ['MembraneTech Components (Demo)', 'Membrane Supplier', 'Chennai'],
    ['HydroSpark Distributors (Demo)', 'Purifier Distributor', 'Salem'],
    ['PurePart Spare Supplies (Demo)', 'Spare Parts Supplier', 'Tiruppur'],
    ['AquaFit Accessories Ltd (Demo)', 'Installation Accessories Supplier', 'Coimbatore'],
    ['NovaRO Equipment Hub (Demo)', 'Water Purifier Manufacturer', 'Bengaluru'],
    ['CrystalDrop Filters (Demo)', 'Filter Supplier', 'Madurai'],
    ['BlueWave Pumps & Valves (Demo)', 'Spare Parts Supplier', 'Erode'],
    ['Apex Commercial Systems (Demo)', 'General Equipment Supplier', 'Coimbatore'],
  ];
  const suppliers: Supplier[] = supplierData.map(([name, category, city], i) => ({
    id: `sup-${i + 1}`,
    supplierCode: ref('POEAGE-SUP', i + 1),
    name,
    category,
    contactPerson: `Contact ${i + 1}`,
    phone: `+91 90000 040${String(i + 10)}`,
    email: `supplier${i + 1}@example.com`,
    address: `${20 + i} Industrial Estate, ${city} (Fictional)`,
    city,
    taxRef: `DEMO-SUP-${i + 100}`,
    paymentTerms: i % 2 === 0 ? 'Net 30 Days' : 'Net 15 Days',
    leadTimeDays: 3 + (i % 5),
    preferred: i < 4,
    createdAt: ts,
    updatedAt: ts,
  }));

  // 6. Product Catalogue
  const productSeeds: Array<[string, string, string, string, number, number, boolean, boolean, number, number, string?]> = [
    ['POEAGE-PUR-7L-RO', '7-Litre RO Purifier', 'Residential RO Purifiers', 'AquaVibe', 620000, 899900, true, false, 12, 0, '12 LPH'],
    ['POEAGE-PUR-10L-ROUV', '10-Litre RO + UV Purifier', 'RO + UV Purifiers', 'AquaVibe', 880000, 1249900, true, false, 12, 0, '15 LPH'],
    ['POEAGE-PUR-12L-ROUVUF', '12-Litre RO + UV + UF Purifier', 'RO + UV + UF Purifiers', 'ClearPeak', 1150000, 1649900, true, false, 12, 0, '18 LPH'],
    ['POEAGE-PUR-UV', 'UV Purifier', 'UV Purifiers', 'PureStream', 450000, 649900, true, false, 12, 0, '60 LPH'],
    ['POEAGE-PUR-UF', 'UF Purifier', 'UF Purifiers', 'PureStream', 340000, 499900, true, false, 12, 0, 'Gravity'],
    ['POEAGE-COM-25LPH', 'Commercial 25 LPH Purifier', 'Commercial Water Purifiers', 'HydroPro', 1950000, 2850000, true, false, 12, 0, '25 LPH'],
    ['POEAGE-COM-50LPH', 'Commercial 50 LPH Purifier', 'Commercial Water Purifiers', 'HydroPro', 3200000, 4650000, true, false, 12, 0, '50 LPH'],
    ['POEAGE-FLT-SED', 'Sediment Filter', 'Sediment Filters', 'ClearFlow', 18000, 35000, false, false, 3, 180],
    ['POEAGE-FLT-PRE', 'Pre-Filter Housing & Cartridge', 'Pre-Filters', 'ClearFlow', 22000, 42000, false, false, 3, 120],
    ['POEAGE-FLT-CARB', 'Activated Carbon Filter', 'Activated Carbon Filters', 'ClearFlow', 24000, 45000, false, false, 3, 180],
    ['POEAGE-FLT-POST', 'Post-Carbon Filter', 'Post-Carbon Filters', 'ClearFlow', 29000, 55000, false, false, 3, 365],
    ['POEAGE-MEM-RO', 'RO Membrane', 'RO Membranes', 'MembraneTech', 95000, 165000, true, false, 6, 365],
    ['POEAGE-MEM-UF', 'UF Membrane', 'UF Membranes', 'MembraneTech', 52000, 95000, false, false, 6, 365],
    ['POEAGE-LMP-UV', 'UV Lamp', 'UV Lamps', 'PureStream', 42000, 75000, false, false, 6, 365],
    ['POEAGE-CRT-MIN', 'Mineral Cartridge', 'Mineral Cartridges', 'AquaVibe', 36000, 65000, false, false, 3, 365],
    ['POEAGE-PMP-BST', 'Booster Pump 100 GPD', 'Booster Pumps', 'BlueWave', 110000, 185000, true, false, 12, 0],
    ['POEAGE-PSU-24V', 'Power Supply Unit 24V', 'Power Supply Units', 'BlueWave', 52000, 95000, false, false, 6, 0],
    ['POEAGE-SV-24V', 'Solenoid Valve', 'Solenoid Valves', 'BlueWave', 23000, 45000, false, false, 6, 0],
    ['POEAGE-FR-450', 'Flow Restrictor 450', 'Flow Restrictors', 'AquaFit', 9000, 18000, false, false, 0, 0],
    ['POEAGE-HSG-10', 'Filter Housing 10-inch', 'Filter Housings', 'AquaFit', 26000, 50000, false, false, 6, 0],
    ['POEAGE-TNK-10L', 'Water Storage Tank 10L', 'Water Storage Tanks', 'AquaFit', 85000, 145000, false, false, 12, 0],
    ['POEAGE-ACC-CONN', 'Connector & Tubing Pack', 'Pipes and Connectors', 'AquaFit', 9000, 18000, false, false, 0, 0],
    ['POEAGE-SRV-INST', 'Installation Service', 'Service Products', 'Poeage Service', 0, 65000, false, true, 0, 0],
    ['POEAGE-SRV-GEN', 'General Service Visit', 'Service Products', 'Poeage Service', 0, 45000, false, true, 0, 0],
    ['POEAGE-SRV-FLT', 'Filter Replacement Labour', 'Service Products', 'Poeage Service', 0, 35000, false, true, 0, 0],
    ['POEAGE-AMC-BSC', 'Aqua Basic Care AMC', 'AMC Packages', 'Poeage AquaCare', 0, 99900, false, true, 0, 0],
    ['POEAGE-AMC-STD', 'Aqua Standard Care AMC', 'AMC Packages', 'Poeage AquaCare', 0, 249900, false, true, 0, 0],
    ['POEAGE-AMC-CMP', 'Aqua Complete Care AMC', 'AMC Packages', 'Poeage AquaCare', 0, 499900, false, true, 0, 0],
    ['POEAGE-AMC-COM', 'Aqua Commercial Care AMC', 'AMC Packages', 'Poeage AquaCare', 0, 1299900, false, true, 0, 0],
  ];

  const products: Product[] = productSeeds.map(([sku, name, category, brand, purchase, sell, serial, isSvc, warranty, reminder, cap], i) => ({
    id: `prod-${i + 1}`,
    sku,
    name,
    category,
    brand,
    model: `${brand}-${100 + i}`,
    description: `${name} — Fictional demonstration catalogue item for ${category.toLowerCase()}.`,
    capacityLph: cap,
    unit: isSvc ? 'Service' : 'Nos',
    purchasePricePaise: purchase,
    sellingPricePaise: sell,
    taxPercent: 18,
    minStock: isSvc ? 0 : i < 7 ? 4 : i === 7 || i === 11 ? 15 : 8,
    preferredSupplierId: suppliers[i % suppliers.length].id,
    reminderIntervalDays: reminder || undefined,
    warrantyMonths: warranty,
    serialTracked: serial,
    isService: isSvc,
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 7. Service Packages
  const servicePackages: ServicePackage[] = [
    { id: 'pkg-1', code: 'PKG-001', name: 'One-Time General Service', category: 'General Service', includedLabour: true, includedComponents: [], excludedComponents: ['RO Membrane', 'Booster Pump'], includedVisits: 1, durationMonths: 1, pricePaise: 45000, applicableCategories: ['Residential RO Purifiers', 'RO + UV Purifiers'], terms: 'Single scheduled service visit.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'pkg-2', code: 'PKG-002', name: 'Installation Package', category: 'Installation', includedLabour: true, includedComponents: ['Connector & Tubing Pack'], excludedComponents: ['Booster Pump'], includedVisits: 1, durationMonths: 1, pricePaise: 65000, applicableCategories: ['Residential RO Purifiers', 'RO + UV + UF Purifiers'], terms: 'Standard residential installation documentation.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'pkg-3', code: 'PKG-003', name: 'Filter Replacement Package', category: 'Filter Replacement', includedLabour: true, includedComponents: ['Sediment Filter', 'Activated Carbon Filter'], excludedComponents: ['RO Membrane'], includedVisits: 1, durationMonths: 6, pricePaise: 115000, applicableCategories: ['Residential RO Purifiers', 'RO + UV Purifiers'], terms: 'Includes labour & listed filters.', active: true, createdAt: ts, updatedAt: ts },
    { id: 'pkg-4', code: 'PKG-004', name: 'Commercial Maintenance Package', category: 'Commercial', includedLabour: true, includedComponents: ['Pre-Filter', 'Sediment Filter'], excludedComponents: ['UV Lamp', 'Booster Pump'], includedVisits: 4, durationMonths: 12, pricePaise: 1299900, applicableCategories: ['Commercial Water Purifiers'], terms: 'Quarterly scheduled maintenance visits.', active: true, createdAt: ts, updatedAt: ts },
  ];

  // 8. Customers & Locations
  const customerSeeds: Array<[string, CustomerCategory, string, string]> = [
    ['Arun Kumar Residence', 'Residential', 'Gobichettipalayam', 'br-erode'],
    ['Meenakshi Family Residence', 'Residential', 'Erode', 'br-erode'],
    ['Greenfield Apartment Association', 'Apartment Association', 'Coimbatore', 'br-cbe'],
    ['Sri Lakshmi Retail Stores', 'Retail Store', 'Tiruppur', 'br-tpr'],
    ['Royal Pearl Residency', 'Hotel', 'Coimbatore', 'br-cbe'],
    ['Kongu Business Centre', 'Office', 'Erode', 'br-erode'],
    ['Sunrise Educational Campus', 'Educational Institution', 'Sathyamangalam', 'br-erode'],
    ['Emerald Hospitality Services', 'Hotel', 'Salem', 'br-tpr'],
    ['Green Valley Restaurant', 'Restaurant', 'Perundurai', 'br-erode'],
    ['Crescent Commercial Offices', 'Office', 'Coimbatore', 'br-cbe'],
    ['Silver Oak Residential Complex', 'Apartment Association', 'Tiruppur', 'br-tpr'],
    ['Lotus Industrial Services', 'Industrial Establishment', 'Karur', 'br-tpr'],
    ['Suresh & Priya Residence', 'Residential', 'Bhavani', 'br-erode'],
    ['Kavya Maternity Clinic', 'Hospital', 'Namakkal', 'br-tpr'],
    ['Bharath Textiles Office', 'Commercial Property', 'Tiruppur', 'br-tpr'],
    ['Nandhini Residency', 'Residential', 'Pollachi', 'br-cbe'],
    ['Starlight Cafe & Bakery', 'Restaurant', 'Madurai', 'br-tpr'],
    ['Vigneshwara Apartments', 'Apartment Association', 'Erode', 'br-erode'],
    ['Metro Diagnostics Centre', 'Hospital', 'Coimbatore', 'br-cbe'],
    ['Velavan Hardware Mart', 'Retail Store', 'Gobichettipalayam', 'br-erode'],
    ['Anbu Family Residence', 'Residential', 'Salem', 'br-tpr'],
    ['Harmony Learning Academy', 'Educational Institution', 'Pollachi', 'br-cbe'],
    ['Kaveri Lodge & Suites', 'Hotel', 'Karur', 'br-tpr'],
    ['Zenith Software Solutions', 'Office', 'Coimbatore', 'br-cbe'],
    ['Shanthi Residence', 'Residential', 'Perundurai', 'br-erode'],
    ['Modern Foods Processing', 'Industrial Establishment', 'Erode', 'br-erode'],
    ['Bluebell Playschool', 'Educational Institution', 'Tiruppur', 'br-tpr'],
    ['Ganesh Medicals', 'Retail Store', 'Bhavani', 'br-erode'],
    ['Orchid Villas Association', 'Apartment Association', 'Coimbatore', 'br-cbe'],
    ['Subramani Residence', 'Residential', 'Sathyamangalam', 'br-erode'],
  ];

  const waterSources: WaterSource[] = ['Municipal Supply', 'Borewell', 'Tanker Supply', 'Mixed Source'];
  const customers: Customer[] = [];
  const locations: CustomerLocation[] = [];

  customerSeeds.forEach(([name, category, city, branchId], i) => {
    const cid = `cus-${i + 1}`;
    customers.push({
      id: cid,
      customerCode: ref('POEAGE-CUS', i + 1),
      name,
      businessName: category === 'Residential' ? undefined : name,
      contactPerson: name.split(' ')[0] + ' Contact',
      phone: `+91 98400 ${String(10000 + i * 73).slice(0, 5)}`,
      email: `customer${i + 1}@example.com`,
      billingAddress: `${10 + i * 3} Demo Street, ${city}, Tamil Nadu (Fictional)`,
      city,
      locality: city,
      postalCode: `638${String(100 + i).slice(0, 3)}`,
      category,
      branchId,
      preferredWindow: i % 2 === 0 ? '10:00 AM - 01:00 PM' : '02:00 PM - 05:00 PM',
      assignedCoordinatorId: 'st-coord1',
      paymentTerms: 'Net 15 Days',
      notes: 'Fictional demonstration customer record.',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });

    locations.push({
      id: `loc-${i + 1}`,
      locationCode: ref('POEAGE-LOC', i + 1),
      customerId: cid,
      name: `${name} — Primary`,
      propertyCategory: category,
      address: `${10 + i * 3} Demo Street, ${city} (Fictional)`,
      city,
      locality: city,
      postalCode: `638${String(100 + i).slice(0, 3)}`,
      contactPerson: name.split(' ')[0] + ' Site',
      phone: `+91 98400 ${String(10000 + i * 73).slice(0, 5)}`,
      preferredWindow: i % 2 === 0 ? '10:00 AM - 01:00 PM' : '02:00 PM - 05:00 PM',
      waterSource: waterSources[i % waterSources.length],
      existingEquipmentNotes: 'Standard kitchen / utility wall mount point (demo).',
      active: true,
      createdAt: ts,
      updatedAt: ts,
    });
  });

  // 9. Leads
  const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Follow-up Scheduled', 'Quotation Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  const leads: Lead[] = Array.from({ length: 22 }, (_, i) => {
    const cus = customers[i % customers.length];
    return {
      id: `ld-${i + 1}`,
      leadCode: ref('POEAGE-LD', i + 1),
      customerName: i < 12 ? `Prospect ${['Raja', 'Siva', 'Mala', 'Devi', 'Kumar', 'Nisha', 'Prem', 'Uma', 'Ravi', 'Latha', 'Bala', 'Geetha'][i]} (Demo)` : cus.name,
      phone: `+91 97800 ${String(20000 + i * 91).slice(0, 5)}`,
      email: `lead${i + 1}@example.com`,
      city: cus.city,
      locality: cus.locality,
      category: cus.category,
      waterSource: waterSources[i % waterSources.length],
      hasExistingPurifier: i % 2 === 0,
      requirementCategory: ['New Water Purifier', 'AMC Enquiry', 'Commercial Purifier Enquiry', 'Filter Replacement', 'Existing Purifier Service'][i % 5],
      preferredProductCategory: ['RO + UV Purifiers', 'Residential RO Purifiers', 'Commercial Water Purifiers'][i % 3],
      estimatedValuePaise: (i % 3 === 2 ? 2850000 : i % 2 === 0 ? 1249900 : 499900),
      installationRequired: i % 3 !== 1,
      source: ['Referral', 'Walk-in', 'Website Form (Demo)', 'Phone Enquiry', 'Dealer Network'][i % 5],
      assignedExecutiveId: i % 2 === 0 ? 'st-sales1' : 'st-sales2',
      branchId: cus.branchId,
      followUpDate: dateOffset((i % 10) - 2),
      status: leadStatuses[i % leadStatuses.length],
      notes: 'Fictional sales enquiry record.',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 10. Installed Purifiers, Serial Registry, Components, Warranties
  const installedPurifiers: InstalledPurifier[] = [];
  const serialRegistry: SerializedEquipment[] = [];
  const purifierComponents: PurifierComponent[] = [];
  const warranties: WarrantyRecord[] = [];
  const installations: InstallationRequest[] = [];

  for (let i = 0; i < 42; i++) {
    const cus = customers[i % customers.length];
    const loc = locations[i % locations.length];
    const prod = products[i % 7]; // purifier models
    const pid = `pur-${i + 1}`;
    const serial = `SN-Poeage-${2025}-${String(1000 + i)}`;
    const instDate = dateOffset(-30 - i * 16);
    const warrantyExpiry = dateOffset(335 - i * 16);
    const tech = technicians[i % technicians.length];
    const installId = `ins-${i + 1}`;

    installations.push({
      id: installId,
      installCode: ref('POEAGE-INS', i + 1),
      customerId: cus.id,
      locationId: loc.id,
      productId: prod.id,
      brand: prod.brand,
      model: prod.model,
      serialNumber: serial,
      branchId: cus.branchId,
      technicianId: tech.id,
      scheduledDate: i < 6 ? dateOffset(i - 1) : instDate,
      appointmentWindow: loc.preferredWindow,
      chargePaise: 65000,
      status: i < 4 ? 'Scheduled' : i < 6 ? 'Awaiting Assignment' : 'Completed',
      completedDate: i < 6 ? undefined : instDate,
      installedPurifierId: i < 6 ? undefined : pid,
      workSummary: i < 6 ? undefined : 'Standard installation completed and documented (demo).',
      createdAt: ts,
      updatedAt: ts,
    });

    if (i >= 6) {
      installedPurifiers.push({
        id: pid,
        assetCode: ref('POEAGE-AQUA', i - 5),
        customerId: cus.id,
        locationId: loc.id,
        productId: prod.id,
        brand: prod.brand,
        model: prod.model,
        category: prod.category,
        serialNumber: serial,
        internalTag: `TAG-${100 + i}`,
        capacity: prod.capacityLph,
        branchId: cus.branchId,
        installationDate: instDate,
        installationRequestId: installId,
        technicianId: tech.id,
        warrantyStart: instDate,
        warrantyExpiry,
        waterSource: loc.waterSource,
        lastServiceDate: dateOffset(-60 - (i % 6) * 15),
        nextServiceDate: dateOffset((i % 8) * 10 - 15),
        status: i === 12 ? 'Under Service' : i === 25 ? 'Replacement Pending' : 'Installed',
        createdAt: ts,
        updatedAt: ts,
      });

      serialRegistry.push({
        id: `ser-${i + 1}`,
        serialNumber: serial,
        productId: prod.id,
        brand: prod.brand,
        model: prod.model,
        supplierId: suppliers[i % suppliers.length].id,
        warehouseId: warehouses[i % warehouses.length].id,
        installedPurifierId: pid,
        customerId: cus.id,
        warrantyExpiry,
        status: i === 12 ? 'Under Service' : 'Installed',
        createdAt: ts,
        updatedAt: ts,
      });

      // Add 3 components per purifier for rich filter replacement planner
      const compCats: Array<[PurifierComponent['category'], number, number]> = [
        ['Sediment Filter', 180, (i % 7) * 8 - 14],
        ['Activated Carbon Filter', 180, (i % 9) * 10 - 8],
        ['RO Membrane', 365, (i % 10) * 15 - 10],
      ];
      compCats.forEach(([cat, interval, offset], cIdx) => {
        const idx = purifierComponents.length + 1;
        purifierComponents.push({
          id: `cmp-${idx}`,
          recordCode: ref('POEAGE-FR', idx),
          purifierId: pid,
          customerId: cus.id,
          category: cat,
          installedDate: dateOffset(offset - interval),
          reminderIntervalDays: interval,
          nextReviewDate: dateOffset(offset),
          coveredByAmc: i % 2 === 0 && cIdx < 2,
          recordedCondition: offset < 0 ? 'Past configured review date' : 'Scheduled review upcoming',
          estimatedChargePaise: cat === 'RO Membrane' ? 165000 : cat === 'Activated Carbon Filter' ? 45000 : 35000,
          assignedTechnicianId: tech.id,
          status: offset < 0 ? 'Overdue Review' : offset <= 15 ? 'Due for Review' : 'Upcoming',
          createdAt: ts,
          updatedAt: ts,
        });
      });

      // Warranty record
      warranties.push({
        id: `war-${i + 1}`,
        warrantyCode: ref('POEAGE-WAR', i - 5),
        category: 'Purifier Product Warranty',
        customerId: cus.id,
        purifierId: pid,
        productId: prod.id,
        serialNumber: serial,
        supplierId: suppliers[i % suppliers.length].id,
        startDate: instDate,
        expiryDate: warrantyExpiry,
        terms: '12-month demonstration product warranty subject to recorded terms.',
        exclusions: 'Consumable filters and unauthorized modifications excluded.',
        status: warrantyExpiry < dateOffset(0) ? 'Expired' : warrantyExpiry < dateOffset(30) ? 'Expiring Soon' : i === 18 ? 'Claim Requested' : 'Active',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  // Add in-stock serialized units
  for (let i = 0; i < 16; i++) {
    const prod = products[i % 7];
    serialRegistry.push({
      id: `ser-stk-${i + 1}`,
      serialNumber: `SN-POEAGE-STK-${2026}-${String(500 + i)}`,
      productId: prod.id,
      brand: prod.brand,
      model: prod.model,
      supplierId: suppliers[i % suppliers.length].id,
      warehouseId: warehouses[i % warehouses.length].id,
      purchaseDate: dateOffset(-20 - i),
      status: 'In Stock',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 11. AMC Contracts
  const amcContracts: AMCContract[] = [];
  const planDefs: Array<[string, AMCContract['planCategory'], number, number, boolean]> = [
    ['Aqua Basic Care', 'Service-Only AMC', 99900, 2, false],
    ['Aqua Standard Care', 'Filter-Inclusive AMC', 249900, 3, true],
    ['Aqua Complete Care', 'Comprehensive AMC', 499900, 4, true],
    ['Aqua Commercial Care', 'Commercial Maintenance AMC', 1299900, 4, true],
  ];
  for (let i = 0; i < 20; i++) {
    const pur = installedPurifiers[i % installedPurifiers.length];
    const [planName, planCategory, amount, visits, labour] = planDefs[i % planDefs.length];
    const expiryOffset = i < 4 ? 5 + i * 2 : i < 8 ? 18 + i : i < 10 ? -8 - i : 120 + i * 10;
    const cid = `amc-${i + 1}`;
    amcContracts.push({
      id: cid,
      contractNumber: ref('POEAGE-AMC', i + 1),
      customerId: pur.customerId,
      locationIds: [pur.locationId],
      purifierIds: [pur.id],
      branchId: pur.branchId,
      planName,
      planCategory,
      startDate: dateOffset(expiryOffset - 365),
      expiryDate: dateOffset(expiryOffset),
      contractAmountPaise: amount,
      billingFrequency: 'Annual',
      includedVisits: visits,
      completedVisits: i % 3,
      maintenanceFrequency: visits === 4 ? 'Quarterly' : visits === 3 ? 'Half-Yearly' : 'Half-Yearly',
      labourCovered: labour,
      componentAllowances:
        planCategory === 'Service-Only AMC'
          ? []
          : [
              { category: 'Sediment Filter', allowedQty: 2, usedQty: i % 2 },
              { category: 'Activated Carbon Filter', allowedQty: 1, usedQty: 0 },
              ...(planCategory === 'Comprehensive AMC' ? [{ category: 'RO Membrane', allowedQty: 1, usedQty: 0 }] : []),
            ],
      excludedItems: planCategory === 'Comprehensive AMC' ? ['Storage Tank'] : ['RO Membrane', 'Booster Pump', 'Storage Tank'],
      renewalReminderDays: 30,
      coordinatorId: 'st-coord1',
      paymentStatus: i % 4 === 0 ? 'Partially Paid' : 'Paid',
      status: expiryOffset < 0 ? 'Expired' : expiryOffset <= 30 ? 'Expiring Soon' : 'Active',
      notes: 'Demonstration AMC contract terms.',
      createdAt: ts,
      updatedAt: ts,
    });
    pur.amcContractId = cid;
  }

  // 12. Service Requests, Work Orders, Appointments, Observations
  const srCats = [
    'Water Flow Complaint',
    'Filter Replacement Request',
    'General Maintenance',
    'Water Leakage Reported',
    'Purifier Not Operating',
    'Membrane Replacement Request',
    'Taste Concern Reported',
    'Warranty Service',
  ];
  const serviceRequests: ServiceRequest[] = [];
  const workOrders: WorkOrder[] = [];
  const appointments: Appointment[] = [];
  const serviceObservations: ServiceObservation[] = [];

  for (let i = 0; i < 28; i++) {
    const pur = installedPurifiers[i % installedPurifiers.length];
    const tech = technicians[i % technicians.length];
    const srId = `sr-${i + 1}`;
    const woId = `wo-${i + 1}`;
    const isResolved = i >= 16;
    const isToday = i < 6;
    const schedDate = isToday ? dateOffset(0) : dateOffset(i < 16 ? i - 6 : -i);
    const startH = 9 + (i % 6);
    const startTime = `${String(startH).padStart(2, '0')}:00`;
    const endTime = `${String(startH + 1).padStart(2, '0')}:30`;

    serviceRequests.push({
      id: srId,
      ticketNumber: ref('POEAGE-SRV', i + 1),
      customerId: pur.customerId,
      locationId: pur.locationId,
      purifierId: pur.id,
      branchId: pur.branchId,
      category: srCats[i % srCats.length],
      reportedComplaint: `Customer reported: ${srCats[i % srCats.length].toLowerCase()} (demo record).`,
      priority: i < 2 ? 'Urgent' : i < 7 ? 'High' : i < 20 ? 'Normal' : 'Low',
      receivedAt: dateOffset(isToday ? 0 : -i),
      coordinatorId: 'st-coord1',
      technicianId: i === 5 ? undefined : tech.id,
      amcContractId: pur.amcContractId,
      estimatedChargePaise: pur.amcContractId ? 0 : 45000,
      status: isResolved ? 'Resolved' : i === 5 ? 'Awaiting Assignment' : i < 3 ? 'In Progress' : i < 9 ? 'Scheduled' : i < 12 ? 'Awaiting Spare Parts' : 'Open',
      workOrderId: woId,
      resolutionNotes: isResolved ? 'Completed and documented by technician (demo).' : undefined,
      resolvedAt: isResolved ? dateOffset(-i + 1) : undefined,
      createdAt: ts,
      updatedAt: ts,
    });

    workOrders.push({
      id: woId,
      workOrderNumber: ref('POEAGE-WO', i + 1),
      type: i % 4 === 0 ? 'Filter Replacement' : i % 4 === 1 ? 'AMC Service' : i % 4 === 2 ? 'Corrective Maintenance' : 'General Service',
      sourceType: 'ServiceRequest',
      sourceId: srId,
      customerId: pur.customerId,
      locationId: pur.locationId,
      purifierId: pur.id,
      branchId: pur.branchId,
      technicianId: tech.id,
      amcContractId: pur.amcContractId,
      scheduledDate: schedDate,
      startTime,
      endTime,
      workScope: `Perform ${srCats[i % srCats.length].toLowerCase()} & record observations.`,
      labourChargePaise: 35000,
      visitChargePaise: 45000,
      labourCovered: Boolean(pur.amcContractId),
      materials:
        i % 3 === 0
          ? [
              {
                id: uid(),
                productId: 'prod-8',
                productName: 'Sediment Filter',
                quantity: 1,
                unitPricePaise: 35000,
                unitCostPaise: 18000,
                coveredByAmc: Boolean(pur.amcContractId),
                source: 'Technician Stock',
                consumed: isResolved,
              },
            ]
          : [],
      status: isResolved ? 'Completed' : i < 3 ? 'In Progress' : i < 9 ? 'Scheduled' : i < 12 ? 'Awaiting Parts' : 'Assigned',
      priority: i < 2 ? 'Urgent' : i < 7 ? 'High' : 'Normal',
      completedAt: isResolved ? schedDate : undefined,
      completionSummary: isResolved ? 'Service visit completed and customer handover recorded (demo).' : undefined,
      invoiced: isResolved && i % 2 === 0,
      entitlementDeducted: isResolved && Boolean(pur.amcContractId),
      createdAt: ts,
      updatedAt: ts,
    });

    if (i < 16) {
      appointments.push({
        id: `apt-${i + 1}`,
        title: `${srCats[i % srCats.length]}`,
        category: i % 4 === 0 ? 'Filter Replacement' : i % 4 === 1 ? 'AMC Visit' : 'Service Visit',
        customerId: pur.customerId,
        locationId: pur.locationId,
        purifierId: pur.id,
        technicianId: tech.id,
        branchId: pur.branchId,
        sourceId: woId,
        date: schedDate,
        startTime,
        endTime,
        priority: i < 2 ? 'Urgent' : 'Normal',
        status: i < 3 ? 'In Progress' : 'Scheduled',
        createdAt: ts,
        updatedAt: ts,
      });
    }

    if (i % 2 === 0) {
      serviceObservations.push({
        id: `obs-${i + 1}`,
        observationCode: ref('POEAGE-OBS', serviceObservations.length + 1),
        customerId: pur.customerId,
        purifierId: pur.id,
        workOrderId: woId,
        date: schedDate,
        recordedById: tech.id,
        reportedConcern: srCats[i % srCats.length],
        inletTdsManual: 420 + (i % 8) * 55,
        outletTdsManual: 68 + (i % 6) * 9,
        waterPressureNote: 'Manual observation: steady line pressure (demo)',
        flowObservation: i % 4 === 0 ? 'Low outlet flow observed' : 'Normal outlet flow observed',
        equipmentCondition: 'Housing intact; visual check documented',
        reviewRequired: i % 5 === 0,
        notes: 'Manual demonstration readings only — not a water safety certification.',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  // 13. Maintenance Occurrences
  const maintenance: MaintenanceOccurrence[] = amcContracts.slice(0, 16).map((amc, i) => {
    const pur = installedPurifiers.find((p) => p.id === amc.purifierIds[0]) || installedPurifiers[0];
    return {
      id: `mnt-${i + 1}`,
      maintenanceCode: ref('POEAGE-MNT', i + 1),
      customerId: amc.customerId,
      purifierId: pur.id,
      amcContractId: amc.id,
      frequency: 'Quarterly',
      scheduledDate: dateOffset((i - 4) * 5),
      completedDate: i < 4 ? dateOffset((i - 4) * 5) : undefined,
      technicianId: technicians[i % technicians.length].id,
      appointmentWindow: '10:00 AM - 01:00 PM',
      coveredComponents: ['Sediment Filter'],
      status: i < 4 ? 'Completed' : i < 6 ? 'Overdue' : i < 10 ? 'Due' : 'Upcoming',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 14. Subscriptions
  const subscriptions: Subscription[] = Array.from({ length: 10 }, (_, i) => {
    const pur = installedPurifiers[(i + 5) % installedPurifiers.length];
    return {
      id: `sub-${i + 1}`,
      subscriptionCode: ref('POEAGE-SUB', i + 1),
      customerId: pur.customerId,
      purifierId: pur.id,
      branchId: pur.branchId,
      planName: i % 2 === 0 ? 'Monthly Care Plan (Demo)' : 'Quarterly Filter Care (Demo)',
      billingInterval: i % 2 === 0 ? 'Monthly' : 'Quarterly',
      startDate: dateOffset(-120 - i * 15),
      recurringAmountPaise: i % 2 === 0 ? 39900 : 109900,
      includedServices: 'Scheduled inspection & documentation (demo).',
      nextBillingDate: dateOffset(i * 4 - 5),
      nextServiceDate: dateOffset(i * 6 + 3),
      status: i === 2 ? 'Payment Due' : i === 7 ? 'Paused' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 15. RMA Requests
  const rmaRequests: RMARequest[] = Array.from({ length: 5 }, (_, i) => {
    const pur = installedPurifiers[i * 3];
    return {
      id: `rma-${i + 1}`,
      rmaNumber: ref('POEAGE-RMA', i + 1),
      customerId: pur.customerId,
      purifierId: pur.id,
      productId: i % 2 === 0 ? 'prod-16' : 'prod-12',
      originalSerial: `OLD-SN-${200 + i}`,
      supplierId: suppliers[i].id,
      warrantyId: warranties[i]?.id,
      reason: i % 2 === 0 ? 'Pump vibration reported' : 'Membrane under review',
      requestedResolution: 'Supplier Warranty Replacement',
      returnDate: dateOffset(-i * 3),
      chargeable: false,
      status: (['Requested', 'Under Review', 'Returned to Supplier', 'Awaiting Replacement', 'Closed'] as const)[i],
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 16. Quotations & Sales Orders
  const quotations: Quotation[] = Array.from({ length: 12 }, (_, i) => {
    const cus = customers[i];
    const prod = products[i % 7];
    const subtotal = prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    return {
      id: `qtn-${i + 1}`,
      quotationNumber: ref('POEAGE-QTN', i + 1),
      type: i % 3 === 0 ? 'AMC Contract' : 'Water Purifier Sale',
      customerId: cus.id,
      locationId: locations[i].id,
      branchId: cus.branchId,
      date: dateOffset(-i * 4),
      validUntil: dateOffset(20 - i * 2),
      salesExecutiveId: 'st-sales1',
      items: [{ id: uid(), productId: prod.id, description: prod.name, quantity: 1, unitPricePaise: prod.sellingPricePaise, discountPaise: 0, taxPercent: 18 }],
      installationChargePaise: 65000,
      transportChargePaise: 0,
      subtotalPaise: subtotal + 65000,
      discountPaise: 0,
      taxPaise: tax,
      totalPaise: subtotal + 65000 + tax,
      paymentTerms: 'Net 15 Days',
      warrantyTerms: '12 months recorded demonstration warranty.',
      status: (['Draft', 'Issued', 'Approved', 'Negotiation', 'Converted', 'Issued'] as const)[i % 6],
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const salesOrders: SalesOrder[] = Array.from({ length: 10 }, (_, i) => {
    const cus = customers[i];
    const prod = products[i % 7];
    const subtotal = prod.sellingPricePaise;
    const tax = Math.round(subtotal * 0.18);
    return {
      id: `so-${i + 1}`,
      orderNumber: ref('POEAGE-SO', i + 1),
      customerId: cus.id,
      locationId: locations[i].id,
      quotationId: i < 4 ? quotations[i].id : undefined,
      branchId: cus.branchId,
      warehouseId: warehouses[i % warehouses.length].id,
      orderDate: dateOffset(-i * 5),
      deliveryDate: dateOffset(3 - i),
      items: [{ id: uid(), productId: prod.id, description: prod.name, quantity: 1, unitPricePaise: prod.sellingPricePaise, discountPaise: 0, taxPercent: 18 }],
      installationRequired: true,
      assignedExecutiveId: 'st-sales1',
      subtotalPaise: subtotal,
      taxPaise: tax,
      totalPaise: subtotal + tax,
      paymentTerms: 'Net 15 Days',
      status: (['Confirmed', 'Stock Reserved', 'Delivered', 'Installation Pending', 'Completed'] as const)[i % 5],
      invoiced: i >= 2,
      stockReserved: i < 2,
      stockIssued: i >= 2,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 17. Inventory Balances, Technician Stock, Movements, Transfers, Adjustments
  const inventoryBalances: InventoryBalance[] = [];
  const stockMovements: StockMovement[] = [];
  products.filter((p) => !p.isService).forEach((prod, pi) => {
    warehouses.forEach((wh, wi) => {
      // Intentionally create a few low-stock items for dashboard attention
      const qty = (pi === 7 && wi === 0) ? 6 : (pi === 11 && wi === 0) ? 4 : (pi === 13 && wi === 1) ? 3 : 14 + ((pi * 5 + wi * 3) % 28);
      inventoryBalances.push({
        id: `inv-${prod.id}-${wh.id}`,
        productId: prod.id,
        warehouseId: wh.id,
        onHandQty: qty,
        reservedQty: wi === 0 && pi < 4 ? 2 : 0,
        avgCostPaise: prod.purchasePricePaise,
        lastMovementDate: dateOffset(-pi % 12),
        createdAt: ts,
        updatedAt: ts,
      });
    });
    stockMovements.push({
      id: `mv-${pi + 1}`,
      movementCode: ref('POEAGE-MOV', pi + 1),
      type: 'Opening Stock',
      productId: prod.id,
      warehouseId: 'wh-erode',
      quantity: 20,
      unitCostPaise: prod.purchasePricePaise,
      referenceType: 'Opening',
      referenceCode: 'OPEN-2026',
      date: dateOffset(-45),
      notes: 'Initial demonstration opening stock.',
      createdAt: ts,
      updatedAt: ts,
    });
  });

  const technicianStock: TechnicianStock[] = [];
  technicians.slice(0, 8).forEach((t, ti) => {
    ['prod-8', 'prod-10', 'prod-12', 'prod-19'].forEach((pid, pi) => {
      technicianStock.push({
        id: `ts-${t.id}-${pid}`,
        technicianId: t.id,
        productId: pid,
        assignedQty: 6 + ((ti + pi) % 4),
        reservedQty: pi === 0 ? 1 : 0,
        consumedQty: 1 + (ti % 3),
        returnedQty: 0,
        damagedQty: 0,
        lastReplenishmentDate: dateOffset(-5 - ti),
        createdAt: ts,
        updatedAt: ts,
      });
    });
  });

  const materialIssues: MaterialIssueReturn[] = [
    { id: 'mi-1', referenceCode: 'POEAGE-MI-0001', kind: 'Issue', warehouseId: 'wh-erode', technicianId: 'tech-1', productId: 'prod-8', quantity: 5, condition: 'Usable', date: dateOffset(-4), issuedBy: 'Ramesh Babu', status: 'Posted', createdAt: ts, updatedAt: ts },
    { id: 'mi-2', referenceCode: 'POEAGE-MR-0001', kind: 'Return', warehouseId: 'wh-erode', technicianId: 'tech-2', productId: 'prod-10', quantity: 2, condition: 'Usable', date: dateOffset(-2), issuedBy: 'Ramesh Babu', reason: 'Unused after job completion', status: 'Posted', createdAt: ts, updatedAt: ts },
  ];

  const stockTransfers: StockTransfer[] = [
    { id: 'stf-1', transferNumber: 'POEAGE-ST-0001', fromWarehouseId: 'wh-erode', toWarehouseId: 'wh-cbe', productId: 'prod-8', quantity: 10, requestedDate: dateOffset(-3), expectedDate: dateOffset(1), requestedBy: 'Deepa Krishnan', approvedBy: 'Ramesh Babu', status: 'In Transit', createdAt: ts, updatedAt: ts },
    { id: 'stf-2', transferNumber: 'POEAGE-ST-0002', fromWarehouseId: 'wh-erode', toWarehouseId: 'wh-tpr', productId: 'prod-12', quantity: 5, requestedDate: dateOffset(-1), expectedDate: dateOffset(3), requestedBy: 'Manoj Kumar', status: 'Pending Approval', createdAt: ts, updatedAt: ts },
  ];

  const stockAdjustments: StockAdjustment[] = [
    { id: 'adj-1', adjustmentCode: 'POEAGE-ADJ-0001', warehouseId: 'wh-erode', productId: 'prod-19', quantityChange: -1, reason: 'Damaged product during inspection', requestedBy: 'Ramesh Babu', approvedBy: 'Vetri Selvan (Demo)', date: dateOffset(-6), status: 'Approved', createdAt: ts, updatedAt: ts },
  ];

  // 18. Purchase Orders, Goods Receipts, Returns, Supplier Payments
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 8 }, (_, i) => {
    const prod = products[i % 12];
    const qty = 10;
    const total = Math.round(prod.purchasePricePaise * qty * 1.18);
    return {
      id: `po-${i + 1}`,
      poNumber: ref('POEAGE-PO', i + 1),
      supplierId: suppliers[i % suppliers.length].id,
      warehouseId: warehouses[i % warehouses.length].id,
      orderDate: dateOffset(-20 + i * 2),
      expectedDate: dateOffset(i - 2),
      items: [{ id: uid(), productId: prod.id, orderedQty: qty, receivedQty: i < 4 ? qty : 0, unitPricePaise: prod.purchasePricePaise, taxPercent: 18 }],
      transportChargePaise: 0,
      totalPaise: total,
      paymentTerms: 'Net 30 Days',
      status: i < 4 ? 'Fully Received' : i < 6 ? 'Ordered' : 'Pending Approval',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 4).map((po, i) => ({
    id: `grn-${i + 1}`,
    grnNumber: ref('POEAGE-GRN', i + 1),
    purchaseOrderId: po.id,
    supplierId: po.supplierId,
    warehouseId: po.warehouseId,
    receiptDate: dateOffset(-10 + i * 2),
    supplierInvoiceRef: `SINV-${900 + i}`,
    items: po.items.map((it) => ({
      productId: it.productId,
      orderedQty: it.orderedQty,
      receivedQty: it.orderedQty,
      acceptedQty: it.orderedQty,
      rejectedQty: 0,
      unitCostPaise: it.unitPricePaise,
    })),
    totalPaise: po.totalPaise,
    paidPaise: i < 2 ? po.totalPaise : Math.round(po.totalPaise * 0.5),
    status: 'Posted',
    createdAt: ts,
    updatedAt: ts,
  }));

  const purchaseReturns: PurchaseReturn[] = [
    { id: 'pr-1', returnNumber: 'POEAGE-PR-0001', goodsReceiptId: 'grn-1', supplierId: suppliers[0].id, warehouseId: 'wh-erode', productId: 'prod-1', quantity: 1, creditAmountPaise: 620000, returnDate: dateOffset(-4), reason: 'Transit casing scratch (demo)', status: 'Posted', createdAt: ts, updatedAt: ts },
  ];

  const supplierPayments: SupplierPayment[] = goodsReceipts.slice(0, 3).map((g, i) => ({
    id: `spay-${i + 1}`,
    paymentRef: ref('POEAGE-SPAY', i + 1),
    supplierId: g.supplierId,
    goodsReceiptId: g.id,
    date: dateOffset(-5 + i),
    amountPaise: g.paidPaise,
    method: i % 2 === 0 ? 'Bank Transfer' : 'UPI',
    transactionRef: `DEMO-TXN-${8000 + i}`,
    notes: 'Simulated local bookkeeping payment.',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 19. Invoices & Customer Payments
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  const srcCats: Invoice['sourceCategory'][] = ['Purifier Sale', 'AMC Contract', 'Filter Replacement', 'Service Visit', 'Installation'];
  for (let i = 0; i < 36; i++) {
    const cus = customers[i % customers.length];
    const cat = srcCats[i % srcCats.length];
    const base = cat === 'Purifier Sale' ? 1249900 : cat === 'AMC Contract' ? 249900 : cat === 'Filter Replacement' ? 115000 : cat === 'Installation' ? 65000 : 45000;
    const tax = Math.round(base * 0.18);
    const total = Math.round((base + tax) / 100) * 100;
    const invDate = dateOffset(-i * 3);
    const dueDate = dateOffset(15 - i * 3);
    const paid = i >= 12 ? total : i % 3 === 0 ? Math.round(total * 0.5) : 0;
    const invId = `inv-${i + 1}`;
    const invNo = ref('POEAGE-INV', i + 1);
    invoices.push({
      id: invId,
      invoiceNumber: invNo,
      sourceCategory: cat,
      customerId: cus.id,
      locationId: locations[i % locations.length].id,
      branchId: cus.branchId,
      invoiceDate: invDate,
      dueDate,
      items: [{ id: uid(), description: `${cat} (Demo)`, quantity: 1, unitPricePaise: base, discountPaise: 0, taxPercent: 18 }],
      subtotalPaise: base,
      discountPaise: 0,
      coveredDiscountPaise: 0,
      taxPaise: tax,
      roundOffPaise: total - (base + tax),
      totalPaise: total,
      paidPaise: paid,
      creditPaise: 0,
      paymentTerms: 'Net 15 Days',
      status: paid >= total ? 'Paid' : paid > 0 ? 'Partially Paid' : dueDate < dateOffset(0) ? 'Overdue' : 'Unpaid',
      notes: 'Demonstration invoice with illustrative demo tax.',
      createdAt: ts,
      updatedAt: ts,
    });

    if (paid > 0) {
      customerPayments.push({
        id: `pay-${customerPayments.length + 1}`,
        paymentRef: ref('POEAGE-PAY', customerPayments.length + 1),
        customerId: cus.id,
        date: dateOffset(-i * 3 + 2),
        amountPaise: paid,
        method: (['UPI', 'Bank Transfer', 'Cash', 'Card'] as const)[i % 4],
        transactionRef: `DEMO-RCPT-${5000 + i}`,
        allocations: [{ invoiceId: invId, amountPaise: paid }],
        recordedBy: 'Saravanan K',
        notes: 'Simulated payment receipt.',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  // 20. Expenses
  const expCats = ['Technician Travel', 'Installation Labour', 'Transportation', 'Tools and Consumables', 'Warehouse Expenses', 'Office Expenses'];
  const expenses: Expense[] = Array.from({ length: 18 }, (_, i) => ({
    id: `exp-${i + 1}`,
    expenseRef: ref('POEAGE-EXP', i + 1),
    date: dateOffset(-i * 4),
    category: expCats[i % expCats.length],
    amountPaise: (450 + i * 220) * 100,
    branchId: branches[i % branches.length].id,
    employeeId: technicians[i % technicians.length].id,
    method: i % 2 === 0 ? 'UPI' : 'Cash',
    description: `${expCats[i % expCats.length]} demo entry`,
    status: i < 14 ? 'Posted' : 'Pending Approval',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 21. Attendance
  const attendance: AttendanceRecord[] = [];
  for (let d = 0; d < 5; d++) {
    const dt = dateOffset(-d);
    technicians.forEach((t, ti) => {
      const absent = d === 1 && ti === 4;
      attendance.push({
        id: `att-${t.id}-${dt}`,
        employeeId: t.id,
        date: dt,
        checkIn: absent ? undefined : '09:05',
        checkOut: absent ? undefined : '18:20',
        status: absent ? 'Leave' : 'Present',
        hoursWorked: absent ? 0 : 9.25,
        approved: true,
        createdAt: ts,
        updatedAt: ts,
      });
    });
  }

  // 22. Documents, Notifications, Activity Logs
  const documents: AppDocument[] = [
    { id: 'doc-1', docCode: 'POEAGE-DOC-0001', title: 'Sample AMC Agreement Template', category: 'AMC Agreement', relatedType: 'AMCContract', relatedId: 'amc-1', relatedCode: 'POEAGE-AMC-0001', fileName: 'poeage-amc-template-demo.pdf', mimeType: 'application/pdf', sizeBytes: 42500, notes: 'Demonstration document metadata.', createdAt: ts, updatedAt: ts },
    { id: 'doc-2', docCode: 'POEAGE-DOC-0002', title: 'Installation Completion Summary', category: 'Installation Report', relatedType: 'Installation', relatedId: 'ins-7', relatedCode: 'POEAGE-INS-0007', fileName: 'install-report-demo.pdf', mimeType: 'application/pdf', sizeBytes: 31200, notes: 'Demonstration installation record.', createdAt: ts, updatedAt: ts },
    { id: 'doc-3', docCode: 'POEAGE-DOC-0003', title: 'Sample Customer Invoice', category: 'Invoice', relatedType: 'Invoice', relatedId: 'inv-1', relatedCode: 'POEAGE-INV-0001', fileName: 'invoice-demo.pdf', mimeType: 'application/pdf', sizeBytes: 28400, createdAt: ts, updatedAt: ts },
  ];

  const notifications: AppNotification[] = [
    { id: 'ntf-1', title: 'Overdue Filter Reviews', message: 'Several installed purifiers have components past their configured review date.', category: 'Filter', priority: 'High', relatedPath: '/filter-replacements', read: false, dismissed: false, dedupeKey: 'seed-filter-overdue', createdAt: ts, updatedAt: ts },
    { id: 'ntf-2', title: 'AMC Renewals Due Within 30 Days', message: '8 contracts are expiring soon. Review renewal follow-ups in the Renewal Centre.', category: 'AMC', priority: 'Normal', relatedPath: '/amc-renewals', read: false, dismissed: false, dedupeKey: 'seed-amc-expiring', createdAt: ts, updatedAt: ts },
    { id: 'ntf-3', title: 'Low Spare Parts Stock', message: 'Sediment Filter and RO Membrane are below minimum reorder level at Erode Central.', category: 'Inventory', priority: 'High', relatedPath: '/inventory', read: false, dismissed: false, dedupeKey: 'seed-low-stock', createdAt: ts, updatedAt: ts },
    { id: 'ntf-4', title: 'Unassigned Service Ticket', message: 'POEAGE-SRV-0006 is awaiting technician assignment.', category: 'Service', priority: 'Normal', relatedPath: '/service-requests', read: false, dismissed: false, dedupeKey: 'seed-unassigned-sr', createdAt: ts, updatedAt: ts },
    { id: 'ntf-5', title: 'Overdue Customer Invoices', message: 'Follow up on overdue demo receivables in Outstanding Collections.', category: 'Finance', priority: 'Normal', relatedPath: '/collections', read: true, dismissed: false, dedupeKey: 'seed-overdue-inv', createdAt: ts, updatedAt: ts },
  ];

  const activityLogs: ActivityLog[] = [
    { id: 'act-1', timestamp: ts, userName: 'Anitha Moorthy', role: 'coordinator', module: 'Service Requests', action: 'Created', recordRef: 'POEAGE-SRV-0001', description: 'Logged water flow complaint and linked purifier asset.', path: '/service-requests', createdAt: ts, updatedAt: ts },
    { id: 'act-2', timestamp: ts, userName: 'Ramesh Babu', role: 'inventory', module: 'Stock Transfers', action: 'Dispatched', recordRef: 'POEAGE-ST-0001', description: 'Transferred 10 Sediment Filters to Coimbatore Spare Parts Centre.', path: '/stock-transfers', createdAt: ts, updatedAt: ts },
    { id: 'act-3', timestamp: ts, userName: 'Saravanan K', role: 'accountant', module: 'Payments', action: 'Recorded', recordRef: 'POEAGE-PAY-0001', description: 'Recorded simulated UPI receipt against customer invoice.', path: '/payments', createdAt: ts, updatedAt: ts },
    { id: 'act-4', timestamp: ts, userName: 'Kavitha Sundaram', role: 'sales', module: 'Sales Orders', action: 'Confirmed', recordRef: 'POEAGE-SO-0001', description: 'Confirmed purifier sales order with installation required.', path: '/sales-orders', createdAt: ts, updatedAt: ts },
    { id: 'act-5', timestamp: ts, userName: 'Arun Prasad', role: 'technician', module: 'Work Orders', action: 'Completed', recordRef: 'POEAGE-WO-0017', description: 'Completed scheduled service visit and recorded observations.', path: '/work-orders', createdAt: ts, updatedAt: ts },
  ];

  const sequences = [
    { prefix: 'POEAGE-LD', nextValue: leads.length + 1 },
    { prefix: 'POEAGE-CUS', nextValue: customers.length + 1 },
    { prefix: 'POEAGE-LOC', nextValue: locations.length + 1 },
    { prefix: 'POEAGE-QTN', nextValue: quotations.length + 1 },
    { prefix: 'POEAGE-SO', nextValue: salesOrders.length + 1 },
    { prefix: 'POEAGE-INS', nextValue: installations.length + 1 },
    { prefix: 'POEAGE-AQUA', nextValue: installedPurifiers.length + 1 },
    { prefix: 'POEAGE-SRV', nextValue: serviceRequests.length + 1 },
    { prefix: 'POEAGE-WO', nextValue: workOrders.length + 1 },
    { prefix: 'POEAGE-FR', nextValue: purifierComponents.length + 1 },
    { prefix: 'POEAGE-OBS', nextValue: serviceObservations.length + 1 },
    { prefix: 'POEAGE-MNT', nextValue: maintenance.length + 1 },
    { prefix: 'POEAGE-AMC', nextValue: amcContracts.length + 1 },
    { prefix: 'POEAGE-SUB', nextValue: subscriptions.length + 1 },
    { prefix: 'POEAGE-WAR', nextValue: warranties.length + 1 },
    { prefix: 'POEAGE-RMA', nextValue: rmaRequests.length + 1 },
    { prefix: 'POEAGE-MI', nextValue: materialIssues.length + 1 },
    { prefix: 'POEAGE-ST', nextValue: stockTransfers.length + 1 },
    { prefix: 'POEAGE-ADJ', nextValue: stockAdjustments.length + 1 },
    { prefix: 'POEAGE-MOV', nextValue: stockMovements.length + 1 },
    { prefix: 'POEAGE-SUP', nextValue: suppliers.length + 1 },
    { prefix: 'POEAGE-PO', nextValue: purchaseOrders.length + 1 },
    { prefix: 'POEAGE-GRN', nextValue: goodsReceipts.length + 1 },
    { prefix: 'POEAGE-PR', nextValue: purchaseReturns.length + 1 },
    { prefix: 'POEAGE-SPAY', nextValue: supplierPayments.length + 1 },
    { prefix: 'POEAGE-INV', nextValue: invoices.length + 1 },
    { prefix: 'POEAGE-PAY', nextValue: customerPayments.length + 1 },
    { prefix: 'POEAGE-EXP', nextValue: expenses.length + 1 },
    { prefix: 'POEAGE-DOC', nextValue: documents.length + 1 },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.warehouses.bulkPut(warehouses);
    await db.staff.bulkPut(staff);
    await db.suppliers.bulkPut(suppliers);
    await db.products.bulkPut(products);
    await db.servicePackages.bulkPut(servicePackages);
    await db.customers.bulkPut(customers);
    await db.locations.bulkPut(locations);
    await db.leads.bulkPut(leads);
    await db.installations.bulkPut(installations);
    await db.installedPurifiers.bulkPut(installedPurifiers);
    await db.serialRegistry.bulkPut(serialRegistry);
    await db.purifierComponents.bulkPut(purifierComponents);
    await db.warranties.bulkPut(warranties);
    await db.amcContracts.bulkPut(amcContracts);
    await db.serviceRequests.bulkPut(serviceRequests);
    await db.workOrders.bulkPut(workOrders);
    await db.appointments.bulkPut(appointments);
    await db.serviceObservations.bulkPut(serviceObservations);
    await db.maintenance.bulkPut(maintenance);
    await db.subscriptions.bulkPut(subscriptions);
    await db.rmaRequests.bulkPut(rmaRequests);
    await db.quotations.bulkPut(quotations);
    await db.salesOrders.bulkPut(salesOrders);
    await db.inventoryBalances.bulkPut(inventoryBalances);
    await db.stockMovements.bulkPut(stockMovements);
    await db.technicianStock.bulkPut(technicianStock);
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
    await db.attendance.bulkPut(attendance);
    await db.documents.bulkPut(documents);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
    await db.sequences.bulkPut(sequences);
  });
}
