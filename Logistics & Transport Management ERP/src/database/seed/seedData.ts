import { addDays, subDays, formatISO } from 'date-fns'
import { db } from '@/database/db'
import { DEFAULT_APP_SETTINGS } from '@/config/defaults'
import { roundTo } from '@/domain/cargo-measurements'
import type {
  Branch,
  Hub,
  Staff,
  ServiceType,
  Customer,
  FreightRateCard,
  FreightEnquiry,
  FreightQuotation,
  Shipment,
  PackageRecord,
  ShipmentTrackingEvent,
  PickupRequest,
  CargoReceipt,
  CargoCustodyEvent,
  RouteTemplate,
  TransportTrip,
  FreightManifest,
  Vehicle,
  Driver,
  FuelRecord,
  MaintenanceRecord,
  VehicleDocument,
  DriverAdvance,
  TripExpense,
  TripSettlement,
  HubTransfer,
  ShipmentException,
  DeliveryRecord,
  ProofOfDelivery,
  ReturnShipment,
  CODRecord,
  TransportVendor,
  TransportWorkOrder,
  VendorInvoice,
  VendorPayment,
  FreightInvoice,
  CustomerPayment,
  CompanyExpense,
  CashCounterSession,
  AppNotification,
  ActivityLog,
  Consolidation,
} from '@/types'

function pad(num: number, width = 6): string {
  return String(num).padStart(width, '0')
}

// Deterministic pseudo-random generator for reproducible demo data
function createRng(seed = 42019) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const CUSTOMER_COMPANIES = [
  'Sunrise Textile Distributors',
  'Kaveri Spinning Mills',
  'Coimbatore Precision Castings',
  'Kongu Agro Products',
  'Nilgiri Tea Exports',
  'Vellore Leather Works',
  'Salem Steel Traders',
  'Madurai Cotton Syndicate',
  'Tiruppur Knitwear House',
  'Chennai Auto Components',
  'Surya Electricals & Switchgear',
  'Bharath Packaging Solutions',
  'Lakshmi Ceramics & Tiles',
  'Annamalai Food Grains',
  'Pallava Home Furnishings',
  'Murugan Hardware Supply',
  'Perundurai Polymers',
  'Avinashi Loom Industries',
  'Karur Textile Mart',
  'Hosur Industrial Valves',
  'Dindigul Paper Products',
  'Thanjavur Rice Mills',
  'Trichy Engineering Works',
  'Pollachi Coir & Fibre',
  'Namakkal Poultry Feeds',
]

const PERSON_FIRST = [
  'Arjun', 'Karthik', 'Senthil', 'Murugesan', 'Prakash', 'Rajesh', 'Suresh', 'Vignesh',
  'Ramesh', 'Deepak', 'Selvam', 'Balan', 'Naveen', 'Saravanan', 'Ganesh', 'Dinesh',
  'Priya', 'Ananya', 'Kavitha', 'Lakshmi', 'Divya', 'Meena', 'Swathi', 'Nithya',
  'Harish', 'Venkatesh', 'Mahesh', 'Ashok', 'Gopal', 'Shankar',
]

const PERSON_LAST = [
  'Sundaram', 'Murugan', 'Natarajan', 'Krishnan', 'Subramanian', 'Balasubramanian',
  'Velusamy', 'Ramasamy', 'Shanmugam', 'Sivasubramanian', 'Palanisamy', 'Arumugam',
  'Thangavel', 'Nagarajan', 'Rajendran', 'Venkataraman',
]

const CITIES = ['Erode', 'Coimbatore', 'Salem', 'Chennai', 'Madurai', 'Tiruppur', 'Bengaluru', 'Kochi', 'Tiruchirappalli', 'Karur']

const CARGO_DESCS = [
  'Packed Textile Cartons',
  'Cotton Yarn Cones (Bales)',
  'Industrial Valve Assemblies',
  'Machine Spare Parts',
  'Corrugated Packaging Rolls',
  'Knitwear Export Boxes',
  'Electrical Switchgear Units',
  'Ceramic Floor Tile Pallets',
  'Agro Grain Sacks (25kg)',
  'Steel Fastener Crates',
  'Food Grade Oil Tins',
  'Polymer Granule Bags',
]

export async function seedDatabaseIfEmpty(): Promise<boolean> {
  const existing = await db.branches.count()
  if (existing > 0) return false
  await populateSeedData()
  return true
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear()
    }
  })
  await populateSeedData()
}

