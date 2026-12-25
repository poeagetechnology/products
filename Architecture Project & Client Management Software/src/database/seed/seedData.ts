import { addDays, subDays, format } from 'date-fns';
import { db } from '@/database/db';
import {
  BUILDING_TYPES,
  CONSULTANT_DISCIPLINES,
  DEFAULT_DESIGN_STAGES,
  DEFAULT_PAYMENT_SCHEDULE,
  DRAWING_DISCIPLINES,
  DRAWING_TYPES,
  ISSUE_PURPOSES,
  PIPELINE_STAGES,
  PROJECT_COVER_PALETTES,
  TAMIL_NADU_LOCATIONS,
} from '@/config/constants';
import { calculateBOQLineAmount, formatDrawingNumber } from '@/services/calculations/architecture';
import type {
  ActivityLog,
  AdditionalService,
  ApprovalRequest,
  ArchitecturalDrawing,
  ArchitecturalService,
  AreaStatement,
  AttendanceRecord,
  AuthorityComment,
  BIMModel,
  BOQItem,
  Branch,
  Client,
  ClientAgreement,
  ClientContact,
  ClientInvoice,
  ClientPayment,
  ClientRequirement,
  Consultant,
  ConsultantAppointment,
  ConsultantBill,
  ConsultantDeliverable,
  Consultation,
  Contractor,
  ContractorBid,
  CoordinationIssue,
  CoordinationMeeting,
  DefectItem,
  DesignConcept,
  DesignDecision,
  DesignReview,
  DesignStage,
  DrawingMarkup,
  DrawingRevision,
  DrawingTransmittal,
  Employee,
  Enquiry,
  FeasibilityStudy,
  FeeBillingMilestone,
  FeeEstimate,
  FeeRate,
  FollowUp,
  LeaveRequest,
  MaterialApproval,
  MaterialSpecification,
  NotificationItem,
  PracticeExpense,
  PresentationBoard,
  Project,
  ProjectBrief,
  ProjectBuilding,
  ProjectDeliverable,
  ProjectDocument,
  ProjectFloor,
  ProjectMilestone,
  ProjectSite,
  ProjectSpace,
  ProjectTask,
  ReimbursableExpense,
  ResourceAllocation,
  RFI,
  SalaryRecord,
  SiteAnalysis,
  SiteInstruction,
  SiteObservationReport,
  SiteSurvey,
  SiteVisit,
  StatutoryApplication,
  SubmissionChecklistItem,
  TechnicalSubmittal,
  TenderPackage,
  TimesheetEntry,
  VariationAssessment,
} from '@/types/entities';

