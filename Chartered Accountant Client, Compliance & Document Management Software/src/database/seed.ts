import { db } from './db';
import {
  DEMO_LOCATIONS,
  ENTITY_TYPES,
  PAYMENT_METHODS,
  type ComplianceCategory,
  type Department,
  type DocumentCategory,
  type EntityType,
  type RoleId,
} from '@/constants/branding';
import { addDaysISO, getAssessmentYear, getCurrentFinancialYear, roundMoney } from '@/utils/format';
import type {
  ActivityLog,
  AuditEngagement,
  AuditFinding,
  BankTransaction,
  BookkeepingAssignment,
  Branch,
  Client,
  ClientGroup,
  CommunicationRecord,
  CompanyDirector,
  ComplianceInstance,
  ComplianceTemplate,
  CreditNote,
  DocumentBlob,
  DocumentRecord,
  DocumentRequest,
  Employee,
  Engagement,
  Expense,
  FirmSettings,
  GSTReconciliationRecord,
  GSTRegistration,
  GSTReturn,
  IncomeTaxReturn,
  Invoice,
  JournalEntry,
  KYCRecord,
  Lead,
  LedgerAccount,
  OnboardingChecklist,
  Payment,
  PayrollAssignment,
  Quotation,
  ROCCompliance,
  ServiceItem,
  Task,
  TaxNotice,
  TaxPayment,
  TaxRuleSet,
  TDSReturn,
  TDSTransaction,
  TimesheetEntry,
  Workpaper,
} from '@/types/models';

