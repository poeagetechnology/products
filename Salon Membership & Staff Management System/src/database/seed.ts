import { addDays, format, subDays } from 'date-fns';
import { db } from '@/database/db';
import type {
  Appointment,
  AttendanceRecord,
  Branch,
  CashClosing,
  CommissionPlan,
  CommissionRecord,
  CreditTransaction,
  Customer,
  CustomerFeedback,
  CustomerFollowUp,
  CustomerPackage,
  CustomerPayment,
  DocumentRecord,
  Employee,
  EmployeeShift,
  EmployeeSkill,
  Equipment,
  Expense,
  GiftVoucher,
  GoodsReceipt,
  Invoice,
  LeaveRequest,
  LoyaltyTransaction,
  MaintenanceTask,
  MemberCheckIn,
  Membership,
  MembershipBeneficiary,
  MembershipChange,
  MembershipFreeze,
  MembershipPlan,
  MembershipRenewal,
  NotificationItem,
  Offer,
  PlanBenefit,
  Product,
  ProductBatch,
  ProductConsumption,
  PurchaseOrder,
  RefundRecord,
  SalonService,
  ServicePackage,
  ShiftSwap,
  StaffPayment,
  StaffTarget,
  Station,
  StockMovement,
  StockTransfer,
  Supplier,
  SupplierBill,
  SupplierPayment,
  TrainingProgram,
  WalkInItem,
} from '@/types/models';

const SEED_VERSION_KEY = 'seed_version';
const CURRENT_SEED_VERSION = '1.0.0';

function dISO(offsetDays: number): string {
  const base = new Date();
  const target = offsetDays >= 0 ? addDays(base, offsetDays) : subDays(base, Math.abs(offsetDays));
  return format(target, 'yyyy-MM-dd');
}

function ts(offsetDays = 0): string {
  const base = new Date();
  const target = offsetDays >= 0 ? addDays(base, offsetDays) : subDays(base, Math.abs(offsetDays));
  return target.toISOString();
}

function pad(n: number, len = 4): string {
  return String(n).padStart(len, '0');
}

