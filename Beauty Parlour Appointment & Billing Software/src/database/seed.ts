import { addDays, format, subDays } from 'date-fns';
import { db } from './db';
import { generateId, rupeesToPaise } from '@/utils/format';
import { calculateLineTotals, minutesToTime } from '@/domain/calculations';
import type {
  AppNotification,
  AppSettings,
  Appointment,
  AppointmentServiceLine,
  AttendanceRecord,
  Branch,
  BridalBooking,
  BridalFunction,
  BridalQuotation,
  BridalTrial,
  CashClosingRecord,
  CommissionEntry,
  ConsumptionRecipe,
  Customer,
  CustomerEnquiry,
  CustomerFeedback,
  CustomerFollowUp,
  CustomerMembership,
  CustomerPackage,
  CustomerPayment,
  CustomerPreference,
  DemoUser,
  Employee,
  EmployeeSkill,
  Expense,
  GiftVoucher,
  GoodsReceipt,
  Invoice,
  LoyaltyLedgerEntry,
  MembershipPlan,
  PackageRedemption,
  Product,
  ProductBatch,
  ProductCategory,
  Promotion,
  PurchaseOrder,
  RefundRecord,
  ServiceCategory,
  ServiceItem,
  ServicePackage,
  ServiceStation,
  StaffPayment,
  StaffShift,
  StaffTip,
  StockConsumptionRecord,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierBill,
  SupplierPayment,
  WalkInQueueEntry,
} from '@/types/models';

const SEED_VERSION = 1;

function pick<T>(arr: readonly T[], idx: number): T {
  return arr[idx % arr.length];
}

function isoDate(offsetDays: number): string {
  return format(offsetDays >= 0 ? addDays(new Date(), offsetDays) : subDays(new Date(), Math.abs(offsetDays)), 'yyyy-MM-dd');
}

function isoTs(offsetDays = 0, hour = 10, min = 0): string {
  const d = offsetDays >= 0 ? addDays(new Date(), offsetDays) : subDays(new Date(), Math.abs(offsetDays));
  d.setHours(hour, min, 0, 0);
  return d.toISOString();
}

