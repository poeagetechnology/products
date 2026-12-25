import { db } from '@/database/db';
import {
  CUSTOMER_CATEGORIES,
  DEPARTMENTS,
  DOCUMENT_CATEGORIES,
  EXCHANGE_RATES_DEFAULT,
  EXPENSE_CATEGORIES,
  FEEDBACK_CATEGORIES,
  FOLLOW_UP_CATEGORIES,
  LEAD_SOURCES,
  LOST_LEAD_REASONS,
  PAYMENT_METHODS,
  PIPELINE_STAGES,
  PRIORITIES,
  SUPPLIER_CATEGORIES,
  TRAVEL_CATEGORIES,
  VEHICLE_CATEGORIES,
} from '@/config/constants';
import type {
  ActivityLog,
  AppNotification,
  AttendanceRecord,
  Booking,
  Branch,
  CancellationRecord,
  CommissionRecord,
  CommissionRule,
  CorporateAccount,
  Customer,
  CustomerFeedback,
  Departure,
  Destination,
  Driver,
  Employee,
  Enquiry,
  Expense,
  FollowUp,
  Guide,
  GuideAssignment,
  HotelArrangement,
  HotelPartner,
  Installment,
  Invoice,
  Itinerary,
  ItineraryDay,
  Lead,
  LeadActivity,
  LeaveRequest,
  OperationsTask,
  Payment,
  PayrollRecord,
  Quotation,
  ReferenceCounter,
  Refund,
  RoomingGroup,
  SalesTarget,
  Supplier,
  SupplierBill,
  SupplierPayment,
  SupplierServiceOrder,
  TourPackage,
  TransportArrangement,
  TravelDocumentStatus,
  Traveler,
  TravelVoucher,
  Vehicle,
  VehicleAssignment,
} from '@/types/models';
import { addDaysISO, roundMoney, toISODate } from '@/utils/format';

// Deterministic PRNG for consistent realistic demo records
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261221);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;

const FIRST_NAMES = [
  'Aravind', 'Priya', 'Karthik', 'Divya', 'Senthil', 'Meenakshi', 'Rajesh', 'Ananya',
  'Suresh', 'Lakshmi', 'Vignesh', 'Deepika', 'Prakash', 'Nandhini', 'Murugan', 'Swathi',
  'Harish', 'Kavitha', 'Dinesh', 'Shruthi', 'Ganesh', 'Revathi', 'Manoj', 'Pooja',
  'Balaji', 'Aishwarya', 'Naveen', 'Sangeetha', 'Ashwin', 'Bhavani', 'Ramesh', 'Gayathri',
  'Saravanan', 'Janani', 'Mohan', 'Vidhya', 'Gokul', 'Keerthana', 'Venkatesh', 'Abirami',
];

const LAST_NAMES = [
  'Subramanian', 'Krishnan', 'Natarajan', 'Sundaram', 'Venkatesan', 'Rajagopal', 'Selvam',
  'Palanisamy', 'Murugesan', 'Ramasamy', 'Balasubramanian', 'Anandan', 'Thiagarajan',
  'Shanmugam', 'Govindarajan', 'Chellappan', 'Nair', 'Menon', 'Reddy', 'Sharma',
  'Iyer', 'Pillai', 'Rao', 'Gupta', 'Verma', 'Patel', 'Kumar', 'Bose',
];

const CITIES = [
  'Erode', 'Salem', 'Coimbatore', 'Tiruppur', 'Namakkal', 'Karur', 'Chennai',
  'Madurai', 'Trichy', 'Bengaluru', 'Kochi', 'Hyderabad', 'Mysuru',
];

const MONTHS = ['Jan 2027', 'Feb 2027', 'Mar 2027', 'Apr 2027', 'May 2027', 'Jun 2027'];

