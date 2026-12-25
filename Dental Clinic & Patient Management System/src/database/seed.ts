import { addDays, format, subDays, subMonths } from 'date-fns';
import { db } from './db';
import { BRANDING } from '@/config/branding';
import { formatReferenceNumber } from '@/utils/id';
import { calcLineTotalsPaise, rupeesToPaise } from '@/utils/money';
import type {
  ActivityLog,
  AppNotification,
  AppSettings,
  Appointment,
  AppointmentCategory,
  AppointmentStatus,
  AttendanceRecord,
  Branch,
  ClinicProfile,
  Consultation,
  DentalChair,
  DentalChartRevision,
  DentalLabCase,
  DentalLaboratory,
  Dentist,
  Employee,
  Equipment,
  Expense,
  FeedbackTicket,
  FollowUp,
  FollowUpCategory,
  ImplantCase,
  InstallmentPlan,
  InsuranceClaim,
  InventoryBatch,
  InventoryCategory,
  InventoryItem,
  Invoice,
  InvoiceLine,
  LeaveRequest,
  OrthodonticCase,
  Patient,
  PatientDocument,
  Payment,
  PaymentMethod,
  PayrollRecord,
  Prescription,
  ProcedureCatalogueItem,
  PurchaseOrder,
  ReferenceCounter,
  SterilizationRecord,
  StockMovement,
  Supplier,
  ToothRecord,
  ToothStatusLabel,
  ToothSurface,
  TreatmentEstimate,
  TreatmentPlan,
  TreatmentPlanItem,
  TreatmentSession,
} from '@/types/models';

// Deterministic PRNG (Mulberry32)
function createRng(seed = 20261221) {
  let t = seed;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(arr: readonly T[], rng: () => number): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number, rng: () => number) =>
  Math.floor(rng() * (max - min + 1)) + min;

const FIRST_NAMES_F = [
  'Kavya', 'Anitha', 'Priya', 'Divya', 'Lakshmi', 'Meena', 'Nandhini', 'Revathi',
  'Sangeetha', 'Deepika', 'Aishwarya', 'Pavithra', 'Keerthi', 'Janani', 'Ramya',
  'Shalini', 'Soundarya', 'Vidhya', 'Kanimozhi', 'Abirami', 'Harini', 'Sujatha',
];
const FIRST_NAMES_M = [
  'Arun', 'Karthik', 'Suresh', 'Vignesh', 'Prakash', 'Senthil', 'Bala', 'Ramesh',
  'Murugan', 'Dinesh', 'Ganesh', 'Harish', 'Saravanan', 'Manoj', 'Rajesh', 'Vinoth',
  'Naveen', 'Sathish', 'Deepak', 'Tharun', 'Ashok', 'Mohan', 'Kavin', 'Nitin',
];
const LAST_NAMES = [
  'Subramanian', 'Natarajan', 'Krishnan', 'Sundaram', 'Venkatesh', 'Murugesan',
  'Palani', 'Rajan', 'Shanmugam', 'Balasubramanian', 'Perumal', 'Samy',
  'Govindaraj', 'Selvam', 'Kumar', 'Narayanan', 'Iyer', 'Palanisamy',
];
const TN_LOCATIONS = [
  { city: 'Erode', district: 'Erode', pin: '638001' },
  { city: 'Salem', district: 'Salem', pin: '636001' },
  { city: 'Coimbatore', district: 'Coimbatore', pin: '641001' },
  { city: 'Tiruppur', district: 'Tiruppur', pin: '641601' },
  { city: 'Namakkal', district: 'Namakkal', pin: '637001' },
  { city: 'Karur', district: 'Karur', pin: '639001' },
  { city: 'Sivagiri', district: 'Erode', pin: '638109' },
  { city: 'Bhavani', district: 'Erode', pin: '638301' },
  { city: 'Perundurai', district: 'Erode', pin: '638052' },
  { city: 'Gobichettipalayam', district: 'Erode', pin: '638452' },
];
const LOCALITIES = [
  'Brough Road', 'Perundurai Road', 'Gandhi Nagar', 'Anna Nagar', 'Fairlands',
  'RS Puram', 'Peelamedu', 'Thindal', 'Surampatti', 'Veerappanchatram',
  'Five Roads', 'Hasthampatti', 'Avinashi Road', 'Race Course',
];