// Deterministic PRNG (Mulberry32)
function createRng(seed = 20260401) {
  let a = seed;
  return function next(): number {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(42026);
const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(rng() * (max - min + 1)) + min;
const detId = (prefix: string, idx: number) => `${prefix}-${String(idx).padStart(4, '0')}`;

const FIRST_NAMES = [
  'Karthik',
  'Suresh',
  'Prakash',
  'Anand',
  'Venkatesh',
  'Aravind',
  'Deepak',
  'Ramesh',
  'Balaji',
  'Senthil',
  'Murugan',
  'Priya',
  'Divya',
  'Lakshmi',
  'Meenakshi',
  'Kavitha',
  'Gayathri',
  'Nithya',
  'Harini',
  'Sharmila',
  'Vijay',
  'Sathish',
  'Gokul',
  'Dinesh',
];

const LAST_NAMES = [
  'Subramanian',
  'Natarajan',
  'Krishnamurthy',
  'Ramasamy',
  'Palanisamy',
  'Shanmugam',
  'Venkataraman',
  'Rajendran',
  'Sundaram',
  'Balasubramanian',
  'Gopalakrishnan',
  'Iyer',
  'Chettiar',
  'Murugesan',
  'Selvam',
];

const BUSINESS_PREFIXES = [
  'Kongu',
  'Kovai',
  'Sri Murugan',
  'Bhavani',
  'Cauvery',
  'Noyyal',
  'Thamirabarani',
  'Meenakshi',
  'Vaigai',
  'Sakthi',
  'Annamalai',
  'Palar',
  'Amaravathi',
  'Theni',
  'Nilgiri',
  'Siruvani',
  'Thiruppur',
  'Salem',
  'Karur',
  'Erode',
];

const BUSINESS_SUFFIXES = [
  'Textiles',
  'Spinning Mills',
  'Engineering Works',
  'Foundries',
  'Agro Industries',
  'Garments',
  'Trading Co',
  'Logistics',
  'Foods & Beverages',
  'Precision Tools',
  'Motors',
  'Polymers',
  'Healthcare',
  'Tech Solutions',
  'Builders',
  'Exports',
  'Distributors',
  'Pumps',
];

const INDUSTRIES = [
  'Textiles & Apparel',
  'Manufacturing',
  'Engineering',
  'Wholesale Trading',
  'IT & Software Services',
  'Healthcare',
  'Food Processing',
  'Logistics & Transport',
  'Construction & Real Estate',
  'Agro & Dairy',
  'Retail',
  'Exports',
];

function demoPAN(idx: number): string {
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c1 = letters[idx % letters.length];
  const c2 = letters[(idx * 3) % letters.length];
  const num = String(1000 + ((idx * 73) % 8999));
  return `DM${c1}${c2}C${num}${letters[(idx * 7) % letters.length]}`;
}

function demoGSTIN(idx: number, pan: string): string {
  return `33${pan}1Z${(idx % 9) + 1}`;
}

function demoTAN(idx: number): string {
  return `CMBD${String(10000 + idx).slice(-5)}A`;
}

export async function seedDatabaseIfEmpty(force = false): Promise<boolean> {
  if (!force) {
    const existingClients = await db.clients.count();
    if (existingClients > 0) return false;
  }

  const now = new Date().toISOString();
  const today = now.slice(0, 10);
  const currentFY = getCurrentFinancialYear();
  const currentAY = getAssessmentYear(currentFY);

  // 1. Settings
  const settings: FirmSettings = {
    id: 'default',
    firmName: 'Kongu & Associates Chartered Accountants (DEMO)',
    registrationRef: 'FRN-DEMO-009999S',
    address: '42, Race Course Road, Gopalapuram, Coimbatore - 641018, Tamil Nadu',
    email: 'office@konguca-demo.example.in',
    mobile: '9842200001',
    website: 'https://poeagetechnology.com',
    gstin: '33AAAFK0000D1Z5',
    pan: 'AAAFK0000D',
    bankDetails: 'DEMO Bank, Race Course Branch | A/C: 00001234567890 | IFSC: DEMO0000123',
    authorizedSignatory: 'CA R. Subramanian, FCA (Managing Partner - Demo)',
    invoiceFooter: 'DEMONSTRATION INVOICE ONLY — Not an official tax invoice, e-invoice, or IRN document.',
    defaultFinancialYear: currentFY,
    defaultGstRate: 18,
    currency: 'INR',
    prefixes: {
      client: 'CL',
      engagement: 'ENG',
      invoice: 'INV',
      receipt: 'RCP',
      task: 'TSK',
      audit: 'AUD',
      quotation: 'QTN',
      creditNote: 'CN',
    },
    reminders: {
      complianceDaysBefore: 7,
      invoiceOverdueAlerts: true,
      documentPendingAlerts: true,
      taskDueAlerts: true,
    },
    documentMaxSizeMb: 10,
    dateFormat: 'dd MMM yyyy',
    tableDensity: 'comfortable',
    updatedAt: now,
  };

  // 2. Branches (3)
  const branches: Branch[] = [
    {
      id: detId('br', 1),
      code: 'CBE-HO',
      name: 'Coimbatore Head Office',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: '42, Race Course Road, Gopalapuram, Coimbatore - 641018',
      phone: '0422-2200101',
      email: 'cbe@konguca-demo.example.in',
      managerId: detId('emp', 1),
      isActive: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
      updatedBy: 'system',
      isArchived: false,
    },
    {
      id: detId('br', 2),
      code: 'ERD-BR',
      name: 'Erode Branch Office',
      city: 'Erode',
      state: 'Tamil Nadu',
      address: '18, Perundurai Road, Erode - 638011',
      phone: '0424-2250202',
      email: 'erode@konguca-demo.example.in',
      managerId: detId('emp', 2),
      isActive: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
      updatedBy: 'system',
      isArchived: false,
    },
    {
      id: detId('br', 3),
      code: 'CHN-BR',
      name: 'Chennai Practice Office',
      city: 'Chennai',
      state: 'Tamil Nadu',
      address: '115, Nungambakkam High Road, Chennai - 600034',
      phone: '044-28200303',
      email: 'chennai@konguca-demo.example.in',
      managerId: detId('emp', 3),
      isActive: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
      updatedBy: 'system',
      isArchived: false,
    },
  ];

  // 3. Employees (18)
  const employeeSpecs: Array<{ name: string; desig: string; dept: Department; role: RoleId; cost: number; rate: number }> = [
    { name: 'CA R. Subramanian', desig: 'Managing Partner', dept: 'Administration', role: 'managing_partner', cost: 2500, rate: 5500 },
    { name: 'CA Lakshmi Narayanan', desig: 'Senior Partner', dept: 'Audit', role: 'chartered_accountant', cost: 2200, rate: 4800 },
    { name: 'CA Karthik Natarajan', desig: 'Partner - Taxation', dept: 'Direct Tax', role: 'chartered_accountant', cost: 2100, rate: 4500 },
    { name: 'CA Priya Balasubramanian', desig: 'Audit Manager', dept: 'Audit', role: 'audit_manager', cost: 1400, rate: 3000 },
    { name: 'CA Suresh Rajendran', desig: 'Tax Manager - GST', dept: 'GST', role: 'tax_manager', cost: 1350, rate: 2800 },
    { name: 'Divya Krishnamurthy', desig: 'ROC Compliance Lead', dept: 'Corporate Compliance', role: 'tax_manager', cost: 1200, rate: 2600 },
    { name: 'Anand Venkatesh', desig: 'Senior Accountant', dept: 'Accounts', role: 'senior_accountant', cost: 850, rate: 1800 },
    { name: 'Kavitha Selvam', desig: 'Senior GST Executive', dept: 'GST', role: 'senior_accountant', cost: 800, rate: 1700 },
    { name: 'Prakash Ramasamy', desig: 'Senior Tax Executive', dept: 'Direct Tax', role: 'senior_accountant', cost: 800, rate: 1700 },
    { name: 'Meenakshi Sundaram', desig: 'Billing & Finance Exec', dept: 'Billing', role: 'billing_executive', cost: 700, rate: 1400 },
    { name: 'Senthil Murugesan', desig: 'Document Officer', dept: 'Administration', role: 'document_executive', cost: 550, rate: 1100 },
    { name: 'Aravind Gopal', desig: 'Junior Accountant', dept: 'Accounts', role: 'junior_accountant', cost: 500, rate: 1000 },
    { name: 'Nithya Shanmugam', desig: 'Junior GST Associate', dept: 'GST', role: 'junior_accountant', cost: 500, rate: 1000 },
    { name: 'Deepak Palanisamy', desig: 'Article Assistant', dept: 'Audit', role: 'article_assistant', cost: 300, rate: 750 },
    { name: 'Harini Venkataraman', desig: 'Article Assistant', dept: 'Direct Tax', role: 'article_assistant', cost: 300, rate: 750 },
    { name: 'Gokul Vijay', desig: 'Article Assistant', dept: 'GST', role: 'article_assistant', cost: 300, rate: 750 },
    { name: 'Sharmila Iyer', desig: 'Payroll Executive', dept: 'Accounts', role: 'senior_accountant', cost: 750, rate: 1600 },
    { name: 'Dinesh Kumar', desig: 'Admin & System Lead', dept: 'Administration', role: 'super_admin', cost: 1100, rate: 2200 },
  ];

  const employees: Employee[] = employeeSpecs.map((spec, i) => ({
    id: detId('emp', i + 1),
    employeeCode: `EMP-${String(i + 1).padStart(3, '0')}`,
    fullName: spec.name,
    designation: spec.desig,
    department: spec.dept,
    branchId: branches[i % branches.length].id,
    email: `${spec.name.toLowerCase().replace(/[^a-z]+/g, '.')}@konguca-demo.example.in`,
    mobile: `98422${String(10000 + i * 111).slice(0, 5)}`,
    joiningDate: addDaysISO(today, -randInt(180, 2200)),
    reportingManagerId: i > 2 ? detId('emp', (i % 3) + 1) : undefined,
    roleId: spec.role,
    weeklyCapacityHours: 40,
    hourlyInternalCost: spec.cost,
    hourlyBillingRate: spec.rate,
    skills: [spec.dept, 'Compliance', 'Client Advisory'],
    isActive: true,
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
    updatedBy: 'system',
    isArchived: false,
  }));

  const partners = employees.slice(0, 3);
  const managers = employees.slice(3, 6);
  const staff = employees.slice(6);

  // 4. Client Groups (8)
  const clientGroups: ClientGroup[] = [
    'Kongu Textile Conglomerate',
    'Sakthi Engineering Group',
    'Bhavani Agro Holdings',
    'Kovai Precision Group',
    'Cauvery Healthcare Trust',
    'Salem Logistics Network',
    'Madurai Exports Consortium',
    'Chennai Tech Ventures',
  ].map((name, i) => ({
    id: detId('grp', i + 1),
    code: `GRP-${String(i + 1).padStart(2, '0')}`,
    name,
    primaryContactName: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    description: `Grouped family/corporate entities under ${name} (Demo).`,
    branchId: branches[i % branches.length].id,
    partnerId: partners[i % partners.length].id,
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
    updatedBy: 'system',
    isArchived: false,
  }));

  // 5. Service Catalogue (16)
  const serviceDefs: Array<[string, string, ComplianceCategory | 'Advisory' | 'Registration', number, ServiceItem['billingUnit'], string]> = [
    ['SRV-01', 'Monthly GST Return Filing (GSTR-1 & 3B)', 'GST', 5000, 'Monthly', '998231'],
    ['SRV-02', 'Quarterly GST Compliance (QRMP)', 'GST', 9000, 'Quarterly', '998231'],
    ['SRV-03', 'GST Annual Return (GSTR-9 / 9C)', 'GST', 22000, 'Annual', '998231'],
    ['SRV-04', 'GSTR-2B Reconciliation & ITC Review', 'GST', 6500, 'Monthly', '998231'],
    ['SRV-05', 'Income Tax Return - Individual / HUF', 'Income Tax', 6000, 'Annual', '998232'],
    ['SRV-06', 'Income Tax Return - Business / Corporate', 'Income Tax', 25000, 'Annual', '998232'],
    ['SRV-07', 'TDS Quarterly Return (24Q/26Q/27Q)', 'TDS/TCS', 4500, 'Quarterly', '998233'],
    ['SRV-08', 'Tax Audit (Form 3CA/3CB & 3CD)', 'Audit', 45000, 'Annual', '998221'],
    ['SRV-09', 'Statutory Audit (Companies Act)', 'Audit', 75000, 'Annual', '998221'],
    ['SRV-10', 'Internal Audit & Controls Review', 'Audit', 55000, 'Quarterly', '998222'],
    ['SRV-11', 'ROC Annual Filings (AOC-4 & MGT-7)', 'ROC/MCA', 18000, 'Annual', '998234'],
    ['SRV-12', 'LLP Annual Filings (Form 8 & 11)', 'ROC/MCA', 14000, 'Annual', '998234'],
    ['SRV-13', 'Bookkeeping & Monthly MIS', 'Other', 15000, 'Monthly', '998223'],
    ['SRV-14', 'Payroll Compliance (PF/ESI/PT/TDS)', 'Payroll', 8000, 'Monthly', '998224'],
    ['SRV-15', 'Tax Notice Representation', 'Income Tax', 20000, 'Per Assignment', '998232'],
    ['SRV-16', 'Company / LLP Incorporation Advisory', 'Registration', 18500, 'One-Time', '998234'],
  ];

  const services: ServiceItem[] = serviceDefs.map(([code, name, category, fee, billingUnit, sac], i) => ({
    id: detId('srv', i + 1),
    code,
    name,
    category,
    description: `${name} — configurable demonstration service definition.`,
    standardFee: fee,
    billingUnit,
    taxRate: 18,
    estimatedHours: billingUnit === 'Annual' ? 24 : billingUnit === 'Monthly' ? 6 : 12,
    defaultChecklist: ['Collect source documents', 'Prepare draft working', 'Internal review', 'Client approval & record'],
    sacCode: sac,
    isActive: true,
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
    updatedBy: 'system',
    isArchived: false,
  }));

  // 6. Clients (80)
  const clients: Client[] = Array.from({ length: 80 }, (_, idx) => {
    const i = idx + 1;
    const entityType: EntityType = idx < 18 ? 'Private Limited Company' : idx < 30 ? 'LLP' : idx < 42 ? 'Partnership Firm' : idx < 58 ? 'Proprietorship' : pick(ENTITY_TYPES);
    const city = DEMO_LOCATIONS[idx % DEMO_LOCATIONS.length];
    const bPrefix = BUSINESS_PREFIXES[idx % BUSINESS_PREFIXES.length];
    const bSuffix = BUSINESS_SUFFIXES[(idx * 3) % BUSINESS_SUFFIXES.length];
    const contactPerson = `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[(idx * 2) % LAST_NAMES.length]}`;
    const isPerson = entityType === 'Individual' || entityType === 'HUF';
    const suffixTag =
      entityType === 'Private Limited Company'
        ? 'Pvt Ltd'
        : entityType === 'Public Limited Company'
          ? 'Ltd'
          : entityType === 'LLP'
            ? 'LLP'
            : '';
    const legalName = isPerson ? contactPerson : `${bPrefix} ${bSuffix}${suffixTag ? ' ' + suffixTag : ''}`;
    const pan = demoPAN(i);
    const hasGst = entityType !== 'Individual' || idx % 3 === 0;
    const isArchived = idx >= 76; // 4 archived clients
    const selectedServices = [
      services[0].id,
      ...(hasGst ? [services[2].id] : []),
      services[idx % 2 === 0 ? 5 : 4].id,
      ...(idx % 3 === 0 ? [services[6].id] : []),
      ...(entityType === 'Private Limited Company' ? [services[8].id, services[10].id] : []),
    ];

    return {
      id: detId('cl', i),
      clientCode: `CL-${String(i).padStart(4, '0')}`,
      name: legalName,
      legalBusinessName: legalName,
      tradeName: isPerson ? contactPerson : `${bPrefix} ${bSuffix}`,
      entityType,
      groupId: idx % 4 === 0 ? clientGroups[idx % clientGroups.length].id : undefined,
      dateOfIncorporation: isPerson ? undefined : addDaysISO(today, -randInt(400, 4500)),
      dateOfBirth: isPerson ? addDaysISO(today, -randInt(9000, 18000)) : undefined,
      industry: INDUSTRIES[idx % INDUSTRIES.length],
      category: idx < 15 ? 'Premium' : idx < 45 ? 'Retainer' : idx < 65 ? 'Standard' : 'VIP',
      source: pick(['Referral', 'Existing Group', 'Website Enquiry', 'Partner Network', 'Walk-in']),
      pan,
      tan: idx % 2 === 0 ? demoTAN(i) : undefined,
      gstin: hasGst ? demoGSTIN(i, pan) : undefined,
      cin: entityType === 'Private Limited Company' || entityType === 'Public Limited Company' ? `U17111TZ201${idx % 9}PTC0${String(10000 + i).slice(-5)}` : undefined,
      llpin: entityType === 'LLP' ? `AAK-${String(1000 + i).slice(-4)}` : undefined,
      udyamNo: idx % 3 === 0 ? `UDYAM-TN-03-00${String(10000 + i).slice(-5)}` : undefined,
      contactPerson,
      mobile: `98430${String(10000 + i * 7).slice(-5)}`,
      email: `accounts.${i}@${bPrefix.toLowerCase().replace(/\s+/g, '')}-demo.example.in`,
      addressLine1: `${10 + (idx % 90)}, Main Commercial Road`,
      city,
      district: city,
      state: 'Tamil Nadu',
      pincode: `64${String(1001 + (idx % 800)).slice(-4)}`,
      country: 'India',
      assignedPartnerId: partners[idx % partners.length].id,
      assignedManagerId: managers[idx % managers.length].id,
      assignedExecutiveId: staff[idx % staff.length].id,
      branchId: branches[idx % branches.length].id,
      onboardingDate: addDaysISO(today, -randInt(30, 1200)),
      selectedServices,
      billingFrequency: pick(['Monthly', 'Quarterly', 'Annual']),
      agreedAnnualFee: randInt(48, 420) * 1000,
      internalNotes: 'Synthetic demonstration client record. Do not store real confidential data.',
      status: isArchived ? 'Inactive' : idx >= 72 ? 'Onboarding' : idx === 71 ? 'On Hold' : 'Active',
      createdAt: addDaysISO(today, -randInt(30, 600)),
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived,
    };
  });

  const activeClients = clients.filter((c) => !c.isArchived);

  // 7. Leads (20)
  const leadStages: Lead['stage'][] = ['New Enquiry', 'Contacted', 'Consultation Scheduled', 'Proposal Sent', 'Negotiation', 'Converted', 'Lost'];
  const leads: Lead[] = Array.from({ length: 20 }, (_, idx) => {
    const i = idx + 1;
    const stage = leadStages[idx % leadStages.length];
    return {
      id: detId('ld', i),
      leadCode: `LD-${String(i).padStart(4, '0')}`,
      prospectName: `${FIRST_NAMES[(idx + 4) % FIRST_NAMES.length]} ${LAST_NAMES[(idx + 2) % LAST_NAMES.length]}`,
      businessName: `${BUSINESS_PREFIXES[(idx + 5) % BUSINESS_PREFIXES.length]} ${BUSINESS_SUFFIXES[(idx + 2) % BUSINESS_SUFFIXES.length]}`,
      entityType: pick(ENTITY_TYPES),
      mobile: `98940${String(10000 + i * 19).slice(-5)}`,
      email: `prospect${i}@demo-example.in`,
      requiredServices: [services[idx % 6].name, services[(idx + 3) % services.length].name],
      source: pick(['Client Referral', 'LinkedIn', 'Website', 'Seminar', 'Partner Intro']),
      estimatedFee: randInt(25, 220) * 1000,
      assignedEmployeeId: employees[idx % 6].id,
      nextFollowUpDate: addDaysISO(today, randInt(-3, 18)),
      stage,
      notes: 'Synthetic lead record for pipeline demonstration.',
      convertedClientId: stage === 'Converted' ? activeClients[idx % 5].id : undefined,
      convertedAt: stage === 'Converted' ? addDaysISO(today, -randInt(5, 30)) : undefined,
      createdAt: addDaysISO(today, -randInt(5, 60)),
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived: false,
    };
  });

  // 8. Onboarding Checklists (12) & KYC Records (60)
  const onboardingChecklists: OnboardingChecklist[] = activeClients.slice(0, 12).map((c, idx) => ({
    id: detId('onb', idx + 1),
    clientId: c.id,
    assignedEmployeeId: c.assignedExecutiveId,
    status: idx < 7 ? 'Completed' : 'In Progress',
    items: [
      { id: '1', label: 'Client details collected', completed: true },
      { id: '2', label: 'KYC documents received', completed: true },
      { id: '3', label: 'Tax registrations recorded', completed: idx < 10 },
      { id: '4', label: 'Engagement terms agreed', completed: idx < 9 },
      { id: '5', label: 'Services selected & fee approved', completed: idx < 8 },
      { id: '6', label: 'Responsible employee assigned', completed: idx < 7 },
      { id: '7', label: 'Initial compliance schedule created', completed: idx < 7 },
    ],
    createdAt: now,
    updatedAt: now,
    createdBy: employees[0].id,
    updatedBy: employees[0].id,
    isArchived: false,
  }));

  const kycDocTypes = ['PAN Card (Demo Copy)', 'Address Proof', 'GST Registration Cert', 'Incorporation Certificate', 'Bank Account Proof'];
  const kycRecords: KYCRecord[] = [];
  activeClients.slice(0, 20).forEach((c, cIdx) => {
    kycDocTypes.slice(0, 3).forEach((docType, dIdx) => {
      const idx = cIdx * 3 + dIdx + 1;
      const statuses: KYCRecord['status'][] = ['Accepted Internally', 'Under Review', 'Received', 'Requested', 'Rejected'];
      kycRecords.push({
        id: detId('kyc', idx),
        clientId: c.id,
        documentType: docType,
        referenceLabel: `${c.clientCode}-${docType.slice(0, 3).toUpperCase()}`,
        status: statuses[(cIdx + dIdx) % statuses.length],
        reviewerId: managers[cIdx % managers.length].id,
        reviewComments: 'Internal demo review only. Not government identity verification.',
        required: true,
        createdAt: now,
        updatedAt: now,
        createdBy: employees[0].id,
        updatedBy: employees[0].id,
        isArchived: false,
      });
    });
  });

  // 9. Engagements (100)
  const engagements: Engagement[] = Array.from({ length: 100 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const svc = services[idx % services.length];
    const statuses: Engagement['status'][] = ['Active', 'Active', 'Active', 'Accepted', 'Renewal Due', 'Completed', 'Proposed', 'On Hold'];
    const st = statuses[idx % statuses.length];
    return {
      id: detId('eng', i),
      engagementCode: `ENG-${currentFY.slice(2, 4)}-${String(i).padStart(4, '0')}`,
      clientId: client.id,
      serviceId: svc.id,
      serviceName: svc.name,
      serviceCategory: svc.category,
      financialYear: currentFY,
      scopeOfWork: `${svc.name} for ${client.legalBusinessName} covering FY ${currentFY}.`,
      deliverables: svc.defaultChecklist,
      startDate: `${currentFY.slice(0, 4)}-04-01`,
      endDate: `${parseInt(currentFY.slice(0, 4), 10) + 1}-03-31`,
      renewalDate: st === 'Renewal Due' ? addDaysISO(today, randInt(1, 20)) : `${parseInt(currentFY.slice(0, 4), 10) + 1}-03-15`,
      assignedPartnerId: client.assignedPartnerId,
      assignedManagerId: client.assignedManagerId,
      teamIds: [client.assignedExecutiveId, managers[idx % managers.length].id],
      agreedFee: svc.standardFee * (svc.billingUnit === 'Monthly' ? 12 : svc.billingUnit === 'Quarterly' ? 4 : 1),
      billingSchedule: svc.billingUnit === 'Monthly' ? 'Monthly' : svc.billingUnit === 'Quarterly' ? 'Quarterly' : 'Annual',
      status: st,
      terms: 'DEMO ENGAGEMENT LETTER — Subject to standard practice terms and internal review.',
      notes: 'Interconnected demonstration engagement.',
      createdAt: addDaysISO(today, -randInt(20, 220)),
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived: false,
    };
  });

  // 10. Compliance Templates (10)
  const complianceTemplates: ComplianceTemplate[] = [
    { id: detId('ct', 1), code: 'GSTR-1', name: 'GSTR-1 Outward Supplies', category: 'GST', formType: 'GSTR-1', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Monthly', dueDay: 11, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 2), code: 'GSTR-3B', name: 'GSTR-3B Summary Return', category: 'GST', formType: 'GSTR-3B', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Monthly', dueDay: 20, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 3), code: 'GSTR-9', name: 'GSTR-9 Annual Return', category: 'GST', formType: 'GSTR-9', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Annual', dueDay: 31, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 4), code: 'ITR-GEN', name: 'Income Tax Return Filing', category: 'Income Tax', formType: 'ITR', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Annual', dueDay: 31, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 5), code: 'ADV-TAX', name: 'Advance Tax Instalment', category: 'Income Tax', formType: 'Advance Tax', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Quarterly', dueDay: 15, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 6), code: 'TDS-26Q', name: 'TDS Quarterly Return (26Q)', category: 'TDS/TCS', formType: '26Q', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Quarterly', dueDay: 31, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 7), code: 'AOC-4', name: 'AOC-4 Financial Statements', category: 'ROC/MCA', formType: 'AOC-4', applicableEntityTypes: ['Private Limited Company', 'Public Limited Company'], frequency: 'Annual', dueDay: 30, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 8), code: 'MGT-7', name: 'MGT-7 Annual Return', category: 'ROC/MCA', formType: 'MGT-7', applicableEntityTypes: ['Private Limited Company', 'Public Limited Company'], frequency: 'Annual', dueDay: 29, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 9), code: 'TAX-AUD', name: 'Tax Audit (3CA/3CB-3CD)', category: 'Audit', formType: '3CD', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Annual', dueDay: 30, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
    { id: detId('ct', 10), code: 'PF-ESI', name: 'Monthly PF / ESI Compliance', category: 'Payroll', formType: 'PF/ESI', applicableEntityTypes: [...ENTITY_TYPES], frequency: 'Monthly', dueDay: 15, effectiveFrom: '2024-04-01', sourceReference: 'Demo Schedule', verificationStatus: 'Demo Schedule', isActive: true, createdAt: now, updatedAt: now, createdBy: 'system', updatedBy: 'system', isArchived: false },
  ];

  // 11. GST Registrations (50) & GST Returns (120) & Reconciliations (24)
  const gstClients = activeClients.filter((c) => c.gstin);
  const gstRegistrations: GSTRegistration[] = gstClients.slice(0, 50).map((c, idx) => ({
    id: detId('gstreg', idx + 1),
    clientId: c.id,
    gstin: c.gstin!,
    legalName: c.legalBusinessName,
    tradeName: c.tradeName,
    registrationDate: c.dateOfIncorporation || addDaysISO(today, -700),
    state: c.state,
    registrationType: idx % 9 === 0 ? 'Composition' : 'Regular',
    filingFrequency: idx % 4 === 0 ? 'QRMP' : 'Monthly',
    status: 'Active',
    assignedEmployeeId: c.assignedExecutiveId,
    createdAt: now,
    updatedAt: now,
    createdBy: employees[0].id,
    updatedBy: employees[0].id,
    isArchived: false,
  }));

  const gstStatuses: GSTReturn['status'][] = [
    'Filing Recorded',
    'Completed',
    'Prepared',
    'Under Review',
    'Preparation In Progress',
    'Documents Requested',
    'Not Started',
    'Reconciliation Pending',
    'Ready for Filing',
  ];
  const periods = ['Oct 2026', 'Nov 2026', 'Dec 2026', 'Jan 2027'];
  const gstReturns: GSTReturn[] = Array.from({ length: 120 }, (_, idx) => {
    const i = idx + 1;
    const reg = gstRegistrations[idx % gstRegistrations.length];
    const rType: GSTReturn['returnType'] = idx % 10 === 0 ? 'GSTR-9' : idx % 2 === 0 ? 'GSTR-1' : 'GSTR-3B';
    const turnover = randInt(35, 1800) * 1000;
    const igst = idx % 3 === 0 ? roundMoney(turnover * 0.18) : 0;
    const cgst = igst === 0 ? roundMoney(turnover * 0.09) : 0;
    const sgst = igst === 0 ? roundMoney(turnover * 0.09) : 0;
    const itc = roundMoney((igst + cgst + sgst) * (0.4 + rng() * 0.45));
    const payable = Math.max(0, roundMoney(igst + cgst + sgst - itc));
    const st = gstStatuses[idx % gstStatuses.length];
    const dueOffset = idx < 12 ? -randInt(1, 14) : idx < 22 ? randInt(0, 6) : randInt(7, 45);
    return {
      id: detId('gstr', i),
      referenceNo: `GST-${String(i).padStart(4, '0')}`,
      clientId: reg.clientId,
      gstRegistrationId: reg.id,
      gstin: reg.gstin,
      returnType: rType,
      financialYear: currentFY,
      taxPeriod: rType === 'GSTR-9' ? currentFY : periods[idx % periods.length],
      dueDate: addDaysISO(today, dueOffset),
      taxableTurnover: turnover,
      exemptTurnover: idx % 5 === 0 ? randInt(5, 80) * 1000 : 0,
      nilRatedTurnover: 0,
      igst,
      cgst,
      sgst,
      cess: 0,
      eligibleItc: itc,
      reverseCharge: 0,
      interest: dueOffset < 0 && st !== 'Completed' ? randInt(200, 1800) : 0,
      lateFee: dueOffset < 0 && st !== 'Completed' ? 500 : 0,
      estimatedPayable: payable,
      filingAckNo: st === 'Filing Recorded' || st === 'Completed' ? `DEMO-ARN-${100000 + i}` : undefined,
      filingRecordedDate: st === 'Filing Recorded' || st === 'Completed' ? addDaysISO(today, -randInt(1, 20)) : undefined,
      assignedEmployeeId: reg.assignedEmployeeId,
      reviewerId: employees[4].id,
      reviewStatus: st === 'Completed' || st === 'Filing Recorded' ? 'Approved Internally' : st === 'Under Review' ? 'Under Review' : 'Pending',
      status: st,
      remarks: 'Simulated demo GST return record — not submitted to any government portal.',
      createdAt: addDaysISO(today, -randInt(5, 90)),
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived: false,
    };
  });

  const gstReconciliations: GSTReconciliationRecord[] = Array.from({ length: 24 }, (_, idx) => {
    const i = idx + 1;
    const reg = gstRegistrations[idx % 6];
    const booksVal = randInt(15, 250) * 1000;
    const booksTax = roundMoney(booksVal * 0.18);
    const matchTypes: GSTReconciliationRecord['matchStatus'][] = ['Matched', 'Matched', 'Matched', 'Value Mismatch', 'Missing in 2B', 'Missing in Books'];
    const m = matchTypes[idx % matchTypes.length];
    return {
      id: detId('grec', i),
      clientId: reg.clientId,
      period: 'Nov 2026',
      supplierGstin: demoGSTIN(500 + i, demoPAN(500 + i)),
      invoiceNo: `SUP/26/${String(100 + i)}`,
      invoiceDate: addDaysISO(today, -randInt(10, 40)),
      booksTaxableValue: m === 'Missing in Books' ? 0 : booksVal,
      booksTax: m === 'Missing in Books' ? 0 : booksTax,
      gstr2bTaxableValue: m === 'Missing in 2B' ? 0 : m === 'Value Mismatch' ? booksVal - 2500 : booksVal,
      gstr2bTax: m === 'Missing in 2B' ? 0 : m === 'Value Mismatch' ? roundMoney((booksVal - 2500) * 0.18) : booksTax,
      matchStatus: m,
      reviewed: m === 'Matched',
      notes: m === 'Matched' ? 'Auto-matched within demo tolerance.' : 'Requires review against supplier invoice.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[4].id,
      updatedBy: employees[4].id,
      isArchived: false,
    };
  });

  // 12. Tax Rule Sets (Demo Config)
  const taxRuleSets: TaxRuleSet[] = [
    {
      id: 'trs-new-default',
      assessmentYear: currentAY,
      regime: 'New',
      standardDeduction: 75000,
      slabs: [
        { upTo: 300000, rate: 0 },
        { upTo: 700000, rate: 0.05 },
        { upTo: 1000000, rate: 0.1 },
        { upTo: 1200000, rate: 0.15 },
        { upTo: 1500000, rate: 0.2 },
        { upTo: null, rate: 0.3 },
      ],
      cessRate: 0.04,
      rebateLimit: 700000,
      sourceLabel: `Illustrative Demo Config — AY ${currentAY} New Regime`,
      isDemoConfig: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
      updatedBy: 'system',
      isArchived: false,
    },
    {
      id: 'trs-old-default',
      assessmentYear: currentAY,
      regime: 'Old',
      standardDeduction: 50000,
      slabs: [
        { upTo: 250000, rate: 0 },
        { upTo: 500000, rate: 0.05 },
        { upTo: 1000000, rate: 0.2 },
        { upTo: null, rate: 0.3 },
      ],
      cessRate: 0.04,
      rebateLimit: 500000,
      sourceLabel: `Illustrative Demo Config — AY ${currentAY} Old Regime`,
      isDemoConfig: true,
      createdAt: now,
      updatedAt: now,
      createdBy: 'system',
      updatedBy: 'system',
      isArchived: false,
    },
  ];

  // 13. Income Tax Returns (75)
  const itrTypes: IncomeTaxReturn['returnCategory'][] = ['ITR-1', 'ITR-2', 'ITR-3', 'ITR-4', 'ITR-5', 'ITR-6', 'ITR-7'];
  const incomeTaxReturns: IncomeTaxReturn[] = Array.from({ length: 75 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const incomeSalary = client.entityType === 'Individual' ? randInt(600, 2800) * 1000 : 0;
    const incomeBusiness = client.entityType === 'Individual' ? 0 : randInt(900, 8500) * 1000;
    const incomeOtherSources = randInt(25, 220) * 1000;
    const gti = incomeSalary + incomeBusiness + incomeOtherSources;
    const deductions = randInt(50, 200) * 1000;
    const taxable = Math.max(0, gti - deductions);
    const estTax = roundMoney(taxable * 0.18);
    const tds = roundMoney(estTax * 0.55);
    const adv = roundMoney(estTax * 0.3);
    const st = gstStatuses[(idx + 1) % gstStatuses.length];
    return {
      id: detId('itr', i),
      referenceNo: `ITR-${String(i).padStart(4, '0')}`,
      clientId: client.id,
      financialYear: currentFY,
      assessmentYear: currentAY,
      returnCategory: client.entityType === 'Private Limited Company' ? 'ITR-6' : client.entityType === 'Partnership Firm' || client.entityType === 'LLP' ? 'ITR-5' : itrTypes[idx % 4],
      residentialStatus: 'Resident',
      taxRegime: idx % 3 === 0 ? 'Old' : 'New',
      dueDate: addDaysISO(today, idx < 8 ? -randInt(2, 18) : randInt(5, 90)),
      incomeSalary,
      incomeHouseProperty: 0,
      incomeBusiness,
      incomeCapitalGains: idx % 4 === 0 ? randInt(80, 450) * 1000 : 0,
      incomeOtherSources,
      grossTotalIncome: gti,
      deductions,
      taxableIncome: taxable,
      estimatedTaxLiability: estTax,
      tdsCredit: tds,
      tcsCredit: 0,
      advanceTaxPaid: adv,
      selfAssessmentTaxPaid: 0,
      estimatedRefundOrPayable: roundMoney(estTax - tds - adv),
      filingAckNo: st === 'Completed' || st === 'Filing Recorded' ? `DEMO-ACK-${900000 + i}` : undefined,
      eVerificationStatus: st === 'Completed' ? 'Recorded Internally' : 'Pending',
      assignedEmployeeId: client.assignedExecutiveId,
      reviewerId: employees[2].id,
      reviewStatus: st === 'Completed' ? 'Approved Internally' : st === 'Under Review' ? 'Under Review' : 'Pending',
      status: st,
      notes: 'Demonstration tax estimate — not a certified computation.',
      createdAt: addDaysISO(today, -randInt(10, 120)),
      updatedAt: now,
      createdBy: employees[2].id,
      updatedBy: employees[2].id,
      isArchived: false,
    };
  });

  // 14. TDS Returns (60) & Transactions (40)
  const tdsCategories: TDSReturn['returnCategory'][] = ['24Q', '26Q', '27Q', '27EQ'];
  const quarters: TDSReturn['quarter'][] = ['Q1', 'Q2', 'Q3', 'Q4'];
  const tdsReturns: TDSReturn[] = Array.from({ length: 60 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const deduction = randInt(18, 280) * 1000;
    const deposit = idx % 5 === 0 ? roundMoney(deduction * 0.8) : deduction;
    return {
      id: detId('tdsr', i),
      referenceNo: `TDS-${String(i).padStart(4, '0')}`,
      clientId: client.id,
      tan: client.tan || demoTAN(i),
      returnCategory: tdsCategories[idx % tdsCategories.length],
      financialYear: currentFY,
      quarter: quarters[idx % quarters.length],
      deductionAmount: deduction,
      depositAmount: deposit,
      dueDate: addDaysISO(today, idx < 6 ? -randInt(1, 10) : randInt(4, 65)),
      assignedEmployeeId: client.assignedExecutiveId,
      status: gstStatuses[(idx + 2) % gstStatuses.length],
      remarks: 'Simulated TDS quarterly return.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[4].id,
      updatedBy: employees[4].id,
      isArchived: false,
    };
  });

  const tdsTransactions: TDSTransaction[] = Array.from({ length: 40 }, (_, idx) => {
    const i = idx + 1;
    const ret = tdsReturns[idx % tdsReturns.length];
    const gross = randInt(30, 450) * 1000;
    const rate = idx % 3 === 0 ? 10 : idx % 3 === 1 ? 2 : 1;
    const ded = roundMoney(gross * (rate / 100));
    return {
      id: detId('tdst', i),
      clientId: ret.clientId,
      tdsReturnId: ret.id,
      deducteeName: `${BUSINESS_PREFIXES[idx % BUSINESS_PREFIXES.length]} Vendors`,
      deducteePan: demoPAN(800 + i),
      section: idx % 3 === 0 ? '194J' : idx % 3 === 1 ? '194C' : '194I',
      paymentCategory: idx % 3 === 0 ? 'Professional Fees' : idx % 3 === 1 ? 'Contractors' : 'Rent',
      paymentDate: addDaysISO(today, -randInt(5, 80)),
      grossAmount: gross,
      rate,
      deductionAmount: ded,
      depositDate: addDaysISO(today, -randInt(1, 20)),
      challanRef: `CHL-DEMO-${3000 + i}`,
      remarks: 'Configured demo deduction rate.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[4].id,
      updatedBy: employees[4].id,
      isArchived: false,
    };
  });

  // 15. Tax Payments (24) & Tax Notices (18)
  const taxPayments: TaxPayment[] = Array.from({ length: 24 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % 20];
    const est = randInt(40, 400) * 1000;
    const paid = idx % 4 === 0 ? 0 : idx % 3 === 0 ? roundMoney(est * 0.6) : est;
    return {
      id: detId('txp', i),
      clientId: client.id,
      taxCategory: idx % 3 === 0 ? 'Advance Tax' : idx % 3 === 1 ? 'Self-Assessment Tax' : 'GST',
      financialYear: currentFY,
      assessmentYear: currentAY,
      instalment: idx % 4 === 0 ? 'Q1 (15%)' : idx % 4 === 1 ? 'Q2 (45%)' : idx % 4 === 2 ? 'Q3 (75%)' : 'Q4 (100%)',
      estimatedLiability: est,
      expectedPayment: est,
      actualPayment: paid,
      paymentDate: paid > 0 ? addDaysISO(today, -randInt(2, 60)) : undefined,
      dueDate: addDaysISO(today, randInt(-10, 45)),
      challanRef: paid > 0 ? `DEMO-BSR-${5000 + i}` : undefined,
      remarks: 'Record only — never initiates real tax payments.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[2].id,
      updatedBy: employees[2].id,
      isArchived: false,
    };
  });

  const noticeCats: TaxNotice['category'][] = ['GST Notice', 'Income Tax Notice', 'TDS Notice', 'ROC Notice'];
  const noticeStatuses: TaxNotice['status'][] = ['Received', 'Under Review', 'Documents Required', 'Response Preparation', 'Hearing Scheduled', 'Resolved'];
  const taxNotices: TaxNotice[] = Array.from({ length: 18 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % 25];
    const cat = noticeCats[idx % noticeCats.length];
    return {
      id: detId('ntc', i),
      noticeRef: `NTC-${String(i).padStart(3, '0')}`,
      clientId: client.id,
      authority: cat === 'GST Notice' ? 'State GST Officer (Demo)' : cat === 'Income Tax Notice' ? 'CPC / Assessing Officer (Demo)' : cat === 'TDS Notice' ? 'TDS Circle (Demo)' : 'RoC Coimbatore (Demo)',
      category: cat,
      section: cat === 'GST Notice' ? 'Sec 61 ASMT-10' : cat === 'Income Tax Notice' ? 'Sec 143(1)' : cat === 'TDS Notice' ? 'Sec 200A' : 'Sec 92',
      description: `Demo notice regarding reconciliation mismatch for ${client.legalBusinessName}.`,
      receivedDate: addDaysISO(today, -randInt(5, 45)),
      responseDeadline: addDaysISO(today, idx < 4 ? -randInt(1, 5) : randInt(2, 25)),
      hearingDate: idx % 5 === 0 ? addDaysISO(today, randInt(5, 20)) : undefined,
      assignedPartnerId: client.assignedPartnerId,
      assignedEmployeeId: employees[idx % 8].id,
      priority: idx < 4 ? 'Critical' : idx < 10 ? 'High' : 'Medium',
      status: noticeStatuses[idx % noticeStatuses.length],
      responseNotes: 'Draft response under internal review.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[2].id,
      updatedBy: employees[2].id,
      isArchived: false,
    };
  });

  // 16. Audits (25), Workpapers (35), Findings (22)
  const auditTypes: AuditEngagement['auditType'][] = ['Tax Audit', 'Statutory Audit', 'Internal Audit', 'GST Assurance', 'Stock Audit'];
  const auditStages: AuditEngagement['status'][] = ['Planning', 'Document Collection', 'Fieldwork', 'Findings Preparation', 'Manager Review', 'Partner Review', 'Completed'];
  const auditEngagements: AuditEngagement[] = Array.from({ length: 25 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % 25];
    const st = auditStages[idx % auditStages.length];
    return {
      id: detId('aud', i),
      auditCode: `AUD-${currentFY.slice(2, 4)}-${String(i).padStart(3, '0')}`,
      clientId: client.id,
      auditType: auditTypes[idx % auditTypes.length],
      financialYear: currentFY,
      framework: idx % 2 === 0 ? 'Indian GAAP / AS' : 'Income Tax Act 44AB (Demo)',
      scope: `Annual ${auditTypes[idx % auditTypes.length]} engagement for ${client.legalBusinessName}.`,
      materialityAmount: randInt(100, 1500) * 1000,
      riskClassification: idx % 7 === 0 ? 'High' : idx % 3 === 0 ? 'Medium' : 'Low',
      partnerId: client.assignedPartnerId,
      managerId: employees[3].id,
      teamIds: [employees[13].id, employees[14].id],
      plannedHours: randInt(40, 160),
      actualHours: randInt(15, 130),
      professionalFee: randInt(35, 180) * 1000,
      startDate: addDaysISO(today, -randInt(10, 90)),
      targetCompletionDate: addDaysISO(today, randInt(5, 60)),
      completionPercent: st === 'Completed' ? 100 : randInt(25, 85),
      independenceConfirmed: idx % 5 !== 0,
      formType: auditTypes[idx % auditTypes.length] === 'Tax Audit' ? '3CB/3CD' : 'Audit Report',
      status: st,
      notes: 'DEMO AUDIT ENGAGEMENT — does not certify audit conclusions.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[1].id,
      updatedBy: employees[1].id,
      isArchived: false,
    };
  });

  const wpCats: Workpaper['category'][] = ['Audit Planning', 'Cash and Bank', 'Revenue', 'Purchases', 'Inventory', 'Fixed Assets', 'Taxation'];
  const workpapers: Workpaper[] = Array.from({ length: 35 }, (_, idx) => {
    const i = idx + 1;
    const aud = auditEngagements[idx % auditEngagements.length];
    const st: Workpaper['status'] = idx % 4 === 0 ? 'Approved Internally' : idx % 4 === 1 ? 'Under Review' : idx % 4 === 2 ? 'Prepared' : 'Draft';
    return {
      id: detId('wp', i),
      workpaperRef: `WP-${String(i).padStart(3, '0')}`,
      clientId: aud.clientId,
      auditEngagementId: aud.id,
      financialYear: aud.financialYear,
      category: wpCats[idx % wpCats.length],
      title: `${wpCats[idx % wpCats.length]} Substantive Testing`,
      objective: `Verify accuracy and completeness of ${wpCats[idx % wpCats.length].toLowerCase()} balances.`,
      procedurePerformed: 'Sample vouching, cutoff testing, and analytical review procedures (demo).',
      evidenceRefs: `EVD-${String(i).padStart(3, '0')}`,
      findings: idx % 5 === 0 ? 'Minor documentation gap noted for follow-up.' : 'No material exceptions noted in demo sample.',
      conclusion: 'Workpaper complete for internal review stage (demonstration material).',
      preparedById: employees[13].id,
      reviewedById: employees[3].id,
      preparationDate: addDaysISO(today, -randInt(2, 30)),
      reviewDate: st === 'Approved Internally' ? addDaysISO(today, -randInt(1, 10)) : undefined,
      status: st,
      versionNumber: 1,
      createdAt: now,
      updatedAt: now,
      createdBy: employees[13].id,
      updatedBy: employees[13].id,
      isArchived: false,
    };
  });

  const auditFindings: AuditFinding[] = Array.from({ length: 22 }, (_, idx) => {
    const i = idx + 1;
    const aud = auditEngagements[idx % auditEngagements.length];
    return {
      id: detId('af', i),
      findingRef: `AF-${String(i).padStart(3, '0')}`,
      auditEngagementId: aud.id,
      clientId: aud.clientId,
      area: wpCats[idx % wpCats.length],
      description: `Demo observation: supporting voucher trail incomplete for sample item #${i}.`,
      severity: idx % 6 === 0 ? 'Critical' : idx % 3 === 0 ? 'High' : idx % 2 === 0 ? 'Medium' : 'Low',
      financialImpact: randInt(10, 280) * 1000,
      recommendation: 'Strengthen pre-payment approval checklist and digital invoice attachment.',
      managementResponse: idx % 2 === 0 ? 'Agreed to implement revised workflow next quarter.' : '',
      responsibleEmployeeId: employees[3].id,
      targetResolutionDate: addDaysISO(today, randInt(5, 40)),
      status: idx % 4 === 0 ? 'Resolved' : idx % 3 === 0 ? 'Management Responded' : 'Open',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[3].id,
      updatedBy: employees[3].id,
      isArchived: false,
    };
  });

  // 17. Directors (20) & ROC Compliances (40)
  const companyClients = activeClients.filter((c) => c.cin || c.llpin);
  const directors: CompanyDirector[] = Array.from({ length: 20 }, (_, idx) => {
    const i = idx + 1;
    const c = companyClients[idx % companyClients.length] || activeClients[idx];
    return {
      id: detId('dir', i),
      name: `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${LAST_NAMES[idx % LAST_NAMES.length]}`,
      din: `08${String(100000 + i * 37).slice(-6)}`,
      designation: idx % 3 === 0 ? 'Managing Director' : idx % 3 === 1 ? 'Director' : 'Designated Partner',
      appointmentDate: addDaysISO(today, -randInt(400, 3200)),
      mobile: `98400${String(10000 + i * 29).slice(-5)}`,
      email: `director${i}@demo-example.in`,
      clientIds: [c.id],
      status: idx === 19 ? 'Resigned' : 'Active',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[5].id,
      updatedBy: employees[5].id,
      isArchived: false,
    };
  });

  const rocTypes: ROCCompliance['complianceType'][] = ['AOC-4', 'MGT-7', 'MGT-7A', 'ADT-1', 'DIR-3 KYC', 'DPT-3', 'MSME-1', 'LLP Form 8', 'LLP Form 11', 'Board Meeting', 'AGM'];
  const rocCompliances: ROCCompliance[] = Array.from({ length: 40 }, (_, idx) => {
    const i = idx + 1;
    const c = companyClients[idx % companyClients.length] || activeClients[idx];
    return {
      id: detId('roc', i),
      referenceNo: `ROC-${String(i).padStart(4, '0')}`,
      clientId: c.id,
      cinOrLlpin: c.cin || c.llpin || `DEMO-CIN-${i}`,
      complianceType: rocTypes[idx % rocTypes.length],
      financialYear: currentFY,
      filingPeriod: currentFY,
      dueDate: addDaysISO(today, idx < 5 ? -randInt(2, 12) : randInt(6, 75)),
      assignedEmployeeId: employees[5].id,
      reviewStatus: idx % 3 === 0 ? 'Approved Internally' : 'Pending',
      status: gstStatuses[(idx + 3) % gstStatuses.length],
      notes: 'Configurable ROC/MCA compliance demo entry.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[5].id,
      updatedBy: employees[5].id,
      isArchived: false,
    };
  });

  // 18. Bookkeeping (25), Chart of Accounts, Balanced Journal Entries, Bank Txns
  const bookkeepingAssignments: BookkeepingAssignment[] = Array.from({ length: 25 }, (_, idx) => {
    const i = idx + 1;
    const c = activeClients[idx % 25];
    return {
      id: detId('bk', i),
      referenceNo: `BK-${String(i).padStart(3, '0')}`,
      clientId: c.id,
      financialYear: currentFY,
      period: periods[idx % periods.length],
      frequency: idx % 3 === 0 ? 'Quarterly' : 'Monthly',
      assignedEmployeeId: employees[6].id,
      reviewerId: employees[1].id,
      transactionsCount: randInt(45, 420),
      bankReconciled: idx % 2 === 0,
      status: idx % 4 === 0 ? 'Completed' : idx % 4 === 1 ? 'Under Review' : idx % 4 === 2 ? 'In Progress' : 'Not Started',
      notes: 'Routine monthly bookkeeping assignment.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[6].id,
      updatedBy: employees[6].id,
      isArchived: false,
    };
  });

  // Sample chart of accounts & balanced journals for first 3 clients
  const ledgerAccounts: LedgerAccount[] = [];
  const journalEntries: JournalEntry[] = [];
  const bankTransactions: BankTransaction[] = [];

  const coaTemplate: Array<[string, string, LedgerAccount['accountType'], string]> = [
    ['1001', 'Cash in Hand', 'Assets', 'Current Assets'],
    ['1002', 'HDFC Demo Current A/c', 'Assets', 'Bank Accounts'],
    ['1100', 'Trade Receivables', 'Assets', 'Current Assets'],
    ['2001', 'Trade Payables', 'Liabilities', 'Current Liabilities'],
    ['2100', 'GST Output Payable', 'Liabilities', 'Duties & Taxes'],
    ['3001', 'Capital / Share Capital', 'Equity', 'Capital Account'],
    ['4001', 'Sales & Service Revenue', 'Income', 'Direct Income'],
    ['5001', 'Purchase of Goods', 'Expenses', 'Direct Expenses'],
    ['5100', 'Office Rent Expense', 'Expenses', 'Indirect Expenses'],
    ['5200', 'Salaries & Wages', 'Expenses', 'Indirect Expenses'],
  ];

  activeClients.slice(0, 3).forEach((c, cIdx) => {
    const clientAccts = coaTemplate.map(([code, name, accountType, group], aIdx) => ({
      id: detId(`acc-${cIdx + 1}`, aIdx + 1),
      clientId: c.id,
      code,
      name,
      group,
      accountType,
      openingBalance: accountType === 'Assets' ? (aIdx === 1 ? 250000 : 25000) : accountType === 'Equity' ? 275000 : 0,
      isActive: true,
      createdAt: now,
      updatedAt: now,
      createdBy: employees[6].id,
      updatedBy: employees[6].id,
      isArchived: false,
    }));
    ledgerAccounts.push(...clientAccts);

    // Balanced entries
    const entries: Array<[JournalEntry['voucherType'], number, number, number, string]> = [
      ['Sales', 2, 6, 185000, 'Invoice raised for textile supply (demo)'],
      ['Receipt', 1, 2, 120000, 'NEFT receipt from customer (demo)'],
      ['Purchase', 7, 3, 95000, 'Raw material purchase (demo)'],
      ['Payment', 8, 1, 28000, 'Monthly office rent paid (demo)'],
      ['Payment', 9, 1, 64000, 'Monthly staff salary disbursement (demo)'],
    ];
    entries.forEach(([vType, drIdx, crIdx, amt, narration], eIdx) => {
      journalEntries.push({
        id: detId(`jv-${cIdx + 1}`, eIdx + 1),
        clientId: c.id,
        financialYear: currentFY,
        voucherNo: `JV-${cIdx + 1}0${eIdx + 1}`,
        voucherType: vType,
        date: addDaysISO(today, -(eIdx * 4 + 2)),
        lines: [
          { accountId: clientAccts[drIdx].id, accountName: clientAccts[drIdx].name, debit: amt, credit: 0 },
          { accountId: clientAccts[crIdx].id, accountName: clientAccts[crIdx].name, debit: 0, credit: amt },
        ],
        totalDebit: amt,
        totalCredit: amt,
        narration,
        status: 'Posted',
        createdAt: now,
        updatedAt: now,
        createdBy: employees[6].id,
        updatedBy: employees[6].id,
        isArchived: false,
      });
    });

    // Bank transactions for reconciliation
    bankTransactions.push(
      { id: detId(`bt-${cIdx + 1}`, 1), clientId: c.id, date: addDaysISO(today, -6), description: 'NEFT CR CUSTOMER RECEIPT', reference: `NEFT${cIdx}01`, amount: 120000, type: 'Credit', matched: true, matchedVoucherNo: `JV-${cIdx + 1}02`, createdAt: now, updatedAt: now, createdBy: employees[6].id, updatedBy: employees[6].id, isArchived: false },
      { id: detId(`bt-${cIdx + 1}`, 2), clientId: c.id, date: addDaysISO(today, -14), description: 'IMPS DR OFFICE RENT', reference: `IMPS${cIdx}02`, amount: 28000, type: 'Debit', matched: true, matchedVoucherNo: `JV-${cIdx + 1}04`, createdAt: now, updatedAt: now, createdBy: employees[6].id, updatedBy: employees[6].id, isArchived: false },
      { id: detId(`bt-${cIdx + 1}`, 3), clientId: c.id, date: addDaysISO(today, -3), description: 'BANK CHARGES & SMS FEE', reference: `CHG${cIdx}03`, amount: 590, type: 'Debit', matched: false, createdAt: now, updatedAt: now, createdBy: employees[6].id, updatedBy: employees[6].id, isArchived: false },
    );
  });

  // 19. Payroll Assignments (20)
  const payrollAssignments: PayrollAssignment[] = Array.from({ length: 20 }, (_, idx) => {
    const i = idx + 1;
    const c = activeClients[idx % 20];
    const empCount = randInt(8, 85);
    const gross = empCount * randInt(16, 38) * 1000;
    const pf = roundMoney(gross * 0.12);
    const esi = roundMoney(gross * 0.0075);
    const pt = empCount * 208;
    const tds = roundMoney(gross * 0.04);
    const net = roundMoney(gross - pf - esi - pt - tds);
    return {
      id: detId('payr', i),
      referenceNo: `PR-${String(i).padStart(3, '0')}`,
      clientId: c.id,
      payrollMonth: today.slice(0, 7),
      employeeCount: empCount,
      grossPayroll: gross,
      pfContribution: pf,
      esiContribution: esi,
      professionalTax: pt,
      salaryTds: tds,
      netPayroll: net,
      dueDate: addDaysISO(today, randInt(-4, 18)),
      assignedEmployeeId: employees[16].id,
      reviewStatus: idx % 3 === 0 ? 'Approved Internally' : 'Pending',
      status: idx % 4 === 0 ? 'Completed' : idx % 3 === 0 ? 'Filed Internally' : idx % 2 === 0 ? 'Prepared' : 'Pending',
      notes: 'Synthetic demo payroll computation — configurable contribution rules.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[16].id,
      updatedBy: employees[16].id,
      isArchived: false,
    };
  });

  // 20. Compliance Instances (250) — guaranteed uniqueKey
  const complianceInstances: ComplianceInstance[] = [];
  const usedKeys = new Set<string>();
  const ciStatuses: ComplianceInstance['status'][] = ['Completed', 'Filing Recorded', 'Approved Internally', 'Under Review', 'In Progress', 'Documents Pending', 'Pending'];
  const priorities: ComplianceInstance['priority'][] = ['Low', 'Medium', 'High', 'Critical'];
  let ciCounter = 1;
  for (let pIdx = 0; pIdx < 4 && complianceInstances.length < 250; pIdx++) {
    for (let cIdx = 0; cIdx < activeClients.length && complianceInstances.length < 250; cIdx++) {
      const client = activeClients[cIdx];
      const tpl = complianceTemplates[(cIdx + pIdx) % complianceTemplates.length];
      const period = tpl.frequency === 'Annual' ? currentFY : periods[pIdx % periods.length];
      const uniqueKey = `${client.id}|${client.gstin || client.pan}|${tpl.id}|${period}`;
      if (usedKeys.has(uniqueKey)) continue;
      usedKeys.add(uniqueKey);

      const dueOffset =
        ciCounter <= 18
          ? -randInt(1, 16) // Overdue
          : ciCounter <= 26
            ? 0 // Due today
            : ciCounter <= 52
              ? randInt(1, 7) // Due within 7 days
              : randInt(8, 75); // Upcoming
      const st: ComplianceInstance['status'] =
        dueOffset < 0 && ciCounter % 3 !== 0 ? 'Overdue' : ciStatuses[ciCounter % ciStatuses.length];

      complianceInstances.push({
        id: detId('ci', ciCounter),
        complianceCode: `CMP-${String(ciCounter).padStart(4, '0')}`,
        clientId: client.id,
        templateId: tpl.id,
        templateName: tpl.name,
        category: tpl.category,
        formType: tpl.formType,
        registrationRef: client.gstin || client.tan || client.pan,
        financialYear: currentFY,
        filingPeriod: period,
        originalDueDate: addDaysISO(today, dueOffset),
        assignedEmployeeId: client.assignedExecutiveId,
        reviewerId: client.assignedManagerId,
        priority: dueOffset < 0 ? 'Critical' : dueOffset <= 7 ? 'High' : priorities[ciCounter % priorities.length],
        status: st,
        uniqueKey,
        notes: 'Illustrative demo compliance schedule.',
        createdAt: now,
        updatedAt: now,
        createdBy: employees[0].id,
        updatedBy: employees[0].id,
        isArchived: false,
      });
      ciCounter++;
    }
  }

  // 21. Tasks (180)
  const taskStatuses: Task['status'][] = ['To Do', 'In Progress', 'Waiting for Client', 'Waiting for Documents', 'Under Review', 'Approved', 'Completed'];
  const taskVerbs = ['Prepare', 'Review', 'Reconcile', 'Collect docs for', 'Verify', 'Draft summary for', 'Follow up on'];
  const tasks: Task[] = Array.from({ length: 180 }, (_, idx) => {
    const i = idx + 1;
    const ci = complianceInstances[idx % complianceInstances.length];
    const st = idx < 14 ? 'In Progress' : taskStatuses[idx % taskStatuses.length];
    const dueOffset = idx < 14 ? -randInt(1, 10) : randInt(0, 40);
    return {
      id: detId('tsk', i),
      taskCode: `TSK-${String(i).padStart(4, '0')}`,
      title: `${taskVerbs[idx % taskVerbs.length]} ${ci.formType} (${ci.filingPeriod})`,
      description: `Complete workflow step for ${ci.templateName}.`,
      clientId: ci.clientId,
      engagementId: engagements[idx % engagements.length].id,
      complianceInstanceId: ci.id,
      module: ci.category,
      assignedEmployeeId: employees[(idx % (employees.length - 1)) + 1].id,
      reviewerId: managers[idx % managers.length].id,
      priority: dueOffset < 0 ? 'High' : priorities[idx % priorities.length],
      startDate: addDaysISO(today, -randInt(2, 18)),
      dueDate: addDaysISO(today, dueOffset),
      estimatedHours: randInt(2, 14),
      actualHours: st === 'Completed' ? randInt(2, 12) : randInt(0, 6),
      status: st,
      checklist: [
        { id: 'c1', text: 'Verify source records', done: st === 'Completed' || st === 'Under Review' },
        { id: 'c2', text: 'Prepare working sheet', done: st === 'Completed' },
      ],
      comments: [],
      createdAt: addDaysISO(today, -randInt(3, 45)),
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived: false,
    };
  });

  // 22. Documents (150 metadata + 25 synthetic previewable text blobs)
  const docCats: DocumentCategory[] = ['KYC', 'Engagements', 'GST', 'Income Tax', 'TDS', 'Audit', 'ROC', 'Accounting', 'Payroll', 'Invoices'];
  const documents: DocumentRecord[] = [];
  const documentBlobs: DocumentBlob[] = [];
  for (let idx = 0; idx < 150; idx++) {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const cat = docCats[idx % docCats.length];
    const hasBlob = idx < 25;
    const ext = hasBlob ? 'txt' : idx % 3 === 0 ? 'pdf' : idx % 3 === 1 ? 'xlsx' : 'jpg';
    const content = `Poeage CA Practice Manager — Synthetic Demo Document\n==================================================\nDocument ID: DOC-${String(i).padStart(4, '0')}\nClient: ${client.legalBusinessName}\nCategory: ${cat}\nFinancial Year: ${currentFY}\nGenerated: ${today}\n\nNOTE: This is a fictional demonstration file containing zero real confidential data.\nCrafted By Poeage (https://poeagetechnology.com)\n`;
    const blob = hasBlob ? new Blob([content], { type: 'text/plain' }) : undefined;
    const id = detId('doc', i);
    documents.push({
      id,
      documentCode: `DOC-${String(i).padStart(4, '0')}`,
      name: `${cat.replace(/\s+/g, '_')}_${client.clientCode}_${currentFY}.${ext}`,
      title: `${cat} Supporting Record — ${client.tradeName}`,
      description: 'Synthetic demo document stored locally in browser IndexedDB.',
      clientId: client.id,
      financialYear: currentFY,
      category: cat,
      fileType: ext.toUpperCase(),
      mimeType: hasBlob ? 'text/plain' : ext === 'pdf' ? 'application/pdf' : ext === 'xlsx' ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' : 'image/jpeg',
      fileSize: hasBlob && blob ? blob.size : randInt(25, 450) * 1024,
      versionNumber: 1,
      uploadedById: employees[10].id,
      uploadDate: addDaysISO(today, -randInt(1, 90)),
      expiryDate: cat === 'KYC' ? addDaysISO(today, randInt(15, 240)) : undefined,
      tags: [cat, currentFY, 'Demo'],
      reviewStatus: idx % 4 === 0 ? 'Accepted Internally' : idx % 4 === 1 ? 'Under Review' : idx % 4 === 2 ? 'Pending' : 'Rejected',
      hasBlob,
      createdAt: addDaysISO(today, -randInt(1, 90)),
      updatedAt: now,
      createdBy: employees[10].id,
      updatedBy: employees[10].id,
      isArchived: false,
    });
    if (hasBlob && blob) {
      documentBlobs.push({ id, blob, mimeType: 'text/plain', size: blob.size, updatedAt: now });
    }
  }

  // 23. Document Requests (60)
  const drStatuses: DocumentRequest['status'][] = ['Requested', 'Partially Received', 'Received', 'Under Review', 'Completed', 'Draft'];
  const documentRequests: DocumentRequest[] = Array.from({ length: 60 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const st = drStatuses[idx % drStatuses.length];
    return {
      id: detId('dreq', i),
      requestCode: `DRQ-${String(i).padStart(4, '0')}`,
      clientId: client.id,
      relatedService: services[idx % 6].name,
      financialYear: currentFY,
      requestDate: addDaysISO(today, -randInt(2, 30)),
      dueDate: addDaysISO(today, randInt(-3, 21)),
      assignedEmployeeId: employees[10].id,
      priority: priorities[idx % priorities.length],
      items: [
        { id: 'i1', name: 'Bank Statement (Demo)', required: true, status: st === 'Completed' || st === 'Received' ? 'Accepted Internally' : 'Pending' },
        { id: 'i2', name: 'Sales & Purchase Register', required: true, status: st === 'Completed' ? 'Accepted Internally' : st === 'Partially Received' ? 'Received' : 'Pending' },
        { id: 'i3', name: 'Supporting Expense Vouchers', required: false, status: st === 'Completed' ? 'Accepted Internally' : 'Pending' },
      ],
      status: st,
      notes: 'Simulated document request — no external email/WhatsApp sent.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[10].id,
      updatedBy: employees[10].id,
      isArchived: false,
    };
  });

  // 24. Communications (80)
  const commTypes: CommunicationRecord['type'][] = ['Phone Call', 'Email Draft', 'WhatsApp Draft', 'Meeting', 'Office Visit', 'Follow-up', 'Internal Note'];
  const communications: CommunicationRecord[] = Array.from({ length: 80 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const t = commTypes[idx % commTypes.length];
    return {
      id: detId('comm', i),
      clientId: client.id,
      type: t,
      subject: `${t}: Compliance follow-up (${periods[idx % periods.length]})`,
      message: `Prepared communication note for ${client.contactPerson} regarding pending compliance documents. (Simulated record)`,
      date: addDaysISO(today, -randInt(0, 60)),
      employeeId: employees[idx % employees.length].id,
      followUpDate: idx % 3 === 0 ? addDaysISO(today, randInt(1, 14)) : undefined,
      outcome: idx % 2 === 0 ? 'Client acknowledged timeline' : 'Awaiting response',
      status: t.includes('Draft') ? 'Draft Created' : 'Manually Recorded',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[0].id,
      updatedBy: employees[0].id,
      isArchived: false,
    };
  });

  // 25. Timesheets (180)
  const timesheets: TimesheetEntry[] = Array.from({ length: 180 }, (_, idx) => {
    const i = idx + 1;
    const emp = employees[idx % employees.length];
    const eng = engagements[idx % engagements.length];
    const mins = pick([60, 90, 120, 150, 180, 240]);
    return {
      id: detId('tm', i),
      employeeId: emp.id,
      date: addDaysISO(today, -randInt(0, 45)),
      clientId: eng.clientId,
      engagementId: eng.id,
      taskId: tasks[idx % tasks.length].id,
      description: `Worked on ${eng.serviceName}`,
      startTime: '10:00',
      endTime: `${String(10 + Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}`,
      durationMinutes: mins,
      billable: idx % 5 !== 0,
      hourlyCost: emp.hourlyInternalCost,
      hourlyBillingRate: emp.hourlyBillingRate,
      approvalStatus: idx % 4 === 0 ? 'Submitted' : 'Approved',
      createdAt: now,
      updatedAt: now,
      createdBy: emp.id,
      updatedBy: emp.id,
      isArchived: false,
    };
  });

  // 26. Quotations (30)
  const quotations: Quotation[] = Array.from({ length: 30 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % 25];
    const svc = services[idx % services.length];
    const taxable = svc.standardFee;
    const tax = roundMoney(taxable * 0.18);
    const sts: Quotation['status'][] = ['Draft', 'Issued Internally', 'Accepted', 'Converted', 'Rejected'];
    return {
      id: detId('qtn', i),
      quotationNo: `QTN-${currentFY.slice(2, 4)}-${String(i).padStart(3, '0')}`,
      clientId: client.id,
      recipientName: client.legalBusinessName,
      date: addDaysISO(today, -randInt(5, 60)),
      validUntil: addDaysISO(today, randInt(10, 40)),
      lines: [{ id: 'l1', serviceId: svc.id, description: svc.name, sacCode: svc.sacCode, quantity: 1, unitPrice: taxable, discount: 0, taxRate: 18, taxableAmount: taxable, taxAmount: tax, lineTotal: taxable + tax }],
      taxableTotal: taxable,
      taxTotal: tax,
      grandTotal: taxable + tax,
      status: sts[idx % sts.length],
      terms: 'Valid for 30 days. Demonstration quotation only.',
      notes: '',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[9].id,
      updatedBy: employees[9].id,
      isArchived: false,
    };
  });

  // 27. Invoices (120) & Payments (100) — interconnected balances!
  const invoices: Invoice[] = Array.from({ length: 120 }, (_, idx) => {
    const i = idx + 1;
    const client = activeClients[idx % activeClients.length];
    const eng = engagements[idx % engagements.length];
    const svc = services[idx % services.length];
    const qty = 1;
    const unitPrice = randInt(5, 65) * 1000;
    const discount = idx % 8 === 0 ? 1000 : 0;
    const taxable = unitPrice * qty - discount;
    const tax = roundMoney(taxable * 0.18);
    const total = roundMoney(taxable + tax);
    const monthOffset = Math.floor(idx / 20); // Spread across recent 6 months
    const invDate = addDaysISO(today, -(monthOffset * 28 + randInt(1, 20)));
    const dueDate = addDaysISO(invDate, 21);
    return {
      id: detId('inv', i),
      invoiceNo: `INV-${currentFY.slice(2, 4)}-${String(i).padStart(4, '0')}`,
      clientId: client.id,
      engagementId: eng.id,
      financialYear: currentFY,
      date: invDate,
      dueDate,
      billingName: client.legalBusinessName,
      billingAddress: `${client.addressLine1}, ${client.city}, ${client.state} - ${client.pincode}`,
      billingGstin: client.gstin,
      placeOfSupply: client.state,
      lines: [
        {
          id: `line-${i}-1`,
          serviceId: svc.id,
          description: svc.name,
          sacCode: svc.sacCode,
          quantity: qty,
          unitPrice,
          discount,
          taxRate: 18,
          taxableAmount: taxable,
          taxAmount: tax,
          lineTotal: total,
        },
      ],
      taxableTotal: taxable,
      taxTotal: tax,
      invoiceTotal: total,
      amountPaid: 0,
      creditAdjusted: 0,
      outstandingBalance: total,
      status: 'Issued',
      terms: 'Demo invoice — payment tracking is simulated only.',
      notes: '',
      createdAt: invDate,
      updatedAt: now,
      createdBy: employees[9].id,
      updatedBy: employees[9].id,
      isArchived: false,
    };
  });

  const payments: Payment[] = [];
  for (let idx = 0; idx < 100; idx++) {
    const i = idx + 1;
    const inv = invoices[idx];
    const isPartial = idx >= 70; // 70 full, 30 partial, 20 unpaid
    const payAmt = isPartial ? roundMoney(inv.invoiceTotal * 0.5) : inv.invoiceTotal;
    inv.amountPaid = roundMoney(inv.amountPaid + payAmt);
    inv.outstandingBalance = Math.max(0, roundMoney(inv.invoiceTotal - inv.amountPaid - inv.creditAdjusted));
    inv.status = inv.outstandingBalance === 0 ? 'Paid' : 'Partially Paid';

    payments.push({
      id: detId('pay', i),
      receiptNo: `RCP-${currentFY.slice(2, 4)}-${String(i).padStart(4, '0')}`,
      clientId: inv.clientId,
      date: addDaysISO(inv.date, randInt(1, 14)),
      amount: payAmt,
      allocatedTotal: payAmt,
      unallocatedAdvance: 0,
      method: PAYMENT_METHODS[idx % PAYMENT_METHODS.length],
      reference: `UTR-DEMO-${700000 + i}`,
      allocations: [{ invoiceId: inv.id, invoiceNo: inv.invoiceNo, allocatedAmount: payAmt }],
      status: 'Received',
      notes: 'Simulated payment receipt.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[9].id,
      updatedBy: employees[9].id,
      isArchived: false,
    });
  }

  // Mark overdue unpaid invoices
  invoices.forEach((inv) => {
    if (inv.outstandingBalance > 0 && inv.dueDate < today && inv.status !== 'Partially Paid') {
      inv.status = 'Overdue';
    }
  });

  // 28. Credit Notes (10)
  const creditNotes: CreditNote[] = Array.from({ length: 10 }, (_, idx) => {
    const i = idx + 1;
    const inv = invoices[100 + idx];
    const taxable = 1500;
    const tax = 270;
    const total = taxable + tax;
    inv.creditAdjusted = roundMoney(inv.creditAdjusted + total);
    inv.outstandingBalance = Math.max(0, roundMoney(inv.invoiceTotal - inv.amountPaid - inv.creditAdjusted));
    return {
      id: detId('cn', i),
      creditNoteNo: `CN-${currentFY.slice(2, 4)}-${String(i).padStart(3, '0')}`,
      clientId: inv.clientId,
      invoiceId: inv.id,
      invoiceNo: inv.invoiceNo,
      date: addDaysISO(inv.date, 5),
      reason: 'Fee revision / courtesy adjustment (demo)',
      taxableAmount: taxable,
      taxAmount: tax,
      totalAmount: total,
      status: 'Applied',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[9].id,
      updatedBy: employees[9].id,
      isArchived: false,
    };
  });

  // 29. Expenses (50)
  const expenseCats: Expense['category'][] = [
    'Office Rent',
    'Employee Expenses',
    'Travel',
    'Printing',
    'Internet',
    'Software',
    'Utilities',
    'Professional Expenses',
    'Client-Reimbursable Expenses',
    'Other',
  ];
  const expenses: Expense[] = Array.from({ length: 50 }, (_, idx) => {
    const i = idx + 1;
    const cat = expenseCats[idx % expenseCats.length];
    return {
      id: detId('exp', i),
      expenseRef: `EXP-${String(i).padStart(4, '0')}`,
      category: cat,
      date: addDaysISO(today, -randInt(1, 150)),
      amount: cat === 'Office Rent' ? 45000 : randInt(12, 180) * 100,
      vendor: `${pick(BUSINESS_PREFIXES)} Services`,
      clientId: cat === 'Client-Reimbursable Expenses' ? activeClients[idx % 20].id : undefined,
      engagementId: cat === 'Client-Reimbursable Expenses' ? engagements[idx % 20].id : undefined,
      branchId: branches[idx % branches.length].id,
      paymentMethod: PAYMENT_METHODS[idx % PAYMENT_METHODS.length],
      reimbursable: cat === 'Client-Reimbursable Expenses',
      approvalStatus: idx % 5 === 0 ? 'Pending' : 'Approved',
      notes: 'Synthetic demo office expense.',
      createdAt: now,
      updatedAt: now,
      createdBy: employees[9].id,
      updatedBy: employees[9].id,
      isArchived: false,
    };
  });

  // 30. Activity Logs (50)
  const activityLogs: ActivityLog[] = Array.from({ length: 50 }, (_, idx) => {
    const emp = employees[idx % employees.length];
    const actions = ['Updated GST return', 'Uploaded document', 'Issued invoice', 'Recorded payment', 'Completed task', 'Reviewed workpaper', 'Created engagement'];
    const action = actions[idx % actions.length];
    return {
      id: detId('act', idx + 1),
      timestamp: addDaysISO(today, -Math.floor(idx / 3)) + `T${String(9 + (idx % 9)).padStart(2, '0')}:30:00.000Z`,
      actorId: emp.id,
      actorName: emp.fullName,
      action,
      module: idx % 2 === 0 ? 'Compliance' : 'Finance',
      entityType: 'Record',
      entityId: detId('cl', (idx % 20) + 1),
      summary: `${emp.fullName} — ${action} for ${activeClients[idx % 20].tradeName}`,
    };
  });

  // Commit in single atomic transaction
  await db.transaction(
    'rw',
    [
      db.settings,
      db.branches,
      db.employees,
      db.clientGroups,
      db.services,
      db.clients,
      db.leads,
      db.onboardingChecklists,
      db.kycRecords,
      db.engagements,
      db.complianceTemplates,
      db.gstRegistrations,
      db.gstReturns,
      db.gstReconciliations,
      db.taxRuleSets,
      db.incomeTaxReturns,
      db.tdsReturns,
      db.tdsTransactions,
      db.taxPayments,
      db.taxNotices,
      db.auditEngagements,
      db.workpapers,
      db.auditFindings,
      db.directors,
      db.rocCompliances,
      db.bookkeepingAssignments,
      db.ledgerAccounts,
      db.journalEntries,
      db.bankTransactions,
      db.payrollAssignments,
      db.complianceInstances,
      db.tasks,
      db.documents,
      db.documentBlobs,
      db.documentRequests,
      db.communications,
      db.timesheets,
      db.quotations,
      db.invoices,
      db.payments,
      db.creditNotes,
      db.expenses,
      db.activityLogs,
      db.notifications,
    ],
    async () => {
      if (force) {
        await Promise.all([
          db.branches.clear(),
          db.employees.clear(),
          db.clientGroups.clear(),
          db.services.clear(),
          db.clients.clear(),
          db.leads.clear(),
          db.onboardingChecklists.clear(),
          db.kycRecords.clear(),
          db.engagements.clear(),
          db.complianceTemplates.clear(),
          db.gstRegistrations.clear(),
          db.gstReturns.clear(),
          db.gstReconciliations.clear(),
          db.taxRuleSets.clear(),
          db.incomeTaxReturns.clear(),
          db.tdsReturns.clear(),
          db.tdsTransactions.clear(),
          db.taxPayments.clear(),
          db.taxNotices.clear(),
          db.auditEngagements.clear(),
          db.workpapers.clear(),
          db.auditFindings.clear(),
          db.directors.clear(),
          db.rocCompliances.clear(),
          db.bookkeepingAssignments.clear(),
          db.ledgerAccounts.clear(),
          db.journalEntries.clear(),
          db.bankTransactions.clear(),
          db.payrollAssignments.clear(),
          db.complianceInstances.clear(),
          db.tasks.clear(),
          db.documents.clear(),
          db.documentBlobs.clear(),
          db.documentRequests.clear(),
          db.communications.clear(),
          db.timesheets.clear(),
          db.quotations.clear(),
          db.invoices.clear(),
          db.payments.clear(),
          db.creditNotes.clear(),
          db.expenses.clear(),
          db.activityLogs.clear(),
          db.notifications.clear(),
        ]);
      }
      await db.settings.put(settings);
      await db.branches.bulkPut(branches);
      await db.employees.bulkPut(employees);
      await db.clientGroups.bulkPut(clientGroups);
      await db.services.bulkPut(services);
      await db.clients.bulkPut(clients);
      await db.leads.bulkPut(leads);
      await db.onboardingChecklists.bulkPut(onboardingChecklists);
      await db.kycRecords.bulkPut(kycRecords);
      await db.engagements.bulkPut(engagements);
      await db.complianceTemplates.bulkPut(complianceTemplates);
      await db.gstRegistrations.bulkPut(gstRegistrations);
      await db.gstReturns.bulkPut(gstReturns);
      await db.gstReconciliations.bulkPut(gstReconciliations);
      await db.taxRuleSets.bulkPut(taxRuleSets);
      await db.incomeTaxReturns.bulkPut(incomeTaxReturns);
      await db.tdsReturns.bulkPut(tdsReturns);
      await db.tdsTransactions.bulkPut(tdsTransactions);
      await db.taxPayments.bulkPut(taxPayments);
      await db.taxNotices.bulkPut(taxNotices);
      await db.auditEngagements.bulkPut(auditEngagements);
      await db.workpapers.bulkPut(workpapers);
      await db.auditFindings.bulkPut(auditFindings);
      await db.directors.bulkPut(directors);
      await db.rocCompliances.bulkPut(rocCompliances);
      await db.bookkeepingAssignments.bulkPut(bookkeepingAssignments);
      await db.ledgerAccounts.bulkPut(ledgerAccounts);
      await db.journalEntries.bulkPut(journalEntries);
      await db.bankTransactions.bulkPut(bankTransactions);
      await db.payrollAssignments.bulkPut(payrollAssignments);
      await db.complianceInstances.bulkPut(complianceInstances);
      await db.tasks.bulkPut(tasks);
      await db.documents.bulkPut(documents);
      await db.documentBlobs.bulkPut(documentBlobs);
      await db.documentRequests.bulkPut(documentRequests);
      await db.communications.bulkPut(communications);
      await db.timesheets.bulkPut(timesheets);
      await db.quotations.bulkPut(quotations);
      await db.invoices.bulkPut(invoices);
      await db.payments.bulkPut(payments);
      await db.creditNotes.bulkPut(creditNotes);
      await db.expenses.bulkPut(expenses);
      await db.activityLogs.bulkPut(activityLogs);
    },
  );

  return true;
}