// Deterministic pseudo-random generator
function mulberry32(seed: number) {
  let a = seed;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PROJECT_NAMES = [
  'The Courtyard Residence',
  'Horizon Corporate Centre',
  'Terra House',
  'Northlight Residence',
  'The Banyan Courtyard',
  'Kongu Contemporary Villa',
  'Axis Commercial Complex',
  'Riverstone Retreat',
  'Meridian Business Park',
  'Greenfield International School',
  'Urban Edge Apartments',
  'The Limestone Residence',
  'Vertex Healthcare Centre',
  'Atlas Industrial Campus',
  'Willow Community Centre',
  'Casa Horizon',
  'Skyline Mixed-Use Development',
  'The Terracotta Pavilion',
  'Western Ghats Eco Retreat',
  'Nexus Research Centre',
  'Kaveri Riverside Villa',
  'Chola Heritage Hotel',
  'Nilgiri Ridge Resort',
  'Pallava Business Towers',
  'Coromandel Tech Hub',
  'Vellore Medical Pavilion',
  'Marutham Courtyard Homes',
  'Shola Forest Sanctuary',
  'Sangam Cultural Centre',
  'Indigo Retail Arcade',
];

const CLIENT_NAMES = [
  'Mr. Senthil Nathan',
  'Kovai Estates Pvt. Ltd.',
  'Sri Murugan Textiles',
  'Mrs. Lakshmi Narayanan',
  'Kongu Developers LLP',
  'Dr. Arvind Rajagopal',
  'Apex Hospitality Group',
  'Greenfield Education Trust',
  'Meridian Infra Holdings',
  'Mrs. Anitha Venkat',
  'Horizon Ventures',
  'Chera Properties',
  'Valliappan Family Trust',
  'Nila Healthcare Foundation',
  'Cauvery Agro Industries',
  'Dr. Meera Subramanian',
  'Surya Precision Tools',
  'Banyan Tree Resorts',
  'Mr. Vigneshwaran Palani',
  'Southern Logistics Park',
  'Pandya Heritage Trust',
  'Mr. Rajesh Kumar',
  'Vertex Software Solutions',
  'Karpagam Academy Trust',
  'Nilgiri Tea Estates Ltd.',
  'Mr. Suresh Babu',
  'Lotus Commercial Realty',
  'Aadhi Builders & Promoters',
  'Mrs. Deepa Krishnan',
  'Titan Retail Concepts',
  'Erode Spinning Mills',
  'Salem Steel Fab Pvt. Ltd.',
  'Dr. Karthikeyan Velu',
  'Coimbatore Club Annex',
  'Thirumalai Enterprises',
];

const CONSULTANT_ORGS = [
  { name: 'Er. Ramesh Krishnan', org: 'Axis Structural Consultants', disc: 'Structural engineering', city: 'Coimbatore' },
  { name: 'Er. Prakash Moorthy', org: 'Meridian MEP Design', disc: 'Mechanical engineering', city: 'Chennai' },
  { name: 'Ar. Divya Bharathi', org: 'Terra Landscape Studio', disc: 'Landscape architecture', city: 'Coimbatore' },
  { name: 'Er. Siva Kumar', org: 'Gridline Engineering', disc: 'Electrical engineering', city: 'Salem' },
  { name: 'QS. Mohan Raj', org: 'Horizon Quantity Consultants', disc: 'Quantity surveying', city: 'Chennai' },
  { name: 'Er. Nandhini Devi', org: 'Vertex Facade Advisory', disc: 'Facade consulting', city: 'Chennai' },
  { name: 'Dr. Arun Prasad', org: 'Greenform Environmental Design', disc: 'Sustainability consulting', city: 'Madurai' },
  { name: 'Er. Vinoth Kannan', org: 'Elevate Building Services', disc: 'HVAC', city: 'Coimbatore' },
  { name: 'Er. Balaji Natarajan', org: 'GeoCore Soil & Geotech', disc: 'Geotechnical engineering', city: 'Trichy' },
  { name: 'Er. Gopalakrishnan S', org: 'TerraLine Land Surveys', disc: 'Surveying', city: 'Erode' },
  { name: 'Er. Saravanan P', org: 'AquaFlow Plumbing Design', disc: 'Plumbing engineering', city: 'Chennai' },
  { name: 'Er. Keerthana R', org: 'SafeGuard Fire Systems', disc: 'Fire protection', city: 'Coimbatore' },
];

const CONTRACTOR_ORGS = [
  { name: 'Kovai BuildTech Pvt. Ltd.', cat: 'General building contractor', city: 'Coimbatore' },
  { name: 'Chola Civil Engineering', cat: 'Civil contractor', city: 'Chennai' },
  { name: 'Titan Structural Works', cat: 'Structural contractor', city: 'Salem' },
  { name: 'VoltEdge Electricals', cat: 'Electrical contractor', city: 'Coimbatore' },
  { name: 'HydroTech Plumbing Co.', cat: 'Plumbing contractor', city: 'Erode' },
  { name: 'CoolBreeze HVAC Systems', cat: 'HVAC contractor', city: 'Chennai' },
  { name: 'GlassForm Facade Systems', cat: 'Facade contractor', city: 'Chennai' },
  { name: 'Verdant Landscapes India', cat: 'Landscape contractor', city: 'Coimbatore' },
  { name: 'Craftline Interiors LLP', cat: 'Interior contractor', city: 'Madurai' },
  { name: 'Kaveri Infra Projects', cat: 'General building contractor', city: 'Trichy' },
  { name: 'Apex Steel & Concrete', cat: 'Structural contractor', city: 'Hosur' },
  { name: 'Premier Finishes Studio', cat: 'Specialist contractor', city: 'Tiruppur' },
];

const STAFF_LIST = [
  { code: 'EMP-001', name: 'Ar. Karthik Subramanian', desig: 'Principal architect', dept: 'Leadership', role: 'practice_owner' as const, cap: 45, alloc: 42, cost: 1800, bill: 4500, sal: 240000 },
  { code: 'EMP-002', name: 'Ar. Meenakshi Sundaram', desig: 'Principal architect', dept: 'Design Studio', role: 'principal_architect' as const, cap: 42, alloc: 40, cost: 1650, bill: 4200, sal: 220000 },
  { code: 'EMP-003', name: 'Ar. Vijay Narayanan', desig: 'Associate architect', dept: 'Design Studio', role: 'associate_architect' as const, cap: 42, alloc: 45, cost: 1150, bill: 3000, sal: 155000 },
  { code: 'EMP-004', name: 'Ar. Priya Dharshini', desig: 'Project architect', dept: 'Architecture', role: 'project_architect' as const, cap: 42, alloc: 38, cost: 850, bill: 2200, sal: 115000 },
  { code: 'EMP-005', name: 'Ar. Ashwin Kumar', desig: 'Senior architect', dept: 'Architecture', role: 'project_architect' as const, cap: 42, alloc: 44, cost: 980, bill: 2500, sal: 132000 },
  { code: 'EMP-006', name: 'Ar. Janani Ramesh', desig: 'Project architect', dept: 'Architecture', role: 'project_architect' as const, cap: 42, alloc: 36, cost: 820, bill: 2100, sal: 110000 },
  { code: 'EMP-007', name: 'Ar. Santhosh Kumar', desig: 'Junior architect', dept: 'Architecture', role: 'junior_architect' as const, cap: 42, alloc: 38, cost: 420, bill: 1200, sal: 58000 },
  { code: 'EMP-008', name: 'Ar. Sowmya Krishnan', desig: 'Junior architect', dept: 'Design Studio', role: 'junior_architect' as const, cap: 42, alloc: 34, cost: 400, bill: 1150, sal: 55000 },
  { code: 'EMP-009', name: 'R. Murugesan', desig: 'Draftsperson', dept: 'Documentation', role: 'draftsperson' as const, cap: 45, alloc: 42, cost: 360, bill: 950, sal: 48000 },
  { code: 'EMP-010', name: 'T. Senthil Kumar', desig: 'Draftsperson', dept: 'Documentation', role: 'draftsperson' as const, cap: 45, alloc: 39, cost: 340, bill: 900, sal: 46000 },
  { code: 'EMP-011', name: 'S. Deepika', desig: 'BIM coordinator', dept: 'BIM & Tech', role: 'bim_coordinator' as const, cap: 42, alloc: 46, cost: 720, bill: 1900, sal: 96000 },
  { code: 'EMP-012', name: 'K. Vignesh', desig: 'Visualization designer', dept: 'Visualization', role: 'visualization_designer' as const, cap: 42, alloc: 35, cost: 580, bill: 1600, sal: 78000 },
  { code: 'EMP-013', name: 'L. Kavitha', desig: 'Document controller', dept: 'Doc Control', role: 'document_controller' as const, cap: 42, alloc: 36, cost: 450, bill: 1100, sal: 62000 },
  { code: 'EMP-014', name: 'Ar. Pradeep Raj', desig: 'Site architect', dept: 'Construction Admin', role: 'site_architect' as const, cap: 45, alloc: 41, cost: 760, bill: 2000, sal: 102000 },
  { code: 'EMP-015', name: 'N. Revathi', desig: 'Practice manager', dept: 'Operations', role: 'practice_manager' as const, cap: 42, alloc: 38, cost: 900, bill: 1800, sal: 120000 },
  { code: 'EMP-016', name: 'A. Harish', desig: 'Business development executive', dept: 'Business Dev', role: 'bd_executive' as const, cap: 42, alloc: 32, cost: 520, bill: 1200, sal: 70000 },
  { code: 'EMP-017', name: 'M. Balasubramanian', desig: 'Accountant', dept: 'Finance', role: 'accountant' as const, cap: 42, alloc: 36, cost: 620, bill: 1400, sal: 84000 },
  { code: 'EMP-018', name: 'Ar. Harini Venkat', desig: 'Junior architect', dept: 'Design Studio', role: 'junior_architect' as const, cap: 42, alloc: 30, cost: 390, bill: 1100, sal: 52000 },
  { code: 'EMP-019', name: 'P. Arjun', desig: 'BIM modeller', dept: 'BIM & Tech', role: 'bim_coordinator' as const, cap: 42, alloc: 38, cost: 460, bill: 1250, sal: 62000 },
  { code: 'EMP-020', name: 'Ar. Gokul Nath', desig: 'Site architect', dept: 'Construction Admin', role: 'site_architect' as const, cap: 45, alloc: 37, cost: 700, bill: 1850, sal: 94000 },
];

export async function seedDemoDatabase(force = false): Promise<void> {
  if (!force) {
    const existingCount = await db.projects.count();
    if (existingCount > 0) return;
  }

  const rand = mulberry32(20260421);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const intRange = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const now = new Date();
  const iso = (d: Date) => d.toISOString();
  const ymd = (d: Date) => format(d, 'yyyy-MM-dd');

  // Clear all tables if forced
  if (force) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear();
      }
    });
  }

  // Practice Profile
  await db.practiceProfile.put({
    id: 'default',
    practiceName: 'Poeage ArchStudio Associates',
    shortName: 'Poeage ArchStudio',
    tagline: 'Design with Vision. Deliver with Precision.',
    address: '42 Race Course Road, Studio Pavilion',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pinCode: '641018',
    phone: '+91 422 490 0120',
    email: 'studio@poeagearchstudio.in',
    website: 'https://poeagetechnology.com',
    gstin: '33AAACL0000A1Z5',
    registrationNumber: 'CA/DEMO/2018/00421',
    authorizedRepresentative: 'Ar. Karthik Subramanian',
    currency: 'INR',
    defaultGstRate: 18,
    financialYearStart: '04-01',
    workingHoursPerWeek: 42,
    workingDaysPerWeek: 5.5,
    proposalValidityDays: 30,
    defaultTargetMarginPct: 35,
    minMarginWarningPct: 20,
    drawingNumberFormat: 'PROJECT-DISCIPLINE-BUILDING-LEVEL-TYPE-SEQUENCE',
    revisionScheme: 'R',
    proposalFooter:
      'Demonstration proposal generated by Poeage ArchStudio — Powered by Poeage. Not a legally binding contract.',
    invoiceFooter:
      'Demonstration professional fee invoice. Indian GST values are configurable fictional defaults.',
    updatedAt: iso(now),
  });

  // 3 Branches
  const branches: Branch[] = [
    {
      id: 'br-cbe',
      name: 'Coimbatore Head Studio',
      code: 'CBE',
      address: '42 Race Course Road, Coimbatore',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      phone: '+91 422 490 0120',
      email: 'cbe@poeagearchstudio.in',
      managerName: 'Ar. Karthik Subramanian',
      status: 'Active',
      createdAt: iso(subDays(now, 400)),
      updatedAt: iso(now),
    },
    {
      id: 'br-che',
      name: 'Chennai Design Office',
      code: 'CHE',
      address: '18 Khader Nawaz Khan Road, Nungambakkam',
      city: 'Chennai',
      state: 'Tamil Nadu',
      phone: '+91 44 4850 0190',
      email: 'che@poeagearchstudio.in',
      managerName: 'Ar. Meenakshi Sundaram',
      status: 'Active',
      createdAt: iso(subDays(now, 320)),
      updatedAt: iso(now),
    },
    {
      id: 'br-slm',
      name: 'Salem Regional Studio',
      code: 'SLM',
      address: '91 Fairlands Main Road, Salem',
      city: 'Salem',
      state: 'Tamil Nadu',
      phone: '+91 427 401 0088',
      email: 'slm@poeagearchstudio.in',
      managerName: 'Ar. Vijay Narayanan',
      status: 'Active',
      createdAt: iso(subDays(now, 210)),
      updatedAt: iso(now),
    },
  ];
  await db.branches.bulkAdd(branches);

  // Employees
  const employees: Employee[] = STAFF_LIST.map((s, idx) => ({
    id: `emp-${idx + 1}`,
    employeeCode: s.code,
    name: s.name,
    designation: s.desig,
    department: s.dept,
    mobile: `+91 98420 ${String(10000 + idx * 137).slice(0, 5)}`,
    email: `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@poeagearchstudio.in`,
    joiningDate: ymd(subDays(now, intRange(180, 1400))),
    weeklyCapacityHours: s.cap,
    allocatedHours: s.alloc,
    internalHourlyCost: s.cost,
    billingRate: s.bill,
    monthlySalary: s.sal,
    roleId: s.role,
    activeProjectsCount: intRange(2, 7),
    status: idx === 17 ? 'On leave' : 'Active',
    branchId: branches[idx % branches.length].id,
    createdAt: iso(subDays(now, 300)),
    updatedAt: iso(now),
  }));
  await db.employees.bulkAdd(employees);

  // Clients & Contacts
  const clientTypes: Client['clientType'][] = [
    'Individual',
    'Family',
    'Property developer',
    'Corporate organization',
    'Educational institution',
    'Healthcare organization',
    'Hospitality company',
    'Industrial organization',
  ];
  const clients: Client[] = CLIENT_NAMES.map((name, idx) => {
    const city = TAMIL_NADU_LOCATIONS[idx % TAMIL_NADU_LOCATIONS.length];
    const isOrg = name.includes('Ltd') || name.includes('Trust') || name.includes('Group') || name.includes('LLP') || name.includes('Holdings') || name.includes('Solutions') || name.includes('Industries');
    return {
      id: `clt-${idx + 1}`,
      clientCode: `CLT-${String(idx + 1).padStart(4, '0')}`,
      name,
      organizationName: isOrg ? name : undefined,
      clientType: isOrg ? pick(clientTypes.slice(2)) : pick(clientTypes.slice(0, 2)),
      primaryContact: isOrg ? `${name.split(' ')[0]} Representative` : name,
      designation: isOrg ? 'Director' : 'Owner',
      mobile: `+91 98400 ${String(20000 + idx * 211).slice(0, 5)}`,
      email: `client${idx + 1}@demo-arch.in`,
      billingAddress: `${12 + idx}, Anna Salai / Main Road`,
      city,
      district: city,
      state: 'Tamil Nadu',
      pinCode: `6410${String(10 + (idx % 80))}`,
      gstin: isOrg ? `33AABCK${1000 + idx}A1Z${idx % 9}` : undefined,
      paymentTerms: idx % 2 === 0 ? 'Net 15 days' : 'Net 30 days',
      preferredCommunication: pick(['Email', 'Phone', 'WhatsApp', 'In-person']),
      status: idx < 31 ? 'Active' : 'Prospect',
      branchId: branches[idx % branches.length].id,
      createdAt: iso(subDays(now, intRange(60, 400))),
      updatedAt: iso(now),
    };
  });
  await db.clients.bulkAdd(clients);

  const clientContacts: ClientContact[] = clients.slice(0, 30).map((c, idx) => ({
    id: `cc-${idx + 1}`,
    clientId: c.id,
    clientName: c.name,
    name: c.primaryContact,
    designation: c.designation ?? 'Authorized Representative',
    mobile: c.mobile,
    email: c.email,
    isPrimary: true,
    canApprove: true,
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));
  await db.clientContacts.bulkAdd(clientContacts);

  // Enquiries (45 records)
  const leadSources = ['Referral', 'Website', 'Past client', 'Architect network', 'Walk-in', 'LinkedIn', 'Exhibition'];
  const enquiries: Enquiry[] = Array.from({ length: 45 }, (_, idx) => {
    const stageObj = PIPELINE_STAGES[idx % PIPELINE_STAGES.length];
    const plotArea = intRange(2400, 45000);
    const builtUp = Math.round(plotArea * (0.9 + rand() * 1.4));
    const constBudget = builtUp * intRange(2400, 4200);
    const estFee = Math.round(constBudget * (0.04 + rand() * 0.045));
    const arch = employees[idx % 6];
    const city = TAMIL_NADU_LOCATIONS[idx % TAMIL_NADU_LOCATIONS.length];
    return {
      id: `enq-${idx + 1}`,
      enquiryNumber: `ENQ-2026-${String(idx + 1).padStart(4, '0')}`,
      clientName: clients[idx % clients.length].name,
      contactPerson: clients[idx % clients.length].primaryContact,
      mobile: clients[idx % clients.length].mobile,
      email: clients[idx % clients.length].email,
      location: `${city}, Tamil Nadu`,
      buildingType: BUILDING_TYPES[idx % BUILDING_TYPES.length],
      projectCategory: idx % 5 === 0 ? 'Renovation' : idx % 7 === 0 ? 'Interior architecture' : 'New construction',
      plotArea,
      areaUnit: 'sq.ft',
      proposedBuiltUpArea: builtUp,
      floors: intRange(1, 7),
      estimatedConstructionBudget: constBudget,
      estimatedProfessionalFee: estFee,
      leadSource: pick(leadSources),
      assignedArchitectId: arch.id,
      assignedArchitectName: arch.name,
      nextFollowUpDate: ymd(addDays(now, intRange(-4, 18))),
      lastContactDate: ymd(subDays(now, intRange(1, 20))),
      priority: pick(['Low', 'Medium', 'High', 'Critical']),
      status: stageObj.id as Enquiry['status'],
      probability: stageObj.prob,
      daysInStage: intRange(1, 28),
      initialRequirements: `Client seeking contemporary ${BUILDING_TYPES[idx % BUILDING_TYPES.length].toLowerCase()} design with natural ventilation, passive shading, and efficient circulation.`,
      convertedClientId: stageObj.id === 'Appointed' ? clients[idx % clients.length].id : undefined,
      branchId: branches[idx % branches.length].id,
      createdAt: iso(subDays(now, intRange(5, 110))),
      updatedAt: iso(now),
    };
  });
  await db.enquiries.bulkAdd(enquiries);

  // Consultations & Follow-ups
  const consultations: Consultation[] = Array.from({ length: 28 }, (_, idx) => {
    const c = clients[idx % clients.length];
    const arch = employees[idx % 6];
    const isToday = idx < 3;
    const d = isToday ? now : addDays(now, intRange(-15, 20));
    return {
      id: `con-${idx + 1}`,
      consultationNumber: `CON-2026-${String(idx + 1).padStart(4, '0')}`,
      clientId: c.id,
      clientName: c.name,
      enquiryId: enquiries[idx % enquiries.length].id,
      consultationType: pick([
        'Initial consultation',
        'Site feasibility consultation',
        'Design consultation',
        'Project brief discussion',
        'Concept presentation',
        'Design development meeting',
      ]),
      date: ymd(d),
      startTime: `${String(9 + (idx % 7)).padStart(2, '0')}:30`,
      endTime: `${String(10 + (idx % 7)).padStart(2, '0')}:30`,
      assignedArchitectId: arch.id,
      assignedArchitectName: arch.name,
      location: idx % 2 === 0 ? 'Studio Conference Room A' : `${c.city} Project Site`,
      agenda: 'Review spatial requirements, site parameters, timeline, and fee scope.',
      discussionNotes: 'Client emphasized daylighting, courtyard integration, and phased construction budget control.',
      consultationFee: idx % 3 === 0 ? 15000 : 0,
      followUpDate: ymd(addDays(d, 5)),
      status: isToday ? 'Scheduled' : d < now ? 'Completed' : 'Scheduled',
      createdAt: iso(subDays(now, 20)),
      updatedAt: iso(now),
    };
  });
  await db.consultations.bulkAdd(consultations);

  const followUps: FollowUp[] = Array.from({ length: 28 }, (_, idx) => {
    const c = clients[idx % clients.length];
    const due = addDays(now, intRange(-6, 14));
    return {
      id: `fu-${idx + 1}`,
      clientId: c.id,
      clientName: c.name,
      enquiryId: enquiries[idx % enquiries.length].id,
      followUpType: pick(['Call', 'Email', 'Meeting', 'Proposal follow-up', 'Approval reminder']),
      assignedTo: employees[idx % 8].name,
      dueDate: ymd(due),
      contactMethod: pick(['Phone', 'Email', 'In-person']),
      discussionNotes: 'Follow up on submitted scope and schedule next design review.',
      outcome: due < now ? 'Client requested revised payment schedule' : 'Awaiting call',
      nextAction: 'Send updated proposal summary',
      status: due < now && idx % 2 === 0 ? 'Overdue' : idx % 3 === 0 ? 'Completed' : 'Pending',
      createdAt: iso(subDays(now, 15)),
      updatedAt: iso(now),
    };
  });
  await db.followUps.bulkAdd(followUps);

  // Client Requirements & Project Briefs
  const requirements: ClientRequirement[] = clients.slice(0, 18).map((c, idx) => ({
    id: `req-${idx + 1}`,
    requirementNumber: `REQ-2026-${String(idx + 1).padStart(4, '0')}`,
    clientId: c.id,
    clientName: c.name,
    buildingType: BUILDING_TYPES[idx % BUILDING_TYPES.length],
    plotLocation: `${c.city}, Tamil Nadu`,
    plotArea: intRange(3200, 32000),
    proposedBuiltUpArea: intRange(4000, 48000),
    budget: intRange(12000000, 180000000),
    floors: intRange(2, 6),
    targetOccupancy: intRange(5, 250),
    preferredStyle: pick(['Contemporary Tropical', 'Minimalist Modern', 'Contextual Terracotta', 'Biophilic Corporate']),
    sustainabilityObjectives: 'Rainwater harvesting, cross ventilation, solar rooftop readiness, passive shading.',
    accessibilityNotes: 'Ramp entry, lift provision, accessible restroom on ground level.',
    spaceChecklist: ['Reception/Foyer', 'Primary Work/Living Spaces', 'Courtyard/Atrium', 'Service Core', 'Parking', 'Terrace Garden'],
    revision: idx % 3 === 0 ? 'R01' : 'R00',
    approvalStatus: idx % 4 === 0 ? 'Draft' : idx % 3 === 0 ? 'Revision requested' : 'Approved',
    createdAt: iso(subDays(now, 60)),
    updatedAt: iso(now),
  }));
  await db.clientRequirements.bulkAdd(requirements);

  // Projects (24 rich interconnected projects)
  const projectStatuses: Project['status'][] = [
    'Concept design',
    'Schematic design',
    'Design development',
    'Statutory submission',
    'Construction documentation',
    'Tender assistance',
    'Construction administration',
    'Completed',
    'Feasibility',
    'Appointed',
  ];
  const projects: Project[] = PROJECT_NAMES.slice(0, 24).map((name, idx) => {
    const client = clients[idx % clients.length];
    const city = TAMIL_NADU_LOCATIONS[idx % TAMIL_NADU_LOCATIONS.length];
    const bType = idx % 3 === 0 ? 'Villa' : idx % 3 === 1 ? 'Commercial office' : BUILDING_TYPES[idx % BUILDING_TYPES.length];
    const plotArea = intRange(3600, 48000);
    const builtUp = Math.round(plotArea * (0.9 + rand() * 1.6));
    const constBudget = builtUp * intRange(2500, 4000);
    const contractedFee = Math.round(constBudget * (0.045 + rand() * 0.035));
    const addServices = idx % 3 === 0 ? Math.round(contractedFee * 0.08) : 0;
    const status = idx === 22 || idx === 23 ? 'Completed' : projectStatuses[idx % (projectStatuses.length - 1)];
    const progress =
      status === 'Completed'
        ? 100
        : status === 'Construction administration'
          ? intRange(72, 92)
          : status === 'Tender assistance'
            ? intRange(62, 74)
            : status === 'Construction documentation'
              ? intRange(52, 68)
              : status === 'Design development'
                ? intRange(38, 54)
                : status === 'Schematic design'
                  ? intRange(24, 38)
                  : status === 'Concept design'
                    ? intRange(12, 26)
                    : intRange(5, 16);
    const startDate = subDays(now, intRange(60, 420));
    const targetDate = status === 'Completed' ? subDays(now, intRange(5, 45)) : addDays(now, intRange(30, 320));
    const principal = employees[idx % 2];
    const projArch = employees[3 + (idx % 3)];
    return {
      id: `prj-${idx + 1}`,
      projectCode: `Poeage${String(idx + 1).padStart(3, '0')}`,
      name,
      clientId: client.id,
      clientName: client.name,
      buildingType: bType,
      projectCategory: idx % 6 === 0 ? 'Renovation' : 'New construction',
      location: `${city}, Tamil Nadu`,
      city,
      state: 'Tamil Nadu',
      plotArea,
      proposedBuiltUpArea: builtUp,
      areaUnit: 'sq.ft',
      floors: intRange(2, 6),
      principalArchitectId: principal.id,
      principalArchitectName: principal.name,
      projectArchitectId: projArch.id,
      projectArchitectName: projArch.name,
      currentStage: status,
      constructionBudgetRef: constBudget,
      contractedProfessionalFee: contractedFee,
      approvedAdditionalServices: addServices,
      internalFeeBudget: Math.round(contractedFee * 0.42),
      consultantFeeBudget: Math.round(contractedFee * 0.22),
      designProgress: progress,
      startDate: ymd(startDate),
      targetCompletionDate: ymd(targetDate),
      actualCompletionDate: status === 'Completed' ? ymd(targetDate) : undefined,
      coverImage: PROJECT_COVER_PALETTES[idx % PROJECT_COVER_PALETTES.length].url,
      isFavourite: idx < 4,
      description: `Comprehensive architectural consultancy for ${name} in ${city}, covering design stages, drawing documentation, consultant coordination, and site administration.`,
      status,
      branchId: branches[idx % branches.length].id,
      createdAt: iso(startDate),
      updatedAt: iso(now),
    };
  });
  await db.projects.bulkAdd(projects);

  // Project Briefs
  const briefs: ProjectBrief[] = projects.slice(0, 18).map((p, idx) => ({
    id: `brf-${idx + 1}`,
    briefNumber: `BRF-2026-${String(idx + 1).padStart(4, '0')}`,
    clientId: p.clientId,
    clientName: p.clientName,
    projectId: p.id,
    projectName: p.name,
    buildingType: p.buildingType,
    plotArea: p.plotArea,
    proposedBuiltUpArea: p.proposedBuiltUpArea,
    estimatedBudget: p.constructionBudgetRef,
    vision: `Create a climate-responsive, timeless ${p.buildingType.toLowerCase()} anchored to its ${p.city} site context.`,
    functionalRequirements: 'Efficient spatial zoning, generous daylighting, clear service cores, and adaptable future expansion.',
    designConstraints: 'Recorded municipal setbacks, site access road width, and phased construction sequencing.',
    sustainabilityObjectives: 'Passive solar orientation, rainwater harvesting, low-emissivity glazing, and native landscaping.',
    consultantDisciplines: ['Structural engineering', 'Electrical engineering', 'Plumbing engineering', 'Landscape architecture'],
    expectedDeliverables: ['Concept presentation', 'Schematic plans', 'Design development set', 'Construction drawings', 'Site observation reports'],
    revision: idx % 4 === 0 ? 'R01' : 'R00',
    preparedBy: p.projectArchitectName,
    approvalStatus: idx % 5 === 0 ? 'Client review' : 'Approved',
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.projectBriefs.bulkAdd(briefs);

  // Architectural Service Catalogue
  const services: ArchitecturalService[] = [
    { code: 'SRV-001', name: 'Architectural Consultation & Feasibility', cat: 'Feasibility study', method: 'Fixed professional fee', fee: 85000, hrs: 40 },
    { code: 'SRV-002', name: 'Site Survey Review & Site Analysis', cat: 'Site analysis', method: 'Fixed professional fee', fee: 65000, hrs: 32 },
    { code: 'SRV-003', name: 'Area Programming & Space Planning', cat: 'Area programming', method: 'Per sq.ft', fee: 12, hrs: 45 },
    { code: 'SRV-004', name: 'Concept Design Package', cat: 'Concept design', method: 'Percentage of construction cost', fee: 1.0, hrs: 90 },
    { code: 'SRV-005', name: 'Schematic Design & Massing', cat: 'Schematic design', method: 'Percentage of construction cost', fee: 1.2, hrs: 120 },
    { code: 'SRV-006', name: 'Design Development & Detailing', cat: 'Design development', method: 'Percentage of construction cost', fee: 1.5, hrs: 180 },
    { code: 'SRV-007', name: '3D Architectural Visualization', cat: 'Architectural visualization', method: 'Per deliverable', fee: 45000, hrs: 35 },
    { code: 'SRV-008', name: 'Good-for-Construction Drawings', cat: 'Construction documentation', method: 'Percentage of construction cost', fee: 1.8, hrs: 220 },
    { code: 'SRV-009', name: 'Statutory Submission Assistance', cat: 'Statutory submission assistance', method: 'Fixed professional fee', fee: 120000, hrs: 60 },
    { code: 'SRV-010', name: 'Consultant Coordination', cat: 'Consultant coordination', method: 'Retainer', fee: 75000, hrs: 50 },
    { code: 'SRV-011', name: 'Tender Documentation & Bid Evaluation', cat: 'Tender documentation', method: 'Fixed professional fee', fee: 150000, hrs: 70 },
    { code: 'SRV-012', name: 'Construction Administration & Site Visits', cat: 'Construction administration', method: 'Per site visit', fee: 15000, hrs: 8 },
    { code: 'SRV-013', name: 'Landscape Architecture Design', cat: 'Landscape design', method: 'Per sq.ft', fee: 18, hrs: 60 },
    { code: 'SRV-014', name: 'Interior Architecture Package', cat: 'Interior architecture', method: 'Per sq.ft', fee: 95, hrs: 140 },
    { code: 'SRV-015', name: 'As-Built Record Documentation', cat: 'As-built documentation', method: 'Fixed professional fee', fee: 90000, hrs: 48 },
  ].map((s, idx) => ({
    id: `srv-${idx + 1}`,
    serviceCode: s.code,
    name: s.name,
    category: s.cat,
    description: `Configurable demonstration service scope for ${s.name.toLowerCase()}.`,
    pricingMethod: s.method as ArchitecturalService['pricingMethod'],
    standardFee: s.fee,
    standardHourlyRate: 1800,
    estimatedHours: s.hrs,
    includedRevisions: 2,
    includedSiteVisits: s.cat === 'Construction administration' ? 12 : 2,
    includedDeliverables: ['PDF Drawing Set', 'Presentation Board', 'Review Minutes'],
    exclusions: 'Statutory fees, soil testing, and external authority charges.',
    status: 'Active',
    createdAt: iso(subDays(now, 300)),
    updatedAt: iso(now),
  }));
  await db.services.bulkAdd(services);

  // Fee Rate Library
  const feeRates: FeeRate[] = STAFF_LIST.slice(0, 12).map((s, idx) => ({
    id: `rate-${idx + 1}`,
    rateCode: `RAT-${String(idx + 1).padStart(3, '0')}`,
    designation: s.desig,
    category: s.dept,
    experienceCategory: s.sal > 130000 ? 'Senior / Leadership' : s.sal > 75000 ? 'Mid-Level' : 'Junior / Support',
    pricingMethod: 'Hourly rate',
    internalHourlyCost: s.cost,
    overheadAllocation: Math.round(s.cost * 0.25),
    billingRate: s.bill,
    targetMarginPct: Number((((s.bill - s.cost) / s.bill) * 100).toFixed(1)),
    effectiveDate: '2026-04-01',
    status: 'Active',
    createdAt: iso(subDays(now, 90)),
    updatedAt: iso(now),
  }));
  await db.feeRates.bulkAdd(feeRates);

  // Fee Estimates
  const feeEstimates: FeeEstimate[] = projects.slice(0, 12).map((p, idx) => {
    const internalCost = Math.round(p.contractedProfessionalFee * 0.36);
    const consultantCost = Math.round(p.contractedProfessionalFee * 0.2);
    const overhead = Math.round((internalCost + consultantCost) * 0.15);
    const totalCost = internalCost + consultantCost + overhead;
    const profit = p.contractedProfessionalFee - totalCost;
    const margin = Number(((profit / p.contractedProfessionalFee) * 100).toFixed(1));
    return {
      id: `est-${idx + 1}`,
      estimateNumber: `EST-2026-${String(idx + 1).padStart(4, '0')}`,
      clientName: p.clientName,
      projectName: p.name,
      buildingType: p.buildingType,
      method: pick(['Fixed', 'Percentage', 'Area-based', 'Hybrid']),
      plotArea: p.plotArea,
      builtUpArea: p.proposedBuiltUpArea,
      constructionBudget: p.constructionBudgetRef,
      feePercentage: 5.5,
      estimatedHours: intRange(450, 1800),
      internalDesignCost: internalCost,
      consultantCost,
      travelAndOverhead: overhead,
      totalEstimatedCost: totalCost,
      proposedFee: p.contractedProfessionalFee,
      grossProfit: profit,
      grossMarginPct: margin,
      taxRate: 18,
      finalFeeWithTax: Math.round(p.contractedProfessionalFee * 1.18),
      status: idx < 8 ? 'Converted to Proposal' : 'Reviewed',
      createdAt: iso(subDays(now, 60)),
      updatedAt: iso(now),
    };
  });
  await db.feeEstimates.bulkAdd(feeEstimates);

  // Proposals (including revisions)
  const proposals: import('@/types/entities').Proposal[] = [];
  for (let idx = 0; idx < 22; idx++) {
    const p = projects[idx % projects.length];
    const baseNum = `AP-2026-${String(idx + 1).padStart(4, '0')}`;
    const baseFee = p.contractedProfessionalFee;
    const discount = idx % 4 === 0 ? Math.round(baseFee * 0.04) : 0;
    const net = baseFee - discount;
    const taxAmt = Math.round(net * 0.18);
    const status: import('@/types/entities').Proposal['status'] =
      idx < 10 ? 'Accepted' : idx < 15 ? 'Issued locally' : idx < 18 ? 'Negotiation' : idx === 18 ? 'Expired' : 'Draft';
    proposals.push({
      id: `prop-${idx + 1}`,
      proposalNumber: `${baseNum}-R00`,
      baseNumber: baseNum,
      revision: 'R00',
      clientId: p.clientId,
      clientName: p.clientName,
      projectId: p.id,
      projectName: p.name,
      buildingType: p.buildingType,
      location: p.location,
      template: pick([
        'Architectural Signature',
        'Technical Practice',
        'Residential Design',
        'Corporate & Institutional',
      ]),
      pricingMethod: idx % 2 === 0 ? 'Percentage of construction cost' : 'Fixed professional fee',
      constructionBudget: p.constructionBudgetRef,
      baseFee,
      additionalServiceFees: 0,
      discount,
      taxRate: 18,
      taxAmount: taxAmt,
      professionalFee: net,
      internalEstimatedCost: Math.round(net * 0.58),
      expectedMarginPct: 42,
      proposalDate: ymd(subDays(now, intRange(10, 120))),
      validityDate: ymd(addDays(now, status === 'Expired' ? -10 : 25)),
      preparedBy: p.principalArchitectName,
      scopeItems: [
        'Site analysis & feasibility study',
        'Concept & schematic design',
        'Design development & 3D massing',
        'Construction documentation',
        'Consultant coordination',
        'Periodic construction observation visits',
      ],
      deliverables: [
        'Concept Presentation Boards',
        'Schematic Floor Plans & Elevations',
        'Area Statements',
        'GFC Architectural Drawings',
        'Site Observation Reports',
      ],
      inclusions: ['2 design revisions per stage', 'Online coordination reviews', 'PDF drawing sets'],
      exclusions: ['Statutory application fees', 'Soil / geotechnical testing', 'Topographical survey charges'],
      paymentSchedule: DEFAULT_PAYMENT_SCHEDULE.map((s) => ({
        stage: s.stage,
        percentage: s.percentage,
        amount: Math.round((net * s.percentage) / 100),
      })),
      includedRevisions: 2,
      includedSiteVisits: 12,
      acceptedDate: status === 'Accepted' ? ymd(subDays(now, intRange(5, 80))) : undefined,
      acceptedBy: status === 'Accepted' ? p.clientName : undefined,
      isCurrentVersion: true,
      isImmutable: status === 'Accepted',
      status,
      createdAt: iso(subDays(now, 80)),
      updatedAt: iso(now),
    });
  }
  await db.proposals.bulkAdd(proposals);

  // Agreements & Additional Services
  const agreements: ClientAgreement[] = projects.slice(0, 16).map((p, idx) => ({
    id: `agr-${idx + 1}`,
    agreementNumber: `AGR-2026-${String(idx + 1).padStart(4, '0')}`,
    clientId: p.clientId,
    clientName: p.clientName,
    projectId: p.id,
    projectName: p.name,
    proposalId: proposals[idx]?.id,
    proposalRef: proposals[idx]?.proposalNumber,
    agreementType: 'Full Architectural Consultancy Agreement',
    appointmentDate: p.startDate,
    effectiveDate: p.startDate,
    agreementValue: p.contractedProfessionalFee,
    principalArchitect: p.principalArchitectName,
    includedRevisions: 2,
    includedSiteVisits: 12,
    status: p.status === 'Completed' ? 'Completed' : 'Active',
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.agreements.bulkAdd(agreements);

  const additionalServices: AdditionalService[] = projects.slice(0, 12).map((p, idx) => ({
    id: `asv-${idx + 1}`,
    authorizationNumber: `ASV-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    clientId: p.clientId,
    clientName: p.clientName,
    agreementRef: agreements[idx]?.agreementNumber,
    serviceCategory: pick(['Additional design revisions', 'Additional visualization', 'Additional floor design', 'Additional site visits']),
    description: 'Client-requested scope expansion beyond base architectural appointment.',
    reason: 'Revised spatial requirements during design development stage.',
    estimatedHours: intRange(20, 80),
    additionalConsultantCost: intRange(0, 35000),
    additionalFee: intRange(45000, 220000),
    taxRate: 18,
    scheduleImpactDays: intRange(7, 21),
    requestedDate: ymd(subDays(now, intRange(5, 45))),
    approvedDate: idx < 7 ? ymd(subDays(now, intRange(2, 20))) : undefined,
    status: idx < 7 ? 'Approved' : idx < 10 ? 'Client approval pending' : 'Draft',
    createdAt: iso(subDays(now, 30)),
    updatedAt: iso(now),
  }));
  await db.additionalServices.bulkAdd(additionalServices);

  // Buildings, Floors, Spaces
  const buildings: ProjectBuilding[] = [];
  const floors: ProjectFloor[] = [];
  const spaces: ProjectSpace[] = [];
  projects.slice(0, 12).forEach((p, pi) => {
    const bId = `bld-${pi + 1}`;
    buildings.push({
      id: bId,
      projectId: p.id,
      projectName: p.name,
      buildingCode: 'B01',
      name: `${p.name} — Main Block`,
      buildingType: p.buildingType,
      levels: p.floors,
      proposedFootprint: Math.round(p.proposedBuiltUpArea / Math.max(1, p.floors)),
      proposedGrossFloorArea: p.proposedBuiltUpArea,
      createdAt: p.createdAt,
      updatedAt: iso(now),
    });
    const flNames = ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'];
    for (let fi = 0; fi < Math.min(p.floors, 3); fi++) {
      const fId = `flr-${pi + 1}-${fi + 1}`;
      const flCode = fi === 0 ? 'GF' : fi === 1 ? 'FF' : 'SF';
      floors.push({
        id: fId,
        projectId: p.id,
        projectName: p.name,
        buildingId: bId,
        buildingName: `${p.name} — Main Block`,
        floorCode: flCode,
        name: flNames[fi],
        levelNumber: fi,
        floorToFloorHeightFt: 11,
        proposedArea: Math.round(p.proposedBuiltUpArea / Math.min(p.floors, 3)),
        purpose: fi === 0 ? 'Public / Arrival / Core' : 'Primary Occupied Floor',
        createdAt: p.createdAt,
        updatedAt: iso(now),
      });
      ['Reception / Living', 'Primary Suite / Workspace', 'Circulation & Core'].forEach((spName, si) => {
        const reqA = intRange(280, 950);
        spaces.push({
          id: `spc-${pi + 1}-${fi + 1}-${si + 1}`,
          projectId: p.id,
          projectName: p.name,
          buildingId: bId,
          floorId: fId,
          floorName: flNames[fi],
          department: fi === 0 ? 'Arrival' : 'Operations',
          functionalZone: si === 2 ? 'Circulation' : 'Habitable / Work',
          spaceCategory: si === 2 ? 'Circulation' : 'Habitable space',
          spaceName: spName,
          quantity: 1,
          requiredAreaPerSpace: reqA,
          proposedAreaPerSpace: Math.round(reqA * (0.94 + rand() * 0.14)),
          occupancy: intRange(4, 30),
          status: si === 0 ? 'Approved' : 'Reviewed',
          createdAt: p.createdAt,
          updatedAt: iso(now),
        });
      });
    }
  });
  await db.buildings.bulkAdd(buildings);
  await db.floors.bulkAdd(floors);
  await db.spaces.bulkAdd(spaces);

  // Design Stages (for top 10 projects)
  const designStages: DesignStage[] = [];
  projects.slice(0, 10).forEach((p, pi) => {
    DEFAULT_DESIGN_STAGES.forEach((ds, si) => {
      const donePct = si * 8.3 < p.designProgress ? 100 : si * 8.3 < p.designProgress + 10 ? 55 : 0;
      designStages.push({
        id: `stg-${pi + 1}-${si + 1}`,
        projectId: p.id,
        projectName: p.name,
        stageCode: ds.code,
        name: ds.name,
        sequence: si + 1,
        responsibleArchitect: p.projectArchitectName,
        plannedStart: ymd(addDays(new Date(p.startDate), si * 24)),
        plannedCompletion: ymd(addDays(new Date(p.startDate), (si + 1) * 24)),
        actualCompletion: donePct === 100 ? ymd(addDays(new Date(p.startDate), (si + 1) * 22)) : undefined,
        weight: ds.weight,
        progress: donePct,
        deliverablesTotal: 3,
        deliverablesCompleted: donePct === 100 ? 3 : donePct > 0 ? 1 : 0,
        feeAllocationPct: ds.feePct,
        feeAllocationAmount: Math.round((p.contractedProfessionalFee * ds.feePct) / 100),
        status: donePct === 100 ? 'Completed' : donePct > 0 ? 'In progress' : 'Not started',
        createdAt: p.createdAt,
        updatedAt: iso(now),
      });
    });
  });
  await db.designStages.bulkAdd(designStages);

  // Milestones, Deliverables, Tasks
  const milestones: ProjectMilestone[] = projects.slice(0, 12).flatMap((p, pi) =>
    ['Concept Sign-off', 'Statutory Submission', 'GFC Issue', 'Practical Completion'].map((mName, mi) => ({
      id: `mil-${pi + 1}-${mi + 1}`,
      projectId: p.id,
      projectName: p.name,
      milestoneCode: `M${mi + 1}`,
      name: mName,
      designStage: ['Concept design', 'Statutory submission preparation', 'Detailed construction documentation', 'Project completion'][mi],
      responsiblePerson: p.projectArchitectName,
      baselineDate: ymd(addDays(new Date(p.startDate), (mi + 1) * 45)),
      plannedDate: ymd(addDays(new Date(p.startDate), (mi + 1) * 48)),
      weight: 25,
      isFeeMilestone: mi < 3,
      status: mi === 0 ? 'Completed' : mi === 1 ? 'In progress' : 'Not started',
      createdAt: p.createdAt,
      updatedAt: iso(now),
    })),
  );
  await db.milestones.bulkAdd(milestones);

  const deliverables: ProjectDeliverable[] = Array.from({ length: 48 }, (_, idx) => {
    const p = projects[idx % 12];
    const planned = addDays(now, intRange(-12, 30));
    const status: ProjectDeliverable['status'] =
      idx % 5 === 0 ? 'Overdue' : idx % 4 === 0 ? 'Approved' : idx % 3 === 0 ? 'Review pending' : 'In progress';
    return {
      id: `del-${idx + 1}`,
      deliverableNumber: `DEL-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      designStage: pick(['Concept design', 'Schematic design', 'Design development', 'Detailed construction documentation']),
      discipline: pick(['Architecture', 'Structure', 'MEP', 'Landscape']),
      deliverableType: pick(['Concept presentation', 'Schematic drawings', 'Architectural details', 'Tender package', 'Area statement']),
      title: `${p.projectCode} — ${pick(['Floor Plan Package', 'Elevation Study', 'Wall Section Set', 'Facade Detail Pack', 'Door/Window Schedule'])}`,
      assignedTo: employees[idx % 10].name,
      plannedIssueDate: ymd(planned),
      revision: idx % 3 === 0 ? 'R01' : 'R00',
      status,
      createdAt: iso(subDays(now, 25)),
      updatedAt: iso(now),
    };
  });
  await db.deliverables.bulkAdd(deliverables);

  const tasks: ProjectTask[] = Array.from({ length: 48 }, (_, idx) => {
    const p = projects[idx % 12];
    return {
      id: `tsk-${idx + 1}`,
      taskNumber: `TSK-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      designStage: pick(['Concept design', 'Schematic design', 'Design development', 'Construction documentation']),
      category: pick(['Architectural drafting', 'Design review', 'Consultant coordination', 'Visualization', 'Client communication']),
      title: pick([
        'Update ground floor core dimensions',
        'Prepare north elevation sun-breaker study',
        'Coordinate beam depths with structural consultant',
        'Finalize courtyard landscape paving layout',
        'Resolve staircase headroom detail',
        'Issue revised toilet tile layout sheet',
      ]),
      description: 'Assigned architectural studio production task linked to active stage deliverables.',
      assignedTo: employees[idx % 12].name,
      startDate: ymd(subDays(now, intRange(1, 12))),
      dueDate: ymd(addDays(now, intRange(-4, 18))),
      estimatedHours: intRange(4, 28),
      actualHours: intRange(2, 24),
      priority: pick(['Low', 'Medium', 'High', 'Critical']),
      status: pick(['To do', 'In progress', 'Under review', 'Blocked', 'Completed']),
      createdAt: iso(subDays(now, 15)),
      updatedAt: iso(now),
    };
  });
  await db.tasks.bulkAdd(tasks);

  // Site, Surveys, Analysis, Feasibility, Area Statements
  const sites: ProjectSite[] = projects.slice(0, 14).map((p, idx) => ({
    id: `sit-${idx + 1}`,
    siteCode: `SIT-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    address: `Plot ${12 + idx}, ${p.location}`,
    surveyRef: `S.F. No. ${120 + idx}/2A`,
    plotArea: p.plotArea,
    areaUnit: 'sq.ft',
    plotWidth: 60 + (idx % 5) * 20,
    plotDepth: Math.round(p.plotArea / (60 + (idx % 5) * 20)),
    northDirection: pick(['0° (True North)', '12° East', '8° West', '35° East']),
    roadWidthFt: pick([30, 40, 60, 80]),
    existingStructures: idx % 3 === 0 ? 'Old compound wall & borewell' : 'Vacant level plot',
    utilitiesAvailable: 'Municipal water, 3-phase power line, storm drain access',
    status: idx < 10 ? 'Verified internally' : 'Recorded',
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.sites.bulkAdd(sites);

  const surveys: SiteSurvey[] = sites.map((s, idx) => ({
    id: `sur-${idx + 1}`,
    surveyRef: `SUR-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: s.projectId,
    projectName: s.projectName,
    surveyType: idx % 2 === 0 ? 'Topographical survey' : 'Boundary survey',
    surveyDate: ymd(subDays(now, intRange(15, 90))),
    surveyor: 'TerraLine Land Surveys',
    drawingRef: `TS-${2026}-${idx + 1}`,
    recordedPlotArea: s.plotArea,
    status: idx < 10 ? 'Verified internally' : 'Under review',
    createdAt: s.createdAt,
    updatedAt: iso(now),
  }));
  await db.surveys.bulkAdd(surveys);

  const siteAnalyses: SiteAnalysis[] = projects.slice(0, 10).flatMap((p, pi) =>
    ['Sun orientation', 'Wind direction', 'Views & privacy', 'Drainage'].map((cat, ci) => ({
      id: `sa-${pi + 1}-${ci + 1}`,
      projectId: p.id,
      projectName: p.name,
      category: cat,
      observation: `Recorded field observation for ${cat.toLowerCase()} at ${p.city} site.`,
      designImplication: 'Orient primary openings away from harsh west sun; frame prevailing SW breeze.',
      priority: ci < 2 ? 'High' : 'Medium',
      recordedBy: p.projectArchitectName,
      reviewStatus: 'Reviewed',
      createdAt: p.createdAt,
      updatedAt: iso(now),
    })),
  );
  await db.siteAnalyses.bulkAdd(siteAnalyses);

  const feasibilityStudies: FeasibilityStudy[] = sites.slice(0, 10).map((s, idx) => ({
    id: `fea-${idx + 1}`,
    studyRef: `FEA-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: s.projectId,
    projectName: s.projectName,
    proposedDevelopmentType: projects[idx].buildingType,
    plotArea: s.plotArea,
    estimatedDevelopmentArea: projects[idx].proposedBuiltUpArea,
    estimatedConstructionCost: projects[idx].constructionBudgetRef,
    studyDate: ymd(subDays(now, intRange(10, 60))),
    permissibleFsi: 2.0,
    proposedFsi: Number((projects[idx].proposedBuiltUpArea / s.plotArea).toFixed(2)),
    maxCoveragePct: 60,
    proposedCoveragePct: intRange(38, 56),
    frontSetback: 15,
    rearSetback: 10,
    leftSetback: 8,
    rightSetback: 8,
    plotWidth: s.plotWidth,
    plotDepth: s.plotDepth,
    ruleSourceRef: 'Demo Recorded Development Parameter Ref (verify with local authority)',
    recommendation: 'Proceed with Concept Design Option A incorporating central courtyard.',
    status: idx < 6 ? 'Completed' : 'Under review',
    createdAt: s.createdAt,
    updatedAt: iso(now),
  }));
  await db.feasibilityStudies.bulkAdd(feasibilityStudies);

  const areaStatements: AreaStatement[] = projects.slice(0, 10).flatMap((p, pi) =>
    [
      { cat: 'Built-up area', l: 60, w: 40, qty: 1, ded: 120 },
      { cat: 'Carpet area', l: 52, w: 34, qty: 1, ded: 60 },
      { cat: 'Circulation area', l: 28, w: 12, qty: 1, ded: 0 },
    ].map((row, ri) => {
      const gross = row.l * row.w * row.qty;
      return {
        id: `ars-${pi + 1}-${ri + 1}`,
        statementRef: `ARS-2026-${String(pi * 3 + ri + 1).padStart(4, '0')}`,
        projectId: p.id,
        projectName: p.name,
        buildingName: 'Main Block',
        floorName: ri === 0 ? 'Ground Floor' : 'First Floor',
        areaCategory: row.cat,
        measurementMethod: 'Rectangular',
        length: row.l,
        width: row.w,
        quantity: row.qty,
        grossMeasuredArea: gross,
        deductions: row.ded,
        netArea: gross - row.ded,
        areaUnit: 'sq.ft',
        drawingRef: `${p.projectCode}-ARC-B01-GF-PLN-001`,
        revision: 'R01',
        verificationStatus: ri === 0 ? 'Approved' : 'Verified internally',
        createdAt: p.createdAt,
        updatedAt: iso(now),
      };
    }),
  );
  await db.areaStatements.bulkAdd(areaStatements);

  // Design Studio Records
  const concepts: DesignConcept[] = projects.slice(0, 12).map((p, idx) => ({
    id: `des-${idx + 1}`,
    conceptRef: `DES-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    title: `${p.name} — Option ${idx % 2 === 0 ? 'A: Courtyard Spine' : 'B: Terraced Pavilion'}`,
    designDirection: pick(['Tropical Contemporary', 'Exposed Brick & Concrete', 'Minimalist Courtyard', 'Biophilic Modern']),
    narrative: 'Spatial sequence progresses from shaded arrival veranda into double-height volume framed by greenery.',
    siteResponse: 'Stepped massing follows prevailing breezes and preserves existing site trees.',
    materialDirection: 'Wire-cut terracotta, lime plaster, Kota limestone flooring, teak louvers.',
    estimatedArea: p.proposedBuiltUpArea,
    estimatedBudgetRef: p.constructionBudgetRef,
    assignedArchitect: p.projectArchitectName,
    revision: idx % 3 === 0 ? 'R01' : 'R00',
    submissionDate: ymd(subDays(now, intRange(8, 55))),
    approvalStatus: idx < 7 ? 'Approved' : idx < 10 ? 'Presented' : 'Internal review',
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.designConcepts.bulkAdd(concepts);

  const presentationBoards: PresentationBoard[] = projects.slice(0, 8).map((p, idx) => ({
    id: `brd-${idx + 1}`,
    boardRef: `PRS-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    title: `${p.name} — Concept Board`,
    boardType: idx % 2 === 0 ? 'Concept design board' : 'Material presentation',
    preset: 'A3',
    orientation: 'Landscape',
    designStage: 'Concept design',
    assignedArchitect: p.projectArchitectName,
    revision: 'R01',
    backgroundColor: '#f8f8f6',
    approvalStatus: idx < 4 ? 'Approved' : 'Draft',
    objects: [
      { id: `obj-1`, type: 'rect', x: 30, y: 28, width: 740, height: 64, fill: '#243b53', zIndex: 1 },
      { id: `obj-2`, type: 'text', x: 48, y: 46, width: 520, height: 32, text: `${p.name.toUpperCase()}  |  CONCEPT BOARD`, fontSize: 18, fontWeight: '700', color: '#ffffff', zIndex: 2 },
      { id: `obj-3`, type: 'image-placeholder', x: 30, y: 112, width: 440, height: 260, fill: '#e9edf0', stroke: '#bfc9d1', text: 'ELEVATION / RENDER VIEW', imageUrl: p.coverImage, zIndex: 3 },
      { id: `obj-4`, type: 'swatch', x: 495, y: 112, width: 120, height: 110, fill: '#b85c38', text: 'Terracotta Cladding', zIndex: 4 },
      { id: `obj-5`, type: 'swatch', x: 635, y: 112, width: 120, height: 110, fill: '#c8c3b8', text: 'Honed Limestone', zIndex: 5 },
      { id: `obj-6`, type: 'swatch', x: 495, y: 242, width: 120, height: 110, fill: '#243b53', text: 'Anodized Navy Frame', zIndex: 6 },
      { id: `obj-7`, type: 'swatch', x: 635, y: 242, width: 120, height: 110, fill: '#36775e', text: 'Native Landscape', zIndex: 7 },
      { id: `obj-8`, type: 'label', x: 30, y: 392, width: 725, height: 80, fill: '#ffffff', stroke: '#d9e0e5', text: `Design Narrative: Climate-responsive massing tailored to ${p.city} context with shaded courtyards, passive cross-ventilation, and tactile local material palette.`, fontSize: 12, color: '#17212b', zIndex: 8 },
    ],
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.presentationBoards.bulkAdd(presentationBoards);

  const designReviews: DesignReview[] = projects.slice(0, 12).map((p, idx) => ({
    id: `drv-${idx + 1}`,
    reviewRef: `DRW-REV-${String(idx + 1).padStart(3, '0')}`,
    projectId: p.id,
    projectName: p.name,
    designStage: pick(['Concept design', 'Schematic design', 'Design development']),
    title: `${p.projectCode} Stage Design Review`,
    reviewType: pick(['Internal architectural', 'Principal review', 'Consultant coordination', 'Client review']),
    reviewer: p.principalArchitectName,
    reviewDate: ymd(subDays(now, intRange(2, 35))),
    openComments: intRange(0, 6),
    commentsSummary: 'Verify louver depth along west facade and align core wall thickness with structural grid.',
    status: idx % 3 === 0 ? 'Closed' : idx % 2 === 0 ? 'Action required' : 'Under review',
    createdAt: iso(subDays(now, 20)),
    updatedAt: iso(now),
  }));
  await db.designReviews.bulkAdd(designReviews);

  const designDecisions: DesignDecision[] = projects.slice(0, 12).map((p, idx) => ({
    id: `ddc-${idx + 1}`,
    decisionRef: `DEC-2026-${String(idx + 1).padStart(3, '0')}`,
    projectId: p.id,
    projectName: p.name,
    topic: pick(['Facade material', 'Courtyard skylight', 'Staircase geometry', 'Window glazing specification', 'Compound wall finish']),
    description: 'Confirmed selected architectural option following cost and daylight review.',
    selectedOption: pick(['Double-glazed low-E aluminium frame', 'Exposed concrete soffit with recessed track', 'Flamed granite treads with MS railing']),
    rationale: 'Balances thermal comfort, maintenance durability, and budget alignment.',
    decisionMaker: p.clientName,
    decisionDate: ymd(subDays(now, intRange(3, 40))),
    costImpact: pick(['None', 'Low', 'Moderate']),
    scheduleImpact: pick(['None', 'Minor']),
    status: idx < 8 ? 'Closed' : 'Verified',
    createdAt: iso(subDays(now, 20)),
    updatedAt: iso(now),
  }));
  await db.designDecisions.bulkAdd(designDecisions);

  const approvalRequests: ApprovalRequest[] = projects.slice(0, 16).map((p, idx) => ({
    id: `apr-${idx + 1}`,
    approvalRef: `APR-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    designStage: pick(['Concept design', 'Schematic design', 'Design development', 'Construction documentation']),
    approvalType: pick(['Concept design', 'Schematic design', 'Material selection', 'Architectural drawing', 'Project brief']),
    relatedDocument: `${p.projectCode} Presentation / Drawing Pack`,
    revision: idx % 3 === 0 ? 'R01' : 'R00',
    requestedDate: ymd(subDays(now, intRange(2, 30))),
    dueDate: ymd(addDays(now, intRange(-3, 14))),
    approver: p.clientName,
    status: idx < 6 ? 'Approved' : idx < 11 ? 'Requested' : idx < 14 ? 'Under review' : 'Changes requested',
    createdAt: iso(subDays(now, 20)),
    updatedAt: iso(now),
  }));
  await db.approvalRequests.bulkAdd(approvalRequests);

  const specifications: MaterialSpecification[] = [
    { code: 'SPC-001', title: 'Wire-Cut Terracotta Facing Brick', cat: 'Masonry', mat: 'Burnt clay', mfr: 'Southern Clay Works', ref: 'SCW-TC-230', fin: 'Matte natural', area: 'Exterior facade' },
    { code: 'SPC-002', title: 'Honed Kota Limestone Flooring', cat: 'Flooring', mat: 'Natural stone', mfr: 'Deccan Stone Quarry', ref: 'DSQ-KL-600', fin: 'Honed satin', area: 'Living & corridors' },
    { code: 'SPC-003', title: 'Thermally Broken Aluminium Casement', cat: 'Windows', mat: 'Aluminium & DGU glass', mfr: 'AluCraft Systems', ref: 'AC-TB-65', fin: 'Powder-coat charcoal', area: 'Perimeter fenestration' },
    { code: 'SPC-004', title: 'Exterior Mineral Lime Plaster', cat: 'Wall finishes', mat: 'Lime putty', mfr: 'Heritage Plasters', ref: 'HP-ML-04', fin: 'Trowel texture', area: 'Feature walls' },
    { code: 'SPC-005', title: 'Solid Teak Louver Screen', cat: 'Facade materials', mat: 'Seasoned teak', mfr: 'Malabar Timber Co.', ref: 'MTC-LV-100', fin: 'Natural matte oil', area: 'West sun-screen' },
    { code: 'SPC-006', title: 'Crystalline Waterproofing Membrane', cat: 'Waterproofing', mat: 'Cementitious crystalline', mfr: 'HydroShield India', ref: 'HS-CW-200', fin: 'Sub-surface', area: 'Terrace & basement' },
    { code: 'SPC-007', title: 'Acoustic Mineral Fibre Ceiling', cat: 'Ceiling systems', mat: 'Mineral fibre', mfr: 'QuietSpace Ceilings', ref: 'QS-MF-600', fin: 'Micro-perforated white', area: 'Office work zones' },
    { code: 'SPC-008', title: 'Brushed Stainless Architectural Lever', cat: 'Architectural hardware', mat: 'SS 304', mfr: 'DormaLine Demo', ref: 'DL-LV-304', fin: 'Satin brushed', area: 'Internal doors' },
  ].map((s, idx) => ({
    id: `spec-${idx + 1}`,
    specCode: s.code,
    title: s.title,
    category: s.cat,
    material: s.mat,
    manufacturerRef: s.mfr,
    productRef: s.ref,
    finish: s.fin,
    applicationArea: s.area,
    revision: 'R00',
    status: 'Active',
    createdAt: iso(subDays(now, 120)),
    updatedAt: iso(now),
  }));
  await db.specifications.bulkAdd(specifications);

  // Drawings, Revisions, Markups, Transmittals
  const drawings: ArchitecturalDrawing[] = [];
  const drawingRevisions: DrawingRevision[] = [];
  for (let idx = 0; idx < 42; idx++) {
    const p = projects[idx % 12];
    const disc = DRAWING_DISCIPLINES[idx % 6];
    const dType = DRAWING_TYPES[idx % 10];
    const flCode = ['GF', 'FF', 'SF', 'XX'][idx % 4];
    const num = formatDrawingNumber({
      projectCode: p.projectCode,
      disciplineCode: disc.code,
      buildingCode: 'B01',
      floorCode: flCode,
      typeCode: dType.code,
      sequence: idx + 1,
    });
    const rev = idx % 3 === 0 ? 'R02' : idx % 2 === 0 ? 'R01' : 'R00';
    const status: ArchitecturalDrawing['status'] =
      idx % 7 === 0 ? 'Superseded' : idx % 5 === 0 ? 'Internal review' : idx % 4 === 0 ? 'Approved for defined purpose' : idx % 3 === 0 ? 'Issued' : 'Work in progress';
    const drwId = `drw-${idx + 1}`;
    drawings.push({
      id: drwId,
      drawingNumber: num,
      title: `${dType.name} — ${flCode === 'XX' ? 'Overall' : flCode} Sheet`,
      projectId: p.id,
      projectName: p.name,
      buildingCode: 'B01',
      floorCode: flCode,
      discipline: disc.name,
      disciplineCode: disc.code,
      drawingType: dType.name,
      typeCode: dType.code,
      sheetSize: idx % 3 === 0 ? 'A1' : 'A2',
      scaleRef: idx % 2 === 0 ? '1:100' : '1:50',
      currentRevision: rev,
      preparedBy: employees[6 + (idx % 4)].name,
      checkedBy: p.projectArchitectName,
      approvedBy: status === 'Issued' || status === 'Approved for defined purpose' ? p.principalArchitectName : undefined,
      issueDate: status === 'Issued' ? ymd(subDays(now, intRange(2, 30))) : undefined,
      issuePurpose: ISSUE_PURPOSES[idx % ISSUE_PURPOSES.length],
      previewImage: p.coverImage,
      fileName: `${num}_${rev}.pdf`,
      fileFormat: 'PDF',
      status,
      createdAt: iso(subDays(now, 45)),
      updatedAt: iso(now),
    });
    drawingRevisions.push({
      id: `drev-${idx + 1}-0`,
      drawingId: drwId,
      drawingNumber: num,
      projectId: p.id,
      projectName: p.name,
      previousRevision: '—',
      revision: 'R00',
      description: 'Initial issue for internal coordination review.',
      reason: 'Baseline stage issue',
      preparedBy: employees[6 + (idx % 4)].name,
      checkedBy: p.projectArchitectName,
      revisionDate: ymd(subDays(now, 40)),
      isIssued: rev !== 'R00' || status === 'Issued',
      status: rev === 'R00' ? 'Issued' : 'Superseded',
      createdAt: iso(subDays(now, 40)),
      updatedAt: iso(subDays(now, 40)),
    });
    if (rev !== 'R00') {
      drawingRevisions.push({
        id: `drev-${idx + 1}-1`,
        drawingId: drwId,
        drawingNumber: num,
        projectId: p.id,
        projectName: p.name,
        previousRevision: 'R00',
        revision: rev,
        description: 'Updated dimensions and consultant coordination comments.',
        reason: 'Design development refinement',
        preparedBy: employees[6 + (idx % 4)].name,
        checkedBy: p.projectArchitectName,
        revisionDate: ymd(subDays(now, 10)),
        isIssued: status === 'Issued',
        status: status === 'Issued' ? 'Issued' : 'Approved',
        createdAt: iso(subDays(now, 10)),
        updatedAt: iso(now),
      });
    }
  }
  await db.drawings.bulkAdd(drawings);
  await db.drawingRevisions.bulkAdd(drawingRevisions);

  const markups: DrawingMarkup[] = drawings.slice(0, 10).map((d, idx) => ({
    id: `mkp-${idx + 1}`,
    drawingId: d.id,
    drawingNumber: d.drawingNumber,
    revision: d.currentRevision,
    shape: pick(['rect', 'circle', 'marker', 'arrow']),
    xPct: 20 + (idx % 5) * 12,
    yPct: 25 + (idx % 4) * 14,
    wPct: 16,
    hPct: 14,
    color: idx % 2 === 0 ? '#b54545' : '#3675a9',
    comment: pick([
      'Verify door swing clearance with corridor width',
      'Align column grid with structural GA drawing',
      'Confirm sill level and sun-shade projection',
      'Add rainwater downpipe sleeve reference',
    ]),
    category: 'Design Review',
    assignedTo: d.preparedBy,
    priority: idx % 3 === 0 ? 'High' : 'Medium',
    status: idx < 6 ? 'Open' : 'Resolved',
    createdAt: iso(subDays(now, 6)),
    updatedAt: iso(now),
  }));
  await db.drawingMarkups.bulkAdd(markups);

  const transmittals: DrawingTransmittal[] = Array.from({ length: 14 }, (_, idx) => {
    const p = projects[idx % 10];
    const pDrawings = drawings.filter((d) => d.projectId === p.id).slice(0, 3);
    const items = (pDrawings.length > 0 ? pDrawings : drawings.slice(0, 2)).map((d) => ({
      drawingId: d.id,
      drawingNumber: d.drawingNumber,
      title: d.title,
      revision: d.currentRevision,
    }));
    return {
      id: `trn-${idx + 1}`,
      transmittalNumber: `TRN-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      recipient: CONSULTANT_ORGS[idx % CONSULTANT_ORGS.length].name,
      organization: CONSULTANT_ORGS[idx % CONSULTANT_ORGS.length].org,
      issueDate: ymd(subDays(now, intRange(1, 35))),
      issuePurpose: ISSUE_PURPOSES[idx % ISSUE_PURPOSES.length],
      items,
      preparedBy: 'L. Kavitha',
      authorizedBy: p.projectArchitectName,
      responseRequired: idx % 2 === 0,
      responseDueDate: ymd(addDays(now, intRange(-2, 10))),
      status: idx < 6 ? 'Issued locally' : idx < 10 ? 'Acknowledgement recorded' : 'Response pending',
      createdAt: iso(subDays(now, 20)),
      updatedAt: iso(now),
    };
  });
  await db.transmittals.bulkAdd(transmittals);

  // Documents
  const docs: ProjectDocument[] = Array.from({ length: 30 }, (_, idx) => {
    const p = projects[idx % 12];
    return {
      id: `doc-${idx + 1}`,
      documentNumber: `DOC-2026-${String(idx + 1).padStart(4, '0')}`,
      title: `${p.projectCode} — ${pick(['Project Brief', 'Survey Drawing', 'Area Statement', 'Structural Basis Report', 'Meeting Minutes', 'Site Observation Report'])}`,
      projectId: p.id,
      projectName: p.name,
      category: pick(['Client brief', 'Site survey', 'Area statement', 'Architectural drawing', 'Consultant drawing', 'Statutory submission', 'Meeting minutes', 'Site observation']),
      discipline: pick(['Architecture', 'Structure', 'MEP', 'Landscape']),
      revision: 'R00',
      uploadedDate: ymd(subDays(now, intRange(2, 60))),
      uploadedBy: employees[idx % 10].name,
      fileName: `${p.projectCode}_Doc_${idx + 1}.pdf`,
      fileSizeKB: intRange(280, 4600),
      fileType: 'application/pdf',
      approvalStatus: idx % 3 === 0 ? 'Approved' : 'Under review',
      issueStatus: idx % 2 === 0 ? 'Issued locally' : 'Internal',
      createdAt: iso(subDays(now, 30)),
      updatedAt: iso(now),
    };
  });
  await db.documents.bulkAdd(docs);

  // BIM Models & Coordination Issues
  const bimModels: BIMModel[] = projects.slice(0, 10).map((p, idx) => ({
    id: `bim-${idx + 1}`,
    modelRef: `BIM-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    discipline: pick(['Architecture', 'Structure', 'MEP']),
    title: `${p.projectCode} Federated Coordination Model`,
    fileFormat: pick(['RVT', 'IFC', 'NWD', 'SKP']),
    revision: `M0${1 + (idx % 3)}`,
    authoringSoftware: idx % 2 === 0 ? 'Revit 2025 (recorded ref)' : 'ArchiCAD / IFC4 (recorded ref)',
    submittedBy: idx % 2 === 0 ? 'S. Deepika' : CONSULTANT_ORGS[idx % CONSULTANT_ORGS.length].org,
    submissionDate: ymd(subDays(now, intRange(2, 25))),
    reviewStatus: idx % 3 === 0 ? 'Coordination approved' : idx % 2 === 0 ? 'Under review' : 'Revision required',
    createdAt: iso(subDays(now, 20)),
    updatedAt: iso(now),
  }));
  await db.bimModels.bulkAdd(bimModels);

  const coordIssues: CoordinationIssue[] = Array.from({ length: 24 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `coi-${idx + 1}`,
      issueNumber: `COI-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      building: 'B01',
      floor: pick(['GF', 'FF', 'SF', 'Terrace']),
      primaryDiscipline: pick(['Architecture', 'Structure', 'Mechanical', 'Electrical']),
      secondaryDiscipline: pick(['Plumbing', 'HVAC', 'Ceiling', 'Structure']),
      category: pick(['Service shaft coordination', 'Ceiling coordination', 'Spatial conflict', 'Drawing discrepancy', 'Recorded clash issue']),
      description: 'HVAC duct soffit clashes with dropped beam elevation in main corridor ceiling void.',
      assignedConsultant: CONSULTANT_ORGS[idx % CONSULTANT_ORGS.length].org,
      responsibleArchitect: p.projectArchitectName,
      priority: pick(['Low', 'Medium', 'High', 'Critical']),
      dueDate: ymd(addDays(now, intRange(-4, 14))),
      status: idx < 8 ? 'Open' : idx < 14 ? 'In progress' : idx < 19 ? 'Resolved' : 'Closed',
      createdAt: iso(subDays(now, 18)),
      updatedAt: iso(now),
    };
  });
  await db.coordinationIssues.bulkAdd(coordIssues);

  // Consultants, Appointments, Deliverables, Meetings
  const consultants: Consultant[] = CONSULTANT_ORGS.map((c, idx) => ({
    id: `cns-${idx + 1}`,
    consultantCode: `CNS-${String(idx + 1).padStart(4, '0')}`,
    name: c.name,
    organization: c.org,
    discipline: c.disc,
    contactPerson: c.name,
    mobile: `+91 98422 ${String(30000 + idx * 193).slice(0, 5)}`,
    email: `contact@${c.org.toLowerCase().replace(/[^a-z]+/g, '')}.in`,
    city: c.city,
    standardFeeBasis: idx % 2 === 0 ? 'Percentage / Stage-wise' : 'Fixed lump sum',
    paymentTerms: 'Net 30 days',
    status: idx < 6 ? 'Preferred' : 'Active',
    createdAt: iso(subDays(now, 250)),
    updatedAt: iso(now),
  }));
  await db.consultants.bulkAdd(consultants);

  const consultantAppointments: ConsultantAppointment[] = projects.slice(0, 12).flatMap((p, pi) =>
    [0, 1].map((offset) => {
      const c = consultants[(pi + offset * 3) % consultants.length];
      return {
        id: `cap-${pi + 1}-${offset + 1}`,
        appointmentNumber: `CAP-2026-${String(pi * 2 + offset + 1).padStart(4, '0')}`,
        projectId: p.id,
        projectName: p.name,
        consultantId: c.id,
        consultantName: c.organization,
        discipline: c.discipline,
        arrangement: offset === 0 ? 'Architect-appointed consultant' : 'Client-appointed consultant',
        agreedFee: intRange(120000, 550000),
        startDate: p.startDate,
        targetCompletionDate: p.targetCompletionDate,
        scopeSummary: `${c.discipline} consultancy and coordination deliverables.`,
        status: p.status === 'Completed' ? 'Completed' : 'Active',
        createdAt: p.createdAt,
        updatedAt: iso(now),
      };
    }),
  );
  await db.consultantAppointments.bulkAdd(consultantAppointments);

  const consultantDeliverables: ConsultantDeliverable[] = consultantAppointments.map((a, idx) => ({
    id: `cdel-${idx + 1}`,
    deliverableRef: `CDL-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: a.projectId,
    projectName: a.projectName,
    consultantId: a.consultantId,
    consultantName: a.consultantName,
    discipline: a.discipline,
    title: `${a.discipline} — Schematic Basis & GA Drawings`,
    requiredDate: ymd(addDays(now, intRange(-8, 22))),
    revision: 'R00',
    reviewStatus: idx % 4 === 0 ? 'Overdue' : idx % 3 === 0 ? 'Under review' : idx % 2 === 0 ? 'Accepted' : 'Awaiting submission',
    createdAt: a.createdAt,
    updatedAt: iso(now),
  }));
  await db.consultantDeliverables.bulkAdd(consultantDeliverables);

  const meetings: CoordinationMeeting[] = projects.slice(0, 12).map((p, idx) => ({
    id: `mom-${idx + 1}`,
    meetingRef: `MOM-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    meetingType: idx % 2 === 0 ? 'Consultant coordination' : 'Client design review',
    title: `${p.projectCode} — Weekly Coordination Sync`,
    date: ymd(idx < 2 ? now : addDays(now, intRange(-14, 14))),
    startTime: '11:00',
    endTime: '12:30',
    location: idx % 2 === 0 ? 'Studio Conference B' : 'Online Meeting',
    chairperson: p.projectArchitectName,
    participants: [p.projectArchitectName, consultants[idx % consultants.length].name, p.clientName],
    agenda: 'Review open drawing markups, structural grid updates, and approval schedule.',
    minutesSummary: 'Agreed on slab drop levels in wet areas; MEP shafts confirmed along grid C.',
    openActionItems: intRange(0, 5),
    status: idx < 2 ? 'Scheduled' : 'Minutes issued locally',
    createdAt: iso(subDays(now, 15)),
    updatedAt: iso(now),
  }));
  await db.coordinationMeetings.bulkAdd(meetings);

  // Statutory Approvals, Checklists, Authority Comments
  const statutoryApps: StatutoryApplication[] = projects.slice(0, 12).map((p, idx) => ({
    id: `sta-${idx + 1}`,
    approvalRef: `STA-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    category: pick(['Planning permission', 'Building permit', 'Fire-related approval', 'Environmental approval', 'Completion approval']),
    authorityName: `${p.city} Municipal / Local Planning Authority (demo)`,
    jurisdiction: `${p.city}, Tamil Nadu`,
    applicationRef: `APP/${p.city.slice(0, 3).toUpperCase()}/2026/${100 + idx}`,
    responsiblePerson: p.projectArchitectName,
    submissionDate: idx < 8 ? ymd(subDays(now, intRange(5, 60))) : undefined,
    expectedResponseDate: ymd(addDays(now, intRange(-5, 30))),
    recordedFee: intRange(25000, 180000),
    feePayer: idx % 2 === 0 ? 'Client' : 'Practice (Reimbursable)',
    status:
      idx < 3
        ? 'Approved - recorded from document'
        : idx < 6
          ? 'Under review'
          : idx < 9
            ? 'Clarification requested'
            : 'Documents pending',
    createdAt: p.createdAt,
    updatedAt: iso(now),
  }));
  await db.statutoryApplications.bulkAdd(statutoryApps);

  const checklists: SubmissionChecklistItem[] = statutoryApps.slice(0, 8).flatMap((app, ai) =>
    ['Site Survey Copy', 'Architectural Floor Plans', 'Area Statement Sheet', 'Ownership Reference Copy'].map((docName, di) => ({
      id: `chk-${ai + 1}-${di + 1}`,
      projectId: app.projectId,
      projectName: app.projectName,
      applicationId: app.id,
      applicationRef: app.approvalRef,
      requiredDocument: docName,
      category: 'Mandatory Submission',
      responsiblePerson: app.responsiblePerson,
      requiredDate: ymd(addDays(now, intRange(-5, 10))),
      status: di < 2 ? 'Verified internally' : di === 2 ? 'Under review' : 'In preparation',
      createdAt: app.createdAt,
      updatedAt: iso(now),
    })),
  );
  await db.submissionChecklists.bulkAdd(checklists);

  const authorityComments: AuthorityComment[] = statutoryApps.slice(4, 10).map((app, idx) => ({
    id: `ac-${idx + 1}`,
    commentRef: `ACM-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: app.projectId,
    projectName: app.projectName,
    applicationId: app.id,
    applicationRef: app.approvalRef,
    receivedDate: ymd(subDays(now, intRange(2, 18))),
    category: pick(['Setback clarification', 'Parking layout verification', 'Area statement query']),
    description: 'Clarify recorded front setback dimension and visitor parking bay markings on site plan.',
    assignedTo: app.responsiblePerson,
    responseDueDate: ymd(addDays(now, intRange(2, 12))),
    status: idx < 2 ? 'Response in preparation' : idx < 4 ? 'Internal review' : 'Ready for resubmission',
    createdAt: iso(subDays(now, 10)),
    updatedAt: iso(now),
  }));
  await db.authorityComments.bulkAdd(authorityComments);

  // Tenders, BOQ, Contractors, Bids
  const contractors: Contractor[] = CONTRACTOR_ORGS.map((c, idx) => ({
    id: `ctr-${idx + 1}`,
    contractorCode: `CTR-${String(idx + 1).padStart(4, '0')}`,
    name: c.name,
    organization: c.name,
    workCategory: c.cat,
    contactPerson: `Mr. ${c.name.split(' ')[0]} Lead`,
    mobile: `+91 98430 ${String(40000 + idx * 179).slice(0, 5)}`,
    email: `bids@${c.name.toLowerCase().replace(/[^a-z]+/g, '')}.in`,
    city: c.city,
    gstin: `33AABCT${2000 + idx}B1Z${idx % 9}`,
    tendersParticipated: intRange(1, 5),
    status: idx < 5 ? 'Preferred' : 'Active',
    createdAt: iso(subDays(now, 240)),
    updatedAt: iso(now),
  }));
  await db.contractors.bulkAdd(contractors);

  const tenders: TenderPackage[] = projects.slice(0, 8).map((p, idx) => ({
    id: `tnd-${idx + 1}`,
    tenderRef: `TND-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    title: `${p.name} — ${pick(['General Building Works', 'Civil & Structural Works', 'Facade & Glazing', 'Architectural Finishes'])}`,
    workCategory: pick(['General building works', 'Civil and structural works', 'Facade works', 'Architectural finishes']),
    issueDate: ymd(subDays(now, intRange(10, 40))),
    submissionDeadline: ymd(addDays(now, intRange(-2, 20))),
    estimatedValue: Math.round(p.constructionBudgetRef * 0.65),
    invitedContractorsCount: 4,
    receivedBidsCount: 3,
    recommendedContractor: idx < 3 ? contractors[idx].name : undefined,
    status: idx < 3 ? 'Recommendation prepared' : idx < 6 ? 'Evaluation' : 'Issued locally',
    createdAt: iso(subDays(now, 30)),
    updatedAt: iso(now),
  }));
  await db.tenderPackages.bulkAdd(tenders);

  const boqItems: BOQItem[] = tenders.slice(0, 4).flatMap((t, ti) =>
    [
      { code: 'CW-01', sec: 'Civil works', desc: 'RCC M25 in footings & columns', unit: 'cu.m', qty: 140, rate: 7200 },
      { code: 'MW-02', sec: 'Masonry', desc: 'Solid block masonry 200mm thick', unit: 'sq.m', qty: 620, rate: 1150 },
      { code: 'FL-03', sec: 'Flooring', desc: 'Honed Kota limestone flooring', unit: 'sq.m', qty: 480, rate: 1850 },
      { code: 'WP-04', sec: 'Waterproofing', desc: 'Crystalline terrace waterproofing', unit: 'sq.m', qty: 320, rate: 640 },
    ].map((row, ri) => ({
      id: `boq-${ti + 1}-${ri + 1}`,
      boqRef: `BOQ-2026-000${ti + 1}`,
      projectId: t.projectId,
      projectName: t.projectName,
      tenderId: t.id,
      section: row.sec,
      itemCode: row.code,
      description: row.desc,
      unit: row.unit,
      quantity: row.qty,
      estimatedRate: row.rate,
      estimatedAmount: calculateBOQLineAmount(row.qty, row.rate),
      revision: 'R00',
      createdAt: t.createdAt,
      updatedAt: iso(now),
    })),
  );
  await db.boqItems.bulkAdd(boqItems);

  const bids: ContractorBid[] = tenders.slice(0, 5).flatMap((t, ti) =>
    [0, 1, 2].map((ci) => {
      const c = contractors[(ti + ci) % contractors.length];
      const quoted = Math.round(t.estimatedValue * (0.94 + ci * 0.05));
      const disc = ci === 2 ? Math.round(quoted * 0.02) : 0;
      const missing = ci === 0 && ti === 1 ? 2 : 0;
      return {
        id: `bid-${ti + 1}-${ci + 1}`,
        bidRef: `BID-2026-${String(ti * 3 + ci + 1).padStart(4, '0')}`,
        tenderId: t.id,
        tenderRef: t.tenderRef,
        projectId: t.projectId,
        projectName: t.projectName,
        contractorId: c.id,
        contractorName: c.name,
        submissionDate: ymd(subDays(now, intRange(2, 15))),
        quotedAmount: quoted,
        normalizedAmount: quoted - disc + missing * 125000,
        discount: disc,
        proposedDurationMonths: 10 + ci * 2,
        technicalScore: 86 - ci * 5,
        commercialScore: 80 + (2 - ci) * 6,
        missingItemsCount: missing,
        deviations: missing > 0 ? '2 BOQ items excluded — flagged for normalization.' : 'Compliant with scope.',
        status: 'Evaluated',
        createdAt: iso(subDays(now, 10)),
        updatedAt: iso(now),
      };
    }),
  );
  await db.contractorBids.bulkAdd(bids);

  // Construction Administration
  const siteVisits: SiteVisit[] = Array.from({ length: 18 }, (_, idx) => {
    const p = projects[idx % 12];
    const isToday = idx < 2;
    const d = isToday ? now : addDays(now, intRange(-15, 18));
    return {
      id: `vis-${idx + 1}`,
      visitRef: `VIS-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      purpose: pick(['Construction observation', 'Design verification', 'Material review', 'Defect review']),
      scheduledDate: ymd(d),
      startTime: '10:00',
      endTime: '12:00',
      assignedArchitect: employees[13 + (idx % 2) * 6].name,
      visitType: idx % 5 === 0 ? 'Additional chargeable' : 'Included in agreement',
      additionalFee: idx % 5 === 0 ? 15000 : 0,
      status: isToday ? 'Scheduled' : d < now ? 'Completed' : 'Scheduled',
      createdAt: iso(subDays(now, 20)),
      updatedAt: iso(now),
    };
  });
  await db.siteVisits.bulkAdd(siteVisits);

  const siteObs: SiteObservationReport[] = Array.from({ length: 12 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `obs-${idx + 1}`,
      reportNumber: `OBS-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      visitRef: siteVisits[idx]?.visitRef,
      observationDate: ymd(subDays(now, intRange(2, 30))),
      siteArchitect: 'Ar. Pradeep Raj',
      areasVisited: 'Ground floor slab, east facade scaffolding, service shaft core',
      observationsCount: intRange(3, 8),
      openActionsCount: intRange(0, 4),
      summary: 'Masonry alignment and window opening levels generally consistent with issued drawings.',
      discrepancies: 'Minor plaster plumb variance noted at staircase landing; contractor advised to rectify.',
      status: idx < 5 ? 'Issued locally' : idx < 9 ? 'Approved' : 'Draft',
      createdAt: iso(subDays(now, 15)),
      updatedAt: iso(now),
    };
  });
  await db.siteObservations.bulkAdd(siteObs);

  const rfis: RFI[] = Array.from({ length: 18 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `rfi-${idx + 1}`,
      rfiNumber: `RFI-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      raisedBy: contractors[idx % contractors.length].contactPerson,
      organization: contractors[idx % contractors.length].name,
      discipline: pick(['Architecture', 'Structure', 'Electrical', 'Plumbing']),
      subject: pick([
        'Lintel depth clarification at corner window',
        'Terrace parapet coping detail confirmation',
        'Toilet ledge wall finish height',
        'Electrical DB recess wall thickness',
        'Staircase nosing stone profile',
      ]),
      description: 'Requesting architectural clarification prior to site execution.',
      relatedDrawingRef: drawings[idx % drawings.length].drawingNumber,
      receivedDate: ymd(subDays(now, intRange(1, 18))),
      responseDueDate: ymd(addDays(now, intRange(-4, 10))),
      assignedArchitect: p.projectArchitectName,
      priority: pick(['Low', 'Medium', 'High', 'Critical']),
      status: idx < 6 ? 'Open' : idx < 11 ? 'Assigned' : idx < 14 ? 'Responded locally' : 'Closed',
      createdAt: iso(subDays(now, 12)),
      updatedAt: iso(now),
    };
  });
  await db.rfis.bulkAdd(rfis);

  const submittals: TechnicalSubmittal[] = Array.from({ length: 14 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `tsb-${idx + 1}`,
      submittalNumber: `TSB-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      contractorName: contractors[idx % contractors.length].name,
      category: pick(['Shop drawings', 'Material data sheets', 'Product samples', 'Mock-up records']),
      title: pick(['Aluminium Window Shop Drawing', 'DGU Glass Technical Data Sheet', 'Stone Cladding Dry-fix Mockup', 'HVAC Diffuser Submittal']),
      revision: 'R00',
      receivedDate: ymd(subDays(now, intRange(2, 20))),
      reviewDueDate: ymd(addDays(now, intRange(-2, 10))),
      reviewer: p.projectArchitectName,
      reviewDecision: idx < 6 ? 'No objection for stated review scope' : undefined,
      status: idx < 6 ? 'Approved' : idx < 10 ? 'Under review' : 'Revise and resubmit',
      createdAt: iso(subDays(now, 15)),
      updatedAt: iso(now),
    };
  });
  await db.submittals.bulkAdd(submittals);

  const materialApprovals: MaterialApproval[] = Array.from({ length: 12 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `mat-${idx + 1}`,
      approvalRef: `MAT-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      category: pick(['Flooring', 'Facade materials', 'Paint', 'Architectural hardware', 'Sanitary fixtures']),
      specifiedMaterial: specifications[idx % specifications.length].title,
      proposedMaterial: `${specifications[idx % specifications.length].title} (Lot Sample #${idx + 1})`,
      manufacturer: specifications[idx % specifications.length].manufacturerRef,
      contractorName: contractors[idx % contractors.length].name,
      submissionDate: ymd(subDays(now, intRange(3, 25))),
      status: idx < 6 ? 'Approved for recorded scope' : idx < 9 ? 'Under review' : 'Sample pending',
      createdAt: iso(subDays(now, 18)),
      updatedAt: iso(now),
    };
  });
  await db.materialApprovals.bulkAdd(materialApprovals);

  const siteInstructions: SiteInstruction[] = Array.from({ length: 10 }, (_, idx) => {
    const p = projects[idx % 8];
    return {
      id: `si-${idx + 1}`,
      instructionNumber: `SI-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      contractorName: contractors[idx % contractors.length].name,
      category: pick(['Drawing clarification', 'Material clarification', 'Defect rectification request']),
      description: 'Execute revised window jamb flashing detail as indicated in sketch attachment.',
      relatedDrawingRef: drawings[idx % drawings.length].drawingNumber,
      issueDate: ymd(subDays(now, intRange(2, 20))),
      responseDueDate: ymd(addDays(now, 7)),
      costImpactNote: 'No cost impact anticipated (not contractual authorization).',
      scheduleImpactNote: 'None',
      status: idx < 5 ? 'Issued locally' : 'Acknowledged locally',
      createdAt: iso(subDays(now, 12)),
      updatedAt: iso(now),
    };
  });
  await db.siteInstructions.bulkAdd(siteInstructions);

  const variations: VariationAssessment[] = Array.from({ length: 8 }, (_, idx) => {
    const p = projects[idx % 8];
    const claimed = intRange(180000, 950000);
    return {
      id: `var-${idx + 1}`,
      variationRef: `VAR-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      contractorName: contractors[idx % contractors.length].name,
      description: 'Additional stone cladding area on north elevation garden wall.',
      claimedAmount: claimed,
      assessedAmount: Math.round(claimed * 0.88),
      scheduleImpactDays: intRange(5, 18),
      clientDecision: idx < 3 ? 'Approved' : 'Pending',
      status: idx < 3 ? 'Client approved' : idx < 6 ? 'Assessed' : 'Under review',
      createdAt: iso(subDays(now, 16)),
      updatedAt: iso(now),
    };
  });
  await db.variations.bulkAdd(variations);

  const defects: DefectItem[] = Array.from({ length: 16 }, (_, idx) => {
    const p = projects[idx % 10];
    return {
      id: `def-${idx + 1}`,
      defectNumber: `DEF-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      building: 'B01',
      floor: pick(['GF', 'FF', 'SF']),
      location: pick(['Lobby', 'Staircase', 'West Facade', 'Restroom Core', 'Terrace']),
      category: pick(['Architectural finish', 'Door or window issue', 'Flooring issue', 'Painting issue']),
      description: 'Minor sealant gap along external window frame perimeter.',
      assignedContractor: contractors[idx % contractors.length].name,
      priority: pick(['Low', 'Medium', 'High']),
      reportedDate: ymd(subDays(now, intRange(2, 20))),
      dueDate: ymd(addDays(now, intRange(-2, 14))),
      status: idx < 6 ? 'Open' : idx < 11 ? 'In progress' : idx < 14 ? 'Verification pending' : 'Closed',
      createdAt: iso(subDays(now, 14)),
      updatedAt: iso(now),
    };
  });
  await db.defects.bulkAdd(defects);

  // Resource Allocations, Timesheets, Attendance, Leave, Salaries
  const allocations: ResourceAllocation[] = employees.slice(0, 14).flatMap((emp, ei) =>
    [0, 1].map((slot) => {
      const p = projects[(ei + slot * 3) % 12];
      return {
        id: `res-${ei + 1}-${slot + 1}`,
        projectId: p.id,
        projectName: p.name,
        employeeId: emp.id,
        employeeName: emp.name,
        role: emp.designation,
        designStage: p.currentStage,
        startDate: ymd(subDays(now, 30)),
        endDate: ymd(addDays(now, 60)),
        plannedWeeklyHours: Math.round(emp.allocatedHours / 2),
        isBillable: emp.department !== 'Operations' && emp.department !== 'Finance',
        createdAt: iso(subDays(now, 30)),
        updatedAt: iso(now),
      };
    }),
  );
  await db.resourceAllocations.bulkAdd(allocations);

  const timesheets: TimesheetEntry[] = Array.from({ length: 48 }, (_, idx) => {
    const emp = employees[idx % 12];
    const p = projects[idx % 12];
    const worked = pick([6, 7.5, 8, 8.5]);
    const billable = idx % 5 === 0 ? worked - 1.5 : worked;
    return {
      id: `ts-${idx + 1}`,
      timesheetRef: `TS-2026-${String(idx + 1).padStart(4, '0')}`,
      projectId: p.id,
      projectName: p.name,
      employeeId: emp.id,
      employeeName: emp.name,
      designStage: p.currentStage,
      workCategory: pick(['Architectural design', 'Drafting', 'Consultant coordination', 'Design review', 'Site visit']),
      workDate: ymd(subDays(now, idx % 20)),
      workedHours: worked,
      billableHours: billable,
      nonBillableHours: Number((worked - billable).toFixed(2)),
      internalCostRateSnapshot: emp.internalHourlyCost,
      billingRateSnapshot: emp.billingRate,
      description: `Studio production effort for ${p.projectCode} ${p.currentStage}.`,
      status: idx % 6 === 0 ? 'Draft' : idx % 4 === 0 ? 'Submitted' : 'Approved',
      createdAt: iso(subDays(now, idx % 20)),
      updatedAt: iso(now),
    };
  });
  await db.timesheets.bulkAdd(timesheets);

  const attendance: AttendanceRecord[] = employees.slice(0, 15).map((emp, idx) => ({
    id: `att-${idx + 1}`,
    employeeId: emp.id,
    employeeName: emp.name,
    date: ymd(now),
    checkIn: emp.status === 'On leave' ? undefined : '09:15',
    checkOut: emp.status === 'On leave' ? undefined : '18:10',
    workLocation: emp.status === 'On leave' ? '—' : idx % 4 === 0 ? 'Site visit' : idx % 5 === 0 ? 'Work from home' : 'Office',
    status: emp.status === 'On leave' ? 'Leave' : idx % 4 === 0 ? 'Site visit' : 'Present',
    createdAt: iso(now),
    updatedAt: iso(now),
  }));
  await db.attendance.bulkAdd(attendance);

  const leaves: LeaveRequest[] = employees.slice(0, 8).map((emp, idx) => ({
    id: `lv-${idx + 1}`,
    employeeId: emp.id,
    employeeName: emp.name,
    leaveType: pick(['Casual', 'Sick', 'Earned']),
    startDate: ymd(addDays(now, intRange(-5, 15))),
    endDate: ymd(addDays(now, intRange(1, 18))),
    days: intRange(1, 3),
    reason: 'Personal / family commitment',
    status: idx < 4 ? 'Approved' : 'Pending',
    createdAt: iso(subDays(now, 8)),
    updatedAt: iso(now),
  }));
  await db.leaveRequests.bulkAdd(leaves);

  const salaries: SalaryRecord[] = employees.map((emp, idx) => {
    const basic = Math.round(emp.monthlySalary * 0.72);
    const allow = Math.round(emp.monthlySalary * 0.28);
    const ded = Math.round(emp.monthlySalary * 0.06);
    return {
      id: `sal-${idx + 1}`,
      employeeId: emp.id,
      employeeName: emp.name,
      department: emp.department,
      payrollMonth: format(now, 'yyyy-MM'),
      basicSalary: basic,
      allowances: allow,
      deductions: ded,
      netSalary: basic + allow - ded,
      paymentDate: idx < 12 ? ymd(subDays(now, 2)) : undefined,
      status: idx < 12 ? 'Paid' : idx < 16 ? 'Approved' : 'Calculated',
      createdAt: iso(subDays(now, 4)),
      updatedAt: iso(now),
    };
  });
  await db.salaryRecords.bulkAdd(salaries);

  // Billing Milestones, Invoices, Payments, Consultant Bills, Expenses (reconciled!)
  const billingMilestones: FeeBillingMilestone[] = [];
  const invoices: ClientInvoice[] = [];
  const payments: ClientPayment[] = [];
  let invSeq = 1;
  let paySeq = 1;

  projects.slice(0, 14).forEach((p, pi) => {
    DEFAULT_PAYMENT_SCHEDULE.slice(0, 4).forEach((ms, mi) => {
      const amount = Math.round((p.contractedProfessionalFee * ms.percentage) / 100);
      const isInvoiced = mi === 0 || (mi === 1 && pi < 10) || (mi === 2 && pi < 6);
      const isPaid = mi === 0 && pi < 11;
      const isPartial = mi === 1 && pi < 4;
      const isOverdue = isInvoiced && !isPaid && !isPartial && pi % 3 === 0;
      const invId = isInvoiced ? `inv-${invSeq}` : undefined;
      const invNum = isInvoiced ? `INV-2026-${String(invSeq).padStart(4, '0')}` : undefined;

      billingMilestones.push({
        id: `bms-${pi + 1}-${mi + 1}`,
        projectId: p.id,
        projectName: p.name,
        clientId: p.clientId,
        clientName: p.clientName,
        milestoneName: ms.stage,
        designStage: ms.stage,
        percentage: ms.percentage,
        amount,
        dueDate: ymd(addDays(now, (mi - 1) * 30)),
        invoiceId: invId,
        invoiceNumber: invNum,
        status: isPaid ? 'Paid' : isPartial ? 'Partially paid' : isOverdue ? 'Overdue' : isInvoiced ? 'Invoiced' : 'Eligible for billing',
        createdAt: p.createdAt,
        updatedAt: iso(now),
      });

      if (isInvoiced && invId && invNum) {
        const taxAmt = Math.round(amount * 0.18);
        const total = amount + taxAmt;
        const paid = isPaid ? total : isPartial ? Math.round(total * 0.55) : 0;
        const invDate = subDays(now, isOverdue ? 45 : 15 - mi * 4);
        invoices.push({
          id: invId,
          invoiceNumber: invNum,
          clientId: p.clientId,
          clientName: p.clientName,
          projectId: p.id,
          projectName: p.name,
          invoiceType: `${ms.stage} invoice`,
          designStage: ms.stage,
          invoiceDate: ymd(invDate),
          dueDate: ymd(addDays(invDate, 20)),
          professionalFeeAmount: amount,
          reimbursableAmount: 0,
          taxRate: 18,
          taxAmount: taxAmt,
          totalAmount: total,
          paidAmount: paid,
          outstandingAmount: total - paid,
          status: isPaid ? 'Paid' : isPartial ? 'Partially paid' : isOverdue ? 'Overdue' : 'Issued locally',
          createdAt: iso(invDate),
          updatedAt: iso(now),
        });
        if (paid > 0) {
          payments.push({
            id: `pay-${paySeq}`,
            paymentRef: `REC-2026-${String(paySeq).padStart(4, '0')}`,
            clientId: p.clientId,
            clientName: p.clientName,
            projectId: p.id,
            projectName: p.name,
            invoiceId: invId,
            invoiceNumber: invNum,
            paymentDate: ymd(addDays(invDate, 8)),
            paymentMethod: pick(['Bank transfer', 'UPI', 'Cheque']),
            amount: paid,
            allocatedAmount: paid,
            unallocatedAmount: 0,
            transactionRef: `UTR${2026000 + paySeq}`,
            status: 'Confirmed',
            createdAt: iso(addDays(invDate, 8)),
            updatedAt: iso(now),
          });
          paySeq++;
        }
        invSeq++;
      }
    });
  });
  await db.billingMilestones.bulkAdd(billingMilestones);
  await db.invoices.bulkAdd(invoices);
  await db.clientPayments.bulkAdd(payments);

  const consultantBills: ConsultantBill[] = consultantAppointments.slice(0, 14).map((a, idx) => {
    const fee = Math.round(a.agreedFee * 0.35);
    const tax = Math.round(fee * 0.18);
    const total = fee + tax;
    const paid = idx < 6 ? total : idx < 9 ? Math.round(total * 0.5) : 0;
    return {
      id: `cbill-${idx + 1}`,
      billRef: `CBL-2026-${String(idx + 1).padStart(4, '0')}`,
      consultantId: a.consultantId,
      consultantName: a.consultantName,
      projectId: a.projectId,
      projectName: a.projectName,
      appointmentId: a.id,
      arrangement: a.arrangement === 'Client-appointed consultant' ? 'Client-appointed consultant' : 'Architect-appointed consultant',
      billingStage: 'Schematic Design Deliverables',
      consultantInvoiceRef: `EXT-${100 + idx}`,
      billDate: ymd(subDays(now, intRange(5, 45))),
      dueDate: ymd(addDays(now, intRange(-5, 20))),
      feeAmount: fee,
      taxAmount: tax,
      totalAmount: total,
      paidAmount: paid,
      outstandingAmount: total - paid,
      status: paid === total ? 'Paid' : paid > 0 ? 'Partially paid' : 'Approved',
      createdAt: iso(subDays(now, 25)),
      updatedAt: iso(now),
    };
  });
  await db.consultantBills.bulkAdd(consultantBills);

  const reimbursables: ReimbursableExpense[] = projects.slice(0, 12).map((p, idx) => ({
    id: `reim-${idx + 1}`,
    expenseRef: `RMB-2026-${String(idx + 1).padStart(4, '0')}`,
    projectId: p.id,
    projectName: p.name,
    clientId: p.clientId,
    clientName: p.clientName,
    category: pick(['Site travel', 'Printing', 'Drawing reproduction', 'Application fee paid on behalf of client']),
    expenseDate: ymd(subDays(now, intRange(3, 35))),
    description: 'Project-specific reimbursable cost supported by receipt.',
    vendor: pick(['Studio Print Hub', 'Southern Travels', 'Local Authority Treasury']),
    amount: intRange(2500, 32000),
    isEligible: true,
    billedAmount: idx < 5 ? intRange(2500, 18000) : 0,
    status: idx < 5 ? 'Invoiced' : 'Eligible for reimbursement',
    createdAt: iso(subDays(now, 20)),
    updatedAt: iso(now),
  }));
  await db.reimbursableExpenses.bulkAdd(reimbursables);

  const practiceExpenses: PracticeExpense[] = Array.from({ length: 18 }, (_, idx) => {
    const amt = intRange(8500, 145000);
    const tax = Math.round(amt * 0.18);
    return {
      id: `pexp-${idx + 1}`,
      expenseNumber: `EXP-2026-${String(idx + 1).padStart(4, '0')}`,
      branchId: branches[idx % branches.length].id,
      category: pick(['Office rent', 'Utilities', 'Software subscriptions', 'Printing', 'Equipment maintenance', 'Professional development']),
      expenseDate: ymd(subDays(now, intRange(2, 60))),
      vendor: pick(['Race Course Properties', 'TANGEDCO Power', 'CAD/BIM License Demo', 'PrintCraft Studio', 'Broadband Fiber']),
      description: 'Practice operating overhead expense.',
      amount: amt,
      taxAmount: tax,
      totalAmount: amt + tax,
      paymentMethod: pick(['Bank transfer', 'UPI', 'Card']),
      status: idx < 13 ? 'Paid' : 'Approved',
      createdAt: iso(subDays(now, 30)),
      updatedAt: iso(now),
    };
  });
  await db.practiceExpenses.bulkAdd(practiceExpenses);

  // Initial Activity Log
  const initialLogs: ActivityLog[] = [
    {
      id: 'act-1',
      userName: 'Ar. Karthik Subramanian',
      userRole: 'Super Admin',
      action: 'Demo Initialized',
      entityType: 'System',
      entityId: 'default',
      entityRef: 'POEAGE-ARCHSTUDIO',
      description: 'Initialized interconnected demonstration database with 24 projects, 35 clients, 42 drawings, and reconciled fee schedules.',
      createdAt: iso(now),
      updatedAt: iso(now),
    },
    {
      id: 'act-2',
      userName: 'Ar. Meenakshi Sundaram',
      userRole: 'Principal',
      action: 'Drawing Approved',
      entityType: 'Drawing',
      entityId: drawings[0]?.id ?? 'drw-1',
      entityRef: drawings[0]?.drawingNumber ?? 'POEAGE001-ARC',
      projectId: projects[0]?.id,
      projectName: projects[0]?.name,
      description: 'Approved architectural drawing revision for consultant coordination.',
      createdAt: iso(subDays(now, 1)),
      updatedAt: iso(subDays(now, 1)),
    },
    {
      id: 'act-3',
      userName: 'M. Balasubramanian',
      userRole: 'Accountant',
      action: 'Payment Recorded',
      entityType: 'Payment',
      entityId: payments[0]?.id ?? 'pay-1',
      entityRef: payments[0]?.paymentRef ?? 'REC-2026-0001',
      projectId: projects[0]?.id,
      projectName: projects[0]?.name,
      description: 'Recorded client fee payment against appointment advance invoice.',
      createdAt: iso(subDays(now, 2)),
      updatedAt: iso(subDays(now, 2)),
    },
  ];
  await db.activityLogs.bulkAdd(initialLogs);

  const initialNotifs: NotificationItem[] = [
    {
      id: 'ntf-1',
      referenceNumber: 'NOTIF-INIT-1',
      title: 'Welcome to Poeage ArchStudio',
      description: 'All demonstration data is stored locally in IndexedDB. Use the top bar to switch roles or projects.',
      category: 'System',
      priority: 'Low',
      linkPath: '/dashboard',
      isRead: false,
      createdAt: iso(now),
      updatedAt: iso(now),
    },
  ];
  await db.notifications.bulkAdd(initialNotifs);

  // Prime sequences
  await db.numberSequences.bulkPut([
    { prefix: 'ENQ', year: 2026, lastNumber: enquiries.length },
    { prefix: 'CLT', year: 2026, lastNumber: clients.length },
    { prefix: 'AP', year: 2026, lastNumber: proposals.length },
    { prefix: 'Poeage', year: 2026, lastNumber: projects.length },
    { prefix: 'INV', year: 2026, lastNumber: invoices.length },
    { prefix: 'REC', year: 2026, lastNumber: payments.length },
    { prefix: 'TRN', year: 2026, lastNumber: transmittals.length },
    { prefix: 'RFI', year: 2026, lastNumber: rfis.length },
  ]);
}