export const DEFAULT_CLINIC_PROFILE: ClinicProfile = {
  id: 'default',
  name: 'Poeage Multispeciality Dental Clinic — Demo',
  clinicType: 'Multispeciality Dental Clinic',
  address: '142 Perundurai Road, Near Collectorate',
  city: 'Erode',
  district: 'Erode',
  state: 'Tamil Nadu',
  pinCode: '638011',
  phone: '+91 424-226-XXXX (Demo)',
  email: 'desk.demo@poeagedental.example.com',
  invoiceDisplayName: 'Poeage Multispeciality Dental Clinic — Demo',
  tagline: 'Every Smile, Seamlessly Managed.',
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_SETTINGS: AppSettings = {
  id: 'default',
  appointment: {
    defaultDurationMinutes: 30,
    bufferMinutes: 5,
    workingDays: [1, 2, 3, 4, 5, 6],
    workStart: '09:00',
    workEnd: '20:00',
    breakStart: '13:00',
    breakEnd: '14:00',
    defaultStatus: 'Scheduled',
  },
  dentalChart: {
    defaultDentition: 'adult',
    showLegend: true,
    showToothNames: true,
    showFDI: true,
  },
  treatment: {
    estimateValidityDays: 30,
  },
  followUp: {
    defaultCategory: 'Routine Review',
    reminderLeadDays: 3,
  },
  billing: {
    currency: 'INR',
    defaultTaxRatePercent: 0,
    paymentTermsDays: 15,
    invoiceNotes: 'Demonstration invoice only. Not valid for tax, legal, or actual financial transactions.',
    allowDiscounts: true,
    maxDiscountPercent: 25,
  },
  inventory: {
    expiryWarningDays: 60,
    requireAdjustmentReason: true,
  },
  lab: {
    deliveryReminderDays: 2,
  },
  regional: {
    locale: 'en-IN',
    timezone: 'Asia/Kolkata',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '12h',
  },
  notifications: {
    appointments: true,
    followUps: true,
    inventory: true,
    lab: true,
    billing: true,
    equipment: true,
    hr: true,
  },
  updatedAt: new Date().toISOString(),
};

export async function seedDatabaseIfEmpty(): Promise<void> {
  const count = await db.patients.count();
  if (count > 0) return;
  await resetAndSeedDatabase();
}

export async function resetAndSeedDatabase(): Promise<void> {
  const rng = createRng(20261221);
  const now = new Date();
  const today = format(now, 'yyyy-MM-dd');
  const year = now.getFullYear();
  const ts = now.toISOString();

  // 1. Branches
  const branches: Branch[] = [
    {
      id: 'br-erode',
      referenceNumber: 'BR-001',
      name: 'Poeage Dental — Erode Main',
      code: 'ERD',
      city: 'Erode',
      district: 'Erode',
      state: 'Tamil Nadu',
      address: '142 Perundurai Road, Erode',
      pinCode: '638011',
      phone: '+91 9842X XXX01',
      email: 'erode.demo@poeagedental.example.com',
      workingHours: 'Mon–Sat, 09:00–20:00',
      isPrimary: true,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'br-salem',
      referenceNumber: 'BR-002',
      name: 'Poeage Dental — Salem Fairlands',
      code: 'SLM',
      city: 'Salem',
      district: 'Salem',
      state: 'Tamil Nadu',
      address: '48 Five Roads, Fairlands, Salem',
      pinCode: '636016',
      phone: '+91 9842X XXX02',
      email: 'salem.demo@poeagedental.example.com',
      workingHours: 'Mon–Sat, 09:30–19:30',
      isPrimary: false,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    },
    {
      id: 'br-cbe',
      referenceNumber: 'BR-003',
      name: 'Poeage Dental — Coimbatore RS Puram',
      code: 'CBE',
      city: 'Coimbatore',
      district: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '215 DB Road, RS Puram, Coimbatore',
      pinCode: '641002',
      phone: '+91 9842X XXX03',
      email: 'cbe.demo@poeagedental.example.com',
      workingHours: 'Mon–Sat, 09:00–20:30',
      isPrimary: false,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    },
  ];

  // 2. Dental Chairs (10 across 3 branches)
  const chairs: DentalChair[] = [
    { id: 'ch-1', referenceNumber: 'CHR-01', branchId: 'br-erode', name: 'Dental Chair 01', code: 'E-C01', room: 'Operatory 101', specialistCategories: ['General Dentistry', 'Restorative Dentistry'], status: 'Occupied', createdAt: ts, updatedAt: ts },
    { id: 'ch-2', referenceNumber: 'CHR-02', branchId: 'br-erode', name: 'Dental Chair 02', code: 'E-C02', room: 'Operatory 102', specialistCategories: ['Endodontics', 'Prosthodontics'], status: 'Available', createdAt: ts, updatedAt: ts },
    { id: 'ch-3', referenceNumber: 'CHR-03', branchId: 'br-erode', name: 'Dental Chair 03', code: 'E-C03', room: 'Operatory 103', specialistCategories: ['Orthodontics', 'Paediatric Dentistry'], status: 'Reserved', createdAt: ts, updatedAt: ts },
    { id: 'ch-4', referenceNumber: 'CHR-04', branchId: 'br-erode', name: 'Dental Chair 04', code: 'E-C04', room: 'Implant Suite 104', specialistCategories: ['Implant Dentistry', 'Oral Surgery'], status: 'Turnover Pending', createdAt: ts, updatedAt: ts },
    { id: 'ch-5', referenceNumber: 'CHR-05', branchId: 'br-erode', name: 'Consultation Room', code: 'E-CR1', room: 'Consult 105', specialistCategories: ['General Dentistry'], status: 'Available', createdAt: ts, updatedAt: ts },
    { id: 'ch-6', referenceNumber: 'CHR-06', branchId: 'br-salem', name: 'Salem Chair 01', code: 'S-C01', room: 'Operatory 201', specialistCategories: ['General Dentistry', 'Restorative Dentistry'], status: 'Available', createdAt: ts, updatedAt: ts },
    { id: 'ch-7', referenceNumber: 'CHR-07', branchId: 'br-salem', name: 'Salem Chair 02', code: 'S-C02', room: 'Operatory 202', specialistCategories: ['Orthodontics'], status: 'Occupied', createdAt: ts, updatedAt: ts },
    { id: 'ch-8', referenceNumber: 'CHR-08', branchId: 'br-salem', name: 'Salem Chair 03', code: 'S-C03', room: 'Operatory 203', specialistCategories: ['Implant Dentistry'], status: 'Under Maintenance', notes: 'Scheduled compressor inspection — demo', createdAt: ts, updatedAt: ts },
    { id: 'ch-9', referenceNumber: 'CHR-09', branchId: 'br-cbe', name: 'CBE Chair 01', code: 'C-C01', room: 'Operatory 301', specialistCategories: ['General Dentistry', 'Cosmetic Dentistry'], status: 'Available', createdAt: ts, updatedAt: ts },
    { id: 'ch-10', referenceNumber: 'CHR-10', branchId: 'br-cbe', name: 'CBE Chair 02', code: 'C-C02', room: 'Operatory 302', specialistCategories: ['Endodontics', 'Prosthodontics'], status: 'Reserved', createdAt: ts, updatedAt: ts },
  ];

  // 3. Dentists (14 fictional specialists)
  const dentistSeed = [
    { name: 'Dr. Karthikeyan Sundaram', spec: 'General Dentistry', qual: 'Demo BDS, MDS (General)', fee: 300, br: 'br-erode', color: '#197C83' },
    { name: 'Dr. Ananya Subramanian', spec: 'Orthodontics', qual: 'Demo MDS (Orthodontics)', fee: 400, br: 'br-erode', color: '#4169C1' },
    { name: 'Dr. Vigneshwaran M.', spec: 'Endodontics', qual: 'Demo MDS (Endodontics)', fee: 350, br: 'br-erode', color: '#198754' },
    { name: 'Dr. Meenakshi Narayanan', spec: 'Prosthodontics', qual: 'Demo MDS (Prosthodontics)', fee: 400, br: 'br-erode', color: '#6D28D9' },
    { name: 'Dr. Harish Balaji', spec: 'Implant Dentistry', qual: 'Demo MDS (Implantology)', fee: 500, br: 'br-erode', color: '#0F766E' },
    { name: 'Dr. Keerthi Vasudevan', spec: 'Paediatric Dentistry', qual: 'Demo MDS (Pedodontics)', fee: 350, br: 'br-erode', color: '#D97706' },
    { name: 'Dr. Suresh Palanisamy', spec: 'Oral and Maxillofacial Surgery', qual: 'Demo MDS (Oral Surgery)', fee: 450, br: 'br-salem', color: '#C24155' },
    { name: 'Dr. Divya Rajaraman', spec: 'Periodontics', qual: 'Demo MDS (Periodontics)', fee: 350, br: 'br-salem', color: '#2563EB' },
    { name: 'Dr. Naveen Kumar S.', spec: 'Orthodontics', qual: 'Demo MDS (Orthodontics)', fee: 400, br: 'br-salem', color: '#7C3AED' },
    { name: 'Dr. Shalini Venkat', spec: 'General Dentistry', qual: 'Demo BDS', fee: 300, br: 'br-salem', color: '#197C83' },
    { name: 'Dr. Rajkumar Iyer', spec: 'Prosthodontics', qual: 'Demo MDS (Prosthodontics)', fee: 450, br: 'br-cbe', color: '#34436B' },
    { name: 'Dr. Pavithra Krishnan', spec: 'Endodontics', qual: 'Demo MDS (Endodontics)', fee: 400, br: 'br-cbe', color: '#059669' },
    { name: 'Dr. Arun Prakash T.', spec: 'Implant Dentistry', qual: 'Demo MDS (Implantology)', fee: 500, br: 'br-cbe', color: '#0D9488' },
    { name: 'Dr. Nandhini Selvam', spec: 'General Dentistry', qual: 'Demo BDS', fee: 300, br: 'br-cbe', color: '#B7791F' },
  ];
  const dentists: Dentist[] = dentistSeed.map((d, i) => ({
    id: `den-${i + 1}`,
    referenceNumber: `DEN-DR-${String(i + 1).padStart(3, '0')}`,
    branchId: d.br,
    name: d.name,
    qualification: d.qual,
    specialization: d.spec,
    experience: `${4 + (i % 12)} years (fictional)`,
    employmentType: i % 5 === 4 ? 'Visiting Consultant' : 'Full-Time',
    phone: `+91 9840X XX${String(10 + i).padStart(3, '0')}`,
    email: `dr${i + 1}.demo@poeagedental.example.com`,
    consultationFeePaise: rupeesToPaise(d.fee),
    assignedChairIds: chairs.filter((c) => c.branchId === d.br).slice(0, 2).map((c) => c.id),
    workingDays: [1, 2, 3, 4, 5, 6],
    workStart: '09:00',
    workEnd: '19:00',
    breakStart: '13:00',
    breakEnd: '14:00',
    slotDurationMinutes: 30,
    color: d.color,
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 4. Procedure Catalogue (38 items)
  const procSeed: [string, string, string, number, number][] = [
    ['GEN-001', 'Initial Dental Consultation', 'General Dentistry', 300, 20],
    ['GEN-002', 'Routine Review Consultation', 'General Dentistry', 200, 15],
    ['GEN-003', 'Emergency Administrative Visit', 'General Dentistry', 400, 30],
    ['GEN-004', 'Full Arch Chart Documentation', 'General Dentistry', 500, 30],
    ['PRV-001', 'Dental Scaling', 'Preventive Dentistry', 1200, 30],
    ['PRV-002', 'Dental Polishing', 'Preventive Dentistry', 800, 20],
    ['PRV-003', 'Scaling & Polishing Package', 'Preventive Dentistry', 1800, 45],
    ['PRV-004', 'Pit & Fissure Sealant (Demo)', 'Preventive Dentistry', 900, 25],
    ['PRV-005', 'Fluoride Application (Demo)', 'Preventive Dentistry', 700, 20],
    ['RES-001', 'Composite Filling — Single Surface', 'Restorative Dentistry', 1500, 30],
    ['RES-002', 'Composite Filling — Multi Surface', 'Restorative Dentistry', 2200, 45],
    ['RES-003', 'GIC Restoration (Demo)', 'Restorative Dentistry', 1000, 30],
    ['RES-004', 'Core Build-up (Demo)', 'Restorative Dentistry', 2000, 35],
    ['END-001', 'Root Canal Procedure — Anterior', 'Endodontics', 4500, 60],
    ['END-002', 'Root Canal Procedure — Premolar', 'Endodontics', 5000, 60],
    ['END-003', 'Root Canal Procedure — Molar', 'Endodontics', 5500, 75],
    ['END-004', 'Post & Core Package (Demo)', 'Endodontics', 3500, 45],
    ['PER-001', 'Periodontal Review & Deep Cleaning', 'Periodontics', 3500, 60],
    ['PER-002', 'Gum Care Maintenance Package', 'Periodontics', 2500, 45],
    ['ORT-001', 'Orthodontic Treatment Package (Metal)', 'Orthodontics', 40000, 60],
    ['ORT-002', 'Orthodontic Treatment Package (Ceramic)', 'Orthodontics', 52000, 60],
    ['ORT-003', 'Clear Aligner Package (Demo)', 'Orthodontics', 85000, 45],
    ['ORT-004', 'Orthodontic Retainer Pair', 'Orthodontics', 4500, 30],
    ['ORT-005', 'Orthodontic Review Visit', 'Orthodontics', 500, 20],
    ['PRO-001', 'Dental Crown — PFM', 'Prosthodontics', 6000, 45],
    ['PRO-002', 'Zirconia Crown', 'Prosthodontics', 10000, 45],
    ['PRO-003', 'Fixed Bridge Unit (Demo)', 'Prosthodontics', 9000, 60],
    ['PRO-004', 'Complete Denture Package', 'Prosthodontics', 18000, 60],
    ['PRO-005', 'Removable Partial Denture', 'Prosthodontics', 9500, 45],
    ['IMP-001', 'Dental Implant Procedure Package', 'Implant Dentistry', 35000, 90],
    ['IMP-002', 'Implant Abutment & Crown Package', 'Implant Dentistry', 18000, 60],
    ['COS-001', 'Smile Assessment Documentation', 'Cosmetic Dentistry', 1000, 30],
    ['COS-002', 'Ceramic Veneer Unit (Demo)', 'Cosmetic Dentistry', 12000, 60],
    ['COS-003', 'Cosmetic Whitening Session (Demo)', 'Cosmetic Dentistry', 6500, 60],
    ['SUR-001', 'Standard Extraction', 'Oral Surgery', 1200, 30],
    ['SUR-002', 'Surgical Extraction (Demo)', 'Oral Surgery', 3500, 60],
    ['PED-001', 'Paediatric Routine Visit', 'Paediatric Dentistry', 350, 25],
    ['IMG-001', 'Dental Imaging Service (Demo)', 'Dental Imaging', 500, 15],
  ];
  const procedures: ProcedureCatalogueItem[] = procSeed.map(([code, name, cat, price, dur], idx) => ({
    id: `proc-${idx + 1}`,
    referenceNumber: `SVC-${String(idx + 1).padStart(3, '0')}`,
    code,
    name,
    category: cat,
    description: `Fictional demonstration service entry for ${name}. Not clinical guidance or market pricing.`,
    pricePaise: rupeesToPaise(price),
    durationMinutes: dur,
    taxRatePercent: 0,
    specialistCategory: cat,
    branchScope: 'all',
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 5. Patients (190 fictional)
  const patients: Patient[] = [];
  for (let i = 1; i <= 190; i++) {
    const isFemale = rng() > 0.48;
    const firstName = isFemale ? pick(FIRST_NAMES_F, rng) : pick(FIRST_NAMES_M, rng);
    const lastName = pick(LAST_NAMES, rng);
    const loc = pick(TN_LOCATIONS, rng);
    const br = i <= 100 ? 'br-erode' : i <= 145 ? 'br-salem' : 'br-cbe';
    const brDentists = dentists.filter((d) => d.branchId === br);
    const prefDentist = pick(brDentists, rng);
    const ageYears = randInt(5, 72, rng);
    const dob = format(subDays(now, ageYears * 365 + randInt(0, 360, rng)), 'yyyy-MM-dd');
    const regDate = format(subDays(now, randInt(0, 240, rng)), 'yyyy-MM-dd');
    patients.push({
      id: `pat-${i}`,
      referenceNumber: formatReferenceNumber('DEN-PAT', i, false, 6),
      branchId: br,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      dateOfBirth: dob,
      gender: isFemale ? 'Female' : 'Male',
      preferredLanguage: rng() > 0.35 ? 'English' : 'Tamil',
      phone: `+91 ${randInt(90, 99, rng)}XXX XX${String(randInt(10, 99, rng))}`,
      email: `${firstName.toLowerCase()}.${i}@example.com`,
      locality: pick(LOCALITIES, rng),
      city: loc.city,
      district: loc.district,
      state: 'Tamil Nadu',
      pinCode: loc.pin,
      guardianName: ageYears < 18 ? `${pick(FIRST_NAMES_M, rng)} ${lastName}` : undefined,
      guardianRelationship: ageYears < 18 ? 'Parent' : undefined,
      emergencyContact: `+91 97XXX XX${String(randInt(10, 99, rng))}`,
      referredBy: pick(['Walk-in', 'Existing Patient', 'Website Enquiry', 'Referral — Demo'], rng),
      preferredDentistId: prefDentist.id,
      adminNotes: i % 6 === 0 ? 'Prefers morning administrative appointments.' : '',
      dentalHistoryNotes: i % 3 === 0 ? 'Prior routine review documented in demo record.' : '',
      previousProceduresNotes: i % 4 === 0 ? 'Fictional prior restoration entry.' : '',
      medicalHistoryNotes: 'No real medical data — demonstration placeholder.',
      allergyNotes: i % 9 === 0 ? 'Placeholder allergy note (fictional).' : 'None documented (demo)',
      reportedConcerns: pick(['Routine dental review enquiry', 'Administrative follow-up', 'Esthetic consultation enquiry', 'Scheduled treatment review'], rng),
      registrationDate: regDate,
      status: i > 184 ? 'Archived' : 'Active',
      archivedAt: i > 184 ? ts : null,
      createdAt: regDate + 'T09:00:00.000Z',
      updatedAt: ts,
    });
  }

  // 6. Appointments (280, with 18 scheduled TODAY across chairs!)
  const appointments: Appointment[] = [];
  const apptCategories: AppointmentCategory[] = [
    'Initial Consultation', 'Routine Dental Review', 'Treatment Consultation',
    'Treatment Session', 'Orthodontic Follow-up', 'Procedure Review',
    'Dental Laboratory Fitting', 'Recall Appointment',
  ];
  const todaySlots = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '15:30', '16:00', '16:30', '17:00', '17:30', '18:00'];
  const erodeChairs = chairs.filter((c) => c.branchId === 'br-erode');
  const erodeDentists = dentists.filter((d) => d.branchId === 'br-erode');
  const erodePatients = patients.filter((p) => p.branchId === 'br-erode' && p.status === 'Active');

  const todayStatuses: AppointmentStatus[] = [
    'Completed', 'Completed', 'In Treatment', 'In Consultation',
    'Waiting', 'Checked In', 'Confirmed', 'Scheduled', 'Scheduled',
    'Confirmed', 'Waiting', 'Completed', 'In Treatment', 'Scheduled',
    'Confirmed', 'Scheduled', 'Checked In', 'Scheduled',
  ];
  let apptSeq = 1;
  // Seed 18 appointments TODAY neatly distributed on Erode chairs without overlap
  for (let i = 0; i < 18; i++) {
    const chair = erodeChairs[i % erodeChairs.length];
    const slotIdx = Math.floor(i / erodeChairs.length) * 3 + (i % 2);
    const startTime = todaySlots[Math.min(slotIdx, todaySlots.length - 1)];
    const dentist = erodeDentists[i % erodeDentists.length];
    const patient = erodePatients[i % erodePatients.length];
    appointments.push({
      id: `apt-${apptSeq}`,
      referenceNumber: formatReferenceNumber('APT', apptSeq, true, 5, year),
      branchId: 'br-erode',
      patientId: patient.id,
      dentistId: dentist.id,
      chairId: chair.id,
      category: apptCategories[i % apptCategories.length],
      date: today,
      startTime,
      durationMinutes: i % 3 === 0 ? 45 : 30,
      bookingSource: 'Reception',
      visitReason: pick(['Routine dental review', 'Treatment session visit', 'Orthodontic check', 'Crown fitting review', 'Initial consultation'], rng),
      status: todayStatuses[i % todayStatuses.length],
      createdAt: ts,
      updatedAt: ts,
    });
    apptSeq++;
  }

  // Historical + upcoming appointments
  while (apptSeq <= 280) {
    const offset = randInt(-65, 25, rng);
    const date = format(offset >= 0 ? addDays(now, offset) : subDays(now, -offset), 'yyyy-MM-dd');
    const pat = pick(patients.filter((p) => p.status === 'Active'), rng);
    const brDentists = dentists.filter((d) => d.branchId === pat.branchId);
    const brChairs = chairs.filter((c) => c.branchId === pat.branchId);
    const dentist = pick(brDentists, rng);
    const chair = pick(brChairs, rng);
    const st: AppointmentStatus =
      offset < 0
        ? pick(['Completed', 'Completed', 'Completed', 'Completed', 'Cancelled', 'No Show', 'Rescheduled'], rng)
        : pick(['Scheduled', 'Confirmed', 'Confirmed', 'Scheduled'], rng);
    appointments.push({
      id: `apt-${apptSeq}`,
      referenceNumber: formatReferenceNumber('APT', apptSeq, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: dentist.id,
      chairId: chair.id,
      category: pick(apptCategories, rng),
      date,
      startTime: pick(todaySlots, rng),
      durationMinutes: pick([20, 30, 45, 60], rng),
      bookingSource: pick(['Walk-in', 'Reception', 'Phone Enquiry — Demo', 'Existing Patient Follow-up', 'Internal Referral'], rng),
      visitReason: pick(['Routine dental review', 'Treatment continuation', 'Crown review', 'Orthodontic follow-up', 'Initial consultation'], rng),
      status: st,
      createdAt: ts,
      updatedAt: ts,
    });
    apptSeq++;
  }

  // 7. Consultations (160)
  const consultations: Consultation[] = [];
  const completedAppts = appointments.filter((a) => ['Completed', 'In Consultation', 'In Treatment', 'Checked In'].includes(a.status));
  for (let i = 1; i <= Math.min(160, completedAppts.length); i++) {
    const a = completedAppts[i - 1];
    const dentist = dentists.find((d) => d.id === a.dentistId)!;
    const cId = `con-${i}`;
    consultations.push({
      id: cId,
      referenceNumber: formatReferenceNumber('CON', i, true, 5, year),
      branchId: a.branchId,
      patientId: a.patientId,
      dentistId: a.dentistId,
      appointmentId: a.id,
      chairId: a.chairId,
      visitDate: a.date,
      visitType: a.category,
      reportedConcern: a.visitReason,
      historyNotes: 'Manually documented demonstration history entry.',
      examinationNotes: 'Fictional administrative examination note. Not clinical output.',
      observations: 'Placeholder observation recorded for demo workflow.',
      clinicalNotes: 'No real clinical findings — demonstration environment.',
      followUpNotes: 'Administrative review scheduled if required.',
      consultationFeePaise: dentist.consultationFeePaise,
      billingStatus: i % 4 === 0 ? 'Unbilled' : 'Paid',
      status: a.date === today && a.status === 'In Consultation' ? 'In Consultation' : 'Completed',
      createdAt: ts,
      updatedAt: ts,
    });
    a.consultationId = cId;
  }

  // 8. Dental Chart Revisions (130) & Tooth Records
  const chartRevisions: DentalChartRevision[] = [];
  const toothRecords: ToothRecord[] = [];
  const sampleFDI = [11, 12, 14, 16, 17, 21, 24, 26, 36, 37, 46, 47, 48];
  const chartStatuses: ToothStatusLabel[] = [
    'Existing Restoration Recorded', 'Finding Recorded', 'Treatment Planned',
    'Treatment Session Recorded', 'Missing Tooth Recorded', 'Crown Recorded', 'Implant Recorded',
  ];
  const surfaceList: ToothSurface[] = ['Mesial', 'Distal', 'Facial', 'Lingual', 'Occlusal'];
  for (let i = 1; i <= 130; i++) {
    const pat = patients[i - 1];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    const revId = `chrev-${i}`;
    const recDate = format(subDays(now, randInt(1, 120, rng)), 'yyyy-MM-dd');
    chartRevisions.push({
      id: revId,
      referenceNumber: formatReferenceNumber('CHART', i, false, 5),
      patientId: pat.id,
      dentistId: den.id,
      revisionNumber: 1,
      dentitionType: 'adult',
      recordedDate: recDate,
      recordedBy: den.name,
      summaryNotes: 'Initial demonstration dental chart revision (non-clinical).',
      status: 'Completed',
      createdAt: ts,
      updatedAt: ts,
    });
    const numTeeth = randInt(2, 5, rng);
    const chosen = [...sampleFDI].sort(() => rng() - 0.5).slice(0, numTeeth);
    for (let t = 0; t < chosen.length; t++) {
      const fdi = chosen[t];
      const st = pick(chartStatuses, rng);
      toothRecords.push({
        id: `tr-${i}-${t}`,
        chartRevisionId: revId,
        patientId: pat.id,
        toothNumber: fdi,
        surfaces: [pick(surfaceList, rng)],
        statusLabel: st,
        findingDescription: `Manually recorded demo documentation label (${st}) for FDI ${fdi}.`,
        recordedBy: den.name,
        recordedDate: recDate,
        notes: 'Non-clinical demonstration entry.',
        createdAt: ts,
        updatedAt: ts,
      });
    }
  }

  // 9. Treatment Plans (90) & Items
  const treatmentPlans: TreatmentPlan[] = [];
  const treatmentPlanItems: TreatmentPlanItem[] = [];
  const planStatuses: TreatmentPlan['status'][] = [
    'Draft', 'Proposed', 'Accepted — Demo', 'In Progress', 'In Progress', 'Administratively Completed', 'Administratively Completed',
  ];
  for (let i = 1; i <= 90; i++) {
    const pat = patients[i - 1];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    const planId = `tp-${i}`;
    const pStatus = pick(planStatuses, rng);
    const itemCount = randInt(2, 4, rng);
    let planTotal = 0;
    for (let j = 0; j < itemCount; j++) {
      const proc = pick(procedures.filter((p) => p.category !== 'General Dentistry'), rng);
      const disc = rng() > 0.7 ? rupeesToPaise(randInt(1, 5, rng) * 100) : 0;
      const calc = calcLineTotalsPaise(1, proc.pricePaise, disc, 0);
      planTotal += calc.totalPaise;
      const itemStatus: TreatmentPlanItem['status'] =
        pStatus === 'Administratively Completed'
          ? 'Recorded Complete'
          : pStatus === 'In Progress'
          ? j === 0 ? 'Recorded Complete' : 'In Progress'
          : pStatus === 'Accepted — Demo'
          ? 'Accepted'
          : 'Proposed';
      treatmentPlanItems.push({
        id: `tpi-${i}-${j}`,
        planId,
        patientId: pat.id,
        procedureId: proc.id,
        procedureName: proc.name,
        category: proc.category,
        toothNumber: pick(sampleFDI, rng),
        surfaces: [pick(surfaceList, rng)],
        plannedSessions: randInt(1, 3, rng),
        completedSessions: itemStatus === 'Recorded Complete' ? 1 : 0,
        unitPricePaise: proc.pricePaise,
        quantity: 1,
        discountPaise: disc,
        estimatedAmountPaise: calc.totalPaise,
        sortOrder: j,
        status: itemStatus,
        invoiced: pStatus === 'Administratively Completed',
        createdAt: ts,
        updatedAt: ts,
      });
    }
    treatmentPlans.push({
      id: planId,
      referenceNumber: formatReferenceNumber('TP', i, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: den.id,
      title: `${pick(['Restorative', 'Comprehensive', 'Prosthodontic', 'Preventive', 'Orthodontic'], rng)} Demo Plan`,
      description: 'Manually recorded administrative treatment plan for demonstration.',
      startDate: format(subDays(now, randInt(1, 90, rng)), 'yyyy-MM-dd'),
      estimatedTotalPaise: planTotal,
      status: pStatus,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 10. Treatment Sessions (160)
  const treatmentSessions: TreatmentSession[] = [];
  for (let i = 1; i <= 160; i++) {
    const item = treatmentPlanItems[(i - 1) % treatmentPlanItems.length];
    const plan = treatmentPlans.find((p) => p.id === item.planId)!;
    const chair = chairs.find((c) => c.branchId === plan.branchId) || chairs[0];
    const sDate = format(subDays(now, randInt(0, 75, rng)), 'yyyy-MM-dd');
    treatmentSessions.push({
      id: `ts-${i}`,
      referenceNumber: formatReferenceNumber('TS', i, true, 5, year),
      branchId: plan.branchId,
      patientId: plan.patientId,
      planId: plan.id,
      planItemId: item.id,
      dentistId: plan.dentistId,
      chairId: chair.id,
      procedureName: item.procedureName,
      toothNumber: item.toothNumber,
      sessionNumber: 1,
      sessionDate: sDate,
      startTime: '10:00',
      endTime: '10:45',
      procedureNotes: 'Administrative treatment session record entered for demonstration.',
      materialsUsed: [],
      inventoryDeducted: false,
      billed: i % 3 !== 0,
      billingStatus: i % 3 === 0 ? 'Unbilled' : 'Paid',
      status: i <= 130 ? 'Recorded Complete' : pick(['Scheduled', 'In Progress', 'Documentation Pending'], rng),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 11. Orthodontic Cases (20)
  const orthodonticCases: OrthodonticCase[] = [];
  const orthoDoctors = dentists.filter((d) => d.specialization === 'Orthodontics');
  for (let i = 1; i <= 20; i++) {
    const pat = patients[i - 1];
    const ortho = pick(orthoDoctors, rng);
    const cat = pick(['Fixed Appliance Case', 'Clear Aligner Case', 'Retention Follow-up', 'Orthodontic Review'] as const, rng);
    const pkg = cat === 'Clear Aligner Case' ? 85000 : cat === 'Fixed Appliance Case' ? 40000 : 12000;
    const paid = Math.round(pkg * pick([0.25, 0.5, 0.75, 1], rng));
    orthodonticCases.push({
      id: `ortho-${i}`,
      referenceNumber: formatReferenceNumber('ORTH', i, true, 5, year),
      branchId: ortho.branchId,
      patientId: pat.id,
      orthodontistId: ortho.id,
      category: cat,
      startDate: format(subMonths(now, randInt(1, 14, rng)), 'yyyy-MM-dd'),
      expectedReviewMonths: pick([12, 16, 18, 24], rng),
      packageAmountPaise: rupeesToPaise(pkg),
      paidAmountPaise: rupeesToPaise(paid),
      currentMilestone: pick(['Initial Documentation', 'Records Reviewed', 'Periodic Review Recorded', 'Retention Stage'], rng),
      nextFollowUpDate: format(addDays(now, randInt(-5, 28, rng)), 'yyyy-MM-dd'),
      notes: 'Manually tracked demonstration orthodontic case.',
      milestones: [
        { id: `om-${i}-1`, title: 'Case Registered', date: format(subMonths(now, 3), 'yyyy-MM-dd'), notes: 'Demo entry' },
        { id: `om-${i}-2`, title: 'Administrative Review Recorded', date: format(subMonths(now, 1), 'yyyy-MM-dd'), notes: 'Demo entry' },
      ],
      status: paid === pkg ? 'Administratively Completed' : pick(['Active', 'Follow-up Due', 'Planning Recorded'], rng),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 12. Dental Labs (4) & Lab Cases (30)
  const dentalLabs: DentalLaboratory[] = [
    { id: 'lab-1', referenceNumber: 'LAB-001', name: 'Kongu Precision Dental Lab — Demo', city: 'Erode', contactPerson: 'Muruganandam S.', phone: '+91 9842X XXX21', email: 'kongulab.demo@example.com', turnaroundDays: 5, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: 'lab-2', referenceNumber: 'LAB-002', name: 'Covai Ceramic Craft Lab — Demo', city: 'Coimbatore', contactPerson: 'Ramesh K.', phone: '+91 9842X XXX22', email: 'covailab.demo@example.com', turnaroundDays: 6, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: 'lab-3', referenceNumber: 'LAB-003', name: 'Salem Digital Prosthetics — Demo', city: 'Salem', contactPerson: 'Senthil V.', phone: '+91 9842X XXX23', email: 'salemlab.demo@example.com', turnaroundDays: 7, status: 'Active', createdAt: ts, updatedAt: ts },
    { id: 'lab-4', referenceNumber: 'LAB-004', name: 'Apex Aligner Studio — Demo', city: 'Chennai', contactPerson: 'Deepak R.', phone: '+91 9842X XXX24', email: 'apexlab.demo@example.com', turnaroundDays: 10, status: 'Active', createdAt: ts, updatedAt: ts },
  ];
  const labCases: DentalLabCase[] = [];
  for (let i = 1; i <= 30; i++) {
    const pat = patients[i + 20];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    const lab = pick(dentalLabs, rng);
    const sent = subDays(now, randInt(2, 35, rng));
    const exp = addDays(sent, lab.turnaroundDays);
    const st = pick(['Draft', 'Sent to Lab — Demo', 'In Progress', 'Awaiting Delivery', 'Received', 'Administratively Closed'] as const, rng);
    labCases.push({
      id: `lcase-${i}`,
      referenceNumber: formatReferenceNumber('DLAB', i, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: den.id,
      labId: lab.id,
      category: pick(['Crowns', 'Bridges', 'Dentures', 'Retainers', 'Orthodontic Appliances', 'Implant Restorations'], rng),
      toothNumber: pick(sampleFDI, rng),
      workDescription: 'Fictional custom dental laboratory work record.',
      materialDescription: pick(['Zirconia (Demo)', 'PFM (Demo)', 'Acrylic (Demo)', 'Thermoform Sheet (Demo)'], rng),
      shadeDescription: pick(['A2', 'A1', 'B1', 'B2'], rng),
      sentDate: format(sent, 'yyyy-MM-dd'),
      expectedDeliveryDate: format(exp, 'yyyy-MM-dd'),
      receivedDate: st === 'Received' || st === 'Administratively Closed' ? format(addDays(exp, -1), 'yyyy-MM-dd') : undefined,
      labCostPaise: rupeesToPaise(pick([1500, 2200, 3000, 4500, 6000], rng)),
      history: [{ date: format(sent, 'yyyy-MM-dd'), status: 'Sent to Lab — Demo', note: 'Recorded locally in demo.' }],
      status: st,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 13. Implant Cases (15)
  const implantCases: ImplantCase[] = [];
  for (let i = 1; i <= 15; i++) {
    const pat = patients[i + 50];
    const den = pick(dentists.filter((d) => d.specialization === 'Implant Dentistry'), rng);
    implantCases.push({
      id: `imp-${i}`,
      referenceNumber: formatReferenceNumber('IMP', i, true, 5, year),
      branchId: den.branchId,
      patientId: pat.id,
      dentistId: den.id,
      toothNumber: pick([14, 16, 24, 26, 36, 46], rng),
      labCaseId: labCases[i % labCases.length].id,
      procedureDescription: 'Manually entered demonstration implant case documentation.',
      componentReference: `DEMO-CMP-${100 + i}`,
      batchReference: `BAT-IMP-${2026}-${i}`,
      recordedStage: pick(['Planning Recorded', 'Stage 1 Recorded', 'Crown Fitting Stage', 'Review Recorded'], rng),
      upcomingAppointmentDate: format(addDays(now, randInt(3, 40, rng)), 'yyyy-MM-dd'),
      financialStatus: pick(['Pending', 'Partial', 'Paid'], rng),
      milestones: [{ id: `im-${i}`, stage: 'Case Registered', date: format(subDays(now, 30), 'yyyy-MM-dd') }],
      status: pick(['Registered', 'Planning Recorded', 'Active', 'Follow-up Scheduled', 'Administratively Completed'], rng),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 14. Patient Documents (demo placeholders) & Prescriptions
  const patientDocuments: PatientDocument[] = patients.slice(0, 20).map((p, i) => ({
    id: `doc-${i + 1}`,
    referenceNumber: `DOC-${String(i + 1).padStart(4, '0')}`,
    patientId: p.id,
    category: pick(['Radiograph Placeholder', 'Treatment Document', 'Consultation Notes', 'Laboratory Document'], rng),
    title: `Demo Record Attachment #${i + 1}`,
    recordedDate: format(subDays(now, randInt(1, 60, rng)), 'yyyy-MM-dd'),
    author: 'Demonstration Staff',
    description: 'Fictional placeholder document metadata — no real patient images.',
    fileName: `demo-record-${i + 1}.txt`,
    mimeType: 'text/plain',
    fileSize: 256,
    status: 'Active',
    createdAt: ts,
    updatedAt: ts,
  }));

  const prescriptions: Prescription[] = Array.from({ length: 24 }, (_, i) => {
    const pat = patients[i];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    return {
      id: `rx-${i + 1}`,
      referenceNumber: formatReferenceNumber('RX', i + 1, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: den.id,
      date: format(subDays(now, randInt(0, 45, rng)), 'yyyy-MM-dd'),
      items: [
        {
          id: `rxi-${i}-1`,
          medicineName: 'Demo Placeholder Item A',
          strength: 'Sample Strength',
          instruction: 'Non-actionable demonstration instruction text',
          frequency: 'Placeholder schedule',
          duration: 'Placeholder duration',
          quantity: 1,
        },
      ],
      notes: BRANDING.prescriptionWatermark,
      status: i % 5 === 0 ? 'Draft' : 'Recorded',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 15. Follow-ups (90)
  const followUps: FollowUp[] = [];
  const fupCats: FollowUpCategory[] = ['Routine Review', 'Treatment Session Review', 'Orthodontic Review', 'Dental Laboratory Fitting', 'Manually Scheduled Recall', 'Administrative Follow-up'];
  for (let i = 1; i <= 90; i++) {
    const pat = patients[(i - 1) % patients.length];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    const offset = i <= 12 ? 0 : randInt(-20, 35, rng);
    const due = format(offset >= 0 ? addDays(now, offset) : subDays(now, -offset), 'yyyy-MM-dd');
    const st: FollowUp['status'] =
      offset < 0 ? (i % 2 === 0 ? 'Completed' : 'Overdue') : offset === 0 ? 'Due' : pick(['Pending', 'Appointment Scheduled'], rng);
    followUps.push({
      id: `fup-${i}`,
      referenceNumber: formatReferenceNumber('FUP', i, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: den.id,
      category: pick(fupCats, rng),
      dueDate: due,
      assignedStaff: 'Reception Desk — Demo',
      contactStatus: st === 'Completed' || st === 'Appointment Scheduled' ? 'Confirmed' : 'Not Contacted',
      notes: 'Manually scheduled demonstration follow-up.',
      status: st,
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 16. Treatment Estimates (70)
  const estimates: TreatmentEstimate[] = [];
  for (let i = 1; i <= 70; i++) {
    const plan = treatmentPlans[i - 1];
    const items = treatmentPlanItems.filter((it) => it.planId === plan.id);
    const estItems = items.map((it) => ({
      id: `ei-${i}-${it.sortOrder}`,
      planItemId: it.id,
      procedureId: it.procedureId,
      description: it.procedureName,
      toothNumber: it.toothNumber,
      quantity: it.quantity,
      unitPricePaise: it.unitPricePaise,
      discountPaise: it.discountPaise,
      taxRatePercent: 0,
      lineTotalPaise: it.estimatedAmountPaise,
      accepted: true,
      invoiced: i <= 40,
    }));
    const subtotal = estItems.reduce((s, e) => s + e.unitPricePaise * e.quantity, 0);
    const discount = estItems.reduce((s, e) => s + e.discountPaise, 0);
    estimates.push({
      id: `est-${i}`,
      referenceNumber: formatReferenceNumber('EST', i, true, 5, year),
      branchId: plan.branchId,
      patientId: plan.patientId,
      dentistId: plan.dentistId,
      planId: plan.id,
      validUntil: format(addDays(now, 30), 'yyyy-MM-dd'),
      items: estItems,
      subtotalPaise: subtotal,
      discountPaise: discount,
      taxPaise: 0,
      totalPaise: subtotal - discount,
      notes: 'Demonstration estimate — not a valid quotation or medical consent.',
      status: i <= 40 ? 'Converted to Invoice' : pick(['Draft', 'Shared — Demo', 'Accepted — Demo'], rng),
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 17. Invoices (160) & Payments (220)
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const payMethods: PaymentMethod[] = [
    'Cash — Demo', 'UPI — Simulated', 'Card — Simulated', 'Bank Transfer — Simulated',
  ];
  let paySeq = 1;
  for (let i = 1; i <= 160; i++) {
    const pat = patients[(i - 1) % 140];
    const den = dentists.find((d) => d.id === pat.preferredDentistId) || dentists[0];
    const invDateObj = subDays(now, i <= 12 ? 0 : randInt(1, 140, rng));
    const invDate = format(invDateObj, 'yyyy-MM-dd');
    const dueDate = format(addDays(invDateObj, 15), 'yyyy-MM-dd');
    const p1 = pick(procedures, rng);
    const p2 = rng() > 0.5 ? pick(procedures, rng) : null;
    const rawProcs = p2 ? [p1, p2] : [p1];
    const lines: InvoiceLine[] = rawProcs.map((pr, idx) => {
      const disc = rng() > 0.78 ? Math.round(pr.pricePaise * 0.05) : 0;
      const calc = calcLineTotalsPaise(1, pr.pricePaise, disc, 0);
      return {
        id: `invl-${i}-${idx}`,
        sourceType: 'manual',
        category: pr.category,
        description: pr.name,
        quantity: 1,
        unitPricePaise: pr.pricePaise,
        discountPaise: calc.discountPaise,
        taxRatePercent: 0,
        netAmountPaise: calc.netAmountPaise,
        taxPaise: 0,
        totalPaise: calc.totalPaise,
      };
    });
    const subtotalPaise = lines.reduce((s, l) => s + l.unitPricePaise * l.quantity, 0);
    const discountPaise = lines.reduce((s, l) => s + l.discountPaise, 0);
    const totalPaise = subtotalPaise - discountPaise;

    let paidAmountPaise = 0;
    let status: Invoice['status'] = 'Paid';
    if (i <= 115) {
      paidAmountPaise = totalPaise;
      status = 'Paid';
    } else if (i <= 140) {
      paidAmountPaise = Math.round(totalPaise * 0.5);
      status = 'Partially Paid';
    } else if (i <= 152) {
      paidAmountPaise = 0;
      status = dueDate < today ? 'Overdue' : 'Issued';
    } else {
      paidAmountPaise = 0;
      status = 'Draft';
    }

    const invId = `inv-${i}`;
    invoices.push({
      id: invId,
      referenceNumber: formatReferenceNumber('INV', i, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      dentistId: den.id,
      invoiceDate: invDate,
      dueDate,
      lines,
      subtotalPaise,
      discountPaise,
      taxPaise: 0,
      totalPaise,
      paidAmountPaise,
      creditAmountPaise: 0,
      outstandingPaise: status === 'Draft' ? totalPaise : Math.max(0, totalPaise - paidAmountPaise),
      notes: 'Demonstration invoice — not valid for actual tax or payment collection.',
      status,
      createdAt: invDate + 'T11:00:00.000Z',
      updatedAt: ts,
    });

    if (paidAmountPaise > 0) {
      if (status === 'Paid' && i % 5 === 0) {
        const part1 = Math.round(paidAmountPaise * 0.4);
        const part2 = paidAmountPaise - part1;
        payments.push({
          id: `pay-${paySeq}`,
          referenceNumber: formatReferenceNumber('RCT', paySeq, true, 5, year),
          branchId: pat.branchId,
          patientId: pat.id,
          invoiceId: invId,
          amountPaise: part1,
          refundedPaise: 0,
          paymentDate: invDate,
          method: pick(payMethods, rng),
          transactionReference: `DEMO-${10000 + paySeq}`,
          receivedBy: 'Reception Desk — Demo',
          status: 'Completed',
          createdAt: ts,
          updatedAt: ts,
        });
        paySeq++;
        payments.push({
          id: `pay-${paySeq}`,
          referenceNumber: formatReferenceNumber('RCT', paySeq, true, 5, year),
          branchId: pat.branchId,
          patientId: pat.id,
          invoiceId: invId,
          amountPaise: part2,
          refundedPaise: 0,
          paymentDate: format(addDays(invDateObj, 2), 'yyyy-MM-dd'),
          method: pick(payMethods, rng),
          transactionReference: `DEMO-${10000 + paySeq}`,
          receivedBy: 'Accountant — Demo',
          status: 'Completed',
          createdAt: ts,
          updatedAt: ts,
        });
        paySeq++;
      } else {
        payments.push({
          id: `pay-${paySeq}`,
          referenceNumber: formatReferenceNumber('RCT', paySeq, true, 5, year),
          branchId: pat.branchId,
          patientId: pat.id,
          invoiceId: invId,
          amountPaise: paidAmountPaise,
          refundedPaise: 0,
          paymentDate: invDate,
          method: pick(payMethods, rng),
          transactionReference: `DEMO-${10000 + paySeq}`,
          receivedBy: 'Reception Desk — Demo',
          status: 'Completed',
          createdAt: ts,
          updatedAt: ts,
        });
        paySeq++;
      }
    }
  }

  // Add a few unallocated advances
  for (let a = 0; a < 8; a++) {
    const pat = patients[a * 5];
    payments.push({
      id: `pay-${paySeq}`,
      referenceNumber: formatReferenceNumber('RCT', paySeq, true, 5, year),
      branchId: pat.branchId,
      patientId: pat.id,
      amountPaise: rupeesToPaise(pick([1000, 2000, 5000], rng)),
      refundedPaise: 0,
      paymentDate: format(subDays(now, randInt(1, 20, rng)), 'yyyy-MM-dd'),
      method: pick(payMethods, rng),
      receivedBy: 'Reception Desk — Demo',
      notes: 'Unallocated demo advance payment',
      status: 'Completed',
      createdAt: ts,
      updatedAt: ts,
    });
    paySeq++;
  }

  // 18. Installment Plans (8) & Insurance Claims (10)
  const installmentPlans: InstallmentPlan[] = Array.from({ length: 8 }, (_, i) => {
    const oc = orthodonticCases[i];
    const amt = oc.packageAmountPaise;
    const per = Math.round(amt / 4);
    return {
      id: `inst-${i + 1}`,
      referenceNumber: `INST-${year}-${String(i + 1).padStart(4, '0')}`,
      branchId: oc.branchId,
      patientId: oc.patientId,
      totalAmountPaise: amt,
      advanceAmountPaise: per,
      installments: [0, 1, 2, 3].map((n) => ({
        id: `inst-${i + 1}-${n + 1}`,
        number: n + 1,
        dueDate: format(addDays(now, (n - 1) * 30), 'yyyy-MM-dd'),
        amountPaise: n === 3 ? amt - per * 3 : per,
        paidPaise: n === 0 ? per : 0,
        status: n === 0 ? 'Paid' : n === 1 ? 'Due' : 'Upcoming',
      })),
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const insuranceClaims: InsuranceClaim[] = Array.from({ length: 10 }, (_, i) => {
    const inv = invoices[i * 4];
    const claimed = inv.totalPaise;
    const approved = i % 3 === 0 ? claimed : Math.round(claimed * 0.8);
    return {
      id: `ins-${i + 1}`,
      referenceNumber: `CLM-${year}-${String(i + 1).padStart(4, '0')}`,
      branchId: inv.branchId,
      patientId: inv.patientId,
      invoiceId: inv.id,
      insurerName: pick(['DemoCare Health Insurer', 'Fictional Shield TPA', 'SampleMed Assurance'], rng),
      policyReference: `DEMO-POL-${10000 + i}`,
      claimedAmountPaise: claimed,
      approvedAmountPaise: i < 5 ? approved : 0,
      settledAmountPaise: i < 2 ? approved : 0,
      submissionDate: format(subDays(now, randInt(3, 30, rng)), 'yyyy-MM-dd'),
      status: i < 2 ? 'Settled' : i < 5 ? 'Approved' : i < 8 ? 'Under Review' : 'Submitted — Demo',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 19. Suppliers (16)
  const suppliers: Supplier[] = Array.from({ length: 16 }, (_, i) => {
    const loc = pick(TN_LOCATIONS, rng);
    return {
      id: `sup-${i + 1}`,
      referenceNumber: `SUP-${String(i + 1).padStart(3, '0')}`,
      name: `${pick(['Prime', 'Kongu', 'Apex', 'Nova', 'Sri', 'South India', 'Metro', 'Precision'], rng)} Dental Supplies ${i + 1} — Demo`,
      category: pick(['Restorative Materials', 'Orthodontic Components', 'Dental Instruments', 'Medicines', 'General Consumables'], rng),
      contactPerson: `${pick(FIRST_NAMES_M, rng)} ${pick(LAST_NAMES, rng)}`,
      phone: `+91 9842X XX${String(300 + i)}`,
      email: `supplier${i + 1}.demo@example.com`,
      city: loc.city,
      paymentTerms: pick(['Net 15', 'Net 30', 'Immediate — Demo'], rng),
      outstandingPaise: rupeesToPaise(pick([0, 4500, 12000, 28000], rng)),
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 20. Inventory Items (75 materials + 25 medicines) & Batches & Movements
  const invCategories: InventoryCategory[] = [
    'Restorative Materials', 'Impression Materials', 'Dental Instruments',
    'Orthodontic Components', 'Implant Components', 'General Consumables',
    'Protective Equipment', 'Sterilization Supplies', 'Laboratory Materials', 'Office Supplies',
  ];
  const materialNames = [
    'Composite Resin Syringe — A2', 'Composite Resin Syringe — A3', 'Bonding Agent Bottle',
    'Etchant Gel Syringe', 'Alginate Impression Powder', 'Silicone Putty Kit',
    'Light Body Impression Paste', 'Sterile Gloves Box (M)', 'Sterile Gloves Box (L)',
    'Disposable Face Mask Box', 'Suction Tip Pack', 'Cotton Roll Pack',
    'Gauze Swab Pack', 'Bracket Kit — Metal', 'Bracket Kit — Ceramic',
    'Orthodontic Archwire Pack', 'Elastic Module Ties', 'Endodontic File Set',
    'Gutta Percha Points', 'Paper Points Pack', 'Prophy Paste Jar',
    'Polishing Brush Pack', 'Articulating Paper Book', 'Wedge Assortment Kit',
    'Matrix Band Strip Roll', 'Dental Bib Pack', 'Surface Wipe Canister',
    'Autoclave Pouch Roll', 'Indicator Tape Roll', 'Implant Analog Set',
  ];
  const inventoryItems: InventoryItem[] = [];
  const inventoryBatches: InventoryBatch[] = [];
  const stockMovements: StockMovement[] = [];

  for (let i = 1; i <= 75; i++) {
    const baseName = materialNames[(i - 1) % materialNames.length];
    const name = i <= materialNames.length ? baseName : `${baseName} (Variant ${Math.ceil(i / materialNames.length)})`;
    const qty = i <= 10 ? randInt(2, 8, rng) : randInt(15, 120, rng);
    const reorder = 12;
    const cost = rupeesToPaise(pick([180, 350, 650, 1200, 2400, 4800], rng));
    const itemId = `item-${i}`;
    inventoryItems.push({
      id: itemId,
      referenceNumber: `MAT-${String(i).padStart(4, '0')}`,
      sku: `DMAT-${String(1000 + i)}`,
      name,
      category: invCategories[(i - 1) % invCategories.length],
      isMedicine: false,
      description: 'Fictional dental inventory item for demonstration.',
      unitOfMeasure: pick(['Box', 'Pack', 'Kit', 'Syringe', 'Bottle', 'Unit'], rng),
      stockLocation: pick(['Main Store — Erode', 'Operatory Cabinet', 'Salem Store', 'CBE Store'], rng),
      availableQuantity: qty,
      reorderLevel: reorder,
      unitCostPaise: cost,
      supplierId: pick(suppliers, rng).id,
      batchTracked: true,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    const expOffset = i % 11 === 0 ? -10 : i % 7 === 0 ? 22 : randInt(120, 480, rng);
    const batchId = `bat-${i}`;
    inventoryBatches.push({
      id: batchId,
      itemId,
      branchId: 'br-erode',
      batchNumber: `B-${year}-${String(i).padStart(3, '0')}`,
      quantity: qty,
      expiryDate: format(addDays(now, expOffset), 'yyyy-MM-dd'),
      unitCostPaise: cost,
      receivedDate: format(subDays(now, randInt(10, 90, rng)), 'yyyy-MM-dd'),
      status: expOffset < 0 ? 'Expired' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    stockMovements.push({
      id: `mov-${i}`,
      itemId,
      batchId,
      branchId: 'br-erode',
      type: 'Opening Balance',
      quantityDelta: qty,
      balanceAfter: qty,
      reason: 'Initial demo stock balance',
      date: format(subDays(now, 30), 'yyyy-MM-dd'),
      recordedBy: 'Inventory Manager — Demo',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  for (let i = 1; i <= 25; i++) {
    const qty = i <= 4 ? randInt(3, 9, rng) : randInt(20, 150, rng);
    const itemId = `med-${i}`;
    const cost = rupeesToPaise(pick([40, 85, 120, 210, 320], rng));
    inventoryItems.push({
      id: itemId,
      referenceNumber: `MED-${String(i).padStart(4, '0')}`,
      sku: `DMED-${String(2000 + i)}`,
      name: `Demo Fictional Medicine ${String(i).padStart(2, '0')}`,
      category: 'Medicines',
      isMedicine: true,
      productForm: pick(['Tablet Strip (Demo)', 'Capsule Pack (Demo)', 'Oral Solution (Demo)', 'Topical Gel (Demo)'], rng),
      description: 'Strictly fictional medicine placeholder — not real clinical guidance.',
      unitOfMeasure: pick(['Strip', 'Bottle', 'Tube'], rng),
      stockLocation: 'Demo Medicine Cabinet',
      availableQuantity: qty,
      reorderLevel: 15,
      unitCostPaise: cost,
      sellingPricePaise: Math.round(cost * 1.25),
      supplierId: pick(suppliers, rng).id,
      batchTracked: true,
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
    const expOffset = i === 1 ? 18 : i === 2 ? -5 : randInt(90, 420, rng);
    const batchId = `mbat-${i}`;
    inventoryBatches.push({
      id: batchId,
      itemId,
      branchId: 'br-erode',
      batchNumber: `MB-${year}-${String(i).padStart(3, '0')}`,
      quantity: qty,
      expiryDate: format(addDays(now, expOffset), 'yyyy-MM-dd'),
      unitCostPaise: cost,
      receivedDate: format(subDays(now, 25), 'yyyy-MM-dd'),
      status: expOffset < 0 ? 'Expired' : 'Active',
      createdAt: ts,
      updatedAt: ts,
    });
  }

  // 21. Purchase Orders (28)
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 28 }, (_, i) => {
    const sup = pick(suppliers, rng);
    const item = inventoryItems[i % 50];
    const ordQty = randInt(10, 40, rng);
    const lineTot = ordQty * item.unitCostPaise;
    const st = pick(['Draft', 'Submitted', 'Approved', 'Ordered', 'Partially Received', 'Received', 'Closed'] as const, rng);
    return {
      id: `po-${i + 1}`,
      referenceNumber: formatReferenceNumber('PO', i + 1, true, 5, year),
      branchId: 'br-erode',
      supplierId: sup.id,
      orderDate: format(subDays(now, randInt(1, 60, rng)), 'yyyy-MM-dd'),
      expectedDeliveryDate: format(addDays(now, randInt(-5, 14, rng)), 'yyyy-MM-dd'),
      items: [
        {
          id: `poi-${i + 1}-1`,
          inventoryItemId: item.id,
          itemName: item.name,
          orderedQty: ordQty,
          receivedQty: st === 'Received' || st === 'Closed' ? ordQty : st === 'Partially Received' ? Math.floor(ordQty / 2) : 0,
          unitPricePaise: item.unitCostPaise,
          taxRatePercent: 0,
          lineTotalPaise: lineTot,
        },
      ],
      totalAmountPaise: lineTot,
      notes: 'Demonstration procurement order.',
      status: st,
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 22. Expenses (60)
  const expCats: Expense['category'][] = [
    'Clinic Rent', 'Electricity', 'Water', 'Staff Salaries', 'Dental Materials',
    'Laboratory Charges', 'Equipment Maintenance', 'Marketing', 'Office Supplies', 'Cleaning', 'Administrative Expenses',
  ];
  const expenses: Expense[] = Array.from({ length: 60 }, (_, i) => ({
    id: `exp-${i + 1}`,
    referenceNumber: `EXP-${year}-${String(i + 1).padStart(4, '0')}`,
    branchId: pick(branches, rng).id,
    category: pick(expCats, rng),
    description: `Demonstration clinic expense entry #${i + 1}`,
    date: format(subDays(now, randInt(0, 110, rng)), 'yyyy-MM-dd'),
    amountPaise: rupeesToPaise(pick([1200, 2800, 4500, 8500, 15000, 32000, 45000], rng)),
    payee: pick(['EB Utility — Demo', 'Property Management — Demo', 'Lab Partner — Demo', 'Local Vendor — Demo'], rng),
    paymentMethod: pick(['Bank Transfer — Simulated', 'Cash — Demo', 'UPI — Simulated'], rng),
    sourceType: 'manual',
    status: i < 45 ? 'Paid' : pick(['Approved', 'Pending Approval', 'Draft'], rng),
    createdAt: ts,
    updatedAt: ts,
  }));

  // 23. Equipment (22) & Sterilization Records (20)
  const equipment: Equipment[] = Array.from({ length: 22 }, (_, i) => {
    const nextSvc = format(addDays(now, i < 4 ? randInt(-8, 5, rng) : randInt(20, 180, rng)), 'yyyy-MM-dd');
    return {
      id: `eqp-${i + 1}`,
      referenceNumber: formatReferenceNumber('EQP', i + 1, false, 5),
      branchId: pick(branches, rng).id,
      name: i < 10 ? `Dental Chair Unit ${String(i + 1).padStart(2, '0')}` : pick(['Digital RVG Unit — Demo', 'Air Compressor Unit', 'Autoclave Unit — Demo', 'Ultrasonic Scaler', 'Curing Light Unit', 'Workstation PC'], rng),
      category: i < 10 ? 'Dental Chairs' : pick(['Imaging Equipment', 'Compressors', 'Sterilization Equipment', 'Dental Laboratory Equipment', 'Computers'], rng),
      manufacturer: pick(['DemoMed Corp', 'ApexDent Systems', 'NovaDental — Demo'], rng),
      model: `LD-${200 + i}`,
      serialReference: `SER-DEMO-${5000 + i}`,
      location: i < 10 ? chairs[i].room : 'Central Equipment Room',
      chairId: i < 10 ? chairs[i].id : undefined,
      purchaseDate: format(subMonths(now, randInt(6, 40, rng)), 'yyyy-MM-dd'),
      purchaseCostPaise: rupeesToPaise(pick([18000, 45000, 120000, 280000], rng)),
      nextServiceDate: nextSvc,
      assignedTechnician: 'Service Partner — Demo',
      maintenanceHistory: [
        { id: `mh-${i}`, date: format(subMonths(now, 3), 'yyyy-MM-dd'), type: 'Routine Check', notes: 'Administrative service log entry.', costPaise: rupeesToPaise(2500), technician: 'Demo Tech' },
      ],
      status: i === 7 ? 'Under Maintenance' : i < 4 ? 'Maintenance Scheduled' : 'Available',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const sterilizationRecords: SterilizationRecord[] = Array.from({ length: 20 }, (_, i) => ({
    id: `str-${i + 1}`,
    referenceNumber: `STR-${year}-${String(i + 1).padStart(4, '0')}`,
    branchId: pick(branches, rng).id,
    instrumentSet: pick(['General Exam Set A', 'Restorative Set B', 'Endodontic Tray C', 'Surgical Pack D', 'Ortho Pliers Set'], rng),
    equipmentReference: 'EQP-00013',
    cycleReference: `CYC-DEMO-${100 + i}`,
    operator: 'Dental Assistant — Demo',
    startDateTime: format(subDays(now, i), 'yyyy-MM-dd') + 'T09:15',
    endDateTime: format(subDays(now, i), 'yyyy-MM-dd') + 'T10:00',
    processNotes: 'Administrative log placeholder — does not certify clinical sterilization.',
    status: i < 15 ? 'Documentation Completed' : pick(['Record Pending', 'Record In Progress', 'Review Required'], rng),
    createdAt: ts,
    updatedAt: ts,
  }));

  // 24. Employees (30), Attendance, Leave Requests, Payroll
  const empCategories: Employee['category'][] = [
    'Receptionists', 'Dental Assistants', 'Laboratory Coordinators', 'Accountants',
    'Inventory Staff', 'Administrative Staff', 'Housekeeping Staff',
  ];
  const employees: Employee[] = Array.from({ length: 30 }, (_, i) => {
    const isDent = i < 14;
    const br = isDent ? dentists[i].branchId : pick(branches, rng).id;
    const baseSal = isDent ? pick([65000, 80000, 95000, 110000], rng) : pick([18000, 24000, 30000, 38000], rng);
    return {
      id: `emp-${i + 1}`,
      referenceNumber: formatReferenceNumber('EMP', i + 1, false, 5),
      branchId: br,
      name: isDent ? dentists[i].name : `${pick(i % 2 === 0 ? FIRST_NAMES_F : FIRST_NAMES_M, rng)} ${pick(LAST_NAMES, rng)}`,
      designation: isDent ? dentists[i].specialization : empCategories[(i - 14) % empCategories.length],
      category: isDent ? 'Dentists' : empCategories[(i - 14) % empCategories.length],
      employmentType: 'Full-Time',
      shift: pick(['Morning (09:00–17:00)', 'Afternoon (12:00–20:00)', 'General (10:00–18:00)'], rng),
      joiningDate: format(subMonths(now, randInt(4, 48, rng)), 'yyyy-MM-dd'),
      phone: `+91 97XXX XX${String(100 + i)}`,
      email: `emp${i + 1}.demo@poeagedental.example.com`,
      basicSalaryPaise: rupeesToPaise(baseSal),
      allowancesPaise: rupeesToPaise(Math.round(baseSal * 0.15)),
      deductionsPaise: rupeesToPaise(Math.round(baseSal * 0.05)),
      status: 'Active',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // Compact attendance: last 14 days for all 30 employees (420 rows)
  const attendance: AttendanceRecord[] = [];
  for (let d = 0; d < 14; d++) {
    const dt = format(subDays(now, d), 'yyyy-MM-dd');
    employees.forEach((emp, idx) => {
      const st: AttendanceRecord['status'] = d % 7 === 6 ? 'Weekly Off' : rng() > 0.08 ? 'Present' : pick(['Half Day', 'Approved Leave', 'Absent'] as const, rng);
      attendance.push({
        id: `att-${emp.id}-${dt}`,
        employeeId: emp.id,
        branchId: emp.branchId,
        date: dt,
        shift: emp.shift,
        checkIn: st === 'Present' || st === 'Half Day' ? '09:05' : undefined,
        checkOut: st === 'Present' ? '17:30' : st === 'Half Day' ? '13:30' : undefined,
        workedHours: st === 'Present' ? 8.42 : st === 'Half Day' ? 4.42 : 0,
        status: st,
        createdAt: ts,
        updatedAt: ts,
      });
    });
  }

  const leaveRequests: LeaveRequest[] = Array.from({ length: 12 }, (_, i) => {
    const emp = employees[i % employees.length];
    const start = addDays(now, i < 4 ? randInt(3, 12, rng) : randInt(-25, -5, rng));
    return {
      id: `lv-${i + 1}`,
      referenceNumber: `LV-${year}-${String(i + 1).padStart(4, '0')}`,
      employeeId: emp.id,
      dentistId: i < 14 ? dentists[i].id : undefined,
      branchId: emp.branchId,
      leaveType: pick(['Casual Leave', 'Sick Leave', 'Earned Leave'], rng),
      startDate: format(start, 'yyyy-MM-dd'),
      endDate: format(addDays(start, randInt(0, 2, rng)), 'yyyy-MM-dd'),
      reason: 'Demonstration leave request entry.',
      status: i < 4 ? 'Pending' : pick(['Approved', 'Approved', 'Rejected'], rng),
      createdAt: ts,
      updatedAt: ts,
    };
  });

  const prevPeriod = format(subMonths(now, 1), 'yyyy-MM');
  const payrollRecords: PayrollRecord[] = employees.slice(0, 20).map((emp, i) => {
    const gross = emp.basicSalaryPaise + emp.allowancesPaise;
    return {
      id: `pr-${i + 1}`,
      referenceNumber: `PAY-${prevPeriod}-${String(i + 1).padStart(3, '0')}`,
      employeeId: emp.id,
      branchId: emp.branchId,
      payPeriod: prevPeriod,
      payableDays: 30,
      basicSalaryPaise: emp.basicSalaryPaise,
      allowancesPaise: emp.allowancesPaise,
      grossPayPaise: gross,
      deductionsPaise: emp.deductionsPaise,
      netPayPaise: gross - emp.deductionsPaise,
      paidDate: format(subDays(now, 5), 'yyyy-MM-dd'),
      status: i < 15 ? 'Marked Paid' : 'Approved',
      createdAt: ts,
      updatedAt: ts,
    };
  });

  // 25. Feedback (35)
  const feedbackTickets: FeedbackTicket[] = Array.from({ length: 35 }, (_, i) => ({
    id: `fb-${i + 1}`,
    referenceNumber: `FBK-${year}-${String(i + 1).padStart(4, '0')}`,
    branchId: pick(branches, rng).id,
    patientId: patients[i].id,
    category: pick(['Appointment Experience', 'Reception', 'Waiting Time', 'Billing', 'Staff Communication', 'Clinic Facilities'], rng),
    rating: pick([5, 5, 4, 4, 4, 3, 5], rng),
    comment: 'Fictional demonstration feedback entry — not a verified testimonial.',
    assignedStaff: 'Clinic Manager — Demo',
    date: format(subDays(now, randInt(1, 50, rng)), 'yyyy-MM-dd'),
    status: i < 8 ? 'Open' : i < 16 ? 'Under Review' : 'Resolved',
    createdAt: ts,
    updatedAt: ts,
  }));

  // 26. Notifications & Activity Logs
  const notifications: AppNotification[] = [
    { id: 'n-1', title: 'Low stock dental materials', message: '10 dental material items are at or below reorder threshold.', category: 'inventory', severity: 'warning', linkTo: '/inventory?tab=alerts', dedupeKey: 'low-stock', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'n-2', title: 'Approaching batch expiry', message: 'Review inventory batches expiring within 60 days.', category: 'inventory', severity: 'warning', linkTo: '/inventory?tab=batches', dedupeKey: 'expiry', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'n-3', title: 'Follow-ups due today', message: '12 administrative follow-up records are scheduled for today.', category: 'followUps', severity: 'info', linkTo: '/follow-ups', dedupeKey: 'fup-today', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'n-4', title: 'Equipment maintenance due', message: 'Salem Chair 03 is marked Under Maintenance.', category: 'equipment', severity: 'danger', linkTo: '/equipment', dedupeKey: 'eqp-maint', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'n-5', title: 'Pending leave approvals', message: '4 staff leave requests await demonstration approval.', category: 'hr', severity: 'info', linkTo: '/leave', dedupeKey: 'lv-pending', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
    { id: 'n-6', title: 'Pending laboratory deliveries', message: 'Active dental lab cases are awaiting local delivery confirmation.', category: 'lab', severity: 'warning', linkTo: '/dental-lab', dedupeKey: 'lab-pending', read: false, dismissed: false, createdAt: ts, updatedAt: ts },
  ];

  const activityLogs: ActivityLog[] = [
    { id: 'act-1', timestamp: ts, module: 'System', action: 'Initialize', recordNumber: 'DEMO-INIT', userName: 'System', userRole: 'Super Administrator', description: 'Initialized Poeage Dental Clinic demonstration database with interconnected fictional records.', createdAt: ts, updatedAt: ts },
    { id: 'act-2', timestamp: subDays(now, 0).toISOString(), module: 'Appointments', action: 'Check-in', recordNumber: appointments[0]?.referenceNumber, userName: 'Priya Dharshini V.', userRole: 'Receptionist', description: 'Updated appointment check-in status on Today\'s Clinic board.', createdAt: ts, updatedAt: ts },
    { id: 'act-3', timestamp: subDays(now, 1).toISOString(), module: 'Billing', action: 'Payment', recordNumber: payments[0]?.referenceNumber, userName: 'Rajeshwari Venkat', userRole: 'Accountant', description: 'Recorded simulated payment against issued dental invoice.', createdAt: ts, updatedAt: ts },
  ];

  // Reference counters
  const counters: ReferenceCounter[] = [
    { id: 'patient', prefix: 'DEN-PAT', nextValue: patients.length + 1, includeYear: false, padLength: 6, lastYear: year },
    { id: 'appointment', prefix: 'APT', nextValue: appointments.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'consultation', prefix: 'CON', nextValue: consultations.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'chart', prefix: 'CHART', nextValue: chartRevisions.length + 1, includeYear: false, padLength: 5, lastYear: year },
    { id: 'treatment_plan', prefix: 'TP', nextValue: treatmentPlans.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'treatment_session', prefix: 'TS', nextValue: treatmentSessions.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'ortho', prefix: 'ORTH', nextValue: orthodonticCases.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'implant', prefix: 'IMP', nextValue: implantCases.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'lab_case', prefix: 'DLAB', nextValue: labCases.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'followup', prefix: 'FUP', nextValue: followUps.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'estimate', prefix: 'EST', nextValue: estimates.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'invoice', prefix: 'INV', nextValue: invoices.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'receipt', prefix: 'RCT', nextValue: payments.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'po', prefix: 'PO', nextValue: purchaseOrders.length + 1, includeYear: true, padLength: 5, lastYear: year },
    { id: 'employee', prefix: 'EMP', nextValue: employees.length + 1, includeYear: false, padLength: 5, lastYear: year },
    { id: 'equipment', prefix: 'EQP', nextValue: equipment.length + 1, includeYear: false, padLength: 5, lastYear: year },
    { id: 'prescription', prefix: 'RX', nextValue: prescriptions.length + 1, includeYear: true, padLength: 5, lastYear: year },
  ];

  // Clear and bulk populate inside a single Dexie transaction
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
    await db.clinicProfiles.put(DEFAULT_CLINIC_PROFILE);
    await db.settings.put(DEFAULT_SETTINGS);
    await db.referenceCounters.bulkPut(counters);
    await db.branches.bulkPut(branches);
    await db.chairs.bulkPut(chairs);
    await db.dentists.bulkPut(dentists);
    await db.procedures.bulkPut(procedures);
    await db.patients.bulkPut(patients);
    await db.appointments.bulkPut(appointments);
    await db.consultations.bulkPut(consultations);
    await db.chartRevisions.bulkPut(chartRevisions);
    await db.toothRecords.bulkPut(toothRecords);
    await db.treatmentPlans.bulkPut(treatmentPlans);
    await db.treatmentPlanItems.bulkPut(treatmentPlanItems);
    await db.treatmentSessions.bulkPut(treatmentSessions);
    await db.orthodonticCases.bulkPut(orthodonticCases);
    await db.dentalLabs.bulkPut(dentalLabs);
    await db.labCases.bulkPut(labCases);
    await db.implantCases.bulkPut(implantCases);
    await db.patientDocuments.bulkPut(patientDocuments);
    await db.prescriptions.bulkPut(prescriptions);
    await db.followUps.bulkPut(followUps);
    await db.estimates.bulkPut(estimates);
    await db.invoices.bulkPut(invoices);
    await db.payments.bulkPut(payments);
    await db.installmentPlans.bulkPut(installmentPlans);
    await db.insuranceClaims.bulkPut(insuranceClaims);
    await db.suppliers.bulkPut(suppliers);
    await db.inventoryItems.bulkPut(inventoryItems);
    await db.inventoryBatches.bulkPut(inventoryBatches);
    await db.stockMovements.bulkPut(stockMovements);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.expenses.bulkPut(expenses);
    await db.equipment.bulkPut(equipment);
    await db.sterilizationRecords.bulkPut(sterilizationRecords);
    await db.employees.bulkPut(employees);
    await db.attendance.bulkPut(attendance);
    await db.leaveRequests.bulkPut(leaveRequests);
    await db.payrollRecords.bulkPut(payrollRecords);
    await db.feedbackTickets.bulkPut(feedbackTickets);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });
}