export async function seedDatabaseIfEmpty(forceReset = false): Promise<boolean> {
  const existingSettings = await db.settings.get('singleton');
  const existingBranches = await db.branches.count();
  if (!forceReset && existingSettings?.demoSeedVersion === SEED_VERSION && existingBranches > 0) {
    return false;
  }

  if (forceReset) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
  }

  const now = new Date().toISOString();
  const base = (branchId: string, status = 'Active') => ({
    branchId,
    status,
    createdAt: now,
    updatedAt: now,
    createdBy: 'demo-admin',
    updatedBy: 'demo-admin',
  });

  // 1. Branches (5)
  const branchDefs = [
    { id: 'br-erode', code: 'ERD', name: 'Poeage Beauty Studio — Erode', city: 'Erode', address: '42 Perundurai Road, Erode 638011', phone: '+91 98*** ***01', email: 'erode.demo@example.com', isMain: true },
    { id: 'br-cbe', code: 'CBE', name: 'Poeage Beauty Studio — Coimbatore', city: 'Coimbatore', address: '118 Race Course Road, Coimbatore 641018', phone: '+91 98*** ***02', email: 'coimbatore.demo@example.com', isMain: false },
    { id: 'br-slm', code: 'SLM', name: 'Poeage Beauty Studio — Salem', city: 'Salem', address: '75 Fairlands Main Road, Salem 636016', phone: '+91 98*** ***03', email: 'salem.demo@example.com', isMain: false },
    { id: 'br-tpr', code: 'TPR', name: 'Poeage Beauty Studio — Tiruppur', city: 'Tiruppur', address: '29 Avinashi Road, Tiruppur 641602', phone: '+91 98*** ***04', email: 'tiruppur.demo@example.com', isMain: false },
    { id: 'br-chn', code: 'CHN', name: 'Poeage Beauty Studio — Chennai', city: 'Chennai', address: '214 Khader Nawaz Khan Road, Chennai 600006', phone: '+91 98*** ***05', email: 'chennai.demo@example.com', isMain: false },
  ];
  const branches: Branch[] = branchDefs.map((b) => ({
    ...base(b.id, 'Active'),
    ...b,
    openingTime: '09:30',
    closingTime: '20:30',
    workingDays: [0, 1, 2, 3, 4, 5, 6],
  })) as Branch[];

  // 2. Employees (28)
  const staffNames = [
    ['Anjali Devi', 'Senior Beautician', 'Senior Beautician', 'Senior', ['Cosmetic Facial Services', 'Grooming', 'Hair Spa']],
    ['Sowmiya Raj', 'Bridal Makeup Artist', 'Bridal Makeup Artist', 'Lead Artist', ['Bridal Makeup', 'Saree Draping', 'Bridal Hairstyling', 'Party Makeup']],
    ['Haripriya Kumar', 'Senior Hair Stylist', 'Hair Stylist', 'Senior', ['Haircut', 'Hair Styling', 'Hair Spa']],
    ['Ramya Mohan', 'Nail Technician', 'Nail Technician', 'Standard', ['Manicure', 'Pedicure', 'Nail Art']],
    ['Kavitha Selvam', 'Branch Manager', 'Salon Manager', 'Lead Artist', ['Customer Consultation', 'Grooming']],
    ['Janani Ravi', 'Beauty Assistant', 'Beauty Assistant', 'Assistant', ['Service Assistance', 'Grooming']],
    ['Archana Kumar', 'Front Desk Receptionist', 'Receptionist', 'Standard', ['Customer Consultation']],
    ['Nivetha Suresh', 'Makeup Artist', 'Makeup Artist', 'Senior', ['Party Makeup', 'Bridal Makeup', 'Saree Draping']],
    ['Deepa Narayanan', 'Senior Beautician', 'Senior Beautician', 'Senior', ['Cosmetic Facial Services', 'Grooming', 'Manicure']],
    ['Abinaya Krishnan', 'Hair Stylist', 'Hair Stylist', 'Standard', ['Haircut', 'Hair Styling', 'Hair Spa']],
    ['Sandhya Balasubramanian', 'Bridal Makeup Artist', 'Bridal Makeup Artist', 'Lead Artist', ['Bridal Makeup', 'Bridal Hairstyling', 'Saree Draping']],
    ['Pavithra Venkat', 'Junior Beautician', 'Junior Beautician', 'Junior', ['Grooming', 'Cosmetic Facial Services', 'Service Assistance']],
    ['Keerthi Sundaram', 'Nail Technician', 'Nail Technician', 'Standard', ['Manicure', 'Pedicure', 'Nail Art']],
    ['Lakshmi Prabha', 'Senior Beautician', 'Senior Beautician', 'Senior', ['Cosmetic Facial Services', 'Grooming', 'Pedicure']],
    ['Monisha Arul', 'Makeup Artist', 'Makeup Artist', 'Standard', ['Party Makeup', 'Hair Styling', 'Saree Draping']],
    ['Nandhini Velu', 'Hair Stylist', 'Hair Stylist', 'Senior', ['Haircut', 'Hair Spa', 'Hair Styling']],
    ['Priyadharshini M', 'Cashier & Billing Executive', 'Cashier', 'Standard', ['Customer Consultation']],
    ['Karthik Rajan', 'Inventory Executive', 'Inventory Executive', 'Standard', ['Service Assistance']],
    ['Vennila Ganesan', 'Junior Beautician', 'Junior Beautician', 'Junior', ['Grooming', 'Manicure', 'Pedicure']],
    ['Suganya Natarajan', 'Beauty Assistant', 'Beauty Assistant', 'Assistant', ['Service Assistance']],
    ['Tamilarasi S', 'Bridal Makeup Artist', 'Bridal Makeup Artist', 'Lead Artist', ['Bridal Makeup', 'Saree Draping', 'Bridal Hairstyling']],
    ['Subha Lakshmi', 'Senior Beautician', 'Senior Beautician', 'Senior', ['Cosmetic Facial Services', 'Grooming', 'Hair Spa']],
    ['Vidhya Shankar', 'Product Sales Executive', 'Product Sales Executive', 'Standard', ['Customer Consultation']],
    ['Roshini Kumar', 'Hair Stylist', 'Hair Stylist', 'Standard', ['Haircut', 'Hair Styling']],
    ['Hemalatha D', 'Salon Manager', 'Salon Manager', 'Lead Artist', ['Customer Consultation']],
    ['Gayathri R', 'Receptionist', 'Receptionist', 'Standard', ['Customer Consultation']],
    ['Bhuvaneswari K', 'Junior Beautician', 'Junior Beautician', 'Junior', ['Grooming', 'Cosmetic Facial Services']],
    ['Sharmila P', 'Housekeeping Staff', 'Housekeeping Staff', 'Standard', ['Service Assistance']],
  ] as const;

  const employees: Employee[] = staffNames.map((s, idx) => {
    const branch = pick(branches, idx % 5);
    return {
      id: `emp-${idx + 1}`,
      ref: `EMP-${String(idx + 1).padStart(4, '0')}`,
      ...base(branch.id, idx === 19 ? 'On Leave' : 'Active'),
      name: s[0],
      designation: s[1],
      department: s[2].includes('Bridal') || s[2].includes('Makeup') ? 'Makeup' : s[2].includes('Hair') ? 'Hair' : s[2].includes('Nail') ? 'Nails' : s[2].includes('Manager') || s[2].includes('Reception') || s[2].includes('Cashier') ? 'Operations' : 'Beauty Care',
      category: s[2] as Employee['category'],
      employmentType: idx % 7 === 0 ? 'Part-Time' : 'Full-Time',
      phone: `+91 97*** **${String(10 + idx).padStart(2, '0')}`,
      email: `${s[0].toLowerCase().replace(/[^a-z]/g, '.')}@example.com`,
      joiningDate: isoDate(-(120 + idx * 35)),
      experienceTier: s[3] as Employee['experienceTier'],
      skills: [...s[4]],
      defaultShiftStart: '09:30',
      defaultShiftEnd: '20:30',
      breakStart: '13:30',
      breakEnd: '14:15',
      baseSalaryPaise: rupeesToPaise(s[3] === 'Lead Artist' ? 38000 : s[3] === 'Senior' ? 26000 : s[3] === 'Standard' ? 20000 : 15000),
      serviceCommissionPct: s[3] === 'Lead Artist' ? 15 : s[3] === 'Senior' ? 12 : 8,
      retailCommissionPct: 6,
      bridalCommissionPct: s[2].includes('Bridal') ? 18 : 10,
    } as Employee;
  });

  // Ensure main branch (br-erode) has rich diverse beauticians for scheduling
  employees[0].branchId = 'br-erode'; // Anjali Devi - Senior Beautician
  employees[1].branchId = 'br-erode'; // Sowmiya Raj - Bridal Makeup Artist
  employees[2].branchId = 'br-erode'; // Haripriya Kumar - Hair Stylist
  employees[3].branchId = 'br-erode'; // Ramya Mohan - Nail Technician
  employees[4].branchId = 'br-erode'; // Kavitha Selvam - Branch Manager
  employees[5].branchId = 'br-erode'; // Janani Ravi - Beauty Assistant
  employees[6].branchId = 'br-erode'; // Archana Kumar - Receptionist
  employees[7].branchId = 'br-erode'; // Nivetha Suresh - Makeup Artist

  const employeeSkills: EmployeeSkill[] = [];
  employees.forEach((emp) => {
    emp.skills.forEach((sk, si) => {
      employeeSkills.push({
        id: `esk-${emp.id}-${si}`,
        employeeId: emp.id,
        skillName: sk,
        proficiency: emp.experienceTier,
        supervisorApproved: true,
        effectiveDate: emp.joiningDate,
        status: 'Active',
      });
    });
  });

  const staffShifts: StaffShift[] = [];
  for (let d = -2; d <= 5; d++) {
    const dt = isoDate(d);
    employees.slice(0, 15).forEach((emp, i) => {
      staffShifts.push({
        id: `shf-${emp.id}-${dt}`,
        employeeId: emp.id,
        branchId: emp.branchId,
        date: dt,
        startTime: i % 3 === 0 ? '09:30' : '10:00',
        endTime: i % 3 === 0 ? '19:30' : '20:30',
        breakStart: '13:30',
        breakEnd: '14:15',
        roleLabel: emp.designation,
        status: emp.status === 'On Leave' ? 'On Leave' : 'Scheduled',
      });
    });
  }

  // 3. Demo Users (12)
  const demoUsers: DemoUser[] = [
    { id: 'usr-1', ...base('br-erode', 'Active'), name: 'Kavitha Selvam', email: 'admin.demo@example.com', roleId: 'super_admin', employeeId: 'emp-5', avatarInitials: 'KS' },
    { id: 'usr-2', ...base('br-erode', 'Active'), name: 'Meenakshi Sundaram', email: 'owner.demo@example.com', roleId: 'business_owner', avatarInitials: 'MS' },
    { id: 'usr-3', ...base('br-erode', 'Active'), name: 'Anitha Murugan', email: 'manager.erode@example.com', roleId: 'branch_manager', avatarInitials: 'AM' },
    { id: 'usr-4', ...base('br-cbe', 'Active'), name: 'Hemalatha D', email: 'manager.cbe@example.com', roleId: 'branch_manager', employeeId: 'emp-25', avatarInitials: 'HD' },
    { id: 'usr-5', ...base('br-erode', 'Active'), name: 'Archana Kumar', email: 'reception.demo@example.com', roleId: 'receptionist', employeeId: 'emp-7', avatarInitials: 'AK' },
    { id: 'usr-6', ...base('br-erode', 'Active'), name: 'Anjali Devi', email: 'anjali.demo@example.com', roleId: 'beautician', employeeId: 'emp-1', avatarInitials: 'AD' },
    { id: 'usr-7', ...base('br-erode', 'Active'), name: 'Sowmiya Raj', email: 'sowmiya.demo@example.com', roleId: 'bridal_artist', employeeId: 'emp-2', avatarInitials: 'SR' },
    { id: 'usr-8', ...base('br-erode', 'Active'), name: 'Priyadharshini M', email: 'cashier.demo@example.com', roleId: 'cashier', employeeId: 'emp-17', avatarInitials: 'PM' },
    { id: 'usr-9', ...base('br-erode', 'Active'), name: 'Karthik Rajan', email: 'inventory.demo@example.com', roleId: 'inventory_manager', employeeId: 'emp-18', avatarInitials: 'KR' },
    { id: 'usr-10', ...base('br-erode', 'Active'), name: 'Prakash Nair', email: 'accounts.demo@example.com', roleId: 'accountant', avatarInitials: 'PN' },
    { id: 'usr-11', ...base('br-slm', 'Active'), name: 'Gayathri R', email: 'reception.slm@example.com', roleId: 'receptionist', employeeId: 'emp-26', avatarInitials: 'GR' },
    { id: 'usr-12', ...base('br-chn', 'Active'), name: 'Sandhya B', email: 'bridal.chn@example.com', roleId: 'bridal_artist', employeeId: 'emp-11', avatarInitials: 'SB' },
  ] as DemoUser[];

  // 4. Service Categories (12)
  const serviceCategories: ServiceCategory[] = [
    { id: 'scat-1', code: 'HAIR', name: 'Hair Services', description: 'Haircuts, styling, wash, spa, and smoothening services.', color: '#A44968', sortOrder: 1, status: 'Active' },
    { id: 'scat-2', code: 'GROOM', name: 'Threading & Grooming', description: 'Eyebrow threading, upper lip, and face grooming.', color: '#7865A8', sortOrder: 2, status: 'Active' },
    { id: 'scat-3', code: 'WAX', name: 'Waxing Services', description: 'Regular and full-body waxing care.', color: '#527A68', sortOrder: 3, status: 'Active' },
    { id: 'scat-4', code: 'FAC', name: 'Facials & Cleanups', description: 'Hydrating, fruit, gold-inspired cosmetic facials and cleanups.', color: '#B4657F', sortOrder: 4, status: 'Active' },
    { id: 'scat-5', code: 'DETAN', name: 'De-Tan & Glow', description: 'Cosmetic de-tan and brightening care routines.', color: '#A15C08', sortOrder: 5, status: 'Active' },
    { id: 'scat-6', code: 'MANI', name: 'Hand Care & Manicure', description: 'Classic, spa manicure, shaping and polish.', color: '#2864A3', sortOrder: 6, status: 'Active' },
    { id: 'scat-7', code: 'PEDI', name: 'Foot Care & Pedicure', description: 'Classic and luxury pedicure rituals.', color: '#18734D', sortOrder: 7, status: 'Active' },
    { id: 'scat-8', code: 'NAIL', name: 'Nail Art & Extensions', description: 'Gel polish, French tips, and nail art designs.', color: '#86354F', sortOrder: 8, status: 'Active' },
    { id: 'scat-9', code: 'MKP', name: 'Party & Occasion Makeup', description: 'Evening, party, and bridesmaid makeup services.', color: '#493044', sortOrder: 9, status: 'Active' },
    { id: 'scat-10', code: 'ENG', name: 'Engagement & Reception', description: 'High-definition occasion makeup and hairstyling.', color: '#62394F', sortOrder: 10, status: 'Active' },
    { id: 'scat-11', code: 'BRDL', name: 'Bridal Makeup', description: 'Traditional Muhurtham and custom bridal makeup.', color: '#A44968', sortOrder: 11, status: 'Active' },
    { id: 'scat-12', code: 'DRP', name: 'Saree Draping & Trials', description: 'Precision pleating, saree draping, and bridal trials.', color: '#7865A8', sortOrder: 12, status: 'Active' },
  ];

  // 5. Services (60)
  const svcDefs: [string, string, number, number, string, string][] = [
    ['Haircut — Layer / U-Cut', 'scat-1', 45, 450, 'Haircut', 'Hair Styling Chair'],
    ['Hair Trimming', 'scat-1', 25, 250, 'Haircut', 'Hair Styling Chair'],
    ['Hair Wash & Conditioning', 'scat-1', 30, 350, 'Hair Styling', 'Hair Wash Station'],
    ['Blow Dry Styling', 'scat-1', 30, 499, 'Hair Styling', 'Hair Styling Chair'],
    ['Ironing / Curls Styling', 'scat-1', 45, 699, 'Hair Styling', 'Hair Styling Chair'],
    ['Classic Hair Spa', 'scat-1', 60, 1299, 'Hair Spa', 'Hair Wash Station'],
    ['Deep Nourishing Hair Spa', 'scat-1', 75, 1699, 'Hair Spa', 'Hair Wash Station'],
    ['Global Hair Colour Styling', 'scat-1', 90, 2999, 'Hair Styling', 'Hair Styling Chair'],
    ['Root Touch-Up Colour', 'scat-1', 60, 1499, 'Hair Styling', 'Hair Styling Chair'],
    ['Hair Straightening Service', 'scat-1', 150, 4999, 'Hair Styling', 'Hair Styling Chair'],
    ['Hair Smoothening Service', 'scat-1', 150, 5499, 'Hair Styling', 'Hair Styling Chair'],
    ['Occasion Hairstyling', 'scat-1', 45, 1199, 'Hair Styling', 'Makeup Chair'],
    ['Eyebrow Threading', 'scat-2', 15, 100, 'Grooming', 'Beauty Treatment Bed'],
    ['Upper Lip Threading', 'scat-2', 10, 60, 'Grooming', 'Beauty Treatment Bed'],
    ['Chin Threading', 'scat-2', 10, 70, 'Grooming', 'Beauty Treatment Bed'],
    ['Full Face Threading', 'scat-2', 25, 280, 'Grooming', 'Beauty Treatment Bed'],
    ['Eyebrow Shaping & Tint', 'scat-2', 25, 399, 'Grooming', 'Beauty Treatment Bed'],
    ['Beauty Grooming Mini Package', 'scat-2', 40, 499, 'Grooming', 'Beauty Treatment Bed'],
    ['Regular Underarms Waxing', 'scat-3', 20, 199, 'Grooming', 'Beauty Treatment Bed'],
    ['Full Arms Waxing', 'scat-3', 30, 450, 'Grooming', 'Beauty Treatment Bed'],
    ['Half Legs Waxing', 'scat-3', 30, 399, 'Grooming', 'Beauty Treatment Bed'],
    ['Full Legs Waxing', 'scat-3', 45, 699, 'Grooming', 'Beauty Treatment Bed'],
    ['Full Arms & Full Legs Waxing', 'scat-3', 60, 999, 'Grooming', 'Beauty Treatment Bed'],
    ['Premium Roll-On Waxing', 'scat-3', 45, 899, 'Grooming', 'Beauty Treatment Bed'],
    ['Basic Cosmetic Cleanup', 'scat-4', 35, 599, 'Cosmetic Facial Services', 'Facial Room'],
    ['Classic Glow Cleanup', 'scat-4', 40, 799, 'Cosmetic Facial Services', 'Facial Room'],
    ['Basic Cosmetic Facial', 'scat-4', 50, 999, 'Cosmetic Facial Services', 'Facial Room'],
    ['Hydrating Cosmetic Facial', 'scat-4', 60, 1499, 'Cosmetic Facial Services', 'Facial Room'],
    ['Gold-Inspired Cosmetic Facial', 'scat-4', 70, 1999, 'Cosmetic Facial Services', 'Facial Room'],
    ['Fruit-Based Cosmetic Facial', 'scat-4', 55, 1199, 'Cosmetic Facial Services', 'Facial Room'],
    ['Pearl Radiance Facial', 'scat-4', 65, 1799, 'Cosmetic Facial Services', 'Facial Room'],
    ['Signature Luxury Facial', 'scat-4', 75, 2499, 'Cosmetic Facial Services', 'Facial Room'],
    ['Face De-Tan Pack', 'scat-5', 30, 499, 'Cosmetic Facial Services', 'Facial Room'],
    ['Neck & Back De-Tan', 'scat-5', 35, 699, 'Cosmetic Facial Services', 'Beauty Treatment Bed'],
    ['Full Arms De-Tan', 'scat-5', 30, 599, 'Cosmetic Facial Services', 'Beauty Treatment Bed'],
    ['Full Body Polishing (Cosmetic)', 'scat-5', 90, 2999, 'Cosmetic Facial Services', 'Facial Room'],
    ['Classic Manicure', 'scat-6', 35, 699, 'Manicure', 'Manicure Station'],
    ['Spa Manicure', 'scat-6', 45, 999, 'Manicure', 'Manicure Station'],
    ['Nail Shaping & Cuticle Care', 'scat-6', 20, 299, 'Manicure', 'Manicure Station'],
    ['Hand Care Package', 'scat-6', 50, 1199, 'Manicure', 'Manicure Station'],
    ['Classic Pedicure', 'scat-7', 45, 899, 'Pedicure', 'Pedicure Station'],
    ['Spa Luxury Pedicure', 'scat-7', 60, 1299, 'Pedicure', 'Pedicure Station'],
    ['Heel Refresh Foot Care', 'scat-7', 35, 749, 'Pedicure', 'Pedicure Station'],
    ['Foot Care Package', 'scat-7', 65, 1499, 'Pedicure', 'Pedicure Station'],
    ['Nail Polish Application', 'scat-8', 20, 249, 'Nail Art', 'Manicure Station'],
    ['Gel Polish Manicure', 'scat-8', 45, 1099, 'Nail Art', 'Manicure Station'],
    ['French Tip Nail Art', 'scat-8', 40, 899, 'Nail Art', 'Manicure Station'],
    ['Custom Nail Art (Set)', 'scat-8', 60, 1499, 'Nail Art', 'Manicure Station'],
    ['Party Makeup (Classic)', 'scat-9', 75, 3499, 'Party Makeup', 'Makeup Chair'],
    ['Occasion HD Makeup', 'scat-9', 90, 4499, 'Party Makeup', 'Makeup Chair'],
    ['Bridesmaid Makeup', 'scat-9', 75, 3999, 'Party Makeup', 'Makeup Chair'],
    ['Hairstyle & Makeup Combo', 'scat-9', 105, 4999, 'Party Makeup', 'Makeup Chair'],
    ['Engagement Makeup', 'scat-10', 120, 7999, 'Bridal Makeup', 'Bridal Makeup Room'],
    ['Reception Makeup', 'scat-10', 150, 12999, 'Bridal Makeup', 'Bridal Makeup Room'],
    ['Traditional Bridal Makeup', 'scat-11', 180, 18999, 'Bridal Makeup', 'Bridal Makeup Room'],
    ['HD Wedding Muhurtham Makeup', 'scat-11', 210, 24999, 'Bridal Makeup', 'Bridal Makeup Room'],
    ['Royal Bridal Signature Look', 'scat-11', 240, 32999, 'Bridal Makeup', 'Bridal Makeup Room'],
    ['Saree Draping (Silk / Pleat)', 'scat-12', 35, 999, 'Saree Draping', 'Bridal Makeup Room'],
    ['Pre-Pleating & Box Folding', 'scat-12', 45, 799, 'Saree Draping', 'Private Consultation Area'],
    ['Bridal Makeup Trial Session', 'scat-12', 90, 2999, 'Bridal Makeup', 'Bridal Makeup Room'],
  ];

  const services: ServiceItem[] = svcDefs.map((s, idx) => ({
    id: `srv-${idx + 1}`,
    ref: `SRV-${String(idx + 1).padStart(4, '0')}`,
    ...base('br-erode', 'Active'),
    name: s[0],
    categoryId: s[1],
    description: `${s[0]} — fictional demonstration beauty service description.`,
    durationMin: s[2],
    prepBufferMin: s[2] >= 120 ? 15 : 5,
    cleanupBufferMin: s[2] >= 60 ? 10 : 5,
    requiredSkill: s[4],
    staffCount: s[1] === 'scat-11' ? 2 : 1,
    requiredStationType: s[5],
    basePricePaise: rupeesToPaise(s[3]),
    taxRatePct: 18,
    commissionEligible: true,
    commissionRatePct: s[1] === 'scat-11' ? 15 : 10,
    popular: [0, 5, 12, 24, 27, 36, 40, 48, 52, 54].includes(idx),
  })) as ServiceItem[];

  // 6. Service Stations (25)
  const stationDefs: [string, ServiceStation['category'], boolean, string][] = [
    ['Hair Chair 01', 'Hair Styling Chair', true, 'br-erode'],
    ['Hair Chair 02', 'Hair Styling Chair', true, 'br-erode'],
    ['Hair Wash 01', 'Hair Wash Station', true, 'br-erode'],
    ['Facial Suite Rose', 'Facial Room', true, 'br-erode'],
    ['Facial Suite Ivory', 'Facial Room', true, 'br-erode'],
    ['Grooming Bed 01', 'Beauty Treatment Bed', true, 'br-erode'],
    ['Makeup Chair 01', 'Makeup Chair', true, 'br-erode'],
    ['Bridal Suite Royal', 'Bridal Makeup Room', true, 'br-erode'],
    ['Mani Station 01', 'Manicure Station', true, 'br-erode'],
    ['Pedi Lounge 01', 'Pedicure Station', true, 'br-erode'],
    ['Consultation Lounge', 'Private Consultation Area', false, 'br-erode'],
    ['CBE Hair Chair 01', 'Hair Styling Chair', true, 'br-cbe'],
    ['CBE Facial Suite 01', 'Facial Room', true, 'br-cbe'],
    ['CBE Bridal Room', 'Bridal Makeup Room', true, 'br-cbe'],
    ['CBE Pedi Station', 'Pedicure Station', true, 'br-cbe'],
    ['SLM Hair Chair 01', 'Hair Styling Chair', true, 'br-slm'],
    ['SLM Facial Room', 'Facial Room', true, 'br-slm'],
    ['SLM Bridal Suite', 'Bridal Makeup Room', true, 'br-slm'],
    ['TPR Hair Chair 01', 'Hair Styling Chair', true, 'br-tpr'],
    ['TPR Facial Room', 'Facial Room', true, 'br-tpr'],
    ['TPR Mani-Pedi Lounge', 'Manicure Station', true, 'br-tpr'],
    ['CHN Hair Chair 01', 'Hair Styling Chair', true, 'br-chn'],
    ['CHN Facial Suite 01', 'Facial Room', true, 'br-chn'],
    ['CHN Bridal Suite A', 'Bridal Makeup Room', true, 'br-chn'],
    ['CHN Makeup Chair 02', 'Makeup Chair', true, 'br-chn'],
  ];
  const serviceStations: ServiceStation[] = stationDefs.map((st, idx) => ({
    id: `sta-${idx + 1}`,
    ref: `STA-${String(idx + 1).padStart(4, '0')}`,
    ...base(st[3], idx === 4 ? 'In Use' : idx === 6 ? 'Reserved' : 'Available'),
    name: st[0],
    category: st[1],
    exclusive: st[2],
    capacity: st[2] ? 1 : 3,
    cleanupBufferMin: 10,
  })) as ServiceStation[];

  // 7. Customers (80)
  const firstNames = [
    'Divya', 'Priya', 'Nandhini', 'Keerthana', 'Harini', 'Aishwarya', 'Revathi', 'Meena',
    'Anitha', 'Kavitha', 'Deepika', 'Shalini', 'Swetha', 'Gayathri', 'Pavithra', 'Sangeetha',
    'Vimala', 'Janaki', 'Lakshmi', 'Radhika', 'Nithya', 'Soundarya', 'Madhavi', 'Priyanka',
    'Poornima', 'Surya', 'Krithika', 'Lavanya', 'Ramya', 'Sowndarya', 'Varsha', 'Shruthi',
  ];
  const lastNames = [
    'Kumar', 'Anand', 'Raj', 'Mohan', 'Suresh', 'Selvam', 'Karthik', 'Prakash',
    'Murugan', 'Ramesh', 'Arun', 'Ravi', 'Balaji', 'Venkat', 'Krishnan', 'Sundaram',
  ];
  const customers: Customer[] = Array.from({ length: 80 }, (_, idx) => {
    const fn = pick(firstNames, idx);
    const ln = pick(lastNames, Math.floor(idx / 2) + (idx % 5));
    const branch = pick(branches, idx % 5);
    const beaut = pick(employees.slice(0, 8), idx);
    return {
      id: `cus-${idx + 1}`,
      ref: `CUS-${String(idx + 1).padStart(4, '0')}`,
      ...base(branch.id, idx % 15 === 0 ? 'VIP' : idx % 19 === 0 ? 'Inactive' : 'Active'),
      name: `${fn} ${ln}`,
      phone: `+91 98*** **${String(20 + (idx % 79)).padStart(2, '0')}`,
      email: `${fn.toLowerCase()}.${ln.toLowerCase()}${idx + 1}@example.com`,
      city: branch.city,
      preferredBranchId: branch.id,
      preferredBeauticianId: beaut.id,
      preferredServices: [services[idx % 20].id, services[(idx + 12) % 45].id],
      communicationPreference: idx % 3 === 0 ? 'In-Person' : 'Phone',
      celebrationDate: `${String((idx % 12) + 1).padStart(2, '0')}-${String((idx % 27) + 1).padStart(2, '0')}`,
      loyaltyPoints: 120 + (idx * 37) % 1400,
      notes: 'Fictional customer profile for local demonstration.',
      tags: idx % 15 === 0 ? ['VIP', 'Bridal Lead'] : idx % 6 === 0 ? ['Regular'] : ['New'],
    } as Customer;
  });

  const customerPreferences: CustomerPreference[] = customers.slice(0, 30).map((c, idx) => ({
    id: `cpref-${idx + 1}`,
    customerId: c.id,
    preferredHairstyle: pick(['Soft Waves', 'Low Bun', 'Sleek Blowout', 'Classic Braid', 'Natural Layers'], idx),
    preferredMakeupStyle: pick(['Dewy Natural', 'Traditional Matte', 'Soft Glam', 'Minimal Radiant'], idx),
    colourPreference: pick(['Warm Gold', 'Rosewood', 'Berry Plum', 'Neutral Nude'], idx),
    preferredProductCategory: pick(['Herbal Care', 'Fragrance-Light', 'Premium Salon Line'], idx),
    fragrancePreference: pick(['Mild Floral', 'Unscented', 'Fresh Citrus'], idx),
    comfortPreferences: 'Prefers warm towels and quiet ambience.',
    productsToAvoid: idx % 4 === 0 ? 'Heavy ammonia-based dyes (staff manual check reminder).' : 'None noted.',
    notes: 'Preference reminder only — not a medical assessment.',
    updatedAt: now,
  }));

  // 8. Service Packages (10) & Membership Plans (4)
  const servicePackages: ServicePackage[] = [
    { id: 'pkg-1', ref: 'PKG-0001', ...base('br-erode'), name: 'Essential Beauty Package', description: 'Cleanup, eyebrow threading, manicure, and basic hairstyling.', items: [{ serviceId: 'srv-25', serviceName: 'Basic Cosmetic Cleanup', quantity: 1 }, { serviceId: 'srv-13', serviceName: 'Eyebrow Threading', quantity: 1 }, { serviceId: 'srv-37', serviceName: 'Classic Manicure', quantity: 1 }, { serviceId: 'srv-4', serviceName: 'Blow Dry Styling', quantity: 1 }], pricePaise: rupeesToPaise(1499), validityDays: 90, transferable: false, discountEligible: false, cancellationRule: 'Non-refundable after first redemption.' },
    { id: 'pkg-2', ref: 'PKG-0002', ...base('br-erode'), name: 'Monthly Glow Package', description: 'Two cosmetic facials, two eyebrow threading sessions, one pedicure.', items: [{ serviceId: 'srv-28', serviceName: 'Hydrating Cosmetic Facial', quantity: 2 }, { serviceId: 'srv-13', serviceName: 'Eyebrow Threading', quantity: 2 }, { serviceId: 'srv-41', serviceName: 'Classic Pedicure', quantity: 1 }], pricePaise: rupeesToPaise(2999), validityDays: 90, transferable: false, discountEligible: false, cancellationRule: 'Pro-rata review by manager.' },
    { id: 'pkg-3', ref: 'PKG-0003', ...base('br-erode'), name: 'Hair Care Package', description: 'Four classic hair spa sessions.', items: [{ serviceId: 'srv-6', serviceName: 'Classic Hair Spa', quantity: 4 }], pricePaise: rupeesToPaise(3499), validityDays: 180, transferable: false, discountEligible: false, cancellationRule: 'Standard demo policy.' },
    { id: 'pkg-4', ref: 'PKG-0004', ...base('br-erode'), name: 'Pre-Bridal Classic Package', description: 'Configured facials, grooming, manicure, pedicure, and hair spa.', items: [{ serviceId: 'srv-29', serviceName: 'Gold-Inspired Cosmetic Facial', quantity: 2 }, { serviceId: 'srv-23', serviceName: 'Full Arms & Full Legs Waxing', quantity: 1 }, { serviceId: 'srv-38', serviceName: 'Spa Manicure', quantity: 1 }, { serviceId: 'srv-42', serviceName: 'Spa Luxury Pedicure', quantity: 1 }, { serviceId: 'srv-7', serviceName: 'Deep Nourishing Hair Spa', quantity: 1 }], pricePaise: rupeesToPaise(6999), validityDays: 120, transferable: false, discountEligible: true, cancellationRule: 'Valid for single bride.' },
    { id: 'pkg-5', ref: 'PKG-0005', ...base('br-erode'), name: 'Premium Bridal Preparation Package', description: 'Multi-session beauty services, styling consultation, and bridal prep.', items: [{ serviceId: 'srv-32', serviceName: 'Signature Luxury Facial', quantity: 2 }, { serviceId: 'srv-36', serviceName: 'Full Body Polishing (Cosmetic)', quantity: 1 }, { serviceId: 'srv-42', serviceName: 'Spa Luxury Pedicure', quantity: 2 }, { serviceId: 'srv-60', serviceName: 'Bridal Makeup Trial Session', quantity: 1 }], pricePaise: rupeesToPaise(12999), validityDays: 150, transferable: false, discountEligible: true, cancellationRule: 'Advance adjustment policy.' },
    { id: 'pkg-6', ref: 'PKG-0006', ...base('br-erode'), name: 'Party Beauty Combination', description: 'Occasion makeup, hairstyling, and saree draping.', items: [{ serviceId: 'srv-49', serviceName: 'Party Makeup (Classic)', quantity: 1 }, { serviceId: 'srv-12', serviceName: 'Occasion Hairstyling', quantity: 1 }, { serviceId: 'srv-58', serviceName: 'Saree Draping (Silk / Pleat)', quantity: 1 }], pricePaise: rupeesToPaise(3499), validityDays: 60, transferable: true, discountEligible: false, cancellationRule: '48-hour reschedule notice.' },
    { id: 'pkg-7', ref: 'PKG-0007', ...base('br-cbe'), name: 'Hand & Foot Ritual Duo', description: 'Two spa manicures and two spa pedicures.', items: [{ serviceId: 'srv-38', serviceName: 'Spa Manicure', quantity: 2 }, { serviceId: 'srv-42', serviceName: 'Spa Luxury Pedicure', quantity: 2 }], pricePaise: rupeesToPaise(3799), validityDays: 120, transferable: false, discountEligible: false, cancellationRule: 'Standard demo policy.' },
    { id: 'pkg-8', ref: 'PKG-0008', ...base('br-slm'), name: 'Express Grooming Bundle', description: 'Three eyebrow threading and two full arms waxing sessions.', items: [{ serviceId: 'srv-13', serviceName: 'Eyebrow Threading', quantity: 3 }, { serviceId: 'srv-20', serviceName: 'Full Arms Waxing', quantity: 2 }], pricePaise: rupeesToPaise(999), validityDays: 90, transferable: false, discountEligible: false, cancellationRule: 'Standard demo policy.' },
    { id: 'pkg-9', ref: 'PKG-0009', ...base('br-tpr'), name: 'Radiant Facial Trio', description: 'Three hydrating cosmetic facials.', items: [{ serviceId: 'srv-28', serviceName: 'Hydrating Cosmetic Facial', quantity: 3 }], pricePaise: rupeesToPaise(3699), validityDays: 120, transferable: false, discountEligible: false, cancellationRule: 'Standard demo policy.' },
    { id: 'pkg-10', ref: 'PKG-0010', ...base('br-chn'), name: 'Bridal Sister Trio Combo', description: 'Three bridesmaid makeup and saree draping sessions.', items: [{ serviceId: 'srv-51', serviceName: 'Bridesmaid Makeup', quantity: 3 }, { serviceId: 'srv-58', serviceName: 'Saree Draping (Silk / Pleat)', quantity: 3 }], pricePaise: rupeesToPaise(11999), validityDays: 90, transferable: true, discountEligible: true, cancellationRule: 'Same-event usage.' },
  ] as ServicePackage[];

  const membershipPlans: MembershipPlan[] = [
    { id: 'mplan-1', code: 'SILVER', name: 'Poeage Beauty Silver', durationDays: 180, feePaise: rupeesToPaise(999), discountPct: 5, loyaltyMultiplier: 1.2, includedSessionsNote: '2 complimentary eyebrow threading sessions', benefits: ['5% off regular services', 'Priority weekday booking', '1.2x loyalty points'], color: '#746875', status: 'Active' },
    { id: 'mplan-2', code: 'GOLD', name: 'Poeage Beauty Gold', durationDays: 365, feePaise: rupeesToPaise(2499), discountPct: 10, loyaltyMultiplier: 1.5, includedSessionsNote: '1 complimentary classic cleanup & 2 threading sessions', benefits: ['10% off regular services', '5% off retail products', '1.5x loyalty points'], color: '#A15C08', status: 'Active' },
    { id: 'mplan-3', code: 'PLAT', name: 'Poeage Beauty Platinum', durationDays: 365, feePaise: rupeesToPaise(4999), discountPct: 15, loyaltyMultiplier: 2, includedSessionsNote: '1 luxury facial & 1 hair spa per year', benefits: ['15% off services', '10% off retail products', '2x loyalty points', 'Complimentary birthday styling'], color: '#493044', status: 'Active' },
    { id: 'mplan-4', code: 'BRIDE', name: 'Bridal Beauty Club', durationDays: 270, feePaise: rupeesToPaise(6999), discountPct: 12, loyaltyMultiplier: 2, includedSessionsNote: 'Includes bridal consultation & style preview', benefits: ['12% off pre-bridal add-ons', 'Priority bridal artist slot', '10% family makeup privilege'], color: '#A44968', status: 'Active' },
  ];

  // 9. Customer Packages (35) & Redemptions (60)
  const customerPackages: CustomerPackage[] = Array.from({ length: 35 }, (_, idx) => {
    const cust = customers[idx];
    const pkg = pick(servicePackages, idx);
    const expiryOffset = idx < 6 ? 12 + idx : 45 + idx * 3;
    return {
      id: `cpkg-${idx + 1}`,
      ...base(cust.branchId, idx < 3 ? 'Exhausted' : 'Active'),
      customerId: cust.id,
      packageId: pkg.id,
      packageName: pkg.name,
      purchaseDate: isoDate(-(30 + idx * 2)),
      activationDate: isoDate(-(30 + idx * 2)),
      expiryDate: isoDate(expiryOffset),
      priceSnapshotPaise: pkg.pricePaise,
      paymentStatus: 'Paid',
      sessions: pkg.items.map((it) => ({
        serviceId: it.serviceId,
        serviceName: it.serviceName,
        total: it.quantity,
        reserved: 0,
        redeemed: idx < 3 ? it.quantity : Math.min(it.quantity - 1, idx % 2),
      })),
    } as CustomerPackage;
  });

  const packageRedemptions: PackageRedemption[] = Array.from({ length: 60 }, (_, idx) => {
    const cp = pick(customerPackages, idx);
    const sess = cp.sessions[0];
    return {
      id: `pred-${idx + 1}`,
      customerPackageId: cp.id,
      customerId: cp.customerId,
      serviceId: sess.serviceId,
      serviceName: sess.serviceName,
      employeeId: pick(employees.slice(0, 8), idx).id,
      quantity: 1,
      redeemedAt: isoTs(-(idx % 25), 11 + (idx % 6), 0),
      status: 'Redeemed',
    };
  });

  // 10. Customer Memberships (30)
  const customerMemberships: CustomerMembership[] = Array.from({ length: 30 }, (_, idx) => {
    const cust = customers[idx + 5];
    const plan = pick(membershipPlans, idx);
    const expOffset = idx < 5 ? 10 + idx : idx === 28 ? -5 : 90 + idx * 5;
    return {
      id: `cmbr-${idx + 1}`,
      ref: `MBR-${String(idx + 1).padStart(4, '0')}`,
      ...base(cust.branchId, expOffset < 0 ? 'Expired' : expOffset <= 20 ? 'Expiring Soon' : 'Active'),
      customerId: cust.id,
      planId: plan.id,
      planName: plan.name,
      purchaseDate: isoDate(-(60 + idx * 3)),
      activationDate: isoDate(-(60 + idx * 3)),
      expiryDate: isoDate(expOffset),
      paidAmountPaise: plan.feePaise,
      discountPctSnapshot: plan.discountPct,
    } as CustomerMembership;
  });

  // 11. Product Categories & Products (100) & Batches (120)
  const productCategories: ProductCategory[] = [
    { id: 'pcat-1', name: 'Shampoo & Conditioner', status: 'Active' },
    { id: 'pcat-2', name: 'Hair Serum & Styling', status: 'Active' },
    { id: 'pcat-3', name: 'Hair Spa Creams', status: 'Active' },
    { id: 'pcat-4', name: 'Facial & Cleansers', status: 'Active' },
    { id: 'pcat-5', name: 'Makeup Foundation & Powder', status: 'Active' },
    { id: 'pcat-6', name: 'Lip & Eye Makeup', status: 'Active' },
    { id: 'pcat-7', name: 'Nail Care & Polish', status: 'Active' },
    { id: 'pcat-8', name: 'Waxing Supplies', status: 'Active' },
    { id: 'pcat-9', name: 'Disposable & Hygiene', status: 'Active' },
    { id: 'pcat-10', name: 'Brushes & Beauty Tools', status: 'Active' },
  ];

  const prodTemplates = [
    ['Poeage Daily Care Shampoo', 'pcat-1', 'Dual-Use', 'ml', 250, 420, 699],
    ['Poeage Everyday Hair Conditioner', 'pcat-1', 'Retail', 'ml', 200, 380, 649],
    ['Poeage Smooth Finish Hair Serum', 'pcat-2', 'Retail', 'ml', 100, 520, 899],
    ['Poeage Keratin Hair Spa Mask', 'pcat-3', 'Professional', 'g', 500, 650, 1250],
    ['Poeage Gentle Cosmetic Cleanser', 'pcat-4', 'Dual-Use', 'ml', 200, 340, 599],
    ['Poeage Hydrating Facial Cream', 'pcat-4', 'Professional', 'g', 250, 780, 1499],
    ['Poeage Gold Glow Facial Kit', 'pcat-4', 'Professional', 'kit', 1, 950, 1899],
    ['Poeage Velvet Matte Foundation', 'pcat-5', 'Dual-Use', 'ml', 30, 890, 1599],
    ['Poeage Silk Compact Powder', 'pcat-5', 'Retail', 'g', 15, 410, 749],
    ['Poeage Rose Satin Lip Palette', 'pcat-6', 'Professional', 'unit', 1, 680, 1299],
    ['Poeage Nail Care Kit', 'pcat-7', 'Retail', 'kit', 1, 320, 599],
    ['Poeage Soft Cream Wax Tin', 'pcat-8', 'Professional', 'g', 800, 290, 550],
    ['Disposable Facial Towels (Pack)', 'pcat-9', 'Consumable', 'pcs', 50, 140, 0],
    ['Poeage Makeup Brush Set (12pc)', 'pcat-10', 'Reusable Tool', 'set', 1, 1200, 2199],
    ['Poeage Beauty Accessory Kit', 'pcat-10', 'Retail', 'kit', 1, 450, 799],
  ] as const;

  const suppliers: Supplier[] = Array.from({ length: 20 }, (_, idx) => ({
    id: `sup-${idx + 1}`,
    ref: `SUP-${String(idx + 1).padStart(4, '0')}`,
    ...base('br-erode', 'Active'),
    name: `Radiant Cosmetics Traders ${idx + 1}`,
    companyName: `Radiant Beauty Supplies Pvt Ltd (${pick(['Erode', 'Coimbatore', 'Chennai', 'Bengaluru', 'Salem'], idx)})`,
    category: pick(['Professional Cosmetics', 'Hair Care Products', 'Makeup Products', 'Nail Products', 'Disposable Materials'], idx),
    contactPerson: `${pick(['Suresh', 'Ramesh', 'Karthik', 'Priya', 'Deepak'], idx)} ${pick(['K', 'M', 'R', 'S'], idx)}`,
    phone: `+91 94*** **${String(10 + idx).padStart(2, '0')}`,
    email: `supplier${idx + 1}.demo@example.com`,
    address: `${10 + idx} Commercial Complex, Main Road`,
    city: pick(['Erode', 'Coimbatore', 'Chennai', 'Bengaluru', 'Salem'], idx),
    paymentTerms: idx % 2 === 0 ? 'Net 30 Days' : 'Net 15 Days',
    rating: 4 + (idx % 2) * 0.5,
  })) as Supplier[];

  const products: Product[] = Array.from({ length: 100 }, (_, idx) => {
    const t = pick(prodTemplates, idx);
    const branch = pick(branches, idx < 50 ? 0 : idx % 5);
    const isLow = idx % 11 === 0;
    const isOut = idx === 22 || idx === 66;
    const reorder = t[3] === 'ml' || t[3] === 'g' ? 500 : 12;
    const stock = isOut ? 0 : isLow ? Math.floor(reorder * 0.5) : reorder * (2 + (idx % 5));
    const expiryOffset = idx % 13 === 0 ? 18 : idx % 29 === 0 ? -10 : 180 + (idx % 12) * 30;
    return {
      id: `prd-${idx + 1}`,
      ref: `PRD-${String(idx + 1).padStart(4, '0')}`,
      sku: `Poeage-${String(1000 + idx)}`,
      barcode: `8901234${String(10000 + idx)}`,
      ...base(branch.id, isOut ? 'Out of Stock' : isLow ? 'Low Stock' : 'Active'),
      name: idx < prodTemplates.length ? t[0] : `${t[0]} — Variant ${Math.floor(idx / prodTemplates.length) + 1}`,
      categoryId: t[1],
      productType: t[2] as Product['productType'],
      brand: idx % 3 === 0 ? 'Poeage Studio Care' : idx % 3 === 1 ? 'Lumina Demo' : 'Velvet Pro Demo',
      description: 'Fictional beauty product record for demonstration inventory.',
      purchaseUnit: t[3] === 'ml' ? 'Bottle' : t[3] === 'g' ? 'Jar' : 'Pack',
      baseUnit: t[3],
      conversionFactor: t[4],
      currentStock: stock,
      reorderLevel: reorder,
      purchaseCostPaise: rupeesToPaise(t[5]),
      retailPricePaise: rupeesToPaise(t[6]),
      taxRatePct: 18,
      batchTracking: true,
      expiryTracking: t[2] !== 'Reusable Tool',
      supplierId: pick(suppliers, idx).id,
      earliestExpiry: t[2] !== 'Reusable Tool' ? isoDate(expiryOffset) : undefined,
    } as Product;
  });

  const productBatches: ProductBatch[] = Array.from({ length: 120 }, (_, idx) => {
    const p = pick(products, idx);
    const expOffset = idx % 14 === 0 ? 16 : idx % 31 === 0 ? -8 : 150 + (idx % 10) * 30;
    const status: ProductBatch['status'] =
      expOffset < 0 ? 'Expired' : expOffset <= 30 ? 'Near Expiry' : p.currentStock === 0 ? 'Depleted' : 'Available';
    return {
      id: `bat-${idx + 1}`,
      ref: `BAT-${String(idx + 1).padStart(4, '0')}`,
      ...base(p.branchId, status),
      productId: p.id,
      supplierId: p.supplierId,
      receiptDate: isoDate(-(40 + (idx % 60))),
      mfgDate: isoDate(-(160 + (idx % 60))),
      expiryDate: p.expiryTracking ? isoDate(expOffset) : undefined,
      receivedQty: Math.max(10, p.currentStock + 20),
      availableQty: Math.max(0, Math.round(p.currentStock * (idx >= 100 ? 0.4 : 0.6))),
      unitCostPaise: p.purchaseCostPaise,
      storageLocation: 'Main Store Rack A',
    } as ProductBatch;
  });

  const serviceConsumptionRecipes: ConsumptionRecipe[] = [
    { id: 'rcp-1', serviceId: 'srv-3', productId: 'prd-1', quantity: 20, unit: 'ml', required: true, status: 'Active' },
    { id: 'rcp-2', serviceId: 'srv-6', productId: 'prd-4', quantity: 40, unit: 'g', required: true, status: 'Active' },
    { id: 'rcp-3', serviceId: 'srv-28', productId: 'prd-5', quantity: 15, unit: 'ml', required: true, status: 'Active' },
    { id: 'rcp-4', serviceId: 'srv-28', productId: 'prd-6', quantity: 25, unit: 'g', required: true, status: 'Active' },
    { id: 'rcp-5', serviceId: 'srv-29', productId: 'prd-7', quantity: 1, unit: 'kit', required: true, status: 'Active' },
    { id: 'rcp-6', serviceId: 'srv-55', productId: 'prd-8', quantity: 5, unit: 'ml', required: true, status: 'Active' },
    { id: 'rcp-7', serviceId: 'srv-55', productId: 'prd-13', quantity: 4, unit: 'pcs', required: true, status: 'Active' },
  ];

  // 12. Appointments (180) — zero confirmed overlaps!
  const appointments: Appointment[] = [];
  const appointmentServiceLines: AppointmentServiceLine[] = [];
  const slotTimes = ['09:45', '10:30', '11:30', '12:30', '14:30', '15:30', '16:45', '18:00', '19:00'];
  const sources: Appointment['source'][] = ['Reception', 'Walk-In', 'Telephone Enquiry', 'Existing Customer Referral', 'Social Media Reference', 'Bridal Enquiry'];

  // Seed today's clean non-overlapping appointments in br-erode
  const todayStr = isoDate(0);
  const erodeStaff = employees.slice(0, 6);
  const erodeStations = serviceStations.slice(0, 10);
  const todaySlots = [
    { time: '09:45', staffIdx: 0, srvIdx: 27, status: 'Completed' as const, pay: 'Paid' as const },
    { time: '10:15', staffIdx: 2, srvIdx: 0, status: 'Completed' as const, pay: 'Paid' as const },
    { time: '11:00', staffIdx: 0, srvIdx: 28, status: 'In Service' as const, pay: 'Deposit Paid' as const },
    { time: '11:15', staffIdx: 3, srvIdx: 40, status: 'In Service' as const, pay: 'Unpaid' as const },
    { time: '11:30', staffIdx: 2, srvIdx: 5, status: 'Arrived' as const, pay: 'Unpaid' as const },
    { time: '12:00', staffIdx: 1, srvIdx: 52, status: 'Confirmed' as const, pay: 'Deposit Paid' as const },
    { time: '12:30', staffIdx: 4, srvIdx: 12, status: 'Waiting' as const, pay: 'Unpaid' as const },
    { time: '14:30', staffIdx: 0, srvIdx: 24, status: 'Confirmed' as const, pay: 'Unpaid' as const },
    { time: '15:00', staffIdx: 3, srvIdx: 36, status: 'Confirmed' as const, pay: 'Unpaid' as const },
    { time: '15:30', staffIdx: 2, srvIdx: 4, status: 'Confirmed' as const, pay: 'Unpaid' as const },
    { time: '16:30', staffIdx: 1, srvIdx: 48, status: 'Confirmed' as const, pay: 'Deposit Paid' as const },
    { time: '17:30', staffIdx: 0, srvIdx: 29, status: 'Tentative' as const, pay: 'Unpaid' as const },
  ];

  todaySlots.forEach((slot, i) => {
    const cust = customers[i];
    const staff = erodeStaff[slot.staffIdx];
    const srv = services[slot.srvIdx];
    const st = erodeStations[i % erodeStations.length];
    const aptId = `apt-today-${i + 1}`;
    const startMin = Number(slot.time.split(':')[0]) * 60 + Number(slot.time.split(':')[1]);
    const endTime = minutesToTime(startMin + srv.durationMin);
    const calc = calculateLineTotals(1, srv.basePricePaise, 0, srv.taxRatePct);
    const dep = slot.pay === 'Deposit Paid' ? Math.round(calc.lineTotalPaise * 0.3) : 0;

    appointments.push({
      id: aptId,
      ref: `APT-2026-${String(i + 1).padStart(4, '0')}`,
      ...base('br-erode', slot.status),
      customerId: cust.id,
      date: todayStr,
      startTime: slot.time,
      endTime,
      totalDurationMin: srv.durationMin,
      primaryBeauticianId: staff.id,
      primaryStationId: st.id,
      source: pick(sources, i),
      estimatedTotalPaise: calc.lineTotalPaise,
      discountPaise: 0,
      taxPaise: calc.taxPaise,
      depositRequiredPaise: dep,
      depositPaidPaise: dep,
      paymentStatus: slot.pay,
      notes: 'Scheduled demonstration appointment.',
      rescheduleCount: 0,
      status: slot.status,
    } as Appointment);

    appointmentServiceLines.push({
      id: `asl-today-${i + 1}`,
      appointmentId: aptId,
      serviceId: srv.id,
      serviceName: srv.name,
      employeeId: staff.id,
      stationId: st.id,
      plannedStart: slot.time,
      plannedDurationMin: srv.durationMin,
      prepBufferMin: srv.prepBufferMin,
      cleanupBufferMin: srv.cleanupBufferMin,
      quotedRatePaise: srv.basePricePaise,
      discountPaise: 0,
      taxRatePct: srv.taxRatePct,
      isPackageRedemption: false,
      sortOrder: 0,
      status: slot.status === 'Completed' ? 'Completed' : slot.status === 'In Service' ? 'In Progress' : 'Scheduled',
    });
  });

  // Remaining 168 historical & future appointments
  for (let idx = 12; idx < 180; idx++) {
    const dayOffset = idx < 140 ? -((idx % 45) + 1) : (idx % 20) + 1;
    const dStr = isoDate(dayOffset);
    const staff = employees[idx % 20];
    const cust = customers[idx % customers.length];
    const srv = services[idx % 50];
    const startTime = slotTimes[idx % slotTimes.length];
    const startMin = Number(startTime.split(':')[0]) * 60 + Number(startTime.split(':')[1]);
    const endTime = minutesToTime(startMin + srv.durationMin);
    const aptId = `apt-${idx + 1}`;
    const status: Appointment['status'] =
      dayOffset < 0
        ? idx % 17 === 0 ? 'Cancelled' : idx % 23 === 0 ? 'No-Show' : 'Completed'
        : idx % 9 === 0 ? 'Requested' : idx % 7 === 0 ? 'Tentative' : 'Confirmed';
    const calc = calculateLineTotals(1, srv.basePricePaise, 0, srv.taxRatePct);

    appointments.push({
      id: aptId,
      ref: `APT-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(staff.branchId, status),
      customerId: cust.id,
      date: dStr,
      startTime,
      endTime,
      totalDurationMin: srv.durationMin,
      primaryBeauticianId: staff.id,
      primaryStationId: serviceStations[idx % serviceStations.length].id,
      source: pick(sources, idx),
      estimatedTotalPaise: calc.lineTotalPaise,
      discountPaise: 0,
      taxPaise: calc.taxPaise,
      depositRequiredPaise: status === 'Confirmed' && srv.basePricePaise > 300000 ? 100000 : 0,
      depositPaidPaise: status === 'Confirmed' && srv.basePricePaise > 300000 ? 100000 : 0,
      paymentStatus: status === 'Completed' ? 'Paid' : status === 'Confirmed' && srv.basePricePaise > 300000 ? 'Deposit Paid' : 'Unpaid',
      notes: 'Seeded appointment record.',
      cancelReason: status === 'Cancelled' ? 'Customer requested reschedule.' : undefined,
      rescheduleCount: idx % 12 === 0 ? 1 : 0,
      status,
    } as Appointment);

    appointmentServiceLines.push({
      id: `asl-${idx + 1}-1`,
      appointmentId: aptId,
      serviceId: srv.id,
      serviceName: srv.name,
      employeeId: staff.id,
      stationId: serviceStations[idx % serviceStations.length].id,
      plannedStart: startTime,
      plannedDurationMin: srv.durationMin,
      prepBufferMin: srv.prepBufferMin,
      cleanupBufferMin: srv.cleanupBufferMin,
      quotedRatePaise: srv.basePricePaise,
      discountPaise: 0,
      taxRatePct: srv.taxRatePct,
      isPackageRedemption: false,
      sortOrder: 0,
      status: status === 'Completed' ? 'Completed' : status === 'Cancelled' ? 'Cancelled' : 'Scheduled',
    });

    if (idx % 3 === 0) {
      const srv2 = services[(idx + 7) % 50];
      appointmentServiceLines.push({
        id: `asl-${idx + 1}-2`,
        appointmentId: aptId,
        serviceId: srv2.id,
        serviceName: srv2.name,
        employeeId: staff.id,
        stationId: serviceStations[idx % serviceStations.length].id,
        plannedStart: endTime,
        plannedDurationMin: srv2.durationMin,
        prepBufferMin: srv2.prepBufferMin,
        cleanupBufferMin: srv2.cleanupBufferMin,
        quotedRatePaise: srv2.basePricePaise,
        discountPaise: 0,
        taxRatePct: srv2.taxRatePct,
        isPackageRedemption: false,
        sortOrder: 1,
        status: status === 'Completed' ? 'Completed' : 'Scheduled',
      });
    }
  }

  // 13. Walk-In Queue (35)
  const walkInQueue: WalkInQueueEntry[] = Array.from({ length: 35 }, (_, idx) => {
    const isToday = idx < 6;
    const cust = customers[(idx + 15) % customers.length];
    const srv = services[(idx * 3) % 40];
    const status: WalkInQueueEntry['status'] = isToday
      ? idx < 3 ? 'Waiting' : idx === 3 ? 'Called' : idx === 4 ? 'Assigned' : 'In Service'
      : idx % 8 === 0 ? 'Left Without Service' : 'Completed';
    return {
      id: `wlq-${idx + 1}`,
      ref: `WLQ-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(isToday ? 'br-erode' : cust.branchId, status),
      queueNumber: idx + 1,
      customerId: cust.id,
      customerName: cust.name,
      phone: cust.phone,
      serviceIds: [srv.id],
      estimatedDurationMin: srv.durationMin,
      arrivalTime: isToday ? new Date(Date.now() - (12 + idx * 11) * 60000).toISOString() : isoTs(-((idx % 20) + 1), 11, 15),
      assignedBeauticianId: status === 'Waiting' ? undefined : employees[idx % 6].id,
      priority: idx === 1 ? 'VIP' : idx === 2 ? 'Urgent' : 'Normal',
      notes: isToday ? 'Waiting at reception lounge.' : 'Completed walk-in record.',
      status,
    } as WalkInQueueEntry;
  });

  // 14. Enquiries (35) & Follow-Ups (40)
  const enqCategories: CustomerEnquiry['category'][] = ['Bridal Makeup', 'Engagement Makeup', 'Reception Makeup', 'Party Makeup', 'Regular Beauty Services', 'Hair Styling', 'Beauty Package', 'Membership'];
  const enqStatuses: CustomerEnquiry['status'][] = ['New', 'Contacted', 'Consultation Scheduled', 'Quotation Prepared', 'Follow-Up Pending', 'Negotiation', 'Converted', 'Lost'];
  const customerEnquiries: CustomerEnquiry[] = Array.from({ length: 35 }, (_, idx) => {
    const cust = customers[(idx + 20) % customers.length];
    return {
      id: `enq-${idx + 1}`,
      ref: `ENQ-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(cust.branchId, pick(enqStatuses, idx)),
      customerName: cust.name,
      customerId: cust.id,
      phone: cust.phone,
      category: pick(enqCategories, idx),
      preferredDate: isoDate(idx + 3),
      requestedService: pick(['Traditional Bridal Makeup', 'Engagement Makeup', 'Pre-Bridal Classic Package', 'Hair Smoothening Service', 'Party Makeup'], idx),
      estimatedBudgetPaise: rupeesToPaise(pick([25000, 18000, 12000, 6500, 3500], idx)),
      assignedExecutiveId: employees[idx % 8].id,
      nextFollowUpDate: isoDate(idx < 10 ? 0 : idx % 10),
      source: pick(['Phone Enquiry', 'Walk-In', 'Referral', 'Social Media Reference'], idx),
      notes: 'Demonstration enquiry record.',
      status: pick(enqStatuses, idx),
    } as CustomerEnquiry;
  });

  const customerFollowUps: CustomerFollowUp[] = Array.from({ length: 40 }, (_, idx) => {
    const cust = customers[idx % customers.length];
    return {
      id: `flw-${idx + 1}`,
      ...base(cust.branchId, idx < 15 ? 'Pending' : 'Completed'),
      customerId: cust.id,
      enquiryId: idx < 20 ? customerEnquiries[idx].id : undefined,
      customerName: cust.name,
      assignedToId: employees[idx % 8].id,
      followUpDate: isoDate(idx < 6 ? 0 : idx < 15 ? idx - 5 : -(idx % 20)),
      purpose: pick(['Bridal quote follow-up', 'Package renewal reminder', 'Post-service feedback check', 'Trial date confirmation'], idx),
      channel: pick(['Phone Note', 'In-Studio', 'Draft Message'], idx),
      notes: 'Local follow-up reminder — no external message sent.',
      status: idx < 15 ? 'Pending' : 'Completed',
    } as CustomerFollowUp;
  });

  // 15. Bridal Bookings (24), Functions (35), Quotations (20), Trials (15)
  const bridalStatuses: BridalBooking['status'][] = ['Confirmed', 'Trial Scheduled', 'Awaiting Advance', 'Quotation Prepared', 'Tentative', 'Consultation', 'Completed'];
  const bridalBookings: BridalBooking[] = Array.from({ length: 24 }, (_, idx) => {
    const cust = customers[idx % customers.length];
    const artist = idx % 3 === 0 ? employees[1] : idx % 3 === 1 ? employees[10] : employees[20];
    const status = pick(bridalStatuses, idx);
    const quote = rupeesToPaise(pick([18999, 24999, 32999, 28500, 42000], idx));
    const adv = ['Confirmed', 'Trial Scheduled', 'Completed'].includes(status) ? Math.round(quote * 0.4) : 0;
    return {
      id: `brd-${idx + 1}`,
      ref: `BRD-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(artist.branchId, status),
      customerId: cust.id,
      brideDisplayName: cust.name,
      weddingDate: isoDate(status === 'Completed' ? -(10 + idx) : 12 + idx * 4),
      primaryFunctionType: pick(['Wedding Muhurtham', 'Reception & Muhurtham', 'Engagement', 'Traditional Bridal'], idx),
      venueType: idx % 2 === 0 ? 'Venue' : 'Studio',
      venueLocation: idx % 2 === 0 ? `Grand Palace Hall, ${branches[idx % 5].city}` : branches[idx % 5].name,
      leadArtistId: artist.id,
      assistantIds: [employees[5].id],
      packageId: 'pkg-4',
      makeupStyle: pick(['HD Traditional South Indian', 'Soft Dewy Glam', 'Royal Temple Jewellery Look'], idx),
      hairstylingNotes: 'Poolajadai with jasmine flowers.',
      sareeDrapingRequired: true,
      trialRequired: idx % 2 === 0,
      travelBufferMin: idx % 2 === 0 ? 45 : 0,
      travelChargePaise: idx % 2 === 0 ? rupeesToPaise(2500) : 0,
      quotedAmountPaise: quote,
      advanceRequiredPaise: Math.round(quote * 0.4),
      advancePaidPaise: adv,
      notes: 'Fictional bridal booking demonstration.',
      status,
    } as BridalBooking;
  });

  const bridalFunctions: BridalFunction[] = [];
  bridalBookings.forEach((b, idx) => {
    bridalFunctions.push({
      id: `bfn-${idx + 1}-1`,
      bridalBookingId: b.id,
      name: 'Wedding Muhurtham',
      date: b.weddingDate,
      startTime: '05:30',
      completionDeadline: '08:30',
      venue: b.venueLocation,
      artistId: b.leadArtistId,
      assistantIds: b.assistantIds,
      travelBufferMin: b.travelBufferMin,
      serviceList: ['Traditional Bridal Makeup', 'Bridal Hairstyling', 'Saree Draping'],
      kitNotes: 'HD kit, waterproof base, setting mist, pleating pins.',
      amountPaise: Math.round(b.quotedAmountPaise * 0.65),
      status: b.status === 'Completed' ? 'Completed' : b.status === 'Confirmed' ? 'Confirmed' : 'Planned',
    });
    if (idx < 11) {
      bridalFunctions.push({
        id: `bfn-${idx + 1}-2`,
        bridalBookingId: b.id,
        name: 'Evening Reception',
        date: b.weddingDate,
        startTime: '16:30',
        completionDeadline: '19:00',
        venue: b.venueLocation,
        artistId: b.leadArtistId,
        assistantIds: b.assistantIds,
        travelBufferMin: b.travelBufferMin,
        serviceList: ['Reception Makeup', 'Occasion Hairstyling', 'Saree Draping'],
        kitNotes: 'Soft glam palette, lash set.',
        amountPaise: Math.round(b.quotedAmountPaise * 0.35),
        status: b.status === 'Completed' ? 'Completed' : 'Planned',
      });
    }
  });

  const bridalQuotations: BridalQuotation[] = Array.from({ length: 20 }, (_, idx) => {
    const b = bridalBookings[idx];
    const items = [
      { description: 'Traditional Bridal Makeup', qty: 1, ratePaise: rupeesToPaise(18999), amountPaise: rupeesToPaise(18999) },
      { description: 'Saree Draping & Pre-Pleating', qty: 1, ratePaise: rupeesToPaise(1799), amountPaise: rupeesToPaise(1799) },
    ];
    const sub = items.reduce((s, i) => s + i.amountPaise, 0) + b.travelChargePaise;
    const tax = Math.round(sub * 0.18);
    return {
      id: `bq-${idx + 1}`,
      ref: `BQ-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(b.branchId, pick(['Draft', 'Ready', 'Shared Manually', 'Approved', 'Converted'], idx)),
      customerId: b.customerId,
      bridalBookingId: b.id,
      title: `${b.brideDisplayName} — ${b.primaryFunctionType}`,
      eventDate: b.weddingDate,
      venueType: b.venueType,
      leadArtistId: b.leadArtistId,
      version: 1,
      items,
      travelChargePaise: b.travelChargePaise,
      trialChargePaise: rupeesToPaise(2500),
      discountPaise: 0,
      taxRatePct: 18,
      taxPaise: tax,
      totalPaise: sub + tax + rupeesToPaise(2500),
      requiredAdvancePaise: Math.round((sub + tax) * 0.4),
      validUntil: isoDate(15 + idx),
      inclusions: 'Makeup, hairstyling, saree draping, and standard lashes.',
      exclusions: 'Fresh flowers, jewellery, and venue lodging if applicable.',
      terms: 'Demo quotation only. Does not reserve artist without advance.',
      status: pick(['Draft', 'Ready', 'Shared Manually', 'Approved', 'Converted'], idx),
    } as BridalQuotation;
  });

  const bridalTrials: BridalTrial[] = Array.from({ length: 15 }, (_, idx) => {
    const b = bridalBookings[idx];
    return {
      id: `btr-${idx + 1}`,
      ...base(b.branchId, idx < 5 ? 'Scheduled' : idx < 11 ? 'Completed' : 'Requested'),
      bridalBookingId: b.id,
      customerId: b.customerId,
      date: isoDate(idx < 5 ? idx + 2 : -(idx + 2)),
      startTime: '11:00',
      durationMin: 90,
      artistId: b.leadArtistId,
      stationId: 'sta-8',
      styleReference: b.makeupStyle,
      hairstylePreference: 'Low bun with soft waves',
      sareeDrapingRequired: idx % 2 === 0,
      includedInPackage: idx % 2 === 0,
      trialChargePaise: idx % 2 === 0 ? 0 : rupeesToPaise(2500),
      feedback: idx < 5 ? '' : 'Bride liked the warm undertone and natural finish.',
      selectedStyleNotes: 'Keep lip shade warm rosewood.',
      status: idx < 5 ? 'Scheduled' : idx < 11 ? 'Completed' : 'Requested',
    } as BridalTrial;
  });

  // 16. Invoices (170), Customer Payments (150), Loyalty Ledger (180), Commissions (100), Tips (40), Staff Payments (25)
  const invoices: Invoice[] = [];
  const customerPayments: CustomerPayment[] = [];
  const paymentMethods: CustomerPayment['method'][] = ['UPI Recorded', 'Cash Recorded', 'Card Recorded', 'Bank Transfer Recorded'];

  for (let idx = 0; idx < 170; idx++) {
    const cust = customers[idx % customers.length];
    const srv = services[idx % 45];
    const prd = products[idx % 15];
    const isToday = idx < 5;
    const invDate = isToday ? todayStr : isoDate(-((idx % 55) + 1));
    const includeProduct = idx % 3 === 0 && prd.retailPricePaise > 0;
    const sLine = calculateLineTotals(1, srv.basePricePaise, 0, srv.taxRatePct);
    const pLine = includeProduct ? calculateLineTotals(1, prd.retailPricePaise, 0, prd.taxRatePct) : null;
    const items: Invoice['items'] = [
      {
        id: `ini-${idx + 1}-1`,
        itemType: 'Service',
        itemId: srv.id,
        description: srv.name,
        employeeId: employees[idx % 8].id,
        qty: 1,
        ratePaise: srv.basePricePaise,
        discountPaise: 0,
        taxRatePct: srv.taxRatePct,
        taxPaise: sLine.taxPaise,
        lineTotalPaise: sLine.lineTotalPaise,
      },
    ];
    if (pLine) {
      items.push({
        id: `ini-${idx + 1}-2`,
        itemType: 'Product',
        itemId: prd.id,
        description: prd.name,
        employeeId: employees[idx % 8].id,
        qty: 1,
        ratePaise: prd.retailPricePaise,
        discountPaise: 0,
        taxRatePct: prd.taxRatePct,
        taxPaise: pLine.taxPaise,
        lineTotalPaise: pLine.lineTotalPaise,
      });
    }
    const grand = sLine.lineTotalPaise + (pLine?.lineTotalPaise ?? 0);
    const isPartiallyPaid = idx % 9 === 0;
    const isUnpaid = idx % 17 === 0;
    const paid = isUnpaid ? 0 : isPartiallyPaid ? Math.round(grand * 0.5) : grand;
    const invId = `inv-${idx + 1}`;
    const invStatus: Invoice['status'] = isUnpaid ? 'Issued' : isPartiallyPaid ? 'Partially Paid' : 'Paid';

    invoices.push({
      id: invId,
      ref: `INV-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(isToday ? 'br-erode' : cust.branchId, invStatus),
      customerId: cust.id,
      appointmentId: idx < 12 ? appointments[idx].id : undefined,
      invoiceType: includeProduct ? 'Combined' : 'Beauty Service',
      invoiceDate: invDate,
      dueDate: invDate,
      items,
      serviceSubtotalPaise: sLine.gross,
      productSubtotalPaise: pLine?.gross ?? 0,
      discountPaise: 0,
      membershipDiscountPaise: 0,
      loyaltyRedeemedPoints: 0,
      loyaltyDiscountPaise: 0,
      taxPaise: sLine.taxPaise + (pLine?.taxPaise ?? 0),
      tipPaise: 0,
      grandTotalPaise: grand,
      advanceAllocatedPaise: 0,
      voucherAllocatedPaise: 0,
      paidPaise: paid,
      balancePaise: grand - paid,
      status: invStatus,
    } as Invoice);

    if (idx < 150 && paid > 0) {
      customerPayments.push({
        id: `pmt-${idx + 1}`,
        ref: `PMT-2026-${String(idx + 1).padStart(4, '0')}`,
        ...base(isToday ? 'br-erode' : cust.branchId, 'Allocated'),
        customerId: cust.id,
        invoiceId: invId,
        paymentKind: 'Invoice Payment',
        amountPaise: paid,
        date: invDate,
        method: pick(paymentMethods, idx),
        txnRef: `DEMO-${10000 + idx}`,
        status: 'Allocated',
      } as CustomerPayment);
    }
  }

  const loyaltyLedger: LoyaltyLedgerEntry[] = Array.from({ length: 180 }, (_, idx) => ({
    id: `lyl-${idx + 1}`,
    customerId: customers[idx % customers.length].id,
    transactionType: idx % 10 === 0 ? 'Redeemed' : 'Earned',
    sourceRef: `INV-2026-${String((idx % 150) + 1).padStart(4, '0')}`,
    points: idx % 10 === 0 ? -50 : 20 + (idx % 45),
    date: isoDate(-(idx % 60)),
    notes: idx % 10 === 0 ? 'Points redeemed at POS.' : 'Points earned on eligible invoice.',
  }));

  const commissionEntries: CommissionEntry[] = Array.from({ length: 100 }, (_, idx) => {
    const emp = employees[idx % 12];
    const inv = invoices[idx % invoices.length];
    const eligible = inv.serviceSubtotalPaise;
    return {
      id: `com-${idx + 1}`,
      ...base(emp.branchId, idx < 25 ? 'Pending Approval' : idx < 65 ? 'Approved' : 'Paid Recorded'),
      employeeId: emp.id,
      sourceType: idx % 5 === 0 ? 'Bridal' : 'Service',
      sourceRef: inv.ref,
      invoiceId: inv.id,
      description: inv.items[0].description,
      eligibleBasePaise: eligible,
      ratePct: emp.serviceCommissionPct,
      commissionPaise: Math.round((eligible * emp.serviceCommissionPct) / 100),
      date: inv.invoiceDate,
      status: idx < 25 ? 'Pending Approval' : idx < 65 ? 'Approved' : 'Paid Recorded',
    } as CommissionEntry;
  });

  const staffTips: StaffTip[] = Array.from({ length: 40 }, (_, idx) => ({
    id: `tip-${idx + 1}`,
    ...base('br-erode', idx < 15 ? 'Recorded' : 'Paid Out'),
    employeeId: employees[idx % 8].id,
    invoiceId: invoices[idx].id,
    customerId: invoices[idx].customerId,
    amountPaise: rupeesToPaise(pick([100, 150, 200, 300, 500], idx)),
    method: pick(['Cash Recorded', 'UPI Recorded', 'Card Recorded'], idx),
    date: isoDate(-(idx % 30)),
    paidOut: idx >= 15,
    status: idx < 15 ? 'Recorded' : 'Paid Out',
  })) as StaffTip[];

  const staffPayments: StaffPayment[] = Array.from({ length: 25 }, (_, idx) => {
    const emp = employees[idx % 15];
    const com = rupeesToPaise(1500 + (idx % 5) * 450);
    const tip = rupeesToPaise(300 + (idx % 3) * 150);
    return {
      id: `spay-${idx + 1}`,
      ref: `SPY-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(emp.branchId, idx < 5 ? 'Approved' : 'Paid Recorded'),
      employeeId: emp.id,
      periodLabel: format(subDays(new Date(), 30), 'MMMM yyyy'),
      baseAmountPaise: emp.baseSalaryPaise,
      commissionAmountPaise: com,
      tipAmountPaise: tip,
      adjustmentPaise: 0,
      totalPaise: emp.baseSalaryPaise + com + tip,
      date: isoDate(-(idx % 20)),
      method: 'Bank Transfer Recorded',
      txnRef: `SAL-DEMO-${100 + idx}`,
      status: idx < 5 ? 'Approved' : 'Paid Recorded',
    } as StaffPayment;
  });

  // 17. Stock Movements (250), Consumption (140), Transfers, POs (30), GRNs (25), Bills (25), Supplier Payments (20)
  const stockMovements: StockMovement[] = Array.from({ length: 250 }, (_, idx) => {
    const p = products[idx % products.length];
    const type: StockMovement['movementType'] = pick(['Opening Stock', 'Purchase Receipt', 'Retail Sale', 'Service Consumption', 'Approved Adjustment'], idx);
    const qty = type === 'Retail Sale' || type === 'Service Consumption' ? -(5 + (idx % 15)) : 20 + (idx % 30);
    return {
      id: `smv-${idx + 1}`,
      ...base(p.branchId, 'Completed'),
      productId: p.id,
      batchId: productBatches[idx % productBatches.length].id,
      movementType: type,
      quantity: qty,
      unit: p.baseUnit,
      unitCostPaise: p.purchaseCostPaise,
      sourceRef: `SRC-${1000 + idx}`,
      date: isoDate(-(idx % 45)),
      status: 'Completed',
    } as StockMovement;
  });

  const stockConsumption: StockConsumptionRecord[] = Array.from({ length: 140 }, (_, idx) => {
    const p = products[idx % 20];
    const apt = appointments[idx % appointments.length];
    return {
      id: `scn-${idx + 1}`,
      ...base(p.branchId, 'Recorded'),
      appointmentId: apt.id,
      serviceId: services[idx % 30].id,
      employeeId: apt.primaryBeauticianId,
      productId: p.id,
      batchId: productBatches[idx % 20].id,
      quantity: 15,
      unit: p.baseUnit,
      costPaise: Math.round(p.purchaseCostPaise * 0.15),
      date: apt.date,
      status: 'Recorded',
    } as StockConsumptionRecord;
  });

  const stockTransfers: StockTransfer[] = [
    {
      id: 'stf-1',
      ref: 'TRF-2026-0001',
      ...base('br-erode', 'Dispatched'),
      sourceBranchId: 'br-erode',
      destinationBranchId: 'br-cbe',
      items: [{ productId: 'prd-1', productName: products[0].name, requestedQty: 10, receivedQty: 0, unit: 'Bottle' }],
      dispatchDate: isoDate(-1),
      responsibleEmployeeId: 'emp-18',
      status: 'Dispatched',
    },
    {
      id: 'stf-2',
      ref: 'TRF-2026-0002',
      ...base('br-erode', 'Received'),
      sourceBranchId: 'br-erode',
      destinationBranchId: 'br-slm',
      items: [{ productId: 'prd-4', productName: products[3].name, requestedQty: 6, receivedQty: 6, unit: 'Jar' }],
      dispatchDate: isoDate(-8),
      receiptDate: isoDate(-6),
      responsibleEmployeeId: 'emp-18',
      status: 'Received',
    },
  ] as StockTransfer[];

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 30 }, (_, idx) => {
    const sup = suppliers[idx % suppliers.length];
    const p = products[idx % products.length];
    const rate = p.purchaseCostPaise;
    const qty = 10 + (idx % 10);
    const sub = rate * qty;
    const tax = Math.round(sub * 0.18);
    return {
      id: `po-${idx + 1}`,
      ref: `PO-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base('br-erode', pick(['Approved', 'Ordered Manually', 'Received', 'Pending Approval', 'Partially Received'], idx)),
      supplierId: sup.id,
      orderDate: isoDate(-(idx + 2)),
      expectedDeliveryDate: isoDate(5 - (idx % 8)),
      items: [{ productId: p.id, productName: p.name, orderedQty: qty, receivedQty: idx % 3 === 0 ? qty : 0, unit: p.purchaseUnit, ratePaise: rate, taxRatePct: 18, totalPaise: sub + tax }],
      subtotalPaise: sub,
      taxPaise: tax,
      deliveryChargePaise: 0,
      totalPaise: sub + tax,
      status: pick(['Approved', 'Ordered Manually', 'Received', 'Pending Approval', 'Partially Received'], idx),
    } as PurchaseOrder;
  });

  const goodsReceipts: GoodsReceipt[] = Array.from({ length: 25 }, (_, idx) => {
    const po = purchaseOrders[idx];
    return {
      id: `grn-${idx + 1}`,
      ref: `GRN-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base('br-erode', 'Accepted'),
      purchaseOrderId: po.id,
      supplierId: po.supplierId,
      receiptDate: isoDate(-(idx + 1)),
      items: po.items.map((it) => ({
        productId: it.productId,
        productName: it.productName,
        receivedQty: it.orderedQty,
        acceptedQty: it.orderedQty,
        rejectedQty: 0,
        batchRef: `BAT-R-${100 + idx}`,
        expiryDate: isoDate(240),
        unitCostPaise: it.ratePaise,
      })),
      status: 'Accepted',
    } as GoodsReceipt;
  });

  const supplierBills: SupplierBill[] = Array.from({ length: 25 }, (_, idx) => {
    const po = purchaseOrders[idx];
    const isPaid = idx % 2 === 0;
    const isOverdue = !isPaid && idx % 3 === 0;
    return {
      id: `sb-${idx + 1}`,
      ref: `SB-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base('br-erode', isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Approved'),
      supplierId: po.supplierId,
      purchaseOrderId: po.id,
      goodsReceiptId: goodsReceipts[idx].id,
      billDate: isoDate(-(idx + 10)),
      dueDate: isoDate(isOverdue ? -5 : 15),
      subtotalPaise: po.subtotalPaise,
      taxPaise: po.taxPaise,
      totalPaise: po.totalPaise,
      paidPaise: isPaid ? po.totalPaise : 0,
      status: isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Approved',
    } as SupplierBill;
  });

  const supplierPayments: SupplierPayment[] = Array.from({ length: 20 }, (_, idx) => {
    const sb = supplierBills[idx * 1];
    return {
      id: `spmt-${idx + 1}`,
      ref: `SPMT-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base('br-erode', 'Recorded'),
      supplierId: sb.supplierId,
      billIds: [sb.id],
      amountPaise: sb.totalPaise,
      date: isoDate(-idx),
      method: 'Bank Transfer Recorded',
      txnRef: `SUP-DEMO-${100 + idx}`,
      status: 'Recorded',
    } as SupplierPayment;
  });

  // 18. Attendance (200)
  const attendance: AttendanceRecord[] = [];
  for (let d = 0; d < 10; d++) {
    const dt = isoDate(-d);
    employees.slice(0, 20).forEach((emp, i) => {
      const isLate = (d + i) % 9 === 0;
      const isLeave = emp.status === 'On Leave';
      attendance.push({
        id: `att-${emp.id}-${dt}`,
        ...base(emp.branchId, isLeave ? 'Leave' : isLate ? 'Late' : 'Present'),
        employeeId: emp.id,
        date: dt,
        scheduledCheckIn: '09:30',
        actualCheckIn: isLeave ? undefined : isLate ? '09:52' : '09:28',
        actualCheckOut: isLeave ? undefined : '19:45',
        breakMinutes: 45,
        workingMinutes: isLeave ? 0 : isLate ? 548 : 572,
        status: isLeave ? 'Leave' : isLate ? 'Late' : 'Present',
      } as AttendanceRecord);
    });
  }

  // 19. Gift Vouchers (15), Promotions (12), Refunds (20), Expenses (80), Daily Closings (25), Feedback (60)
  const giftVouchers: GiftVoucher[] = Array.from({ length: 15 }, (_, idx) => {
    const val = rupeesToPaise(pick([1000, 1500, 2000, 3000, 5000], idx));
    const rem = idx < 10 ? val : idx < 13 ? Math.round(val / 2) : 0;
    return {
      id: `gft-${idx + 1}`,
      ref: `GFT-${String(idx + 1).padStart(4, '0')}`,
      code: `PoeageGIFT${String(100 + idx)}`,
      ...base('br-erode', rem === 0 ? 'Redeemed' : rem < val ? 'Partially Redeemed' : 'Active'),
      voucherType: idx % 3 === 0 ? 'Promotional' : 'Fixed Value',
      purchasedByCustomerId: customers[idx].id,
      recipientName: customers[(idx + 10) % customers.length].name,
      initialValuePaise: val,
      remainingValuePaise: rem,
      issueDate: isoDate(-(idx * 3)),
      expiryDate: isoDate(180),
      restrictions: 'Fictional demonstration voucher — not redeemable commercially.',
      status: rem === 0 ? 'Redeemed' : rem < val ? 'Partially Redeemed' : 'Active',
    } as GiftVoucher;
  });

  const promotions: Promotion[] = [
    { id: 'prm-1', ...base('br-erode', 'Active'), name: 'First Visit Glow Offer', couponCode: 'WELCOME10', discountType: 'Percentage', discountValue: 10, category: 'First Visit', startDate: isoDate(-30), endDate: isoDate(90), minInvoicePaise: rupeesToPaise(500), maxDiscountPaise: rupeesToPaise(500), usageLimit: 200, usedCount: 28, combinableWithMembership: false },
    { id: 'prm-2', ...base('br-erode', 'Active'), name: 'Weekday Facial Delight', couponCode: 'GLOW250', discountType: 'Fixed Amount', discountValue: rupeesToPaise(250), category: 'Service Category', startDate: isoDate(-15), endDate: isoDate(45), minInvoicePaise: rupeesToPaise(1200), maxDiscountPaise: rupeesToPaise(250), usageLimit: 100, usedCount: 19, combinableWithMembership: false },
    { id: 'prm-3', ...base('br-erode', 'Active'), name: 'Hair Spa Festive Offer', couponCode: 'HAIR15', discountType: 'Percentage', discountValue: 15, category: 'Seasonal', startDate: isoDate(-10), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(1000), maxDiscountPaise: rupeesToPaise(600), usageLimit: 150, usedCount: 41, combinableWithMembership: true },
    { id: 'prm-4', ...base('br-erode', 'Active'), name: 'Retail Care Combo 10%', couponCode: 'RETAIL10', discountType: 'Percentage', discountValue: 10, category: 'Retail', startDate: isoDate(-20), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(800), maxDiscountPaise: rupeesToPaise(400), usageLimit: 100, usedCount: 12, combinableWithMembership: true },
    { id: 'prm-5', ...base('br-erode', 'Active'), name: 'Bridal Group Privilege', couponCode: 'BRIDE500', discountType: 'Fixed Amount', discountValue: rupeesToPaise(500), category: 'Bundle', startDate: isoDate(-5), endDate: isoDate(120), minInvoicePaise: rupeesToPaise(5000), maxDiscountPaise: rupeesToPaise(500), usageLimit: 50, usedCount: 8, combinableWithMembership: false },
    { id: 'prm-6', ...base('br-erode', 'Scheduled'), name: 'New Season Nail Art', couponCode: 'NAIL20', discountType: 'Percentage', discountValue: 20, category: 'Service Category', startDate: isoDate(10), endDate: isoDate(70), minInvoicePaise: rupeesToPaise(700), maxDiscountPaise: rupeesToPaise(350), usageLimit: 80, usedCount: 0, combinableWithMembership: false },
    { id: 'prm-7', ...base('br-erode', 'Active'), name: 'Mid-Week Pedicure Treat', couponCode: 'PEDI150', discountType: 'Fixed Amount', discountValue: rupeesToPaise(150), category: 'Service Category', startDate: isoDate(-10), endDate: isoDate(40), minInvoicePaise: rupeesToPaise(800), maxDiscountPaise: rupeesToPaise(150), usageLimit: 100, usedCount: 22, combinableWithMembership: false },
    { id: 'prm-8', ...base('br-erode', 'Expired'), name: 'Past Monsoon Special', couponCode: 'MONSOON15', discountType: 'Percentage', discountValue: 15, category: 'Seasonal', startDate: isoDate(-90), endDate: isoDate(-30), minInvoicePaise: rupeesToPaise(1000), maxDiscountPaise: rupeesToPaise(500), usageLimit: 100, usedCount: 64, combinableWithMembership: false },
    { id: 'prm-9', ...base('br-cbe', 'Active'), name: 'Coimbatore Studio Welcome', couponCode: 'CBE200', discountType: 'Fixed Amount', discountValue: rupeesToPaise(200), category: 'First Visit', startDate: isoDate(-15), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(900), maxDiscountPaise: rupeesToPaise(200), usageLimit: 100, usedCount: 15, combinableWithMembership: false },
    { id: 'prm-10', ...base('br-slm', 'Active'), name: 'Salem Pamper Deal', couponCode: 'SLM10', discountType: 'Percentage', discountValue: 10, category: 'Bundle', startDate: isoDate(-15), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(1000), maxDiscountPaise: rupeesToPaise(300), usageLimit: 100, usedCount: 9, combinableWithMembership: false },
    { id: 'prm-11', ...base('br-tpr', 'Active'), name: 'Tiruppur Glow Card', couponCode: 'TPR150', discountType: 'Fixed Amount', discountValue: rupeesToPaise(150), category: 'Seasonal', startDate: isoDate(-15), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(750), maxDiscountPaise: rupeesToPaise(150), usageLimit: 100, usedCount: 11, combinableWithMembership: false },
    { id: 'prm-12', ...base('br-chn', 'Active'), name: 'Chennai Luxe Privilege', couponCode: 'CHN500', discountType: 'Fixed Amount', discountValue: rupeesToPaise(500), category: 'Membership', startDate: isoDate(-15), endDate: isoDate(60), minInvoicePaise: rupeesToPaise(2500), maxDiscountPaise: rupeesToPaise(500), usageLimit: 100, usedCount: 17, combinableWithMembership: true },
  ] as Promotion[];

  const refunds: RefundRecord[] = Array.from({ length: 20 }, (_, idx) => {
    const inv = invoices[idx + 20];
    const amt = Math.round(inv.grandTotalPaise * 0.25);
    return {
      id: `rfd-${idx + 1}`,
      ref: `RFD-2026-${String(idx + 1).padStart(4, '0')}`,
      ...base(inv.branchId, idx < 5 ? 'Requested' : 'Refund Recorded'),
      customerId: inv.customerId,
      invoiceId: inv.id,
      category: idx % 3 === 0 ? 'Retail Product Return' : 'Service Charge Adjustment',
      reason: idx % 3 === 0 ? 'Customer returned sealed unopened serum.' : 'Adjustment on scheduled service line.',
      eligibleAmountPaise: amt,
      approvedAmountPaise: idx < 5 ? 0 : amt,
      date: isoDate(-(idx % 20)),
      method: 'UPI Recorded',
      txnRef: `RFD-DEMO-${100 + idx}`,
      restockEligible: idx % 3 === 0,
      packagingCondition: idx % 3 === 0 ? 'Sealed' : 'Opened',
      status: idx < 5 ? 'Requested' : 'Refund Recorded',
    } as RefundRecord;
  });

  const expCats: Expense['category'][] = ['Rent', 'Electricity', 'Water', 'Cosmetics and Consumables', 'Cleaning Supplies', 'Maintenance', 'Advertising', 'Bridal Travel', 'Office Expenses', 'General Expenses'];
  const expenses: Expense[] = Array.from({ length: 80 }, (_, idx) => ({
    id: `exp-${idx + 1}`,
    ref: `EXP-2026-${String(idx + 1).padStart(4, '0')}`,
    ...base(pick(branches, idx).id, 'Active'),
    date: isoDate(-(idx % 50)),
    category: pick(expCats, idx),
    description: `${pick(expCats, idx)} — monthly studio operational expense (demo).`,
    amountPaise: rupeesToPaise(pick([4500, 2200, 850, 12000, 1800, 3500, 6000, 2500], idx)),
    method: pick(['Bank Transfer Recorded', 'Cash Recorded', 'UPI Recorded'], idx),
    approvalStatus: idx < 8 ? 'Submitted' : 'Approved',
    paymentStatus: idx < 8 ? 'Unpaid' : 'Paid Recorded',
  })) as Expense[];

  const cashClosingRecords: CashClosingRecord[] = Array.from({ length: 25 }, (_, idx) => {
    const opening = rupeesToPaise(5000);
    const collections = rupeesToPaise(12000 + (idx % 6) * 2800);
    const refAmt = rupeesToPaise(idx % 5 === 0 ? 500 : 0);
    const expAmt = rupeesToPaise(1200 + (idx % 4) * 350);
    const expected = opening + collections - refAmt - expAmt;
    const variance = idx % 7 === 0 ? rupeesToPaise(-100) : 0;
    return {
      id: `cls-${idx + 1}`,
      ...base('br-erode', idx === 0 ? 'Draft' : 'Closed'),
      date: isoDate(-(idx + 1)),
      cashierId: 'emp-17',
      openingCashPaise: opening,
      cashCollectionsPaise: collections,
      cashRefundsPaise: refAmt,
      cashExpensesPaise: expAmt,
      expectedClosingCashPaise: expected,
      countedCashPaise: expected + variance,
      variancePaise: variance,
      varianceReason: variance !== 0 ? 'Small change rounding adjustment.' : '',
      upiTotalPaise: rupeesToPaise(18500 + (idx % 5) * 3100),
      cardTotalPaise: rupeesToPaise(9500 + (idx % 4) * 1900),
      bankTransferTotalPaise: rupeesToPaise(4500),
      status: idx === 0 ? 'Draft' : 'Closed',
    } as CashClosingRecord;
  });

  const customerFeedback: CustomerFeedback[] = Array.from({ length: 60 }, (_, idx) => ({
    id: `fbk-${idx + 1}`,
    ...base('br-erode', idx < 10 ? 'New' : 'Reviewed'),
    customerId: customers[idx % customers.length].id,
    serviceId: services[idx % 30].id,
    employeeId: employees[idx % 8].id,
    serviceRating: idx % 9 === 0 ? 3 : 5,
    staffRating: idx % 11 === 0 ? 4 : 5,
    studioRating: 5,
    overallRating: idx % 9 === 0 ? 4 : 5,
    comment: pick([
      'Wonderful calming ambience and polite beauticians. Loved my hair spa session!',
      'Bridal trial went smoothly. The artist understood my saree pairing really well.',
      'Quick eyebrow threading and neat studio hygiene.',
      'Very attentive team at reception. Billing was transparent and fast.',
      'Hydrating facial felt refreshing. Will revisit next month.',
    ], idx),
    followUpRequired: idx % 9 === 0,
    status: idx < 10 ? 'New' : 'Reviewed',
  })) as CustomerFeedback[];

  const notifications: AppNotification[] = [
    { id: 'ntf-1', branchId: 'br-erode', type: 'Upcoming Appointment', priority: 'High', title: 'Engagement Makeup at 12:00 PM', message: 'Sowmiya Raj is assigned to Bridal Suite Royal.', linkPath: '/today-operations', dedupeKey: 'apt-today-6', read: false, createdAt: now },
    { id: 'ntf-2', branchId: 'br-erode', type: 'Walk-In Waiting', priority: 'High', title: '3 walk-in customers waiting', message: 'Longest waiting duration exceeds threshold.', linkPath: '/walk-ins', dedupeKey: 'wlq-wait', read: false, createdAt: now },
    { id: 'ntf-3', branchId: 'br-erode', type: 'Low Stock', priority: 'Medium', title: 'Products below reorder level', message: 'Review low-stock inventory items and raise POs.', linkPath: '/inventory/stock', dedupeKey: 'low-stock', read: false, createdAt: now },
    { id: 'ntf-4', branchId: 'br-erode', type: 'Near-Expiry Product', priority: 'Medium', title: 'Batches nearing expiry (≤30 days)', message: 'Prioritize eligible usage or quarantine expired stock.', linkPath: '/inventory/batches', dedupeKey: 'near-expiry', read: false, createdAt: now },
    { id: 'ntf-5', branchId: 'br-erode', type: 'Bridal Reminder', priority: 'High', title: 'Upcoming bridal trials this week', message: '5 scheduled bridal trials require kit prep.', linkPath: '/bridal-trials', dedupeKey: 'bridal-trials', read: false, createdAt: now },
    { id: 'ntf-6', branchId: 'br-erode', type: 'Membership Renewal', priority: 'Low', title: '5 memberships expiring soon', message: 'Reach out to eligible members for renewal.', linkPath: '/retention/renewals', dedupeKey: 'mbr-renew', read: false, createdAt: now },
    { id: 'ntf-7', branchId: 'br-erode', type: 'Package Expiry', priority: 'Low', title: '6 packages expiring within 20 days', message: 'Remind customers to book remaining sessions.', linkPath: '/packages', dedupeKey: 'pkg-exp', read: false, createdAt: now },
    { id: 'ntf-8', branchId: 'br-erode', type: 'Commission Approval', priority: 'Medium', title: '25 commission entries awaiting approval', message: 'Review and approve beautician commissions.', linkPath: '/commissions', dedupeKey: 'com-pending', read: false, createdAt: now },
    { id: 'ntf-9', branchId: 'br-erode', type: 'Supplier Payment Due', priority: 'High', title: 'Overdue supplier bills detected', message: 'Check accounts payable for overdue vendor bills.', linkPath: '/supplier-bills', dedupeKey: 'sb-overdue', read: false, createdAt: now },
    { id: 'ntf-10', branchId: 'br-erode', type: 'Refund Approval', priority: 'Medium', title: '5 refund requests pending review', message: 'Authorize eligible adjustments in billing.', linkPath: '/billing/refunds', dedupeKey: 'rfd-pending', read: false, createdAt: now },
    ...Array.from({ length: 40 }, (_, i) => ({
      id: `ntf-${11 + i}`,
      branchId: 'br-erode',
      type: 'Customer Follow-Up' as const,
      priority: 'Low' as const,
      title: `Reminder #${i + 1}: Demo operational alert`,
      message: 'Historical demonstration notification entry.',
      linkPath: '/dashboard',
      read: true,
      createdAt: isoTs(-(i % 15), 10, 0),
    })),
  ];

  const settings: AppSettings = {
    id: 'singleton',
    businessName: 'Poeage Beauty Parlour & Bridal Studio',
    address: '42 Perundurai Road, Erode 638011, Tamil Nadu, India',
    phone: '+91 98*** ***00',
    email: 'studio.demo@example.com',
    website: 'https://poeagetechnology.com',
    taxRegNumber: '33DEMO0000L1Z5 (Illustrative)',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    dateFormat: 'dd/MM/yyyy',
    defaultTaxRatePct: 18,
    appointmentIntervalMin: 15,
    defaultPrepBufferMin: 5,
    defaultCleanupBufferMin: 10,
    waitingAlertThresholdMin: 20,
    tentativeExpiryHours: 24,
    nearExpiryThresholdDays: 30,
    loyaltyEarnPer100Paise: 5,
    loyaltyPointValuePaise: 100, // 1 point = ₹1
    loyaltyMinRedeemPoints: 50,
    maxReceptionistDiscountPct: 10,
    theme: 'light',
    tableDensity: 'comfortable',
    invoicePrefix: 'INV',
    receiptPrefix: 'PMT',
    demoSeedVersion: SEED_VERSION,
    updatedAt: now,
  };

  const counters = [
    { key: 'CUS', value: 80 },
    { key: 'SRV', value: 60 },
    { key: 'EMP', value: 28 },
    { key: 'STA', value: 25 },
    { key: 'PKG', value: 10 },
    { key: 'MBR', value: 30 },
    { key: 'PRD', value: 100 },
    { key: 'BAT', value: 120 },
    { key: 'SUP', value: 20 },
    { key: 'GFT', value: 15 },
    { key: `APT-${new Date().getFullYear()}`, value: 180 },
    { key: `WLQ-${new Date().getFullYear()}`, value: 35 },
    { key: `ENQ-${new Date().getFullYear()}`, value: 35 },
    { key: `BRD-${new Date().getFullYear()}`, value: 24 },
    { key: `BQ-${new Date().getFullYear()}`, value: 20 },
    { key: `PO-${new Date().getFullYear()}`, value: 30 },
    { key: `GRN-${new Date().getFullYear()}`, value: 25 },
    { key: `INV-${new Date().getFullYear()}`, value: 170 },
    { key: `PMT-${new Date().getFullYear()}`, value: 150 },
    { key: `RFD-${new Date().getFullYear()}`, value: 20 },
    { key: `EXP-${new Date().getFullYear()}`, value: 80 },
  ];

  // Atomic bulk inserts
  await db.transaction('rw', db.tables, async () => {
    await db.branches.bulkPut(branches);
    await db.demoUsers.bulkPut(demoUsers);
    await db.employees.bulkPut(employees);
    await db.employeeSkills.bulkPut(employeeSkills);
    await db.staffShifts.bulkPut(staffShifts);
    await db.serviceCategories.bulkPut(serviceCategories);
    await db.services.bulkPut(services);
    await db.serviceStations.bulkPut(serviceStations);
    await db.customers.bulkPut(customers);
    await db.customerPreferences.bulkPut(customerPreferences);
    await db.servicePackages.bulkPut(servicePackages);
    await db.membershipPlans.bulkPut(membershipPlans);
    await db.customerPackages.bulkPut(customerPackages);
    await db.packageRedemptions.bulkPut(packageRedemptions);
    await db.customerMemberships.bulkPut(customerMemberships);
    await db.productCategories.bulkPut(productCategories);
    await db.suppliers.bulkPut(suppliers);
    await db.products.bulkPut(products);
    await db.productBatches.bulkPut(productBatches);
    await db.serviceConsumptionRecipes.bulkPut(serviceConsumptionRecipes);
    await db.appointments.bulkPut(appointments);
    await db.appointmentServiceLines.bulkPut(appointmentServiceLines);
    await db.walkInQueue.bulkPut(walkInQueue);
    await db.customerEnquiries.bulkPut(customerEnquiries);
    await db.customerFollowUps.bulkPut(customerFollowUps);
    await db.bridalBookings.bulkPut(bridalBookings);
    await db.bridalFunctions.bulkPut(bridalFunctions);
    await db.bridalQuotations.bulkPut(bridalQuotations);
    await db.bridalTrials.bulkPut(bridalTrials);
    await db.invoices.bulkPut(invoices);
    await db.customerPayments.bulkPut(customerPayments);
    await db.loyaltyLedger.bulkPut(loyaltyLedger);
    await db.commissionEntries.bulkPut(commissionEntries);
    await db.staffTips.bulkPut(staffTips);
    await db.staffPayments.bulkPut(staffPayments);
    await db.stockMovements.bulkPut(stockMovements);
    await db.stockConsumption.bulkPut(stockConsumption);
    await db.stockTransfers.bulkPut(stockTransfers);
    await db.purchaseOrders.bulkPut(purchaseOrders);
    await db.goodsReceipts.bulkPut(goodsReceipts);
    await db.supplierBills.bulkPut(supplierBills);
    await db.supplierPayments.bulkPut(supplierPayments);
    await db.attendance.bulkPut(attendance);
    await db.giftVouchers.bulkPut(giftVouchers);
    await db.promotions.bulkPut(promotions);
    await db.refunds.bulkPut(refunds);
    await db.expenses.bulkPut(expenses);
    await db.cashClosingRecords.bulkPut(cashClosingRecords);
    await db.customerFeedback.bulkPut(customerFeedback);
    await db.notifications.bulkPut(notifications);
    await db.sequenceCounters.bulkPut(counters);
    await db.settings.put(settings);
    await db.activityLogs.add({
      id: generateId(),
      timestamp: now,
      userId: 'system',
      userName: 'Poeage Initializer',
      roleName: 'System',
      branchId: 'br-erode',
      module: 'System',
      recordRef: 'SEED-V1',
      action: 'Initialize Demo Data',
      summary: 'Loaded realistic fictional demonstration dataset across all modules.',
    });
  });

  return true;
}