function makeName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`;
}

function makePhone(idx: number) {
  const a = String(10 + (idx % 89)).padStart(2, '0');
  const b = String(100 + ((idx * 37) % 899)).padStart(3, '0');
  return `+91 98${a}X XX${b}`;
}

function makeEmail(name: string, idx: number) {
  const slug = name.toLowerCase().replace(/[^a-z]+/g, '.');
  return `${slug}.${idx}@example.com`;
}

function svgDestImage(title: string, color1: string, color2: string, emoji: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${color1}"/><stop offset="100%" stop-color="${color2}"/></linearGradient></defs>
    <rect width="800" height="450" fill="url(#g)"/>
    <circle cx="670" cy="95" r="78" fill="rgba(255,255,255,0.14)"/>
    <path d="M0 320 Q200 240 400 300 T800 270 L800 450 L0 450 Z" fill="rgba(19,44,69,0.28)"/>
    <path d="M0 365 Q240 310 520 355 T800 330 L800 450 L0 450 Z" fill="rgba(19,44,69,0.42)"/>
    <text x="52" y="190" font-family="Sora, sans-serif" font-size="64" fill="rgba(255,255,255,0.92)">${emoji}</text>
    <text x="52" y="270" font-family="Sora, sans-serif" font-size="44" font-weight="700" fill="#FFFFFF">${title}</text>
    <text x="52" y="310" font-family="Inter, sans-serif" font-size="18" fill="rgba(255,255,255,0.82)">Poeage Travel CRM — Demonstration Destination</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const DEST_CATALOG = [
  { name: 'Ooty', country: 'India', region: 'Tamil Nadu', scope: 'Domestic', category: 'Hill Station', dur: '3D / 2N', c1: '#185A9D', c2: '#19865D', em: '⛰' },
  { name: 'Kodaikanal', country: 'India', region: 'Tamil Nadu', scope: 'Domestic', category: 'Hill Station', dur: '3D / 2N', c1: '#15324B', c2: '#19865D', em: '🌲' },
  { name: 'Munnar', country: 'India', region: 'Kerala', scope: 'Domestic', category: 'Hill Station', dur: '4D / 3N', c1: '#19865D', c2: '#185A9D', em: '🍃' },
  { name: 'Coorg', country: 'India', region: 'Karnataka', scope: 'Domestic', category: 'Nature & Coffee', dur: '3D / 2N', c1: '#1F6F50', c2: '#347FC1', em: '☕' },
  { name: 'Goa', country: 'India', region: 'Goa', scope: 'Domestic', category: 'Beach', dur: '4D / 3N', c1: '#185A9D', c2: '#E68152', em: '🏖' },
  { name: 'Kerala', country: 'India', region: 'Kerala', scope: 'Domestic', category: 'Backwaters', dur: '5D / 4N', c1: '#134E4A', c2: '#19865D', em: '🛶' },
  { name: 'Kashmir', country: 'India', region: 'Jammu & Kashmir', scope: 'Domestic', category: 'Scenic Valley', dur: '6D / 5N', c1: '#15324B', c2: '#347FC1', em: '❄' },
  { name: 'Himachal Pradesh', country: 'India', region: 'Himachal Pradesh', scope: 'Domestic', category: 'Mountains', dur: '6D / 5N', c1: '#1E4E79', c2: '#2B7A78', em: '🏔' },
  { name: 'Rajasthan', country: 'India', region: 'Rajasthan', scope: 'Domestic', category: 'Heritage', dur: '7D / 6N', c1: '#B7532C', c2: '#E68152', em: '🏰' },
  { name: 'Andaman Islands', country: 'India', region: 'Andaman & Nicobar', scope: 'Domestic', category: 'Island Beach', dur: '5D / 4N', c1: '#0E7490', c2: '#185A9D', em: '🏝' },
  { name: 'Tirupati', country: 'India', region: 'Andhra Pradesh', scope: 'Domestic', category: 'Pilgrimage', dur: '2D / 1N', c1: '#92400E', c2: '#B7791F', em: '🛕' },
  { name: 'Shirdi', country: 'India', region: 'Maharashtra', scope: 'Domestic', category: 'Pilgrimage', dur: '3D / 2N', c1: '#9A3412', c2: '#E68152', em: '🙏' },
  { name: 'Varanasi', country: 'India', region: 'Uttar Pradesh', scope: 'Domestic', category: 'Spiritual Heritage', dur: '4D / 3N', c1: '#7C2D12', c2: '#B7791F', em: '🪔' },
  { name: 'Rameswaram', country: 'India', region: 'Tamil Nadu', scope: 'Domestic', category: 'Pilgrimage', dur: '2D / 1N', c1: '#185A9D', c2: '#E68152', em: '🌅' },
  { name: 'Singapore', country: 'Singapore', region: 'Southeast Asia', scope: 'International', category: 'City Break', dur: '5D / 4N', c1: '#132C45', c2: '#347FC1', em: '🌆' },
  { name: 'Malaysia', country: 'Malaysia', region: 'Southeast Asia', scope: 'International', category: 'City & Nature', dur: '5D / 4N', c1: '#185A9D', c2: '#C44150', em: '🗼' },
  { name: 'Thailand', country: 'Thailand', region: 'Southeast Asia', scope: 'International', category: 'Beach & Culture', dur: '5D / 4N', c1: '#0F766E', c2: '#E68152', em: '🌴' },
  { name: 'Dubai', country: 'UAE', region: 'Middle East', scope: 'International', category: 'Luxury City', dur: '5D / 4N', c1: '#15324B', c2: '#B7791F', em: '🏜' },
  { name: 'Sri Lanka', country: 'Sri Lanka', region: 'South Asia', scope: 'International', category: 'Island Heritage', dur: '5D / 4N', c1: '#19865D', c2: '#B7791F', em: '🌿' },
  { name: 'Maldives', country: 'Maldives', region: 'Indian Ocean', scope: 'International', category: 'Honeymoon Island', dur: '4D / 3N', c1: '#0369A1', c2: '#14B8A6', em: '🌊' },
  { name: 'Vietnam', country: 'Vietnam', region: 'Southeast Asia', scope: 'International', category: 'Culture & Coast', dur: '6D / 5N', c1: '#166534', c2: '#347FC1', em: '⛵' },
  { name: 'Bali', country: 'Indonesia', region: 'Southeast Asia', scope: 'International', category: 'Leisure Island', dur: '6D / 5N', c1: '#0F766E', c2: '#E68152', em: '🌺' },
  { name: 'Switzerland', country: 'Switzerland', region: 'Europe', scope: 'International', category: 'Alpine Scenic', dur: '7D / 6N', c1: '#1E3A8A', c2: '#C44150', em: '🚄' },
] as const;

const PACKAGE_TEMPLATES = [
  { name: 'Ooty & Coonoor Escape', dest: 'Ooty', cat: 'Family Holiday', days: 3, nights: 2, price: 8999 },
  { name: 'Kodaikanal Family Retreat', dest: 'Kodaikanal', cat: 'Family Holiday', days: 3, nights: 2, price: 9499 },
  { name: 'Munnar & Thekkady Holiday', dest: 'Munnar', cat: 'Domestic Tour', days: 4, nights: 3, price: 13999 },
  { name: 'Coorg Coffee Trails', dest: 'Coorg', cat: 'Adventure Tour', days: 3, nights: 2, price: 10499 },
  { name: 'Goa Beach Holiday', dest: 'Goa', cat: 'Domestic Tour', days: 4, nights: 3, price: 15999 },
  { name: 'Kerala Backwaters Retreat', dest: 'Kerala', cat: 'Honeymoon', days: 5, nights: 4, price: 21999 },
  { name: 'Kashmir Scenic Journey', dest: 'Kashmir', cat: 'Domestic Tour', days: 6, nights: 5, price: 29999 },
  { name: 'Himachal Valley Explorer', dest: 'Himachal Pradesh', cat: 'Group Tour', days: 6, nights: 5, price: 25999 },
  { name: 'Rajasthan Heritage Tour', dest: 'Rajasthan', cat: 'Group Tour', days: 7, nights: 6, price: 34999 },
  { name: 'Andaman Island Paradise', dest: 'Andaman Islands', cat: 'Honeymoon', days: 5, nights: 4, price: 32999 },
  { name: 'Tirupati Pilgrimage Tour', dest: 'Tirupati', cat: 'Pilgrimage Tour', days: 2, nights: 1, price: 4999 },
  { name: 'Shirdi Spiritual Journey', dest: 'Shirdi', cat: 'Pilgrimage Tour', days: 3, nights: 2, price: 11999 },
  { name: 'Varanasi Heritage & Spiritual Tour', dest: 'Varanasi', cat: 'Pilgrimage Tour', days: 4, nights: 3, price: 18999 },
  { name: 'Rameswaram Coastal Temple Tour', dest: 'Rameswaram', cat: 'Pilgrimage Tour', days: 2, nights: 1, price: 6499 },
  { name: 'Singapore Highlights', dest: 'Singapore', cat: 'International Tour', days: 5, nights: 4, price: 54999 },
  { name: 'Malaysia Twin City Delight', dest: 'Malaysia', cat: 'International Tour', days: 5, nights: 4, price: 36999 },
  { name: 'Thailand Holiday Experience', dest: 'Thailand', cat: 'International Tour', days: 5, nights: 4, price: 39999 },
  { name: 'Dubai City Discovery', dest: 'Dubai', cat: 'International Tour', days: 5, nights: 4, price: 59999 },
  { name: 'Sri Lanka Ramayana & Coast', dest: 'Sri Lanka', cat: 'International Tour', days: 5, nights: 4, price: 38999 },
  { name: 'Maldives Lagoon Escape', dest: 'Maldives', cat: 'Honeymoon', days: 4, nights: 3, price: 74999 },
  { name: 'Vietnam Heritage & Ha Long', dest: 'Vietnam', cat: 'International Tour', days: 6, nights: 5, price: 47999 },
  { name: 'Bali Leisure Holiday', dest: 'Bali', cat: 'Customized Holiday', days: 6, nights: 5, price: 49999 },
  { name: 'Switzerland Alpine Classic', dest: 'Switzerland', cat: 'International Tour', days: 7, nights: 6, price: 149999 },
] as const;

export async function ensureDatabaseSeeded(): Promise<void> {
  const existing = await db.branches.count();
  if (existing > 0) return;
  await seedDemoDatabase();
}

export async function resetAndSeedDemoDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDemoDatabase();
}

export async function seedDemoDatabase(): Promise<void> {
  const today = toISODate(new Date());
  const nowIso = new Date().toISOString();

  // 1. Agency Profile & Settings
  const agencyProfile = {
    id: 'default',
    companyName: 'Poeage Tours & Travels — Demo',
    displayName: 'Poeage Tours & Travels',
    businessType: 'Multi-Branch Travel Agency & Tour Operator (Demo)',
    address: '142 Perundurai Road, Brough Nagar',
    city: 'Erode',
    district: 'Erode',
    state: 'Tamil Nadu',
    pinCode: '638011',
    phone: '+91 424-22XX-XXX',
    email: 'hello@poeagetours.example.com',
    website: 'https://poeagetechnology.com',
    tagline: 'From Enquiry to Extraordinary Journeys.',
    updatedAt: nowIso,
  };

  const settings = {
    id: 'default',
    currency: 'INR',
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    defaultTaxRate: 5,
    defaultDepositPercent: 25,
    minMarginThreshold: 12,
    approvalDiscountPercent: 10,
    quotationValidityDays: 7,
    exchangeRates: { ...EXCHANGE_RATES_DEFAULT },
    prefixes: {},
    compactTables: false,
    updatedAt: nowIso,
  };

  // 2. Branches
  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD',
      name: 'Erode Head Office',
      city: 'Erode',
      district: 'Erode',
      state: 'Tamil Nadu',
      address: '142 Perundurai Road, Brough Nagar, Erode 638011',
      phone: '+91 424-22XX-100',
      workingHours: '09:30 AM – 07:00 PM',
      managerName: 'Karthik Sundaram',
      isPrimary: true,
      status: 'Active',
      createdAt: nowIso,
    },
    {
      id: 'br-salem',
      code: 'SLM',
      name: 'Salem Branch',
      city: 'Salem',
      district: 'Salem',
      state: 'Tamil Nadu',
      address: '58 Five Roads Junction, Fairlands, Salem 636016',
      phone: '+91 427-24XX-200',
      workingHours: '09:30 AM – 06:30 PM',
      managerName: 'Meenakshi Krishnan',
      isPrimary: false,
      status: 'Active',
      createdAt: nowIso,
    },
    {
      id: 'br-cbe',
      code: 'CBE',
      name: 'Coimbatore Branch',
      city: 'Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '210 Race Course Road, Gopalapuram, Coimbatore 641018',
      phone: '+91 422-22XX-300',
      workingHours: '09:30 AM – 07:00 PM',
      managerName: 'Aravind Natarajan',
      isPrimary: false,
      status: 'Active',
      createdAt: nowIso,
    },
  ];

  // 3. Employees (26)
  const rolePlan: { role: Employee['role']; dept: string; desig: string; name?: string; branchId?: string }[] = [
    { role: 'Super Administrator', dept: 'Administration', desig: 'Managing Director', name: 'Karthik Sundaram', branchId: 'br-erode' },
    { role: 'Travel Agency Owner', dept: 'Administration', desig: 'Executive Partner', name: 'Lakshmi Subramanian', branchId: 'br-erode' },
    { role: 'Branch Manager', dept: 'Administration', desig: 'Branch Head — Salem', name: 'Meenakshi Krishnan', branchId: 'br-salem' },
    { role: 'Branch Manager', dept: 'Administration', desig: 'Branch Head — Coimbatore', name: 'Aravind Natarajan', branchId: 'br-cbe' },
    { role: 'Sales Manager', dept: 'Sales', desig: 'Head of Sales', name: 'Senthil Murugan', branchId: 'br-erode' },
    { role: 'Sales Manager', dept: 'Sales', desig: 'Regional Sales Manager', name: 'Priya Venkatesan', branchId: 'br-cbe' },
    { role: 'Travel Consultant', dept: 'Sales', desig: 'Senior Travel Consultant', name: 'Divya Rajagopal', branchId: 'br-erode' },
    { role: 'Travel Consultant', dept: 'Sales', desig: 'International Holidays Specialist', name: 'Vignesh Selvam', branchId: 'br-cbe' },
    { role: 'Travel Consultant', dept: 'Sales', desig: 'Domestic Tours Consultant', name: 'Ananya Palanisamy', branchId: 'br-salem' },
    { role: 'Travel Consultant', dept: 'Sales', desig: 'Honeymoon & Leisure Advisor', name: 'Deepika Nair', branchId: 'br-erode' },
    { role: 'Sales Executive', dept: 'Sales', desig: 'Sales Executive', name: 'Prakash Ramasamy', branchId: 'br-salem' },
    { role: 'Sales Executive', dept: 'Sales', desig: 'Sales Executive', name: 'Nandhini Shanmugam', branchId: 'br-cbe' },
    { role: 'Sales Executive', dept: 'Sales', desig: 'Corporate Sales Executive', name: 'Harish Kumar', branchId: 'br-erode' },
    { role: 'Reservation Executive', dept: 'Reservations', desig: 'Senior Reservations Executive', name: 'Kavitha Menon', branchId: 'br-erode' },
    { role: 'Reservation Executive', dept: 'Reservations', desig: 'Hotel Contracting Executive', name: 'Dinesh Reddy', branchId: 'br-cbe' },
    { role: 'Reservation Executive', dept: 'Reservations', desig: 'Ticketing Coordinator — Demo', name: 'Swathi Iyer', branchId: 'br-salem' },
    { role: 'Tour Operations Manager', dept: 'Tour Operations', desig: 'Tour Operations Manager', name: 'Rajesh Govindarajan', branchId: 'br-erode' },
    { role: 'Tour Coordinator', dept: 'Tour Operations', desig: 'Group Tour Coordinator', name: 'Manoj Chellappan', branchId: 'br-erode' },
    { role: 'Tour Coordinator', dept: 'Tour Operations', desig: 'South India Coordinator', name: 'Revathi Pillai', branchId: 'br-salem' },
    { role: 'Tour Coordinator', dept: 'Tour Operations', desig: 'International Ops Coordinator', name: 'Balaji Rao', branchId: 'br-cbe' },
    { role: 'Visa Documentation Executive', dept: 'Documentation', desig: 'Documentation Specialist', name: 'Pooja Sharma', branchId: 'br-cbe' },
    { role: 'Supplier Coordinator', dept: 'Supplier Coordination', desig: 'Supplier Relations Lead', name: 'Ganesh Anandan', branchId: 'br-erode' },
    { role: 'Supplier Coordinator', dept: 'Supplier Coordination', desig: 'Fleet & DMC Coordinator', name: 'Sangeetha Bose', branchId: 'br-salem' },
    { role: 'Accountant', dept: 'Accounts', desig: 'Senior Accountant', name: 'Suresh Thiagarajan', branchId: 'br-erode' },
    { role: 'Accountant', dept: 'Accounts', desig: 'Accounts Executive', name: 'Bhavani Patel', branchId: 'br-cbe' },
    { role: 'HR Manager', dept: 'Administration', desig: 'HR & People Operations', name: 'Gayathri Verma', branchId: 'br-erode' },
  ];

  const employees: Employee[] = rolePlan.map((p, i) => ({
    id: `emp-${i + 1}`,
    referenceNumber: `EMP-${String(i + 1).padStart(5, '0')}`,
    branchId: p.branchId || branches[i % 3].id,
    name: p.name || makeName(),
    designation: p.desig,
    department: p.dept,
    role: p.role,
    joiningDate: addDaysISO(today, -randInt(180, 1400)),
    employmentType: 'Full-Time',
    phone: makePhone(i + 10),
    email: makeEmail(p.name || `staff.${i}`, i + 1),
    basicSalary: 28000 + randInt(0, 8) * 5000,
    allowances: 5000 + randInt(0, 4) * 1500,
    commissionEligible: p.dept === 'Sales' || p.role === 'Branch Manager',
    status: i === 18 ? 'On Leave' : 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Karthik Sundaram',
    updatedBy: 'Karthik Sundaram',
  }));

  const consultants = employees.filter((e) => e.department === 'Sales');
  const coordinators = employees.filter((e) => e.department === 'Tour Operations');

  // 4. Destinations (23 rich domestic + international)
  const destinations: Destination[] = DEST_CATALOG.map((d, i) => ({
    id: `dest-${i + 1}`,
    branchId: 'br-erode',
    name: d.name,
    country: d.country,
    region: d.region,
    scope: d.scope,
    category: d.category,
    imageUrl: svgDestImage(d.name, d.c1, d.c2, d.em),
    description: `Curated ${d.scope.toLowerCase()} demonstration destination profile for ${d.name}, ${d.region}. Sample attractions and itineraries are fictional planning content.`,
    sampleAttractions: [
      `${d.name} Viewpoint & Scenic Loop`,
      `Heritage Square & Local Market`,
      `Signature Evening Cultural Experience`,
      `Nature Reserve / Coastal Promenade`,
    ],
    supportedTourCategories: ['Family Holiday', 'Group Tour', 'Honeymoon', 'Customized Holiday'],
    typicalDuration: d.dur,
    accentColor: d.c1,
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Karthik Sundaram',
    updatedBy: 'Karthik Sundaram',
  }));

  // 5. Tour Packages (23)
  const packages: TourPackage[] = PACKAGE_TEMPLATES.map((p, i) => {
    const dest = destinations.find((d) => d.name === p.dest) || destinations[0];
    const baseCost = Math.round(p.price * 0.76);
    return {
      id: `pkg-${i + 1}`,
      referenceNumber: `PKG-${String(i + 1).padStart(5, '0')}`,
      branchId: 'br-erode',
      name: p.name,
      destinationId: dest.id,
      destinationName: dest.name,
      scope: dest.scope,
      category: p.cat,
      days: p.days,
      nights: p.nights,
      minTravelers: 2,
      maxTravelers: dest.scope === 'Domestic' ? 36 : 24,
      accommodationCategory: p.price > 40000 ? '4-Star Demo Hotel' : '3-Star Demo Hotel',
      mealPlan: 'Breakfast & Dinner (MAP)',
      transportArrangement: dest.scope === 'International' ? 'Flight + Private Coach — Demo' : 'AC Tempo / Coach — Demo',
      baseEstimatedCost: baseCost,
      adultPrice: p.price,
      childPrice: Math.round(p.price * 0.7),
      infantPrice: Math.round(p.price * 0.15),
      singleSupplement: Math.round(p.price * 0.35),
      inclusions: [
        'Accommodation in selected hotel category (demo)',
        'Daily breakfast as per itinerary',
        'Local sightseeing transfers by private/shared vehicle',
        'Tour coordinator assistance',
      ],
      exclusions: [
        'Personal expenses, tips, and laundry',
        'Optional excursions not listed in itinerary',
        'Any statutory fees or live travel charges',
      ],
      cancellationPolicy: 'Demo policy: 30+ days 10% fee; 15–29 days 25% fee; under 15 days 50% fee.',
      imageUrl: dest.imageUrl,
      itineraryHighlights: [
        `Arrival & welcome orientation in ${dest.name}`,
        `Full-day signature sightseeing across ${dest.name}`,
        `Leisure exploration, local cuisine & souvenir shopping`,
      ],
      status: 'Active',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'Karthik Sundaram',
      updatedBy: 'Karthik Sundaram',
    };
  });

  // 6. Suppliers (32)
  const supplierNames = [
    'Blue Mountain Heritage Resorts — Demo', 'Emerald Valley Stays — Demo', 'Deccan Travels Fleet — Demo',
    'Southern Wings Air Desk — Demo', 'Royal Orchid DMC — Demo', 'Malabar Backwater Cruises — Demo',
    'Himalayan Ridge Hotels — Demo', 'Desert Pearl Camps — Demo', 'Coral Lagoon Resorts — Demo',
    'Kaveri Tourist Coaches — Demo', 'Meridian Asia DMC — Demo', 'Orchid Bay Singapore Partner — Demo',
    'Siam Sunset Tours — Demo', 'Gulf Horizon DMC — Demo', 'Ceylon Trails Partner — Demo',
    'Atoll Breeze Resorts — Demo', 'Ubud Haven Villas — Demo', 'Alpine Rail & Stay Demo',
    'Kongu Express Transport — Demo', 'Heritage Guides Collective — Demo', 'Coastal Flavors Dining — Demo',
    'Summit Adventure Outfitter — Demo', 'Sacred Routes Pilgrim Services — Demo', 'Golden Sands Goa Partner — Demo',
    'Snowpeak Kashmir DMC — Demo', 'Nilgiri Cab Network — Demo', 'Starline Bus & Rail Desk — Demo',
    'SafeTrip Admin Cover — Demo', 'Lotus Vietnam DMC — Demo', 'SkyBridge Events & MICE — Demo',
    'Kovai Luxury Vans — Demo', 'Temple City Hospitality — Demo',
  ];

  const suppliers: Supplier[] = supplierNames.map((name, i) => ({
    id: `sup-${i + 1}`,
    referenceNumber: `SUP-${String(i + 1).padStart(4, '0')}`,
    branchId: branches[i % 3].id,
    name,
    category: SUPPLIER_CATEGORIES[i % SUPPLIER_CATEGORIES.length],
    destinations: [destinations[i % destinations.length].name, destinations[(i + 3) % destinations.length].name],
    contactPerson: makeName(),
    phone: makePhone(i + 100),
    email: makeEmail(name.split(' ')[0], i + 100),
    address: `${randInt(12, 180)} Station Road, ${pick(CITIES)}`,
    paymentTermsDays: pick([7, 15, 21, 30]),
    currency: i % 5 === 0 ? 'USD' : 'INR',
    rating: Number((3.8 + rng() * 1.1).toFixed(1)),
    notes: 'Fictional supplier profile for demonstration purposes.',
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Ganesh Anandan',
    updatedBy: 'Ganesh Anandan',
  }));

  // 7. Hotel Partners (25)
  const hotelPartners: HotelPartner[] = destinations.slice(0, 23).map((d, i) => ({
    id: `hp-${i + 1}`,
    referenceNumber: `HTP-${String(i + 1).padStart(4, '0')}`,
    branchId: 'br-erode',
    supplierId: suppliers[i % suppliers.length].id,
    name: `Grand ${d.name} ${pick(['Regency', 'Resort', 'Retreat', 'Suites', 'Palace'])} — Demo`,
    destinationName: d.name,
    starCategory: d.scope === 'International' ? '4 Star' : pick(['3 Star', '4 Star']),
    roomCategories: ['Standard', 'Deluxe', 'Family Suite'],
    baseRoomRate: d.scope === 'International' ? randInt(7500, 14500) : randInt(2800, 6800),
    mealPlans: ['EP (Room Only)', 'CP (Breakfast)', 'MAP (Breakfast & Dinner)'],
    contactPerson: makeName(),
    phone: makePhone(i + 200),
    email: `reservations.${d.name.toLowerCase().replace(/\s+/g, '')}@example.com`,
    cancellationConditions: 'Demo: Free modification up to 7 days before check-in.',
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Kavitha Menon',
    updatedBy: 'Kavitha Menon',
  }));

  // 8. Customers (80) & Corporate Accounts (15)
  const corporateAccounts: CorporateAccount[] = Array.from({ length: 15 }, (_, i) => {
    const compNames = [
      'Kaveri Textiles Pvt Ltd', 'Bharathi Spinning Mills', 'Kongu Precision Tools',
      'Nilgiri Agro Foods', 'Apex Software Solutions', 'Meridian Logistics India',
      'Sri Sakthi Auto Components', 'Vellore MedTech Systems', 'Southern Power Controls',
      'Coimbatore Knitwear Exports', 'Erode Turmeric Traders Co', 'Salem Steel Works Demo',
      'GreenLeaf Energy Group', 'Astra Digital Labs', 'Lotus Pharma Distributors',
    ];
    return {
      id: `corp-${i + 1}`,
      referenceNumber: `CORP-${String(i + 1).padStart(4, '0')}`,
      branchId: branches[i % 3].id,
      companyName: `${compNames[i]} — Demo`,
      contactPerson: makeName(),
      phone: makePhone(i + 300),
      email: `traveldesk${i + 1}@example.com`,
      address: `${randInt(10, 95)} Industrial Estate, ${CITIES[i % 4]}`,
      city: CITIES[i % 4],
      creditLimit: randInt(3, 12) * 100000,
      paymentTermsDays: pick([15, 30, 45]),
      assignedConsultantId: consultants[i % consultants.length].id,
      contractedNotes: 'Negotiated demo corporate rates for annual offsite and conference travel.',
      notes: 'Fictional B2B account.',
      status: 'Active',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'Harish Kumar',
      updatedBy: 'Harish Kumar',
    };
  });

  const customers: Customer[] = Array.from({ length: 80 }, (_, i) => {
    const name = makeName();
    return {
      id: `cus-${i + 1}`,
      referenceNumber: `CUS-${String(i + 1).padStart(6, '0')}`,
      branchId: branches[i % 3].id,
      name,
      phone: makePhone(i + 400),
      email: makeEmail(name, i + 400),
      city: pick(CITIES),
      district: 'Erode',
      state: 'Tamil Nadu',
      preferredLanguage: pick(['Tamil', 'English', 'Malayalam', 'Telugu']),
      preferredDestinations: [pick(destinations).name, pick(destinations).name].filter(
        (v, idx, arr) => arr.indexOf(v) === idx,
      ),
      travelPreferences: pick(['Relaxed Family Pace', 'Vegetarian Meals Preferred', 'Window Seats', '4-Star Stays']),
      category: CUSTOMER_CATEGORIES[i % CUSTOMER_CATEGORIES.length],
      assignedConsultantId: consultants[i % consultants.length].id,
      notes: 'Fictional CRM customer record.',
      status: i === 79 ? 'Archived' : 'Active',
      createdAt: addDaysISO(today, -randInt(10, 300)),
      updatedAt: nowIso,
      createdBy: consultants[i % consultants.length].name,
      updatedBy: consultants[i % consultants.length].name,
    };
  });

  // 9. Leads (120) & Lead Activities
  const leads: Lead[] = [];
  const leadActivities: LeadActivity[] = [];
  for (let i = 0; i < 120; i++) {
    const cus = customers[i % customers.length];
    const dest = destinations[i % destinations.length];
    const stage = i < 10
      ? 'New Lead'
      : i < 22
        ? 'Contacted'
        : i < 34
          ? 'Qualified'
          : i < 46
            ? 'Requirements Collected'
            : i < 58
              ? 'Itinerary Preparing'
              : i < 70
                ? 'Quotation Ready'
                : i < 82
                  ? 'Quotation Sent — Demo'
                  : i < 94
                    ? 'Negotiation'
                    : i < 108
                      ? 'Booking Confirmed'
                      : 'Lost';
    const consultant = consultants[i % consultants.length];
    const id = `lead-${i + 1}`;
    const ref = `LEAD-${String(i + 1).padStart(6, '0')}`;
    const adults = randInt(2, 6);
    const children = rng() > 0.55 ? randInt(1, 2) : 0;
    const budget = (dest.scope === 'International' ? randInt(80, 260) : randInt(20, 90)) * 1000;
    const followOffset = i % 9 === 0 ? 0 : i % 7 === 0 ? -randInt(1, 5) : randInt(1, 14);

    leads.push({
      id,
      referenceNumber: ref,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      phone: cus.phone,
      email: cus.email,
      homeCity: cus.city,
      destinationInterest: dest.name,
      travelCategory: pick(TRAVEL_CATEGORIES),
      travelMonth: pick(MONTHS),
      preferredStartDate: addDaysISO(today, randInt(12, 120)),
      preferredEndDate: addDaysISO(today, randInt(125, 132)),
      adults,
      children,
      approxBudget: budget,
      source: pick(LEAD_SOURCES),
      assignedConsultantId: consultant.id,
      priority: pick(PRIORITIES),
      followUpDate: addDaysISO(today, followOffset),
      stage,
      requirements: `Interested in ${dest.name} (${adults} adults${children ? `, ${children} children` : ''}) with comfortable accommodation.`,
      notes: 'Demonstration lead record.',
      lostReason: stage === 'Lost' ? pick(LOST_LEAD_REASONS) : undefined,
      status: stage === 'Lost' ? 'Lost' : stage === 'Booking Confirmed' ? 'Converted' : 'Active',
      createdAt: addDaysISO(today, -randInt(1, 60)),
      updatedAt: nowIso,
      createdBy: consultant.name,
      updatedBy: consultant.name,
    });

    leadActivities.push({
      id: `la-${i + 1}`,
      leadId: id,
      type: 'Stage Update',
      description: `Lead ${ref} recorded at stage "${stage}" by ${consultant.name}.`,
      toStage: stage,
      performedBy: consultant.name,
      timestamp: addDaysISO(today, -randInt(0, 15)) + 'T10:30:00.000Z',
    });
  }

  // 10. Enquiries (65)
  const enquiries: Enquiry[] = Array.from({ length: 65 }, (_, i) => {
    const lead = leads[i + 20];
    const dest = destinations.find((d) => d.name === lead.destinationInterest) || destinations[0];
    const start = addDaysISO(today, randInt(10, 110));
    const end = addDaysISO(start, randInt(2, 6));
    return {
      id: `enq-${i + 1}`,
      referenceNumber: `ENQ-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: lead.branchId,
      leadId: lead.id,
      customerId: lead.customerId || customers[i].id,
      customerName: lead.customerName,
      destination: dest.name,
      alternativeDestinations: destinations[(i + 4) % destinations.length].name,
      originCity: lead.homeCity,
      travelCategory: lead.travelCategory,
      startDate: start,
      endDate: end,
      flexibleDates: i % 3 === 0,
      adults: lead.adults,
      children: lead.children,
      infants: i % 10 === 0 ? 1 : 0,
      accommodationCategory: pick(['3-Star Standard', '4-Star Deluxe', 'Boutique Resort']),
      mealPlan: pick(['CP (Breakfast)', 'MAP (Breakfast & Dinner)']),
      transportPreference: dest.scope === 'International' ? 'Flight + Private Coach' : 'AC Innova / Tempo Traveller',
      sightseeingPreferences: 'Family-friendly highlights and scenic viewpoints',
      budgetMin: Math.round(lead.approxBudget * 0.8),
      budgetMax: Math.round(lead.approxBudget * 1.15),
      specialRequirements: 'Prefer early check-in where feasible (demo note).',
      assignedConsultantId: lead.assignedConsultantId,
      status: i < 10 ? 'Open' : i < 22 ? 'Requirements Collected' : i < 38 ? 'Quotation Ready' : 'Converted',
      createdAt: addDaysISO(today, -randInt(2, 45)),
      updatedAt: nowIso,
      createdBy: 'Divya Rajagopal',
      updatedBy: 'Divya Rajagopal',
    };
  });

  // 11. Follow-ups (80)
  const followUps: FollowUp[] = Array.from({ length: 80 }, (_, i) => {
    const lead = leads[i % 90];
    const offset = i < 15 ? 0 : i < 30 ? -randInt(1, 6) : randInt(1, 14);
    const status =
      i >= 60
        ? 'Completed'
        : offset < 0
          ? 'Overdue'
          : offset === 0
            ? 'Due'
            : 'Scheduled';
    return {
      id: `fup-${i + 1}`,
      referenceNumber: `FUP-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: lead.branchId,
      entityType: 'Lead',
      entityId: lead.id,
      customerId: lead.customerId,
      customerName: lead.customerName,
      relatedRef: lead.referenceNumber,
      assignedEmployeeId: lead.assignedConsultantId,
      followUpDate: addDaysISO(today, offset),
      followUpTime: pick(['10:00', '11:30', '14:00', '15:30', '17:00']),
      category: pick(FOLLOW_UP_CATEGORIES),
      discussionNotes: `Simulated follow-up regarding ${lead.destinationInterest} itinerary and budget options.`,
      nextAction: status === 'Completed' ? 'No further action needed' : 'Share revised quotation options — Demo',
      priority: lead.priority,
      status,
      createdAt: addDaysISO(today, -randInt(1, 20)),
      updatedAt: nowIso,
      createdBy: 'Karthik Sundaram',
      updatedBy: 'Karthik Sundaram',
    };
  });

  // 12. Itineraries (25)
  const itineraries: Itinerary[] = Array.from({ length: 25 }, (_, i) => {
    const pkg = packages[i % packages.length];
    const cus = customers[i % customers.length];
    const start = addDaysISO(today, randInt(10, 90));
    const end = addDaysISO(start, pkg.days - 1);
    const days: ItineraryDay[] = Array.from({ length: pkg.days }, (_, dIdx) => ({
      id: `itn-${i + 1}-d-${dIdx + 1}`,
      dayNumber: dIdx + 1,
      date: addDaysISO(start, dIdx),
      location: pkg.destinationName,
      title:
        dIdx === 0
          ? `Arrival in ${pkg.destinationName} & Hotel Check-in`
          : dIdx === pkg.days - 1
            ? `Leisure Morning & Departure`
            : `${pkg.destinationName} Signature Sightseeing — Day ${dIdx + 1}`,
      description: `Curated demonstration plan covering highlights of ${pkg.destinationName}.`,
      arrivalNotes: dIdx === 0 ? 'Meet & greet placeholder at arrival point.' : '',
      departureNotes: dIdx === pkg.days - 1 ? 'Check-out at 11:00 AM (demo).' : '',
      hotelName: hotelPartners[i % hotelPartners.length].name,
      mealInclusions: dIdx === 0 ? 'Dinner' : dIdx === pkg.days - 1 ? 'Breakfast' : 'Breakfast & Dinner',
      notes: 'Planning estimate — not verified real-world travel timing.',
      activities: [
        {
          id: `act-${i + 1}-${dIdx + 1}-1`,
          title: dIdx === 0 ? 'Private Transfer to Hotel' : `${pkg.destinationName} Heritage & Viewpoints`,
          location: pkg.destinationName,
          suggestedTime: dIdx === 0 ? '14:00' : '09:30',
          description: 'Guided exploration with photo stops.',
          duration: '3 hrs',
          type: dIdx === 0 ? 'Transfer' : 'Sightseeing',
          costBasis: 'Per Person',
          unitCost: dIdx === 0 ? 450 : 900,
          applicableCount: 4,
          included: true,
        },
        {
          id: `act-${i + 1}-${dIdx + 1}-2`,
          title: dIdx === pkg.days - 1 ? 'Return Transfer' : 'Evening Market & Local Experience',
          location: pkg.destinationName,
          suggestedTime: dIdx === pkg.days - 1 ? '13:00' : '16:30',
          description: 'Leisure time and local cuisine tasting.',
          duration: '2 hrs',
          type: dIdx === pkg.days - 1 ? 'Transfer' : 'Excursion',
          costBasis: 'Per Group',
          unitCost: 1500,
          applicableCount: 1,
          included: true,
        },
      ],
    }));

    const costPerAdult = Math.round(pkg.baseEstimatedCost);
    return {
      id: `itn-${i + 1}`,
      referenceNumber: `ITN-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: cus.branchId,
      name: `${pkg.name} — Custom Plan`,
      customerId: cus.id,
      customerName: cus.name,
      enquiryId: enquiries[i % enquiries.length].id,
      packageId: pkg.id,
      destinationId: pkg.destinationId,
      destinationName: pkg.destinationName,
      originCity: cus.city,
      startDate: start,
      endDate: end,
      adults: 4,
      children: 1,
      infants: 0,
      accommodationPreference: pkg.accommodationCategory,
      mealPreference: pkg.mealPlan,
      assignedConsultantId: consultants[i % consultants.length].id,
      days,
      costComponents: [
        {
          id: `cc-${i + 1}-1`,
          itineraryId: `itn-${i + 1}`,
          category: 'Accommodation',
          supplierId: suppliers[i % suppliers.length].id,
          supplierName: hotelPartners[i % hotelPartners.length].name,
          description: `${pkg.nights} night(s) double sharing rooms`,
          quantity: 2,
          unitCost: hotelPartners[i % hotelPartners.length].baseRoomRate,
          durationMultiplier: pkg.nights,
          currency: 'INR',
          exchangeRate: 1,
          costBasis: 'Per Room',
          isOptional: false,
          notes: 'Demo room estimate',
        },
        {
          id: `cc-${i + 1}-2`,
          itineraryId: `itn-${i + 1}`,
          category: 'Transportation',
          supplierId: suppliers[(i + 2) % suppliers.length].id,
          supplierName: 'Deccan Travels Fleet — Demo',
          description: 'Local transfers & sightseeing vehicle',
          quantity: 1,
          unitCost: 3500,
          durationMultiplier: pkg.days,
          currency: 'INR',
          exchangeRate: 1,
          costBasis: 'Per Day',
          isOptional: false,
          notes: 'AC vehicle estimate',
        },
        {
          id: `cc-${i + 1}-3`,
          itineraryId: `itn-${i + 1}`,
          category: 'Sightseeing',
          supplierId: suppliers[(i + 4) % suppliers.length].id,
          supplierName: suppliers[(i + 4) % suppliers.length].name,
          description: 'Entry tickets & guided tours',
          quantity: 5,
          unitCost: Math.max(800, Math.round(costPerAdult * 0.12)),
          durationMultiplier: 1,
          currency: 'INR',
          exchangeRate: 1,
          costBasis: 'Per Person',
          isOptional: false,
          notes: '',
        },
      ],
      proposedSellingPrice: pkg.adultPrice * 4 + pkg.childPrice,
      isTemplate: i < 5,
      status: i < 20 ? 'Ready' : 'Draft',
      createdAt: addDaysISO(today, -randInt(1, 20)),
      updatedAt: nowIso,
      createdBy: 'Divya Rajagopal',
      updatedBy: 'Divya Rajagopal',
    };
  });

  // 13. Quotations (50)
  const quotations: Quotation[] = Array.from({ length: 50 }, (_, i) => {
    const itn = itineraries[i % itineraries.length];
    const pkg = packages[i % packages.length];
    const cus = customers[i % customers.length];
    const adults = randInt(2, 6);
    const children = rng() > 0.6 ? randInt(1, 2) : 0;
    const subtotal = pkg.adultPrice * adults + pkg.childPrice * children;
    const discount = i % 5 === 0 ? Math.round(subtotal * 0.05) : 0;
    const taxable = subtotal - discount;
    const taxRate = 5;
    const taxAmount = roundMoney(taxable * (taxRate / 100));
    const totalAmount = roundMoney(taxable + taxAmount);
    const estCost = Math.round(taxable * (0.72 + (i % 6) * 0.02));
    const status: Quotation['status'] =
      i < 6
        ? 'Draft'
        : i < 12
          ? 'Approval Required'
          : i < 20
            ? 'Shared — Demo'
            : i < 26
              ? 'Expired'
              : i < 32
                ? 'Accepted — Demo'
                : 'Converted to Booking';
    return {
      id: `quo-${i + 1}`,
      referenceNumber: `QUO-2026-${String(i + 1).padStart(5, '0')}`,
      version: i % 8 === 0 ? 2 : 1,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      enquiryId: enquiries[i % enquiries.length].id,
      itineraryId: itn.id,
      packageId: pkg.id,
      destinationName: pkg.destinationName,
      title: `${pkg.name} Quotation`,
      travelStartDate: addDaysISO(today, randInt(10, 95)),
      travelEndDate: addDaysISO(today, randInt(96, 102)),
      adults,
      children,
      infants: 0,
      accommodationOption: pkg.accommodationCategory,
      estimatedSupplierCost: estCost,
      subtotal,
      discount,
      taxRate,
      taxAmount,
      totalAmount,
      depositRequired: Math.round(totalAmount * 0.25),
      validUntil: status === 'Expired' ? addDaysISO(today, -randInt(2, 10)) : addDaysISO(today, randInt(3, 14)),
      paymentTerms: '25% deposit on confirmation, balance 15 days prior to departure (demo).',
      cancellationConditions: pkg.cancellationPolicy,
      inclusions: pkg.inclusions,
      exclusions: pkg.exclusions,
      notes: 'Demonstration quotation — not a genuine travel offer.',
      assignedConsultantId: consultants[i % consultants.length].id,
      itinerarySnapshot: itn.days,
      status,
      createdAt: addDaysISO(today, -randInt(1, 35)),
      updatedAt: nowIso,
      createdBy: consultants[i % consultants.length].name,
      updatedBy: consultants[i % consultants.length].name,
    };
  });

  // 14. Fixed Departures (18)
  const departures: Departure[] = Array.from({ length: 18 }, (_, i) => {
    const pkg = packages[i % packages.length];
    const start = addDaysISO(today, i < 4 ? -randInt(15, 45) : randInt(5, 110));
    const end = addDaysISO(start, pkg.days - 1);
    const totalCap = pkg.scope === 'International' ? 20 : 28;
    const confirmed = i < 4 ? totalCap - 4 : randInt(6, totalCap - 4);
    const tentative = i < 4 ? 0 : randInt(0, 3);
    const avail = Math.max(0, totalCap - confirmed - tentative);
    return {
      id: `dep-${i + 1}`,
      referenceNumber: `DEP-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: branches[i % 3].id,
      packageId: pkg.id,
      packageName: pkg.name,
      destinationName: pkg.destinationName,
      originCity: branches[i % 3].city,
      departureDate: start,
      returnDate: end,
      minGroupSize: 10,
      totalCapacity: totalCap,
      confirmedTravelers: confirmed,
      tentativeTravelers: tentative,
      availableCapacity: avail,
      sellingPrice: pkg.adultPrice,
      coordinatorId: coordinators[i % coordinators.length].id,
      guideId: `gde-${(i % 14) + 1}`,
      vehicleId: `veh-${(i % 20) + 1}`,
      bookingDeadline: addDaysISO(start, -7),
      notes: 'Fixed group departure demo record.',
      status: i < 4 ? 'Completed' : avail === 0 ? 'Fully Booked' : i < 10 ? 'Confirmed' : 'Open for Booking — Demo',
      createdAt: addDaysISO(today, -randInt(15, 60)),
      updatedAt: nowIso,
      createdBy: 'Rajesh Govindarajan',
      updatedBy: 'Rajesh Govindarajan',
    };
  });

  // 15. Bookings (55) + Travelers (140) + Invoices (55) + Payments (80) + Installments
  const bookings: Booking[] = [];
  const travelers: Traveler[] = [];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const installments: Installment[] = [];

  for (let i = 0; i < 55; i++) {
    const pkg = packages[i % packages.length];
    const cus = customers[i % customers.length];
    const isCompleted = i < 16;
    const isCancelled = i >= 50;
    const depOffset = isCompleted ? -randInt(12, 160) : randInt(3, 95);
    const bookingDate = addDaysISO(today, isCompleted ? depOffset - randInt(15, 45) : -randInt(2, 55));
    const depDate = addDaysISO(today, depOffset);
    const retDate = addDaysISO(depDate, pkg.days - 1);
    const adults = randInt(2, 4);
    const children = rng() > 0.65 ? 1 : 0;
    const totalTrv = adults + children;
    const gross = pkg.adultPrice * adults + pkg.childPrice * children;
    const discount = i % 6 === 0 ? Math.round(gross * 0.04) : 0;
    const net = gross - discount;
    const tax = roundMoney(net * 0.05);
    const total = roundMoney(net + tax);
    const depositReq = Math.round(total * 0.25);
    const estCost = Math.round(net * (i % 11 === 0 ? 0.91 : 0.73)); // some low-margin for attention panel
    const confCost = isCompleted ? Math.round(estCost * (0.97 + rng() * 0.06)) : Math.round(estCost * 0.85);

    const status: Booking['status'] = isCancelled
      ? 'Cancelled'
      : isCompleted
        ? 'Completed'
        : i < 24
          ? 'Ready for Departure'
          : i < 36
            ? 'Arrangements in Progress'
            : i < 45
              ? 'Confirmed'
              : 'Pending Deposit';

    const paidRatio = isCancelled ? 0.25 : isCompleted ? 1 : status === 'Pending Deposit' ? 0 : pick([0.25, 0.5, 0.75, 1]);
    const amountPaid = roundMoney(total * paidRatio);
    const outstanding = roundMoney(Math.max(0, total - amountPaid));
    const bkId = `bk-${i + 1}`;
    const bkRef = `BK-2026-${String(i + 1).padStart(5, '0')}`;

    bookings.push({
      id: bkId,
      referenceNumber: bkRef,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      corporateAccountId: i % 9 === 0 ? corporateAccounts[i % corporateAccounts.length].id : undefined,
      quotationId: i < 50 ? quotations[i].id : undefined,
      packageId: pkg.id,
      packageName: pkg.name,
      itineraryId: itineraries[i % itineraries.length].id,
      departureId: i % 3 === 0 ? departures[i % departures.length].id : undefined,
      destinationName: pkg.destinationName,
      scope: pkg.scope,
      travelCategory: pkg.category,
      bookingDate,
      departureDate: depDate,
      returnDate: retDate,
      adults,
      children,
      infants: 0,
      totalTravelers: totalTrv,
      grossSellingAmount: gross,
      discount,
      netSellingAmount: net,
      taxAmount: tax,
      totalBookingValue: total,
      depositRequired: depositReq,
      amountPaid,
      outstandingAmount: outstanding,
      estimatedSupplierCost: estCost,
      confirmedSupplierCost: confCost,
      directExpenses: i % 4 === 0 ? randInt(500, 2500) : 0,
      assignedConsultantId: consultants[i % consultants.length].id,
      assignedCoordinatorId: coordinators[i % coordinators.length].id,
      supplierStatus: isCompleted ? 'Completed' : i % 2 === 0 ? 'Confirmed — Demo' : 'In Progress',
      specialRequirements: 'Fictional booking demonstration.',
      status,
      createdAt: bookingDate + 'T09:30:00.000Z',
      updatedAt: nowIso,
      createdBy: consultants[i % consultants.length].name,
      updatedBy: consultants[i % consultants.length].name,
    });

    // Travelers for each booking
    for (let t = 0; t < totalTrv; t++) {
      const tIdx = travelers.length + 1;
      const isChild = t >= adults;
      travelers.push({
        id: `trv-${tIdx}`,
        referenceNumber: `TRV-${String(tIdx).padStart(6, '0')}`,
        branchId: cus.branchId,
        bookingId: bkId,
        bookingRef: bkRef,
        destinationName: pkg.destinationName,
        departureDate: depDate,
        name: t === 0 ? cus.name : makeName(),
        age: isChild ? randInt(5, 11) : randInt(24, 62),
        gender: t % 2 === 0 ? 'Male' : 'Female',
        category: isChild ? 'Child' : 'Adult',
        nationality: 'Indian (Demo)',
        phone: makePhone(tIdx + 600),
        emergencyContact: makePhone(tIdx + 900),
        roomGroupLabel: `Room-${Math.floor(t / 2) + 1}`,
        mealPreference: pick(['Vegetarian', 'Non-Vegetarian', 'Jain']),
        accessibilityNotes: '',
        documentStatus: isCompleted ? 'Completed' : pick(['Completed', 'Pending', 'Received — Demo']),
        status: isCancelled ? 'Cancelled' : 'Active',
        createdAt: bookingDate + 'T10:00:00.000Z',
        updatedAt: nowIso,
        createdBy: 'Kavitha Menon',
        updatedBy: 'Kavitha Menon',
      });
    }

    // Invoice for each booking
    const invId = `inv-${i + 1}`;
    const invRef = `INV-2026-${String(i + 1).padStart(5, '0')}`;
    const invStatus: Invoice['status'] = isCancelled
      ? 'Cancelled'
      : outstanding <= 0
        ? 'Paid'
        : amountPaid > 0
          ? 'Partially Paid'
          : depDate < today
            ? 'Overdue'
            : 'Issued';
    invoices.push({
      id: invId,
      referenceNumber: invRef,
      branchId: cus.branchId,
      customerId: cus.id,
      customerName: cus.name,
      bookingId: bkId,
      bookingRef: bkRef,
      destinationName: pkg.destinationName,
      invoiceDate: bookingDate,
      dueDate: addDaysISO(depDate, -7),
      lines: [
        {
          id: `inl-${i + 1}-1`,
          category: 'Tour Package',
          description: `${pkg.name} (${adults} Adults${children ? `, ${children} Child` : ''})`,
          quantity: 1,
          unitPrice: gross,
          discount,
          taxRate: 5,
          lineTotal: net,
          taxAmount: tax,
        },
      ],
      subtotal: gross,
      discountTotal: discount,
      taxTotal: tax,
      totalAmount: total,
      amountPaid,
      creditAdjusted: 0,
      outstandingAmount: outstanding,
      paymentTerms: 'Balance due 7 days before departure (demo).',
      notes: 'Demonstration invoice — not a tax invoice.',
      status: invStatus,
      createdAt: bookingDate + 'T11:00:00.000Z',
      updatedAt: nowIso,
      createdBy: 'Suresh Thiagarajan',
      updatedBy: 'Suresh Thiagarajan',
    });

    // Payments
    if (amountPaid > 0) {
      const pmt1Amt = amountPaid === total && !isCancelled ? Math.round(total * 0.25) : amountPaid;
      const p1Id = `pmt-${payments.length + 1}`;
      payments.push({
        id: p1Id,
        referenceNumber: `RCT-2026-${String(payments.length + 1).padStart(5, '0')}`,
        branchId: cus.branchId,
        customerId: cus.id,
        customerName: cus.name,
        bookingId: bkId,
        bookingRef: bkRef,
        invoiceId: invId,
        invoiceRef: invRef,
        isDeposit: true,
        amount: pmt1Amt,
        paymentDate: bookingDate,
        method: pick(PAYMENT_METHODS),
        transactionRef: `DEMO-TXN-${10000 + payments.length}`,
        notes: 'Initial booking deposit — simulated.',
        status: 'Recorded — Demo',
        createdAt: bookingDate + 'T12:00:00.000Z',
        updatedAt: nowIso,
        createdBy: 'Suresh Thiagarajan',
        updatedBy: 'Suresh Thiagarajan',
      });

      if (amountPaid > pmt1Amt) {
        const p2Amt = roundMoney(amountPaid - pmt1Amt);
        const p2Date = addDaysISO(bookingDate, randInt(4, 15));
        payments.push({
          id: `pmt-${payments.length + 1}`,
          referenceNumber: `RCT-2026-${String(payments.length + 1).padStart(5, '0')}`,
          branchId: cus.branchId,
          customerId: cus.id,
          customerName: cus.name,
          bookingId: bkId,
          bookingRef: bkRef,
          invoiceId: invId,
          invoiceRef: invRef,
          isDeposit: false,
          amount: p2Amt,
          paymentDate: p2Date > today ? today : p2Date,
          method: pick(PAYMENT_METHODS),
          transactionRef: `DEMO-TXN-${10000 + payments.length}`,
          notes: 'Balance installment — simulated.',
          status: 'Recorded — Demo',
          createdAt: (p2Date > today ? today : p2Date) + 'T14:00:00.000Z',
          updatedAt: nowIso,
          createdBy: 'Bhavani Patel',
          updatedBy: 'Bhavani Patel',
        });
      }
    }

    // Installment schedule for non-cancelled bookings
    if (!isCancelled && i < 20) {
      const half = roundMoney(total / 2);
      installments.push({
        id: `ins-${i + 1}-1`,
        branchId: cus.branchId,
        bookingId: bkId,
        bookingRef: bkRef,
        customerId: cus.id,
        customerName: cus.name,
        installmentNumber: 1,
        label: 'Booking Deposit',
        dueDate: bookingDate,
        scheduledAmount: depositReq,
        paidAmount: Math.min(amountPaid, depositReq),
        status: amountPaid >= depositReq ? 'Paid' : bookingDate < today ? 'Overdue' : 'Due',
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: 'Suresh Thiagarajan',
        updatedBy: 'Suresh Thiagarajan',
      });
      installments.push({
        id: `ins-${i + 1}-2`,
        branchId: cus.branchId,
        bookingId: bkId,
        bookingRef: bkRef,
        customerId: cus.id,
        customerName: cus.name,
        installmentNumber: 2,
        label: 'Pre-Departure Balance',
        dueDate: addDaysISO(depDate, -10),
        scheduledAmount: roundMoney(total - depositReq),
        paidAmount: Math.max(0, roundMoney(amountPaid - depositReq)),
        status:
          amountPaid >= total
            ? 'Paid'
            : addDaysISO(depDate, -10) < today
              ? 'Overdue'
              : amountPaid > depositReq
                ? 'Partially Paid'
                : 'Upcoming',
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: 'Suresh Thiagarajan',
        updatedBy: 'Suresh Thiagarajan',
      });
    }
  }

  // 16. Fleet: Vehicles (20), Drivers (16), Guides (14)
  const vehicles: Vehicle[] = Array.from({ length: 20 }, (_, i) => ({
    id: `veh-${i + 1}`,
    referenceNumber: `VEH-${String(i + 1).padStart(4, '0')}`,
    branchId: branches[i % 3].id,
    category: VEHICLE_CATEGORIES[i % VEHICLE_CATEGORIES.length],
    modelName: pick(['Innova Crysta', 'Tempo Traveller 17S', 'Force Urbania', 'AC Mini Coach 25S', 'Etios Sedan', 'Volvo 40S Coach']),
    seatCapacity: pick([4, 7, 12, 17, 25, 40]),
    supplierId: suppliers[i % suppliers.length].id,
    supplierName: suppliers[i % suppliers.length].name,
    registrationPlaceholder: `TN-33-XX-${1000 + i}`,
    defaultDriverName: makeName(),
    dailyPrice: randInt(22, 95) * 100,
    fixedRoutePrice: randInt(45, 160) * 100,
    status: i % 5 === 0 ? 'Assigned' : 'Available',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Sangeetha Bose',
    updatedBy: 'Sangeetha Bose',
  }));

  const drivers: Driver[] = Array.from({ length: 16 }, (_, i) => ({
    id: `drv-${i + 1}`,
    referenceNumber: `DRV-${String(i + 1).padStart(4, '0')}`,
    branchId: branches[i % 3].id,
    name: makeName(),
    phone: makePhone(i + 1200),
    licensePlaceholder: `DL-DEMO-${2020 + (i % 5)}-${100 + i}`,
    languages: pick(['Tamil, English', 'Tamil, Malayalam', 'Tamil, Hindi, English']),
    supplierId: suppliers[i % suppliers.length].id,
    status: 'Available',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Sangeetha Bose',
    updatedBy: 'Sangeetha Bose',
  }));

  const guides: Guide[] = Array.from({ length: 14 }, (_, i) => ({
    id: `gde-${i + 1}`,
    referenceNumber: `GDE-${String(i + 1).padStart(4, '0')}`,
    branchId: branches[i % 3].id,
    name: makeName(),
    destinationName: destinations[i % destinations.length].name,
    languages: ['English', pick(['Tamil', 'Hindi', 'Malayalam'])],
    supplierId: suppliers[i % suppliers.length].id,
    phone: makePhone(i + 1300),
    dailyFee: randInt(15, 35) * 100,
    status: 'Available',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Manoj Chellappan',
    updatedBy: 'Manoj Chellappan',
  }));

  // 17. Hotel Arrangements, Rooming Groups, Transport, Vehicle & Guide Assignments, Docs, Vouchers
  const hotelArrangements: HotelArrangement[] = [];
  const roomingGroups: RoomingGroup[] = [];
  const transportArrangements: TransportArrangement[] = [];
  const vehicleAssignments: VehicleAssignment[] = [];
  const guideAssignments: GuideAssignment[] = [];
  const documentStatuses: TravelDocumentStatus[] = [];
  const vouchers: TravelVoucher[] = [];

  bookings.slice(0, 40).forEach((bk, i) => {
    const hp = hotelPartners.find((h) => h.destinationName === bk.destinationName) || hotelPartners[i % hotelPartners.length];
    const nights = Math.max(1, Math.round((new Date(bk.returnDate).getTime() - new Date(bk.departureDate).getTime()) / 86400000));
    const rooms = Math.max(1, Math.ceil(bk.totalTravelers / 2));
    const nightlyCost = hp.baseRoomRate;
    const haId = `ha-${i + 1}`;

    hotelArrangements.push({
      id: haId,
      referenceNumber: `HTL-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      hotelPartnerId: hp.id,
      hotelName: hp.name,
      destinationName: bk.destinationName,
      checkInDate: bk.departureDate,
      checkOutDate: bk.returnDate,
      nights,
      roomType: 'Deluxe',
      roomsCount: rooms,
      guestOccupancy: bk.totalTravelers,
      mealPlan: 'MAP (Breakfast & Dinner)',
      nightlyCost,
      totalSupplierCost: nightlyCost * rooms * nights,
      confirmationRef: `DEMO-HTL-${5000 + i}`,
      notes: 'Simulated hotel arrangement.',
      status: bk.status === 'Completed' ? 'Completed' : i % 3 === 0 ? 'Awaiting Confirmation' : 'Confirmed — Demo',
      createdAt: bk.createdAt,
      updatedAt: nowIso,
      createdBy: 'Kavitha Menon',
      updatedBy: 'Kavitha Menon',
    });

    const bkTrvs = travelers.filter((t) => t.bookingId === bk.id);
    if (i < 20 && bkTrvs.length > 0) {
      roomingGroups.push({
        id: `rg-${i + 1}`,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        hotelArrangementId: haId,
        roomLabel: `Room ${i + 1}A`,
        roomType: bkTrvs.length === 1 ? 'Single' : bkTrvs.length === 2 ? 'Double' : 'Family',
        capacity: Math.max(2, bkTrvs.length),
        travelerIds: bkTrvs.slice(0, 2).map((t) => t.id),
        extraBed: bkTrvs.length > 2,
        notes: 'Demo rooming allocation',
      });
    }

    const mode: TransportArrangement['mode'] =
      bk.scope === 'International' ? 'Flight' : pick(['Train', 'Bus', 'Ground Transfer']);
    transportArrangements.push({
      id: `tr-${i + 1}`,
      referenceNumber: `TRN-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      mode,
      operatorName: mode === 'Flight' ? 'Demo SkyLine Airways' : mode === 'Train' ? 'Rail Express (Demo)' : 'Kongu Travels Demo',
      transportCode: mode === 'Flight' ? `DL-${300 + i}` : mode === 'Train' ? `TRN-${12600 + i}` : `BUS-${40 + i}`,
      fromLocation: 'Coimbatore',
      toLocation: bk.destinationName,
      departureDateTime: `${bk.departureDate}T08:00`,
      arrivalDateTime: `${bk.departureDate}T13:30`,
      travelerCount: bk.totalTravelers,
      serviceClass: mode === 'Flight' ? 'Economy (Demo)' : 'AC Executive',
      reservationRef: `DEMO-TRN-${7000 + i}`,
      baggageOrSeatNotes: '15 kg cabin note (demo)',
      estimatedCost: mode === 'Flight' ? bk.totalTravelers * 11000 : bk.totalTravelers * 2200,
      confirmedCost: mode === 'Flight' ? bk.totalTravelers * 10800 : bk.totalTravelers * 2100,
      notes: 'Not an authentic ticket or GDS record.',
      status: bk.status === 'Completed' ? 'Completed' : i % 4 === 0 ? 'Awaiting Confirmation' : 'Confirmed — Demo',
      createdAt: bk.createdAt,
      updatedAt: nowIso,
      createdBy: 'Swathi Iyer',
      updatedBy: 'Swathi Iyer',
    });

    if (i < 16) {
      const veh = vehicles[i % vehicles.length];
      const drv = drivers[i % drivers.length];
      vehicleAssignments.push({
        id: `vas-${i + 1}`,
        referenceNumber: `VAS-2026-${String(i + 1).padStart(5, '0')}`,
        branchId: bk.branchId,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        vehicleId: veh.id,
        vehicleName: `${veh.modelName} (${veh.registrationPlaceholder})`,
        driverId: drv.id,
        driverName: drv.name,
        pickupCity: 'Erode',
        dropLocation: bk.destinationName,
        startDate: bk.departureDate,
        endDate: bk.returnDate,
        travelerCount: bk.totalTravelers,
        contractedCost: veh.dailyPrice * nights,
        notes: 'Demo ground transport assignment.',
        status: bk.status === 'Completed' ? 'Completed' : 'Confirmed — Demo',
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: 'Sangeetha Bose',
        updatedBy: 'Sangeetha Bose',
      });
    }

    if (i < 12) {
      const gde = guides[i % guides.length];
      guideAssignments.push({
        id: `gas-${i + 1}`,
        referenceNumber: `GAS-2026-${String(i + 1).padStart(5, '0')}`,
        branchId: bk.branchId,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        guideId: gde.id,
        guideName: gde.name,
        coordinatorId: bk.assignedCoordinatorId || coordinators[0].id,
        destinationName: bk.destinationName,
        startDate: bk.departureDate,
        endDate: bk.returnDate,
        contractedFee: gde.dailyFee * nights,
        notes: 'Fictional guide assignment.',
        status: bk.status === 'Completed' ? 'Completed' : 'Assigned',
        createdAt: nowIso,
        updatedAt: nowIso,
        createdBy: 'Manoj Chellappan',
        updatedBy: 'Manoj Chellappan',
      });
    }

    documentStatuses.push({
      id: `doc-${i + 1}`,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      travelerId: bkTrvs[0]?.id,
      travelerName: bk.customerName,
      destinationName: bk.destinationName,
      category: bk.scope === 'International' ? 'Visa Status Placeholder' : pick(DOCUMENT_CATEGORIES),
      requiredByDate: addDaysISO(bk.departureDate, -10),
      assignedExecutiveId: employees[20].id,
      fictionalRef: `DOC-REF-${4000 + i}`,
      notes: 'Administrative status tracker only — no real document uploaded.',
      status: bk.status === 'Completed' ? 'Completed' : i % 3 === 0 ? 'Pending' : 'Reviewed — Demo',
      createdAt: bk.createdAt,
      updatedAt: nowIso,
      createdBy: 'Pooja Sharma',
      updatedBy: 'Pooja Sharma',
    });

    vouchers.push({
      id: `vch-${i + 1}`,
      referenceNumber: `VCH-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      voucherType: i % 2 === 0 ? 'Hotel Arrangement Voucher — Demo' : 'Ground Transport Voucher — Demo',
      travelerOrGroup: `${bk.customerName} (${bk.totalTravelers} Pax)`,
      supplierName: hp.name,
      serviceDescription: `${bk.destinationName} — ${nights} Night(s) ${bk.packageName}`,
      serviceDate: bk.departureDate,
      location: bk.destinationName,
      quantity: bk.totalTravelers,
      arrangementRef: `DEMO-ARR-${8000 + i}`,
      notes: 'DEMONSTRATION — NOT A VALID TRAVEL DOCUMENT',
      status: bk.status === 'Completed' ? 'Issued — Demo' : i % 3 === 0 ? 'Prepared' : 'Issued — Demo',
      createdAt: bk.createdAt,
      updatedAt: nowIso,
      createdBy: 'Kavitha Menon',
      updatedBy: 'Kavitha Menon',
    });
  });

  // 18. Supplier Service Orders (50), Bills (35), Payments (25)
  const supplierOrders: SupplierServiceOrder[] = [];
  const supplierBills: SupplierBill[] = [];
  const supplierPayments: SupplierPayment[] = [];

  for (let i = 0; i < 50; i++) {
    const bk = bookings[i % bookings.length];
    const sup = suppliers[i % suppliers.length];
    const totalCost = Math.round(bk.estimatedSupplierCost * 0.45);
    const ssoId = `sso-${i + 1}`;
    const ssoRef = `SSO-2026-${String(i + 1).padStart(5, '0')}`;
    supplierOrders.push({
      id: ssoId,
      referenceNumber: ssoRef,
      branchId: bk.branchId,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      supplierId: sup.id,
      supplierName: sup.name,
      serviceCategory: sup.category,
      description: `${sup.category} service for ${bk.destinationName}`,
      startDate: bk.departureDate,
      endDate: bk.returnDate,
      quantity: 1,
      unitCost: totalCost,
      currency: 'INR',
      exchangeRate: 1,
      totalAgreedCost: totalCost,
      paymentDueDate: addDaysISO(bk.departureDate, 7),
      confirmationRef: `SUP-CONF-${2000 + i}`,
      notes: 'Demo supplier service order.',
      status: bk.status === 'Completed' ? 'Completed' : i % 4 === 0 ? 'Awaiting Confirmation' : 'Confirmed — Demo',
      createdAt: bk.createdAt,
      updatedAt: nowIso,
      createdBy: 'Ganesh Anandan',
      updatedBy: 'Ganesh Anandan',
    });

    if (i < 35) {
      const billId = `sbl-${i + 1}`;
      const billRef = `SBL-2026-${String(i + 1).padStart(5, '0')}`;
      const paid = i < 18 ? totalCost : i < 26 ? Math.round(totalCost * 0.5) : 0;
      const out = roundMoney(totalCost - paid);
      supplierBills.push({
        id: billId,
        referenceNumber: billRef,
        branchId: bk.branchId,
        supplierId: sup.id,
        supplierName: sup.name,
        serviceOrderId: ssoId,
        bookingId: bk.id,
        bookingRef: bk.referenceNumber,
        serviceCategory: sup.category,
        billDate: bk.bookingDate,
        dueDate: addDaysISO(bk.departureDate, 7),
        totalAmount: totalCost,
        amountPaid: paid,
        outstandingAmount: out,
        notes: 'Fictional supplier bill.',
        status: out <= 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : addDaysISO(bk.departureDate, 7) < today ? 'Overdue' : 'Pending',
        createdAt: bk.createdAt,
        updatedAt: nowIso,
        createdBy: 'Suresh Thiagarajan',
        updatedBy: 'Suresh Thiagarajan',
      });

      if (paid > 0) {
        supplierPayments.push({
          id: `spm-${supplierPayments.length + 1}`,
          referenceNumber: `SPM-2026-${String(supplierPayments.length + 1).padStart(5, '0')}`,
          branchId: bk.branchId,
          supplierId: sup.id,
          supplierName: sup.name,
          billId,
          billRef,
          amount: paid,
          paymentDate: bk.bookingDate,
          paymentMethod: 'Bank Transfer — Simulated',
          transactionRef: `SUP-TXN-${3000 + i}`,
          notes: 'Simulated supplier settlement.',
          status: 'Recorded — Demo',
          createdAt: bk.createdAt,
          updatedAt: nowIso,
          createdBy: 'Suresh Thiagarajan',
          updatedBy: 'Suresh Thiagarajan',
        });
      }
    }
  }

  // 19. Cancellations (5) & Refunds (5)
  const cancellations: CancellationRecord[] = bookings.slice(50, 55).map((bk, i) => ({
    id: `can-${i + 1}`,
    referenceNumber: `CAN-2026-${String(i + 1).padStart(5, '0')}`,
    branchId: bk.branchId,
    bookingId: bk.id,
    bookingRef: bk.referenceNumber,
    customerId: bk.customerId,
    customerName: bk.customerName,
    cancellationDate: addDaysISO(today, -randInt(2, 18)),
    reason: pick(['Personal Schedule Change', 'Medical Reason — Demo', 'Dates Postponed']),
    policyLabel: 'Standard Demo Policy (25% / 10% tier)',
    amountPaid: bk.amountPaid,
    supplierCharges: Math.round(bk.amountPaid * 0.2),
    adminFee: 1000,
    proposedCredit: 0,
    proposedRefund: Math.max(0, Math.round(bk.amountPaid * 0.8) - 1000),
    notes: 'Demo cancellation record.',
    status: i < 2 ? 'Under Review' : 'Approved',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Rajesh Govindarajan',
    updatedBy: 'Rajesh Govindarajan',
  }));

  const refunds: Refund[] = cancellations.map((c, i) => ({
    id: `rfd-${i + 1}`,
    referenceNumber: `RFD-2026-${String(i + 1).padStart(5, '0')}`,
    branchId: c.branchId,
    cancellationId: c.id,
    bookingId: c.bookingId,
    bookingRef: c.bookingRef,
    customerId: c.customerId,
    customerName: c.customerName,
    amount: c.proposedRefund,
    refundDate: addDaysISO(today, -randInt(1, 10)),
    method: 'Bank Transfer — Simulated',
    reason: c.reason,
    notes: 'Demonstration refund entry.',
    status: i < 2 ? 'Requested' : 'Recorded — Demo',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Suresh Thiagarajan',
    updatedBy: 'Suresh Thiagarajan',
  }));

  // 20. Expenses (35)
  const expenses: Expense[] = Array.from({ length: 35 }, (_, i) => ({
    id: `exp-${i + 1}`,
    referenceNumber: `EXP-2026-${String(i + 1).padStart(5, '0')}`,
    branchId: branches[i % 3].id,
    category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
    bookingId: i % 5 === 0 ? bookings[i].id : undefined,
    bookingRef: i % 5 === 0 ? bookings[i].referenceNumber : undefined,
    isDirectBookingExpense: i % 5 === 0,
    date: addDaysISO(today, -randInt(1, 75)),
    description: `${EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length]} — monthly branch operating expense (demo)`,
    amount: randInt(15, 65) * 500,
    payee: pick(['Meridian Office Rentals', 'Southern Marketing Co', 'Erode Utilities Demo', 'PrintCraft Solutions']),
    paymentMethod: 'Bank Transfer — Simulated',
    receiptRef: `RCPT-${900 + i}`,
    notes: 'Fictional expense record.',
    status: i < 6 ? 'Pending Approval' : 'Paid',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Suresh Thiagarajan',
    updatedBy: 'Suresh Thiagarajan',
  }));

  // 21. Sales Targets, Commission Rules & Records
  const commissionRules: CommissionRule[] = [
    {
      id: 'cr-1',
      name: 'Standard Consultant Sales Commission',
      basis: 'Percent of Gross Profit',
      value: 8,
      minBookingValue: 15000,
      isActive: true,
    },
    {
      id: 'cr-2',
      name: 'International Package Bonus',
      basis: 'Fixed Per Booking',
      value: 2500,
      minBookingValue: 60000,
      isActive: true,
    },
  ];

  const salesTargets: SalesTarget[] = consultants.map((c, i) => ({
    id: `st-${i + 1}`,
    branchId: c.branchId,
    employeeId: c.id,
    employeeName: c.name,
    period: today.slice(0, 7),
    leadTarget: 25,
    bookingTarget: 8,
    salesValueTarget: 450000,
    collectionTarget: 350000,
    status: 'Active',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Senthil Murugan',
    updatedBy: 'Senthil Murugan',
  }));

  const commissions: CommissionRecord[] = bookings.slice(0, 16).map((bk, i) => {
    const emp = employees.find((e) => e.id === bk.assignedConsultantId) || consultants[0];
    const gp = Math.max(0, bk.netSellingAmount - bk.confirmedSupplierCost);
    return {
      id: `com-${i + 1}`,
      referenceNumber: `COM-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: bk.branchId,
      employeeId: emp.id,
      employeeName: emp.name,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      ruleName: commissionRules[0].name,
      basisAmount: gp,
      commissionAmount: roundMoney(gp * 0.08),
      period: today.slice(0, 7),
      notes: 'Computed from completed booking gross profit (demo).',
      status: i < 4 ? 'Pending Approval' : i < 10 ? 'Approved' : 'Recorded Paid — Demo',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'Senthil Murugan',
      updatedBy: 'Senthil Murugan',
    };
  });

  // 22. Attendance, Leave, Payroll
  const attendance: AttendanceRecord[] = employees.map((e, i) => ({
    id: `att-${i + 1}`,
    employeeId: e.id,
    employeeName: e.name,
    branchId: e.branchId,
    date: today,
    checkIn: e.status === 'On Leave' ? '' : '09:28',
    checkOut: e.status === 'On Leave' ? '' : '18:35',
    shift: 'General (09:30–18:30)',
    status: e.status === 'On Leave' ? 'Approved Leave' : 'Present',
    notes: '',
  }));

  const leaveRequests: LeaveRequest[] = [
    {
      id: 'lv-1',
      branchId: 'br-salem',
      employeeId: employees[18].id,
      employeeName: employees[18].name,
      leaveType: 'Casual Leave',
      startDate: today,
      endDate: addDaysISO(today, 2),
      reason: 'Family function (demo)',
      reviewerName: 'Rajesh Govindarajan',
      status: 'Approved',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: employees[18].name,
      updatedBy: 'Rajesh Govindarajan',
    },
    {
      id: 'lv-2',
      branchId: 'br-cbe',
      employeeId: employees[11].id,
      employeeName: employees[11].name,
      leaveType: 'Earned Leave',
      startDate: addDaysISO(today, 6),
      endDate: addDaysISO(today, 8),
      reason: 'Personal travel (demo)',
      reviewerName: 'Priya Venkatesan',
      status: 'Pending',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: employees[11].name,
      updatedBy: employees[11].name,
    },
  ];

  const payroll: PayrollRecord[] = employees.slice(0, 10).map((e, i) => {
    const comm = commissions
      .filter((c) => c.employeeId === e.id && c.status === 'Approved')
      .reduce((s, c) => s + c.commissionAmount, 0);
    const ded = 1800;
    const gross = e.basicSalary + e.allowances + comm;
    return {
      id: `pay-${i + 1}`,
      referenceNumber: `PAY-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: e.branchId,
      employeeId: e.id,
      employeeName: e.name,
      department: e.department,
      period: today.slice(0, 7),
      basicSalary: e.basicSalary,
      allowances: e.allowances,
      approvedCommissions: comm,
      deductions: ded,
      grossPay: gross,
      netPay: gross - ded,
      status: i < 4 ? 'Draft' : 'Approved',
      createdAt: nowIso,
      updatedAt: nowIso,
      createdBy: 'Gayathri Verma',
      updatedBy: 'Gayathri Verma',
    };
  });

  // 23. Operations Tasks (20)
  const tasks: OperationsTask[] = bookings.slice(16, 36).map((bk, i) => ({
    id: `tsk-${i + 1}`,
    referenceNumber: `TSK-2026-${String(i + 1).padStart(5, '0')}`,
    branchId: bk.branchId,
    title:
      i % 4 === 0
        ? `Confirm hotel arrangement for ${bk.referenceNumber}`
        : i % 4 === 1
          ? `Verify traveler records for ${bk.destinationName}`
          : i % 4 === 2
            ? `Assign ground vehicle for ${bk.referenceNumber}`
            : `Prepare demo travel voucher for ${bk.customerName}`,
    description: `Operational preparation task linked to ${bk.packageName}.`,
    assignedEmployeeId: coordinators[i % coordinators.length].id,
    dueDate: addDaysISO(today, i < 5 ? 0 : i < 8 ? -2 : randInt(1, 10)),
    priority: i < 6 ? 'High' : 'Normal',
    relatedEntityType: 'Booking',
    relatedEntityId: bk.id,
    relatedRef: bk.referenceNumber,
    category: 'Departure Ops',
    notes: 'Demonstration operational task.',
    status: i % 5 === 0 ? 'In Progress' : 'Pending',
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Rajesh Govindarajan',
    updatedBy: 'Rajesh Govindarajan',
  }));

  // 24. Customer Feedback (30)
  const feedback: CustomerFeedback[] = Array.from({ length: 30 }, (_, i) => {
    const bk = bookings[i % 16];
    return {
      id: `fdb-${i + 1}`,
      referenceNumber: `FDB-2026-${String(i + 1).padStart(5, '0')}`,
      branchId: bk.branchId,
      customerId: bk.customerId,
      customerName: bk.customerName,
      bookingId: bk.id,
      bookingRef: bk.referenceNumber,
      category: FEEDBACK_CATEGORIES[i % FEEDBACK_CATEGORIES.length],
      rating: pick([4, 5, 5, 4, 3, 5]),
      feedbackText: 'Smooth fictional tour planning and responsive coordinator updates.',
      assignedEmployeeId: bk.assignedConsultantId,
      resolutionNotes: 'Thanked customer and logged repeat-booking opportunity.',
      status: i < 4 ? 'Open' : 'Resolved',
      createdAt: addDaysISO(today, -randInt(1, 30)),
      updatedAt: nowIso,
      createdBy: 'Divya Rajagopal',
      updatedBy: 'Divya Rajagopal',
    };
  });

  // 25. Notifications & Activity Logs
  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      dedupeKey: 'fu-due-today',
      category: 'Follow-ups',
      title: 'Follow-ups due today',
      message: `${followUps.filter((f) => f.status === 'Due').length} customer follow-up(s) are scheduled for today.`,
      severity: 'info',
      link: '/follow-ups',
      isRead: false,
      isDismissed: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-2',
      dedupeKey: 'fu-overdue',
      category: 'Follow-ups',
      title: 'Overdue follow-ups require attention',
      message: `${followUps.filter((f) => f.status === 'Overdue').length} follow-up(s) are past their scheduled date.`,
      severity: 'danger',
      link: '/follow-ups',
      isRead: false,
      isDismissed: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-3',
      dedupeKey: 'quo-approval',
      category: 'Quotations',
      title: 'Quotations pending approval',
      message: `${quotations.filter((q) => q.status === 'Approval Required').length} quotation(s) await manager review.`,
      severity: 'warning',
      link: '/quotations',
      isRead: false,
      isDismissed: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-4',
      dedupeKey: 'dep-upcoming',
      category: 'Departures',
      title: 'Upcoming group departures',
      message: `${departures.filter((d) => d.departureDate >= today && d.status !== 'Cancelled').length} upcoming departure(s) scheduled.`,
      severity: 'success',
      link: '/departures',
      isRead: false,
      isDismissed: false,
      createdAt: nowIso,
    },
    {
      id: 'notif-5',
      dedupeKey: 'rfd-pending',
      category: 'Finance',
      title: 'Refund requests awaiting review',
      message: `${refunds.filter((r) => r.status === 'Requested').length} fictional refund request(s) pending approval.`,
      severity: 'warning',
      link: '/cancellations',
      isRead: false,
      isDismissed: false,
      createdAt: nowIso,
    },
  ];

  const activityLogs: ActivityLog[] = [
    ...bookings.slice(0, 12).map((bk, i) => ({
      id: `alog-${i + 1}`,
      timestamp: bk.createdAt,
      branchId: bk.branchId,
      module: 'Bookings',
      action: 'Booking Created',
      relatedRef: bk.referenceNumber,
      userName: consultants[i % consultants.length].name,
      userRole: 'Travel Consultant',
      description: `Confirmed demo booking ${bk.referenceNumber} for ${bk.customerName} (${bk.packageName}).`,
    })),
    ...quotations.slice(0, 8).map((q, i) => ({
      id: `alog-q-${i + 1}`,
      timestamp: q.createdAt + 'T14:20:00.000Z',
      branchId: q.branchId,
      module: 'Quotations',
      action: 'Quotation Generated',
      relatedRef: q.referenceNumber,
      userName: consultants[i % consultants.length].name,
      userRole: 'Travel Consultant',
      description: `Prepared quotation ${q.referenceNumber} for ${q.customerName} (${q.destinationName}).`,
    })),
  ];

  // 26. Seed Reference Counters
  const yr = new Date().getFullYear();
  const counters: ReferenceCounter[] = [
    { key: 'lead', prefix: 'LEAD', year: yr, lastNumber: leads.length },
    { key: `enquiry:${yr}`, prefix: 'ENQ', year: yr, lastNumber: enquiries.length },
    { key: 'customer', prefix: 'CUS', year: yr, lastNumber: customers.length },
    { key: 'corporate', prefix: 'CORP', year: yr, lastNumber: corporateAccounts.length },
    { key: `itinerary:${yr}`, prefix: 'ITN', year: yr, lastNumber: itineraries.length },
    { key: 'package', prefix: 'PKG', year: yr, lastNumber: packages.length },
    { key: `quotation:${yr}`, prefix: 'QUO', year: yr, lastNumber: quotations.length },
    { key: `booking:${yr}`, prefix: 'BK', year: yr, lastNumber: bookings.length },
    { key: 'traveler', prefix: 'TRV', year: yr, lastNumber: travelers.length },
    { key: `departure:${yr}`, prefix: 'DEP', year: yr, lastNumber: departures.length },
    { key: `hotel:${yr}`, prefix: 'HTL', year: yr, lastNumber: hotelArrangements.length },
    { key: `transport:${yr}`, prefix: 'TRN', year: yr, lastNumber: transportArrangements.length },
    { key: 'supplier', prefix: 'SUP', year: yr, lastNumber: suppliers.length },
    { key: `supplierOrder:${yr}`, prefix: 'SSO', year: yr, lastNumber: supplierOrders.length },
    { key: `supplierBill:${yr}`, prefix: 'SBL', year: yr, lastNumber: supplierBills.length },
    { key: `supplierPayment:${yr}`, prefix: 'SPM', year: yr, lastNumber: supplierPayments.length },
    { key: `voucher:${yr}`, prefix: 'VCH', year: yr, lastNumber: vouchers.length },
    { key: `invoice:${yr}`, prefix: 'INV', year: yr, lastNumber: invoices.length },
    { key: `receipt:${yr}`, prefix: 'RCT', year: yr, lastNumber: payments.length },
    { key: `cancellation:${yr}`, prefix: 'CAN', year: yr, lastNumber: cancellations.length },
    { key: `refund:${yr}`, prefix: 'RFD', year: yr, lastNumber: refunds.length },
    { key: `expense:${yr}`, prefix: 'EXP', year: yr, lastNumber: expenses.length },
    { key: 'employee', prefix: 'EMP', year: yr, lastNumber: employees.length },
    { key: `task:${yr}`, prefix: 'TSK', year: yr, lastNumber: tasks.length },
    { key: `followUp:${yr}`, prefix: 'FUP', year: yr, lastNumber: followUps.length },
    { key: `commission:${yr}`, prefix: 'COM', year: yr, lastNumber: commissions.length },
    { key: `payroll:${yr}`, prefix: 'PAY', year: yr, lastNumber: payroll.length },
    { key: `feedback:${yr}`, prefix: 'FDB', year: yr, lastNumber: feedback.length },
    { key: 'vehicle', prefix: 'VEH', year: yr, lastNumber: vehicles.length },
    { key: 'driver', prefix: 'DRV', year: yr, lastNumber: drivers.length },
    { key: 'guide', prefix: 'GDE', year: yr, lastNumber: guides.length },
    { key: `vehicleAssignment:${yr}`, prefix: 'VAS', year: yr, lastNumber: vehicleAssignments.length },
    { key: `guideAssignment:${yr}`, prefix: 'GAS', year: yr, lastNumber: guideAssignments.length },
  ];

  // Transactional write
  await db.transaction('rw', db.tables, async () => {
    await db.agencyProfiles.put(agencyProfile);
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.employees.bulkPut(employees);
    await db.destinations.bulkPut(destinations);
    await db.packages.bulkPut(packages);
    await db.suppliers.bulkPut(suppliers);
    await db.hotelPartners.bulkPut(hotelPartners);
    await db.corporateAccounts.bulkPut(corporateAccounts);
    await db.customers.bulkPut(customers);
    await db.leads.bulkPut(leads);
    await db.leadActivities.bulkPut(leadActivities);
    await db.enquiries.bulkPut(enquiries);
    await db.followUps.bulkPut(followUps);
    await db.itineraries.bulkPut(itineraries);
    await db.quotations.bulkPut(quotations);
    await db.departures.bulkPut(departures);
    await db.bookings.bulkPut(bookings);
    await db.travelers.bulkPut(travelers);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.installments.bulkPut(installments);
    await db.vehicles.bulkPut(vehicles);
    await db.drivers.bulkPut(drivers);
    await db.guides.bulkPut(guides);
    await db.hotelArrangements.bulkPut(hotelArrangements);
    await db.roomingGroups.bulkPut(roomingGroups);
    await db.transportArrangements.bulkPut(transportArrangements);
    await db.vehicleAssignments.bulkPut(vehicleAssignments);
    await db.guideAssignments.bulkPut(guideAssignments);
    await db.documentStatuses.bulkPut(documentStatuses);
    await db.vouchers.bulkPut(vouchers);
    await db.supplierOrders.bulkPut(supplierOrders);
    await db.supplierBills.bulkPut(supplierBills);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.cancellations.bulkPut(cancellations);
    await db.refunds.bulkPut(refunds);
    await db.expenses.bulkPut(expenses);
    await db.commissionRules.bulkPut(commissionRules);
    await db.salesTargets.bulkPut(salesTargets);
    await db.commissions.bulkPut(commissions);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payroll.bulkPut(payroll);
    await db.tasks.bulkPut(tasks);
    await db.feedback.bulkPut(feedback);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
    await db.counters.bulkPut(counters);
  });
}