export async function populateSeedData(): Promise<void> {
  const rng = createRng(202612)
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)]
  const now = new Date()
  const isoDaysAgo = (d: number, hourOffset = 9) => {
    const dt = subDays(now, d)
    dt.setHours(hourOffset, Math.floor(rng() * 55), 0, 0)
    return formatISO(dt)
  }
  const isoDaysAhead = (d: number, hourOffset = 14) => {
    const dt = addDays(now, d)
    dt.setHours(hourOffset, Math.floor(rng() * 55), 0, 0)
    return formatISO(dt)
  }
  const fullName = () => `${pick(PERSON_FIRST)} ${pick(PERSON_LAST)}`

  // 1. Branches (4)
  const branches: Branch[] = [
    {
      id: 'br-erd',
      code: 'ERD-HO',
      name: 'Poeage FreightFlow — Erode Head Office',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: '48, Perundurai Industrial Estate Road, Erode 638011 (Demo)',
      managerName: 'Senthil Murugan',
      phone: '+91 424 000 0101',
      email: 'erode.demo@poeagefreightflow.example',
      businessHours: 'Mon–Sat 08:00–20:00',
      invoicePrefix: 'POEAGE-ERD',
      lrPrefix: 'POEAGE-LR',
      active: true,
      createdAt: isoDaysAgo(180),
    },
    {
      id: 'br-cbe',
      code: 'CBE-01',
      name: 'Poeage FreightFlow — Coimbatore Transport Centre',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '112, Avinashi Bypass Freight Park, Coimbatore 641014 (Demo)',
      managerName: 'Priya Venkatesh',
      phone: '+91 422 000 0102',
      email: 'cbe.demo@poeagefreightflow.example',
      businessHours: 'Mon–Sat 07:30–21:00',
      invoicePrefix: 'POEAGE-CBE',
      lrPrefix: 'POEAGE-LR',
      active: true,
      createdAt: isoDaysAgo(180),
    },
    {
      id: 'br-slm',
      code: 'SLM-01',
      name: 'Poeage FreightFlow — Salem Logistics Branch',
      city: 'Salem',
      state: 'Tamil Nadu',
      address: '27, NH-44 Steel Plant Road, Salem 636013 (Demo)',
      managerName: 'Ramesh Babu',
      phone: '+91 427 000 0103',
      email: 'salem.demo@poeagefreightflow.example',
      businessHours: 'Mon–Sat 08:00–20:00',
      invoicePrefix: 'POEAGE-SLM',
      lrPrefix: 'POEAGE-LR',
      active: true,
      createdAt: isoDaysAgo(180),
    },
    {
      id: 'br-maa',
      code: 'MAA-01',
      name: 'Poeage FreightFlow — Chennai Distribution Centre',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: '89, Madhavaram Transport Nagar, Chennai 600060 (Demo)',
      managerName: 'Lakshmi Narayanan',
      phone: '+91 44 000 0104',
      email: 'chennai.demo@poeagefreightflow.example',
      businessHours: 'Mon–Sun 06:00–22:00',
      invoicePrefix: 'POEAGE-MAA',
      lrPrefix: 'POEAGE-LR',
      active: true,
      createdAt: isoDaysAgo(180),
    },
  ]

  // 2. Hubs (6)
  const hubs: Hub[] = [
    {
      id: 'hub-erd',
      code: 'HUB-ERD',
      name: 'Erode Central Logistics Hub',
      branchId: 'br-erd',
      city: 'Erode',
      address: 'Perundurai Industrial Corridor, Erode (Demo)',
      hubType: 'Origin Collection Hub',
      managerName: 'Deepak Natarajan',
      operatingHours: '24×7 Shift Demo',
      storageBays: ['BAY-A1', 'BAY-A2', 'BAY-B1', 'BAY-B2', 'DOCK-01'],
      loadingZones: 6,
      active: true,
    },
    {
      id: 'hub-slm',
      code: 'HUB-SLM',
      name: 'Salem Transit Hub',
      branchId: 'br-slm',
      city: 'Salem',
      address: 'NH-44 Bypass Terminal, Salem (Demo)',
      hubType: 'Transit Hub',
      managerName: 'Vignesh Kumar',
      operatingHours: '06:00–23:00',
      storageBays: ['BAY-S1', 'BAY-S2', 'BAY-S3'],
      loadingZones: 4,
      active: true,
    },
    {
      id: 'hub-cbe',
      code: 'HUB-CBE',
      name: 'Coimbatore Distribution Hub',
      branchId: 'br-cbe',
      city: 'Coimbatore',
      address: 'Neelambur Logistics Zone, Coimbatore (Demo)',
      hubType: 'Distribution Hub',
      managerName: 'Kavitha Selvam',
      operatingHours: '06:00–22:00',
      storageBays: ['BAY-C1', 'BAY-C2', 'BAY-C3', 'BAY-C4'],
      loadingZones: 5,
      active: true,
    },
    {
      id: 'hub-maa',
      code: 'HUB-MAA',
      name: 'Chennai Destination Hub',
      branchId: 'br-maa',
      city: 'Chennai',
      address: 'Madhavaram Freight Complex, Chennai (Demo)',
      hubType: 'Destination Hub',
      managerName: 'Arjun Subramanian',
      operatingHours: '24×7 Shift Demo',
      storageBays: ['BAY-M1', 'BAY-M2', 'BAY-M3', 'BAY-M4', 'XDOCK-1'],
      loadingZones: 8,
      active: true,
    },
    {
      id: 'hub-blr',
      code: 'HUB-BLR',
      name: 'Bengaluru Delivery Hub',
      branchId: 'br-slm',
      city: 'Bengaluru',
      address: 'Hosur Road Freight Annex, Bengaluru (Demo)',
      hubType: 'Cross-Docking Facility',
      managerName: 'Naveen Krishnan',
      operatingHours: '06:00–22:00',
      storageBays: ['BAY-B1', 'BAY-B2', 'XDOCK-B'],
      loadingZones: 4,
      active: true,
    },
    {
      id: 'hub-mdu',
      code: 'HUB-MDU',
      name: 'Madurai Regional Hub',
      branchId: 'br-erd',
      city: 'Madurai',
      address: 'Kappalur Industrial Park, Madurai (Demo)',
      hubType: 'Distribution Hub',
      managerName: 'Saravanan P',
      operatingHours: '07:00–21:00',
      storageBays: ['BAY-MD1', 'BAY-MD2'],
      loadingZones: 3,
      active: true,
    },
  ]

  // 3. Service Types (12)
  const serviceTypes: ServiceType[] = [
    { id: 'srv-ftl', code: 'FTL', name: 'Full Truck Load', description: 'Dedicated truck for single-customer freight', pricingMethod: 'per_vehicle', requiredVehicleCategory: 'Heavy Truck', defaultTransitDays: 2, volumetricFactor: 166.67, handlingRequirements: 'Standard Pallet / Bulk', active: true },
    { id: 'srv-ptl', code: 'PTL', name: 'Part Truck Load', description: 'Consolidated freight priced by chargeable weight', pricingMethod: 'per_kg', requiredVehicleCategory: 'Medium Truck', defaultTransitDays: 3, volumetricFactor: 166.67, handlingRequirements: 'Carton / Bale Handling', active: true },
    { id: 'srv-ltl', code: 'LTL', name: 'Less-than-Truckload', description: 'Shared cargo line-haul for smaller lots', pricingMethod: 'per_kg', requiredVehicleCategory: 'Light Commercial Vehicle', defaultTransitDays: 3, volumetricFactor: 166.67, handlingRequirements: 'Stacked Cartons', active: true },
    { id: 'srv-parcel', code: 'PCL', name: 'Domestic Parcel Transport', description: 'Parcel-level door-to-hub or hub-to-door', pricingMethod: 'per_package', requiredVehicleCategory: 'Delivery Van', defaultTransitDays: 2, volumetricFactor: 200, handlingRequirements: 'Barcode Scan Required', active: true },
    { id: 'srv-exp', code: 'EXP', name: 'Express Freight', description: 'Priority line-haul dispatch window', pricingMethod: 'per_kg', requiredVehicleCategory: 'Container Truck', defaultTransitDays: 1, volumetricFactor: 166.67, handlingRequirements: 'Priority Bay', active: true },
    { id: 'srv-dist', code: 'DST', name: 'Scheduled Distribution', description: 'Recurring multi-stop dealer distribution', pricingMethod: 'fixed_route', requiredVehicleCategory: 'Light Commercial Vehicle', defaultTransitDays: 2, volumetricFactor: 166.67, handlingRequirements: 'Multi-stop manifest', active: true },
    { id: 'srv-ind', code: 'IND', name: 'Industrial Goods Transport', description: 'Heavy machinery & industrial cargo', pricingMethod: 'per_tonne', requiredVehicleCategory: 'Trailer', defaultTransitDays: 3, volumetricFactor: 150, handlingRequirements: 'Crane / Forklift Assist', active: true },
    { id: 'srv-w2w', code: 'W2W', name: 'Warehouse-to-Warehouse', description: 'Bulk transfer between regional warehouses', pricingMethod: 'per_vehicle', requiredVehicleCategory: 'Container Truck', defaultTransitDays: 2, volumetricFactor: 166.67, handlingRequirements: 'Seal Verification', active: true },
    { id: 'srv-ded', code: 'DED', name: 'Dedicated Vehicle Transport', description: 'Contractual dedicated vehicle runs', pricingMethod: 'per_km', requiredVehicleCategory: 'Medium Truck', defaultTransitDays: 2, volumetricFactor: 166.67, handlingRequirements: 'Odometer Verified', active: true },
    { id: 'srv-d2d', code: 'D2D', name: 'Door-to-Door Delivery', description: 'Complete pickup to consignee doorstep', pricingMethod: 'per_kg', requiredVehicleCategory: 'Pickup Vehicle', defaultTransitDays: 3, volumetricFactor: 166.67, handlingRequirements: 'POD Mandatory', active: true },
    { id: 'srv-h2h', code: 'H2H', name: 'Hub-to-Hub Transport', description: 'Inter-hub trunking movement', pricingMethod: 'per_m3', requiredVehicleCategory: 'Container Truck', defaultTransitDays: 1, volumetricFactor: 166.67, handlingRequirements: 'Cross-dock Eligible', active: true },
    { id: 'srv-rev', code: 'REV', name: 'Reverse Logistics', description: 'Return cargo collection and back-haul', pricingMethod: 'per_package', requiredVehicleCategory: 'Delivery Van', defaultTransitDays: 4, volumetricFactor: 166.67, handlingRequirements: 'Inspection at Receipt', active: true },
  ]

  // 4. Staff (16)
  const rolesOrder: Staff['roleId'][] = [
    'admin', 'owner', 'ops_manager', 'booking_exec', 'dispatch_coord',
    'fleet_manager', 'hub_manager', 'delivery_coord', 'accountant', 'driver_demo',
  ]
  const staff: Staff[] = Array.from({ length: 16 }, (_, i) => ({
    id: `stf-${i + 1}`,
    employeeId: `POEAGE-EMP-${String(i + 1).padStart(3, '0')}`,
    name: i === 0 ? 'Karthik Sundaram' : i === 1 ? 'Senthil Murugan' : fullName(),
    roleId: rolesOrder[i % rolesOrder.length],
    department: ['Operations', 'Dispatch', 'Fleet', 'Warehouse', 'Finance', 'Admin'][i % 6],
    branchId: branches[i % branches.length].id,
    hubId: hubs[i % hubs.length].id,
    phone: `+91 98400 00${String(100 + i)}`,
    email: `staff${i + 1}.demo@poeagefreightflow.example`,
    joiningDate: isoDaysAgo(100 + i * 25),
    active: true,
  }))

  // 5. Customers (40 rich records)
  const customerCategories: Customer['category'][] = [
    'Manufacturer', 'Distributor', 'Wholesaler', 'Retail Business',
    'Corporate Customer', 'E-commerce Business', 'Contract Customer', 'Individual Customer',
  ]
  const customers: Customer[] = Array.from({ length: 40 }, (_, i) => {
    const company = i === 0
      ? 'Sunrise Textile Distributors — Fictional'
      : i < CUSTOMER_COMPANIES.length
        ? CUSTOMER_COMPANIES[i]
        : `${CUSTOMER_COMPANIES[i % CUSTOMER_COMPANIES.length]} Unit ${Math.floor(i / CUSTOMER_COMPANIES.length) + 1}`
    const city = i === 0 ? 'Erode' : CITIES[i % CITIES.length]
    const br = branches[i % branches.length]
    return {
      id: `cust-${i + 1}`,
      code: `CUS-${String(i + 1).padStart(4, '0')}`,
      name: i === 0 ? 'R. Prakash (Demo)' : fullName(),
      companyName: company,
      category: customerCategories[i % customerCategories.length],
      phone: `+91 94430 ${String(10000 + i * 37).slice(0, 5)}`,
      email: `accounts${i + 1}.demo@customer.example`,
      billingAddress: `${12 + i}, Industrial Estate, ${city}, Tamil Nadu (Placeholder)`,
      pickupAddress: `${40 + i}, Dispatch Gate, ${city} (Placeholder)`,
      city,
      branchId: br.id,
      accountManager: staff[i % staff.length].name,
      paymentTermsDays: [15, 30, 45, 0][i % 4],
      creditLimit: [150000, 300000, 500000, 1000000][i % 4],
      taxRefDemo: `33DEMO${String(1000 + i)}A1Z${i % 9}`,
      notes: 'Fictional demonstration customer account.',
      active: true,
      createdAt: isoDaysAgo(120 + i * 2),
    }
  })

  // 6. Vendors (12)
  const vendorCats: TransportVendor['category'][] = [
    'Truck Owner', 'Fleet Operator', 'Transport Contractor',
    'Last-Mile Delivery Partner', 'Freight Handling Partner', 'Workshop Partner',
  ]
  const vendors: TransportVendor[] = Array.from({ length: 12 }, (_, i) => ({
    id: `vnd-${i + 1}`,
    code: `VND-${String(i + 1).padStart(3, '0')}`,
    name: `${['Sri Amman', 'Kongu', 'Kaveri', 'Southern', 'Vels', 'Bharat', 'Shakti', 'Metro', 'Pioneer', 'Ganga', 'Apex', 'Starline'][i]} ${i % 6 === 5 ? 'Auto Workshop' : 'Transport Lines'} (Demo)`,
    category: vendorCats[i % vendorCats.length],
    supportedCategories: ['Medium Truck', 'Heavy Truck', 'Container Truck'],
    serviceAreas: 'Tamil Nadu, Karnataka, Kerala',
    phoneDemo: `+91 98940 ${String(20000 + i * 41).slice(0, 5)}`,
    city: CITIES[i % CITIES.length],
    paymentTermsDays: [15, 30, 45][i % 3],
    openingPayable: i % 3 === 0 ? 15000 : 0,
    notes: 'Fictional external partner.',
    active: true,
  }))

  // 7. Vehicles (20)
  const vehCats: Vehicle['category'][] = [
    'Container Truck', 'Heavy Truck', 'Medium Truck', 'Light Commercial Vehicle',
    'Mini Truck', 'Pickup Vehicle', 'Delivery Van', 'Trailer',
  ]
  const vehCapacities: Record<string, { kg: number; m3: number }> = {
    'Mini Truck': { kg: 1000, m3: 6 },
    'Pickup Vehicle': { kg: 1500, m3: 8 },
    'Delivery Van': { kg: 2000, m3: 10 },
    'Light Commercial Vehicle': { kg: 3500, m3: 18 },
    'Medium Truck': { kg: 7500, m3: 32 },
    'Heavy Truck': { kg: 16000, m3: 48 },
    'Container Truck': { kg: 18000, m3: 56 },
    'Trailer': { kg: 25000, m3: 72 },
  }
  const vehicles: Vehicle[] = Array.from({ length: 20 }, (_, i) => {
    const cat = i === 0 ? 'Medium Truck' : vehCats[i % vehCats.length]
    const cap = vehCapacities[cat]
    const ownership: Vehicle['ownershipType'] = i < 13 ? 'Company-Owned' : i < 16 ? 'Leased' : 'Hired'
    const status: Vehicle['status'] = i === 0 ? 'in_transit' : i === 4 || i === 11 ? 'under_maintenance' : i < 8 ? 'in_transit' : i < 17 ? 'available' : 'reserved'
    return {
      id: `veh-${i + 1}`,
      code: `POEAGE-VEH-${String(i + 1).padStart(2, '0')}`,
      brand: ['Tata', 'Ashok Leyland', 'Eicher', 'BharatBenz', 'Mahindra'][i % 5],
      model: ['Prima 4028', 'Boss 1215', 'Pro 3019', '1617R', 'Bolero Maxi'][i % 5],
      category: cat,
      regNoDemo: `TN-33-DM-${String(1001 + i * 7)}`,
      ownershipType: ownership,
      vendorId: ownership === 'Hired' ? vendors[i % vendors.length].id : undefined,
      branchId: branches[i % branches.length].id,
      payloadCapacityKg: cap.kg,
      volumeCapacityM3: cap.m3,
      fuelType: i % 9 === 0 ? 'Electric' : i % 6 === 0 ? 'CNG' : 'Diesel',
      odometerKm: 42000 + i * 6350,
      acquisitionCostDemo: ownership === 'Company-Owned' ? 1800000 + i * 120000 : 0,
      status,
      notes: 'Illustrative demo vehicle specification. Not certified payload.',
    }
  })

  // 8. Drivers (24)
  const drivers: Driver[] = Array.from({ length: 24 }, (_, i) => ({
    id: `drv-${i + 1}`,
    driverCode: `POEAGE-DRV-${String(i + 1).padStart(3, '0')}`,
    name: i === 0 ? 'M. Murugesan (Demo)' : fullName(),
    phoneDemo: `+91 97890 ${String(30000 + i * 29).slice(0, 5)}`,
    branchId: branches[i % branches.length].id,
    supportedCategories: ['Light Commercial Vehicle', 'Medium Truck', 'Heavy Truck', 'Container Truck'],
    assignedVehicleId: i < vehicles.length ? vehicles[i].id : undefined,
    licenseRefDemo: `TN33-DEMO-${2020 + (i % 5)}-${String(1000 + i)}`,
    licenseExpiryDate: isoDaysAhead(45 + i * 20),
    experienceYears: 3 + (i % 15),
    dailyAllowanceRate: 450 + (i % 4) * 100,
    completedTripsCount: 18 + Math.floor(rng() * 60),
    availability: i < 8 ? 'on_trip' : i === 19 ? 'on_leave' : i === 21 ? 'rest_period' : 'available',
    status: 'active',
    notes: 'Fictional driver profile.',
  }))

  // 9. Routes (12)
  const routeSpecs = [
    ['RT-ERD-MAA', 'Erode → Chennai', 'Erode', 'Chennai', 'hub-erd', 'hub-maa', 402, 8.5, 680, ['Salem', 'Vellore']],
    ['RT-ERD-SLM', 'Erode → Salem', 'Erode', 'Salem', 'hub-erd', 'hub-slm', 65, 1.5, 120, []],
    ['RT-ERD-CBE', 'Erode → Coimbatore', 'Erode', 'Coimbatore', 'hub-erd', 'hub-cbe', 102, 2.3, 180, ['Tiruppur']],
    ['RT-CBE-MAA', 'Coimbatore → Chennai', 'Coimbatore', 'Chennai', 'hub-cbe', 'hub-maa', 505, 10.5, 860, ['Erode', 'Salem']],
    ['RT-SLM-BLR', 'Salem → Bengaluru', 'Salem', 'Bengaluru', 'hub-slm', 'hub-blr', 208, 4.5, 390, ['Krishnagiri', 'Hosur']],
    ['RT-ERD-MDU', 'Erode → Madurai', 'Erode', 'Madurai', 'hub-erd', 'hub-mdu', 196, 4.0, 290, ['Karur', 'Dindigul']],
    ['RT-CBE-KOC', 'Coimbatore → Kochi', 'Coimbatore', 'Kochi', 'hub-cbe', 'hub-cbe', 192, 4.5, 310, ['Palakkad', 'Thrissur']],
    ['RT-MAA-TRY', 'Chennai → Tiruchirappalli', 'Chennai', 'Tiruchirappalli', 'hub-maa', 'hub-mdu', 332, 6.8, 520, ['Villupuram']],
    ['RT-TPR-CBE', 'Tiruppur → Coimbatore', 'Tiruppur', 'Coimbatore', 'hub-erd', 'hub-cbe', 54, 1.4, 80, []],
    ['RT-SLM-ERD', 'Salem → Erode', 'Salem', 'Erode', 'hub-slm', 'hub-erd', 65, 1.5, 120, []],
    ['RT-MDU-MAA', 'Madurai → Chennai', 'Madurai', 'Chennai', 'hub-mdu', 'hub-maa', 462, 9.2, 740, ['Tiruchirappalli']],
    ['RT-BLR-MAA', 'Bengaluru → Chennai', 'Bengaluru', 'Chennai', 'hub-blr', 'hub-maa', 348, 7.0, 590, ['Hosur', 'Vellore']],
  ] as const

  const routes: RouteTemplate[] = routeSpecs.map(([code, name, origin, dest, _oh, _dh, km, hrs, toll, mids], idx) => ({
    id: `rt-${idx + 1}`,
    code,
    name,
    origin,
    destination: dest,
    stops: [
      { sequence: 1, location: origin, stopType: 'Origin Hub', distanceFromPrevKm: 0 },
      ...mids.map((m, mi) => ({
        sequence: mi + 2,
        location: m,
        stopType: 'Intermediate Hub' as const,
        distanceFromPrevKm: Math.round(km / (mids.length + 1)),
      })),
      { sequence: mids.length + 2, location: dest, stopType: 'Destination Hub', distanceFromPrevKm: Math.round(km / (mids.length + 1)) },
    ],
    distanceKm: km,
    estimatedHours: hrs,
    preferredVehicleCategories: ['Medium Truck', 'Heavy Truck', 'Container Truck'],
    estimatedTollCost: toll,
    estimatedOperatingCost: Math.round(km * 18 + toll),
    active: true,
  }))

  // 10. Rate Cards (12)
  const rateCards: FreightRateCard[] = [
    {
      id: 'rc-1',
      code: 'RC-ERD-MAA-PTL',
      name: 'Erode → Chennai PTL Standard',
      originZone: 'Erode',
      destinationZone: 'Chennai',
      serviceTypeId: 'srv-ptl',
      vehicleCategory: 'Medium Truck',
      pricingMethod: 'per_kg',
      unitRate: 7.5,
      minCharge: 1200,
      handlingCharge: 350,
      pickupCharge: 0,
      deliveryCharge: 250,
      fuelSurchargePercent: 0,
      effectiveDate: isoDaysAgo(180),
      active: true,
    },
    ...routes.slice(1).map((rt, i) => ({
      id: `rc-${i + 2}`,
      code: `RC-${rt.code.replace('RT-', '')}`,
      name: `${rt.name} ${serviceTypes[i % 4].code} Rate`,
      originZone: rt.origin,
      destinationZone: rt.destination,
      serviceTypeId: serviceTypes[i % 4].id,
      vehicleCategory: 'Medium Truck',
      pricingMethod: i % 3 === 0 ? 'per_vehicle' : 'per_kg' as FreightRateCard['pricingMethod'],
      unitRate: i % 3 === 0 ? 12000 + rt.distanceKm * 28 : roundTo(4.5 + (rt.distanceKm / 100) * 1.1, 2),
      minCharge: i % 3 === 0 ? 10000 : 800,
      handlingCharge: 250 + (i % 3) * 100,
      pickupCharge: i % 2 === 0 ? 200 : 0,
      deliveryCharge: 250,
      fuelSurchargePercent: i % 4 === 0 ? 4 : 0,
      effectiveDate: isoDaysAgo(150),
      active: true,
    })),
  ]

  // 11. Enquiries (24) & Quotations (24)
  const enquiries: FreightEnquiry[] = Array.from({ length: 24 }, (_, i) => {
    const rt = routes[i % routes.length]
    const cust = customers[i % customers.length]
    return {
      id: `enq-${i + 1}`,
      enquiryNo: `POEAGE-ENQ-${pad(i + 1, 5)}`,
      customerId: cust.id,
      branchId: cust.branchId,
      enquiryDate: isoDaysAgo(2 + i * 2),
      origin: rt.origin,
      destination: rt.destination,
      cargoCategory: pick(CARGO_DESCS),
      packageCount: 10 + (i % 25),
      estimatedWeightKg: 250 + i * 35,
      estimatedVolumeM3: roundTo(1.5 + (i % 5) * 0.8, 2),
      serviceTypeId: serviceTypes[i % 5].id,
      expectedPickupDate: isoDaysAhead(1 + (i % 5)),
      expectedDeliveryDate: isoDaysAhead(3 + (i % 6)),
      handlingRequirements: 'Standard dry cargo handling',
      assignedExecutive: staff[i % staff.length].name,
      status: (['new', 'under_review', 'quotation_provided', 'negotiation', 'converted', 'closed'] as const)[i % 6],
      notes: 'Demonstration freight enquiry.',
    }
  })

  const quotations: FreightQuotation[] = Array.from({ length: 24 }, (_, i) => {
    const rt = routes[i % routes.length]
    const cust = customers[i % customers.length]
    const wt = 300 + i * 40
    const vol = roundTo(1.8 + (i % 4) * 0.7, 2)
    const chgWt = Math.max(wt, roundTo(vol * 166.67, 2))
    const base = roundTo(chgWt * 7.2, 2)
    const handling = 300
    const delivery = 250
    const subtotal = base + handling + delivery
    const tax = roundTo(subtotal * 0.18, 2)
    return {
      id: `qtn-${i + 1}`,
      quotationNo: `POEAGE-QTN-${pad(i + 1, 5)}`,
      revision: 1,
      enquiryId: enquiries[i].id,
      customerId: cust.id,
      branchId: cust.branchId,
      origin: rt.origin,
      destination: rt.destination,
      serviceTypeId: 'srv-ptl',
      cargoDescription: pick(CARGO_DESCS),
      packageCount: 12 + (i % 20),
      actualWeightKg: wt,
      volumeM3: vol,
      chargeableWeightKg: chgWt,
      estimatedDistanceKm: rt.distanceKm,
      rateCardId: rateCards[0].id,
      appliedUnitRate: 7.2,
      baseFreight: base,
      pickupCharge: 0,
      deliveryCharge: delivery,
      handlingCharge: handling,
      fuelSurcharge: 0,
      otherCharges: 0,
      discountAmount: 0,
      taxRatePercent: 18,
      taxAmount: tax,
      totalAmount: roundTo(subtotal + tax, 2),
      validUntil: isoDaysAhead(14),
      estimatedTransitDays: 3,
      status: (['draft', 'issued', 'accepted', 'converted', 'negotiation', 'expired'] as const)[i % 6],
      notes: 'Illustrative freight quote. Not a binding commercial offer.',
      createdAt: isoDaysAgo(i + 1),
    }
  })

  // 12. Trips (30 trips, including POEAGE-TRP-0048)
  const trips: TransportTrip[] = []
  const flagshipTripId = 'trp-48'
  trips.push({
    id: flagshipTripId,
    tripNo: 'POEAGE-TRP-0048',
    routeId: 'rt-1',
    branchId: 'br-erd',
    originCity: 'Erode',
    destinationCity: 'Chennai',
    originHubId: 'hub-erd',
    destinationHubId: 'hub-maa',
    vehicleId: 'veh-1',
    driverId: 'drv-1',
    scheduledDeparture: isoDaysAgo(1, 6),
    expectedArrival: isoDaysAhead(0, 18),
    actualDeparture: isoDaysAgo(1, 6),
    shipmentIds: ['shp-125'],
    stops: routes[0].stops,
    totalWeightKg: 480,
    totalVolumeM3: 3.6,
    plannedDistanceKm: 402,
    recordedDistanceKm: 285,
    startOdometer: 42000,
    estimatedFuelCost: 4200,
    estimatedTollCost: 680,
    estimatedDriverCost: 1100,
    otherEstimatedCost: 450,
    status: 'in_transit',
    manifestId: 'mnf-48',
    isHiredVehicle: false,
    notes: 'Flagship demonstration line-haul trip Erode → Chennai.',
    createdAt: isoDaysAgo(1, 5),
  })

  for (let i = 1; i <= 29; i++) {
    const rt = routes[i % routes.length]
    const veh = vehicles[i % vehicles.length]
    const drv = drivers[i % drivers.length]
    const isCompleted = i <= 18
    const isActive = i > 18 && i <= 25
    const daysAgoStart = isCompleted ? 4 + i * 2 : isActive ? 1 : -1
    const status: TransportTrip['status'] = isCompleted
      ? i % 5 === 0
        ? 'settlement_pending'
        : 'closed'
      : isActive
        ? i % 2 === 0
          ? 'in_transit'
          : 'dispatched'
        : 'planned'
    const tripNo = `POEAGE-TRP-${pad(i === 48 ? 99 : i, 4)}`
    trips.push({
      id: `trp-${i}`,
      tripNo,
      routeId: rt.id,
      branchId: veh.branchId,
      originCity: rt.origin,
      destinationCity: rt.destination,
      originHubId: hubs[i % hubs.length].id,
      destinationHubId: hubs[(i + 1) % hubs.length].id,
      vehicleId: veh.id,
      driverId: drv.id,
      scheduledDeparture: daysAgoStart >= 0 ? isoDaysAgo(daysAgoStart, 7) : isoDaysAhead(Math.abs(daysAgoStart), 8),
      expectedArrival: daysAgoStart >= 0 ? isoDaysAgo(Math.max(0, daysAgoStart - 1), 18) : isoDaysAhead(Math.abs(daysAgoStart) + 1, 18),
      actualDeparture: isCompleted || isActive ? isoDaysAgo(daysAgoStart, 7) : undefined,
      actualArrival: isCompleted ? isoDaysAgo(Math.max(0, daysAgoStart - 1), 17) : undefined,
      shipmentIds: [],
      stops: rt.stops,
      totalWeightKg: 1200 + (i % 7) * 850,
      totalVolumeM3: roundTo(8 + (i % 6) * 3.5, 1),
      plannedDistanceKm: rt.distanceKm,
      recordedDistanceKm: isCompleted ? rt.distanceKm + (i % 9) : isActive ? Math.round(rt.distanceKm * 0.55) : undefined,
      startOdometer: veh.odometerKm - (isCompleted ? rt.distanceKm : 0),
      endOdometer: isCompleted ? veh.odometerKm : undefined,
      estimatedFuelCost: Math.round(rt.distanceKm * 11.5),
      estimatedTollCost: rt.estimatedTollCost,
      estimatedDriverCost: 950 + (i % 4) * 200,
      otherEstimatedCost: 300,
      status,
      isHiredVehicle: veh.ownershipType === 'Hired',
      vendorId: veh.vendorId,
      notes: 'Simulated operational trip.',
      createdAt: isoDaysAgo(Math.max(1, daysAgoStart + 1), 10),
    })
  }

  // 13. Shipments (85 interconnected records including flagship POEAGE-SHP-000125)
  const shipments: Shipment[] = []
  const packages: PackageRecord[] = []
  const trackingEvents: ShipmentTrackingEvent[] = []
  const custodyEvents: CargoCustodyEvent[] = []

  // Flagship shipment POEAGE-SHP-000125
  const flagshipShipment: Shipment = {
    id: 'shp-125',
    shipmentNo: 'POEAGE-SHP-000125',
    lrNo: 'POEAGE-LR-000125',
    bookingDate: isoDaysAgo(2, 10),
    customerId: 'cust-1',
    consignorName: 'Sunrise Textile Distributors — Fictional',
    consignorAddress: '12, Industrial Estate, Erode, Tamil Nadu (Placeholder)',
    consigneeName: 'Metro Apparel Hub Pvt Ltd — Fictional',
    consigneeAddress: '74, T. Nagar Commercial Lane, Chennai 600017 (Placeholder)',
    billingPartyName: 'Sunrise Textile Distributors — Fictional',
    branchId: 'br-erd',
    originCity: 'Erode',
    destinationCity: 'Chennai',
    originHubId: 'hub-erd',
    destinationHubId: 'hub-maa',
    routeId: 'rt-1',
    serviceTypeId: 'srv-ptl',
    priority: 'High',
    requestedPickupDate: isoDaysAgo(2, 14),
    expectedDeliveryDate: isoDaysAhead(1, 16),
    cargoDescription: 'Packed Textile Cartons',
    cargoCategory: 'Textiles & Apparel',
    packageCount: 24,
    packageType: 'Corrugated Carton',
    actualWeightKg: 480,
    volumeM3: 3.6,
    volumetricFactor: 166.67,
    chargeableWeightKg: 600,
    declaredValueDemo: 145000,
    handlingInstructions: 'Keep dry. Do not double-stack heavy metal crates.',
    rateCardId: 'rc-1',
    appliedUnitRate: 7.5,
    baseFreight: 4500,
    pickupCharge: 0,
    handlingCharge: 350,
    deliveryCharge: 250,
    fuelSurcharge: 0,
    discountAmount: 0,
    taxRatePercent: 18,
    taxAmount: 918,
    totalAmount: 6018,
    paymentType: 'Credit Account',
    codAmount: 0,
    status: 'in_transit',
    assignedTripId: flagshipTripId,
    assignedVehicleId: 'veh-1',
    assignedDriverId: 'drv-1',
    currentLocation: 'En route near Salem Transit Corridor (Demo)',
    notes: 'Flagship demonstration shipment from specification.',
    createdAt: isoDaysAgo(2, 10),
    updatedAt: isoDaysAgo(0, 11),
  }
  shipments.push(flagshipShipment)

  for (let p = 1; p <= 24; p++) {
    const pkgCode = `POEAGE-SHP-000125-P${String(p).padStart(2, '0')}`
    packages.push({
      id: `pkg-125-${p}`,
      packageCode: pkgCode,
      shipmentId: 'shp-125',
      packageNumber: p,
      packageType: 'Corrugated Carton',
      description: 'Packed Textile Carton',
      weightKg: 20,
      lengthCm: 60,
      widthCm: 50,
      heightCm: 50,
      volumeM3: 0.15,
      barcode: pkgCode,
      currentTripId: flagshipTripId,
      currentLocation: 'Vehicle POEAGE-VEH-01 (In Transit — Demo)',
      condition: 'Good',
      status: 'in_transit',
      updatedAt: isoDaysAgo(0, 11),
    })
  }

  trackingEvents.push(
    {
      id: 'trk-125-1', shipmentId: 'shp-125', eventType: 'booked', title: 'Booking Confirmed',
      location: 'Erode Head Office', description: 'Consignment note POEAGE-LR-000125 generated (Demo).',
      recordedBy: 'Ananya Raj', timestamp: isoDaysAgo(2, 10), isDemoEvent: true,
    },
    {
      id: 'trk-125-2', shipmentId: 'shp-125', eventType: 'picked_up', title: 'Cargo Collected',
      location: 'Erode Industrial Estate', description: '24 cartons collected from consignor gate.',
      recordedBy: 'Vignesh Kumar', timestamp: isoDaysAgo(2, 15), isDemoEvent: true,
    },
    {
      id: 'trk-125-3', shipmentId: 'shp-125', hubId: 'hub-erd', eventType: 'at_hub', title: 'Origin Hub Received',
      location: 'Erode Central Logistics Hub', description: 'All 24 packages barcode-verified and assigned to BAY-A2.',
      recordedBy: 'Deepak Natarajan', timestamp: isoDaysAgo(2, 17), isDemoEvent: true,
    },
    {
      id: 'trk-125-4', shipmentId: 'shp-125', tripId: flagshipTripId, eventType: 'dispatched', title: 'Dispatched on Line-Haul',
      location: 'Erode Central Logistics Hub', description: 'Loaded on POEAGE-VEH-01 under Trip POEAGE-TRP-0048.',
      recordedBy: 'Vignesh Kumar', timestamp: isoDaysAgo(1, 6), isDemoEvent: true,
    },
    {
      id: 'trk-125-5', shipmentId: 'shp-125', tripId: flagshipTripId, eventType: 'in_transit', title: 'In Transit (Demo Event)',
      location: 'Salem Transit Corridor', description: 'Checkpoint update entered locally. Not live GPS.',
      recordedBy: 'M. Murugesan (Driver)', timestamp: isoDaysAgo(0, 11), isDemoEvent: true,
    },
  )

  const statusesDistribution: Shipment['status'][] = [
    'delivered', 'delivered', 'delivered', 'delivered', 'delivered',
    'in_transit', 'in_transit', 'out_for_delivery', 'at_hub',
    'awaiting_pickup', 'booked', 'loading', 'delayed', 'failed_delivery', 'returned',
  ]

  for (let i = 1; i <= 84; i++) {
    const rt = routes[i % routes.length]
    const cust = customers[i % customers.length]
    const status = statusesDistribution[i % statusesDistribution.length]
    const daysAgo = status === 'delivered' ? 3 + (i % 65) : status === 'booked' || status === 'awaiting_pickup' ? i % 3 : 1 + (i % 6)
    const pkgCount = 3 + (i % 12)
    const actualWt = 80 + (i % 18) * 65
    const vol = roundTo(0.6 + (i % 9) * 0.45, 2)
    const chgWt = Math.max(actualWt, roundTo(vol * 166.67, 2))
    const unitRate = roundTo(5.5 + (rt.distanceKm / 100) * 0.85, 2)
    const baseFreight = roundTo(chgWt * unitRate, 2)
    const handling = 200 + (i % 3) * 100
    const delivery = 250
    const subtotal = baseFreight + handling + delivery
    const tax = roundTo(subtotal * 0.18, 2)
    const trip = trips[(i % (trips.length - 1)) + 1]
    const shpId = `shp-${i}`
    const shpNo = `POEAGE-SHP-${pad(i)}`
    const lrNo = `POEAGE-LR-${pad(i)}`
    const isCod = i % 9 === 0

    const shp: Shipment = {
      id: shpId,
      shipmentNo: shpNo,
      lrNo,
      bookingDate: isoDaysAgo(daysAgo, 9 + (i % 8)),
      customerId: cust.id,
      consignorName: cust.companyName,
      consignorAddress: cust.pickupAddress,
      consigneeName: `${pick(CUSTOMER_COMPANIES)} (${rt.destination})`,
      consigneeAddress: `${20 + i}, Commercial Area, ${rt.destination} (Placeholder)`,
      billingPartyName: cust.companyName,
      branchId: cust.branchId,
      originCity: rt.origin,
      destinationCity: rt.destination,
      originHubId: hubs[i % 4].id,
      destinationHubId: hubs[(i + 1) % 4].id,
      currentHubId: status === 'at_hub' || status === 'loading' ? hubs[i % 4].id : undefined,
      routeId: rt.id,
      serviceTypeId: serviceTypes[i % 6].id,
      priority: i % 11 === 0 ? 'Urgent' : i % 5 === 0 ? 'High' : i % 7 === 0 ? 'Express' : 'Standard',
      requestedPickupDate: isoDaysAgo(Math.max(0, daysAgo - 1), 13),
      expectedDeliveryDate: status === 'delayed' ? isoDaysAgo(2, 18) : isoDaysAhead(2 + (i % 4), 17),
      actualDeliveryDate: status === 'delivered' ? isoDaysAgo(Math.max(0, daysAgo - 2), 16) : undefined,
      cargoDescription: pick(CARGO_DESCS),
      cargoCategory: ['Textiles', 'Industrial', 'Electronics', 'FMCG', 'Auto Parts'][i % 5],
      packageCount: pkgCount,
      packageType: ['Corrugated Carton', 'Wooden Crate', 'Pallet', 'Woven Sack'][i % 4],
      actualWeightKg: actualWt,
      volumeM3: vol,
      volumetricFactor: 166.67,
      chargeableWeightKg: chgWt,
      declaredValueDemo: 25000 + i * 4500,
      handlingInstructions: i % 4 === 0 ? 'Fragile — handle upright' : 'Standard handling',
      rateCardId: rateCards[i % rateCards.length].id,
      appliedUnitRate: unitRate,
      baseFreight,
      pickupCharge: 0,
      handlingCharge: handling,
      deliveryCharge: delivery,
      fuelSurcharge: 0,
      discountAmount: 0,
      taxRatePercent: 18,
      taxAmount: tax,
      totalAmount: roundTo(subtotal + tax, 2),
      paymentType: isCod ? 'To Pay' : (['Prepaid', 'To Pay', 'Credit Account', 'Demonstration Contract Billing'] as const)[i % 4],
      codAmount: isCod ? 4500 + (i % 5) * 1800 : 0,
      status,
      assignedTripId: ['in_transit', 'delivered', 'out_for_delivery', 'loading'].includes(status) ? trip.id : undefined,
      assignedVehicleId: ['in_transit', 'delivered', 'out_for_delivery', 'loading'].includes(status) ? trip.vehicleId : undefined,
      assignedDriverId: ['in_transit', 'delivered', 'out_for_delivery', 'loading'].includes(status) ? trip.driverId : undefined,
      currentLocation:
        status === 'delivered'
          ? `${rt.destination} (Delivered — Demo)`
          : status === 'in_transit'
            ? `En route to ${rt.destination}`
            : status === 'at_hub'
              ? hubs[i % 4].name
              : rt.origin,
      notes: 'Simulated demonstration consignment.',
      createdAt: isoDaysAgo(daysAgo, 9),
      updatedAt: isoDaysAgo(Math.max(0, daysAgo - 1), 12),
    }
    shipments.push(shp)
    if (shp.assignedTripId === trip.id) {
      trip.shipmentIds.push(shp.id)
    }

    // Create sample package records (cap per shipment to keep IndexedDB snappy)
    const samplePkgCount = Math.min(pkgCount, 4)
    for (let p = 1; p <= samplePkgCount; p++) {
      const code = `${shpNo}-P${String(p).padStart(2, '0')}`
      const pkgStatus: PackageRecord['status'] =
        status === 'delivered'
          ? 'delivered'
          : status === 'in_transit'
            ? 'in_transit'
            : status === 'at_hub'
              ? 'at_hub'
              : status === 'out_for_delivery'
                ? 'out_for_delivery'
                : status === 'returned'
                  ? 'returned'
                  : status === 'failed_delivery'
                    ? 'received_at_destination'
                    : 'registered'
      packages.push({
        id: `pkg-${i}-${p}`,
        packageCode: code,
        shipmentId: shpId,
        packageNumber: p,
        packageType: shp.packageType,
        description: shp.cargoDescription,
        weightKg: roundTo(actualWt / pkgCount, 1),
        lengthCm: 50,
        widthCm: 40,
        heightCm: 40,
        volumeM3: roundTo(vol / pkgCount, 3),
        barcode: code,
        currentHubId: status === 'at_hub' ? hubs[i % 4].id : undefined,
        storageLocation: status === 'at_hub' ? 'BAY-A1' : undefined,
        currentTripId: shp.assignedTripId,
        currentLocation: shp.currentLocation,
        condition: 'Good',
        status: pkgStatus,
        updatedAt: shp.updatedAt,
      })
    }

    trackingEvents.push({
      id: `trk-${i}-1`,
      shipmentId: shpId,
      eventType: 'booked',
      title: 'Booking Confirmed',
      location: rt.origin,
      description: `LR ${lrNo} created for ${pkgCount} packages.`,
      recordedBy: 'Ananya Raj',
      timestamp: shp.bookingDate,
      isDemoEvent: true,
    })
    if (status === 'delivered') {
      trackingEvents.push({
        id: `trk-${i}-2`,
        shipmentId: shpId,
        eventType: 'delivered',
        title: 'Delivered (Demo)',
        location: rt.destination,
        description: 'Recorded as delivered in demo dataset.',
        recordedBy: 'Kavitha Selvam',
        timestamp: shp.actualDeliveryDate || shp.updatedAt,
        isDemoEvent: true,
      })
    }

    if (status === 'at_hub') {
      custodyEvents.push({
        id: `cus-ev-${i}`,
        packageId: `pkg-${i}-1`,
        shipmentId: shpId,
        hubId: hubs[i % 4].id,
        action: 'stored',
        fromLocation: 'Pickup Dock',
        toLocation: `${hubs[i % 4].name} / BAY-A1`,
        performedBy: 'Deepak Natarajan',
        notes: 'Demo cargo custody intake.',
        timestamp: shp.updatedAt,
      })
    }
  }

  // 14. Manifests (25)
  const manifests: FreightManifest[] = trips.slice(0, 25).map((t, i) => ({
    id: i === 0 ? 'mnf-48' : `mnf-${i}`,
    manifestNo: i === 0 ? 'POEAGE-MNF-0048' : `POEAGE-MNF-${pad(i + 1, 4)}`,
    tripId: t.id,
    vehicleId: t.vehicleId,
    originHubId: t.originHubId,
    destinationHubId: t.destinationHubId,
    shipmentIds: t.shipmentIds.length > 0 ? t.shipmentIds : [shipments[i % shipments.length].id],
    packageIds: [],
    totalPackages: i === 0 ? 24 : 18 + (i % 20),
    totalWeightKg: t.totalWeightKg,
    totalVolumeM3: t.totalVolumeM3,
    verifiedBy: 'Deepak Natarajan',
    verifiedAt: t.actualDeparture,
    dispatchedAt: t.actualDeparture,
    receivedAt: t.actualArrival,
    status: t.status === 'closed' ? 'received' : t.status === 'planned' ? 'draft' : 'dispatched',
    notes: 'Demonstration freight manifest.',
    createdAt: t.createdAt,
  }))

  // 15. Pickup Requests (32)
  const pickupRequests: PickupRequest[] = shipments.slice(0, 32).map((s, i) => ({
    id: `pkp-${i + 1}`,
    pickupNo: `POEAGE-PKP-${pad(i + 1, 5)}`,
    shipmentId: s.id,
    customerId: s.customerId,
    branchId: s.branchId,
    pickupAddress: s.consignorAddress,
    contactPlaceholder: '+91 94430 00000 (Demo)',
    requestedDate: s.requestedPickupDate,
    timeWindow: ['09:00–12:00', '12:00–15:00', '15:00–18:00'][i % 3],
    packageCount: s.packageCount,
    estimatedWeightKg: s.actualWeightKg,
    requiredVehicleCategory: 'Light Commercial Vehicle',
    assignedVehicleId: i % 3 === 0 ? undefined : vehicles[i % vehicles.length].id,
    assignedDriverId: i % 3 === 0 ? undefined : drivers[i % drivers.length].id,
    handlingNotes: s.handlingInstructions,
    status: s.status === 'awaiting_pickup' ? 'requested' : s.status === 'booked' ? 'scheduled' : 'collected',
    notes: 'Demo pickup request.',
  }))

  // 16. Cargo Receipts (20)
  const cargoReceipts: CargoReceipt[] = shipments.slice(0, 20).map((s, i) => ({
    id: `rcp-${i + 1}`,
    receiptNo: `POEAGE-RCP-${pad(i + 1, 4)}`,
    shipmentId: s.id,
    pickupRequestId: pickupRequests[i]?.id,
    hubId: s.originHubId,
    expectedPackages: s.packageCount,
    receivedPackages: s.packageCount,
    missingPackages: 0,
    damagedPackages: 0,
    recordedWeightKg: s.actualWeightKg,
    storageLocation: `BAY-A${(i % 4) + 1}`,
    condition: 'Good',
    receivedBy: 'Deepak Natarajan',
    receivedAt: isoDaysAgo(2 + (i % 10), 17),
    notes: 'All packages verified (Demo).',
  }))

  // 17. Deliveries (35) & PODs (26)
  const deliveries: DeliveryRecord[] = shipments
    .filter((s) => ['delivered', 'out_for_delivery', 'failed_delivery', 'returned'].includes(s.status))
    .slice(0, 35)
    .map((s, i) => ({
      id: `dlv-${i + 1}`,
      deliveryNo: `POEAGE-DLV-${pad(i + 1, 5)}`,
      shipmentId: s.id,
      destinationHubId: s.destinationHubId,
      branchId: s.branchId,
      consigneeName: s.consigneeName,
      deliveryAddress: s.consigneeAddress,
      vehicleId: s.assignedVehicleId || vehicles[i % vehicles.length].id,
      driverId: s.assignedDriverId || drivers[i % drivers.length].id,
      scheduledDate: s.expectedDeliveryDate,
      timeWindow: '10:00–14:00',
      expectedPackages: s.packageCount,
      deliveredPackages: s.status === 'delivered' ? s.packageCount : 0,
      weightKg: s.actualWeightKg,
      status:
        s.status === 'delivered'
          ? 'delivered'
          : s.status === 'out_for_delivery'
            ? 'out_for_delivery'
            : s.status === 'failed_delivery'
              ? 'failed_delivery'
              : 'returned',
      failureReason: s.status === 'failed_delivery' ? 'Customer Unavailable' : undefined,
      deliveredAt: s.actualDeliveryDate,
      notes: 'Simulated delivery record.',
    }))

  const pods: ProofOfDelivery[] = deliveries
    .filter((d) => d.status === 'delivered')
    .slice(0, 26)
    .map((d, i) => ({
      id: `pod-${i + 1}`,
      podNo: `POEAGE-POD-${pad(i + 1, 5)}`,
      shipmentId: d.shipmentId,
      deliveryId: d.id,
      consigneeName: d.consigneeName,
      deliveryDate: d.deliveredAt || isoDaysAgo(2),
      deliveryTime: '14:30',
      deliveredPackages: d.deliveredPackages,
      condition: 'Good Condition',
      acknowledgementPlaceholder: 'Received in good condition (Fictional Demo)',
      recordedBy: 'Kavitha Selvam',
      remarks: 'Demo POD — not a real signature.',
      status: i % 5 === 0 ? 'under_review' : 'accepted_demo',
    }))

  // 18. Fuel Records (40)
  const fuelRecords: FuelRecord[] = Array.from({ length: 40 }, (_, i) => {
    const qty = 65 + (i % 8) * 18
    const rate = 93.4
    const veh = vehicles[i % vehicles.length]
    return {
      id: `fuel-${i + 1}`,
      vehicleId: veh.id,
      driverId: drivers[i % drivers.length].id,
      tripId: trips[i % trips.length].id,
      branchId: veh.branchId,
      date: isoDaysAgo(1 + i * 2),
      fuelType: veh.fuelType === 'Electric' ? 'Electric (kWh)' : veh.fuelType === 'CNG' ? 'CNG' : 'Diesel',
      quantity: qty,
      unitCost: rate,
      totalAmount: roundTo(qty * rate, 2),
      odometerKm: veh.odometerKm - i * 220,
      stationDemo: `Highway Fuel Plaza ${(i % 5) + 1} (Demo)`,
      paymentMethod: i % 3 === 0 ? 'Cash' : 'Bank Transfer',
      notes: 'Simulated fuel entry.',
    }
  })

  // 19. Maintenance Records (14)
  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 14 }, (_, i) => {
    const isBlocked = i === 0 || i === 1
    const veh = isBlocked ? vehicles[i === 0 ? 4 : 11] : vehicles[(i + 2) % vehicles.length]
    return {
      id: `mnt-${i + 1}`,
      vehicleId: veh.id,
      branchId: veh.branchId,
      category: (['Scheduled Service', 'Tyre Service', 'General Inspection', 'Electrical Service', 'Reported Mechanical Concern'] as const)[i % 5],
      reportedConcern: isBlocked ? 'Brake pad replacement & axle inspection (Demo)' : 'Periodic preventive service',
      workshopName: vendors[5].name,
      scheduledDate: isBlocked ? isoDaysAgo(1) : isoDaysAgo(6 + i * 4),
      expectedCompletion: isBlocked ? isoDaysAhead(2) : isoDaysAgo(4 + i * 4),
      completedDate: isBlocked ? undefined : isoDaysAgo(4 + i * 4),
      odometerKm: veh.odometerKm,
      estimatedCost: 8500 + (i % 5) * 3200,
      actualCost: isBlocked ? 0 : 8900 + (i % 5) * 3100,
      status: isBlocked ? 'in_service' : 'completed',
      notes: 'Simulated maintenance record — does not certify roadworthiness.',
    }
  })

  // 20. Vehicle Documents (20)
  const vehicleDocuments: VehicleDocument[] = vehicles.map((v, i) => ({
    id: `vdoc-${i + 1}`,
    vehicleId: v.id,
    category: (['Insurance', 'Registration', 'Permit (Placeholder)', 'Fitness (Placeholder)'] as const)[i % 4],
    referenceDemo: `DOC-DM-${v.code}-${2026 + (i % 2)}`,
    issueDate: isoDaysAgo(260),
    expiryDate: i < 3 ? isoDaysAhead(12 + i * 5) : isoDaysAhead(110 + i * 10),
    reviewStatus: i < 3 ? 'expiring_soon' : 'valid_demo',
    assignedStaff: 'Ramesh Babu',
    notes: 'Placeholder document record — not government-verified.',
  }))

  // 21. Driver Advances (24), Trip Expenses (40), Settlements (20)
  const driverAdvances: DriverAdvance[] = trips.slice(0, 24).map((t, i) => ({
    id: `adv-${i + 1}`,
    advanceNo: `POEAGE-ADV-${pad(i + 1, 4)}`,
    driverId: t.driverId,
    tripId: t.id,
    branchId: t.branchId,
    date: t.scheduledDeparture,
    amount: i === 0 ? 10000 : 4000 + (i % 5) * 1500,
    paymentMethod: i % 2 === 0 ? 'Cash' : 'UPI',
    purpose: 'En-route fuel, toll & driver allowance (Demo)',
    approvedBy: 'Senthil Murugan',
    status: t.status === 'closed' ? 'settled' : 'issued',
    notes: 'Issued as operational advance (not final expense).',
  }))

  const tripExpenses: TripExpense[] = []
  trips.slice(0, 24).forEach((t, i) => {
    tripExpenses.push({
      id: `texp-${i}-fuel`,
      tripId: t.id,
      vehicleId: t.vehicleId,
      driverId: t.driverId,
      branchId: t.branchId,
      category: 'Fuel',
      date: t.scheduledDeparture,
      amount: t.estimatedFuelCost,
      paymentMethod: 'Cash',
      paidFromAdvance: true,
      approvalStatus: 'approved',
      notes: 'Fuel paid from driver advance.',
    })
    tripExpenses.push({
      id: `texp-${i}-toll`,
      tripId: t.id,
      vehicleId: t.vehicleId,
      driverId: t.driverId,
      branchId: t.branchId,
      category: 'Toll',
      date: t.scheduledDeparture,
      amount: t.estimatedTollCost,
      paymentMethod: 'Cash',
      paidFromAdvance: true,
      approvalStatus: 'approved',
      notes: 'Route toll expense (Demo).',
    })
  })

  const tripSettlements: TripSettlement[] = trips
    .filter((t) => t.status === 'closed' || t.status === 'settlement_pending')
    .slice(0, 20)
    .map((t, i) => {
      const adv = driverAdvances.find((a) => a.tripId === t.id)?.amount ?? 6000
      const expFromAdv = tripExpenses
        .filter((e) => e.tripId === t.id && e.paidFromAdvance)
        .reduce((s, e) => s + e.amount, 0)
      const diff = adv - expFromAdv
      return {
        id: `stl-${i + 1}`,
        settlementNo: `POEAGE-STL-${pad(i + 1, 4)}`,
        tripId: t.id,
        driverId: t.driverId,
        branchId: t.branchId,
        settledDate: t.actualArrival || isoDaysAgo(2),
        plannedDistanceKm: t.plannedDistanceKm,
        recordedDistanceKm: t.recordedDistanceKm || t.plannedDistanceKm,
        allocatedRevenue: roundTo(t.plannedDistanceKm * 38 + 4500, 2),
        estimatedTripCost: t.estimatedFuelCost + t.estimatedTollCost + t.estimatedDriverCost,
        actualEligibleCost: roundTo(expFromAdv + t.estimatedDriverCost, 2),
        driverAdvanceTotal: adv,
        expensesPaidFromAdvance: expFromAdv,
        remainingAdvance: diff > 0 ? diff : 0,
        reimbursementDue: diff < 0 ? Math.abs(diff) : 0,
        amountReturned: t.status === 'closed' && diff > 0 ? diff : 0,
        status: t.status === 'closed' ? 'closed' : 'pending',
        notes: 'Reconciled demo trip settlement.',
      }
    })

  // 22. Hub Transfers (12)
  const hubTransfers: HubTransfer[] = Array.from({ length: 12 }, (_, i) => ({
    id: `htf-${i + 1}`,
    transferNo: `POEAGE-TRF-${pad(i + 1, 4)}`,
    fromHubId: hubs[i % 4].id,
    toHubId: hubs[(i + 1) % 4].id,
    incomingTripId: trips[i % trips.length].id,
    outgoingTripId: trips[(i + 1) % trips.length].id,
    shipmentIds: [shipments[(i + 2) % shipments.length].id],
    packageCount: 8 + (i % 10),
    totalWeightKg: 240 + i * 35,
    transferType: i % 3 === 0 ? 'cross_dock' : 'inter_hub',
    transferDate: isoDaysAgo(i + 1),
    responsibleStaff: 'Deepak Natarajan',
    status: i < 8 ? 'completed' : 'in_progress',
    notes: 'Demo hub transfer movement.',
  }))

  // 23. Exceptions (12), Returns (8), COD (10)
  const exceptions: ShipmentException[] = shipments.slice(5, 17).map((s, i) => ({
    id: `exc-${i + 1}`,
    exceptionNo: `POEAGE-EXC-${pad(i + 1, 4)}`,
    shipmentId: s.id,
    tripId: s.assignedTripId,
    branchId: s.branchId,
    category: (['Delivery Delay', 'Package Damage', 'Customer Unavailable', 'Incorrect Cargo Count', 'Documentation Pending'] as const)[i % 5],
    severity: (['high', 'medium', 'low', 'critical'] as const)[i % 4],
    reportedDate: isoDaysAgo(i % 7),
    location: s.currentLocation,
    affectedPackages: 1 + (i % 3),
    description: 'Illustrative operational exception logged for demonstration.',
    assignedCoordinator: 'Priya Venkatesh',
    resolutionNotes: i % 3 === 0 ? 'Resolved after hub verification.' : 'Under coordinator review.',
    expectedResolutionDate: isoDaysAhead(2),
    status: i % 3 === 0 ? 'resolved' : 'open',
  }))

  const returns: ReturnShipment[] = shipments.slice(10, 18).map((s, i) => ({
    id: `ret-${i + 1}`,
    returnNo: `POEAGE-RET-${pad(i + 1, 4)}`,
    originalShipmentId: s.id,
    customerId: s.customerId,
    branchId: s.branchId,
    reason: ['Customer rejected carton', 'Wrong item dispatched', 'Transit packaging wear'][i % 3],
    returnedPackages: 2,
    currentLocation: s.destinationCity,
    returnDestination: s.originCity,
    returnFreightRate: 850,
    expectedReturnDate: isoDaysAhead(4),
    status: (['requested', 'approved', 'in_transit', 'returned_to_origin', 'closed'] as const)[i % 5],
    notes: 'Linked reverse logistics record (Demo).',
  }))

  const codRecords: CODRecord[] = shipments
    .filter((s) => s.codAmount > 0)
    .slice(0, 10)
    .map((s, i) => ({
      id: `cod-${i + 1}`,
      shipmentId: s.id,
      customerId: s.customerId,
      branchId: s.branchId,
      consigneeName: s.consigneeName,
      expectedAmount: s.codAmount,
      collectedAmount: i % 2 === 0 ? s.codAmount : 0,
      collectionDate: i % 2 === 0 ? isoDaysAgo(2) : undefined,
      paymentMethod: i % 2 === 0 ? 'Cash' : undefined,
      remittedAmount: i % 4 === 0 ? s.codAmount : 0,
      remittanceDate: i % 4 === 0 ? isoDaysAgo(1) : undefined,
      status: i % 4 === 0 ? 'reconciled' : i % 2 === 0 ? 'remittance_pending' : 'pending_collection',
      notes: 'COD liability kept separate from freight revenue.',
    }))

  // 24. Work Orders (12), Vendor Invoices (10), Vendor Payments (6)
  const workOrders: TransportWorkOrder[] = Array.from({ length: 12 }, (_, i) => ({
    id: `wo-${i + 1}`,
    workOrderNo: `POEAGE-WO-${pad(i + 1, 4)}`,
    vendorId: vendors[i % vendors.length].id,
    branchId: branches[i % branches.length].id,
    vehicleRef: vehicles[16 + (i % 4)].regNoDemo,
    driverNameDemo: fullName(),
    routeName: routes[i % routes.length].name,
    tripId: trips[i % trips.length].id,
    pricingMethod: 'per_vehicle',
    agreedCharge: 14000 + i * 1800,
    additionalApproved: i % 3 === 0 ? 1200 : 0,
    expectedCompletion: isoDaysAhead(2),
    status: i < 7 ? 'completed' : 'in_progress',
    notes: 'Hired transport work order (Demo).',
  }))

  const vendorInvoices: VendorInvoice[] = workOrders.slice(0, 10).map((wo, i) => {
    const subtotal = wo.agreedCharge + wo.additionalApproved
    const tax = roundTo(subtotal * 0.12, 2)
    const total = roundTo(subtotal + tax, 2)
    const paid = i < 4 ? total : i < 7 ? roundTo(total * 0.5, 2) : 0
    return {
      id: `vinv-${i + 1}`,
      invoiceNo: `VND-INV-${pad(i + 1, 4)}`,
      vendorId: wo.vendorId,
      workOrderId: wo.id,
      tripId: wo.tripId,
      branchId: wo.branchId,
      invoiceDate: isoDaysAgo(10 + i * 2),
      dueDate: isoDaysAhead(20 - i * 2),
      agreedAmount: wo.agreedCharge,
      additionalCharges: wo.additionalApproved,
      taxAmount: tax,
      totalPayable: total,
      amountPaid: paid,
      status: paid >= total ? 'paid' : paid > 0 ? 'partially_paid' : 'pending',
      notes: 'Simulated vendor invoice.',
    }
  })

  const vendorPayments: VendorPayment[] = vendorInvoices
    .filter((vi) => vi.amountPaid > 0)
    .map((vi, i) => ({
      id: `vpay-${i + 1}`,
      paymentNo: `POEAGE-VPAY-${pad(i + 1, 4)}`,
      vendorId: vi.vendorId,
      vendorInvoiceId: vi.id,
      branchId: vi.branchId,
      date: isoDaysAgo(5 + i),
      amount: vi.amountPaid,
      paymentMethod: i % 2 === 0 ? 'Bank Transfer' : 'Cheque',
      referenceDemo: `UTR-DEMO-${100000 + i}`,
      notes: 'Simulated vendor settlement.',
    }))

  // 25. Freight Invoices (55) & Customer Payments (45)
  const invoices: FreightInvoice[] = shipments.slice(0, 55).map((s, i) => {
    const invDaysAgo = Math.max(0, 62 - i)
    const paid = i < 28 ? s.totalAmount : i < 42 ? roundTo(s.totalAmount * 0.55, 2) : 0
    const dueDaysAgo = invDaysAgo - 30
    const status: FreightInvoice['status'] =
      paid >= s.totalAmount ? 'paid' : paid > 0 ? 'partially_paid' : dueDaysAgo > 0 ? 'overdue' : 'finalised'
    const inv: FreightInvoice = {
      id: `inv-${i + 1}`,
      invoiceNo: `POEAGE-INV-${pad(i + 1, 5)}`,
      customerId: s.customerId,
      branchId: s.branchId,
      shipmentIds: [s.id],
      invoiceDate: isoDaysAgo(invDaysAgo),
      dueDate: dueDaysAgo >= 0 ? isoDaysAgo(dueDaysAgo) : isoDaysAhead(Math.abs(dueDaysAgo)),
      freightAmount: s.baseFreight,
      pickupCharge: s.pickupCharge,
      handlingCharge: s.handlingCharge,
      deliveryCharge: s.deliveryCharge,
      fuelSurcharge: s.fuelSurcharge,
      discountAmount: s.discountAmount,
      taxRatePercent: s.taxRatePercent,
      taxAmount: s.taxAmount,
      totalAmount: s.totalAmount,
      amountPaid: paid,
      status,
      notes: 'DEMONSTRATION — NOT A VALID TAX INVOICE',
      createdAt: isoDaysAgo(invDaysAgo),
    }
    s.invoicedId = inv.id
    return inv
  })

  const customerPayments: CustomerPayment[] = invoices
    .filter((inv) => inv.amountPaid > 0)
    .map((inv, i) => ({
      id: `cpay-${i + 1}`,
      receiptNo: `POEAGE-COLL-${pad(i + 1, 5)}`,
      customerId: inv.customerId,
      invoiceId: inv.id,
      branchId: inv.branchId,
      paymentDate: isoDaysAgo(Math.max(0, 50 - i)),
      amount: inv.amountPaid,
      paymentMethod: (['Bank Transfer', 'UPI', 'Cash', 'Cheque'] as const)[i % 4],
      referenceDemo: `TXN-DM-${202600 + i}`,
      receivedBy: 'Lakshmi Narayanan',
      notes: 'Simulated customer collection.',
    }))

  // 26. Company Expenses (24)
  const expCats: CompanyExpense['category'][] = [
    'Office Rent', 'Salaries', 'Electricity', 'Warehouse Rent', 'Office Expenses', 'Loading and Unloading', 'Equipment', 'Marketing',
  ]
  const companyExpenses: CompanyExpense[] = Array.from({ length: 24 }, (_, i) => ({
    id: `cexp-${i + 1}`,
    expenseNo: `POEAGE-EXP-${pad(i + 1, 4)}`,
    branchId: branches[i % branches.length].id,
    category: expCats[i % expCats.length],
    date: isoDaysAgo(2 + i * 3),
    description: `Monthly ${expCats[i % expCats.length]} (Demo)`,
    amount: [28000, 145000, 12500, 42000, 6800, 9500, 15000, 11000][i % 8],
    paymentMethod: i % 3 === 0 ? 'Cash' : 'Bank Transfer',
    payee: `Vendor Partner ${(i % 6) + 1}`,
    approvalStatus: 'approved',
    notes: 'General overhead demo record.',
  }))

  // 27. Cash Counter Sessions (4)
  const cashSessions: CashCounterSession[] = branches.map((b, i) => ({
    id: `cash-${i + 1}`,
    branchId: b.id,
    cashierName: 'Lakshmi Narayanan',
    date: isoDaysAgo(0),
    openingCash: 25000 + i * 5000,
    cashCollections: 14500 + i * 3200,
    driverAdvancesIssued: 10000,
    driverAdvancesReturned: 1400,
    cashExpenses: 3200,
    cashVendorPayments: 0,
    codCashHeld: i === 0 ? 6300 : 0,
    expectedClosing: 25000 + i * 5000 + 14500 + i * 3200 - 10000 + 1400 - 3200,
    status: 'open',
    notes: 'Active daily cash counter (Demo).',
  }))

  // 28. Consolidations (4)
  const consolidations: Consolidation[] = [
    {
      id: 'con-1',
      consolidationNo: 'POEAGE-CON-0001',
      originHubId: 'hub-erd',
      destinationHubId: 'hub-maa',
      shipmentIds: ['shp-125', 'shp-1', 'shp-2'],
      totalWeightKg: 1420,
      totalVolumeM3: 8.6,
      routeId: 'rt-1',
      plannedDispatchDate: isoDaysAhead(1),
      coordinator: 'Vignesh Kumar',
      status: 'ready',
    },
    {
      id: 'con-2',
      consolidationNo: 'POEAGE-CON-0002',
      originHubId: 'hub-cbe',
      destinationHubId: 'hub-maa',
      shipmentIds: ['shp-3', 'shp-4'],
      totalWeightKg: 890,
      totalVolumeM3: 5.2,
      routeId: 'rt-4',
      plannedDispatchDate: isoDaysAhead(2),
      coordinator: 'Priya Venkatesh',
      status: 'awaiting_cargo',
    },
  ]

  // 29. Notifications (10)
  const notifications: AppNotification[] = [
    {
      id: 'not-1', title: 'Flagship Consignment In Transit',
      message: 'POEAGE-SHP-000125 (Sunrise Textile) is in transit on Trip POEAGE-TRP-0048.',
      category: 'tracking', priority: 'high', linkedPath: '/tracking', dedupeKey: 'shp-125-transit', read: false, createdAt: isoDaysAgo(0, 11),
    },
    {
      id: 'not-2', title: 'Vehicle Maintenance Active',
      message: 'POEAGE-VEH-05 & POEAGE-VEH-12 are currently blocked for service.',
      category: 'fleet', priority: 'high', linkedPath: '/maintenance', dedupeKey: 'veh-maint-active', read: false, createdAt: isoDaysAgo(0, 9),
    },
    {
      id: 'not-3', title: 'Vehicle Document Expiry Soon',
      message: '3 vehicle documentation reminders expire within the next 30 days.',
      category: 'fleet', priority: 'medium', linkedPath: '/vehicle-documents', dedupeKey: 'doc-exp-soon', read: false, createdAt: isoDaysAgo(1, 10),
    },
    {
      id: 'not-4', title: 'Pending Driver Trip Settlements',
      message: 'Several completed trips have unresolved driver advances.',
      category: 'finance', priority: 'medium', linkedPath: '/trip-settlements', dedupeKey: 'stl-pending', read: false, createdAt: isoDaysAgo(1, 14),
    },
    {
      id: 'not-5', title: 'Open Shipment Exceptions',
      message: `${exceptions.filter((e) => e.status === 'open').length} shipment exceptions require coordinator review.`,
      category: 'delivery', priority: 'critical', linkedPath: '/exceptions', dedupeKey: 'exc-open', read: false, createdAt: isoDaysAgo(0, 8),
    },
    {
      id: 'not-6', title: 'Overdue Customer Receivables',
      message: `${invoices.filter((i) => i.status === 'overdue').length} demo freight invoices are past due date.`,
      category: 'finance', priority: 'high', linkedPath: '/receivables', dedupeKey: 'inv-overdue', read: false, createdAt: isoDaysAgo(2, 11),
    },
  ]

  // 30. Activity Logs (15)
  const activityLogs: ActivityLog[] = [
    {
      id: 'act-1', timestamp: isoDaysAgo(0, 11), userName: 'M. Murugesan (Driver)', userRole: 'Driver Demo',
      branchId: 'br-erd', action: 'Tracking Checkpoint Recorded', entityType: 'Shipment',
      entityId: 'shp-125', entityRef: 'POEAGE-SHP-000125', newValue: 'In Transit — Salem Corridor',
      notes: 'Local demo tracking update.',
    },
    {
      id: 'act-2', timestamp: isoDaysAgo(1, 6), userName: 'Vignesh Kumar', userRole: 'Dispatch Coordinator',
      branchId: 'br-erd', action: 'Trip Dispatched', entityType: 'TransportTrip',
      entityId: 'trp-48', entityRef: 'POEAGE-TRP-0048', previousValue: 'ready_for_dispatch', newValue: 'in_transit',
      notes: 'Manifest POEAGE-MNF-0048 verified.',
    },
    {
      id: 'act-3', timestamp: isoDaysAgo(2, 17), userName: 'Deepak Natarajan', userRole: 'Hub Manager',
      branchId: 'br-erd', action: 'Cargo Received at Hub', entityType: 'Shipment',
      entityId: 'shp-125', entityRef: 'POEAGE-SHP-000125', newValue: '24 packages stored BAY-A2',
    },
    {
      id: 'act-4', timestamp: isoDaysAgo(2, 10), userName: 'Ananya Raj', userRole: 'Booking Executive',
      branchId: 'br-erd', action: 'Shipment Booking Created', entityType: 'Shipment',
      entityId: 'shp-125', entityRef: 'POEAGE-SHP-000125', newValue: 'LR POEAGE-LR-000125',
    },
  ]

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(DEFAULT_APP_SETTINGS)
    await db.branches.bulkPut(branches)
    await db.hubs.bulkPut(hubs)
    await db.staff.bulkPut(staff)
    await db.serviceTypes.bulkPut(serviceTypes)
    await db.customers.bulkPut(customers)
    await db.rateCards.bulkPut(rateCards)
    await db.enquiries.bulkPut(enquiries)
    await db.quotations.bulkPut(quotations)
    await db.vendors.bulkPut(vendors)
    await db.vehicles.bulkPut(vehicles)
    await db.drivers.bulkPut(drivers)
    await db.routes.bulkPut(routes)
    await db.trips.bulkPut(trips)
    await db.shipments.bulkPut(shipments)
    await db.packages.bulkPut(packages)
    await db.trackingEvents.bulkPut(trackingEvents)
    await db.custodyEvents.bulkPut(custodyEvents)
    await db.manifests.bulkPut(manifests)
    await db.pickupRequests.bulkPut(pickupRequests)
    await db.cargoReceipts.bulkPut(cargoReceipts)
    await db.deliveries.bulkPut(deliveries)
    await db.pods.bulkPut(pods)
    await db.fuelRecords.bulkPut(fuelRecords)
    await db.maintenanceRecords.bulkPut(maintenanceRecords)
    await db.vehicleDocuments.bulkPut(vehicleDocuments)
    await db.driverAdvances.bulkPut(driverAdvances)
    await db.tripExpenses.bulkPut(tripExpenses)
    await db.tripSettlements.bulkPut(tripSettlements)
    await db.hubTransfers.bulkPut(hubTransfers)
    await db.exceptions.bulkPut(exceptions)
    await db.returns.bulkPut(returns)
    await db.codRecords.bulkPut(codRecords)
    await db.workOrders.bulkPut(workOrders)
    await db.vendorInvoices.bulkPut(vendorInvoices)
    await db.vendorPayments.bulkPut(vendorPayments)
    await db.invoices.bulkPut(invoices)
    await db.customerPayments.bulkPut(customerPayments)
    await db.companyExpenses.bulkPut(companyExpenses)
    await db.cashSessions.bulkPut(cashSessions)
    await db.consolidations.bulkPut(consolidations)
    await db.notifications.bulkPut(notifications)
    await db.activityLogs.bulkPut(activityLogs)
  })
}
