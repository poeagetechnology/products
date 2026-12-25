import { addDays, subDays, format } from 'date-fns';
import { db } from './db';
import {
  BRAND,
  CAMPAIGN_CATEGORIES,
  BENEFICIARY_CATEGORIES,
  DONOR_CATEGORIES,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  PROGRAM_CATEGORIES,
  TN_DISTRICTS,
  VOLUNTEER_CATEGORIES,
} from '@/constants/ngo';
import { amountInWordsINR, toPaise } from '@/utils/currency';
import { getFinancialYear, makeRef } from '@/utils/format';
import type {
  ActivityLog,
  AppSettings,
  AssistanceRecord,
  BankTransaction,
  Beneficiary,
  BeneficiaryApplication,
  BeneficiaryCase,
  Branch,
  Budget,
  Campaign,
  CSRPartner,
  CSRProject,
  CommunicationRecord,
  ComplianceRecord,
  Department,
  Distribution,
  DocumentBlob,
  DocumentRecord,
  Donation,
  DonationPledge,
  DonationReceipt,
  DonationRefund,
  Donor,
  DonorGroup,
  Employee,
  Expense,
  FieldActivity,
  FollowUp,
  Fund,
  FundAllocation,
  FundTransaction,
  Grant,
  Household,
  ImpactIndicator,
  ImpactMeasurement,
  InKindDonation,
  InventoryItem,
  JournalEntry,
  LedgerAccount,
  Meeting,
  Milestone,
  NgoEvent,
  Organization,
  Program,
  Project,
  PurchaseOrder,
  RecurringDonation,
  Reimbursement,
  Sponsorship,
  StockMovement,
  SuccessStory,
  Survey,
  SurveyResponse,
  Task,
  Vendor,
  Volunteer,
  VolunteerAssignment,
  VolunteerAttendance,
  VolunteerCertificate,
  VolunteerTraining,
  Warehouse,
} from '@/types/models';