// Deterministic pseudo-random generator for reproducible coherent demo data
let rngState = 42197;
function rand(): number {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
function randInt(min: number, max: number): number {
  return Math.floor(rand() * (max - min + 1)) + min;
}

const FIRST_NAMES = [
  'Arun', 'Priya', 'Kavin', 'Nandhini', 'Santhosh', 'Divya', 'Karthik', 'Harini',
  'Revathi', 'Meenakshi', 'Vikram', 'Deepa', 'Suresh', 'Ananya', 'Prakash', 'Keerthi',
  'Raghav', 'Janani', 'Dinesh', 'Shruti', 'Manoj', 'Lakshmi', 'Vignesh', 'Aishwarya',
  'Surya', 'Pooja', 'Naveen', 'Subha', 'Balaji', 'Gayathri', 'Ashwin', 'Kavya',
  'Gokul', 'Meera', 'Senthil', 'Ramya', 'Harish', 'Vidya', 'Ajith', 'Pavithra',
  'Saravanan', 'Nithya', 'Ramesh', 'Swathi', 'Madhan', 'Bhavani', 'Kishore', 'Sangeetha',
];

const LAST_NAMES = [
  'Kumar', 'Raman', 'Selvam', 'Prakash', 'Anand', 'Mohan', 'Velu', 'Suresh',
  'Raj', 'Narayanan', 'Subramanian', 'Murugan', 'Krishnan', 'Palanisamy', 'Sundaram',
  'Babu', 'Venkatesh', 'Rajan', 'Shanmugam', 'Srinivasan', 'Ganesan', 'Pillai',
];

function fullName(i: number): string {
  return `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 7 + Math.floor(i / FIRST_NAMES.length)) % LAST_NAMES.length]}`;
}

export async function ensureSeedData(force = false): Promise<void> {
  if (!force) {
    const existing = await db.settings.get(SEED_VERSION_KEY);
    const branchCount = await db.branches.count();
    if (existing?.value === CURRENT_SEED_VERSION && branchCount > 0) {
      return;
    }
  }

  rngState = 42197;
  const now = ts(0);
  const sys = 'System Seed';

  // Clear all tables if forcing re-seed
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }

    // 1. BRANCHES (5)
    const branches: Branch[] = [
      { id: 'br-erode', refNumber: 'BR-001', branchId: 'br-erode', name: 'Poeage Salon – Erode', city: 'Erode', address: '42 Perundurai Road, Near Collectorate, Erode 638011', phoneMasked: '******4101', email: 'erode@example.com', openingHours: '09:00 – 21:00', stationCapacity: 8, operatingDays: 'Mon – Sun', status: 'Active', createdAt: ts(-360), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'br-cbe', refNumber: 'BR-002', branchId: 'br-cbe', name: 'Poeage Salon – Coimbatore', city: 'Coimbatore', address: '118 Race Course Road, Gopalapuram, Coimbatore 641018', phoneMasked: '******4102', email: 'coimbatore@example.com', openingHours: '09:00 – 21:30', stationCapacity: 9, operatingDays: 'Mon – Sun', status: 'Active', createdAt: ts(-340), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'br-salem', refNumber: 'BR-003', branchId: 'br-salem', name: 'Poeage Salon – Salem', city: 'Salem', address: '75 Fairlands Main Road, Salem 636016', phoneMasked: '******4103', email: 'salem@example.com', openingHours: '09:30 – 21:00', stationCapacity: 6, operatingDays: 'Mon – Sun', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'br-tiruppur', refNumber: 'BR-004', branchId: 'br-tiruppur', name: 'Poeage Salon – Tiruppur', city: 'Tiruppur', address: '29 Avinashi Road, Anupparpalayam, Tiruppur 641652', phoneMasked: '******4104', email: 'tiruppur@example.com', openingHours: '09:30 – 21:00', stationCapacity: 6, operatingDays: 'Mon – Sun', status: 'Active', createdAt: ts(-260), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'br-chennai', refNumber: 'BR-005', branchId: 'br-chennai', name: 'Poeage Salon – Chennai', city: 'Chennai', address: '204 Khader Nawaz Khan Road, Nungambakkam, Chennai 600006', phoneMasked: '******4105', email: 'chennai@example.com', openingHours: '09:00 – 22:00', stationCapacity: 10, operatingDays: 'Mon – Sun', status: 'Active', createdAt: ts(-220), updatedAt: now, createdBy: sys, updatedBy: sys },
    ];
    await db.branches.bulkAdd(branches);

    // 2. EMPLOYEES (45)
    const namedEmployees: Array<{ name: string; designation: string; dept: Employee['department']; branchId: string; skills: string[] }> = [
      { name: 'Arun Kumar', designation: 'Senior Stylist', dept: 'Styling', branchId: 'br-erode', skills: ['Haircut', 'Hair Styling', 'Hair Colour', 'Hair Care'] },
      { name: 'Meenakshi Raj', designation: 'Branch Manager', dept: 'Management', branchId: 'br-erode', skills: ['Customer Consultation', 'Membership Sales'] },
      { name: 'Kavin Selvam', designation: 'Barber', dept: 'Grooming', branchId: 'br-erode', skills: ['Haircut', 'Beard Grooming'] },
      { name: 'Priya Raman', designation: 'Membership Executive', dept: 'Membership & Front Desk', branchId: 'br-erode', skills: ['Membership Sales', 'Customer Consultation'] },
      { name: 'Nandhini Kumar', designation: 'Beautician', dept: 'Beauty', branchId: 'br-cbe', skills: ['Facial Services', 'Threading', 'Waxing'] },
      { name: 'Santhosh Prakash', designation: 'Senior Grooming Specialist', dept: 'Grooming', branchId: 'br-cbe', skills: ['Haircut', 'Beard Grooming', 'Hair Styling'] },
      { name: 'Divya Anand', designation: 'Receptionist', dept: 'Membership & Front Desk', branchId: 'br-cbe', skills: ['Customer Consultation', 'Membership Sales'] },
      { name: 'Karthik Mohan', designation: 'Regional Manager', dept: 'Management', branchId: 'br-chennai', skills: ['Customer Consultation', 'Membership Sales'] },
      { name: 'Harini Velu', designation: 'Nail Technician', dept: 'Beauty', branchId: 'br-chennai', skills: ['Nail Services', 'Makeup'] },
      { name: 'Revathi Suresh', designation: 'HR & Workforce Coordinator', dept: 'Operations', branchId: 'br-erode', skills: ['Customer Consultation'] },
    ];
    const designations: Array<{ des: string; dept: Employee['department']; skills: string[]; base: number }> = [
      { des: 'Senior Stylist', dept: 'Styling', skills: ['Haircut', 'Hair Styling', 'Hair Colour'], base: 3400000 },
      { des: 'Junior Stylist', dept: 'Styling', skills: ['Haircut', 'Hair Care'], base: 2000000 },
      { des: 'Barber', dept: 'Grooming', skills: ['Haircut', 'Beard Grooming'], base: 2200000 },
      { des: 'Hair Colour Specialist', dept: 'Styling', skills: ['Hair Colour', 'Hair Care', 'Hair Styling'], base: 3600000 },
      { des: 'Beautician', dept: 'Beauty', skills: ['Facial Services', 'Threading', 'Waxing'], base: 2400000 },
      { des: 'Makeup Artist', dept: 'Beauty', skills: ['Makeup', 'Hair Styling'], base: 3200000 },
      { des: 'Nail Technician', dept: 'Beauty', skills: ['Nail Services'], base: 2300000 },
      { des: 'Wellness Service Staff', dept: 'Wellness', skills: ['Relaxation Services'], base: 2600000 },
      { des: 'Membership Executive', dept: 'Membership & Front Desk', skills: ['Membership Sales', 'Customer Consultation'], base: 2500000 },
      { des: 'Cashier', dept: 'Membership & Front Desk', skills: ['Customer Consultation'], base: 2100000 },
      { des: 'Inventory Assistant', dept: 'Operations', skills: ['Customer Consultation'], base: 1900000 },
      { des: 'Branch Manager', dept: 'Management', skills: ['Membership Sales', 'Customer Consultation'], base: 4800000 },
    ];
    const employees: Employee[] = [];
    for (let i = 0; i < 45; i++) {
      const preset = namedEmployees[i];
      const spec = designations[i % designations.length];
      const branch = preset ? branches.find((b) => b.id === preset.branchId)! : branches[i % branches.length];
      const empId = `emp-${pad(i + 1, 3)}`;
      employees.push({
        id: empId,
        refNumber: `EMP-${pad(i + 1)}`,
        branchId: branch.id,
        name: preset ? preset.name : fullName(i + 12),
        department: preset ? preset.dept : spec.dept,
        designation: preset ? preset.designation : spec.des,
        employmentType: i % 9 === 0 ? 'Part-Time' : 'Full-Time',
        eligibleBranchIds: i % 5 === 0 ? [branch.id, branches[(i + 1) % branches.length].id] : [branch.id],
        phoneMasked: `******${pad(3000 + i * 7, 4)}`,
        email: `staff${i + 1}@example.com`,
        joiningDate: dISO(-randInt(90, 900)),
        skills: preset ? preset.skills : spec.skills,
        compensationType: i % 4 === 0 ? 'Fixed Monthly' : 'Fixed + Commission',
        baseSalaryPaise: spec.base + randInt(-2, 4) * 100000,
        commissionPlanId: `cp-${pad((i % 5) + 1, 2)}`,
        dutyStatus: i % 11 === 0 ? 'On Leave' : i % 8 === 0 ? 'Break' : i % 6 === 0 ? 'Off Duty' : 'On Duty',
        rating: Math.round((4.1 + rand() * 0.85) * 10) / 10,
        status: i % 15 === 0 ? 'On Leave' : 'Active',
        createdAt: ts(-180),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      });
    }
    await db.employees.bulkAdd(employees);

    // Assign branch managers
    branches[0].managerEmployeeId = employees[1].id;
    branches[1].managerEmployeeId = employees[11].id;
    branches[2].managerEmployeeId = employees[23].id;
    branches[3].managerEmployeeId = employees[35].id;
    branches[4].managerEmployeeId = employees[7].id;
    await db.branches.bulkPut(branches);

    // 3. SKILLS (15 categories reflected across employeeSkills)
    const skillCategories = [
      'Haircut', 'Hair Styling', 'Beard Grooming', 'Hair Colour', 'Hair Care',
      'Facial Services', 'Threading', 'Waxing', 'Nail Services', 'Makeup',
      'Relaxation Services', 'Customer Consultation', 'Membership Sales', 'Retail Advisory', 'Branch Ops',
    ];
    const skillLevels: EmployeeSkill['level'][] = ['Trainee', 'Junior', 'Standard', 'Senior', 'Specialist'];
    const employeeSkills: EmployeeSkill[] = [];
    let skSeq = 1;
    for (const emp of employees) {
      for (const sk of emp.skills) {
        employeeSkills.push({
          id: `sk-${pad(skSeq, 4)}`,
          refNumber: `SKL-${pad(skSeq)}`,
          branchId: emp.branchId,
          employeeId: emp.id,
          skillCategory: sk,
          level: skillLevels[randInt(1, 4)],
          assessmentDate: dISO(-randInt(20, 200)),
          trainerName: 'Arun Kumar',
          approvalStatus: skSeq % 9 === 0 ? 'Pending Review' : 'Approved',
          status: 'Active',
          createdAt: ts(-100),
          updatedAt: now,
          createdBy: sys,
          updatedBy: sys,
        });
        skSeq++;
      }
    }
    await db.employeeSkills.bulkAdd(employeeSkills);

    // 4. STATIONS (35) & EQUIPMENT (25)
    const stationCats: Station['category'][] = [
      'Barber Chair', 'Hair Styling Chair', 'Hair Wash Station', 'Facial Station',
      'Grooming Station', 'Makeup Station', 'Nail Station', 'Pedicure Station',
      'Relaxation Room', 'Consultation Space',
    ];
    const stations: Station[] = [];
    for (let i = 0; i < 35; i++) {
      const br = branches[i % branches.length];
      const cat = stationCats[i % stationCats.length];
      stations.push({
        id: `st-${pad(i + 1, 3)}`,
        refNumber: `STN-${pad(i + 1)}`,
        branchId: br.id,
        name: `${cat} ${Math.floor(i / 5) + 1} (${br.city})`,
        category: cat,
        capacity: cat === 'Relaxation Room' ? 1 : 1,
        prepBufferMin: 5,
        cleanupBufferMin: cat === 'Facial Station' || cat === 'Relaxation Room' ? 15 : 5,
        condition: i % 10 === 0 ? 'Needs Attention' : i % 3 === 0 ? 'Excellent' : 'Good',
        status: i % 7 === 0 ? 'In Use' : i % 11 === 0 ? 'Cleaning' : i % 14 === 0 ? 'Maintenance' : 'Available',
        createdAt: ts(-200),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      });
    }
    await db.stations.bulkAdd(stations);

    const equipNames = ['Ionic Hair Dryer', 'Facial Steamer', 'Cordless Clipper Pro', 'UV Nail Lamp', 'Towel Warmer', 'Hair Wash Basin Pump'];
    const equipment: Equipment[] = Array.from({ length: 25 }, (_, i) => ({
      id: `eq-${pad(i + 1, 3)}`,
      refNumber: `EQP-${pad(i + 1)}`,
      branchId: branches[i % branches.length].id,
      name: equipNames[i % equipNames.length],
      category: i % 2 === 0 ? 'Hair Care' : 'Beauty & Wellness',
      qty: randInt(2, 6),
      serialRef: `SN-Poeage-${2025}-${pad(i + 1, 3)}`,
      condition: i % 6 === 0 ? 'Service Due' : 'Good',
      nextMaintenanceDate: dISO(randInt(-5, 90)),
      status: i % 9 === 0 ? 'Maintenance' : 'Available',
      createdAt: ts(-180),
      updatedAt: now,
      createdBy: sys,
      updatedBy: sys,
    }));
    await db.equipment.bulkAdd(equipment);

    // 5. MEMBERSHIP PLANS (8) & PLAN BENEFITS (35)
    const plans: MembershipPlan[] = [
      { id: 'pln-essential', refNumber: 'PLN-0001', branchId: 'all', name: 'Essential Club', code: 'ESS-1M', description: 'One-month entry grooming club with two haircut/grooming credits and 5% member discount.', category: 'Individual', durationMonths: 1, pricePaise: 99900, serviceDiscountPct: 5, retailDiscountPct: 5, maxBeneficiaries: 1, freezeEligible: false, maxFreezeDays: 0, carryForwardAllowed: false, bookingPreference: 'Standard', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 2, creditDescription: '2 haircut or grooming credits', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-studio', refNumber: 'PLN-0002', branchId: 'all', name: 'Studio Plus', code: 'STD-3M', description: 'Three-month club featuring 4 styling credits, 2 grooming credits, and 10% service discount.', category: 'Individual', durationMonths: 3, pricePaise: 249900, serviceDiscountPct: 10, retailDiscountPct: 5, maxBeneficiaries: 1, freezeEligible: true, maxFreezeDays: 15, carryForwardAllowed: false, bookingPreference: 'Priority', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 6, creditDescription: '4 haircut/styling + 2 grooming credits', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-premium', refNumber: 'PLN-0003', branchId: 'all', name: 'Premium Salon Club', code: 'PRM-6M', description: 'Six-month signature club with 6 haircut credits, 3 hair care credits, and retail savings.', category: 'Premium', durationMonths: 6, pricePaise: 599900, serviceDiscountPct: 12, retailDiscountPct: 10, maxBeneficiaries: 1, freezeEligible: true, maxFreezeDays: 30, carryForwardAllowed: true, bookingPreference: 'Priority', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 9, creditDescription: '6 haircut + 3 hair care credits', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-elite', refNumber: 'PLN-0004', branchId: 'all', name: 'Elite Annual Club', code: 'ELT-12M', description: 'Twelve-month flagship membership with 12 grooming credits, bonus care perks, and 15% discount.', category: 'Annual', durationMonths: 12, pricePaise: 1199900, serviceDiscountPct: 15, retailDiscountPct: 12, maxBeneficiaries: 1, freezeEligible: true, maxFreezeDays: 45, carryForwardAllowed: true, bookingPreference: 'VIP', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 12, creditDescription: '12 grooming/styling credits', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-family', refNumber: 'PLN-0005', branchId: 'all', name: 'Family Club', code: 'FAM-12M', description: 'Shared annual household membership for up to 4 authorized family members.', category: 'Family', durationMonths: 12, pricePaise: 1599900, serviceDiscountPct: 15, retailDiscountPct: 10, maxBeneficiaries: 4, freezeEligible: true, maxFreezeDays: 45, carryForwardAllowed: true, bookingPreference: 'VIP', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 20, creditDescription: '20 shared household service credits', status: 'Active', createdAt: ts(-300), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-groom', refNumber: 'PLN-0006', branchId: 'all', name: 'Grooming Studio Pass', code: 'GRM-3M', description: 'Three-month men’s grooming & beard styling plan with 6 combo credits.', category: 'Individual', durationMonths: 3, pricePaise: 219900, serviceDiscountPct: 10, retailDiscountPct: 8, maxBeneficiaries: 1, freezeEligible: true, maxFreezeDays: 10, carryForwardAllowed: false, bookingPreference: 'Priority', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 6, creditDescription: '6 beard/haircut grooming credits', status: 'Active', createdAt: ts(-200), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-wellness', refNumber: 'PLN-0007', branchId: 'all', name: 'Relax & Glow Club', code: 'RLX-6M', description: 'Six-month facial, hair spa, and non-medical relaxation wellness membership.', category: 'Premium', durationMonths: 6, pricePaise: 699900, serviceDiscountPct: 12, retailDiscountPct: 10, maxBeneficiaries: 1, freezeEligible: true, maxFreezeDays: 30, carryForwardAllowed: true, bookingPreference: 'Priority', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 8, creditDescription: '8 hair spa / relaxation credits', status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'pln-corp', refNumber: 'PLN-0008', branchId: 'all', name: 'Corporate Executive Club', code: 'CRP-12M', description: 'Draft corporate wellness & grooming bundle for partner teams.', category: 'Corporate', durationMonths: 12, pricePaise: 999900, serviceDiscountPct: 12, retailDiscountPct: 10, maxBeneficiaries: 2, freezeEligible: true, maxFreezeDays: 30, carryForwardAllowed: true, bookingPreference: 'VIP', eligibleBranchIds: branches.map((b) => b.id), creditsIncluded: 12, creditDescription: '12 executive grooming credits', status: 'Draft', createdAt: ts(-90), updatedAt: now, createdBy: sys, updatedBy: sys },
    ];
    await db.membershipPlans.bulkAdd(plans);

    const benefitTypes: PlanBenefit['benefitType'][] = [
      'Fixed Service Credits', 'Percentage Service Discount', 'Retail Product Discount',
      'Booking Preference', 'Renewal Bonus',
    ];
    const planBenefits: PlanBenefit[] = [];
    let bfSeq = 1;
    for (const pln of plans) {
      for (let j = 0; j < 4; j++) {
        if (bfSeq > 35) break;
        const bt = benefitTypes[j % benefitTypes.length];
        planBenefits.push({
          id: `bf-${pad(bfSeq, 3)}`,
          refNumber: `BNF-${pad(bfSeq)}`,
          branchId: 'all',
          planId: pln.id,
          name: `${pln.name} — ${bt}`,
          benefitType: bt,
          eligibleCategory: j === 2 ? 'Retail Products' : 'Hair & Grooming Services',
          allowedQuantity: j === 0 ? pln.creditsIncluded : j === 1 ? pln.serviceDiscountPct : j === 2 ? pln.retailDiscountPct : 1,
          refreshFrequency: pln.durationMonths >= 12 ? 'Annual' : 'One-Time',
          validityRule: `Valid for ${pln.durationMonths} month(s) while membership is Active`,
          stackingAllowed: j === 1 ? false : true,
          status: 'Active',
          createdAt: ts(-200),
          updatedAt: now,
          createdBy: sys,
          updatedBy: sys,
        });
        bfSeq++;
      }
    }
    while (planBenefits.length < 35) {
      const pln = plans[planBenefits.length % 5];
      planBenefits.push({
        id: `bf-${pad(bfSeq, 3)}`,
        refNumber: `BNF-${pad(bfSeq)}`,
        branchId: 'all',
        planId: pln.id,
        name: `${pln.name} — Family Benefit`,
        benefitType: 'Family Benefit',
        eligibleCategory: 'All Eligible Services',
        allowedQuantity: pln.maxBeneficiaries,
        refreshFrequency: 'Annual',
        validityRule: 'Shared across authorized household beneficiaries',
        stackingAllowed: false,
        status: 'Active',
        createdAt: ts(-200),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      });
      bfSeq++;
    }
    await db.planBenefits.bulkAdd(planBenefits);

    // 6. SERVICES (65)
    const coreServices: Array<[string, SalonService['category'], number, number, string]> = [
      ["Men's Haircut", 'Hair Services', 35000, 30, 'Haircut'],
      ["Women's Haircut", 'Hair Services', 65000, 45, 'Haircut'],
      ["Children's Haircut", 'Hair Services', 25000, 25, 'Haircut'],
      ['Hair Wash & Blow Dry', 'Hair Services', 50000, 30, 'Hair Styling'],
      ['Hair Wash and Styling', 'Hair Services', 70000, 45, 'Hair Styling'],
      ['Hair Spa', 'Hair Services', 140000, 60, 'Hair Care'],
      ['Global Hair Colour', 'Hair Services', 280000, 90, 'Hair Colour'],
      ['Beard Trim', 'Grooming', 18000, 20, 'Beard Grooming'],
      ['Beard Styling', 'Grooming', 25000, 25, 'Beard Grooming'],
      ['Clean Shave', 'Grooming', 20000, 20, 'Beard Grooming'],
      ['Hair and Beard Combination', 'Grooming', 55000, 45, 'Beard Grooming'],
      ['Threading', 'Beauty Services', 12000, 15, 'Threading'],
      ['Basic Cleanup', 'Beauty Services', 65000, 40, 'Facial Services'],
      ['Facial', 'Beauty Services', 120000, 60, 'Facial Services'],
      ['Waxing (Full Arms)', 'Beauty Services', 60000, 35, 'Waxing'],
      ['Manicure', 'Beauty Services', 65000, 45, 'Nail Services'],
      ['Pedicure', 'Beauty Services', 85000, 50, 'Nail Services'],
      ['Nail Art', 'Beauty Services', 90000, 45, 'Nail Services'],
      ['Party Makeup', 'Beauty Services', 250000, 75, 'Makeup'],
      ['General Relaxation Service', 'Relaxation Services', 150000, 60, 'Relaxation Services'],
      ['Head Relaxation Service', 'Relaxation Services', 65000, 30, 'Relaxation Services'],
      ['Foot Relaxation Service', 'Relaxation Services', 75000, 35, 'Relaxation Services'],
    ];
    const extraCats: SalonService['category'][] = ['Hair Services', 'Grooming', 'Beauty Services', 'Relaxation Services'];
    const services: SalonService[] = [];
    for (let i = 0; i < 65; i++) {
      const base = coreServices[i];
      const cat = base ? base[1] : extraCats[i % 4];
      const price = base ? base[2] : randInt(3, 22) * 10000;
      const dur = base ? base[3] : randInt(2, 6) * 15;
      const name = base ? base[0] : `${cat.split(' ')[0]} Signature Service ${i + 1}`;
      services.push({
        id: `srv-${pad(i + 1, 3)}`,
        refNumber: `SRV-${pad(i + 1)}`,
        branchId: 'all',
        name,
        category: cat,
        description: `Configurable non-medical ${name.toLowerCase()} offered across Poeage Salon branches.`,
        durationMinutes: dur,
        prepMinutes: 5,
        cleanupMinutes: cat === 'Relaxation Services' ? 10 : 5,
        requiredSkill: base ? base[4] : cat === 'Beauty Services' ? 'Facial Services' : 'Haircut',
        requiredStationCategory: cat === 'Relaxation Services' ? 'Relaxation Room' : cat === 'Grooming' ? 'Barber Chair' : 'Hair Styling Chair',
        basePricePaise: price,
        taxPct: 18,
        commissionPct: cat === 'Hair Services' ? 12 : cat === 'Relaxation Services' ? 15 : 10,
        eligibleForCredits: price <= 150000,
        status: 'Active',
        createdAt: ts(-250),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      });
    }
    await db.services.bulkAdd(services);

    // 7. SERVICE PACKAGES (12)
    const servicePackages: ServicePackage[] = [
      'Five Haircut Sessions', 'Three Hair Spa Sessions', 'Premium Grooming Bundle',
      'Manicure and Pedicure Bundle', 'Beard Styling Package', 'Hair & Personal Grooming Pack',
      'Weekend Glow Trio', 'Relaxation Wellness 4-Pack', 'Hair Colour Care Bundle',
      'Classic Shave & Trim 5-Pack', 'Express Cleanup 3-Pack', 'Bridal Prep Non-Medical Pack',
    ].map((name, i) => ({
      id: `pkg-${pad(i + 1, 2)}`,
      refNumber: `PKG-${pad(i + 1)}`,
      branchId: 'all',
      name,
      description: `Prepaid demonstration bundle with configurable session redemption.`,
      serviceIds: [services[i % services.length].id, services[(i + 3) % services.length].id],
      totalSessions: i % 2 === 0 ? 5 : 3,
      pricePaise: (i % 2 === 0 ? 189900 : 279900) + i * 20000,
      validityDays: i % 3 === 0 ? 180 : 90,
      status: 'Active',
      createdAt: ts(-200),
      updatedAt: now,
      createdBy: sys,
      updatedBy: sys,
    }));
    await db.servicePackages.bulkAdd(servicePackages);

    // 8. CUSTOMERS (180)
    const segments: Customer['segment'][] = [
      'Active Members', 'Frequent Visitors', 'Premium Customers', 'Membership Expiring Soon',
      'Recently Expired Members', 'Inactive Members', 'High-Value Customers', 'New Customers',
      'Package-Only Customers', 'Retail-Only Customers', 'Walk-In Customers',
    ];
    const customers: Customer[] = [];
    for (let i = 0; i < 180; i++) {
      const br = branches[i % branches.length];
      customers.push({
        id: `cus-${pad(i + 1, 4)}`,
        refNumber: `CUS-${pad(i + 1)}`,
        branchId: br.id,
        name: fullName(i + 50),
        phoneMasked: `******${pad(1000 + (i * 37) % 8999, 4)}`,
        email: `member${i + 1}@example.com`,
        city: br.city,
        preferredLanguage: i % 4 === 0 ? 'Tamil' : i % 7 === 0 ? 'Hindi' : 'English',
        preferredStylistId: employees[i % 25].id,
        segment: segments[i % segments.length],
        referralSource: i % 3 === 0 ? 'Member Referral' : i % 3 === 1 ? 'Walk-In' : 'Local Campaign',
        commPreference: i % 5 === 0 ? 'Email (Demo)' : i % 2 === 0 ? 'Phone Reminder (Demo)' : 'In-Person',
        totalVisits: randInt(1, 24),
        totalSpentPaise: randInt(12, 240) * 10000,
        outstandingPaise: i % 14 === 0 ? randInt(3, 18) * 10000 : 0,
        advanceBalancePaise: i % 16 === 0 ? randInt(5, 25) * 10000 : 0,
        loyaltyPoints: randInt(40, 1200),
        lastVisitDate: dISO(-randInt(0, 75)),
        preferences: i % 2 === 0 ? 'Prefers senior stylist & morning slots' : 'No strong fragrance products',
        status: 'Active',
        createdAt: ts(-randInt(10, 320)),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      });
    }
    await db.customers.bulkAdd(customers);

    // 9. CUSTOMER PACKAGES (50)
    const customerPackages: CustomerPackage[] = Array.from({ length: 50 }, (_, i) => {
      const pkg = servicePackages[i % servicePackages.length];
      const cus = customers[(i * 3) % customers.length];
      const redeemed = randInt(0, Math.max(1, pkg.totalSessions - 1));
      return {
        id: `cpkg-${pad(i + 1, 3)}`,
        refNumber: `CPK-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        packageId: pkg.id,
        packageName: pkg.name,
        activationDate: dISO(-randInt(5, 60)),
        expiryDate: dISO(randInt(15, 120)),
        initialCredits: pkg.totalSessions,
        reservedCredits: 0,
        redeemedCredits: redeemed,
        remainingCredits: pkg.totalSessions - redeemed,
        paidAmountPaise: pkg.pricePaise,
        status: redeemed >= pkg.totalSessions ? 'Exhausted' : 'Active',
        createdAt: ts(-40),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      };
    });
    await db.customerPackages.bulkAdd(customerPackages);

    // 10. MEMBERSHIPS (140)
    const memberships: Membership[] = [];
    const familyMemberships: Membership[] = [];
    for (let i = 0; i < 140; i++) {
      const cus = customers[i];
      const pln = i < 12 ? plans[4] : plans[i % 7]; // 12 family memberships
      const isFrozen = i >= 112 && i < 122;
      const isExpired = i >= 122 && i < 134;
      const isPendingPay = i >= 134 && i < 138;
      const isCancelled = i >= 138;
      const status: Membership['status'] = isCancelled
        ? 'Cancelled'
        : isPendingPay
          ? 'Pending Payment'
          : isExpired
            ? 'Expired'
            : isFrozen
              ? 'Frozen'
              : 'Active';

      const actOffset = isExpired ? -randInt(100, 220) : -randInt(10, 90);
      const expOffset = isExpired ? -randInt(2, 40) : i < 20 ? randInt(0, 7) : i < 40 ? randInt(8, 30) : randInt(31, 240);
      const totalCredits = pln.creditsIncluded;
      const redeemed = isPendingPay ? 0 : randInt(0, Math.max(1, Math.floor(totalCredits * 0.65)));
      const reserved = status === 'Active' && i % 5 === 0 && totalCredits - redeemed > 0 ? 1 : 0;
      const expiredC = isExpired ? totalCredits - redeemed : 0;
      const available = Math.max(0, totalCredits - redeemed - reserved - expiredC);
      const paid = isPendingPay ? 0 : i % 15 === 0 ? Math.round(pln.pricePaise * 0.5) : pln.pricePaise;
      const outstanding = Math.max(0, pln.pricePaise - paid);

      const mem: Membership = {
        id: `mem-${pad(i + 1, 4)}`,
        refNumber: `MEM-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        planId: pln.id,
        planSnapshotName: pln.name,
        planSnapshotPricePaise: pln.pricePaise,
        planSnapshotDurationMonths: pln.durationMonths,
        planSnapshotServiceDiscountPct: pln.serviceDiscountPct,
        planSnapshotRetailDiscountPct: pln.retailDiscountPct,
        planSnapshotFreezeEligible: pln.freezeEligible,
        planSnapshotMaxFreezeDays: pln.maxFreezeDays,
        planSnapshotCarryForward: pln.carryForwardAllowed,
        isFamily: pln.category === 'Family',
        maxBeneficiaries: pln.maxBeneficiaries,
        activationDate: dISO(actOffset),
        expiryDate: dISO(expOffset),
        originalExpiryDate: dISO(expOffset - (isFrozen ? 10 : 0)),
        totalCreditsIssued: totalCredits,
        availableCredits: available,
        reservedCredits: reserved,
        redeemedCredits: redeemed,
        expiredCredits: expiredC,
        freezeDaysUsed: isFrozen ? 10 : 0,
        extensionDaysApplied: isFrozen ? 10 : 0,
        paidAmountPaise: paid,
        outstandingAmountPaise: outstanding,
        paymentStatus: paid === 0 ? 'Pending' : outstanding > 0 ? 'Partial' : 'Paid',
        renewalStatus: isExpired ? 'Expired' : expOffset <= 7 ? 'Expiring Soon' : expOffset <= 30 ? 'Discussion' : 'None',
        preferredStylistId: cus.preferredStylistId,
        assignedExecId: employees[3].id,
        lastVisitDate: cus.lastVisitDate,
        notes: isFrozen ? 'Paused on member travel schedule (local demo).' : '',
        status,
        createdAt: ts(actOffset),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Priya Raman',
      };
      memberships.push(mem);
      if (mem.isFamily) familyMemberships.push(mem);
    }
    await db.memberships.bulkAdd(memberships);

    // 11. BENEFICIARIES FOR FAMILY MEMBERSHIPS
    const beneficiaries: MembershipBeneficiary[] = [];
    let benSeq = 1;
    for (const fm of familyMemberships) {
      const rels: MembershipBeneficiary['relationship'][] = ['Spouse', 'Child', 'Parent'];
      for (let j = 0; j < 2 + (benSeq % 2); j++) {
        beneficiaries.push({
          id: `ben-${pad(benSeq, 3)}`,
          refNumber: `BEN-${pad(benSeq)}`,
          branchId: fm.branchId,
          membershipId: fm.id,
          name: fullName(200 + benSeq),
          relationship: rels[j % rels.length],
          allocatedCreditLimit: 5,
          usedCredits: randInt(0, 2),
          authorizedCategories: ['Hair Services', 'Grooming'],
          status: 'Active',
          createdAt: fm.createdAt,
          updatedAt: now,
          createdBy: sys,
          updatedBy: sys,
        });
        benSeq++;
      }
    }
    await db.membershipBeneficiaries.bulkAdd(beneficiaries);

    // 12. RENEWALS (70)
    const renStatuses: MembershipRenewal['status'][] = [
      'Expiring Today', 'Expiring in 7 Days', 'Expiring in 15 Days', 'Expiring in 30 Days',
      'Expired Recently', 'Renewal Discussion', 'Renewal Pending Payment', 'Renewed', 'Not Renewing',
    ];
    const renewals: MembershipRenewal[] = Array.from({ length: 70 }, (_, i) => {
      const mem = memberships[i % memberships.length];
      return {
        id: `ren-${pad(i + 1, 4)}`,
        refNumber: `REN-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        previousPlanId: mem.planId,
        proposedPlanId: mem.planId,
        expiryDate: mem.expiryDate,
        proposedStartDate: dISO(Math.max(0, i % 20)),
        renewalAmountPaise: mem.planSnapshotPricePaise,
        discountPaise: i % 4 === 0 ? 30000 : 0,
        carryForwardCredits: mem.planSnapshotCarryForward ? Math.min(2, mem.availableCredits) : 0,
        assignedEmployeeId: employees[3].id,
        lastFollowUpDate: dISO(-randInt(0, 12)),
        notes: 'Demo renewal record tracked locally.',
        status: renStatuses[i % renStatuses.length],
        createdAt: ts(-randInt(1, 25)),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Priya Raman',
      };
    });
    await db.membershipRenewals.bulkAdd(renewals);

    // 13. MEMBERSHIP CHANGES (15)
    const changes: MembershipChange[] = Array.from({ length: 15 }, (_, i) => {
      const mem = memberships[i + 5];
      const toPlan = plans[(i + 2) % 5];
      return {
        id: `chg-${pad(i + 1, 3)}`,
        refNumber: `CHG-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        fromPlanId: mem.planId,
        toPlanId: toPlan.id,
        changeType: i % 3 === 0 ? 'Immediate Upgrade' : i % 3 === 1 ? 'Scheduled Upgrade' : 'Downgrade at Renewal',
        requestedDate: dISO(-randInt(1, 20)),
        effectiveDate: dISO(i % 2 === 0 ? 0 : 10),
        adjustmentPaise: toPlan.pricePaise - mem.planSnapshotPricePaise,
        pricingMethod: i % 2 === 0 ? 'Prorated Value' : 'Fixed Fee',
        approvedBy: i % 2 === 0 ? 'Meenakshi Raj' : undefined,
        reason: 'Member requested upgraded grooming benefits and higher discount tier.',
        status: i % 3 === 0 ? 'Approved' : i % 3 === 1 ? 'Requested' : 'Applied',
        createdAt: ts(-10),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Priya Raman',
      };
    });
    await db.membershipChanges.bulkAdd(changes);

    // 14. FREEZES (15)
    const freezes: MembershipFreeze[] = Array.from({ length: 15 }, (_, i) => {
      const mem = memberships[108 + (i % 14)];
      return {
        id: `frz-${pad(i + 1, 3)}`,
        refNumber: `FRZ-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        startDate: dISO(-randInt(0, 10)),
        endDate: dISO(randInt(5, 18)),
        freezeDays: 10,
        reasonCategory: i % 3 === 0 ? 'Travel' : i % 3 === 1 ? 'Personal Schedule' : 'Seasonal Break',
        extensionApplied: i % 2 === 0,
        requestedBy: 'Priya Raman',
        approvedBy: i % 4 === 0 ? undefined : 'Meenakshi Raj',
        notes: 'Local demo freeze entry — no medical documents collected.',
        status: i < 4 ? 'Requested' : i < 10 ? 'Active' : 'Completed',
        createdAt: ts(-12),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.membershipFreezes.bulkAdd(freezes);

    // 15. CREDIT TRANSACTIONS (400)
    const txTypes: CreditTransaction['txType'][] = ['Issued', 'Reserved', 'Redeemed', 'Released', 'Restored'];
    const creditTxs: CreditTransaction[] = Array.from({ length: 400 }, (_, i) => {
      const mem = memberships[i % memberships.length];
      const srv = services[i % 12];
      const txType = i < 140 ? 'Issued' : txTypes[i % txTypes.length];
      return {
        id: `ctx-${pad(i + 1, 4)}`,
        refNumber: `CRD-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        serviceId: srv.id,
        serviceName: srv.name,
        txType,
        quantity: txType === 'Issued' ? Math.max(1, mem.totalCreditsIssued) : 1,
        balanceAfter: mem.availableCredits,
        issuedDate: dISO(-randInt(0, 80)),
        expiryDate: mem.expiryDate,
        cycleKey: txType === 'Issued' ? `${mem.id}-INIT` : undefined,
        notes: `Demo ${txType.toLowerCase()} entry`,
        status: 'Posted',
        createdAt: ts(-randInt(0, 60)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
    });
    await db.creditTransactions.bulkAdd(creditTxs);

    // 16. MEMBER CHECK-INS (200)
    const checkIns: MemberCheckIn[] = Array.from({ length: 200 }, (_, i) => {
      const mem = memberships[i % memberships.length];
      const srv = services[i % 15];
      return {
        id: `chk-${pad(i + 1, 4)}`,
        refNumber: `CHK-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        membershipId: mem.id,
        customerId: mem.customerId,
        checkInTime: ts(-randInt(0, 30)),
        serviceRequested: srv.name,
        assignedStaffId: employees[i % 20].id,
        status: i < 18 ? 'Checked In' : i < 30 ? 'In Service' : 'Completed',
        createdAt: ts(-randInt(0, 30)),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.memberCheckIns.bulkAdd(checkIns);

    // 17. FOLLOW-UPS (60) & FEEDBACK (50)
    const fuCats: CustomerFollowUp['category'][] = [
      'Membership Renewal', 'Unused Credits Reminder', 'Expired Membership', 'Welcome Follow-Up',
      'Customer Satisfaction', 'Frozen Membership Resume', 'Inactive Customer Recovery',
    ];
    const followUps: CustomerFollowUp[] = Array.from({ length: 60 }, (_, i) => {
      const mem = memberships[i % memberships.length];
      return {
        id: `fu-${pad(i + 1, 3)}`,
        refNumber: `FUP-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        customerId: mem.customerId,
        membershipId: mem.id,
        category: fuCats[i % fuCats.length],
        assignedEmployeeId: employees[3].id,
        scheduledDate: dISO(randInt(-7, 14)),
        scheduledTime: `${pad(10 + (i % 8), 2)}:00`,
        notes: 'Local demo follow-up reminder — no external message sent.',
        status: i % 5 === 0 ? 'Overdue' : i % 4 === 0 ? 'Completed' : 'Scheduled',
        createdAt: ts(-10),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Priya Raman',
      };
    });
    await db.customerFollowUps.bulkAdd(followUps);

    const feedbackComments = [
      'Clean studio and punctual stylist appointment.',
      'Smooth membership check-in and great haircut finish.',
      'Warm hospitality and helpful grooming advice.',
      'Slight wait time on weekend, service quality was very good.',
      'Hair spa experience felt very relaxing and well-paced.',
    ];
    const feedback: CustomerFeedback[] = Array.from({ length: 50 }, (_, i) => {
      const cus = customers[i % customers.length];
      return {
        id: `fb-${pad(i + 1, 3)}`,
        refNumber: `FDB-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        serviceId: services[i % 15].id,
        employeeId: employees[i % 20].id,
        overallRating: i % 10 === 0 ? 3 : i % 3 === 0 ? 4 : 5,
        serviceSatisfaction: i % 10 === 0 ? 3 : 5,
        staffExperience: 5,
        cleanlinessRating: i % 8 === 0 ? 4 : 5,
        comments: feedbackComments[i % feedbackComments.length],
        followUpRequired: i % 10 === 0,
        status: i % 10 === 0 ? 'Follow-Up Required' : i % 3 === 0 ? 'Received' : 'Resolved',
        createdAt: ts(-randInt(0, 45)),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.customerFeedback.bulkAdd(feedback);

    // 18. APPOINTMENTS (250)
    const aptStatuses: Appointment['status'][] = [
      'Confirmed', 'Checked In', 'In Progress', 'Completed', 'Completed', 'Completed', 'Pending Confirmation', 'Cancelled', 'No-Show',
    ];
    const appointments: Appointment[] = Array.from({ length: 250 }, (_, i) => {
      const cus = customers[i % customers.length];
      const mem = i < 140 ? memberships[i] : undefined;
      const srv = services[i % 22];
      const emp = employees.filter((e) => e.branchId === cus.branchId)[i % Math.max(1, employees.filter((e) => e.branchId === cus.branchId).length)] || employees[0];
      const stn = stations.find((s) => s.branchId === cus.branchId) || stations[0];
      const dateOffset = i < 32 ? 0 : i < 70 ? randInt(1, 14) : -randInt(1, 45);
      const startHour = 9 + ((i * 2) % 10);
      const startMin = (i % 2) * 30;
      const endTotal = startHour * 60 + startMin + srv.durationMinutes;
      const status = dateOffset === 0 ? (i % 4 === 0 ? 'Checked In' : i % 4 === 1 ? 'In Progress' : i % 4 === 2 ? 'Confirmed' : 'Completed') : dateOffset > 0 ? 'Confirmed' : aptStatuses[i % aptStatuses.length];
      const useCredit = Boolean(mem && srv.eligibleForCredits && i % 3 === 0);
      return {
        id: `apt-${pad(i + 1, 4)}`,
        refNumber: `APT-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        membershipId: mem?.id,
        serviceId: srv.id,
        serviceName: srv.name,
        employeeId: emp.id,
        stationId: stn.id,
        date: dISO(dateOffset),
        startTime: `${pad(startHour, 2)}:${pad(startMin, 2)}`,
        endTime: `${pad(Math.floor(endTotal / 60), 2)}:${pad(endTotal % 60, 2)}`,
        durationMinutes: srv.durationMinutes,
        estimatedPricePaise: srv.basePricePaise,
        discountPaise: mem ? Math.round((srv.basePricePaise * mem.planSnapshotServiceDiscountPct) / 100) : 0,
        creditsReserved: useCredit && status !== 'Completed' && status !== 'Cancelled' ? 1 : 0,
        creditsRedeemed: useCredit && status === 'Completed' ? 1 : 0,
        billingStatus: useCredit ? 'Credit Covered' : status === 'Completed' ? 'Paid' : 'Unbilled',
        status,
        createdAt: ts(dateOffset - 2),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.appointments.bulkAdd(appointments);

    // 19. WALK-IN QUEUE (45)
    const walkIns: WalkInItem[] = Array.from({ length: 45 }, (_, i) => {
      const cus = customers[(i * 2) % customers.length];
      const srv = services[i % 15];
      return {
        id: `wk-${pad(i + 1, 3)}`,
        refNumber: `WLK-${pad(i + 1)}`,
        branchId: cus.branchId,
        queueNumber: 101 + i,
        customerId: cus.id,
        customerName: cus.name,
        membershipStatus: i % 2 === 0 ? 'Active Member' : 'Walk-In',
        arrivalTime: `${pad(10 + (i % 9), 2)}:${pad((i * 15) % 60, 2)}`,
        requestedService: srv.name,
        serviceId: srv.id,
        assignedStaffId: i % 3 === 0 ? undefined : employees[i % 20].id,
        estimatedDurationMin: srv.durationMinutes,
        estimatedWaitMin: i < 12 ? randInt(5, 35) : 0,
        priority: i % 2 === 0 ? 'Member Priority' : 'Standard',
        status: i < 10 ? 'Waiting' : i < 16 ? 'In Service' : i < 20 ? 'Assigned' : 'Completed',
        createdAt: ts(i < 16 ? 0 : -randInt(1, 10)),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.walkInQueue.bulkAdd(walkIns);

    // 20. SHIFTS (200), ATTENDANCE (250), LEAVE (30), SWAPS (12)
    const shiftTypes: EmployeeShift['shiftType'][] = ['Morning', 'Afternoon', 'Evening', 'Full-Day', 'Weekend Shift'];
    const shifts: EmployeeShift[] = Array.from({ length: 200 }, (_, i) => {
      const emp = employees[i % employees.length];
      const dayOff = Math.floor(i / 40) - 1;
      const st = shiftTypes[i % shiftTypes.length];
      return {
        id: `shf-${pad(i + 1, 4)}`,
        refNumber: `SHF-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        date: dISO(dayOff),
        shiftType: st,
        startTime: st === 'Afternoon' ? '12:00' : st === 'Evening' ? '14:00' : '09:30',
        endTime: st === 'Morning' ? '17:30' : st === 'Full-Day' ? '20:30' : '21:00',
        breakMinutes: 45,
        roleRequired: emp.designation,
        status: dayOff < 0 ? 'Completed' : 'Scheduled',
        createdAt: ts(-15),
        updatedAt: now,
        createdBy: 'Revathi Suresh',
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.employeeShifts.bulkAdd(shifts);

    const attStatuses: AttendanceRecord['status'][] = ['Present', 'Present', 'Present', 'Late', 'Half-Day', 'Approved Leave', 'Absent'];
    const attendance: AttendanceRecord[] = Array.from({ length: 250 }, (_, i) => {
      const emp = employees[i % employees.length];
      const st = attStatuses[i % attStatuses.length];
      const hrs = st === 'Present' ? 8.25 : st === 'Late' ? 7.5 : st === 'Half-Day' ? 4.5 : 0;
      return {
        id: `att-${pad(i + 1, 4)}`,
        refNumber: `ATT-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        date: dISO(-Math.floor(i / 45)),
        shiftType: 'Full-Day',
        checkIn: hrs > 0 ? (st === 'Late' ? '10:15' : '09:30') : undefined,
        checkOut: hrs > 0 ? (st === 'Half-Day' ? '14:00' : '18:30') : undefined,
        breakMinutes: hrs > 0 ? 45 : 0,
        actualHours: hrs,
        approvedHours: hrs,
        status: st,
        createdAt: ts(-Math.floor(i / 45)),
        updatedAt: now,
        createdBy: 'Revathi Suresh',
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.attendance.bulkAdd(attendance);

    const leaveTypes: LeaveRequest['leaveType'][] = ['Casual Leave', 'Sick Leave', 'Personal Leave', 'Compensatory Leave'];
    const leaveRequests: LeaveRequest[] = Array.from({ length: 30 }, (_, i) => {
      const emp = employees[i % employees.length];
      return {
        id: `lv-${pad(i + 1, 3)}`,
        refNumber: `LVR-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        leaveType: leaveTypes[i % leaveTypes.length],
        startDate: dISO(randInt(-10, 20)),
        endDate: dISO(randInt(-8, 22)),
        days: (i % 3) + 1,
        reason: 'Planned personal schedule adjustment (demo).',
        affectedAppointmentsCount: i % 4 === 0 ? randInt(1, 3) : 0,
        approvedBy: i < 12 ? undefined : 'Revathi Suresh',
        status: i < 10 ? 'Submitted' : i < 24 ? 'Approved' : 'Rejected',
        createdAt: ts(-8),
        updatedAt: now,
        createdBy: emp.name,
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.leaveRequests.bulkAdd(leaveRequests);

    const shiftSwaps: ShiftSwap[] = Array.from({ length: 12 }, (_, i) => {
      const e1 = employees[i % 20];
      const e2 = employees[(i + 5) % 20];
      return {
        id: `swp-${pad(i + 1, 3)}`,
        refNumber: `SWP-2026-${pad(i + 1)}`,
        branchId: e1.branchId,
        originalEmployeeId: e1.id,
        replacementEmployeeId: e2.id,
        shiftId: shifts[i].id,
        date: dISO(randInt(1, 10)),
        reason: 'Mutual shift coverage swap',
        acknowledged: true,
        status: i < 5 ? 'Requested' : 'Approved',
        createdAt: ts(-3),
        updatedAt: now,
        createdBy: e1.name,
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.shiftSwaps.bulkAdd(shiftSwaps);

    // 21. TARGETS (40) & TRAINING (15)
    const targetCats: StaffTarget['category'][] = ['Service Revenue', 'Membership Enrollments', 'Membership Renewals', 'Retail Revenue', 'Completed Appointments'];
    const staffTargets: StaffTarget[] = Array.from({ length: 40 }, (_, i) => {
      const emp = employees[i % employees.length];
      const cat = targetCats[i % targetCats.length];
      const targetVal = cat.includes('Revenue') ? 150000 : cat === 'Completed Appointments' ? 90 : 12;
      const achieved = Math.round(targetVal * (0.55 + rand() * 0.6));
      return {
        id: `tgt-${pad(i + 1, 3)}`,
        refNumber: `TGT-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        category: cat,
        targetValue: targetVal,
        achievedValue: achieved,
        startDate: dISO(-30),
        endDate: dISO(10),
        incentivePaise: 300000,
        status: achieved >= targetVal ? 'Achieved' : 'Active',
        createdAt: ts(-30),
        updatedAt: now,
        createdBy: 'Meenakshi Raj',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.staffTargets.bulkAdd(staffTargets);

    const trainingTitles = [
      'Premium Hair Styling Techniques', 'Membership Consultation Workshop', 'Hygiene Procedure Review',
      'POS & Credit Wallet Workflow', 'Beard Architecture Masterclass', 'Retail Product Advisory',
      'Customer Retention Excellence', 'Branch Operations Standards', 'Hair Colour Safety Basics',
      'Appointment Buffer Optimization', 'Nail Care Studio Practice', 'Walk-In Queue Etiquette',
      'Shift Planning Basics', 'Service Recovery Skills', 'Seasonal Grooming Trends',
    ];
    const trainingPrograms: TrainingProgram[] = trainingTitles.map((title, i) => ({
      id: `trn-${pad(i + 1, 3)}`,
      refNumber: `TRN-2026-${pad(i + 1)}`,
      branchId: branches[i % branches.length].id,
      title,
      category: i % 3 === 0 ? 'Hair Styling' : i % 3 === 1 ? 'Membership Sales' : 'Operations',
      trainer: i % 2 === 0 ? 'Arun Kumar' : 'Meenakshi Raj',
      scheduledDate: dISO(randInt(-30, 30)),
      durationHours: (i % 3) + 2,
      enrolledEmployeeIds: employees.slice(0, 6).map((e) => e.id),
      completedEmployeeIds: i < 8 ? employees.slice(0, 5).map((e) => e.id) : [],
      objective: `Internal demo skill session for ${title.toLowerCase()}.`,
      status: i < 8 ? 'Completed' : i < 12 ? 'Scheduled' : 'Planned',
      createdAt: ts(-35),
      updatedAt: now,
      createdBy: 'Revathi Suresh',
      updatedBy: 'Revathi Suresh',
    }));
    await db.trainingPrograms.bulkAdd(trainingPrograms);

    // 22. COMMISSION PLANS (5), RECORDS (180), STAFF PAYMENTS (40)
    const commissionPlans: CommissionPlan[] = [
      { id: 'cp-01', refNumber: 'CPL-001', branchId: 'all', name: 'Senior Stylist Tier', applicableDesignation: 'Senior Stylist', commissionType: 'Percentage of Net Service Sales', ratePct: 12, fixedAmountPaise: 0, thresholdPaise: 5000000, effectiveFrom: dISO(-180), status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'cp-02', refNumber: 'CPL-002', branchId: 'all', name: 'Membership Enrollment Bonus', applicableDesignation: 'Membership Executive', commissionType: 'Membership Enrollment Commission', ratePct: 6, fixedAmountPaise: 0, thresholdPaise: 0, effectiveFrom: dISO(-180), status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'cp-03', refNumber: 'CPL-003', branchId: 'all', name: 'Renewal Retention Incentive', applicableDesignation: 'Membership Executive', commissionType: 'Membership Renewal Commission', ratePct: 5, fixedAmountPaise: 0, thresholdPaise: 0, effectiveFrom: dISO(-180), status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'cp-04', refNumber: 'CPL-004', branchId: 'all', name: 'Retail Product Sales', applicableDesignation: 'All Stylists', commissionType: 'Retail Product Commission', ratePct: 8, fixedAmountPaise: 0, thresholdPaise: 0, effectiveFrom: dISO(-180), status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'cp-05', refNumber: 'CPL-005', branchId: 'all', name: 'Fixed Grooming Per-Service', applicableDesignation: 'Barber', commissionType: 'Fixed Per Service', ratePct: 0, fixedAmountPaise: 4500, thresholdPaise: 0, effectiveFrom: dISO(-180), status: 'Active', createdAt: ts(-180), updatedAt: now, createdBy: sys, updatedBy: sys },
    ];
    await db.commissionPlans.bulkAdd(commissionPlans);

    const comSources: CommissionRecord['sourceType'][] = ['Service', 'Retail', 'Membership Enrollment', 'Membership Renewal', 'Package'];
    const comStatuses: CommissionRecord['status'][] = ['Pending Qualification', 'Under Review', 'Approved', 'Paid Recorded', 'Approved', 'Paid Recorded'];
    const commissionRecords: CommissionRecord[] = Array.from({ length: 180 }, (_, i) => {
      const emp = employees[i % 35];
      const st = comSources[i % comSources.length];
      const elig = randInt(5, 65) * 10000;
      const rate = st === 'Service' ? 12 : st === 'Retail' ? 8 : 6;
      const amt = Math.round((elig * rate) / 100);
      const status = comStatuses[i % comStatuses.length];
      const paid = status === 'Paid Recorded' ? amt : 0;
      return {
        id: `com-${pad(i + 1, 4)}`,
        refNumber: `COM-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        sourceRef: st.includes('Membership') ? `MEM-2026-${pad((i % 140) + 1)}` : `INV-2026-${pad((i % 200) + 1)}`,
        sourceType: st,
        eligibleAmountPaise: elig,
        ratePct: rate,
        commissionAmountPaise: amt,
        paidAmountPaise: paid,
        outstandingAmountPaise: amt - paid,
        period: format(new Date(), 'MMM yyyy'),
        status,
        createdAt: ts(-randInt(0, 35)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.commissionRecords.bulkAdd(commissionRecords);

    const staffPayments: StaffPayment[] = Array.from({ length: 40 }, (_, i) => {
      const emp = employees[i % employees.length];
      const comAmt = randInt(25, 110) * 10000;
      const incAmt = i % 3 === 0 ? 300000 : 0;
      const total = emp.baseSalaryPaise + comAmt + incAmt;
      const paid = i < 28 ? total : 0;
      return {
        id: `spay-${pad(i + 1, 3)}`,
        refNumber: `SPY-2026-${pad(i + 1)}`,
        branchId: emp.branchId,
        employeeId: emp.id,
        period: format(subDays(new Date(), 15), 'MMM yyyy'),
        paymentType: 'Combined',
        baseAmountPaise: emp.baseSalaryPaise,
        commissionAmountPaise: comAmt,
        incentiveAmountPaise: incAmt,
        totalPayablePaise: total,
        paidAmountPaise: paid,
        paymentDate: paid > 0 ? dISO(-randInt(1, 20)) : undefined,
        paymentMethod: 'Bank Transfer Recorded',
        status: paid > 0 ? 'Paid Recorded' : i < 34 ? 'Approved' : 'Pending Approval',
        createdAt: ts(-20),
        updatedAt: now,
        createdBy: 'Revathi Suresh',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.staffPayments.bulkAdd(staffPayments);

    // 23. INVOICES (220), PAYMENTS (210), REFUNDS (25), VOUCHERS (25), OFFERS (8), LOYALTY (150)
    const invoices: Invoice[] = Array.from({ length: 220 }, (_, i) => {
      const cus = customers[i % customers.length];
      const isMem = i < 120;
      const mem = isMem ? memberships[i % memberships.length] : undefined;
      const srv = services[i % 22];
      const sub = mem ? mem.planSnapshotPricePaise : srv.basePricePaise * ((i % 2) + 1);
      const disc = i % 4 === 0 ? Math.round(sub * 0.1) : 0;
      const tax = Math.round(((sub - disc) * 18) / 100);
      const total = sub - disc + tax;
      const paid = i % 12 === 0 ? Math.round(total * 0.5) : i % 18 === 0 ? 0 : total;
      const out = Math.max(0, total - paid);
      return {
        id: `inv-${pad(i + 1, 4)}`,
        refNumber: `INV-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        membershipId: mem?.id,
        invoiceType: isMem ? (i % 4 === 0 ? 'Membership Renewal' : 'New Membership') : i % 5 === 0 ? 'Retail Invoice' : 'Service Invoice',
        invoiceDate: dISO(-randInt(0, 60)),
        lines: [
          {
            id: `ln-${i + 1}`,
            itemType: isMem ? 'membership' : 'service',
            itemId: mem ? mem.planId : srv.id,
            name: mem ? mem.planSnapshotName : srv.name,
            employeeId: employees[i % 20].id,
            qty: isMem ? 1 : (i % 2) + 1,
            unitPricePaise: mem ? mem.planSnapshotPricePaise : srv.basePricePaise,
            discountPaise: disc,
            taxPct: 18,
            netTotalPaise: total,
          },
        ],
        subtotalPaise: sub,
        discountPaise: disc,
        taxPaise: tax,
        grandTotalPaise: total,
        paidAmountPaise: paid,
        outstandingPaise: out,
        status: paid === 0 ? 'Issued' : out > 0 ? 'Partially Paid' : 'Paid',
        createdAt: ts(-randInt(0, 60)),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.invoices.bulkAdd(invoices);

    const payMethods: CustomerPayment['method'][] = ['UPI Recorded', 'Card Payment Recorded', 'Cash Recorded', 'Bank Transfer Recorded'];
    const payments: CustomerPayment[] = Array.from({ length: 210 }, (_, i) => {
      const inv = invoices[i];
      return {
        id: `pay-${pad(i + 1, 4)}`,
        refNumber: `PAY-2026-${pad(i + 1)}`,
        branchId: inv.branchId,
        customerId: inv.customerId,
        invoiceId: inv.id,
        membershipId: inv.membershipId,
        amountPaise: inv.paidAmountPaise > 0 ? inv.paidAmountPaise : 50000,
        paymentDate: inv.invoiceDate,
        method: payMethods[i % payMethods.length],
        isAdvance: i >= 200,
        allocatedAmountPaise: i >= 200 ? 0 : inv.paidAmountPaise,
        txRef: `DEMO-${2026}-${pad(10000 + i, 5)}`,
        receivedBy: 'Divya Anand',
        status: 'Recorded',
        createdAt: inv.createdAt,
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.customerPayments.bulkAdd(payments);

    const refunds: RefundRecord[] = Array.from({ length: 25 }, (_, i) => {
      const mem = memberships[(i * 4) % memberships.length];
      const used = Math.round(mem.planSnapshotPricePaise * 0.4);
      return {
        id: `rfd-${pad(i + 1, 3)}`,
        refNumber: `RFD-2026-${pad(i + 1)}`,
        branchId: mem.branchId,
        customerId: mem.customerId,
        membershipId: mem.id,
        requestedDate: dISO(-randInt(1, 25)),
        originalAmountPaise: mem.planSnapshotPricePaise,
        usedValuePaise: used,
        eligibleRefundPaise: Math.max(0, mem.planSnapshotPricePaise - used),
        reason: 'Relocation cancellation request (local demo policy)',
        status: i < 8 ? 'Requested' : i < 16 ? 'Approved' : 'Settled',
        createdAt: ts(-randInt(1, 25)),
        updatedAt: now,
        createdBy: 'Priya Raman',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.refunds.bulkAdd(refunds);

    const vouchers: GiftVoucher[] = Array.from({ length: 25 }, (_, i) => {
      const cus = customers[i % customers.length];
      const orig = (i % 3 === 0 ? 5000 : i % 3 === 1 ? 2500 : 1500) * 100;
      const rem = i % 4 === 0 ? orig : i % 4 === 1 ? Math.round(orig * 0.5) : 0;
      return {
        id: `vch-${pad(i + 1, 3)}`,
        refNumber: `VCH-2026-${pad(i + 1)}`,
        branchId: cus.branchId,
        code: `POEAGE-GIFT-${pad(100 + i, 4)}`,
        purchaserCustomerId: cus.id,
        recipientName: fullName(300 + i),
        originalValuePaise: orig,
        remainingBalancePaise: rem,
        issueDate: dISO(-randInt(5, 80)),
        expiryDate: dISO(randInt(20, 180)),
        status: rem === 0 ? 'Exhausted' : rem < orig ? 'Partially Used' : 'Active',
        createdAt: ts(-20),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Divya Anand',
      };
    });
    await db.giftVouchers.bulkAdd(vouchers);

    const offers: Offer[] = [
      { id: 'off-1', refNumber: 'OFR-001', branchId: 'all', name: 'Club Renewal Saver', couponCode: 'RENEW10', discountType: 'Percentage', discountValue: 10, targetSegment: 'Membership Expiring Soon', validFrom: dISO(-30), validTo: dISO(60), usageLimit: 200, usedCount: 42, stackingAllowed: false, status: 'Active', createdAt: ts(-30), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'off-2', refNumber: 'OFR-002', branchId: 'all', name: 'New Member Welcome', couponCode: 'CLUB300', discountType: 'Fixed Amount', discountValue: 30000, targetSegment: 'New Customers', validFrom: dISO(-30), validTo: dISO(90), usageLimit: 150, usedCount: 28, stackingAllowed: false, status: 'Active', createdAt: ts(-30), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'off-3', refNumber: 'OFR-003', branchId: 'all', name: 'Midweek Hair Spa Perk', couponCode: 'SPA15', discountType: 'Percentage', discountValue: 15, targetSegment: 'Active Members', validFrom: dISO(-15), validTo: dISO(45), usageLimit: 100, usedCount: 19, stackingAllowed: true, status: 'Active', createdAt: ts(-15), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'off-4', refNumber: 'OFR-004', branchId: 'all', name: 'Retail Grooming Add-on', couponCode: 'GROOM200', discountType: 'Fixed Amount', discountValue: 20000, targetSegment: 'Frequent Visitors', validFrom: dISO(-60), validTo: dISO(-5), usageLimit: 80, usedCount: 64, stackingAllowed: false, status: 'Expired', createdAt: ts(-60), updatedAt: now, createdBy: sys, updatedBy: sys },
    ];
    await db.offers.bulkAdd(offers);

    const loyaltyTxs: LoyaltyTransaction[] = Array.from({ length: 150 }, (_, i) => {
      const cus = customers[i % customers.length];
      return {
        id: `loy-${pad(i + 1, 4)}`,
        refNumber: `LOY-${pad(i + 1)}`,
        branchId: cus.branchId,
        customerId: cus.id,
        txType: i % 4 === 0 ? 'Redeemed' : 'Earned',
        points: i % 4 === 0 ? 100 : randInt(25, 180),
        balanceAfter: cus.loyaltyPoints,
        date: dISO(-randInt(0, 60)),
        status: 'Posted',
        createdAt: ts(-randInt(0, 60)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
    });
    await db.loyaltyTransactions.bulkAdd(loyaltyTxs);

    // 24. CASH CLOSINGS (35)
    const cashClosings: CashClosing[] = Array.from({ length: 35 }, (_, i) => {
      const br = branches[i % branches.length];
      const opening = 500000;
      const cash = randInt(80, 220) * 10000;
      const upi = randInt(150, 420) * 10000;
      const card = randInt(90, 280) * 10000;
      const exp = randInt(10, 40) * 10000;
      const expected = opening + cash - exp;
      const diff = i % 9 === 0 ? -15000 : 0;
      return {
        id: `cc-${pad(i + 1, 3)}`,
        refNumber: `CSH-2026-${pad(i + 1)}`,
        branchId: br.id,
        businessDate: dISO(-Math.floor(i / 5)),
        cashierName: 'Divya Anand',
        openingCashPaise: opening,
        cashCollectionsPaise: cash,
        upiCollectionsPaise: upi,
        cardCollectionsPaise: card,
        bankCollectionsPaise: randInt(40, 120) * 10000,
        cashRefundsPaise: 0,
        cashExpensesPaise: exp,
        expectedCashPaise: expected,
        countedCashPaise: expected + diff,
        differencePaise: diff,
        differenceNote: diff !== 0 ? 'Minor demonstration rounding variance' : undefined,
        status: i < 5 ? 'Open' : 'Closed',
        createdAt: ts(-Math.floor(i / 5)),
        updatedAt: now,
        createdBy: 'Divya Anand',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.cashClosings.bulkAdd(cashClosings);

    // 25. PRODUCTS (150), BATCHES (200), MOVEMENTS, TRANSFERS, CONSUMPTION (100)
    const prodCats = [
      'Hair Shampoo', 'Conditioner', 'Hair Styling Products', 'Hair Colour Products',
      'Beard Grooming Products', 'Hair Care Masks', 'Facial Products', 'Nail Products',
      'Massage Products', 'Retail Grooming Products', 'Disposable Materials', 'Cleaning Supplies',
    ];
    const brands = ['Keraluxe Demo', 'Verdant Groom', 'BotaniCare Lab', 'SilkenPro Studio', 'Atlas Men Care'];
    const usageTypes: Product['usageType'][] = ['Retail Only', 'Professional Use Only', 'Dual Use', 'Consumable'];
    const products: Product[] = Array.from({ length: 150 }, (_, i) => {
      const cat = prodCats[i % prodCats.length];
      const br = branches[i % branches.length];
      const avail = i % 11 === 0 ? 3 : i % 23 === 0 ? 0 : randInt(12, 85);
      const min = 10;
      const cost = randInt(18, 95) * 1000;
      return {
        id: `prd-${pad(i + 1, 3)}`,
        refNumber: `PRD-${pad(i + 1)}`,
        branchId: br.id,
        sku: `Poeage-${pad(i + 1, 4)}`,
        name: `${brands[i % brands.length]} ${cat.replace(' Products', '')} ${i + 1}`,
        brand: brands[i % brands.length],
        category: cat,
        usageType: usageTypes[i % usageTypes.length],
        unit: cat.includes('Disposable') ? 'Pack' : 'Bottle',
        availableStock: avail,
        minStock: min,
        costPricePaise: cost,
        retailPricePaise: Math.round(cost * 1.65),
        earliestExpiry: dISO(i % 13 === 0 ? -10 : i % 9 === 0 ? 22 : randInt(90, 420)),
        batchTracked: true,
        status: avail === 0 ? 'Out of Stock' : avail < min ? 'Low Stock' : 'In Stock',
        createdAt: ts(-180),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      };
    });
    await db.products.bulkAdd(products);

    // 26. SUPPLIERS (25)
    const suppliers: Supplier[] = Array.from({ length: 25 }, (_, i) => ({
      id: `sup-${pad(i + 1, 3)}`,
      refNumber: `SUP-${pad(i + 1)}`,
      branchId: 'all',
      name: `${brands[i % brands.length]} Distribution ${i + 1}`,
      categories: [prodCats[i % prodCats.length]],
      contactPerson: fullName(400 + i),
      phoneMasked: `******${pad(7000 + i * 13, 4)}`,
      email: `supplier${i + 1}@example.com`,
      city: branches[i % branches.length].city,
      paymentTerms: i % 2 === 0 ? 'Net 30 Days' : 'Net 15 Days',
      rating: Math.round((4.0 + rand() * 0.9) * 10) / 10,
      status: 'Active',
      createdAt: ts(-200),
      updatedAt: now,
      createdBy: sys,
      updatedBy: sys,
    }));
    await db.suppliers.bulkAdd(suppliers);

    const batches: ProductBatch[] = Array.from({ length: 200 }, (_, i) => {
      const p = products[i % products.length];
      const expOff = i % 16 === 0 ? -12 : i % 10 === 0 ? 20 : randInt(90, 360);
      return {
        id: `bat-${pad(i + 1, 3)}`,
        refNumber: `BTH-${pad(i + 1)}`,
        branchId: p.branchId,
        productId: p.id,
        batchNumber: `LOT-26-${pad(i + 1, 4)}`,
        supplierId: suppliers[i % suppliers.length].id,
        receiptDate: dISO(-randInt(15, 120)),
        expiryDate: dISO(expOff),
        receivedQty: 40,
        remainingQty: randInt(4, 38),
        unitCostPaise: p.costPricePaise,
        condition: i % 25 === 0 ? 'Quarantined' : 'Good',
        status: i % 25 === 0 ? 'Quarantined' : expOff < 0 ? 'Expired' : expOff < 30 ? 'Near Expiry' : 'Available',
        createdAt: ts(-60),
        updatedAt: now,
        createdBy: sys,
        updatedBy: sys,
      };
    });
    await db.productBatches.bulkAdd(batches);

    const stockMovements: StockMovement[] = Array.from({ length: 120 }, (_, i) => {
      const p = products[i % products.length];
      const delta = i % 3 === 0 ? 20 : -2;
      return {
        id: `smv-${pad(i + 1, 4)}`,
        refNumber: `MOV-${pad(i + 1)}`,
        branchId: p.branchId,
        productId: p.id,
        movementType: i % 3 === 0 ? 'Purchase Receipt' : i % 3 === 1 ? 'Service Consumption' : 'Retail Sale',
        qtyDelta: delta,
        balanceAfter: p.availableStock,
        date: dISO(-randInt(0, 40)),
        reference: `REF-${pad(i + 1)}`,
        status: 'Posted',
        createdAt: ts(-randInt(0, 40)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
    });
    await db.stockMovements.bulkAdd(stockMovements);

    const stockTransfers: StockTransfer[] = Array.from({ length: 18 }, (_, i) => {
      const p = products[i % products.length];
      const from = branches[i % branches.length];
      const to = branches[(i + 1) % branches.length];
      return {
        id: `trf-${pad(i + 1, 3)}`,
        refNumber: `TRF-2026-${pad(i + 1)}`,
        branchId: from.id,
        fromBranchId: from.id,
        toBranchId: to.id,
        productId: p.id,
        qty: 8,
        receivedQty: i < 10 ? 8 : 0,
        transferDate: dISO(-randInt(0, 15)),
        status: i < 10 ? 'Received' : i < 14 ? 'In Transit' : 'Approved',
        createdAt: ts(-randInt(0, 15)),
        updatedAt: now,
        createdBy: 'Revathi Suresh',
        updatedBy: 'Revathi Suresh',
      };
    });
    await db.stockTransfers.bulkAdd(stockTransfers);

    const consumptions: ProductConsumption[] = Array.from({ length: 100 }, (_, i) => {
      const p = products[i % products.length];
      const s = services[i % 20];
      return {
        id: `cns-${pad(i + 1, 3)}`,
        refNumber: `CNS-2026-${pad(i + 1)}`,
        branchId: p.branchId,
        serviceId: s.id,
        employeeId: employees[i % 20].id,
        productId: p.id,
        qty: 1,
        unitCostSnapshotPaise: p.costPricePaise,
        totalCostPaise: p.costPricePaise,
        date: dISO(-randInt(0, 30)),
        status: 'Posted',
        createdAt: ts(-randInt(0, 30)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
    });
    await db.productConsumption.bulkAdd(consumptions);

    // 27. PURCHASE ORDERS (45) & GOODS RECEIPTS (35)
    const purchaseOrders: PurchaseOrder[] = Array.from({ length: 45 }, (_, i) => {
      const p = products[i % products.length];
      const qty = 20;
      const tot = p.costPricePaise * qty;
      return {
        id: `po-${pad(i + 1, 3)}`,
        refNumber: `PO-2026-${pad(i + 1)}`,
        branchId: p.branchId,
        supplierId: suppliers[i % suppliers.length].id,
        orderDate: dISO(-randInt(2, 45)),
        expectedDelivery: dISO(randInt(-5, 14)),
        itemsCount: 1,
        totalAmountPaise: tot,
        lines: [{ productId: p.id, productName: p.name, qty, unitCostPaise: p.costPricePaise, receivedQty: i < 30 ? qty : 0 }],
        status: i < 25 ? 'Received' : i < 35 ? 'Approved' : 'Pending Approval',
        createdAt: ts(-randInt(2, 45)),
        updatedAt: now,
        createdBy: 'Revathi Suresh',
        updatedBy: 'Meenakshi Raj',
      };
    });
    await db.purchaseOrders.bulkAdd(purchaseOrders);

    const goodsReceipts: GoodsReceipt[] = Array.from({ length: 35 }, (_, i) => {
      const po = purchaseOrders[i];
      const line = po.lines[0];
      return {
        id: `grn-${pad(i + 1, 3)}`,
        refNumber: `GRN-2026-${pad(i + 1)}`,
        branchId: po.branchId,
        purchaseOrderId: po.id,
        supplierId: po.supplierId,
        productId: line.productId,
        orderedQty: line.qty,
        receivedQty: line.qty,
        acceptedQty: line.qty,
        rejectedQty: 0,
        batchNumber: `LOT-GRN-${pad(i + 1, 3)}`,
        expiryDate: dISO(240),
        unitCostPaise: line.unitCostPaise,
        receiptDate: dISO(-randInt(0, 25)),
        status: 'Accepted',
        createdAt: ts(-randInt(0, 25)),
        updatedAt: now,
        createdBy: 'Inventory Assistant',
        updatedBy: 'Inventory Assistant',
      };
    });
    await db.goodsReceipts.bulkAdd(goodsReceipts);

    // 28. MAINTENANCE TASKS (24)
    const maintTasks: MaintenanceTask[] = Array.from({ length: 24 }, (_, i) => ({
      id: `mnt-${pad(i + 1, 3)}`,
      refNumber: `MNT-2026-${pad(i + 1)}`,
      branchId: branches[i % branches.length].id,
      stationOrEquipment: i % 2 === 0 ? stations[i % stations.length].name : equipment[i % equipment.length].name,
      category: i % 3 === 0 ? 'Station Cleaning' : i % 3 === 1 ? 'Equipment Inspection' : 'Tool Cleaning Checklist',
      assignedEmployeeId: employees[i % 15].id,
      dueDate: dISO(randInt(-2, 14)),
      priority: i % 4 === 0 ? 'High' : 'Medium',
      status: i < 8 ? 'Completed' : i < 16 ? 'Scheduled' : 'In Progress',
      createdAt: ts(-5),
      updatedAt: now,
      createdBy: 'Meenakshi Raj',
      updatedBy: 'Meenakshi Raj',
    }));
    await db.maintenanceTasks.bulkAdd(maintTasks);

    // 29. EXPENSES (100), SUPPLIER BILLS (40), SUPPLIER PAYMENTS (35)
    const expCats = ['Shop Rent', 'Electricity', 'Water', 'Cleaning', 'Laundry', 'Marketing', 'Membership Campaign Costs', 'Equipment Maintenance', 'Office Expenses'];
    const expenses: Expense[] = Array.from({ length: 100 }, (_, i) => ({
      id: `exp-${pad(i + 1, 3)}`,
      refNumber: `EXP-2026-${pad(i + 1)}`,
      branchId: branches[i % branches.length].id,
      category: expCats[i % expCats.length],
      description: `${expCats[i % expCats.length]} — ${branches[i % branches.length].city} branch (demo)`,
      amountPaise: expCats[i % expCats.length] === 'Shop Rent' ? 4500000 : randInt(15, 180) * 10000,
      date: dISO(-randInt(0, 60)),
      paymentMethod: i % 2 === 0 ? 'Bank Transfer Recorded' : 'UPI Recorded',
      receiptRef: `RCP-EXP-${pad(i + 1)}`,
      status: i < 82 ? 'Approved' : 'Submitted',
      createdAt: ts(-randInt(0, 60)),
      updatedAt: now,
      createdBy: 'Accountant Demo',
      updatedBy: 'Meenakshi Raj',
    }));
    await db.expenses.bulkAdd(expenses);

    const supplierBills: SupplierBill[] = Array.from({ length: 40 }, (_, i) => {
      const po = purchaseOrders[i];
      const paid = i < 26 ? po.totalAmountPaise : i < 32 ? Math.round(po.totalAmountPaise * 0.5) : 0;
      const out = po.totalAmountPaise - paid;
      return {
        id: `sb-${pad(i + 1, 3)}`,
        refNumber: `SBL-2026-${pad(i + 1)}`,
        branchId: po.branchId,
        supplierId: po.supplierId,
        purchaseOrderId: po.id,
        billDate: po.orderDate,
        dueDate: dISO(i % 6 === 0 ? -5 : 20),
        totalPaise: po.totalAmountPaise,
        paidPaise: paid,
        outstandingPaise: out,
        status: out === 0 ? 'Paid' : paid > 0 ? 'Partially Paid' : i % 6 === 0 ? 'Overdue' : 'Unpaid',
        createdAt: po.createdAt,
        updatedAt: now,
        createdBy: 'Accountant Demo',
        updatedBy: 'Accountant Demo',
      };
    });
    await db.supplierBills.bulkAdd(supplierBills);

    const supplierPayments: SupplierPayment[] = Array.from({ length: 35 }, (_, i) => {
      const sb = supplierBills[i % supplierBills.length];
      return {
        id: `sp-${pad(i + 1, 3)}`,
        refNumber: `SPY-SUP-${pad(i + 1)}`,
        branchId: sb.branchId,
        supplierId: sb.supplierId,
        supplierBillId: sb.id,
        amountPaise: sb.paidPaise > 0 ? sb.paidPaise : Math.round(sb.totalPaise * 0.5),
        paymentDate: dISO(-randInt(1, 25)),
        method: 'Bank Transfer Recorded',
        txRef: `SUP-DEMO-${pad(1000 + i)}`,
        status: 'Recorded',
        createdAt: ts(-10),
        updatedAt: now,
        createdBy: 'Accountant Demo',
        updatedBy: 'Accountant Demo',
      };
    });
    await db.supplierPayments.bulkAdd(supplierPayments);

    // 30. DOCUMENTS (18) & NOTIFICATIONS (60)
    const docs: DocumentRecord[] = [
      { id: 'doc-1', refNumber: 'DOC-001', branchId: 'all', title: 'Membership Agreement Summary Template', category: 'Membership Agreement Summaries', version: 'v1.2', fileType: 'PDF', sizeKb: 184, description: 'Illustrative club membership terms and freeze policies.', status: 'Active', createdAt: ts(-40), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'doc-2', refNumber: 'DOC-002', branchId: 'br-erode', title: 'Erode Branch Weekly Roster', category: 'Employee Schedules', version: 'v2.0', fileType: 'Spreadsheet', sizeKb: 92, status: 'Active', createdAt: ts(-5), updatedAt: now, createdBy: 'Revathi Suresh', updatedBy: 'Revathi Suresh' },
      { id: 'doc-3', refNumber: 'DOC-003', branchId: 'all', title: 'Staff Commission Policy Guide', category: 'Commission Statements', version: 'v1.0', fileType: 'PDF', sizeKb: 142, status: 'Active', createdAt: ts(-60), updatedAt: now, createdBy: sys, updatedBy: sys },
      { id: 'doc-4', refNumber: 'DOC-004', branchId: 'br-cbe', title: 'Coimbatore Monthly Performance Summary', category: 'Business Reports', version: 'v1.1', fileType: 'PDF', sizeKb: 256, status: 'Active', createdAt: ts(-2), updatedAt: now, createdBy: sys, updatedBy: sys },
    ];
    await db.documents.bulkAdd(docs);

    const notifCats: NotificationItem['category'][] = [
      'Membership Expiry', 'Renewal Reminder', 'Pending Payment', 'Unused Credits',
      'Shift Conflict', 'Leave Approval', 'Commission Approval', 'Low Stock', 'Product Expiry', 'Maintenance',
    ];
    const notifications: NotificationItem[] = Array.from({ length: 60 }, (_, i) => {
      const cat = notifCats[i % notifCats.length];
      const br = branches[i % branches.length];
      return {
        id: `ntf-${pad(i + 1, 3)}`,
        refNumber: `NTF-${pad(i + 1)}`,
        branchId: br.id,
        title: `${cat} — ${br.city}`,
        message: `Local demo alert #${i + 1}: Review ${cat.toLowerCase()} items requiring attention.`,
        category: cat,
        priority: i % 3 === 0 ? 'High' : i % 3 === 1 ? 'Medium' : 'Low',
        read: i > 18,
        link: cat.includes('Membership') || cat.includes('Renewal') ? '/memberships/renewals' : cat.includes('Stock') || cat.includes('Expiry') ? '/inventory/products' : cat.includes('Leave') ? '/staff/leave' : '/dashboard',
        dedupeKey: `${cat}-${br.id}-${i}`,
        status: 'Active',
        createdAt: ts(-randInt(0, 7)),
        updatedAt: now,
        createdBy: 'System',
        updatedBy: 'System',
      };
    });
    await db.notifications.bulkAdd(notifications);

    // 31. SETTINGS & COUNTERS
    await db.settings.bulkPut([
      { key: SEED_VERSION_KEY, value: CURRENT_SEED_VERSION, updatedAt: now },
      { key: 'business_name', value: 'Poeage Salon Membership & Staff Management System', updatedAt: now },
      { key: 'currency', value: 'INR', updatedAt: now },
      { key: 'timezone', value: 'Asia/Kolkata', updatedAt: now },
      { key: 'tax_pct', value: '18', updatedAt: now },
      { key: 'renewal_reminder_days', value: '30', updatedAt: now },
      { key: 'default_freeze_limit', value: '30', updatedAt: now },
      { key: 'loyalty_earn_rate', value: '1', updatedAt: now },
    ]);

    await db.sequenceCounters.bulkPut([
      { prefix: 'CUS', nextValue: 181 },
      { prefix: 'MEM-2026', nextValue: 141 },
      { prefix: 'PLN', nextValue: 9 },
      { prefix: 'REN-2026', nextValue: 71 },
      { prefix: 'FRZ-2026', nextValue: 16 },
      { prefix: 'CHG-2026', nextValue: 16 },
      { prefix: 'CRD-2026', nextValue: 401 },
      { prefix: 'APT-2026', nextValue: 251 },
      { prefix: 'EMP', nextValue: 46 },
      { prefix: 'SHF-2026', nextValue: 201 },
      { prefix: 'ATT-2026', nextValue: 251 },
      { prefix: 'COM-2026', nextValue: 181 },
      { prefix: 'PRD', nextValue: 151 },
      { prefix: 'INV-2026', nextValue: 221 },
      { prefix: 'PAY-2026', nextValue: 211 },
      { prefix: 'RFD-2026', nextValue: 26 },
      { prefix: 'SUP', nextValue: 26 },
      { prefix: 'PO-2026', nextValue: 46 },
      { prefix: 'ACT-2026', nextValue: 1 },
    ]);
  });
}
