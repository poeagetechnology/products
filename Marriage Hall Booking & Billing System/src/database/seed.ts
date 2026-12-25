import { addDays, format, subDays } from 'date-fns';
import { db } from './db';
import { newId } from '@/utils/format';
import { buildDefaultMilestones } from '@/domain/calculations';
import type {
  Branch,
  Hall,
  Facility,
  BookingPackage,
  HallTariff,
  SpecialDate,
  Customer,
  Enquiry,
  FollowUp,
  Quotation,
  Booking,
  BookingHold,
  BookingAgreement,
  BookingReschedule,
  BookingCancellation,
  BookingPaymentMilestone,
  GuestRoom,
  RoomReservation,
  GuestGroup,
  ParkingArea,
  FunctionChecklistItem,
  DecorationAssignment,
  CateringArrangement,
  ServiceCatalogueItem,
  BookingService,
  Equipment,
  EquipmentAllocation,
  KitchenConsumable,
  UtilityMeter,
  UtilityReading,
  MaintenanceRecord,
  HousekeepingTask,
  Vendor,
  VendorBooking,
  PurchaseOrder,
  Employee,
  DutyAssignment,
  AttendanceRecord,
  StaffPayment,
  Invoice,
  CustomerPayment,
  SecurityDeposit,
  RefundRecord,
  Expense,
  VendorBill,
  VendorPayment,
  HandoverRecord,
  CheckoutRecord,
  DocumentRecord,
  NotificationItem,
  ActivityLog,
  FunctionCategory,
  BookingSession,
  BookingStatus,
  PaymentMethod,
} from '@/types/models';

const nowISO = () => new Date().toISOString();
const dayStr = (offset: number) => format(addDays(new Date(), offset), 'yyyy-MM-dd');
const pad = (n: number, len = 4) => String(n).padStart(len, '0');
const meta = (branchId: string, status = 'Active') => {
  const t = nowISO();
  return { branchId, status, createdAt: t, updatedAt: t, createdBy: 'Demo Seed', updatedBy: 'Demo Seed', archivedAt: null };
};