// Deterministic Mulberry32 PRNG
function createRng(seed = 20261223) {
  let s = seed >>> 0;
  return () => {
    s += 0x6d2b79f5;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST_NAMES = [
  'Arjun', 'Kavitha', 'Senthil', 'Meenakshi', 'Karthik', 'Priya', 'Murugan', 'Anitha',
  'Suresh', 'Lakshmi', 'Vijay', 'Divya', 'Rajesh', 'Revathi', 'Prakash', 'Deepa',
  'Balaji', 'Shanthi', 'Manoj', 'Nandhini', 'Sathish', 'Valli', 'Ramesh', 'Gayathri',
  'Naveen', 'Sangeetha', 'Ashok', 'Bhuvana', 'Dinesh', 'Jayanthi', 'Gokul', 'Hema',
  'Harish', 'Indira', 'Jegan', 'Kalaivani', 'Kumar', 'Madhavi', 'Mohan', 'Nirmala',
  'Palanisamy', 'Padma', 'Saravanan', 'Radha', 'Selvam', 'Rekha', 'Siva', 'Uma',
  'Thirumalai', 'Vasanthi', 'Velmurugan', 'Yamuna', 'Aravind', 'Chitra', 'Ganesh', 'Devi',
];

const LAST_NAMES = [
  'Subramanian', 'Natarajan', 'Ramasamy', 'Krishnamurthy', 'Venkatesan', 'Balasubramanian',
  'Sundaram', 'Shanmugam', 'Srinivasan', 'Govindaraj', 'Murugesan', 'Perumal',
  'Thangavel', 'Palaniswami', 'Narayanan', 'Raghavan', 'Vijayan', 'Karthikeyan',
  'Chandran', 'Jayakumar', 'Rajendran', 'Arumugam', 'Viswanathan', 'Lakshmanan',
];

const CORPORATE_NAMES = [
  'Kaveri Textiles Pvt Ltd', 'Nilgiri Foods India', 'Kongu Engineering Works', 'Chola AgroTech Ltd',
  'Coimbatore Precision Tools', 'Marutham Dairy Co-op', 'Southern Green Energy', 'Erode Weavers Export',
  'Madurai Heritage Spices', 'Tiruppur Knitwear Corp', 'Salem Steel Fabricators', 'Pallava Logistics',
  'Vellore MedTech Solutions', 'Tamil Nadu Solar Grid', 'Coromandel Marine Exports', 'Surya Packaging Ltd',
  'Bharath Digital Systems', 'Kanyakumari Renewables', 'Anamalai Coffee Estates', 'Pothigai Biotech',
];

const VILLAGES = [
  'Annur', 'Mettupalayam', 'Sulur', 'Pollachi', 'Avinashi', 'Kangeyam', 'Sathyamangalam',
  'Bhavani', 'Attur', 'Mettur', 'Usilampatti', 'Melur', 'Periyakulam', 'Rasipuram',
  'Kulithalai', 'Manapparai', 'Palani', 'Ambasamudram', 'Harur', 'Hosur',
];

const SKILLS = [
  'Teaching', 'First Aid', 'Event Coordination', 'Community Outreach', 'Data Entry',
  'Counseling', 'Photography', 'Translation (Tamil/English)', 'Medical Support', 'Logistics',
  'Driving', 'Fundraising', 'Graphic Design', 'Tree Plantation', 'Child Care',
];

const INVENTORY_CATALOG = [
  { name: 'Rice Bag (25 kg)', category: 'Food Products', unit: 'Bag', val: 1350 },
  { name: 'Family Grocery Kit', category: 'Groceries', unit: 'Kit', val: 850 },
  { name: 'Primary School Kit', category: 'School Supplies', unit: 'Kit', val: 620 },
  { name: 'Student Notebook Bundle', category: 'Books', unit: 'Bundle', val: 280 },
  { name: 'Cotton Blanket', category: 'Blankets', unit: 'Piece', val: 420 },
  { name: 'First Aid Box', category: 'Medical Equipment', unit: 'Box', val: 750 },
  { name: 'Hygiene Essentials Pack', category: 'Other Supplies', unit: 'Pack', val: 310 },
  { name: 'Water Purification Tablets', category: 'Medicines', unit: 'Strip', val: 140 },
  { name: 'School Uniform Set', category: 'Clothing', unit: 'Set', val: 580 },
  { name: 'Solar Study Lamp', category: 'Other Supplies', unit: 'Unit', val: 490 },
  { name: 'Assistive Walking Cane', category: 'Assistive Devices', unit: 'Unit', val: 650 },
  { name: 'Wheelchair (Standard)', category: 'Assistive Devices', unit: 'Unit', val: 5400 },
  { name: 'Toor Dal (5 kg)', category: 'Groceries', unit: 'Pack', val: 680 },
  { name: 'Cooking Oil (2 L)', category: 'Food Products', unit: 'Can', val: 340 },
  { name: 'Children Storybook Set', category: 'Books', unit: 'Set', val: 350 },
  { name: 'Tarpaulin Relief Sheet', category: 'Other Supplies', unit: 'Sheet', val: 890 },
  { name: 'Women Winter Shawl', category: 'Clothing', unit: 'Piece', val: 320 },
  { name: 'Folding Study Desk', category: 'Furniture', unit: 'Unit', val: 1150 },
  { name: 'Pulse Oximeter', category: 'Medical Equipment', unit: 'Unit', val: 920 },
  { name: 'Mosquito Net (Double)', category: 'Other Supplies', unit: 'Unit', val: 390 },
];

export async function ensureSeeded(force = false): Promise<boolean> {
  const existingOrgs = await db.organizations.count();
  if (existingOrgs > 0 && !force) return false;

  if (force) {
    await db.transaction(
      'rw',
      db.tables,
      async () => {
        for (const t of db.tables) {
          await t.clear();
        }
      }
    );
  }

  const rng = createRng(20261223);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
  const now = new Date();
  const isoNow = now.toISOString();
  const daysAgo = (d: number) => format(subDays(now, d), 'yyyy-MM-dd');
  const daysFromNow = (d: number) => format(addDays(now, d), 'yyyy-MM-dd');
  const base = (id: string, ref: string, createdDaysAgo = 60, archived = false) => ({
    id,
    ref,
    createdAt: subDays(now, createdDaysAgo).toISOString(),
    updatedAt: isoNow,
    createdBy: 'emp-001',
    updatedBy: 'emp-001',
    archived,
    version: 1,
  });

  // 1. Organization
  const org: Organization = {
    ...base('org-001', 'ORG-001', 400),
    name: 'Nila Social Welfare Foundation',
    shortName: 'Poeage NGO Manager',
    orgType: 'Charitable Trust',
    tagline: BRAND.tagline,
    registrationRef: 'DEMO-TRUST-TN-2018-0421',
    panDemoRef: 'DEMO-PAN-0000X',
    reg12ABDemoRef: 'DEMO-12AB-REG-2024',
    reg80GDemoRef: 'DEMO-80G-REF-2024',
    csr1DemoRef: 'DEMO-CSR1-00984',
    fcraDemoRef: 'DEMO-FCRA-NA',
    email: 'contact@nilafoundation-demo.org',
    mobile: '+91 90000 10001',
    website: 'https://poeagetechnology.com',
    address: '42, Race Course Road, Near Thomas Park',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pinCode: '641018',
    authorizedSignatory: 'Dr. Kavitha Subramanian',
    signatoryDesignation: 'Managing Trustee',
    financialYear: 'FY 2026-27',
    receiptPrefix: 'POEAGE-RCP',
    receiptFooter: 'DEMONSTRATION RECEIPT — Not valid for official tax exemption or statutory filing.',
    logoUrl: BRAND.logoUrl,
  };

  // 2. Branches (5)
  const branchSpecs = [
    { name: 'Coimbatore HQ', code: 'CBE', district: 'Coimbatore', city: 'Coimbatore' },
    { name: 'Erode Regional Centre', code: 'ERD', district: 'Erode', city: 'Erode' },
    { name: 'Chennai Metro Hub', code: 'CHN', district: 'Chennai', city: 'Chennai' },
    { name: 'Madurai South Office', code: 'MDU', district: 'Madurai', city: 'Madurai' },
    { name: 'Salem Field Office', code: 'SLM', district: 'Salem', city: 'Salem' },
  ];
  const branches: Branch[] = branchSpecs.map((b, i) => ({
    ...base(`br-00${i + 1}`, `BR-00${i + 1}`, 350),
    name: b.name,
    code: b.code,
    district: b.district,
    city: b.city,
    address: `${12 + i * 14}, Gandhi Nagar Main Road, ${b.city}`,
    mobile: `+91 90000 2000${i + 1}`,
    email: `${b.code.toLowerCase()}@nilafoundation-demo.org`,
    managerId: `emp-${String(i + 1).padStart(3, '0')}`,
    status: 'Active',
  }));

  // 3. Departments (9)
  const deptNames = [
    'Administration', 'Finance', 'Fundraising', 'Program Operations', 'Field Operations',
    'Volunteer Management', 'Monitoring and Evaluation', 'Compliance', 'Communications',
  ];
  const departments: Department[] = deptNames.map((name, i) => ({
    ...base(`dept-${String(i + 1).padStart(3, '0')}`, makeRef('DEPT', i + 1, 3), 350),
    name,
    code: name.slice(0, 3).toUpperCase(),
    headEmployeeId: `emp-${String(i + 1).padStart(3, '0')}`,
    description: `${name} unit coordinating operations across Tamil Nadu branches.`,
    status: 'Active',
  }));

  // 4. Employees (30)
  const empRoles: Employee['roleId'][] = [
    'super_admin', 'executive_director', 'trustee', 'program_manager', 'fundraising_manager',
    'finance_manager', 'accountant', 'volunteer_coordinator', 'field_officer', 'case_manager',
    'csr_manager', 'grant_manager', 'inventory_manager', 'compliance_officer', 'me_officer',
  ];
  const employees: Employee[] = Array.from({ length: 30 }, (_, i) => {
    const id = `emp-${String(i + 1).padStart(3, '0')}`;
    const fname = FIRST_NAMES[i % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const roleId = empRoles[i % empRoles.length];
    return {
      ...base(id, makeRef('EMP', i + 1, 3), 300 - i),
      fullName: i === 0 ? 'Kavitha Subramanian' : `${fname} ${lname}`,
      designation: i === 0 ? 'Managing Trustee' : roleId.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
      departmentId: departments[i % departments.length].id,
      branchId: branches[i % branches.length].id,
      mobile: `+91 98400 ${String(10000 + i).slice(-5)}`,
      email: `${fname.toLowerCase()}.${i + 1}@nilafoundation-demo.org`,
      joiningDate: daysAgo(180 + i * 25),
      reportingManagerId: i === 0 ? undefined : 'emp-001',
      roleId,
      assignedProgramIds: [],
      workingHours: '09:30 AM - 06:00 PM',
      employmentType: i < 24 ? 'Full-Time' : i < 28 ? 'Part-Time' : 'Contract',
      status: i === 27 ? 'On Leave' : 'Active',
    };
  });

  // 5. Donor Groups (6)
  const donorGroups: DonorGroup[] = [
    { name: 'Monthly Impact Circle', criteria: 'Active monthly recurring donors' },
    { name: 'Corporate CSR Champions', criteria: 'Corporate partners above ₹1 Lakh' },
    { name: 'Education Patrons', criteria: 'Supporters of scholarships & schools' },
    { name: 'Emergency Relief Responders', criteria: 'Rapid disaster response donors' },
    { name: 'Community Well-Wishers', criteria: 'Local Tamil Nadu individual supporters' },
    { name: 'Major Trusts & Foundations', criteria: 'Institutional grant makers' },
  ].map((g, i) => ({
    ...base(`dgrp-${i + 1}`, makeRef('DGRP', i + 1, 3), 240),
    ...g,
    description: `${g.name} — ${g.criteria}.`,
    donorCount: 0,
  }));

  // 6. Funds (25)
  const fundTypes: Fund['type'][] = [
    'General Fund', 'Restricted Fund', 'Program Fund', 'Campaign Fund',
    'Grant Fund', 'CSR Fund', 'Emergency Relief Fund', 'Endowment Fund', 'Other Designated Fund',
  ];
  const funds: Fund[] = Array.from({ length: 25 }, (_, i) => ({
    ...base(`fund-${String(i + 1).padStart(3, '0')}`, makeRef('FND', i + 1, 3), 300),
    name:
      i === 0
        ? 'General Operations Fund'
        : i === 1
          ? 'Education Scholarship Restricted Fund'
          : i === 2
            ? 'Healthcare & Mobile Clinic Fund'
            : i === 3
              ? 'Zero Hunger Food Relief Fund'
              : i === 4
                ? 'Tamil Nadu Flood Response Fund'
                : `${PROGRAM_CATEGORIES[i % PROGRAM_CATEGORIES.length]} ${i % 2 === 0 ? 'Program' : 'Restricted'} Fund #${i + 1}`,
    type: i === 0 ? 'General Fund' : fundTypes[(i % (fundTypes.length - 1)) + 1],
    fundingSource: i % 3 === 0 ? 'Individual Donations' : i % 3 === 1 ? 'CSR Contributions' : 'Foundation Grants',
    openingBalancePaise: toPaise(randInt(150000, 1200000)),
    restrictions: i === 0 ? 'Unrestricted general purpose' : 'Designated strictly for assigned program activities',
    effectiveDate: daysAgo(365),
    managerId: employees[i % 6].id,
    status: i % 4 === 1 ? 'Restricted' : 'Active',
  }));

  // 7. Programs (12)
  const programTitles = [
    'Vidya Jyothi Education Support',
    'Aarogyam Community Healthcare',
    'Annadanam Zero Hunger Initiative',
    'Sakthi Women Empowerment',
    'Kaveri Rural Livelihoods',
    'Pasumai Green Tamil Nadu',
    'Thunai Senior Citizen Care',
    'Disha Disability Inclusion',
    'Yuvashakti Youth Employability',
    'Kalvi Digital Skill Labs',
    'Kavacham Disaster Response',
    'Gramam Clean Water & Sanitation',
  ];
  const programs: Program[] = programTitles.map((name, i) => ({
    ...base(`prog-${String(i + 1).padStart(3, '0')}`, makeRef('PRG', i + 1, 3), 320),
    name,
    category: PROGRAM_CATEGORIES[i % PROGRAM_CATEGORIES.length],
    description: `Comprehensive Tamil Nadu community initiative focused on ${PROGRAM_CATEGORIES[i % PROGRAM_CATEGORIES.length].toLowerCase()}.`,
    objectives: `Expand measurable community support and sustainable outcomes across priority districts.`,
    targetPopulation: 'Underserved households, students, and vulnerable community members',
    targetBeneficiaries: randInt(180, 950),
    districts: [TN_DISTRICTS[i % TN_DISTRICTS.length], TN_DISTRICTS[(i + 3) % TN_DISTRICTS.length]],
    startDate: daysAgo(280 + i * 10),
    managerId: employees[3 + (i % 5)].id,
    teamIds: [employees[i % 15].id, employees[(i + 4) % 15].id],
    approvedBudgetPaise: toPaise(randInt(800000, 3200000)),
    fundId: funds[i % funds.length].id,
    branchId: branches[i % branches.length].id,
    status: i === 10 ? 'Scheduled' : i === 11 ? 'Planning' : 'Active',
  }));

  // 8. Projects (30)
  const projects: Project[] = Array.from({ length: 30 }, (_, i) => {
    const prog = programs[i % programs.length];
    const statuses: Project['status'][] = [
      'In Progress', 'In Progress', 'In Progress', 'Planning', 'Delayed', 'Completed', 'Approved', 'On Hold',
    ];
    return {
      ...base(`proj-${String(i + 1).padStart(3, '0')}`, makeRef('PRJ', i + 1, 3), 240 - i * 3),
      name: `${prog.category.split(' ')[0]} Outreach — ${TN_DISTRICTS[i % TN_DISTRICTS.length]} Phase ${(i % 3) + 1}`,
      programId: prog.id,
      description: `Targeted field execution project under ${prog.name}.`,
      objectives: `Deliver planned outputs to target households in ${TN_DISTRICTS[i % TN_DISTRICTS.length]}.`,
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      village: VILLAGES[i % VILLAGES.length],
      startDate: daysAgo(randInt(30, 220)),
      targetCompletionDate: daysFromNow(randInt(-10, 180)),
      managerId: employees[(i + 3) % 12].id,
      assignedEmployeeIds: [employees[i % 15].id, employees[(i + 5) % 15].id],
      assignedVolunteerIds: [],
      fundId: prog.fundId,
      approvedBudgetPaise: toPaise(randInt(250000, 950000)),
      targetBeneficiaries: randInt(40, 220),
      priority: i % 5 === 0 ? 'Critical' : i % 3 === 0 ? 'High' : 'Medium',
      branchId: branches[i % branches.length].id,
      status: statuses[i % statuses.length],
    };
  });

  // 9. Milestones (60)
  const milestones: Milestone[] = projects.flatMap((proj, pi) =>
    ['Needs Assessment', 'Resource Mobilization', 'Field Execution', 'Review & Reporting'].map((label, mi) => {
      const done = proj.status === 'Completed' || (mi < 2 && proj.status === 'In Progress');
      return {
        ...base(`ms-${pi * 4 + mi + 1}`, makeRef('MLS', pi * 4 + mi + 1, 3), 120),
        projectId: proj.id,
        title: `${label} — ${proj.ref}`,
        dueDate: done ? daysAgo(randInt(5, 45)) : daysFromNow(randInt(10, 90)),
        weight: 25,
        completed: done,
        completedDate: done ? daysAgo(randInt(2, 40)) : undefined,
        status: done ? 'Completed' : proj.status === 'Delayed' && mi === 2 ? 'Delayed' : 'In Progress',
      };
    })
  );

  // 10. Campaigns (15)
  const campaignTitles = [
    'Back to School 2026 Kits Drive', 'Coimbatore Free Eye Camp Fund', 'One Meal a Day — Erode',
    'Women Tailoring Micro-Grant', 'Monsoon Flood Relief Appeal', 'Solar Lamps for Rural Homes',
    'Senior Nutrition Monthly Drive', 'Clean Drinking Water Wells', 'Youth Coding Bootcamp Fund',
    'Maternal Care Support Drive', 'Green Canopy 10,000 Trees', 'Assistive Mobility Devices',
    'Rural Library Establishment', 'Disaster Preparedness Reserve', 'Community Health Van Expansion',
  ];
  const campaigns: Campaign[] = campaignTitles.map((name, i) => ({
    ...base(`camp-${String(i + 1).padStart(3, '0')}`, makeRef('CMP', i + 1, 3), 200),
    name,
    category: CAMPAIGN_CATEGORIES[i % CAMPAIGN_CATEGORIES.length],
    description: `Dedicated fundraising drive supporting ${name} across Tamil Nadu.`,
    objectives: `Mobilize transparent community funding with measurable impact reporting.`,
    targetAmountPaise: toPaise(randInt(400000, 2500000)),
    startDate: daysAgo(randInt(20, 180)),
    endDate: i === 12 ? daysAgo(15) : daysFromNow(randInt(15, 140)),
    targetBeneficiaries: randInt(80, 600),
    geographicArea: `${TN_DISTRICTS[i % TN_DISTRICTS.length]} & Surrounding Blocks`,
    district: TN_DISTRICTS[i % TN_DISTRICTS.length],
    managerId: employees[4 + (i % 4)].id,
    programId: programs[i % programs.length].id,
    fundId: funds[i % funds.length].id,
    branchId: branches[i % branches.length].id,
    status: i === 12 ? 'Completed' : i === 13 ? 'Scheduled' : i === 14 ? 'Paused' : 'Active',
  }));

  // 11. Donors (200)
  const donors: Donor[] = Array.from({ length: 200 }, (_, i) => {
    const isCorp = i % 7 === 0;
    const isAnon = i % 25 === 24;
    const fname = pick(FIRST_NAMES);
    const lname = pick(LAST_NAMES);
    const corpName = CORPORATE_NAMES[i % CORPORATE_NAMES.length];
    const name = isAnon
      ? `Anonymous Well-Wisher ${i + 1}`
      : isCorp
        ? corpName
        : `${fname} ${lname}`;
    const grp = isCorp ? donorGroups[1] : donorGroups[i % donorGroups.length];
    grp.donorCount += 1;
    const statuses: Donor['status'][] = ['Active', 'Active', 'Active', 'Recurring', 'New', 'Inactive'];
    return {
      ...base(`dnr-${String(i + 1).padStart(4, '0')}`, makeRef('DNR', i + 1, 4), randInt(10, 350)),
      name,
      organizationName: isCorp ? corpName : undefined,
      category: isAnon
        ? 'Anonymous Donor'
        : isCorp
          ? 'Corporate'
          : i % 11 === 0
            ? 'Foundation'
            : i % 9 === 0
              ? 'Charitable Trust'
              : pick(DONOR_CATEGORIES),
      contactPerson: isCorp ? `${fname} ${lname}` : undefined,
      profession: isCorp ? 'Corporate Partner' : pick(['Engineer', 'Doctor', 'Teacher', 'Business Owner', 'Consultant', 'Retired Officer']),
      joiningDate: daysAgo(randInt(15, 700)),
      source: pick(['Website Demo', 'Referral', 'Community Event', 'CSR Outreach', 'Social Media', 'Walk-In']),
      mobile: `+91 9842${String(100000 + i).slice(-6)}`,
      email: isAnon ? `anon.${i + 1}@demo.invalid` : `donor.${i + 1}@example-ngo-demo.org`,
      address: `${randInt(1, 240)}, Cross Cut Road`,
      city: TN_DISTRICTS[i % TN_DISTRICTS.length],
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      state: 'Tamil Nadu',
      pinCode: `64${String(1001 + (i % 89)).slice(-4)}`,
      country: 'India',
      preferredProgramId: programs[i % programs.length].id,
      preferredCampaignId: campaigns[i % campaigns.length].id,
      donationFrequency: i % 5 === 0 ? 'Monthly' : i % 4 === 0 ? 'Quarterly' : 'One-Time',
      communicationPreference: pick(['Email', 'WhatsApp', 'Phone', 'Email']),
      anonymousPreference: isAnon,
      marketingConsent: !isAnon && rng() > 0.2,
      acknowledgementPreference: 'Email PDF',
      relationshipManagerId: employees[4 + (i % 6)].id,
      followUpDate: i % 6 === 0 ? daysFromNow(randInt(-5, 25)) : undefined,
      tags: isCorp ? ['CSR', 'Major Donor'] : i % 5 === 0 ? ['Recurring', 'Loyal'] : ['General'],
      groupId: grp.id,
      notes: 'Synthetic demonstration donor record.',
      status: i === 198 ? 'Archived' : statuses[i % statuses.length],
    };
  });

  // 12. Donations (500), Receipts, Refunds, FundTransactions
  const donations: Donation[] = [];
  const donationReceipts: DonationReceipt[] = [];
  const donationRefunds: DonationRefund[] = [];
  const fundTransactions: FundTransaction[] = [];
  let rcpSeq = 1;

  for (let i = 0; i < 500; i++) {
    const donor = donors[i % donors.length];
    const camp = i % 3 === 0 ? undefined : campaigns[i % campaigns.length];
    const prog = camp ? programs.find((p) => p.id === camp.programId) : programs[i % programs.length];
    const fundId = camp?.fundId ?? prog?.fundId ?? funds[i % funds.length].id;
    const dAgo = randInt(1, 355);
    const dDate = daysAgo(dAgo);
    const fy = getFinancialYear(dDate);
    const isCorp = donor.category === 'Corporate' || donor.category === 'Foundation';
    const amountRupees = isCorp
      ? randInt(25, 250) * 1000
      : randInt(1, 45) * 500;
    const amountPaise = toPaise(amountRupees);
    const statusRoll = rng();
    const status: Donation['status'] =
      statusRoll < 0.84
        ? 'Confirmed'
        : statusRoll < 0.91
          ? 'Pending Confirmation'
          : statusRoll < 0.95
            ? 'Cancelled'
            : statusRoll < 0.98
              ? 'Refunded'
              : 'Failed';
    const id = `don-${String(i + 1).padStart(4, '0')}`;
    const ref = makeRef('DON', i + 1, 4);
    const pm = pick(PAYMENT_METHODS);
    let receiptId: string | undefined;
    let receiptStatus: Donation['receiptStatus'] = 'None';

    if (status === 'Confirmed' || status === 'Refunded') {
      receiptId = `rcp-${String(rcpSeq).padStart(4, '0')}`;
      const rNum = `POEAGE-RCP/${fy.replace('FY ', '')}/${String(rcpSeq).padStart(4, '0')}`;
      receiptStatus = status === 'Refunded' ? 'Cancelled' : 'Issued';
      donationReceipts.push({
        ...base(receiptId, rNum, dAgo),
        receiptNumber: rNum,
        donationId: id,
        donorId: donor.id,
        donorNameSnapshot: donor.anonymousPreference ? 'Anonymous Donor' : donor.name,
        donorAddressSnapshot: `${donor.city}, ${donor.district}, ${donor.state}`,
        donationDate: dDate,
        amountPaise,
        amountInWords: amountInWordsINR(amountPaise),
        purpose: camp ? `Campaign: ${camp.name}` : `Program: ${prog?.name ?? 'General Welfare'}`,
        paymentMethod: pm,
        transactionRef: `TXN-${20260000 + i}`,
        financialYear: fy,
        issuedDate: dDate,
        authorizedSignatory: org.authorizedSignatory,
        orgNameSnapshot: org.name,
        orgAddressSnapshot: `${org.address}, ${org.city}, ${org.state} - ${org.pinCode}`,
        orgRegSnapshot: org.registrationRef,
        status: receiptStatus,
        reissueCount: 0,
      });
      rcpSeq++;

      fundTransactions.push({
        ...base(`ftx-d-${i + 1}`, makeRef('FTX', i + 1, 4), dAgo),
        fundId,
        date: dDate,
        type: 'Receipt',
        amountPaise,
        sourceRefType: 'donation',
        sourceRefId: id,
        description: `Confirmed donation ${ref} from ${donor.anonymousPreference ? 'Anonymous' : donor.name}`,
      });
    }

    if (status === 'Refunded') {
      donationRefunds.push({
        ...base(`rfd-${donationRefunds.length + 1}`, makeRef('RFD', donationRefunds.length + 1, 3), Math.max(1, dAgo - 3)),
        donationId: id,
        donorId: donor.id,
        fundId,
        amountPaise,
        refundDate: daysAgo(Math.max(1, dAgo - 3)),
        reason: 'Duplicate entry / donor requested reversal (Demo)',
        paymentMethod: pm,
        refundRef: `REF-TXN-${i + 1}`,
        approvedBy: 'emp-006',
        status: 'Completed',
      });
      fundTransactions.push({
        ...base(`ftx-r-${i + 1}`, makeRef('FRF', i + 1, 4), Math.max(1, dAgo - 3)),
        fundId,
        date: daysAgo(Math.max(1, dAgo - 3)),
        type: 'Refund',
        amountPaise,
        sourceRefType: 'refund',
        sourceRefId: id,
        description: `Refund reversal for donation ${ref}`,
      });
    }

    donations.push({
      ...base(id, ref, dAgo),
      donorId: donor.id,
      donationDate: dDate,
      financialYear: fy,
      amountPaise,
      currency: 'INR',
      type: donor.anonymousPreference
        ? 'Anonymous Donation'
        : isCorp
          ? 'Corporate Donation'
          : camp
            ? 'Campaign Donation'
            : 'General Donation',
      campaignId: camp?.id,
      programId: prog?.id,
      fundId,
      purpose: camp ? camp.name : prog?.name ?? 'General Welfare',
      isRestricted: fundId !== 'fund-001',
      paymentMethod: pm,
      transactionRef: `TXN-${20260000 + i}`,
      anonymous: donor.anonymousPreference,
      acknowledgementPreference: donor.acknowledgementPreference,
      status,
      receiptId,
      receiptStatus,
      branchId: branches[i % branches.length].id,
      notes: 'Demonstration transaction record.',
    });
  }

  // 13. Recurring Donations (40)
  const recurringDonations: RecurringDonation[] = Array.from({ length: 40 }, (_, i) => {
    const donor = donors[i * 4];
    const freq: RecurringDonation['frequency'] = i % 4 === 0 ? 'Quarterly' : i % 6 === 0 ? 'Annual' : 'Monthly';
    return {
      ...base(`rec-${String(i + 1).padStart(3, '0')}`, makeRef('REC', i + 1, 3), 180),
      donorId: donor.id,
      amountPaise: toPaise(randInt(1, 20) * 500),
      frequency: freq,
      startDate: daysAgo(randInt(60, 300)),
      nextExpectedDate: daysFromNow(randInt(-10, 45)),
      paymentMethod: i % 2 === 0 ? 'UPI' : 'Bank Transfer',
      campaignId: campaigns[i % campaigns.length].id,
      fundId: funds[i % funds.length].id,
      programId: programs[i % programs.length].id,
      status: i % 9 === 0 ? 'Paused' : i % 13 === 0 ? 'Cancelled' : 'Active',
      instalmentsGenerated: [daysAgo(30)],
      missedCount: i % 7 === 0 ? 1 : 0,
    };
  });

  // 14. Pledges (35)
  const donationPledges: DonationPledge[] = Array.from({ length: 35 }, (_, i) => {
    const pledged = toPaise(randInt(10, 100) * 1000);
    const statuses: DonationPledge['status'][] = ['Open', 'Partially Fulfilled', 'Fulfilled', 'Overdue', 'Cancelled'];
    const status = statuses[i % statuses.length];
    const fulfilled = status === 'Fulfilled' ? pledged : status === 'Partially Fulfilled' ? Math.round(pledged * 0.45) : 0;
    return {
      ...base(`plg-${String(i + 1).padStart(3, '0')}`, makeRef('PLG', i + 1, 3), 90),
      donorId: donors[(i * 5) % donors.length].id,
      pledgedAmountPaise: pledged,
      fulfilledAmountPaise: fulfilled,
      pledgeDate: daysAgo(randInt(10, 120)),
      expectedPaymentDate: status === 'Overdue' ? daysAgo(randInt(5, 30)) : daysFromNow(randInt(10, 90)),
      campaignId: campaigns[i % campaigns.length].id,
      fundId: funds[i % funds.length].id,
      assignedEmployeeId: employees[4 + (i % 4)].id,
      status,
      linkedDonationIds: [],
      notes: 'Simulated pledge commitment.',
    };
  });

  // 15. Households (120)
  const households: Household[] = Array.from({ length: 120 }, (_, i) => ({
    ...base(`hh-${String(i + 1).padStart(3, '0')}`, makeRef('HH', i + 1, 3), 220),
    headName: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 2) % LAST_NAMES.length]}`,
    memberCount: randInt(2, 7),
    village: VILLAGES[i % VILLAGES.length],
    district: TN_DISTRICTS[i % TN_DISTRICTS.length],
    state: 'Tamil Nadu',
    pinCode: `64${String(1100 + i).slice(-4)}`,
    incomeBracket: pick(['Below ₹60,000/yr', '₹60,000 - ₹1,20,000/yr', '₹1,20,000 - ₹2,40,000/yr']),
    housingType: pick(['Tiled Roof', 'Concrete Small', 'Rented Room', 'Temporary Shelter']),
    primaryNeed: pick(['Education Support', 'Food Security', 'Healthcare', 'Livelihood Training']),
  }));

  // 16. Beneficiaries (300)
  const beneficiaries: Beneficiary[] = Array.from({ length: 300 }, (_, i) => {
    const id = `ben-${String(i + 1).padStart(4, '0')}`;
    const fname = FIRST_NAMES[(i * 3) % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 5) % LAST_NAMES.length];
    const statuses: Beneficiary['status'][] = [
      'Active', 'Active', 'Active', 'Approved', 'Under Review', 'Application Received',
      'Waitlisted', 'Completed', 'Additional Information Required',
    ];
    return {
      ...base(id, makeRef('BEN', i + 1, 4), randInt(10, 290)),
      name: `${fname} ${lname}`,
      anonymizedCode: `TN-B-${String(i + 1).padStart(4, '0')}`,
      ageGroup: pick(['0-5', '6-12', '13-17', '18-25', '26-40', '41-60', '60+']),
      gender: pick(['Female', 'Male', 'Prefer not to say']),
      householdId: households[i % households.length].id,
      category: BENEFICIARY_CATEGORIES[i % BENEFICIARY_CATEGORIES.length],
      occupation: pick(['Student', 'Daily Wage Worker', 'Homemaker', 'Weaver', 'Small Farmer', 'Unemployed']),
      educationLevel: pick(['Primary', 'Secondary', 'Higher Secondary', 'Graduate', 'Vocational']),
      village: VILLAGES[i % VILLAGES.length],
      town: TN_DISTRICTS[i % TN_DISTRICTS.length],
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      state: 'Tamil Nadu',
      pinCode: `64${String(1001 + (i % 90)).slice(-4)}`,
      requestedAssistance: pick(['School Scholarship', 'Monthly Food Kit', 'Medical Aid', 'Skill Training', 'Assistive Device']),
      programId: programs[i % programs.length].id,
      referralSource: pick(['Field Officer', 'Community Leader', 'Self Referral', 'Hospital Desk', 'School Principal']),
      priority: i % 8 === 0 ? 'Urgent' : i % 3 === 0 ? 'High' : 'Medium',
      applicationDate: daysAgo(randInt(15, 280)),
      caseManagerId: employees[9 + (i % 4)].id,
      branchId: branches[i % branches.length].id,
      dataConsent: true,
      contactConsent: rng() > 0.1,
      publicationConsent: false,
      consentDate: daysAgo(randInt(15, 280)),
      reviewNotes: 'Fictional beneficiary record with privacy controls enabled.',
      status: statuses[i % statuses.length],
    };
  });

  // 17. Sponsorships (20)
  const sponsorships: Sponsorship[] = Array.from({ length: 20 }, (_, i) => {
    const ben = beneficiaries[i];
    return {
      ...base(`spn-${String(i + 1).padStart(3, '0')}`, makeRef('SPN', i + 1, 3), 200),
      sponsorDonorId: donors[i * 3].id,
      beneficiaryRefLabel: ben.anonymizedCode,
      beneficiaryId: ben.id,
      programId: programs[i % programs.length].id,
      fundId: funds[1].id,
      category: pick(['Child Education', 'Student Scholarship', 'Healthcare Assistance', 'Elderly Care', 'Family Support']),
      startDate: daysAgo(randInt(60, 300)),
      agreedAmountPaise: toPaise(randInt(15, 60) * 500),
      frequency: i % 2 === 0 ? 'Monthly' : 'Quarterly',
      totalReceivedPaise: toPaise(randInt(20, 120) * 500),
      coordinatorId: employees[4].id,
      reviewDate: daysFromNow(randInt(15, 120)),
      status: i % 7 === 0 ? 'Renewal Due' : 'Active',
    };
  });

  // 18. Beneficiary Applications (80)
  const beneficiaryApplications: BeneficiaryApplication[] = Array.from({ length: 80 }, (_, i) => {
    const stages: BeneficiaryApplication['stage'][] = [
      'Submitted', 'Initial Screening', 'Document Review', 'Field Verification', 'Human Review', 'Approved', 'Waitlisted', 'Rejected',
    ];
    const stage = stages[i % stages.length];
    return {
      ...base(`app-${String(i + 1).padStart(3, '0')}`, makeRef('APP', i + 1, 3), 100),
      beneficiaryId: beneficiaries[i].id,
      programId: beneficiaries[i].programId,
      requestedAssistance: beneficiaries[i].requestedAssistance,
      applicationDate: daysAgo(randInt(2, 95)),
      stage,
      eligibilityChecklist: [
        { label: 'Consent recorded', checked: true },
        { label: 'Household income noted (demo)', checked: stage !== 'Submitted' },
        { label: 'Program criteria matched', checked: ['Human Review', 'Approved'].includes(stage) },
        { label: 'Field verification record', checked: ['Human Review', 'Approved'].includes(stage) },
      ],
      reviewerId: employees[9 + (i % 4)].id,
      priority: beneficiaries[i].priority,
      reviewDeadline: daysFromNow(randInt(-5, 30)),
      decision: stage === 'Approved' ? 'Approved' : stage === 'Waitlisted' ? 'Waitlisted' : stage === 'Rejected' ? 'Rejected' : undefined,
      decisionReason: stage === 'Approved' ? 'Verified need & program alignment.' : undefined,
    };
  });

  // 19. Beneficiary Cases (60)
  const beneficiaryCases: BeneficiaryCase[] = Array.from({ length: 60 }, (_, i) => {
    const statuses: BeneficiaryCase['status'][] = [
      'Open', 'Assessment', 'Assistance Planned', 'In Progress', 'Follow-up Required', 'Resolved', 'Closed',
    ];
    return {
      ...base(`case-${String(i + 1).padStart(3, '0')}`, makeRef('CAS', i + 1, 3), 130),
      beneficiaryId: beneficiaries[i * 2].id,
      caseWorkerId: employees[9 + (i % 4)].id,
      programId: beneficiaries[i * 2].programId,
      category: pick(['Education Assistance', 'Healthcare Assistance', 'Family Support', 'Food Assistance', 'Emergency Relief']),
      description: 'Coordinated welfare support and periodic follow-up plan (demo record).',
      identifiedNeeds: 'Timely resource access and quarterly progress review.',
      assistancePlan: 'Enroll in assigned program and schedule delivery checkpoints.',
      priority: beneficiaries[i * 2].priority,
      openedDate: daysAgo(randInt(10, 140)),
      targetCompletionDate: daysFromNow(randInt(10, 120)),
      reviewDate: daysFromNow(randInt(-3, 45)),
      status: statuses[i % statuses.length],
      notes: [
        { id: `cn-${i}-1`, date: daysAgo(14), author: employees[9].fullName, text: 'Initial intake review completed with household consent.' },
      ],
    };
  });

  // 20. Assistance Records (250)
  const assistanceRecords: AssistanceRecord[] = Array.from({ length: 250 }, (_, i) => {
    const amt = toPaise(randInt(1, 20) * 500);
    const statuses: AssistanceRecord['status'][] = ['Delivered', 'Delivered', 'Delivered', 'Approved', 'Scheduled', 'Requested', 'Partially Delivered'];
    return {
      ...base(`ast-${String(i + 1).padStart(4, '0')}`, makeRef('AST', i + 1, 4), 180),
      beneficiaryId: beneficiaries[i % beneficiaries.length].id,
      householdId: beneficiaries[i % beneficiaries.length].householdId,
      programId: beneficiaries[i % beneficiaries.length].programId,
      projectId: projects[i % projects.length].id,
      category: pick(['Educational Scholarship', 'School Supplies', 'Food Kits', 'Medical Assistance', 'Clothing', 'Financial Assistance', 'Skill Training', 'Assistive Devices']),
      description: 'Scheduled community welfare assistance delivery.',
      quantity: randInt(1, 4),
      approvedAmountPaise: amt,
      actualAmountPaise: i % 5 === 0 ? 0 : amt,
      fundId: funds[i % funds.length].id,
      deliveryDate: daysAgo(randInt(1, 175)),
      assignedOfficerId: employees[8 + (i % 5)].id,
      acknowledgementRef: `ACK-${1000 + i}`,
      status: statuses[i % statuses.length],
    };
  });

  // 21. Volunteers (150)
  const volunteers: Volunteer[] = Array.from({ length: 150 }, (_, i) => {
    const fname = FIRST_NAMES[(i * 2) % FIRST_NAMES.length];
    const lname = LAST_NAMES[(i * 7) % LAST_NAMES.length];
    const statuses: Volunteer['status'][] = ['Active', 'Active', 'Active', 'Approved', 'Applied', 'Under Review', 'Unavailable'];
    return {
      ...base(`vol-${String(i + 1).padStart(3, '0')}`, makeRef('VOL', i + 1, 3), 240),
      fullName: `${fname} ${lname}`,
      category: VOLUNTEER_CATEGORIES[i % VOLUNTEER_CATEGORIES.length],
      ageGroup: pick(['18-25', '26-35', '36-45', '46-60']),
      email: `volunteer.${i + 1}@example-ngo-demo.org`,
      mobile: `+91 9789${String(100000 + i).slice(-6)}`,
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      occupation: pick(['College Student', 'Software Engineer', 'Teacher', 'Nurse', 'Accountant', 'Entrepreneur']),
      education: pick(['UG Student', 'Graduate', 'Postgraduate', 'Diploma']),
      skills: [SKILLS[i % SKILLS.length], SKILLS[(i + 4) % SKILLS.length]],
      languages: ['Tamil', 'English'],
      preferredActivities: ['Community Outreach', 'Education Support'],
      preferredProgramIds: [programs[i % programs.length].id],
      availableDays: i % 2 === 0 ? ['Saturday', 'Sunday'] : ['Wednesday', 'Saturday', 'Sunday'],
      availableSlots: '09:00 AM - 02:00 PM',
      emergencyContact: 'Demo Contact Placeholder',
      joiningDate: daysAgo(randInt(15, 360)),
      coordinatorId: employees[7].id,
      branchId: branches[i % branches.length].id,
      trainingCompleted: i % 3 !== 0,
      consentStatus: true,
      status: statuses[i % statuses.length],
    };
  });

  // 22. Events (60)
  const eventCats: NgoEvent['category'][] = [
    'Fundraising Event', 'Food Distribution', 'Medical Awareness Camp', 'Education Workshop',
    'Blood Donation Awareness', 'Environmental Campaign', 'Tree Plantation', 'Volunteer Orientation',
    'Community Outreach', 'CSR Event', 'Charity Awareness Event',
  ];
  const events: NgoEvent[] = Array.from({ length: 60 }, (_, i) => {
    const isPast = i < 35;
    const d = isPast ? daysAgo(randInt(2, 160)) : daysFromNow(randInt(2, 95));
    return {
      ...base(`evt-${String(i + 1).padStart(3, '0')}`, makeRef('EVT', i + 1, 3), 160),
      title: `${eventCats[i % eventCats.length]} — ${TN_DISTRICTS[i % TN_DISTRICTS.length]}`,
      category: eventCats[i % eventCats.length],
      description: 'Community-driven event supporting NGO program objectives.',
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      startDate: d,
      endDate: d,
      startTime: '09:00',
      endTime: '14:00',
      venue: `Community Hall, ${TN_DISTRICTS[i % TN_DISTRICTS.length]}`,
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      organizerId: employees[3 + (i % 6)].id,
      expectedParticipants: randInt(50, 350),
      registeredParticipants: randInt(30, 280),
      volunteerRequired: randInt(8, 30),
      assignedVolunteerIds: [volunteers[i % volunteers.length].id, volunteers[(i + 5) % volunteers.length].id],
      budgetPaise: toPaise(randInt(15, 150) * 1000),
      branchId: branches[i % branches.length].id,
      status: isPast ? 'Completed' : i % 4 === 0 ? 'Registration Open' : 'Scheduled',
    };
  });

  // 23. Volunteer Assignments (200)
  const volunteerAssignments: VolunteerAssignment[] = Array.from({ length: 200 }, (_, i) => {
    const vol = volunteers[i % volunteers.length];
    const evt = events[i % events.length];
    return {
      ...base(`vas-${String(i + 1).padStart(3, '0')}`, makeRef('VAS', i + 1, 3), 120),
      volunteerId: vol.id,
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      eventId: evt.id,
      activity: `Support for ${evt.title}`,
      location: evt.venue,
      assignmentDate: evt.startDate,
      startTime: '09:00',
      endTime: '13:00',
      coordinatorId: employees[7].id,
      requiredSkills: [vol.skills[0]],
      status: i < 120 ? 'Completed' : i < 160 ? 'Accepted' : 'Assigned',
    };
  });

  // 24. Volunteer Attendance (400)
  const volunteerAttendance: VolunteerAttendance[] = Array.from({ length: 400 }, (_, i) => {
    const asg = volunteerAssignments[i % volunteerAssignments.length];
    const approved = i % 5 !== 0;
    const mins = 210 + (i % 4) * 30;
    return {
      ...base(`att-${String(i + 1).padStart(4, '0')}`, makeRef('ATT', i + 1, 4), 100),
      volunteerId: asg.volunteerId,
      assignmentId: asg.id,
      date: daysAgo(randInt(1, 150)),
      checkIn: '09:00',
      checkOut: `${String(13 + (i % 2)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
      breakMinutes: 30,
      totalMinutes: mins,
      status: approved ? 'Present' : 'Pending Approval',
      approved,
      approvedBy: approved ? employees[7].id : undefined,
    };
  });

  // 25. Volunteer Trainings (20)
  const trnCats: VolunteerTraining['category'][] = [
    'NGO Orientation', 'Field Safety', 'Community Engagement', 'Event Management',
    'First Aid Awareness', 'Child Safeguarding Awareness', 'Environmental Awareness', 'Role-Specific Training',
  ];
  const volunteerTrainings: VolunteerTraining[] = Array.from({ length: 20 }, (_, i) => ({
    ...base(`trn-${String(i + 1).padStart(3, '0')}`, makeRef('TRN', i + 1, 3), 180),
    title: `${trnCats[i % trnCats.length]} — Batch ${i + 1}`,
    category: trnCats[i % trnCats.length],
    trainer: employees[i % 10].fullName,
    date: i < 14 ? daysAgo(randInt(10, 180)) : daysFromNow(randInt(5, 60)),
    durationHours: randInt(2, 6),
    location: `${branches[i % branches.length].name}`,
    description: 'Interactive volunteer preparedness session.',
    participantIds: volunteers.slice(i * 4, i * 4 + 12).map((v) => v.id),
    completedIds: i < 14 ? volunteers.slice(i * 4, i * 4 + 10).map((v) => v.id) : [],
    status: i < 14 ? 'Completed' : 'Scheduled',
  }));

  // 26. Volunteer Certificates (50)
  const volunteerCertificates: VolunteerCertificate[] = Array.from({ length: 50 }, (_, i) => ({
    ...base(`crt-${String(i + 1).padStart(3, '0')}`, makeRef('CRT', i + 1, 3), 80),
    certificateNumber: `POEAGE-CERT/2026/${String(i + 1).padStart(4, '0')}`,
    volunteerId: volunteers[i].id,
    programId: programs[i % programs.length].id,
    activityTitle: `${programs[i % programs.length].name} Contribution`,
    approvedHours: randInt(12, 85),
    issueDate: daysAgo(randInt(5, 140)),
    authorizedSignatory: org.authorizedSignatory,
    status: i === 48 ? 'Revoked' : 'Issued',
  }));

  // 27. Field Activities (150)
  const fieldActivities: FieldActivity[] = Array.from({ length: 150 }, (_, i) => ({
    ...base(`fld-${String(i + 1).padStart(3, '0')}`, makeRef('FLD', i + 1, 3), 90),
    activityType: pick(['Beneficiary Assessment', 'Household Visit', 'Community Survey', 'Assistance Distribution', 'Program Monitoring', 'Awareness Activity']),
    programId: programs[i % programs.length].id,
    projectId: projects[i % projects.length].id,
    beneficiaryId: i % 2 === 0 ? beneficiaries[i].id : undefined,
    fieldOfficerId: employees[8 + (i % 4)].id,
    date: daysAgo(randInt(1, 140)),
    village: VILLAGES[i % VILLAGES.length],
    district: TN_DISTRICTS[i % TN_DISTRICTS.length],
    plannedActivity: 'Conduct scheduled field monitoring and household check-in.',
    observations: 'Community participation remains strong; follow-up documentation logged.',
    outcome: 'Verified progress against program plan.',
    followUpDate: i % 4 === 0 ? daysFromNow(randInt(3, 30)) : undefined,
    status: i % 4 === 0 ? 'Follow-up Required' : 'Completed',
  }));

  // 28. CSR Partners (15) & CSR Projects (20)
  const csrPartners: CSRPartner[] = Array.from({ length: 15 }, (_, i) => ({
    ...base(`csr-${String(i + 1).padStart(3, '0')}`, makeRef('CSR', i + 1, 3), 260),
    companyName: CORPORATE_NAMES[i],
    industry: pick(['Textiles', 'Manufacturing', 'IT Services', 'AgriTech', 'Renewable Energy', 'Healthcare']),
    contactPerson: `${FIRST_NAMES[i]} ${LAST_NAMES[i]}`,
    designation: 'Head of CSR & Sustainability',
    email: `csr@${CORPORATE_NAMES[i].toLowerCase().replace(/[^a-z]/g, '')}-demo.org`,
    mobile: `+91 98410 ${String(10000 + i).slice(-5)}`,
    address: `Industrial Estate, ${TN_DISTRICTS[i % TN_DISTRICTS.length]}, Tamil Nadu`,
    focusAreas: [PROGRAM_CATEGORIES[i % PROGRAM_CATEGORIES.length]],
    partnershipStartDate: daysAgo(randInt(90, 420)),
    annualCommitmentPaise: toPaise(randInt(5, 45) * 100000),
    relationshipManagerId: employees[10].id,
    status: i % 5 === 0 ? 'Renewal Due' : i % 6 === 0 ? 'Proposal Submitted' : 'Active',
  }));

  const csrProjects: CSRProject[] = Array.from({ length: 20 }, (_, i) => {
    const approved = toPaise(randInt(4, 30) * 100000);
    return {
      ...base(`csrp-${String(i + 1).padStart(3, '0')}`, makeRef('CSRP', i + 1, 3), 180),
      partnerId: csrPartners[i % csrPartners.length].id,
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      title: `${csrPartners[i % csrPartners.length].companyName.split(' ')[0]} — ${programs[i % programs.length].category}`,
      scope: 'Multi-quarter community development implementation with quarterly impact reporting.',
      approvedFundingPaise: approved,
      receivedFundingPaise: Math.round(approved * (0.4 + rng() * 0.55)),
      reportingSchedule: 'Quarterly',
      targetBeneficiaries: randInt(80, 400),
      managerId: employees[10].id,
      fundId: funds[i % funds.length].id,
      status: i % 4 === 0 ? 'Completed' : 'Active',
    };
  });

  // 29. Grants (15)
  const grants: Grant[] = Array.from({ length: 15 }, (_, i) => {
    const req = toPaise(randInt(5, 35) * 100000);
    const appr = i < 12 ? req : 0;
    const recv = i < 10 ? Math.round(appr * (0.5 + rng() * 0.5)) : 0;
    return {
      ...base(`grt-${String(i + 1).padStart(3, '0')}`, makeRef('GRT', i + 1, 3), 210),
      title: `${programs[i % programs.length].category} Grant ${2026}`,
      fundingOrg: `${pick(['Southern India', 'Kaveri Valley', 'National Youth', 'Global Health', 'Green Future'])} Foundation`,
      category: pick(['Foundation', 'Corporate Foundation', 'Institutional Donor', 'Community Organization']),
      applicationDate: daysAgo(randInt(40, 260)),
      requestedAmountPaise: req,
      approvedAmountPaise: appr,
      receivedAmountPaise: recv,
      purpose: `Restricted grant supporting ${programs[i % programs.length].name}.`,
      startDate: daysAgo(120),
      endDate: daysFromNow(randInt(30, 280)),
      reportingDeadline: daysFromNow(randInt(-5, 65)),
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      fundId: funds[i % funds.length].id,
      managerId: employees[11].id,
      restrictions: 'Eligible for direct program expenses and approved M&E activities only.',
      status: i < 8 ? 'Active' : i === 8 ? 'Reporting Due' : i === 9 ? 'Completed' : i < 12 ? 'Approved' : 'Under Review',
    };
  });

  // 30. Budgets (40) & Fund Allocations (30)
  const budgets: Budget[] = Array.from({ length: 40 }, (_, i) => {
    const planned = toPaise(randInt(2, 20) * 100000);
    return {
      ...base(`bdg-${String(i + 1).padStart(3, '0')}`, makeRef('BDG', i + 1, 3), 220),
      name: `${EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length]} Budget — ${programs[i % programs.length].ref}`,
      type: i === 0 ? 'Annual Organization Budget' : i % 3 === 0 ? 'Project Budget' : 'Program Budget',
      financialYear: 'FY 2026-27',
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      fundId: funds[i % funds.length].id,
      category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
      plannedAmountPaise: planned,
      approvedAmountPaise: planned,
      committedAmountPaise: Math.round(planned * 0.2),
      managerId: employees[5].id,
      status: i % 8 === 0 ? 'Draft' : 'Approved',
    };
  });

  const fundAllocations: FundAllocation[] = Array.from({ length: 30 }, (_, i) => ({
    ...base(`fal-${String(i + 1).padStart(3, '0')}`, makeRef('FAL', i + 1, 3), 150),
    fundId: funds[i % funds.length].id,
    programId: programs[i % programs.length].id,
    projectId: projects[i % projects.length].id,
    budgetId: budgets[i % budgets.length].id,
    amountPaise: toPaise(randInt(1, 8) * 100000),
    allocationDate: daysAgo(randInt(10, 140)),
    approvedBy: employees[5].id,
    purpose: `Allocation for ${programs[i % programs.length].name}`,
    status: i % 3 === 0 ? 'Utilized' : 'Approved',
  }));

  // 31. Vendors (25)
  const vendors: Vendor[] = Array.from({ length: 25 }, (_, i) => ({
    ...base(`vnd-${String(i + 1).padStart(3, '0')}`, makeRef('VND', i + 1, 3), 260),
    name: `${pick(['Kongu', 'Kaveri', 'Surya', 'Sri Murugan', 'Annam', 'Lakshmi', 'Vijaya'])} ${pick(['Traders', 'Supplies', 'Stationers', 'Foods', 'Logistics', 'Medicals'])} #${i + 1}`,
    contactPerson: `${FIRST_NAMES[i]} ${LAST_NAMES[i]}`,
    mobile: `+91 94430 ${String(10000 + i).slice(-5)}`,
    email: `vendor.${i + 1}@example-ngo-demo.org`,
    address: `Market Road, ${TN_DISTRICTS[i % TN_DISTRICTS.length]}`,
    category: pick(['Groceries & Food', 'Stationery & Books', 'Medical Supplies', 'Logistics', 'Printing & Media']),
    paymentTerms: pick(['Net 15', 'Net 30', 'Immediate']),
    status: 'Active',
  }));

  // 32. Expenses (200) & Reimbursements (50)
  const expenses: Expense[] = Array.from({ length: 200 }, (_, i) => {
    const dAgo = randInt(1, 340);
    const dDate = daysAgo(dAgo);
    const amt = toPaise(randInt(2, 95) * 500);
    const statuses: Expense['status'][] = ['Payment Recorded', 'Payment Recorded', 'Approved', 'Submitted', 'Under Review', 'Draft'];
    const status = statuses[i % statuses.length];
    const id = `exp-${String(i + 1).padStart(4, '0')}`;
    const fundId = funds[i % funds.length].id;

    if (status === 'Payment Recorded') {
      fundTransactions.push({
        ...base(`ftx-e-${i + 1}`, makeRef('FEX', i + 1, 4), dAgo),
        fundId,
        date: dDate,
        type: 'Expense',
        amountPaise: amt,
        sourceRefType: 'expense',
        sourceRefId: id,
        description: `Expense ${makeRef('EXP', i + 1, 4)} — ${EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length]}`,
      });
    }

    return {
      ...base(id, makeRef('EXP', i + 1, 4), dAgo),
      date: dDate,
      financialYear: getFinancialYear(dDate),
      category: EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length],
      description: `${EXPENSE_CATEGORIES[i % EXPENSE_CATEGORIES.length]} expenditure for ${programs[i % programs.length].name}`,
      amountPaise: amt,
      vendorId: vendors[i % vendors.length].id,
      paymentMethod: i % 2 === 0 ? 'Bank Transfer' : 'UPI',
      fundId,
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      campaignId: i % 3 === 0 ? campaigns[i % campaigns.length].id : undefined,
      budgetId: budgets[i % budgets.length].id,
      branchId: branches[i % branches.length].id,
      submittedById: employees[i % 15].id,
      approvedById: status === 'Payment Recorded' || status === 'Approved' ? employees[5].id : undefined,
      paymentRef: status === 'Payment Recorded' ? `UTR-${300000 + i}` : undefined,
      status,
    };
  });

  const reimbursements: Reimbursement[] = Array.from({ length: 50 }, (_, i) => {
    const claimed = toPaise(randInt(4, 65) * 100);
    const statuses: Reimbursement['status'][] = ['Paid', 'Approved', 'Under Review', 'Submitted', 'Rejected'];
    const status = statuses[i % statuses.length];
    return {
      ...base(`rmb-${String(i + 1).padStart(3, '0')}`, makeRef('RMB', i + 1, 3), 90),
      claimantType: i % 3 === 0 ? 'Volunteer' : 'Employee',
      claimantId: i % 3 === 0 ? volunteers[i].id : employees[i % employees.length].id,
      date: daysAgo(randInt(2, 90)),
      description: pick(['Field visit fuel & travel', 'Event refreshments', 'Printing materials', 'Emergency kit purchase']),
      claimedAmountPaise: claimed,
      approvedAmountPaise: status === 'Rejected' ? 0 : claimed,
      programId: programs[i % programs.length].id,
      fundId: funds[i % funds.length].id,
      status,
      paymentDate: status === 'Paid' ? daysAgo(randInt(1, 20)) : undefined,
      paymentRef: status === 'Paid' ? `RMB-UTR-${i + 1}` : undefined,
    };
  });

  // 33. Ledger Accounts (15), Journal Entries (40), Bank Transactions (40)
  const acctSpecs: Array<[string, string, LedgerAccount['category'], number]> = [
    ['1001', 'Cash in Hand', 'Assets', 85000],
    ['1002', 'HDFC Operating Bank (Demo)', 'Assets', 1420000],
    ['1003', 'SBI Restricted Fund Bank (Demo)', 'Assets', 2850000],
    ['1101', 'Advances & Receivables', 'Assets', 120000],
    ['2001', 'Vendor Payables', 'Liabilities', 165000],
    ['2002', 'Reimbursements Payable', 'Liabilities', 45000],
    ['3001', 'General Corpus Fund', 'Fund Balances', 1900000],
    ['3002', 'Restricted Program Funds', 'Fund Balances', 2365000],
    ['4001', 'Individual Donation Income', 'Income', 0],
    ['4002', 'Corporate & CSR Income', 'Income', 0],
    ['4003', 'Grant Income', 'Income', 0],
    ['5001', 'Beneficiary Assistance Expense', 'Expenses', 0],
    ['5002', 'Program & Field Operations', 'Expenses', 0],
    ['5003', 'Salaries & Administration', 'Expenses', 0],
    ['5004', 'Fundraising & Events', 'Expenses', 0],
  ];
  const ledgerAccounts: LedgerAccount[] = acctSpecs.map(([code, name, category, bal], i) => ({
    ...base(`acc-${code}`, code, 365),
    code,
    name,
    category,
    openingBalancePaise: toPaise(bal),
    isSystem: true,
  }));

  const journalEntries: JournalEntry[] = Array.from({ length: 40 }, (_, i) => {
    const isIncome = i % 2 === 0;
    const amt = toPaise(randInt(5, 120) * 1000);
    const dDate = daysAgo(randInt(1, 180));
    return {
      ...base(`jrn-${String(i + 1).padStart(3, '0')}`, makeRef('JRN', i + 1, 3), 180),
      voucherNumber: `JV/26-27/${String(i + 1).padStart(4, '0')}`,
      date: dDate,
      financialYear: getFinancialYear(dDate),
      fundId: funds[i % funds.length].id,
      narration: isIncome ? `Confirmed donation receipt posting #${i + 1}` : `Program expenditure posting #${i + 1}`,
      lines: isIncome
        ? [
            { accountId: 'acc-1002', debitPaise: amt, creditPaise: 0, memo: 'Bank receipt' },
            { accountId: i % 4 === 0 ? 'acc-4002' : 'acc-4001', debitPaise: 0, creditPaise: amt, memo: 'Donation income' },
          ]
        : [
            { accountId: i % 3 === 0 ? 'acc-5001' : 'acc-5002', debitPaise: amt, creditPaise: 0, memo: 'Expense booked' },
            { accountId: 'acc-1002', debitPaise: 0, creditPaise: amt, memo: 'Bank payment' },
          ],
      status: 'Posted',
    };
  });

  const bankTransactions: BankTransaction[] = Array.from({ length: 40 }, (_, i) => ({
    ...base(`bnk-${String(i + 1).padStart(3, '0')}`, makeRef('BNK', i + 1, 3), 120),
    date: daysAgo(randInt(1, 120)),
    description: i % 2 === 0 ? `NEFT Donation Credit ${i + 1}` : `Vendor Payout Debit ${i + 1}`,
    reference: `BNK-UTR-${88000 + i}`,
    type: i % 2 === 0 ? 'Credit' : 'Debit',
    amountPaise: toPaise(randInt(5, 120) * 1000),
    reconciled: i < 28,
    matchedJournalId: i < 28 ? journalEntries[i].id : undefined,
  }));

  // 34. Warehouses (4), Inventory Items (100), Stock Movements (300), In-Kind (60), POs (50), Distributions (80)
  const warehouses: Warehouse[] = [
    { name: 'Coimbatore Central Store', district: 'Coimbatore' },
    { name: 'Erode Relief Depot', district: 'Erode' },
    { name: 'Chennai North Warehouse', district: 'Chennai' },
    { name: 'Madurai South Hub', district: 'Madurai' },
  ].map((w, i) => ({
    ...base(`wh-00${i + 1}`, `WH-00${i + 1}`, 300),
    ...w,
    address: `Plot ${10 + i * 5}, Logistics Park, ${w.district}`,
    managerId: employees[12].id,
    capacityNotes: 'Standard dry storage & relief kit staging area',
    status: 'Active',
  }));

  const inventoryItems: InventoryItem[] = Array.from({ length: 100 }, (_, i) => {
    const tpl = INVENTORY_CATALOG[i % INVENTORY_CATALOG.length];
    const avail = i % 9 === 0 ? randInt(2, 12) : randInt(25, 280);
    return {
      ...base(`itm-${String(i + 1).padStart(3, '0')}`, makeRef('ITM', i + 1, 3), 200),
      itemCode: `SKU-${String(i + 1).padStart(4, '0')}`,
      name: i < 20 ? tpl.name : `${tpl.name} (${warehouses[i % warehouses.length].district.slice(0, 3)})`,
      category: tpl.category,
      unit: tpl.unit,
      warehouseId: warehouses[i % warehouses.length].id,
      availableStock: avail,
      reservedStock: randInt(0, Math.min(10, avail)),
      minimumStock: 20,
      unitValuePaise: toPaise(tpl.val),
      batchNumber: `B26-${String(i + 1).padStart(3, '0')}`,
      expiryDate: tpl.category === 'Medicines' || tpl.category === 'Food Products' || tpl.category === 'Groceries' ? daysFromNow(i % 12 === 0 ? 18 : randInt(60, 320)) : undefined,
      status: 'Active',
    };
  });

  const stockMovements: StockMovement[] = Array.from({ length: 300 }, (_, i) => {
    const item = inventoryItems[i % inventoryItems.length];
    const isIn = i % 2 === 0;
    return {
      ...base(`smv-${String(i + 1).padStart(4, '0')}`, makeRef('SMV', i + 1, 4), 150),
      itemId: item.id,
      warehouseId: item.warehouseId,
      date: daysAgo(randInt(1, 150)),
      type: isIn ? (i % 4 === 0 ? 'Donation Receipt' : 'Purchase Receipt') : 'Beneficiary Distribution',
      quantity: randInt(5, 45),
      direction: isIn ? 'IN' : 'OUT',
      notes: isIn ? 'Verified stock receipt' : 'Issued for community distribution',
    };
  });

  const inKindDonations: InKindDonation[] = Array.from({ length: 60 }, (_, i) => {
    const tpl = INVENTORY_CATALOG[i % INVENTORY_CATALOG.length];
    const qty = randInt(10, 120);
    return {
      ...base(`ink-${String(i + 1).padStart(3, '0')}`, makeRef('INK', i + 1, 3), 140),
      donorId: donors[i * 2].id,
      date: daysAgo(randInt(1, 150)),
      itemName: tpl.name,
      category: tpl.category,
      quantity: qty,
      unit: tpl.unit,
      condition: i % 5 === 0 ? 'Good' : 'New',
      batchNumber: `INK-B${i + 1}`,
      estimatedValuePaise: toPaise(qty * tpl.val),
      valuationBasis: 'Approximate market reference (non-cash)',
      warehouseId: warehouses[i % warehouses.length].id,
      programId: programs[i % programs.length].id,
      receivedById: employees[12].id,
      status: i % 4 === 0 ? 'Quality Reviewed' : 'Stocked',
    };
  });

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 50 }, (_, i) => {
    const tpl = INVENTORY_CATALOG[i % INVENTORY_CATALOG.length];
    const qty = randInt(20, 150);
    const unit = toPaise(tpl.val);
    const statuses: PurchaseOrder['status'][] = ['Received', 'Received', 'Ordered', 'Approved', 'Partially Received', 'Requested'];
    const st = statuses[i % statuses.length];
    return {
      ...base(`po-${String(i + 1).padStart(3, '0')}`, makeRef('PO', i + 1, 3), 120),
      poNumber: `PO/26-27/${String(i + 1).padStart(4, '0')}`,
      vendorId: vendors[i % vendors.length].id,
      programId: programs[i % programs.length].id,
      fundId: funds[i % funds.length].id,
      orderDate: daysAgo(randInt(5, 120)),
      expectedDeliveryDate: daysFromNow(randInt(-5, 30)),
      itemSummary: tpl.name,
      quantity: qty,
      unitCostPaise: unit,
      totalAmountPaise: qty * unit,
      receivedQuantity: st === 'Received' ? qty : st === 'Partially Received' ? Math.round(qty / 2) : 0,
      status: st,
    };
  });

  const distributions: Distribution[] = Array.from({ length: 80 }, (_, i) => {
    const benCount = randInt(15, 85);
    const qtyPer = randInt(1, 2);
    const planned = benCount * qtyPer;
    const done = i < 55;
    return {
      ...base(`dst-${String(i + 1).padStart(3, '0')}`, makeRef('DST', i + 1, 3), 130),
      type: pick(['Food Kit Distribution', 'School Kit Distribution', 'Clothing Distribution', 'Disaster Relief Distribution', 'Community Assistance']),
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      campaignId: campaigns[i % campaigns.length].id,
      date: done ? daysAgo(randInt(1, 130)) : daysFromNow(randInt(3, 40)),
      location: `${VILLAGES[i % VILLAGES.length]} Community Centre`,
      district: TN_DISTRICTS[i % TN_DISTRICTS.length],
      warehouseId: warehouses[i % warehouses.length].id,
      itemId: inventoryItems[i % inventoryItems.length].id,
      coordinatorId: employees[8].id,
      beneficiaryCount: benCount,
      quantityPerBeneficiary: qtyPer,
      totalPlannedQty: planned,
      deliveredQty: done ? planned : 0,
      status: done ? 'Completed' : i % 3 === 0 ? 'Stock Reserved' : 'Planned',
    };
  });

  // 35. Impact Indicators (50) & Measurements (150)
  const impactIndicators: ImpactIndicator[] = Array.from({ length: 50 }, (_, i) => {
    const target = randInt(100, 1000);
    const current = Math.round(target * (0.35 + rng() * 0.65));
    return {
      ...base(`ind-${String(i + 1).padStart(3, '0')}`, makeRef('IND', i + 1, 3), 200),
      name: `${pick(['Unique beneficiaries assisted', 'Students receiving kits', 'Food kits delivered', 'Workshops completed', 'Volunteer hours verified', 'Households supported'])} — ${programs[i % programs.length].category.split(' ')[0]}`,
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      category: pick(['Output', 'Outcome', 'Quantitative']),
      definition: 'Tracked strictly from verified program and assistance delivery records.',
      unit: pick(['Beneficiaries', 'Kits', 'Households', 'Hours', 'Sessions']),
      baselineValue: 0,
      targetValue: target,
      currentValue: current,
      frequency: i % 2 === 0 ? 'Monthly' : 'Quarterly',
      dataSource: 'Program Register & Verified Attendance',
      responsibleOfficerId: employees[14].id,
      measurementDate: daysAgo(randInt(2, 30)),
      status: current >= target * 0.9 ? 'Achieved' : current >= target * 0.6 ? 'On Track' : 'At Risk',
    };
  });

  const impactMeasurements: ImpactMeasurement[] = impactIndicators.flatMap((ind, ii) =>
    ['Q1 2026', 'Q2 2026', 'Q3 2026'].map((period, pi) => ({
      ...base(`im-${ii * 3 + pi + 1}`, makeRef('IM', ii * 3 + pi + 1, 3), 90 - pi * 25),
      indicatorId: ind.id,
      period,
      measuredValue: Math.round(ind.currentValue * ((pi + 1) / 3)),
      date: daysAgo(90 - pi * 25),
      countingMethod: 'Unique ID deduplicated count',
    }))
  );

  // 36. Surveys (10), Responses (200), Success Stories (20)
  const surveys: Survey[] = Array.from({ length: 10 }, (_, i) => ({
    ...base(`srv-${String(i + 1).padStart(3, '0')}`, makeRef('SRV', i + 1, 3), 160),
    title: `${programs[i % programs.length].name} Feedback Survey`,
    type: pick(['Beneficiary Needs Assessment', 'Community Feedback', 'Program Evaluation', 'Volunteer Feedback', 'Event Satisfaction']),
    programId: programs[i % programs.length].id,
    questionCount: randInt(6, 12),
    responseCount: 20,
    startDate: daysAgo(120),
    endDate: daysFromNow(30),
    status: i < 3 ? 'Closed' : 'Active',
  }));

  const surveyResponses: SurveyResponse[] = Array.from({ length: 200 }, (_, i) => ({
    ...base(`sr-${String(i + 1).padStart(3, '0')}`, makeRef('SR', i + 1, 3), 80),
    surveyId: surveys[i % surveys.length].id,
    date: daysAgo(randInt(1, 90)),
    rating: randInt(3, 5),
    summary: pick(['Very helpful support', 'Timely delivery and polite team', 'Clear communication', 'Good workshop structure']),
    anonymous: i % 2 === 0,
  }));

  const successStories: SuccessStory[] = Array.from({ length: 20 }, (_, i) => ({
    ...base(`sty-${String(i + 1).padStart(3, '0')}`, makeRef('STY', i + 1, 3), 100),
    title: `[Demo] Community Milestone — ${TN_DISTRICTS[i % TN_DISTRICTS.length]} #${i + 1}`,
    programId: programs[i % programs.length].id,
    projectId: projects[i % projects.length].id,
    anonymizedRef: `TN-B-${String(i + 10).padStart(4, '0')}`,
    initialSituation: 'Fictional baseline description illustrating household resource barriers prior to enrollment.',
    assistanceProvided: 'Coordinated education kits, mentoring sessions, and quarterly follow-up visits.',
    documentedOutcome: 'Simulated positive progress recorded during follow-up evaluation.',
    outcomeDate: daysAgo(randInt(5, 80)),
    publicationConsent: false,
    status: i % 3 === 0 ? 'Approved' : i % 3 === 1 ? 'Under Review' : 'Published (Demo)',
  }));

  // 37. Tasks (200), Meetings (18), Compliance (50)
  const tasks: Task[] = Array.from({ length: 200 }, (_, i) => {
    const statuses: Task['status'][] = ['To Do', 'In Progress', 'Under Review', 'Completed', 'Waiting for Information', 'Blocked'];
    const st = statuses[i % statuses.length];
    return {
      ...base(`tsk-${String(i + 1).padStart(3, '0')}`, makeRef('TSK', i + 1, 3), 75),
      title: `${pick(['Verify', 'Prepare', 'Coordinate', 'Review', 'Update', 'Follow up'])} ${pick(['donor receipt', 'beneficiary visit', 'event checklist', 'grant report', 'stock count', 'budget sheet'])} #${i + 1}`,
      description: 'Operational task tracked in the Poeage NGO command workspace.',
      programId: programs[i % programs.length].id,
      projectId: projects[i % projects.length].id,
      assignedEmployeeId: employees[i % employees.length].id,
      priority: i % 7 === 0 ? 'Urgent' : i % 3 === 0 ? 'High' : 'Medium',
      startDate: daysAgo(randInt(1, 30)),
      dueDate: st === 'Completed' ? daysAgo(randInt(1, 15)) : daysFromNow(randInt(-4, 30)),
      status: st,
    };
  });

  const meetings: Meeting[] = Array.from({ length: 18 }, (_, i) => ({
    ...base(`mtg-${String(i + 1).padStart(3, '0')}`, makeRef('MTG', i + 1, 3), 60),
    title: `${pick(['Monthly Board Review', 'CSR Progress Sync', 'Field Officer Briefing', 'Volunteer Huddle', 'Compliance Readiness'])} #${i + 1}`,
    type: pick(['Board Meeting', 'Program Review', 'Donor Briefing', 'Volunteer Huddle', 'CSR Sync', 'Compliance Review']),
    date: i < 8 ? daysAgo(randInt(2, 45)) : daysFromNow(randInt(1, 35)),
    time: '11:00 AM',
    location: `${branches[i % branches.length].name} Conference Room`,
    organizerId: employees[i % 8].id,
    agenda: 'Review KPIs, budget utilization, and upcoming community milestones.',
    status: i < 8 ? 'Completed' : 'Scheduled',
  }));

  const compCats = [
    'Trust Registration', '12AB Registration Tracking', '80G Registration Tracking', 'CSR-1 Record Tracking',
    'Annual Financial Reporting', 'Audit Tracking', 'Board Meeting Records', 'Grant Reporting',
    'Internal Policy Review', 'FCRA Registration Tracking',
  ];
  const complianceRecords: ComplianceRecord[] = Array.from({ length: 50 }, (_, i) => {
    const statuses: ComplianceRecord['status'][] = ['Completed', 'Pending', 'In Progress', 'Renewal Due', 'Under Review', 'Submission Recorded', 'Not Applicable'];
    const st = statuses[i % statuses.length];
    return {
      ...base(`cmp-${String(i + 1).padStart(3, '0')}`, makeRef('CMP-R', i + 1, 3), 180),
      category: compCats[i % compCats.length],
      registrationRef: `DEMO-REF-${2026}-${String(i + 1).padStart(3, '0')}`,
      applicableOrgType: 'Charitable Trust (Demo Configuration)',
      issuingAuthority: 'Configurable Reference Authority',
      effectiveDate: daysAgo(300),
      expiryDate: st === 'Renewal Due' ? daysFromNow(randInt(5, 25)) : daysFromNow(randInt(90, 500)),
      dueDate: st === 'Pending' ? daysFromNow(randInt(-5, 20)) : daysFromNow(randInt(25, 180)),
      responsibleOfficerId: employees[13].id,
      sourceReference: 'Internal demo compliance calendar',
      status: st,
      notes: 'Configurable demonstration tracking record — not official government status.',
    };
  });

  // 38. Documents (150) + 25 Previewable Synthetic Blobs
  const docCats = [
    'NGO Registration', 'Donor Records', 'Donation Receipts', 'Beneficiary Applications',
    'Volunteer Records', 'Program Documents', 'CSR Agreements', 'Grant Agreements',
    'Financial Documents', 'Compliance Documents', 'Event Reports', 'Impact Reports',
  ];
  const documents: DocumentRecord[] = [];
  const documentBlobs: DocumentBlob[] = [];
  for (let i = 0; i < 150; i++) {
    const hasBlob = i < 25;
    const id = `doc-${String(i + 1).padStart(3, '0')}`;
    const ext = hasBlob ? 'txt' : pick(['pdf', 'xlsx', 'png', 'docx']);
    documents.push({
      ...base(id, makeRef('DOC', i + 1, 3), randInt(1, 200)),
      fileName: `${docCats[i % docCats.length].replace(/\s+/g, '_')}_${i + 1}.${ext}`,
      category: docCats[i % docCats.length],
      description: 'Synthetic demonstration document metadata record.',
      financialYear: 'FY 2026-27',
      fileType: hasBlob ? 'text/plain' : ext === 'pdf' ? 'application/pdf' : 'application/octet-stream',
      fileSizeBytes: hasBlob ? 420 : randInt(24000, 840000),
      uploadedBy: employees[i % 10].fullName,
      uploadDate: daysAgo(randInt(1, 180)),
      hasBlob,
      tags: ['demo', docCats[i % docCats.length].split(' ')[0].toLowerCase()],
      status: 'Active',
    });
    if (hasBlob) {
      const content = `Poeage NGO Manager — Demonstration Document\nTitle: ${docCats[i % docCats.length]} #${i + 1}\nOrganization: ${org.name}\nDate: ${daysAgo(i)}\n\nNote: This is a synthetic previewable document generated inside IndexedDB for demonstration purposes only.`;
      documentBlobs.push({
        id: `blob-${id}`,
        documentId: id,
        mimeType: 'text/plain',
        blob: new Blob([content], { type: 'text/plain' }),
        createdAt: isoNow,
      });
    }
  }

  // 39. Communications (150) & Activity Logs (100)
  const communications: CommunicationRecord[] = Array.from({ length: 150 }, (_, i) => ({
    ...base(`com-${String(i + 1).padStart(3, '0')}`, makeRef('COM', i + 1, 3), 100),
    category: pick(['Donation Acknowledgement', 'Donor Follow-up', 'Pledge Reminder', 'Volunteer Assignment', 'Event Invitation', 'Grant Update']),
    recipientType: pick(['Donor', 'Volunteer', 'Beneficiary', 'CSR Partner', 'Grant Agency']),
    recipientName: i % 2 === 0 ? donors[i % donors.length].name : volunteers[i % volunteers.length].fullName,
    subject: `Demo Communication #${i + 1} — Nila Foundation`,
    message: 'Thank you for your continued support and engagement with our Tamil Nadu community initiatives. (Simulated draft — no external message sent.)',
    channel: pick(['Email', 'WhatsApp', 'SMS', 'Internal Note']),
    date: daysAgo(randInt(1, 120)),
    assignedEmployeeId: employees[i % 10].id,
    followUpDate: i % 5 === 0 ? daysFromNow(randInt(2, 20)) : undefined,
    status: pick(['Draft Created', 'Copied', 'Manually Recorded', 'Simulated']),
  }));

  const activityLogs: ActivityLog[] = Array.from({ length: 100 }, (_, i) => ({
    id: `act-${String(i + 1).padStart(3, '0')}`,
    timestamp: subDays(now, i % 30).toISOString(),
    actor: employees[i % 12].fullName,
    role: employees[i % 12].roleId.replace(/_/g, ' '),
    action: pick(['Created', 'Updated', 'Approved', 'Issued Receipt', 'Recorded Delivery', 'Exported']),
    module: pick(['Donations', 'Donors', 'Beneficiaries', 'Volunteers', 'Campaigns', 'Finance', 'Inventory', 'Programs']),
    entityRef: makeRef('REC', i + 1, 4),
    summary: `Demo activity recorded for operational tracking.`,
  }));

  const settings: AppSettings = {
    id: 'default',
    theme: 'light',
    tableDensity: 'comfortable',
    dateFormat: 'dd MMM yyyy',
    activeFinancialYear: 'FY 2026-27',
    lowStockThreshold: 20,
    expiryReminderDays: 30,
    budgetAlertPercent: 85,
    enableDonationReminders: true,
    enableVolunteerReminders: true,
    enableComplianceReminders: true,
    enableInventoryAlerts: true,
  };

  // Write all tables in bulk
  await db.organizations.bulkPut([org]);
  await db.branches.bulkPut(branches);
  await db.departments.bulkPut(departments);
  await db.employees.bulkPut(employees);
  await db.donorGroups.bulkPut(donorGroups);
  await db.donors.bulkPut(donors);
  await db.funds.bulkPut(funds);
  await db.programs.bulkPut(programs);
  await db.projects.bulkPut(projects);
  await db.milestones.bulkPut(milestones);
  await db.campaigns.bulkPut(campaigns);
  await db.donations.bulkPut(donations);
  await db.donationReceipts.bulkPut(donationReceipts);
  await db.donationRefunds.bulkPut(donationRefunds);
  await db.recurringDonations.bulkPut(recurringDonations);
  await db.donationPledges.bulkPut(donationPledges);
  await db.households.bulkPut(households);
  await db.beneficiaries.bulkPut(beneficiaries);
  await db.sponsorships.bulkPut(sponsorships);
  await db.beneficiaryApplications.bulkPut(beneficiaryApplications);
  await db.beneficiaryCases.bulkPut(beneficiaryCases);
  await db.assistanceRecords.bulkPut(assistanceRecords);
  await db.volunteers.bulkPut(volunteers);
  await db.events.bulkPut(events);
  await db.volunteerAssignments.bulkPut(volunteerAssignments);
  await db.volunteerAttendance.bulkPut(volunteerAttendance);
  await db.volunteerTrainings.bulkPut(volunteerTrainings);
  await db.volunteerCertificates.bulkPut(volunteerCertificates);
  await db.fieldActivities.bulkPut(fieldActivities);
  await db.csrPartners.bulkPut(csrPartners);
  await db.csrProjects.bulkPut(csrProjects);
  await db.grants.bulkPut(grants);
  await db.budgets.bulkPut(budgets);
  await db.fundAllocations.bulkPut(fundAllocations);
  await db.fundTransactions.bulkPut(fundTransactions);
  await db.vendors.bulkPut(vendors);
  await db.expenses.bulkPut(expenses);
  await db.reimbursements.bulkPut(reimbursements);
  await db.ledgerAccounts.bulkPut(ledgerAccounts);
  await db.journalEntries.bulkPut(journalEntries);
  await db.bankTransactions.bulkPut(bankTransactions);
  await db.warehouses.bulkPut(warehouses);
  await db.inventoryItems.bulkPut(inventoryItems);
  await db.stockMovements.bulkPut(stockMovements);
  await db.inKindDonations.bulkPut(inKindDonations);
  await db.purchaseOrders.bulkPut(purchaseOrders);
  await db.distributions.bulkPut(distributions);
  await db.impactIndicators.bulkPut(impactIndicators);
  await db.impactMeasurements.bulkPut(impactMeasurements);
  await db.surveys.bulkPut(surveys);
  await db.surveyResponses.bulkPut(surveyResponses);
  await db.successStories.bulkPut(successStories);
  await db.tasks.bulkPut(tasks);
  await db.meetings.bulkPut(meetings);
  await db.complianceRecords.bulkPut(complianceRecords);
  await db.documents.bulkPut(documents);
  await db.documentBlobs.bulkPut(documentBlobs);
  await db.communications.bulkPut(communications);
  await db.activityLogs.bulkPut(activityLogs);
  await db.settings.put(settings);

  return true;
}