export async function seedDatabaseIfEmpty(force = false): Promise<void> {
  const existingBranches = await db.branches.count();
  if (!force && existingBranches > 0) return;

  const today = new Date();
  const yr = today.getFullYear();

  // 1. Settings
  await db.settings.put({
    id: 'default',
    businessName: 'Poeage Marriage Hall & Convention Group',
    address: '108 Perundurai Main Road, Erode, Tamil Nadu 638011',
    phone: 'XXXXX-48210',
    email: 'admin@poeagehalls.example.com',
    website: 'https://poeagetechnology.com',
    taxRef: '33AAACL0000A1Z5 (Demo)',
    defaultTaxPercent: 18,
    defaultSetupBufferMinutes: 180,
    defaultCleaningBufferMinutes: 120,
    holdExpiryHours: 48,
    defaultAdvancePercent: 25,
    defaultDepositPaise: 2500000, // ₹25,000
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    updatedAt: nowISO(),
  });

  // 2. Branches (5 fictional locations in Tamil Nadu)
  const branchData = [
    { name: 'Poeage Erode Main Campus', city: 'Erode', addr: '108 Perundurai Road, Erode', mgr: 'Suresh Kumar' },
    { name: 'Poeage Coimbatore Grand', city: 'Coimbatore', addr: '42 Avinashi Road, Peelamedu, Coimbatore', mgr: 'Lakshmi Narayanan' },
    { name: 'Poeage Tiruppur Royal', city: 'Tiruppur', addr: '19 Kangayam Road, Tiruppur', mgr: 'Ramesh Babu' },
    { name: 'Poeage Salem Heritage', city: 'Salem', addr: '77 Omalur Main Road, Salem', mgr: 'Kavitha Devi' },
    { name: 'Poeage Namakkal Convention', city: 'Namakkal', addr: '15 Trichy Road, Namakkal', mgr: 'Vijay Anand' },
  ];
  const branches: Branch[] = branchData.map((b, i) => ({
    ...meta('', 'Active'),
    id: newId(),
    refNo: `BRN-${pad(i + 1)}`,
    branchId: '',
    name: b.name,
    city: b.city,
    state: 'Tamil Nadu',
    address: b.addr,
    phone: `XXXXX-${1100 + i * 111}`,
    email: `${b.city.toLowerCase()}@poeagehalls.example.com`,
    managerName: b.mgr,
    status: 'Active',
  }));
  branches.forEach((b) => { b.branchId = b.id; });

  // 3. Halls (6 fictional marriage halls)
  const hallSpecs = [
    { name: 'Poeage Grand Mahal', br: 0, cat: 'Kalyana Mandapam', seat: 1200, dine: 450, rooms: 12, park: 180, rent: 14500000, area: 24000, stage: '40 x 24 ft' },
    { name: 'Poeage Royal Convention Hall', br: 1, cat: 'Convention Centre', seat: 1800, dine: 650, rooms: 10, park: 260, rent: 21000000, area: 34000, stage: '50 x 26 ft' },
    { name: 'Poeage Heritage Mandapam', br: 0, cat: 'Traditional Mandapam', seat: 700, dine: 280, rooms: 6, park: 90, rent: 8500000, area: 14500, stage: '32 x 20 ft' },
    { name: 'Poeage Celebration Hall', br: 2, cat: 'Banquet Hall', seat: 550, dine: 220, rooms: 5, park: 80, rent: 6800000, area: 11200, stage: '28 x 18 ft' },
    { name: 'Poeage Signature Banquet', br: 3, cat: 'Multipurpose Hall', seat: 850, dine: 340, rooms: 5, park: 120, rent: 9800000, area: 17500, stage: '36 x 20 ft' },
    { name: 'Poeage Emerald Function Hall', br: 4, cat: 'Reception Venue', seat: 650, dine: 260, rooms: 4, park: 100, rent: 7600000, area: 13000, stage: '30 x 18 ft' },
  ];
  const halls: Hall[] = hallSpecs.map((h, i) => ({
    ...meta(branches[h.br].id, 'Active'),
    id: newId(),
    refNo: `HAL-${pad(i + 1)}`,
    name: h.name,
    category: h.cat,
    location: `${branches[h.br].city}, Tamil Nadu`,
    floorAreaSqFt: h.area,
    seatingCapacity: h.seat,
    diningCapacity: h.dine,
    floatingCapacity: Math.round(h.seat * 1.4),
    guestRoomCount: h.rooms,
    dressingRoomCount: 2,
    kitchenAvailable: true,
    stageDimensions: h.stage,
    airConditioned: true,
    generatorAvailable: true,
    parkingCapacity: h.park,
    liftAvailable: i !== 3,
    accessible: true,
    soundSystem: true,
    furnitureIncluded: true,
    openingTime: '06:00',
    closingTime: '23:00',
    setupBufferMinutes: 180,
    cleaningBufferMinutes: 120,
    baseRentalPaise: h.rent,
    extraHourRatePaise: 750000,
    description: `Premier air-conditioned ${h.cat.toLowerCase()} in ${branches[h.br].city} (fictional demonstration venue; capacities are operational estimates).`,
    status: 'Active',
  }));

  // 4. Facilities (30 — 5 per hall)
  const facTemplates = [
    { name: 'Main Wedding Hall', cat: 'Main Wedding Hall', usage: 'Exclusive' as const, charge: 0 },
    { name: 'Dining Hall', cat: 'Dining Hall', usage: 'Exclusive' as const, charge: 0 },
    { name: 'Commercial Kitchen', cat: 'Kitchen', usage: 'Exclusive' as const, charge: 1200000 },
    { name: 'Bridal & Groom Suites', cat: 'Bridal Dressing Room', usage: 'Exclusive' as const, charge: 0 },
    { name: 'Visitor Parking Area', cat: 'Parking Area', usage: 'Shared' as const, charge: 0 },
  ];
  const facilities: Facility[] = [];
  halls.forEach((h) => {
    facTemplates.forEach((ft) => {
      facilities.push({
        ...meta(h.branchId, 'Available'),
        id: newId(),
        refNo: `FAC-${pad(facilities.length + 1)}`,
        hallId: h.id,
        name: `${h.name} — ${ft.name}`,
        category: ft.cat,
        usageType: ft.usage,
        capacity: ft.cat === 'Parking Area' ? h.parkingCapacity : ft.cat === 'Dining Hall' ? h.diningCapacity : h.seatingCapacity,
        includedInBase: ft.charge === 0,
        additionalChargePaise: ft.charge,
        setupBufferMinutes: ft.cat === 'Main Wedding Hall' ? 180 : 60,
        cleaningBufferMinutes: ft.cat === 'Dining Hall' ? 120 : 60,
        condition: 'Good',
        status: 'Available',
      });
    });
  });

  // 5. Guest Rooms (42 across 6 halls)
  const roomCategories: GuestRoom['category'][] = [
    'Bridal Suite',
    'Groom Suite',
    'Deluxe Guest Room',
    'Standard AC Room',
    'Standard Non-AC Room',
    'Family Room',
  ];
  const guestRooms: GuestRoom[] = [];
  halls.forEach((h, hi) => {
    for (let r = 0; r < h.guestRoomCount; r++) {
      const cat = r === 0 ? 'Bridal Suite' : r === 1 ? 'Groom Suite' : roomCategories[(r + hi) % roomCategories.length];
      guestRooms.push({
        ...meta(h.branchId, 'Available'),
        id: newId(),
        refNo: `ROM-${pad(guestRooms.length + 1)}`,
        hallId: h.id,
        roomNumber: `${hi + 1}${pad(r + 1, 2)}`,
        name: `${cat} ${hi + 1}${pad(r + 1, 2)}`,
        floor: r < 4 ? 'First Floor' : 'Second Floor',
        category: cat,
        bedCapacity: cat === 'Family Room' ? 4 : 2,
        maxOccupancy: cat === 'Family Room' ? 6 : 3,
        airConditioned: cat !== 'Standard Non-AC Room',
        defaultRatePaise: cat.includes('Suite') ? 550000 : cat === 'Deluxe Guest Room' ? 380000 : cat === 'Family Room' ? 480000 : cat === 'Standard AC Room' ? 280000 : 160000,
        extraBedRatePaise: 60000,
        cleaningBufferMinutes: 60,
        status: 'Available',
      });
    }
  });

  // 6. Booking Packages (12)
  const pkgTemplates: Array<{ name: string; session: BookingSession; hrs: number; rooms: number; price: number; cats: FunctionCategory[] }> = [
    { name: 'Traditional Muhurtham Package', session: 'Morning Session', hrs: 8, rooms: 2, price: 5500000, cats: ['Muhurtham', 'Wedding'] },
    { name: 'Grand Wedding Package', session: 'Full Day', hrs: 16, rooms: 4, price: 14500000, cats: ['Wedding'] },
    { name: 'Premium Wedding & Reception Package', session: 'Multi-Day', hrs: 30, rooms: 8, price: 22500000, cats: ['Wedding', 'Wedding Reception'] },
    { name: 'Engagement Celebration Package', session: 'Half Day', hrs: 6, rooms: 2, price: 3500000, cats: ['Engagement'] },
    { name: 'Reception Evening Package', session: 'Evening Session', hrs: 8, rooms: 2, price: 7500000, cats: ['Wedding Reception'] },
    { name: 'Family Function Package', session: 'Half Day', hrs: 6, rooms: 1, price: 2800000, cats: ['Family Gathering', 'Naming Ceremony', 'Seemantham'] },
    { name: 'Corporate Function Package', session: 'Full Day', hrs: 10, rooms: 0, price: 4500000, cats: ['Corporate Function', 'Educational Event'] },
    { name: 'Birthday Grand Package', session: 'Evening Session', hrs: 6, rooms: 1, price: 3200000, cats: ['Birthday Celebration'] },
    { name: 'Silver Jubilee Anniversary Package', session: 'Evening Session', hrs: 7, rooms: 2, price: 5200000, cats: ['Anniversary'] },
    { name: 'Ayush Homam Morning Package', session: 'Morning Session', hrs: 6, rooms: 2, price: 4200000, cats: ['Ayush Homam', 'Religious Function'] },
    { name: 'Community Convention Package', session: 'Full Day', hrs: 12, rooms: 2, price: 8800000, cats: ['Community Event', 'Exhibition'] },
    { name: 'Royal Destination Wedding Package', session: 'Multi-Day', hrs: 36, rooms: 10, price: 32000000, cats: ['Wedding', 'Wedding Reception'] },
  ];
  const bookingPackages: BookingPackage[] = pkgTemplates.map((p, i) => ({
    ...meta(branches[0].id, 'Active'),
    id: newId(),
    refNo: `PKG-${pad(i + 1)}`,
    name: p.name,
    applicableHallIds: halls.map((h) => h.id),
    functionCategories: p.cats,
    sessionType: p.session,
    includedHours: p.hrs,
    includedFacilityNames: ['Main Wedding Hall', 'Dining Hall', 'Bridal & Groom Suites'],
    includedServices: ['Standard Furniture', 'Basic Housekeeping', 'Air-Conditioning', 'Stage Lighting'],
    includedGuestRooms: p.rooms,
    basePricePaise: p.price,
    extraHourRatePaise: 750000,
    taxPercent: 18,
    terms: 'Illustrative demonstration package rates. Extra hours billed at configured hourly rate.',
    status: 'Active',
  }));

  // 7. Tariffs (18)
  const hallTariffs: HallTariff[] = [];
  halls.forEach((h) => {
    (['Full Day', 'Morning Session', 'Evening Session'] as BookingSession[]).forEach((session, si) => {
      hallTariffs.push({
        ...meta(h.branchId, 'Active'),
        id: newId(),
        refNo: `TRF-${pad(hallTariffs.length + 1)}`,
        hallId: h.id,
        name: `${h.name} — ${session}`,
        tariffType: `${session} Rental`,
        effectiveFrom: dayStr(-180),
        effectiveTo: dayStr(365),
        applicableDays: si === 0 ? 'All' : 'Weekend',
        sessionType: session,
        baseRentalPaise: Math.round(h.baseRentalPaise * (session === 'Full Day' ? 1 : 0.65)),
        extraHourRatePaise: h.extraHourRatePaise,
        minHours: session === 'Full Day' ? 12 : 6,
        maxHours: session === 'Full Day' ? 18 : 8,
        taxPercent: 18,
        priority: si === 0 ? 10 : 20,
        status: 'Active',
      });
    });
  });

  // 8. Special Dates (24 manually configured demo dates)
  const specialDates: SpecialDate[] = Array.from({ length: 24 }).map((_, i) => {
    const offset = -20 + i * 5;
    const isMuh = i % 3 === 0;
    return {
      ...meta(branches[0].id, 'Active'),
      id: newId(),
      refNo: `SPD-${pad(i + 1)}`,
      date: dayStr(offset),
      category: isMuh ? 'Owner-Configured Muhurtham Date' : i % 4 === 1 ? 'High-Demand Date' : 'Wedding Season',
      label: isMuh ? `Demo Muhurtham Date #${i + 1}` : i % 4 === 1 ? `Peak Weekend #${i + 1}` : `Season Date #${i + 1}`,
      hallIds: [],
      pricingMultiplier: isMuh ? 1.25 : 1.15,
      demandLevel: isMuh ? 'Very High' : 'High',
      notes: 'Fictional manually configured demonstration date (not authoritative calendar guidance).',
      status: 'Active',
    };
  });

  // 9. Customers (60 fictional customers)
  const firstNames = ['Aravind', 'Meena', 'Karthik', 'Dharani', 'Priya', 'Santhosh', 'Vigneshwaran', 'Revathi', 'Prakash', 'Nandhini', 'Senthil', 'Anitha', 'Saravanan', 'Divya', 'Balaji'];
  const lastNames = ['Kumar', 'Rajendran', 'Murugan', 'Selvam', 'Mohan', 'Krishnan', 'Suresh', 'Anand', 'Ramesh', 'Sundaram', 'Subramanian', 'Natrajan'];
  const cities = ['Erode', 'Coimbatore', 'Tiruppur', 'Salem', 'Namakkal'];
  const custTypes: Customer['type'][] = ['Individual', 'Family', 'Business', 'Institution', 'Wedding Planner', 'Event Organizer'];
  const customers: Customer[] = Array.from({ length: 60 }).map((_, i) => {
    const fn = firstNames[i % firstNames.length];
    const ln = lastNames[i % lastNames.length];
    const city = cities[i % cities.length];
    const br = branches[i % branches.length];
    const name = i === 12 ? 'Kongu Business Association' : i === 18 ? 'Aarohan Events Pvt Ltd' : `${fn} ${ln}`;
    return {
      ...meta(br.id, 'Active'),
      id: newId(),
      refNo: `CUS-${pad(i + 1)}`,
      name,
      type: i === 12 ? 'Institution' : i === 18 ? 'Business' : custTypes[i % custTypes.length],
      contactPerson: `${fn} ${ln}`,
      phone: `XXXXX-${2000 + i * 17}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${i}@example.com`,
      address: `${12 + i} Gandhi Nagar, ${city}`,
      city,
      state: 'Tamil Nadu',
      postalCode: `6380${pad(i % 99, 2)}`,
      preferredMethod: i % 3 === 0 ? 'Phone' : i % 3 === 1 ? 'In Person' : 'Email',
      status: 'Active',
    };
  });

  // 10. Employees (30 fictional staff)
  const depts = ['Management', 'Booking & Sales', 'Reception', 'Finance', 'Operations', 'Housekeeping', 'Maintenance', 'Security'];
  const desigs = ['Hall Manager', 'Booking Executive', 'Receptionist', 'Accountant', 'Operations Coordinator', 'Housekeeping Supervisor', 'Electrician', 'Parking Supervisor'];
  const employees: Employee[] = Array.from({ length: 30 }).map((_, i) => {
    const h = halls[i % halls.length];
    return {
      ...meta(h.branchId, 'Active'),
      id: newId(),
      refNo: `EMP-${pad(i + 1)}`,
      name: `${firstNames[(i + 3) % firstNames.length]} ${lastNames[(i + 5) % lastNames.length]}`,
      department: depts[i % depts.length],
      designation: desigs[i % desigs.length],
      hallId: h.id,
      phone: `XXXXX-${5000 + i * 23}`,
      joiningDate: dayStr(-400 + i * 10),
      employmentType: i % 5 === 0 ? 'Contract' : 'Full-Time',
      defaultShift: i % 3 === 0 ? 'Morning' : i % 3 === 1 ? 'Full Day' : 'Evening',
      dailyRatePaise: (650 + (i % 6) * 200) * 100,
      status: i === 27 ? 'On Leave' : 'Active',
    };
  });

  // 11. Vendors (30 fictional vendors)
  const vendorCats = ['Catering', 'Decoration', 'Flower Suppliers', 'Audio and Lighting', 'Photography', 'Furniture Rental', 'Generator Rental', 'Security Services', 'Housekeeping Services', 'Electrical Maintenance'];
  const vendors: Vendor[] = Array.from({ length: 30 }).map((_, i) => {
    const cat = vendorCats[i % vendorCats.length];
    const city = cities[i % cities.length];
    return {
      ...meta(branches[i % branches.length].id, 'Active'),
      id: newId(),
      refNo: `VDR-${pad(i + 1)}`,
      name: `Sri ${lastNames[i % lastNames.length]} ${cat.split(' ')[0]} Works`,
      category: cat,
      city,
      contactPerson: `${firstNames[(i + 2) % firstNames.length]} ${lastNames[i % lastNames.length]}`,
      phone: `XXXXX-${7000 + i * 19}`,
      email: `vendor${i + 1}@example.com`,
      address: `${25 + i} Market Street, ${city}`,
      paymentTerms: 'Net 15 Days (Demo)',
      rating: 4 + (i % 2) * 0.5,
      totalBilledPaise: 0,
      outstandingPaise: 0,
      status: 'Active',
    };
  });

  // 12. Service Catalogue (16)
  const svcList: Array<{ name: string; cat: string; unit: ServiceCatalogueItem['billingUnit']; rate: number }> = [
    { name: 'Air-Conditioning Extra Usage', cat: 'Utilities', unit: 'Per Hour', rate: 350000 },
    { name: 'Additional Hall Hour', cat: 'Rental', unit: 'Per Hour', rate: 750000 },
    { name: 'Extra Guest Room', cat: 'Accommodation', unit: 'Per Room', rate: 280000 },
    { name: 'Extra Bed Mattress', cat: 'Accommodation', unit: 'Per Unit', rate: 60000 },
    { name: 'Diesel Generator Backup', cat: 'Utilities', unit: 'Per Hour', rate: 220000 },
    { name: 'Additional Cushioned Chairs', cat: 'Furniture', unit: 'Per Unit', rate: 3500 },
    { name: 'Round Dining Tables', cat: 'Furniture', unit: 'Per Unit', rate: 35000 },
    { name: 'Stage LED Screen Wall', cat: 'Audio & Visual', unit: 'Per Session', rate: 2800000 },
    { name: 'HD Projector & Screen', cat: 'Audio & Visual', unit: 'Per Session', rate: 650000 },
    { name: 'Floral Entrance Arch', cat: 'Decoration', unit: 'Fixed Charge', rate: 1800000 },
    { name: 'Extra Housekeeping Crew', cat: 'Housekeeping', unit: 'Per Session', rate: 450000 },
    { name: 'Valet Parking Assistants', cat: 'Parking', unit: 'Per Session', rate: 600000 },
    { name: 'Security Coordination Staff', cat: 'Security', unit: 'Per Session', rate: 500000 },
    { name: 'Mineral Water Dispensers', cat: 'Dining', unit: 'Per Unit', rate: 120000 },
    { name: 'Kitchen Gas Cylinder Setup', cat: 'Kitchen', unit: 'Per Unit', rate: 210000 },
    { name: 'Sound System Upgrade', cat: 'Audio & Visual', unit: 'Per Session', rate: 1200000 },
  ];
  const serviceCatalogue: ServiceCatalogueItem[] = svcList.map((s, i) => ({
    ...meta(branches[0].id, 'Active'),
    id: newId(),
    refNo: `SVC-${pad(i + 1)}`,
    name: s.name,
    category: s.cat,
    billingUnit: s.unit,
    defaultRatePaise: s.rate,
    taxPercent: 18,
    status: 'Active',
  }));

  // 13. Bookings (60 non-overlapping across 6 halls — 10 dates each)
  const funcNames = [
    'Aravind & Dharani Wedding',
    'Senthil & Priya Reception',
    'Kumar Family Engagement',
    'Meena Family Celebration',
    'Kongu Business Association Annual Meet',
    'Aarohan Corporate Awards Function',
    'Karthik & Divya Muhurtham',
    'Prakash Family Anniversary',
    'Traditional Naming Ceremony',
    'Educational Institution Felicitation',
  ];
  const funcCats: FunctionCategory[] = [
    'Wedding',
    'Wedding Reception',
    'Engagement',
    'Family Gathering',
    'Corporate Function',
    'Corporate Function',
    'Muhurtham',
    'Anniversary',
    'Naming Ceremony',
    'Educational Event',
  ];
  // Strictly distinct date offsets per hall so zero confirmed booking overlaps ever occur
  const dateOffsets = [-65, -45, -28, -14, -5, 0, 4, 11, 21, 35];
  const bookings: Booking[] = [];
  const bookingPaymentMilestones: BookingPaymentMilestone[] = [];
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  const securityDeposits: SecurityDeposit[] = [];
  const bookingAgreements: BookingAgreement[] = [];
  const roomReservations: RoomReservation[] = [];
  const guestGroups: GuestGroup[] = [];
  const functionChecklists: FunctionChecklistItem[] = [];
  const decorationAssignments: DecorationAssignment[] = [];
  const cateringArrangements: CateringArrangement[] = [];
  const bookingServices: BookingService[] = [];
  const handoverRecords: HandoverRecord[] = [];
  const checkoutRecords: CheckoutRecord[] = [];
  const paymentMethods: PaymentMethod[] = ['UPI Recorded', 'Bank Transfer Recorded', 'Cash Recorded', 'Card Payment Recorded'];

  halls.forEach((h, hi) => {
    dateOffsets.forEach((baseOffset, di) => {
      const offset = baseOffset + (hi % 3 === 0 ? 0 : hi % 3 === 1 ? 1 : 2) * (baseOffset === 0 ? 0 : 1);
      const fDate = dayStr(offset);
      const cust = customers[(hi * 10 + di) % customers.length];
      const pkg = bookingPackages[(hi + di) % bookingPackages.length];
      const status: BookingStatus =
        offset < -10
          ? di === 0 && hi === 5
            ? 'Cancelled'
            : 'Completed'
          : offset < 0
            ? 'Checked Out'
            : offset === 0
              ? 'Function in Progress'
              : offset <= 5
                ? 'Ready for Handover'
                : di === 9 && hi % 2 === 0
                  ? 'Tentative Hold'
                  : 'Confirmed';
      const basePaise = pkg.basePricePaise;
      const servicesPaise = di % 2 === 0 ? 1800000 : 850000;
      const discountPaise = di % 3 === 0 ? 500000 : 0;
      const taxable = basePaise + servicesPaise - discountPaise;
      const taxPaise = Math.round(taxable * 0.18);
      const totalPaise = taxable + taxPaise;
      const reqAdv = Math.round(totalPaise * 0.25);
      const reqDep = 2500000;
      const paidRatio =
        status === 'Completed'
          ? 1
          : status === 'Checked Out'
            ? 0.85
            : status === 'Function in Progress'
              ? 0.9
              : status === 'Ready for Handover'
                ? 0.75
                : status === 'Confirmed'
                  ? 0.4
                  : status === 'Cancelled'
                    ? 0.25
                    : 0;
      const paidPaise = Math.round(totalPaise * paidRatio);
      const balancePaise = Math.max(0, totalPaise - paidPaise);
      const pStatus =
        status === 'Cancelled'
          ? 'Refunded'
          : paidPaise >= totalPaise
            ? 'Paid'
            : paidPaise > 0
              ? 'Partially Paid'
              : 'Unpaid';
      const readiness =
        status === 'Completed' || status === 'Checked Out' || status === 'Function in Progress'
          ? 100
          : status === 'Ready for Handover'
            ? 92
            : 55 + (di % 4) * 10;

      const bId = newId();
      const bRef = `BKG-${yr}-${pad(bookings.length + 1)}`;
      const booking: Booking = {
        ...meta(h.branchId, status),
        id: bId,
        refNo: bRef,
        customerId: cust.id,
        customerName: cust.name,
        hallId: h.id,
        packageId: pkg.id,
        packageName: pkg.name,
        functionName: funcNames[di % funcNames.length],
        functionType: funcCats[di % funcCats.length],
        brideName: di % 3 === 0 ? 'Dharani' : undefined,
        groomName: di % 3 === 0 ? 'Aravind' : undefined,
        session: pkg.sessionType,
        functionDate: fDate,
        setupStart: `${fDate}T06:00:00`,
        handoverAt: `${fDate}T08:00:00`,
        functionStart: `${fDate}T09:00:00`,
        functionEnd: `${fDate}T21:00:00`,
        checkoutAt: `${fDate}T22:00:00`,
        cleaningEnd: `${fDate}T23:55:00`,
        expectedGuests: 300 + di * 55,
        assignedManager: employees[hi % employees.length].name,
        rentalAmountPaise: 0, // Included in package — never double-counted
        packageAmountPaise: basePaise,
        servicesAmountPaise: servicesPaise,
        extraHoursPaise: 0,
        discountPaise,
        taxPercent: 18,
        taxAmountPaise: taxPaise,
        totalPaise,
        requiredAdvancePaise: reqAdv,
        requiredDepositPaise: reqDep,
        recordedAdvancePaise: Math.min(paidPaise, reqAdv),
        paidAmountPaise: paidPaise,
        balancePaise,
        paymentStatus: pStatus,
        readinessScore: readiness,
        notes: 'Fictional demonstration booking record.',
        status,
        version: 1,
      };
      bookings.push(booking);

      // Milestones (4 per booking on first 25 bookings = 100)
      if (bookings.length <= 25) {
        const ms = buildDefaultMilestones(totalPaise);
        let remPaid = paidPaise;
        ms.forEach((m, mi) => {
          const allocated = Math.min(remPaid, m.amountPaise);
          remPaid -= allocated;
          bookingPaymentMilestones.push({
            ...meta(h.branchId, allocated >= m.amountPaise ? 'Fulfilled' : allocated > 0 ? 'Partially Fulfilled' : offset < 0 ? 'Overdue' : 'Pending'),
            id: newId(),
            refNo: `MLS-${yr}-${pad(bookingPaymentMilestones.length + 1)}`,
            bookingId: bId,
            name: m.name,
            percent: m.percent,
            amountPaise: m.amountPaise,
            dueDate: dayStr(offset - (3 - mi) * 7),
            paidPaise: allocated,
            balancePaise: m.amountPaise - allocated,
            status: allocated >= m.amountPaise ? 'Fulfilled' : allocated > 0 ? 'Partially Fulfilled' : offset < 0 ? 'Overdue' : 'Pending',
          });
        });
      }

      // Invoices (non-draft/non-tentative)
      if (status !== 'Tentative Hold' && status !== 'Cancelled') {
        const invId = newId();
        const invStatus: Invoice['status'] =
          paidPaise >= totalPaise ? 'Paid' : paidPaise > 0 ? (offset < -3 ? 'Overdue' : 'Partially Paid') : 'Issued';
        invoices.push({
          ...meta(h.branchId, invStatus),
          id: invId,
          refNo: `INV-${yr}-${pad(invoices.length + 1)}`,
          bookingId: bId,
          customerId: cust.id,
          customerName: cust.name,
          hallId: h.id,
          invoiceType: status === 'Completed' ? 'Final Function Invoice' : 'Package Invoice',
          issueDate: dayStr(Math.min(offset, -1)),
          dueDate: dayStr(offset + 2),
          lineItems: [
            { description: `${pkg.name} (includes hall & base facilities)`, qty: 1, ratePaise: basePaise, amountPaise: basePaise, sourceRef: pkg.refNo },
            { description: 'Additional Event Services & Setup', qty: 1, ratePaise: servicesPaise, amountPaise: servicesPaise, sourceRef: `${bRef}-SVC` },
          ],
          subtotalPaise: basePaise + servicesPaise,
          discountPaise,
          taxPercent: 18,
          taxAmountPaise: taxPaise,
          totalPaise,
          paidPaise,
          balancePaise,
          status: invStatus,
        });

        // Customer Payment record
        if (paidPaise > 0) {
          customerPayments.push({
            ...meta(h.branchId, 'Fully Allocated'),
            id: newId(),
            refNo: `PMT-${yr}-${pad(customerPayments.length + 1)}`,
            customerId: cust.id,
            customerName: cust.name,
            bookingId: bId,
            invoiceId: invId,
            paymentType: di % 2 === 0 ? 'Advance' : 'Invoice Payment',
            paymentDate: dayStr(Math.min(offset - 1, -1)),
            amountPaise: paidPaise,
            allocatedPaise: paidPaise,
            method: paymentMethods[(hi + di) % paymentMethods.length],
            txRef: `DEMO-TX-${yr}-${pad(customerPayments.length + 1)}`,
            receivedBy: employees[hi % employees.length].name,
            purpose: di % 2 === 0 ? 'Booking Advance & Milestone' : 'Invoice Settlement',
            status: 'Fully Allocated',
          });
        }
      }

      // Security Deposit (held separately from revenue!)
      if (di < 8 && status !== 'Tentative Hold') {
        const depRefunded = status === 'Completed' ? reqDep : 0;
        const depStatus: SecurityDeposit['status'] = status === 'Completed' ? 'Refunded' : status === 'Checked Out' ? 'Inspection Pending' : 'Held';
        securityDeposits.push({
          ...meta(h.branchId, depStatus),
          id: newId(),
          refNo: `DEP-${yr}-${pad(securityDeposits.length + 1)}`,
          bookingId: bId,
          customerId: cust.id,
          customerName: cust.name,
          requiredPaise: reqDep,
          receivedPaise: reqDep,
          deductionsPaise: 0,
          refundedPaise: depRefunded,
          balancePaise: reqDep - depRefunded,
          receiptDate: dayStr(Math.min(offset - 2, -2)),
          method: 'UPI Recorded',
          purpose: 'Refundable Hall & Equipment Security Deposit',
          status: depStatus,
        });
      }

      // Booking Agreement
      if (di < 7) {
        bookingAgreements.push({
          ...meta(h.branchId, status === 'Completed' ? 'Completed' : 'Active'),
          id: newId(),
          refNo: `AGR-${yr}-${pad(bookingAgreements.length + 1)}`,
          bookingId: bId,
          customerName: cust.name,
          hallName: h.name,
          functionDate: fDate,
          version: 1,
          totalPaise,
          advanceRequiredPaise: reqAdv,
          depositRequiredPaise: reqDep,
          cancellationTerms: 'Demo policy: >30 days 10% fee; 15-30 days 25% fee; <15 days 50% fee.',
          handoverTerms: 'Handover 2 hours prior to function. Checkout inspection mandatory.',
          status: status === 'Completed' ? 'Completed' : 'Active',
        });
      }

      // Room Reservations (non-overlapping with hall dates)
      const hallRooms = guestRooms.filter((r) => r.hallId === h.id);
      if (hallRooms.length > 0 && di < 8) {
        const room = hallRooms[di % hallRooms.length];
        roomReservations.push({
          ...meta(h.branchId, status === 'Completed' ? 'Checked Out' : status === 'Function in Progress' ? 'Checked In' : 'Reserved'),
          id: newId(),
          refNo: `RRS-${yr}-${pad(roomReservations.length + 1)}`,
          bookingId: bId,
          roomId: room.id,
          guestGroupName: `${cust.name} — Family`,
          occupants: 2,
          checkIn: `${fDate}T08:00:00`,
          checkOut: `${fDate}T22:00:00`,
          includedInPackage: di % 2 === 0,
          ratePaise: room.defaultRatePaise,
          extraBedCount: 0,
          extraChargesPaise: 0,
          status: status === 'Completed' ? 'Checked Out' : status === 'Function in Progress' ? 'Checked In' : 'Reserved',
        });
      }

      // Guest Group
      guestGroups.push({
        ...meta(h.branchId, offset < 0 ? 'Departed' : offset === 0 ? 'Arrived' : 'Planned'),
        id: newId(),
        refNo: `GRP-${pad(guestGroups.length + 1)}`,
        bookingId: bId,
        groupName: di % 2 === 0 ? "Bride's Family" : "Groom's Family",
        coordinatorName: cust.contactPerson,
        estimatedGuests: Math.round(booking.expectedGuests * 0.5),
        confirmedGuests: Math.round(booking.expectedGuests * 0.45),
        arrivalSchedule: `${fDate} 08:30 AM`,
        diningArrangement: 'Main Dining Hall Batch 1',
        parkingNeeded: 15 + di * 2,
        status: offset < 0 ? 'Departed' : offset === 0 ? 'Arrived' : 'Planned',
      });

      // Readiness Checklist (3 tasks per booking = 180)
      ['Main Hall Cleaning', 'Stage & Lighting Setup', 'Dining & Kitchen Readiness'].forEach((title, ti) => {
        const done = readiness >= (ti + 1) * 30;
        functionChecklists.push({
          ...meta(h.branchId, done ? 'Completed' : 'Pending'),
          id: newId(),
          refNo: `CHK-${pad(functionChecklists.length + 1)}`,
          bookingId: bId,
          hallId: h.id,
          title,
          category: ti === 0 ? 'Hall Cleaning' : ti === 1 ? 'Stage Preparation' : 'Dining Hall Setup',
          assignedTo: employees[(hi + ti) % employees.length].name,
          dueDate: fDate,
          dueTime: ti === 0 ? '06:30' : '07:30',
          priority: ti === 0 ? 'Critical' : 'High',
          mandatory: true,
          weight: 10,
          status: done ? 'Completed' : 'Pending',
        });
      });

      // Decoration & Catering
      if (di < 8) {
        decorationAssignments.push({
          ...meta(h.branchId, status === 'Completed' ? 'Completed' : 'Approved'),
          id: newId(),
          refNo: `DEC-${pad(decorationAssignments.length + 1)}`,
          bookingId: bId,
          hallId: h.id,
          category: di % 2 === 0 ? 'Traditional Wedding Stage' : 'Floral Decoration',
          designName: di % 2 === 0 ? 'Kanchipuram Gold & Marigold Theme' : 'Classic Jasmine & Rose Arch',
          providerName: vendors[1].name,
          includedInPackage: di % 3 === 0,
          setupDate: fDate,
          quotedPaise: 3200000,
          approvedPaise: 2950000,
          status: status === 'Completed' ? 'Completed' : 'Approved',
        });

        cateringArrangements.push({
          ...meta(h.branchId, status === 'Completed' ? 'Completed' : 'Scheduled'),
          id: newId(),
          refNo: `CAT-${pad(cateringArrangements.length + 1)}`,
          bookingId: bId,
          hallId: h.id,
          model: di % 3 === 0 ? 'In-House Catering' : 'External Caterer',
          catererName: vendors[0].name,
          mealType: di % 2 === 0 ? 'Traditional Wedding Feast' : 'Dinner',
          serviceDate: fDate,
          expectedPlates: booking.expectedGuests,
          confirmedPlates: Math.round(booking.expectedGuests * 0.95),
          perPlateRatePaise: 35000,
          fixedFeePaise: 0,
          includedInPackage: false,
          totalBillablePaise: Math.round(booking.expectedGuests * 0.95) * 35000,
          menuNotes: 'Traditional South Indian vegetarian banana-leaf feast (demo).',
          status: status === 'Completed' ? 'Completed' : 'Scheduled',
        });
      }

      // Booking Services
      const svc = serviceCatalogue[(hi + di) % serviceCatalogue.length];
      bookingServices.push({
        ...meta(h.branchId, 'Approved'),
        id: newId(),
        refNo: `BSV-${pad(bookingServices.length + 1)}`,
        bookingId: bId,
        serviceName: svc.name,
        category: svc.category,
        quantity: 2,
        includedQty: 0,
        chargeableQty: 2,
        unitRatePaise: svc.defaultRatePaise,
        discountPaise: 0,
        taxPercent: 18,
        totalPaise: svc.defaultRatePaise * 2,
        invoiced: status !== 'Tentative Hold',
        status: 'Approved',
      });

      // Handover & Checkout for past/today functions
      if (offset <= 0 && status !== 'Cancelled') {
        handoverRecords.push({
          ...meta(h.branchId, 'Handed Over'),
          id: newId(),
          refNo: `HND-${pad(handoverRecords.length + 1)}`,
          bookingId: bId,
          hallId: h.id,
          coordinatorName: cust.contactPerson,
          arrivalTime: `${fDate}T07:45:00`,
          handoverTime: `${fDate}T08:10:00`,
          readinessScore: 100,
          openingReadingNotes: `EB Opening: ${12000 + bookings.length * 40} kWh`,
          assignedManager: booking.assignedManager,
          status: 'Handed Over',
        });
      }
      if (offset < 0 && status !== 'Cancelled') {
        checkoutRecords.push({
          ...meta(h.branchId, status === 'Completed' ? 'Completed' : 'Settlement Pending'),
          id: newId(),
          refNo: `CKO-${pad(checkoutRecords.length + 1)}`,
          bookingId: bId,
          hallId: h.id,
          actualEndTime: `${fDate}T21:15:00`,
          checkoutTime: `${fDate}T22:05:00`,
          roomsCheckedOut: true,
          equipmentReconciled: true,
          closingUtilityNotes: `EB Closing: ${12210 + bookings.length * 40} kWh`,
          extraHours: 0,
          damageChargePaise: 0,
          status: status === 'Completed' ? 'Completed' : 'Settlement Pending',
        });
      }
    });
  });

  // 14. Enquiries (40) & Follow-Ups (30) & Quotations (30)
  const enqStatuses: Enquiry['status'][] = ['New', 'Contacted', 'Site Visit Scheduled', 'Availability Checked', 'Quotation Prepared', 'Follow-Up Pending', 'Negotiation', 'Converted', 'Lost'];
  const enquiries: Enquiry[] = Array.from({ length: 40 }).map((_, i) => {
    const h = halls[i % halls.length];
    const c = customers[i % customers.length];
    return {
      ...meta(h.branchId, enqStatuses[i % enqStatuses.length]),
      id: newId(),
      refNo: `ENQ-${yr}-${pad(i + 1)}`,
      customerId: c.id,
      customerName: c.name,
      phone: c.phone,
      email: c.email,
      city: c.city,
      functionType: funcCats[i % funcCats.length],
      proposedDate: dayStr(12 + i * 2),
      session: i % 2 === 0 ? 'Full Day' : 'Morning Session',
      expectedGuests: 350 + (i % 6) * 120,
      preferredHallId: h.id,
      budgetPaise: (75000 + (i % 5) * 35000) * 100,
      guestRoomsNeeded: 2 + (i % 4),
      cateringNeeded: i % 2 === 0,
      decorationNeeded: true,
      source: ['Walk-In', 'Telephone Enquiry', 'Customer Referral', 'Social Media', 'Wedding Planner'][i % 5],
      assignedTo: employees[i % 6].name,
      nextFollowUpDate: dayStr((i % 7) - 1),
      remarks: 'Fictional sales enquiry record.',
      status: enqStatuses[i % enqStatuses.length],
    };
  });

  const followUps: FollowUp[] = Array.from({ length: 30 }).map((_, i) => {
    const enq = enquiries[i % enquiries.length];
    const offset = (i % 10) - 3;
    return {
      ...meta(enq.branchId, offset < 0 ? 'Overdue' : i % 4 === 0 ? 'Completed' : 'Scheduled'),
      id: newId(),
      refNo: `FUP-${yr}-${pad(i + 1)}`,
      enquiryId: enq.id,
      customerId: enq.customerId,
      customerName: enq.customerName,
      type: ['Availability Discussion', 'Hall Visit', 'Quotation Discussion', 'Advance Reminder'][i % 4],
      scheduledDate: dayStr(offset),
      scheduledTime: '11:00',
      assignedTo: enq.assignedTo,
      contactMethod: i % 2 === 0 ? 'Phone' : 'In Person',
      purpose: 'Discuss package options and hall availability.',
      status: offset < 0 ? 'Overdue' : i % 4 === 0 ? 'Completed' : 'Scheduled',
    };
  });

  const quotations: Quotation[] = Array.from({ length: 30 }).map((_, i) => {
    const enq = enquiries[i];
    const pkg = bookingPackages[i % bookingPackages.length];
    const roomChg = 1200000;
    const decChg = 2200000;
    const sub = pkg.basePricePaise + roomChg + decChg;
    const tax = Math.round(sub * 0.18);
    return {
      ...meta(enq.branchId, i % 4 === 0 ? 'Approved' : i % 3 === 0 ? 'Ready' : 'Shared Manually'),
      id: newId(),
      refNo: `QTN-${yr}-${pad(i + 1)}`,
      version: 1,
      enquiryId: enq.id,
      customerId: enq.customerId ?? customers[0].id,
      customerName: enq.customerName,
      hallId: enq.preferredHallId,
      packageId: pkg.id,
      functionType: enq.functionType,
      functionDate: enq.proposedDate,
      session: enq.session,
      expectedGuests: enq.expectedGuests,
      issueDate: dayStr(-5 + (i % 5)),
      validUntil: dayStr(10 + (i % 10)),
      rentalAmountPaise: 0,
      packageAmountPaise: pkg.basePricePaise,
      roomChargesPaise: roomChg,
      decorationChargesPaise: decChg,
      utilityChargesPaise: 0,
      discountPaise: 0,
      taxPercent: 18,
      taxAmountPaise: tax,
      totalPaise: sub + tax,
      advanceRequiredPaise: Math.round((sub + tax) * 0.25),
      depositRequiredPaise: 2500000,
      terms: 'Valid for 14 days. Hall is NOT reserved until booking hold or confirmation.',
      status: i % 4 === 0 ? 'Approved' : i % 3 === 0 ? 'Ready' : 'Shared Manually',
    };
  });

  // 15. Tentative Holds (10 — 2 expiring soon, 2 expired)
  const bookingHolds: BookingHold[] = Array.from({ length: 10 }).map((_, i) => {
    const h = halls[i % halls.length];
    const c = customers[(i + 20) % customers.length];
    const fDate = dayStr(45 + i * 3);
    const expHours = i < 2 ? -6 : i < 4 ? 12 : 48;
    return {
      ...meta(h.branchId, expHours < 0 ? 'Expired' : 'Active Hold'),
      id: newId(),
      refNo: `HLD-${yr}-${pad(i + 1)}`,
      customerId: c.id,
      customerName: c.name,
      hallId: h.id,
      functionType: funcCats[i % funcCats.length],
      functionDate: fDate,
      session: 'Full Day',
      intervalStart: `${fDate}T06:00:00`,
      intervalEnd: `${fDate}T23:00:00`,
      createdAtISO: subDays(new Date(), 1).toISOString(),
      expiresAt: new Date(Date.now() + expHours * 3600 * 1000).toISOString(),
      quotationValuePaise: h.baseRentalPaise + 2500000,
      advanceRequiredPaise: Math.round((h.baseRentalPaise + 2500000) * 0.25),
      assignedTo: employees[i % 5].name,
      status: expHours < 0 ? 'Expired' : 'Active Hold',
    };
  });

  // 16. Reschedules (6) & Cancellations (5)
  const bookingReschedules: BookingReschedule[] = bookings.slice(5, 11).map((b, i) => ({
    ...meta(b.branchId, i < 2 ? 'Requested' : 'Completed'),
    id: newId(),
    refNo: `RSC-${yr}-${pad(i + 1)}`,
    bookingId: b.id,
    customerName: b.customerName,
    previousHallId: b.hallId,
    previousDate: dayStr(40 + i),
    proposedHallId: b.hallId,
    proposedDate: b.functionDate,
    proposedSession: b.session,
    reason: 'Family astrological date adjustment (demo).',
    priceDiffPaise: 0,
    status: i < 2 ? 'Requested' : 'Completed',
  }));

  const bookingCancellations: BookingCancellation[] = bookings.filter((b) => b.status === 'Cancelled').concat(bookings.slice(12, 16)).map((b, i) => ({
    ...meta(b.branchId, i === 0 ? 'Settled' : 'Pending Review'),
    id: newId(),
    refNo: `CAN-${yr}-${pad(i + 1)}`,
    bookingId: b.id,
    customerName: b.customerName,
    requestedDate: dayStr(-15 + i * 2),
    effectiveDate: dayStr(-14 + i * 2),
    reason: 'Venue location change requested by family (demo).',
    originalAmountPaise: b.totalPaise,
    recordedPaymentsPaise: b.paidAmountPaise,
    cancellationFeePaise: Math.round(b.totalPaise * 0.1),
    refundableAmountPaise: Math.max(0, b.paidAmountPaise - Math.round(b.totalPaise * 0.1)),
    depositBalancePaise: 2500000,
    status: i === 0 ? 'Settled' : 'Pending Review',
  }));

  // 17. Parking Areas (18)
  const parkingAreas: ParkingArea[] = [];
  halls.forEach((h) => {
    (['Car', 'Two-Wheeler', 'Bus'] as ParkingArea['vehicleType'][]).forEach((vt) => {
      const cap = vt === 'Car' ? Math.round(h.parkingCapacity * 0.6) : vt === 'Two-Wheeler' ? Math.round(h.parkingCapacity * 1.2) : 6;
      parkingAreas.push({
        ...meta(h.branchId, 'Available'),
        id: newId(),
        refNo: `PRK-${pad(parkingAreas.length + 1)}`,
        hallId: h.id,
        name: `${h.name} — ${vt} Zone`,
        vehicleType: vt,
        capacity: cap,
        reservedCount: Math.round(cap * 0.35),
        allocationType: 'Shared',
        status: 'Available',
      });
    });
  });

  // 18. Equipment (36) & Allocations (24) & Kitchen Consumables (18)
  const eqItems: Array<{ name: string; cat: Equipment['category']; qty: number; unit: string; rate: number }> = [
    { name: 'Cushioned Banquet Chairs', cat: 'Furniture', qty: 600, unit: 'Nos', rate: 3500 },
    { name: 'Round Dining Tables', cat: 'Furniture', qty: 80, unit: 'Nos', rate: 35000 },
    { name: 'Stainless Steel Plates', cat: 'Dining and Serving', qty: 1200, unit: 'Nos', rate: 1500 },
    { name: 'Commercial Rice Vessels', cat: 'Kitchen', qty: 24, unit: 'Nos', rate: 45000 },
    { name: 'Cordless Microphones', cat: 'Electrical and Audio', qty: 12, unit: 'Nos', rate: 80000 },
    { name: 'Extra Bed Mattresses', cat: 'General Facilities', qty: 60, unit: 'Nos', rate: 60000 },
  ];
  const equipment: Equipment[] = [];
  halls.forEach((h) => {
    eqItems.forEach((e) => {
      const reserved = Math.round(e.qty * 0.15);
      const issued = Math.round(e.qty * 0.08);
      equipment.push({
        ...meta(h.branchId, 'Active'),
        id: newId(),
        refNo: `EQP-${pad(equipment.length + 1)}`,
        hallId: h.id,
        name: e.name,
        category: e.cat,
        trackingType: e.cat === 'Electrical and Audio' ? 'Serialized' : 'Quantity',
        totalQty: e.qty,
        serviceableQty: e.qty - 2,
        reservedQty: reserved,
        issuedQty: issued,
        damagedQty: 1,
        maintenanceQty: 1,
        minStock: Math.round(e.qty * 0.2),
        unit: e.unit,
        rentalRatePaise: e.rate,
        purchaseCostPaise: e.rate * 15,
        status: 'Active',
      });
    });
  });

  const equipmentAllocations: EquipmentAllocation[] = equipment.slice(0, 24).map((eq, i) => {
    const b = bookings[i % bookings.length];
    const issued = i % 3 === 0;
    return {
      ...meta(eq.branchId, issued ? 'Issued' : 'Returned'),
      id: newId(),
      refNo: `ISS-${yr}-${pad(i + 1)}`,
      bookingId: b.id,
      hallId: eq.hallId,
      equipmentId: eq.id,
      equipmentName: eq.name,
      requiredQty: 15,
      issuedQty: 15,
      returnedQty: issued ? 10 : 15,
      damagedQty: 0,
      missingQty: issued ? 5 : 0,
      assignedTo: employees[i % employees.length].name,
      ratePaise: eq.rentalRatePaise,
      status: issued ? 'Partially Returned' : 'Returned',
    };
  });

  const kitchenItems = ['Floor Cleaning Liquid', 'Tissue Boxes', '20L Drinking Water Cans', 'Disposable Paper Cups', 'Dishwash Gel', 'Garbage Liners'];
  const kitchenConsumables: KitchenConsumable[] = [];
  halls.slice(0, 3).forEach((h) => {
    kitchenItems.forEach((ki, idx) => {
      const stock = idx === 1 ? 8 : 45 + idx * 10;
      const min = 20;
      kitchenConsumables.push({
        ...meta(h.branchId, stock <= min ? 'Low Stock' : 'In Stock'),
        id: newId(),
        refNo: `KTC-${pad(kitchenConsumables.length + 1)}`,
        hallId: h.id,
        name: ki,
        category: idx % 2 === 0 ? 'Cleaning Materials' : 'Kitchen Consumables',
        unit: idx === 2 ? 'Cans' : 'Packs',
        currentStock: stock,
        minStock: min,
        unitCostPaise: 18000,
        status: stock <= min ? 'Low Stock' : 'In Stock',
      });
    });
  });

  // 19. Utility Meters (18) & Readings (24)
  const utilityMeters: UtilityMeter[] = [];
  halls.forEach((h) => {
    (['Hall Electricity Meter', 'Air-Conditioning Meter', 'Generator Usage Meter'] as UtilityMeter['meterType'][]).forEach((mt) => {
      utilityMeters.push({
        ...meta(h.branchId, 'Active'),
        id: newId(),
        refNo: `MTR-${pad(utilityMeters.length + 1)}`,
        hallId: h.id,
        meterType: mt,
        unit: mt.includes('Generator') ? 'Hours' : 'kWh',
        currentReading: mt.includes('Generator') ? 420 : 12450,
        ratePerUnitPaise: mt.includes('Generator') ? 220000 : 1200,
        status: 'Active',
      });
    });
  });

  const utilityReadings: UtilityReading[] = utilityMeters.slice(0, 12).flatMap((m, mi) =>
    [0, 1].map((ri) => {
      const b = bookings[(mi * 2 + ri) % bookings.length];
      const open = m.currentReading - 200 + ri * 80;
      const close = open + (m.unit === 'Hours' ? 4 : 185);
      const included = m.unit === 'Hours' ? 1 : 50;
      const consumed = close - open;
      const chargeable = Math.max(0, consumed - included);
      return {
        ...meta(m.branchId, 'Closed'),
        id: newId(),
        refNo: `UTR-${yr}-${pad(mi * 2 + ri + 1)}`,
        bookingId: b.id,
        hallId: m.hallId,
        meterId: m.id,
        meterType: m.meterType,
        openingReading: open,
        closingReading: close,
        includedUnits: included,
        consumedUnits: consumed,
        chargeableUnits: chargeable,
        ratePerUnitPaise: m.ratePerUnitPaise,
        totalChargePaise: chargeable * m.ratePerUnitPaise,
        recordedBy: employees[mi % employees.length].name,
        invoiced: false,
        status: 'Closed',
      };
    })
  );

  // 20. Maintenance (18) & Housekeeping (40)
  const maintIssues = ['AC Filter Cleaning & Gas Check', 'Generator Battery Inspection', 'Stage LED Dimmer Calibration', 'Dining Washbasin Plumbing Repair', 'Banquet Chair Welding'];
  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 18 }).map((_, i) => {
    const h = halls[i % halls.length];
    return {
      ...meta(h.branchId, i < 5 ? 'Scheduled' : i < 9 ? 'In Progress' : 'Completed'),
      id: newId(),
      refNo: `MNT-${yr}-${pad(i + 1)}`,
      hallId: h.id,
      targetName: h.name,
      category: ['Air-Conditioning', 'Generator', 'Electrical', 'Plumbing', 'Furniture'][i % 5],
      description: maintIssues[i % maintIssues.length],
      priority: i % 4 === 0 ? 'High' : 'Medium',
      assignedTechnician: employees[(i + 6) % employees.length].name,
      scheduledDate: dayStr(-10 + i * 2),
      estimatedCostPaise: (4500 + (i % 4) * 3000) * 100,
      actualCostPaise: i >= 9 ? (4200 + (i % 4) * 2800) * 100 : 0,
      blocksAvailability: i === 2,
      status: i < 5 ? 'Scheduled' : i < 9 ? 'In Progress' : 'Completed',
    };
  });

  const housekeepingTasks: HousekeepingTask[] = Array.from({ length: 40 }).map((_, i) => {
    const b = bookings[i % bookings.length];
    const h = halls.find((x) => x.id === b.hallId) ?? halls[0];
    return {
      ...meta(h.branchId, i < 12 ? 'Pending' as 'Scheduled' : i < 20 ? 'In Progress' : 'Completed'),
      id: newId(),
      refNo: `HSK-${yr}-${pad(i + 1)}`,
      bookingId: b.id,
      hallId: h.id,
      targetName: `${h.name} — ${i % 2 === 0 ? 'Main Hall' : 'Dining & Rooms'}`,
      category: ['Main Hall Cleaning', 'Dining Hall Cleaning', 'Guest Room Cleaning', 'Washroom Cleaning', 'Stage Cleaning'][i % 5],
      assignedStaff: employees[(i + 10) % employees.length].name,
      scheduledDate: dayStr((i % 8) - 2),
      dueTime: '07:00',
      durationMinutes: 90,
      status: i < 12 ? 'Scheduled' : i < 20 ? 'In Progress' : 'Completed',
    };
  });

  // 21. Vendor Bookings (20), POs (16), Vendor Bills (20), Vendor Payments (14)
  const vendorBookings: VendorBooking[] = Array.from({ length: 20 }).map((_, i) => {
    const v = vendors[i % vendors.length];
    const b = bookings[i % bookings.length];
    return {
      ...meta(b.branchId, i % 3 === 0 ? 'Confirmation Recorded' : 'Delivered'),
      id: newId(),
      refNo: `VBK-${yr}-${pad(i + 1)}`,
      bookingId: b.id,
      vendorId: v.id,
      vendorName: v.name,
      service: v.category,
      scheduledDate: b.functionDate,
      agreedAmountPaise: (18000 + (i % 5) * 8000) * 100,
      advancePaidPaise: 500000,
      coordinator: employees[i % 5].name,
      status: i % 3 === 0 ? 'Confirmation Recorded' : 'Delivered',
    };
  });

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 16 }).map((_, i) => {
    const v = vendors[i % vendors.length];
    const h = halls[i % halls.length];
    const qty = 20 + (i % 4) * 10;
    const rate = 65000;
    const tax = Math.round(qty * rate * 0.18);
    return {
      ...meta(h.branchId, i < 5 ? 'Approved' : 'Received'),
      id: newId(),
      refNo: `PO-${yr}-${pad(i + 1)}`,
      vendorId: v.id,
      vendorName: v.name,
      hallId: h.id,
      orderDate: dayStr(-25 + i * 2),
      expectedDelivery: dayStr(-18 + i * 2),
      itemSummary: `${v.category} Supplies & Consumables`,
      quantity: qty,
      unitRatePaise: rate,
      taxPercent: 18,
      totalPaise: qty * rate + tax,
      status: i < 5 ? 'Approved' : 'Received',
    };
  });

  const vendorBills: VendorBill[] = Array.from({ length: 20 }).map((_, i) => {
    const v = vendors[i % vendors.length];
    const h = halls[i % halls.length];
    const amt = (22000 + (i % 5) * 12000) * 100;
    const tax = Math.round(amt * 0.18);
    const total = amt + tax;
    const paid = i < 12 ? total : i < 16 ? Math.round(total * 0.5) : 0;
    v.totalBilledPaise += total;
    v.outstandingPaise += total - paid;
    return {
      ...meta(h.branchId, paid >= total ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Approved'),
      id: newId(),
      refNo: `VBL-${yr}-${pad(i + 1)}`,
      vendorId: v.id,
      vendorName: v.name,
      hallId: h.id,
      bookingId: bookings[i % bookings.length].id,
      billDate: dayStr(-30 + i * 2),
      dueDate: dayStr(-15 + i * 2),
      description: `${v.category} services for hall event`,
      amountPaise: amt,
      taxPercent: 18,
      totalPaise: total,
      paidPaise: paid,
      balancePaise: total - paid,
      status: paid >= total ? 'Paid' : paid > 0 ? 'Partially Paid' : 'Approved',
    };
  });

  const vendorPayments: VendorPayment[] = vendorBills.filter((vb) => vb.paidPaise > 0).map((vb, i) => ({
    ...meta(vb.branchId, 'Recorded'),
    id: newId(),
    refNo: `VPM-${yr}-${pad(i + 1)}`,
    vendorId: vb.vendorId,
    vendorName: vb.vendorName,
    billId: vb.id,
    paymentDate: dayStr(-12 + i),
    amountPaise: vb.paidPaise,
    method: 'Bank Transfer Recorded',
    txRef: `DEMO-VP-${yr}-${pad(i + 1)}`,
    status: 'Recorded',
  }));

  // 22. Duties (40), Attendance (50), Staff Payments (20)
  const dutyAssignments: DutyAssignment[] = Array.from({ length: 40 }).map((_, i) => {
    const e = employees[i % employees.length];
    return {
      ...meta(e.branchId, i < 15 ? 'Scheduled' : 'Completed'),
      id: newId(),
      refNo: `DTY-${pad(i + 1)}`,
      employeeId: e.id,
      employeeName: e.name,
      bookingId: bookings[i % bookings.length].id,
      hallId: e.hallId,
      dutyCategory: ['Reception', 'Customer Handover', 'Hall Supervision', 'Housekeeping', 'Parking'][i % 5],
      shiftDate: dayStr((i % 10) - 3),
      shiftStart: '07:00',
      shiftEnd: '17:00',
      breakMinutes: 60,
      status: i < 15 ? 'Scheduled' : 'Completed',
    };
  });

  const attendance: AttendanceRecord[] = Array.from({ length: 50 }).map((_, i) => {
    const e = employees[i % employees.length];
    return {
      ...meta(e.branchId, i % 11 === 0 ? 'Absent' : i % 7 === 0 ? 'Late' : 'Present'),
      id: newId(),
      refNo: `ATD-${pad(i + 1)}`,
      employeeId: e.id,
      employeeName: e.name,
      date: dayStr(-(i % 7)),
      checkIn: i % 11 === 0 ? undefined : i % 7 === 0 ? '08:25' : '07:00',
      checkOut: i % 11 === 0 ? undefined : '17:00',
      breakMinutes: 60,
      workingHours: i % 11 === 0 ? 0 : i % 7 === 0 ? 7.5 : 9,
      status: i % 11 === 0 ? 'Absent' : i % 7 === 0 ? 'Late' : 'Present',
    };
  });

  const staffPayments: StaffPayment[] = employees.slice(0, 20).map((e, i) => {
    const days = 26;
    const base = e.dailyRatePaise * days;
    const allow = 200000;
    const total = base + allow;
    const paid = i < 14 ? total : 0;
    return {
      ...meta(e.branchId, paid > 0 ? 'Paid Recorded' : 'Approved'),
      id: newId(),
      refNo: `STP-${yr}-${pad(i + 1)}`,
      employeeId: e.id,
      employeeName: e.name,
      periodLabel: format(today, 'MMM yyyy'),
      daysWorked: days,
      baseAmountPaise: base,
      allowancePaise: allow,
      totalPaise: total,
      paidPaise: paid,
      paymentDate: paid > 0 ? dayStr(-5) : undefined,
      paymentMethod: paid > 0 ? 'Bank Transfer Recorded' : undefined,
      status: paid > 0 ? 'Paid Recorded' : 'Approved',
    };
  });

  // 23. Expenses (45) & Refunds (8)
  const expCats = ['Electricity', 'Generator Fuel', 'Cleaning Materials', 'Maintenance', 'Water', 'Office Expenses', 'Advertising', 'Kitchen Supplies'];
  const expenses: Expense[] = Array.from({ length: 45 }).map((_, i) => {
    const h = halls[i % halls.length];
    const cat = expCats[i % expCats.length];
    return {
      ...meta(h.branchId, 'Active'),
      id: newId(),
      refNo: `EXP-${yr}-${pad(i + 1)}`,
      hallId: h.id,
      bookingId: i % 3 === 0 ? bookings[i % bookings.length].id : undefined,
      category: cat,
      description: `${cat} operational cost — ${h.name}`,
      payeeName: vendors[i % vendors.length].name,
      expenseDate: dayStr(-60 + i * 1),
      amountPaise: (4500 + (i % 7) * 3500) * 100,
      method: paymentMethods[i % paymentMethods.length],
      approvalStatus: 'Approved',
      paymentStatus: i < 38 ? 'Paid Recorded' : 'Unpaid',
      status: 'Active',
    };
  });

  const refunds: RefundRecord[] = bookings.slice(0, 8).map((b, i) => ({
    ...meta(b.branchId, i < 4 ? 'Refund Recorded' : 'Approved'),
    id: newId(),
    refNo: `RFD-${yr}-${pad(i + 1)}`,
    bookingId: b.id,
    customerId: b.customerId,
    customerName: b.customerName,
    category: i % 2 === 0 ? 'Security Deposit Refund' : 'Advance Refund',
    sourceRef: i % 2 === 0 ? `DEP-${yr}-${pad(i + 1)}` : `PMT-${yr}-${pad(i + 1)}`,
    availablePaise: 2500000,
    requestedPaise: 2500000,
    approvedPaise: 2500000,
    refundDate: i < 4 ? dayStr(-4 + i) : undefined,
    method: i < 4 ? 'Bank Transfer Recorded' : undefined,
    txRef: i < 4 ? `DEMO-RF-${yr}-${pad(i + 1)}` : undefined,
    reason: i % 2 === 0 ? 'Post-checkout deposit settlement (demo).' : 'Schedule adjustment refund (demo).',
    status: i < 4 ? 'Refund Recorded' : 'Approved',
  }));

  // 24. Documents (12), Notifications (16), Activity Logs (15)
  const documents: DocumentRecord[] = bookings.slice(0, 12).map((b, i) => ({
    ...meta(b.branchId, 'Active'),
    id: newId(),
    refNo: `DOC-${yr}-${pad(i + 1)}`,
    name: `${b.refNo}_${i % 2 === 0 ? 'Agreement' : 'Invoice'}.pdf`,
    category: i % 2 === 0 ? 'Rental Agreements' : 'Invoices',
    bookingId: b.id,
    customerId: b.customerId,
    fileType: 'application/pdf',
    sizeBytes: 145000 + i * 12000,
    version: 1,
    uploadedBy: 'Demo Administrator',
    notes: 'Generated demonstration document record.',
    status: 'Active',
  }));

  const notifications: NotificationItem[] = [
    { ...meta(branches[0].id, 'Active'), id: newId(), refNo: 'NTF-0001', title: 'Tentative holds expiring soon', message: '2 tentative hall holds are set to expire within 24 hours.', category: 'Tentative Hold Expiry', priority: 'High', linkPath: '/bookings/tentative', read: false, status: 'Active' },
    { ...meta(branches[0].id, 'Active'), id: newId(), refNo: 'NTF-0002', title: "Today's functions in progress", message: '6 halls have active weddings or ceremonies scheduled today.', category: 'Upcoming Function', priority: 'Medium', linkPath: '/operations/today', read: false, status: 'Active' },
    { ...meta(branches[1].id, 'Active'), id: newId(), refNo: 'NTF-0003', title: 'Overdue invoice balances', message: 'Multiple issued invoices have outstanding customer balances.', category: 'Overdue Invoice', priority: 'High', linkPath: '/finance/invoices', read: false, status: 'Active' },
    { ...meta(branches[0].id, 'Active'), id: newId(), refNo: 'NTF-0004', title: 'Security deposits awaiting settlement', message: 'Checked-out bookings have refundable deposits pending inspection.', category: 'Security Deposit Pending', priority: 'Medium', linkPath: '/finance/security-deposits', read: false, status: 'Active' },
    { ...meta(branches[2].id, 'Active'), id: newId(), refNo: 'NTF-0005', title: 'Low kitchen consumable stock', message: 'Tissue Boxes stock is below minimum reorder threshold.', category: 'Housekeeping Reminder', priority: 'Low', linkPath: '/resources/kitchen', read: true, status: 'Active' },
    { ...meta(branches[0].id, 'Active'), id: newId(), refNo: 'NTF-0006', title: 'Equipment return pending', message: '8 active equipment allocations have unreturned items.', category: 'Equipment Return Pending', priority: 'Medium', linkPath: '/resources/allocations', read: false, status: 'Active' },
  ];

  const activityLogs: ActivityLog[] = bookings.slice(0, 10).map((b, i) => ({
    ...meta(b.branchId, 'Logged'),
    id: newId(),
    refNo: `ACT-${yr}-${pad(i + 1)}`,
    module: 'Bookings',
    action: b.status === 'Completed' ? 'CHECKOUT_COMPLETED' : 'BOOKING_CONFIRMED',
    recordRef: b.refNo,
    summary: `${b.functionName} (${b.customerName}) marked ${b.status}.`,
    userRole: 'Super Administrator',
    status: 'Logged',
  }));

  // Bulk insert inside a single transaction for speed & atomicity
  await db.transaction('rw', db.tables, async () => {
    await db.branches.bulkPut(branches);
    await db.halls.bulkPut(halls);
    await db.facilities.bulkPut(facilities);
    await db.guestRooms.bulkPut(guestRooms);
    await db.bookingPackages.bulkPut(bookingPackages);
    await db.hallTariffs.bulkPut(hallTariffs);
    await db.specialDates.bulkPut(specialDates);
    await db.customers.bulkPut(customers);
    await db.employees.bulkPut(employees);
    await db.vendors.bulkPut(vendors);
    await db.serviceCatalogue.bulkPut(serviceCatalogue);
    await db.bookings.bulkPut(bookings);
    await db.bookingPaymentMilestones.bulkPut(bookingPaymentMilestones);
    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.securityDeposits.bulkPut(securityDeposits);
    await db.bookingAgreements.bulkPut(bookingAgreements);
    await db.roomReservations.bulkPut(roomReservations);
    await db.guestGroups.bulkPut(guestGroups);
    await db.functionChecklists.bulkPut(functionChecklists);
    await db.decorationAssignments.bulkPut(decorationAssignments);
    await db.cateringArrangements.bulkPut(cateringArrangements);
    await db.bookingServices.bulkPut(bookingServices);
    await db.handoverRecords.bulkPut(handoverRecords);
    await db.checkoutRecords.bulkPut(checkoutRecords);
    await db.enquiries.bulkPut(enquiries);
    await db.followUps.bulkPut(followUps);
    await db.quotations.bulkPut(quotations);
    await db.bookingHolds.bulkPut(bookingHolds);
    await db.bookingReschedules.bulkPut(bookingReschedules);
    await db.bookingCancellations.bulkPut(bookingCancellations);
    await db.parkingAreas.bulkPut(parkingAreas);
    await db.equipment.bulkPut(equipment);
    await db.equipmentAllocations.bulkPut(equipmentAllocations);
    await db.kitchenConsumables.bulkPut(kitchenConsumables);
    await db.utilityMeters.bulkPut(utilityMeters);
    await db.utilityReadings.bulkPut(utilityReadings);
    await db.maintenanceRecords.bulkPut(maintenanceRecords);
    await db.housekeepingTasks.bulkPut(housekeepingTasks);
    await db.vendorBookings.bulkPut(vendorBookings);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.vendorBills.bulkPut(vendorBills);
    await db.vendorPayments.bulkPut(vendorPayments);
    await db.dutyAssignments.bulkPut(dutyAssignments);
    await db.attendance.bulkPut(attendance);
    await db.staffPayments.bulkPut(staffPayments);
    await db.expenses.bulkPut(expenses);
    await db.refunds.bulkPut(refunds);
    await db.documents.bulkPut(documents);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);

    // Sequence counters aligned with seeded counts
    await db.sequenceCounters.bulkPut([
      { key: `BKG-${yr}`, prefix: 'BKG', year: yr, value: bookings.length },
      { key: `ENQ-${yr}`, prefix: 'ENQ', year: yr, value: enquiries.length },
      { key: `QTN-${yr}`, prefix: 'QTN', year: yr, value: quotations.length },
      { key: `INV-${yr}`, prefix: 'INV', year: yr, value: invoices.length },
      { key: `PMT-${yr}`, prefix: 'PMT', year: yr, value: customerPayments.length },
      { key: `DEP-${yr}`, prefix: 'DEP', year: yr, value: securityDeposits.length },
      { key: `EXP-${yr}`, prefix: 'EXP', year: yr, value: expenses.length },
      { key: `RFD-${yr}`, prefix: 'RFD', year: yr, value: refunds.length },
      { key: `HLD-${yr}`, prefix: 'HLD', year: yr, value: bookingHolds.length },
      { key: 'CUS', prefix: 'CUS', year: yr, value: customers.length },
      { key: 'HAL', prefix: 'HAL', year: yr, value: halls.length },
      { key: 'VDR', prefix: 'VDR', year: yr, value: vendors.length },
      { key: 'EMP', prefix: 'EMP', year: yr, value: employees.length },
    ]);
  });
}
