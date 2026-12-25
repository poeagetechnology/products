import { subDays, format } from 'date-fns';
import { db } from '../db';
import type {
  ActivityLog,
  AppNotification,
  AttendanceRecord,
  Branch,
  BusinessProfile,
  Client,
  ClientInvoice,
  ClientUpdate,
  ConstructionSite,
  Contractor,
  ContractorBill,
  DailyProgressReport,
  DailyWorkPlan,
  EmployeeSalary,
  Equipment,
  EquipmentUsageLog,
  FuelLog,
  GoodsReceiptNote,
  LabourAdvance,
  LabourAllocation,
  LabourGroup,
  LabourTransfer,
  LabourWorker,
  MaintenanceRecord,
  Material,
  MaterialConsumption,
  MaterialRequest,
  MaterialTestRecord,
  MeasurementRecord,
  NonConformanceReport,
  OvertimeRecord,
  PettyCashTransaction,
  PieceRateAgreement,
  Project,
  PurchaseOrder,
  PurchaseRequisition,
  QualityInspection,
  SafetyRecord,
  SiteAssignment,
  SiteBudget,
  SiteDiaryEntry,
  SiteDocument,
  SiteExpense,
  SiteInstruction,
  SiteIssue,
  SitePhoto,
  SiteTask,
  SiteZone,
  StaffMember,
  StockReconciliation,
  StockTransaction,
  StockTransfer,
  Supplier,
  SupplierBill,
  SupplierQuotation,
  TimesheetRecord,
  ToolRecord,
  WagePayment,
  WageSettlement,
  WorkActivity,
  WorkConstraint,
  WorkOrder,
} from '../../types/models';

const NOW = new Date().toISOString();
const USER = 'Aravindh Natarajan';
const dayStr = (daysAgo: number) => format(subDays(new Date(), daysAgo), 'yyyy-MM-dd');
const dayIso = (daysAgo: number) => subDays(new Date(), daysAgo).toISOString();
const pick = <T,>(arr: T[], idx: number): T => arr[idx % arr.length];

function makePhotoSvg(title: string, subtitle: string, accent: string, bg1: string, bg2: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500" viewBox="0 0 800 500">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
      <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="800" height="500" fill="url(#g)"/>
  <rect width="800" height="500" fill="url(#grid)"/>
  <g stroke="rgba(255,255,255,0.22)" stroke-width="2" fill="none">
    <rect x="90" y="130" width="220" height="260"/>
    <rect x="310" y="180" width="180" height="210"/>
    <rect x="490" y="110" width="210" height="280"/>
    <line x1="90" y1="200" x2="310" y2="200"/>
    <line x1="90" y1="270" x2="310" y2="270"/>
    <line x1="90" y1="340" x2="310" y2="340"/>
    <line x1="490" y1="180" x2="700" y2="180"/>
    <line x1="490" y1="250" x2="700" y2="250"/>
    <line x1="490" y1="320" x2="700" y2="320"/>
    <line x1="560" y1="110" x2="560" y2="390"/>
    <line x1="630" y1="110" x2="630" y2="390"/>
    <path d="M 60 390 L 740 390" stroke="${accent}" stroke-width="4"/>
  </g>
  <rect x="40" y="34" width="190" height="30" rx="6" fill="${accent}"/>
  <text x="54" y="54" font-family="sans-serif" font-size="13" font-weight="700" fill="#ffffff">Poeage SITE FIELD RECORD</text>
  <text x="40" y="438" font-family="sans-serif" font-size="24" font-weight="700" fill="#ffffff">${title.replace(/&/g, '&amp;')}</text>
  <text x="40" y="468" font-family="sans-serif" font-size="15" fill="rgba(255,255,255,0.8)">${subtitle.replace(/&/g, '&amp;')}</text>
</svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export async function ensureDatabaseSeeded(): Promise<void> {
  const existingSites = await db.sites.count();
  if (existingSites > 0) return;
  await seedDemoDatabase();
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.delete();
  await db.open();
  await seedDemoDatabase();
}

export async function seedDemoDatabase(): Promise<void> {
  const common = {
    createdAt: NOW,
    updatedAt: NOW,
    createdBy: USER,
    updatedBy: USER,
  };

  // 1. Business Profile
  const profile: BusinessProfile = {
    id: 'default',
    businessName: 'Poeage Civil Infrastructure Pvt. Ltd.',
    shortName: 'Poeage Civil Site Manager',
    address: '42, Avinashi Road, Peelamedu',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pinCode: '641004',
    phone: '+91 422 257 0000',
    email: 'ops@poeagetechnology.com',
    website: 'https://poeagetechnology.com',
    gstin: '33AAACL0000A1Z5',
    registrationNumber: 'CIN-U45201TN2021PTC000001',
    authorizedSignatory: 'Aravindh Natarajan',
    reportFooter: 'Powered by Poeage — Control Every Site. Optimize Every Resource.',
    currency: 'INR',
    financialYearStart: '04-01',
    dateFormat: 'dd MMM yyyy',
    defaultTaxRate: 18,
    overtimeMultiplier: 1.5,
    halfDayHoursThreshold: 4,
    regularHoursPerDay: 8,
    attendanceSymbols: {
      present: 'P',
      absent: 'A',
      half_day: 'HD',
      leave: 'L',
      holiday: 'H',
      weekly_off: 'WO',
    },
    updatedAt: NOW,
  };

  // 2. Branches (3)
  const branches: Branch[] = [
    {
      ...common,
      id: 'br-salem',
      code: 'BR-SLM',
      name: 'Salem HQ Division',
      city: 'Salem',
      address: '18, Omalur Main Road, Five Roads, Salem',
      managerName: 'Senthil Kumar',
      phone: '+91 98422 00101',
      status: 'active',
    },
    {
      ...common,
      id: 'br-cbe',
      code: 'BR-CBE',
      name: 'Coimbatore Metro Division',
      city: 'Coimbatore',
      address: '42, Avinashi Road, Peelamedu, Coimbatore',
      managerName: 'Karthik Subramanian',
      phone: '+91 98422 00102',
      status: 'active',
    },
    {
      ...common,
      id: 'br-erode',
      code: 'BR-ERD',
      name: 'Erode Industrial Division',
      city: 'Erode',
      address: '77, Perundurai Road, Erode',
      managerName: 'Rajarajan M.',
      phone: '+91 98422 00103',
      status: 'active',
    },
  ];

  // 3. Clients (12)
  const clientSpecs = [
    ['Kongu Developers Pvt Ltd', 'Kongu Group', 'Salem', 'Shanmugam K.'],
    ['Emerald Homes & Villas', 'Emerald Realty', 'Coimbatore', 'Meenakshi S.'],
    ['Cauvery Commercial Estates', 'Cauvery Corp', 'Erode', 'Murugesan R.'],
    ['Greenfield Living LLP', 'Greenfield Homes', 'Tiruppur', 'Anandakumar P.'],
    ['Skyline Logistics Parks', 'Skyline Infra', 'Hosur', 'Venkatesh B.'],
    ['Sunrise Residential Trust', 'Sunrise Estates', 'Namakkal', 'Jayalakshmi T.'],
    ['Horizon Tech Spaces', 'Horizon IT', 'Chennai', 'Raghuraman N.'],
    ['Riverstone Foundations', 'Riverstone Infra', 'Karur', 'Balasubramanian S.'],
    ['Silver Oak Heritage', 'Silver Oak', 'Madurai', 'Priyadharshini V.'],
    ['Grand Avenue Retail', 'Grand Avenue', 'Trichy', 'Natarajan G.'],
    ['Bharath Civic Ventures', 'Bharath Group', 'Dharmapuri', 'Srinivasan K.'],
    ['Theni Agro Cold Storage', 'Theni Agro', 'Theni', 'Karuppasamy M.'],
  ];
  const clients: Client[] = clientSpecs.map((c, i) => ({
    ...common,
    id: `cli-${i + 1}`,
    code: `CLI-${String(i + 1).padStart(3, '0')}`,
    name: c[0],
    companyName: c[1],
    city: c[2],
    contactPerson: c[3],
    mobile: `+91 98400 ${String(10000 + i * 111).slice(0, 5)}`,
    email: `contact@${c[1].toLowerCase().replace(/\s+/g, '')}.example`,
    address: `Plot ${i + 12}, Main Road, ${c[2]}, Tamil Nadu`,
    paymentTerms: i % 2 === 0 ? 'Net 15 Days' : 'Milestone Based',
    status: 'active',
  }));

  // 4. Projects (8)
  const projectNames = [
    ['Kongu Residency Phase II', 'cli-1', 'br-salem', 48000000],
    ['Emerald Luxury Villas', 'cli-2', 'br-cbe', 36000000],
    ['Cauvery Business Park', 'cli-3', 'br-erode', 62000000],
    ['Greenfield Heights Apartments', 'cli-4', 'br-cbe', 54000000],
    ['Skyline Industrial Hub', 'cli-5', 'br-salem', 41000000],
    ['Horizon Office Tower', 'cli-7', 'br-cbe', 75000000],
    ['Riverstone Infrastructure', 'cli-8', 'br-erode', 29000000],
    ['Silver Oak Renovation Works', 'cli-9', 'br-salem', 18000000],
  ] as const;
  const projects: Project[] = projectNames.map((p, i) => ({
    ...common,
    id: `prj-${i + 1}`,
    code: `PRJ-2026-${String(i + 1).padStart(3, '0')}`,
    name: p[0],
    clientId: p[1],
    branchId: p[2],
    startDate: dayStr(180 - i * 15),
    targetEndDate: dayStr(-(120 + i * 20)),
    totalBudget: p[3],
    status: i === 7 ? 'completed' : 'active',
  }));

  // 5. Staff: Engineers (15) & Supervisors (12)
  const engineerNames = [
    'Karthik Subramanian', 'Pradeep Raj', 'Suresh Kumar', 'Deepak Venkat',
    'Manikandan R.', 'Senthil Nathan', 'Vigneshwaran M.', 'Anitha Selvam',
    'Harishankar P.', 'Naveen Balaji', 'Gayathri Devi', 'Saravanan T.',
    'Arjun Ramakrishnan', 'Kavitha Murugan', 'Dinesh Kumar S.',
  ];
  const supervisorNames = [
    'Muruganandam V.', 'Sivakumar P.', 'Ramesh Babu', 'Selvamani K.',
    'Periyasamy N.', 'Kaliyappan R.', 'Thangavel M.', 'Velmurugan S.',
    'Chinnasamy D.', 'Subramani G.', 'Loganathan T.', 'Marimuthu A.',
  ];
  const staff: StaffMember[] = [
    ...engineerNames.map((name, i) => ({
      ...common,
      id: `eng-${i + 1}`,
      code: `ENG-${String(i + 1).padStart(4, '0')}`,
      name,
      staffType: 'engineer' as const,
      designation: pick(
        ['Senior Civil Engineer', 'Site Engineer', 'Junior Civil Engineer', 'Planning Engineer', 'Quantity Surveyor', 'QA/QC Engineer', 'HSE Safety Officer'],
        i,
      ),
      qualification: i % 3 === 0 ? 'M.E. Structural' : 'B.E. Civil',
      experienceYears: 3 + (i % 11),
      mobile: `+91 97890 ${String(21000 + i * 137).slice(0, 5)}`,
      email: `${name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12)}@poeagetechnology.com`,
      branchId: pick(['br-salem', 'br-cbe', 'br-erode'], i),
      assignedSiteIds: [`site-${(i % 10) + 1}`],
      monthlySalary: 32000 + (i % 6) * 8500,
      joiningDate: dayStr(400 + i * 45),
      status: i === 14 ? ('on_leave' as const) : ('active' as const),
    })),
    ...supervisorNames.map((name, i) => ({
      ...common,
      id: `sup-${i + 1}`,
      code: `SUPV-${String(i + 1).padStart(4, '0')}`,
      name,
      staffType: 'supervisor' as const,
      designation: i % 3 === 0 ? 'General Foreman' : 'Site Supervisor',
      qualification: 'Diploma Civil',
      experienceYears: 5 + (i % 12),
      mobile: `+91 94430 ${String(31000 + i * 151).slice(0, 5)}`,
      email: `${name.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12)}@poeagetechnology.com`,
      branchId: pick(['br-salem', 'br-cbe', 'br-erode'], i),
      assignedSiteIds: [`site-${(i % 10) + 1}`],
      monthlySalary: 22000 + (i % 5) * 4000,
      joiningDate: dayStr(500 + i * 38),
      status: 'active' as const,
    })),
  ];

  // 6. Construction Sites (12)
  const siteSpecs: Array<[string, string, string, string, string, string, string, number, number, ConstructionSite['status']]> = [
    ['Kongu Residency - Block A', 'prj-1', 'cli-1', 'br-salem', 'Salem', 'Apartment construction', 'RCC Superstructure', 18500000, 68, 'active'],
    ['Emerald Villa Construction', 'prj-2', 'cli-2', 'br-cbe', 'Coimbatore', 'Residential construction', 'Brickwork & Plastering', 12000000, 54, 'active'],
    ['Cauvery Commercial Site', 'prj-3', 'cli-3', 'br-erode', 'Erode', 'Commercial construction', 'Structural RCC Frame', 24000000, 42, 'active'],
    ['Greenfield Apartment Site', 'prj-4', 'cli-4', 'br-cbe', 'Tiruppur', 'Apartment construction', 'Foundation & Plinth', 21000000, 31, 'active'],
    ['Skyline Industrial Warehouse', 'prj-5', 'cli-5', 'br-salem', 'Hosur', 'Warehouse construction', 'PEB & Flooring', 19500000, 76, 'active'],
    ['Sunrise Residential Extension', 'prj-1', 'cli-6', 'br-salem', 'Namakkal', 'Residential construction', 'MEP & Finishing', 8500000, 82, 'active'],
    ['Horizon Office Construction', 'prj-6', 'cli-7', 'br-cbe', 'Chennai', 'Commercial construction', 'Core & Slab Casting', 32000000, 47, 'active'],
    ['Riverstone Foundation Works', 'prj-7', 'cli-8', 'br-erode', 'Karur', 'Infrastructure work', 'Excavation & Piling', 14500000, 22, 'mobilization'],
    ['Silver Oak Renovation Site', 'prj-8', 'cli-9', 'br-salem', 'Madurai', 'Renovation', 'Handover Complete', 7800000, 100, 'completed'],
    ['Grand Avenue Finishing Works', 'prj-3', 'cli-10', 'br-erode', 'Trichy', 'Interior civil work', 'Tile & Painting', 9200000, 91, 'active'],
    ['Gobichettipalayam School Block', 'prj-7', 'cli-11', 'br-erode', 'Gobichettipalayam', 'Institutional construction', 'Completed & Handed Over', 11000000, 100, 'completed'],
    ['Perundurai Cold Store Unit', 'prj-5', 'cli-12', 'br-erode', 'Perundurai', 'Industrial construction', 'Planning & Approval', 13500000, 8, 'planned'],
  ];

  const sites: ConstructionSite[] = siteSpecs.map((s, i) => ({
    ...common,
    id: `site-${i + 1}`,
    code: `SITE-2026-${String(i + 1).padStart(4, '0')}`,
    name: s[0],
    projectId: s[1],
    clientId: s[2],
    branchId: s[3],
    city: s[4],
    district: s[4],
    state: 'Tamil Nadu',
    pinCode: `636${String(100 + i * 7)}`,
    location: `${s[4]}, Tamil Nadu`,
    constructionType: s[5],
    description: `${s[5]} managed by Poeage site operations team. Current stage: ${s[6]}.`,
    plotAreaSqFt: 6500 + i * 1800,
    builtUpAreaSqFt: 12000 + i * 3200,
    floors: 2 + (i % 5),
    blocks: 1 + (i % 3),
    stage: s[6],
    structuralSystem: i === 4 ? 'Steel PEB Frame' : 'RCC Moment Resisting Frame',
    engineerId: `eng-${(i % 10) + 1}`,
    supervisorId: `sup-${(i % 10) + 1}`,
    storekeeperName: pick(['Ramesh Babu', 'Velmurugan S.', 'Subramani G.', 'Loganathan T.'], i),
    plannedStartDate: dayStr(150 - i * 10),
    actualStartDate: s[9] === 'planned' ? undefined : dayStr(145 - i * 10),
    plannedCompletionDate: dayStr(-(90 + i * 18)),
    approvedBudget: s[7],
    labourBudget: Math.round(s[7] * 0.24),
    materialBudget: Math.round(s[7] * 0.48),
    equipmentBudget: Math.round(s[7] * 0.08),
    contractorBudget: Math.round(s[7] * 0.14),
    overheadBudget: Math.round(s[7] * 0.06),
    physicalProgress: s[8],
    weatherToday: pick(['Sunny · 33°C', 'Partly Cloudy · 30°C', 'Clear · 32°C', 'Light Breeze · 29°C'], i),
    favorite: i < 3,
    status: s[9],
  }));

  // 7. Site Zones (36)
  const zoneTemplates = [
    ['Block A', 'Ground Floor', 'Foundation & Plinth Zone', 'zone'],
    ['Block A', 'First Floor', 'RCC Slab & Column Zone', 'floor'],
    ['Block B', 'Ground Floor', 'Masonry & External Area', 'external'],
  ] as const;
  const siteZones: SiteZone[] = sites.flatMap((site, si) =>
    zoneTemplates.map((zt, zi) => ({
      ...common,
      id: `zone-${si + 1}-${zi + 1}`,
      code: `ZONE-${String(si * 3 + zi + 1).padStart(4, '0')}`,
      siteId: site.id,
      block: zt[0],
      floor: zt[1],
      name: `${zt[0]} - ${zt[2]}`,
      locationType: zt[3],
      areaSqFt: Math.round(site.builtUpAreaSqFt / 3),
      supervisorId: site.supervisorId,
      progress: Math.min(100, Math.max(0, site.physicalProgress + (zi === 0 ? 15 : zi === 1 ? 0 : -12))),
      status: site.status === 'completed' ? 'completed' : zi === 0 ? 'completed' : zi === 1 ? 'in_progress' : 'planned',
    })),
  );

  // 8. Site Assignments
  const siteAssignments: SiteAssignment[] = sites.slice(0, 10).flatMap((site, i) => [
    {
      ...common,
      id: `asgn-e-${i + 1}`,
      staffId: site.engineerId,
      staffName: staff.find((s) => s.id === site.engineerId)?.name ?? 'Site Engineer',
      siteId: site.id,
      role: 'Primary Site Engineer',
      startDate: site.plannedStartDate,
      responsibility: 'Daily work plan, DPR, measurements & quality coordination',
      isPrimary: true,
      status: 'active',
    },
    {
      ...common,
      id: `asgn-s-${i + 1}`,
      staffId: site.supervisorId,
      staffName: staff.find((s) => s.id === site.supervisorId)?.name ?? 'Site Supervisor',
      siteId: site.id,
      role: 'Site Supervisor',
      startDate: site.plannedStartDate,
      responsibility: 'Labour muster roll, crew allocation & site safety supervision',
      isPrimary: true,
      status: 'active',
    },
  ]);

  // 9. Contractors (12)
  const contractorSpecs = [
    ['Palanisamy Civil Works', 'Civil contractor', 'Masonry & RCC', 5],
    ['Sri Murugan Shuttering Co.', 'Shuttering contractor', 'Formwork', 5],
    ['Kovai Steel Fixers', 'Reinforcement contractor', 'Bar Bending', 5],
    ['Erode Plastering & Tile', 'Flooring contractor', 'Finishing', 3],
    ['Cauvery Electricals', 'Electrical contractor', 'MEP Electrical', 5],
    ['Kongu Plumbing Systems', 'Plumbing contractor', 'MEP Plumbing', 5],
    ['Apex Waterproofing', 'Labour contractor', 'Waterproofing', 5],
    ['TN Painting Crew', 'Painting contractor', 'Painting', 3],
    ['Salem Earthmovers', 'Equipment contractor', 'Excavation', 0],
    ['Vellore Masonry Gang', 'Masonry contractor', 'Brickwork', 5],
    ['Classic Fabrication Works', 'Labour contractor', 'Doors & Windows', 5],
    ['Smart Floor Screeders', 'Flooring contractor', 'Industrial Flooring', 5],
  ] as const;
  const contractors: Contractor[] = contractorSpecs.map((c, i) => ({
    ...common,
    id: `con-${i + 1}`,
    code: `CON-${String(i + 1).padStart(4, '0')}`,
    name: c[0],
    companyName: c[0],
    contractorType: c[1],
    tradeCategory: c[2],
    contactPerson: pick(['Palanisamy K.', 'Muthuraman S.', 'Krishnamurthy P.', 'Gopalakrishnan R.', 'Rajendran V.'], i),
    mobile: `+91 98650 ${String(40000 + i * 213).slice(0, 5)}`,
    email: `contractor${i + 1}@demo.example`,
    gstin: `33AABCC${String(1000 + i)}D1Z${i % 9}`,
    retentionPct: c[3],
    paymentTerms: 'RA Bill · Net 15 Days',
    assignedSiteIds: [`site-${(i % 8) + 1}`, `site-${((i + 2) % 8) + 1}`],
    workOrderValue: 850000 + i * 240000,
    certifiedValue: 480000 + i * 145000,
    paidAmount: 380000 + i * 115000,
    outstandingAmount: 100000 + i * 30000,
    status: 'active',
  }));

  // 10. Work Activities (60)
  const activityTemplates: Array<[string, string, string, number, number, string]> = [
    ['Foundation Excavation', 'Excavation', 'm³', 450, 380, 'General labour'],
    ['PCC M15 Levelling Bed', 'PCC', 'm³', 120, 6200, 'Concrete worker'],
    ['RCC Column & Beam Casting', 'RCC', 'm³', 280, 9800, 'Concrete worker'],
    ['TMT Reinforcement Fixing', 'Reinforcement', 'MT', 22, 74000, 'Bar bender'],
    ['AAC Block Masonry Work', 'Blockwork', 'm²', 1650, 1150, 'Mason'],
    ['Internal Cement Plastering', 'Plastering', 'm²', 2100, 420, 'Mason'],
  ];
  const workActivities: WorkActivity[] = sites.slice(0, 10).flatMap((site, si) =>
    activityTemplates.map((at, ai) => {
      const plannedQty = Math.round(at[3] * (0.7 + (si % 4) * 0.25));
      const ratio =
        site.status === 'completed'
          ? 1
          : Math.min(1, Math.max(0.15, (site.physicalProgress + (2 - ai) * 14) / 100));
      const completedQty = Math.round(plannedQty * ratio);
      const progress = Math.round((completedQty / plannedQty) * 100);
      const status: WorkActivity['status'] =
        progress >= 100
          ? 'completed'
          : si % 3 === 1 && ai === 3
            ? 'delayed'
            : si % 4 === 2 && ai === 4
              ? 'blocked'
              : progress > 0
                ? 'in_progress'
                : 'planned';
      return {
        ...common,
        id: `act-${si + 1}-${ai + 1}`,
        code: `ACT-${String(si * 6 + ai + 1).padStart(4, '0')}`,
        siteId: site.id,
        zoneId: `zone-${si + 1}-${(ai % 3) + 1}`,
        name: `${at[0]} (${site.name.split(' ')[0]})`,
        category: at[1],
        description: `${at[0]} at ${site.name} as per approved drawings.`,
        plannedQty,
        completedQty,
        unit: at[2],
        plannedUnitCost: at[4],
        plannedStartDate: dayStr(90 - ai * 12),
        plannedFinishDate: dayStr(-(20 + (5 - ai) * 14)),
        responsibleEngineerId: site.engineerId,
        supervisorId: site.supervisorId,
        contractorId: `con-${((si + ai) % 10) + 1}`,
        requiredWorkers: 8 + (ai % 4) * 4,
        requiredLabourCategory: at[5],
        requiredMaterialSummary: ai === 2 ? 'OPC Cement, M-Sand, 20mm Aggregate' : ai === 3 ? 'TMT Steel, Binding Wire' : 'Cement, Sand, Blocks',
        requiredEquipmentSummary: ai === 0 ? 'JCB Excavator' : ai === 2 ? 'Concrete Mixer & Vibrator' : 'Hoist & Scaffolding',
        drawingRef: `DWG-${si + 1}-STR-0${ai + 1}`,
        qualityCheckRequired: ai <= 3,
        priority: status === 'delayed' || status === 'blocked' ? 'critical' : ai < 3 ? 'high' : 'medium',
        progress,
        status,
      };
    }),
  );

  // 11. Daily Work Plans (30) & Constraints (16)
  const dailyWorkPlans: DailyWorkPlan[] = workActivities.slice(0, 30).map((act, i) => ({
    ...common,
    id: `dwp-${i + 1}`,
    code: `PLAN-2026-${String(i + 1).padStart(4, '0')}`,
    planDate: dayStr(i % 3),
    siteId: act.siteId,
    zoneId: act.zoneId,
    activityId: act.id,
    shift: 'Day',
    targetQty: Math.max(2, Math.round(act.plannedQty * 0.08)),
    unit: act.unit,
    responsibleEngineerId: act.responsibleEngineerId,
    supervisorId: act.supervisorId ?? 'sup-1',
    requiredWorkers: act.requiredWorkers,
    allocatedWorkers: i % 5 === 0 ? act.requiredWorkers - 3 : act.requiredWorkers,
    materialReadiness: i % 6 === 0 ? 'shortage' : i % 4 === 0 ? 'pending' : 'ready',
    equipmentReadiness: i % 7 === 0 ? 'unavailable' : 'ready',
    drawingAvailable: i % 9 !== 0,
    predecessorComplete: i % 8 !== 0,
    approvalRecorded: i % 10 !== 0,
    priority: act.priority,
    status: act.status === 'blocked' ? 'blocked' : act.status === 'completed' ? 'completed' : i % 3 === 0 ? 'in_progress' : 'planned',
  }));

  const workConstraints: WorkConstraint[] = [
    'Labour shortage', 'Material shortage', 'Equipment unavailable', 'Drawing pending',
    'Client approval pending', 'Quality issue', 'Predecessor incomplete', 'Weather interruption',
  ].flatMap((ct, i) => [0, 1].map((j) => ({
    ...common,
    id: `cst-${i * 2 + j + 1}`,
    code: `CONSTR-${String(i * 2 + j + 1).padStart(4, '0')}`,
    siteId: `site-${((i + j * 3) % 8) + 1}`,
    activityId: workActivities[(i * 2 + j) % workActivities.length].id,
    constraintType: ct as WorkConstraint['constraintType'],
    description: `${ct} impacting scheduled site execution for target milestone.`,
    responsiblePerson: staff[(i + j) % staff.length].name,
    raisedDate: dayStr(2 + i),
    requiredResolutionDate: dayStr(-(2 + j * 3)),
    priority: i < 3 ? 'critical' : i < 6 ? 'high' : 'medium',
    status: j === 1 && i > 4 ? 'resolved' : i % 2 === 0 ? 'open' : 'in_progress',
  })));

  // 12. Labour Workers (120) & Labour Groups (12)
  const firstNames = [
    'Murugan', 'Velu', 'Senthil', 'Pandi', 'Karthik', 'Muthu', 'Selvam', 'Kannan',
    'Ravi', 'Suresh', 'Ramesh', 'Ganesh', 'Prakash', 'Kumar', 'Shankar', 'Balu',
    'Perumal', 'Mani', 'Vijay', 'Saravanan', 'Mahesh', 'Logu', 'Arun', 'Deepak',
  ];
  const lastInitials = ['K.', 'M.', 'S.', 'R.', 'P.', 'T.', 'V.', 'G.', 'N.', 'D.'];
  const labourCategories = [
    ['Mason', 'Skilled', 950],
    ['Mason helper', 'Unskilled', 620],
    ['Bar bender', 'Skilled', 980],
    ['Shuttering carpenter', 'Skilled', 1000],
    ['Concrete worker', 'Semi-Skilled', 750],
    ['Electrician', 'Skilled', 1050],
    ['Plumber', 'Skilled', 980],
    ['Painter', 'Semi-Skilled', 820],
    ['Tile worker', 'Skilled', 950],
    ['General labour', 'Unskilled', 580],
  ] as const;

  const labourWorkers: LabourWorker[] = Array.from({ length: 120 }, (_, i) => {
    const cat = pick([...labourCategories], i);
    const siteIdx = (i % 8) + 1;
    return {
      ...common,
      id: `lab-${i + 1}`,
      code: `LAB-${String(i + 1).padStart(4, '0')}`,
      name: `${pick(firstNames, i)} ${pick(lastInitials, Math.floor(i / 2))}`,
      mobile: `+91 90030 ${String(50000 + i * 73).slice(0, 5)}`,
      city: pick(['Salem', 'Erode', 'Coimbatore', 'Namakkal', 'Tiruppur', 'Karur'], i),
      category: cat[0],
      skillLevel: cat[1],
      employmentType: i % 4 === 0 ? 'Direct' : i % 4 === 1 ? 'Contractor' : i % 4 === 2 ? 'Piece-Rate' : 'Contractor',
      contractorId: i % 4 === 0 ? undefined : `con-${(i % 10) + 1}`,
      groupId: `grp-${(i % 12) + 1}`,
      siteId: `site-${siteIdx}`,
      wageType: i % 4 === 2 ? 'piece_rate' : 'daily',
      wageRate: cat[2],
      overtimeRate: Math.round((cat[2] / 8) * 1.5),
      safetyInductionCompleted: i % 11 !== 0,
      ppeIssued: i % 9 !== 0,
      joiningDate: dayStr(60 + (i % 12) * 20),
      outstandingWages: i % 3 === 0 ? cat[2] * ((i % 4) + 1) : 0,
      status: i % 19 === 0 ? 'on_leave' : i % 13 === 0 ? 'available' : 'active',
    };
  });

  const labourGroups: LabourGroup[] = Array.from({ length: 12 }, (_, i) => {
    const members = labourWorkers.filter((w) => w.groupId === `grp-${i + 1}`);
    const siteId = `site-${(i % 8) + 1}`;
    return {
      ...common,
      id: `grp-${i + 1}`,
      code: `GRP-${String(i + 1).padStart(4, '0')}`,
      name: `${pick(['Kaveri', 'Kongu', 'Chera', 'Velliangiri', 'Yercaud', 'Bhavani'], i)} ${pick(['Masonry', 'RCC', 'Steel', 'Shuttering', 'Finishing', 'MEP'], i)} Gang`,
      leaderName: members[0]?.name ?? 'Group Leader',
      leaderId: members[0]?.id,
      contractorId: i % 3 === 0 ? undefined : `con-${(i % 10) + 1}`,
      category: pick(['Mason', 'Concrete worker', 'Bar bender', 'Shuttering carpenter', 'Painter', 'Electrician'], i),
      memberIds: members.map((m) => m.id),
      siteId,
      activeActivityId: workActivities.find((a) => a.siteId === siteId)?.id,
      specialization: pick(['Structural RCC', 'AAC Blockwork', 'Bar Bending', 'Formwork', 'Plastering', 'Electrical Conduit'], i),
      status: 'active',
    };
  });

  // 13. Labour Allocations (90) & Attendance (450+ across last 5 days)
  const labourAllocations: LabourAllocation[] = labourWorkers.slice(0, 90).map((w, i) => {
    const act = workActivities.find((a) => a.siteId === w.siteId) ?? workActivities[0];
    return {
      ...common,
      id: `alloc-${i + 1}`,
      code: `ALLOC-2026-${String(i + 1).padStart(4, '0')}`,
      allocationDate: dayStr(0),
      siteId: w.siteId,
      zoneId: act.zoneId,
      activityId: act.id,
      workerId: w.id,
      groupId: w.groupId,
      category: w.category,
      shift: 'Day',
      plannedHours: 8,
      status: 'assigned',
    };
  });

  const attendance: AttendanceRecord[] = [];
  let attIdx = 1;
  for (let d = 0; d < 5; d++) {
    const date = dayStr(d);
    for (let wi = 0; wi < 90; wi++) {
      const w = labourWorkers[wi];
      const mod = (wi + d * 7) % 18;
      const status: AttendanceRecord['status'] =
        mod === 0 ? 'absent' : mod === 5 ? 'half_day' : mod === 11 ? 'leave' : 'present';
      const regularHours = status === 'present' ? 8 : status === 'half_day' ? 4 : 0;
      const overtimeHours = status === 'present' && (wi + d) % 7 === 0 ? 2 : 0;
      const payableDayFraction = status === 'present' ? 1 : status === 'half_day' ? 0.5 : status === 'leave' ? 0 : 0;
      attendance.push({
        ...common,
        id: `att-${attIdx}`,
        code: `ATT-2026-${String(attIdx).padStart(4, '0')}`,
        attendanceDate: date,
        siteId: w.siteId,
        workerId: w.id,
        groupId: w.groupId,
        shift: 'Day',
        checkIn: status === 'absent' || status === 'leave' ? '' : '08:30',
        checkOut: status === 'absent' || status === 'leave' ? '' : status === 'half_day' ? '13:00' : overtimeHours > 0 ? '19:30' : '17:30',
        breakMinutes: status === 'present' ? 60 : 30,
        regularHours,
        overtimeHours,
        payableDayFraction,
        status,
        approvalStatus: d === 0 && wi % 4 === 0 ? 'submitted' : 'approved',
        entryMode: 'manual',
      });
      attIdx++;
    }
  }

  // 14. Timesheets, Overtime, Transfers
  const timesheets: TimesheetRecord[] = attendance.slice(0, 40).map((a, i) => ({
    ...common,
    id: `ts-${i + 1}`,
    code: `TS-2026-${String(i + 1).padStart(4, '0')}`,
    workDate: a.attendanceDate,
    siteId: a.siteId,
    workerId: a.workerId,
    activityId: (workActivities.find((wa) => wa.siteId === a.siteId) ?? workActivities[0]).id,
    regularHours: a.regularHours,
    overtimeHours: a.overtimeHours,
    totalHours: a.regularHours + a.overtimeHours,
    supervisorId: 'sup-1',
    workDescription: 'Scheduled site execution work',
    status: i % 5 === 0 ? 'submitted' : 'approved',
  }));

  const overtimeRecords: OvertimeRecord[] = attendance
    .filter((a) => a.overtimeHours > 0)
    .slice(0, 25)
    .map((a, i) => {
      const w = labourWorkers.find((lw) => lw.id === a.workerId) ?? labourWorkers[0];
      return {
        ...common,
        id: `ot-${i + 1}`,
        code: `OT-2026-${String(i + 1).padStart(4, '0')}`,
        workDate: a.attendanceDate,
        siteId: a.siteId,
        workerId: a.workerId,
        activityId: (workActivities.find((wa) => wa.siteId === a.siteId) ?? workActivities[0]).id,
        requestedHours: a.overtimeHours,
        approvedHours: i % 4 === 0 ? 0 : a.overtimeHours,
        overtimeRate: w.overtimeRate,
        amount: a.overtimeHours * w.overtimeRate,
        reason: 'Concrete pouring & curing extension',
        approvedBy: i % 4 === 0 ? undefined : 'Karthik Subramanian',
        status: i % 4 === 0 ? 'pending_approval' : 'approved',
      };
    });

  const labourTransfers: LabourTransfer[] = [0, 1, 2, 3, 4].map((i) => ({
    ...common,
    id: `trf-${i + 1}`,
    code: `LTR-2026-${String(i + 1).padStart(4, '0')}`,
    transferDate: dayStr(i * 2),
    workerIds: [labourWorkers[i * 3].id, labourWorkers[i * 3 + 1].id],
    sourceSiteId: `site-${(i % 6) + 1}`,
    destinationSiteId: `site-${((i + 1) % 6) + 1}`,
    reason: 'Urgent slab concreting support',
    requestedBy: 'Pradeep Raj',
    approvedBy: i < 3 ? 'Karthik Subramanian' : undefined,
    status: i < 2 ? 'received' : i === 2 ? 'transferred' : 'requested',
  }));

  // 15. Wages, Settlements, Piece-rate, Advances, Payments, Salaries
  const wageSettlements: WageSettlement[] = Array.from({ length: 16 }, (_, i) => {
    const gross = 48000 + (i % 5) * 14500;
    const ot = 4500 + (i % 4) * 1800;
    const adv = 3000 + (i % 3) * 1500;
    const net = gross + ot - adv;
    const status: WageSettlement['status'] =
      i < 8 ? 'paid' : i < 12 ? 'partially_paid' : i < 14 ? 'approved' : 'calculated';
    const paid = status === 'paid' ? net : status === 'partially_paid' ? Math.round(net * 0.5) : 0;
    return {
      ...common,
      id: `set-${i + 1}`,
      code: `SET-2026-${String(i + 1).padStart(4, '0')}`,
      periodStart: dayStr(14 + Math.floor(i / 4) * 7),
      periodEnd: dayStr(8 + Math.floor(i / 4) * 7),
      siteId: `site-${(i % 8) + 1}`,
      contractorId: i % 3 === 0 ? undefined : `con-${(i % 6) + 1}`,
      workerCount: 10 + (i % 6) * 2,
      grossWages: gross,
      overtimeAmount: ot,
      allowances: 0,
      advanceRecovery: adv,
      deductions: 0,
      netPayable: net,
      paidAmount: paid,
      outstandingAmount: net - paid,
      settlementType: i % 5 === 0 ? 'daily' : 'weekly',
      paymentDate: paid > 0 ? dayStr(6 + (i % 5)) : undefined,
      status,
    };
  });

  const pieceRateAgreements: PieceRateAgreement[] = Array.from({ length: 10 }, (_, i) => {
    const act = workActivities[i * 4] ?? workActivities[0];
    const rate = act.unit === 'm²' ? 320 : act.unit === 'MT' ? 6800 : 1200;
    const agreedQty = Math.round(act.plannedQty * 0.5);
    const certifiedQty = Math.round(agreedQty * 0.7);
    const grossEarnings = certifiedQty * rate;
    return {
      ...common,
      id: `prw-${i + 1}`,
      code: `PRW-2026-${String(i + 1).padStart(4, '0')}`,
      siteId: act.siteId,
      activityId: act.id,
      groupId: `grp-${(i % 10) + 1}`,
      contractorId: `con-${(i % 8) + 1}`,
      description: `${act.name} — Piece-rate package`,
      unit: act.unit,
      agreedQty,
      completedQty: Math.round(agreedQty * 0.78),
      certifiedQty,
      ratePerUnit: rate,
      grossEarnings,
      paidAmount: Math.round(grossEarnings * 0.65),
      status: i % 3 === 0 ? 'partially_paid' : 'active',
    };
  });

  const labourAdvances: LabourAdvance[] = Array.from({ length: 18 }, (_, i) => {
    const amount = 2500 + (i % 5) * 1500;
    const recovered = i < 6 ? amount : i < 12 ? Math.round(amount * 0.4) : 0;
    return {
      ...common,
      id: `adv-${i + 1}`,
      code: `ADV-2026-${String(i + 1).padStart(4, '0')}`,
      workerId: labourWorkers[i * 4].id,
      siteId: labourWorkers[i * 4].siteId,
      advanceDate: dayStr(4 + i * 2),
      amount,
      recoveredAmount: recovered,
      outstandingAmount: amount - recovered,
      reason: pick(['Medical emergency', 'Family travel', 'Festival advance', 'Accommodation deposit'], i),
      paymentMethod: i % 2 === 0 ? 'UPI' : 'Cash',
      status: recovered === amount ? 'recovered' : recovered > 0 ? 'partially_recovered' : 'paid',
    };
  });

  const wagePayments: WagePayment[] = wageSettlements
    .filter((s) => s.paidAmount > 0)
    .map((s, i) => ({
      ...common,
      id: `wp-${i + 1}`,
      code: `WPAY-2026-${String(i + 1).padStart(4, '0')}`,
      paymentDate: s.paymentDate ?? dayStr(5),
      settlementId: s.id,
      siteId: s.siteId,
      amount: s.paidAmount,
      paymentMethod: i % 2 === 0 ? 'Bank Transfer' : i % 3 === 0 ? 'UPI' : 'Cash',
      referenceNo: `DEMO-TXN-${String(880000 + i * 47)}`,
      notes: `Settlement ${s.code} (demonstration record)`,
      status: 'confirmed',
    }));

  const employeeSalaries: EmployeeSalary[] = staff.slice(0, 18).map((s, i) => {
    const basic = Math.round(s.monthlySalary * 0.6);
    const hra = Math.round(s.monthlySalary * 0.2);
    const siteAll = Math.round(s.monthlySalary * 0.12);
    const travel = s.monthlySalary - basic - hra - siteAll;
    const ded = Math.round(s.monthlySalary * 0.05);
    const net = s.monthlySalary - ded;
    return {
      ...common,
      id: `sal-${i + 1}`,
      code: `SAL-2026-${String(i + 1).padStart(4, '0')}`,
      staffId: s.id,
      staffName: s.name,
      designation: s.designation,
      month: format(new Date(), 'yyyy-MM'),
      siteId: s.assignedSiteIds[0],
      payableDays: 26,
      basicSalary: basic,
      hra,
      siteAllowance: siteAll,
      travelAllowance: travel,
      deductions: ded,
      advanceRecovery: 0,
      netSalary: net,
      paidAmount: i < 10 ? net : 0,
      status: i < 10 ? 'paid' : i < 14 ? 'approved' : 'calculated',
    };
  });

  // 16. Suppliers (12)
  const supplierSpecs = [
    ['UltraTech Cement Depot', 'Cement', 'Coimbatore'],
    ['TISCON Steel Traders', 'Reinforcement steel', 'Salem'],
    ['Cauvery Aggregates & M-Sand', 'Sand', 'Erode'],
    ['Bharath AAC Blocks Pvt Ltd', 'Concrete blocks', 'Tiruppur'],
    ['Shakti RMC Plants', 'Ready-mix concrete', 'Coimbatore'],
    ['Kongu Hardware & Wire', 'Hardware', 'Salem'],
    ['Supreme Plumbing World', 'Plumbing materials', 'Erode'],
    ['Finolex Electricals Hub', 'Electrical materials', 'Coimbatore'],
    ['Asian Paints Pro Dealer', 'Paint', 'Salem'],
    ['Dr. Fixit Waterproofing Co.', 'Waterproofing materials', 'Coimbatore'],
    ['Kag Ceramics & Tiles', 'Flooring materials', 'Erode'],
    ['SafeGuard PPE Supplies', 'Safety equipment', 'Salem'],
  ] as const;
  const suppliers: Supplier[] = supplierSpecs.map((s, i) => ({
    ...common,
    id: `suppl-${i + 1}`,
    code: `SUPP-${String(i + 1).padStart(4, '0')}`,
    name: s[0],
    category: s[1],
    contactPerson: pick(['Vikramaditya R.', 'Senthilvel K.', 'Balakrishnan M.', 'Padmanabhan S.'], i),
    mobile: `+91 98421 ${String(60000 + i * 319).slice(0, 5)}`,
    email: `sales@supplier${i + 1}.example`,
    city: s[2],
    gstin: `33AAACS${String(2000 + i)}E1Z${i % 9}`,
    paymentTerms: 'Net 30 Days',
    creditDays: 30,
    leadTimeDays: 2 + (i % 5),
    onTimeDeliveryPct: 86 + (i % 13),
    qualityAcceptancePct: 93 + (i % 7),
    outstandingPayable: 65000 + (i % 6) * 42000,
    status: 'active',
  }));

  // 17. Materials (24)
  const matSpecs: Array<[string, string, string, string, string, number, number, number, string]> = [
    ['OPC 53 Grade Cement', 'Cement', 'UltraTech', '53 Grade', 'Bags', 395, 150, 1200, 'suppl-1'],
    ['PPC Cement', 'Cement', 'Ramco', 'PPC', 'Bags', 375, 120, 1000, 'suppl-1'],
    ['TMT Steel 16mm Fe500D', 'Reinforcement steel', 'Tata Tiscon', 'Fe500D', 'MT', 64500, 3, 25, 'suppl-2'],
    ['TMT Steel 12mm Fe500D', 'Reinforcement steel', 'Tata Tiscon', 'Fe500D', 'MT', 65000, 3, 20, 'suppl-2'],
    ['TMT Steel 8mm Fe500D', 'Reinforcement steel', 'JSW', 'Fe500D', 'MT', 66200, 2, 15, 'suppl-2'],
    ['M-Sand (Concrete Grade)', 'Sand', 'Local Quarry', 'IS 383 Zone II', 'Cu.ft', 62, 600, 4500, 'suppl-3'],
    ['P-Sand (Plastering Grade)', 'Sand', 'Local Quarry', 'Fine', 'Cu.ft', 68, 400, 3000, 'suppl-3'],
    ['20mm Blue Metal Aggregate', 'Aggregates', 'Cauvery Crushers', '20mm Graded', 'Cu.ft', 48, 500, 4000, 'suppl-3'],
    ['12mm Blue Metal Aggregate', 'Aggregates', 'Cauvery Crushers', '12mm Graded', 'Cu.ft', 50, 350, 2500, 'suppl-3'],
    ['AAC Blocks 600x200x150mm', 'Concrete blocks', 'Aerocon', 'Grade 1', 'Nos', 64, 1500, 15000, 'suppl-4'],
    ['Red Clay Bricks (Chamber)', 'Bricks', 'Kongu Kilns', 'First Class', 'Nos', 11, 4000, 35000, 'suppl-4'],
    ['Ready Mix Concrete M25', 'Ready-mix concrete', 'Shakti RMC', 'M25', 'm³', 5600, 10, 120, 'suppl-5'],
    ['Binding Wire 18 Gauge', 'Binding wire', 'Tata', 'GI 18G', 'Kg', 92, 60, 400, 'suppl-6'],
    ['Shuttering Plywood 12mm', 'Formwork materials', 'Century', 'Film Faced', 'Sheets', 1450, 40, 350, 'suppl-6'],
    ['PVC Conduit Pipe 25mm', 'Electrical materials', 'Finolex', 'HMS', 'Nos', 95, 100, 800, 'suppl-8'],
    ['CPVC Pipe 1 Inch SDR11', 'Plumbing materials', 'Astral', 'SDR 11', 'Nos', 340, 50, 300, 'suppl-7'],
    ['Ceramic Floor Tiles 2x2 ft', 'Flooring materials', 'KAG', 'Vitrified', 'Boxes', 780, 80, 600, 'suppl-11'],
    ['Tile Adhesive Grey 20kg', 'Flooring materials', 'MYK Laticrete', '305', 'Bags', 420, 40, 300, 'suppl-11'],
    ['Wall Putty White 40kg', 'Paint', 'Birla White', 'Waterproof', 'Bags', 890, 35, 250, 'suppl-9'],
    ['Interior Primer 20L', 'Paint', 'Asian Paints', 'TruCare', 'Litres', 240, 60, 400, 'suppl-9'],
    ['Acrylic Emulsion 20L', 'Paint', 'Asian Paints', 'Tractor', 'Litres', 290, 80, 500, 'suppl-9'],
    ['Liquid Waterproofing Compound', 'Waterproofing materials', 'Dr. Fixit', 'LW+', 'Litres', 185, 40, 240, 'suppl-10'],
    ['Safety Helmet (ISI)', 'Safety equipment', 'Karam', 'HDPE', 'Nos', 240, 30, 150, 'suppl-12'],
    ['Safety Shoes Steel Toe', 'Safety equipment', 'Hillson', 'ISI', 'Nos', 950, 20, 100, 'suppl-12'],
  ];
  const materials: Material[] = matSpecs.map((m, i) => ({
    ...common,
    id: `mat-${i + 1}`,
    code: `MAT-${String(i + 1).padStart(4, '0')}`,
    name: m[0],
    category: m[1],
    brand: m[2],
    grade: m[3],
    specification: `${m[2]} ${m[3]} construction grade specification`,
    baseUnit: m[4],
    purchaseUnit: m[4],
    conversionFactor: 1,
    standardRate: m[5],
    minStock: Math.round(m[6] * 0.6),
    maxStock: m[7],
    reorderLevel: m[6],
    preferredSupplierId: m[8],
    storageReq: m[1] === 'Cement' ? 'Dry raised platform, covered shed' : 'Standard site yard',
    status: 'active',
  }));

  // 18. Stock Transactions (consistent ledger across active sites!)
  const stockTransactions: StockTransaction[] = [];
  let stxIdx = 1;
  sites.slice(0, 6).forEach((site, si) => {
    materials.slice(0, 14).forEach((mat, mi) => {
      // Opening + receipt - issue => deterministic balance; deliberately make a few low stock!
      const isLow = (si + mi) % 9 === 0;
      const openQty = Math.round(mat.reorderLevel * (isLow ? 0.5 : 1.4));
      const recvQty = Math.round(mat.reorderLevel * (isLow ? 0.2 : 0.9));
      const issQty = Math.round(mat.reorderLevel * (isLow ? 0.35 : 0.7));
      stockTransactions.push(
        {
          ...common,
          id: `stx-${stxIdx++}`,
          code: `STX-${String(stxIdx).padStart(5, '0')}`,
          txDate: dayStr(25),
          txType: 'opening',
          siteId: site.id,
          materialId: mat.id,
          qtyDelta: openQty,
          unitCost: mat.standardRate,
          totalValue: openQty * mat.standardRate,
          remarks: 'Opening site store balance',
          status: 'posted',
        },
        {
          ...common,
          id: `stx-${stxIdx++}`,
          code: `STX-${String(stxIdx).padStart(5, '0')}`,
          txDate: dayStr(12 - (mi % 6)),
          txType: 'receipt',
          siteId: site.id,
          materialId: mat.id,
          referenceDocCode: `GRN-2026-${String(((si * 5 + mi) % 24) + 1).padStart(4, '0')}`,
          qtyDelta: recvQty,
          unitCost: mat.standardRate,
          totalValue: recvQty * mat.standardRate,
          remarks: 'Posted accepted goods receipt',
          status: 'posted',
        },
        {
          ...common,
          id: `stx-${stxIdx++}`,
          code: `STX-${String(stxIdx).padStart(5, '0')}`,
          txDate: dayStr(mi % 5),
          txType: 'issue',
          siteId: site.id,
          materialId: mat.id,
          activityId: workActivities.find((a) => a.siteId === site.id)?.id,
          referenceDocCode: `MI-2026-${String(stxIdx).padStart(4, '0')}`,
          qtyDelta: -issQty,
          unitCost: mat.standardRate,
          totalValue: issQty * mat.standardRate,
          remarks: 'Issued for site execution',
          status: 'posted',
        },
      );
    });
  });

  // 19. Material Requests (24)
  const materialRequests: MaterialRequest[] = Array.from({ length: 24 }, (_, i) => {
    const mat = materials[i % 16];
    const site = sites[i % 8];
    const act = workActivities.find((a) => a.siteId === site.id) ?? workActivities[0];
    const reqQty = Math.max(5, Math.round(mat.reorderLevel * 0.6));
    const status: MaterialRequest['status'] =
      i < 6 ? 'submitted' : i < 10 ? 'approved' : i < 14 ? 'partially_fulfilled' : i < 18 ? 'purchase_required' : 'fully_fulfilled';
    return {
      ...common,
      id: `mreq-${i + 1}`,
      code: `MREQ-2026-${String(i + 1).padStart(4, '0')}`,
      requestDate: dayStr(i % 8),
      requiredDate: dayStr(-(2 + (i % 5))),
      siteId: site.id,
      activityId: act.id,
      zoneId: act.zoneId,
      requestedBy: staff[i % 10].name,
      materialId: mat.id,
      requestedQty: reqQty,
      fulfilledQty: status === 'fully_fulfilled' ? reqQty : status === 'partially_fulfilled' ? Math.round(reqQty * 0.5) : 0,
      unit: mat.baseUnit,
      priority: i % 5 === 0 ? 'critical' : i % 3 === 0 ? 'high' : 'medium',
      purpose: `Required for ${act.name}`,
      status,
    };
  });

  // 20. Material Consumption (24)
  const materialConsumptions: MaterialConsumption[] = Array.from({ length: 24 }, (_, i) => {
    const mat = materials[i % 12];
    const site = sites[i % 6];
    const act = workActivities.find((a) => a.siteId === site.id) ?? workActivities[0];
    const issued = Math.max(10, Math.round(mat.reorderLevel * 0.5));
    const planned = Math.round(issued * 0.85);
    const actual = Math.round(issued * (i % 4 === 0 ? 0.92 : 0.86));
    const wastage = Math.round(issued * 0.03);
    const returned = Math.max(0, Math.round(issued * 0.04));
    const remaining = Math.max(0, issued - actual - wastage - returned);
    return {
      ...common,
      id: `mc-${i + 1}`,
      code: `MC-2026-${String(i + 1).padStart(4, '0')}`,
      consumptionDate: dayStr(i % 6),
      siteId: site.id,
      activityId: act.id,
      materialId: mat.id,
      completedWorkQty: Math.max(4, Math.round(act.plannedQty * 0.12)),
      issuedQty: issued,
      plannedConsumption: planned,
      actualConsumption: actual,
      returnedQty: returned,
      wastageQty: wastage,
      remainingQty: remaining,
      unitCost: mat.standardRate,
      totalCost: (actual + wastage) * mat.standardRate,
      wastageReason: i % 3 === 0 ? 'Cutting loss' : 'Handling damage',
      recordedBy: staff[i % 8].name,
      status: 'posted',
    };
  });

  // 21. Stock Transfers & Reconciliations
  const stockTransfers: StockTransfer[] = Array.from({ length: 10 }, (_, i) => {
    const mat = materials[i % 10];
    return {
      ...common,
      id: `st-${i + 1}`,
      code: `ST-2026-${String(i + 1).padStart(4, '0')}`,
      transferDate: dayStr(i * 2),
      dispatchDate: i < 7 ? dayStr(i * 2) : undefined,
      receiptDate: i < 5 ? dayStr(Math.max(0, i * 2 - 1)) : undefined,
      sourceSiteId: `site-${(i % 5) + 1}`,
      destinationSiteId: `site-${((i + 1) % 5) + 1}`,
      materialId: mat.id,
      qty: Math.max(5, Math.round(mat.reorderLevel * 0.2)),
      unit: mat.baseUnit,
      unitCost: mat.standardRate,
      vehicleNumber: `TN-33-AX-${1000 + i * 11}`,
      requestedBy: 'Ramesh Babu',
      approvedBy: i < 7 ? 'Karthik Subramanian' : undefined,
      status: i < 5 ? 'received' : i < 7 ? 'in_transit' : 'pending_approval',
    };
  });

  const stockReconciliations: StockReconciliation[] = Array.from({ length: 8 }, (_, i) => {
    const mat = materials[i % 10];
    const sys = Math.round(mat.reorderLevel * 1.1);
    const variance = i % 2 === 0 ? -Math.max(1, Math.round(sys * 0.02)) : 0;
    return {
      ...common,
      id: `rec-${i + 1}`,
      code: `REC-2026-${String(i + 1).padStart(4, '0')}`,
      countDate: dayStr(i * 3),
      siteId: sites[i % 6].id,
      materialId: mat.id,
      systemQty: sys,
      physicalQty: sys + variance,
      varianceQty: variance,
      unitCost: mat.standardRate,
      varianceValue: variance * mat.standardRate,
      reason: variance === 0 ? 'Matched physical count' : 'Physical count correction',
      countedBy: 'Ramesh Babu',
      verifiedBy: i < 5 ? 'Karthik Subramanian' : undefined,
      status: i < 5 ? 'approved' : 'pending_approval',
    };
  });

  // 22. Procurement: PR, Quotations, PO, GRN
  const purchaseRequisitions: PurchaseRequisition[] = Array.from({ length: 18 }, (_, i) => {
    const mat = materials[i % 14];
    const qty = Math.max(5, Math.round(mat.reorderLevel * 0.8));
    return {
      ...common,
      id: `pr-${i + 1}`,
      code: `PR-2026-${String(i + 1).padStart(4, '0')}`,
      requestDate: dayStr(i % 10),
      requiredDate: dayStr(-(3 + (i % 7))),
      siteId: sites[i % 8].id,
      materialId: mat.id,
      qty,
      unit: mat.baseUnit,
      estimatedRate: mat.standardRate,
      estimatedAmount: qty * mat.standardRate,
      requestedBy: 'Divya Krishnan',
      priority: i % 4 === 0 ? 'critical' : 'high',
      reason: 'Stock replenishment for upcoming work activities',
      status: i < 6 ? 'approved' : i < 10 ? 'fully_ordered' : 'pending_approval',
    };
  });

  const supplierQuotations: SupplierQuotation[] = Array.from({ length: 16 }, (_, i) => {
    const mat = materials[i % 8];
    const qty = Math.max(10, Math.round(mat.reorderLevel * 0.6));
    const unitPrice = Math.round(mat.standardRate * (0.96 + (i % 4) * 0.025));
    const disc = (i % 3) * 1.5;
    const tax = 18;
    const freight = 2500 + (i % 3) * 1000;
    const subtotal = qty * unitPrice * (1 - disc / 100);
    return {
      ...common,
      id: `sq-${i + 1}`,
      code: `QTN-2026-${String(i + 1).padStart(4, '0')}`,
      requisitionId: `pr-${(i % 8) + 1}`,
      supplierId: `suppl-${(i % 10) + 1}`,
      materialId: mat.id,
      quotationDate: dayStr(5 + (i % 5)),
      validityDate: dayStr(-(10 + (i % 10))),
      qty,
      unitPrice,
      discountPct: disc,
      taxPct: tax,
      freight,
      totalLandedCost: Math.round(subtotal * (1 + tax / 100) + freight),
      leadTimeDays: 2 + (i % 4),
      paymentTerms: 'Net 30 Days',
      selected: i % 4 === 0,
      selectionReason: i % 4 === 0 ? 'Lowest total landed cost & reliable delivery' : undefined,
    };
  });

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 24 }, (_, i) => {
    const mat = materials[i % 16];
    const qty = Math.max(10, Math.round(mat.reorderLevel * 0.75));
    const line = qty * mat.standardRate;
    const tax = Math.round(line * 0.18);
    const freight = 3200;
    const status: PurchaseOrder['status'] =
      i < 10 ? 'fully_received' : i < 16 ? 'partially_received' : i < 20 ? 'issued' : 'pending_approval';
    const recv = status === 'fully_received' ? qty : status === 'partially_received' ? Math.round(qty * 0.5) : 0;
    return {
      ...common,
      id: `po-${i + 1}`,
      code: `PO-2026-${String(i + 1).padStart(4, '0')}`,
      orderDate: dayStr(18 - (i % 15)),
      expectedDeliveryDate: dayStr(i % 4 === 0 ? 0 : -(2 + (i % 6))),
      supplierId: mat.preferredSupplierId ?? `suppl-${(i % 10) + 1}`,
      siteId: sites[i % 8].id,
      materialId: mat.id,
      orderedQty: qty,
      receivedQty: recv,
      unit: mat.baseUnit,
      unitRate: mat.standardRate,
      discountAmount: 0,
      taxAmount: tax,
      freightAmount: freight,
      totalAmount: line + tax + freight,
      paymentStatus: i < 8 ? 'paid' : i < 14 ? 'partially_paid' : 'unpaid',
      status,
    };
  });

  const goodsReceipts: GoodsReceiptNote[] = purchaseOrders.slice(0, 18).map((po, i) => {
    const accepted = po.receivedQty || Math.round(po.orderedQty * 0.5);
    const rejected = i % 5 === 0 ? Math.max(1, Math.round(accepted * 0.03)) : 0;
    return {
      ...common,
      id: `grn-${i + 1}`,
      code: `GRN-2026-${String(i + 1).padStart(4, '0')}`,
      receiptDate: dayStr(i % 12),
      poId: po.id,
      supplierId: po.supplierId,
      siteId: po.siteId,
      materialId: po.materialId,
      challanNumber: `DC-${4400 + i}`,
      vehicleNumber: `TN-38-BC-${2100 + i * 17}`,
      receivedQty: accepted + rejected,
      acceptedQty: accepted,
      rejectedQty: rejected,
      unitRate: po.unitRate,
      totalAcceptedValue: accepted * po.unitRate,
      batchRef: `BATCH-${format(new Date(), 'MM')}-${i + 1}`,
      receivedBy: 'Ramesh Babu',
      qualityRemarks: rejected > 0 ? 'Minor transit damage segregated' : 'Satisfactory condition',
      status: i < 14 ? 'posted' : 'pending_inspection',
    };
  });

  // 23. DPR (24), Measurements (36), Site Diary (16), Instructions (14), Issues (18)
  const dailyProgressReports: DailyProgressReport[] = Array.from({ length: 24 }, (_, i) => {
    const site = sites[i % 8];
    return {
      ...common,
      id: `dpr-${i + 1}`,
      code: `DPR-2026-${String(i + 1).padStart(4, '0')}`,
      reportDate: dayStr(Math.floor(i / 4)),
      siteId: site.id,
      engineerId: site.engineerId,
      supervisorId: site.supervisorId,
      weather: site.weatherToday ?? 'Sunny · 32°C',
      workingHours: 8,
      labourStrength: 18 + (i % 14),
      activitiesSummary: `${site.stage} progressing smoothly across assigned zones.`,
      completedQtyNote: 'RCC & blockwork quantities verified for daily log.',
      materialSummary: 'Cement, M-Sand and TMT issued from site store.',
      equipmentSummary: 'Concrete mixer, vibrator & hoist operational.',
      dailyExpenditure: 42000 + (i % 7) * 11500,
      tomorrowsPlan: 'Continue superstructure & shuttering checks.',
      status: i < 16 ? 'approved' : i < 20 ? 'submitted' : 'draft',
    };
  });

  const measurements: MeasurementRecord[] = workActivities.slice(0, 36).map((act, i) => {
    const method: MeasurementRecord['method'] =
      act.unit === 'm³' ? 'volume' : act.unit === 'm²' ? 'area' : 'manual';
    const count = method === 'manual' ? 1 : 2 + (i % 4);
    const length = method === 'manual' ? act.completedQty * 0.1 : 6.5 + (i % 5);
    const breadth = method === 'manual' ? 1 : 3.2 + (i % 3) * 0.4;
    const height = method === 'volume' ? 0.45 + (i % 3) * 0.15 : 1;
    const gross = Number((method === 'volume' ? count * length * breadth * height : method === 'area' ? count * length * breadth : length).toFixed(2));
    const ded = method === 'manual' ? 0 : Number((gross * 0.05).toFixed(2));
    return {
      ...common,
      id: `mb-${i + 1}`,
      code: `MB-2026-${String(i + 1).padStart(4, '0')}`,
      measurementDate: dayStr(i % 15),
      siteId: act.siteId,
      activityId: act.id,
      zoneId: act.zoneId,
      description: `${act.name} — Measured bay section ${i + 1}`,
      method,
      count,
      length: Number(length.toFixed(2)),
      breadth: Number(breadth.toFixed(2)),
      height: Number(height.toFixed(2)),
      grossQty: gross,
      deductions: ded,
      netQty: Number((gross - ded).toFixed(2)),
      unit: act.unit,
      drawingRef: act.drawingRef,
      recordedBy: staff[i % 8].name,
      verifiedBy: i < 24 ? 'Vigneshwaran M.' : undefined,
      billed: i < 12,
      status: i < 18 ? 'certified' : i < 26 ? 'verified' : 'submitted',
    };
  });

  const siteDiary: SiteDiaryEntry[] = Array.from({ length: 16 }, (_, i) => {
    const site = sites[i % 8];
    return {
      ...common,
      id: `diary-${i + 1}`,
      code: `DIARY-2026-${String(i + 1).padStart(4, '0')}`,
      diaryDate: dayStr(i),
      siteId: site.id,
      engineerId: site.engineerId,
      weather: pick(['Sunny · 33°C', 'Partly Cloudy · 30°C', 'Clear · 31°C'], i),
      visitors: i % 3 === 0 ? 'Structural consultant visit' : 'Client representative walkthrough',
      clientMeetings: i % 4 === 0 ? 'Reviewed elevation finishes & tile selection' : undefined,
      instructionsReceived: 'Maintain curing schedule twice daily.',
      observations: `Good progress recorded at ${site.name}. All gangs mobilized on time.`,
    };
  });

  const siteInstructions: SiteInstruction[] = Array.from({ length: 14 }, (_, i) => ({
    ...common,
    id: `ins-${i + 1}`,
    code: `SI-2026-${String(i + 1).padStart(4, '0')}`,
    instructionDate: dayStr(i % 10),
    siteId: sites[i % 8].id,
    activityId: workActivities[i % workActivities.length].id,
    issuedBy: 'Karthik Subramanian',
    assignedTo: staff[i % 10].name,
    subject: pick(['Maintain cover blocks before concreting', 'Verify window sill levels', 'Revise electrical conduit drop', 'Waterproof terrace parapet'], i),
    description: 'Execute strictly per approved GFC drawing revision and submit photo evidence.',
    dueDate: dayStr(-(2 + (i % 6))),
    priority: i % 4 === 0 ? 'high' : 'medium',
    status: i < 5 ? 'issued' : i < 9 ? 'in_progress' : 'completed',
  }));

  const siteIssues: SiteIssue[] = Array.from({ length: 18 }, (_, i) => ({
    ...common,
    id: `iss-${i + 1}`,
    code: `ISSUE-2026-${String(i + 1).padStart(4, '0')}`,
    reportedDate: dayStr(i % 12),
    siteId: sites[i % 8].id,
    activityId: workActivities[i % workActivities.length].id,
    category: pick(['Material shortage', 'Labour shortage', 'Equipment breakdown', 'Drawing clarification', 'Quality issue', 'Site access issue'], i),
    description: pick([
      'Cement reorder level breached ahead of slab casting',
      'Bar bender gang short by 4 workers today',
      'Concrete vibrator needle motor overheated',
      'Beam stirrup spacing clarification pending from consultant',
      'Minor honeycombing noticed in corner column base',
      'Temporary material unloading ramp blocked by drainage work',
    ], i),
    reportedBy: staff[i % 8].name,
    assignedTo: staff[(i + 2) % 10].name,
    expectedResolutionDate: dayStr(-(1 + (i % 5))),
    costImpact: (i % 4) * 8500,
    scheduleImpactDays: i % 3,
    priority: i < 4 ? 'critical' : i < 10 ? 'high' : 'medium',
    status: i < 6 ? 'open' : i < 11 ? 'in_progress' : 'closed',
  }));

  // 24. Work Orders (16) & Contractor Bills (16)
  const workOrders: WorkOrder[] = Array.from({ length: 16 }, (_, i) => {
    const con = contractors[i % contractors.length];
    const site = sites[i % 8];
    const act = workActivities.find((a) => a.siteId === site.id) ?? workActivities[0];
    const qty = Math.round(act.plannedQty * 0.65);
    const rate = Math.round(act.plannedUnitCost * 0.45);
    const total = qty * rate;
    return {
      ...common,
      id: `wo-${i + 1}`,
      code: `WO-2026-${String(i + 1).padStart(4, '0')}`,
      contractorId: con.id,
      siteId: site.id,
      activityId: act.id,
      scopeDescription: `${con.tradeCategory} works at ${site.name}`,
      orderedQty: qty,
      completedQty: Math.round(qty * 0.72),
      certifiedQty: Math.round(qty * 0.62),
      unit: act.unit,
      rate,
      totalValue: total,
      retentionPct: con.retentionPct,
      startDate: dayStr(45 + i * 2),
      completionDate: dayStr(-(30 + i * 3)),
      status: i < 10 ? 'in_progress' : 'approved',
    };
  });

  const contractorBills: ContractorBill[] = workOrders.map((wo, i) => {
    const gross = Math.round(wo.certifiedQty * wo.rate);
    const retention = Math.round(gross * (wo.retentionPct / 100));
    const adv = Math.round(gross * 0.05);
    const tax = Math.round(gross * 0.12);
    const net = gross + tax - retention - adv;
    const status: ContractorBill['status'] =
      i < 6 ? 'paid' : i < 11 ? 'partially_paid' : i < 14 ? 'approved' : 'submitted';
    const paid = status === 'paid' ? net : status === 'partially_paid' ? Math.round(net * 0.55) : 0;
    return {
      ...common,
      id: `cb-${i + 1}`,
      code: `CB-2026-${String(i + 1).padStart(4, '0')}`,
      billDate: dayStr(i * 2),
      contractorId: wo.contractorId,
      siteId: wo.siteId,
      workOrderId: wo.id,
      periodLabel: `RA Bill #${(i % 3) + 1}`,
      certifiedQty: wo.certifiedQty,
      grossAmount: gross,
      retentionAmount: retention,
      advanceRecovery: adv,
      taxAmount: tax,
      deductions: 0,
      netPayable: net,
      paidAmount: paid,
      outstandingAmount: net - paid,
      status,
    };
  });

  // 25. Equipment (16), Usage Logs, Tools (14), Fuel (18), Maintenance (10)
  const equipSpecs: Array<[string, string, string, 'owned' | 'rented', number]> = [
    ['JCB 3DX Backhoe Loader', 'Backhoe loader', 'JCB 3DX', 'rented', 9500],
    ['Concrete Mixer 10/7 CFT', 'Concrete mixer', 'Ajax Fiori', 'owned', 0],
    ['Concrete Mixer #2', 'Concrete mixer', 'Kirloskar', 'owned', 0],
    ['Needle Vibrator 40mm', 'Concrete vibrator', 'Bosch', 'owned', 0],
    ['Needle Vibrator 60mm', 'Concrete vibrator', 'Schwing', 'owned', 0],
    ['DG Generator 62.5 kVA', 'Generator', 'Cummins', 'rented', 3200],
    ['Bar Cutting Machine', 'Cutting machine', 'Gokul', 'owned', 0],
    ['Bar Bending Machine', 'Cutting machine', 'Spartan', 'owned', 0],
    ['Plate Compactor', 'Compactor', 'Wacker', 'owned', 0],
    ['Builder Hoist 500kg', 'Hoist', 'Universal', 'owned', 0],
    ['Dewatering Water Pump', 'Water pump', 'Kirloskar', 'owned', 0],
    ['Total Station Survey Kit', 'Survey equipment', 'Trimble', 'owned', 0],
    ['Welding Machine 300A', 'Welding machine', 'ESAB', 'owned', 0],
    ['Scaffolding Set (200 Sq.m)', 'Scaffolding', 'Standard', 'owned', 0],
    ['Tipper Truck 10 Wheel', 'Transport vehicle', 'Tata Prima', 'rented', 6800],
    ['Mini Excavator 3.5T', 'Excavator', 'Kubota', 'rented', 7200],
  ];
  const equipment: Equipment[] = equipSpecs.map((e, i) => ({
    ...common,
    id: `eqp-${i + 1}`,
    code: `EQP-${String(i + 1).padStart(4, '0')}`,
    name: e[0],
    category: e[1],
    brandModel: e[2],
    ownershipType: e[3],
    siteId: sites[i % 8].id,
    operatorName: pick(['Selvamani K.', 'Periyasamy N.', 'Thangavel M.', 'Chinnasamy D.'], i),
    rentalSupplier: e[3] === 'rented' ? 'Salem Earthmovers' : undefined,
    rentalRatePerDay: e[4] || undefined,
    fuelType: e[1] === 'Concrete vibrator' || e[1] === 'Survey equipment' || e[1] === 'Scaffolding' ? 'Manual' : e[1] === 'Welding machine' ? 'Electric' : 'Diesel',
    currentMeterHours: 420 + i * 65,
    nextMaintenanceDate: dayStr(i % 5 === 0 ? 1 : -(10 + i * 4)),
    usageHoursTotal: 140 + i * 28,
    status: i === 5 ? 'under_maintenance' : i === 13 ? 'available' : i % 3 === 0 ? 'operating' : 'allocated',
  }));

  const equipmentUsage: EquipmentUsageLog[] = Array.from({ length: 24 }, (_, i) => {
    const eq = equipment[i % equipment.length];
    const hrs = 5 + (i % 4);
    return {
      ...common,
      id: `equ-${i + 1}`,
      code: `EQU-2026-${String(i + 1).padStart(4, '0')}`,
      usageDate: dayStr(i % 10),
      equipmentId: eq.id,
      siteId: eq.siteId ?? sites[0].id,
      operatorName: eq.operatorName ?? 'Operator',
      openingMeter: eq.currentMeterHours - hrs,
      closingMeter: eq.currentMeterHours,
      operatingHours: hrs,
      idleHours: i % 3,
      rentalCost: eq.rentalRatePerDay ? eq.rentalRatePerDay : 0,
      remarks: 'Logged for daily site shift',
    };
  });

  const toolNames = [
    'Spirit Level 4ft', 'Measuring Tape 30m', 'Mason Trowel Set', 'Plumb Bob',
    'Hammer Drill Bosch', 'Angle Grinder 4"', 'Tile Cutter Manual', 'Wheelbarrow',
    'Shovel / Spade', 'Pickaxe', 'Crowbar', 'Safety Harness Belt',
    'Aluminum Ladder 16ft', 'Extension Cord Reel',
  ];
  const tools: ToolRecord[] = toolNames.map((t, i) => {
    const total = 8 + (i % 6) * 4;
    const issued = Math.round(total * 0.6);
    const dmg = i % 5 === 0 ? 1 : 0;
    return {
      ...common,
      id: `tool-${i + 1}`,
      code: `TOOL-${String(i + 1).padStart(4, '0')}`,
      name: t,
      siteId: sites[i % 6].id,
      totalQty: total,
      availableQty: total - issued - dmg,
      issuedQty: issued,
      damagedQty: dmg,
      missingQty: 0,
      lastIssuedTo: labourWorkers[i * 5].name,
      expectedReturnDate: dayStr(i === 2 ? 2 : -4),
      status: i === 2 ? 'overdue' : issued > 0 ? 'issued' : 'available',
    };
  });

  const fuelLogs: FuelLog[] = Array.from({ length: 18 }, (_, i) => {
    const eq = equipment.filter((e) => e.fuelType === 'Diesel')[i % 6];
    const qty = 25 + (i % 5) * 15;
    const price = 94.5;
    return {
      ...common,
      id: `fuel-${i + 1}`,
      code: `FUEL-2026-${String(i + 1).padStart(4, '0')}`,
      logDate: dayStr(i % 12),
      equipmentId: eq.id,
      siteId: eq.siteId ?? sites[0].id,
      fuelType: 'Diesel',
      quantityLitres: qty,
      unitPrice: price,
      totalCost: Math.round(qty * price),
      meterReading: eq.currentMeterHours - (i % 5) * 8,
      supplier: 'IndianOil Fuel Station',
    };
  });

  const maintenance: MaintenanceRecord[] = Array.from({ length: 10 }, (_, i) => {
    const eq = equipment[i % equipment.length];
    const parts = 2200 + (i % 4) * 1800;
    const lab = 1200 + (i % 3) * 600;
    return {
      ...common,
      id: `mnt-${i + 1}`,
      code: `MNT-2026-${String(i + 1).padStart(4, '0')}`,
      equipmentId: eq.id,
      siteId: eq.siteId,
      maintenanceType: i % 3 === 0 ? 'Breakdown' : 'Preventive',
      scheduledDate: dayStr(i < 4 ? 2 : -(5 + i * 3)),
      actualDate: i < 4 ? dayStr(1) : undefined,
      serviceProvider: 'Coimbatore Heavy Equipment Care',
      description: 'Filter replacement, hydraulic oil check & greasing',
      partsCost: parts,
      labourCost: lab,
      totalCost: parts + lab,
      nextMaintenanceDate: dayStr(-45),
      status: i < 4 ? 'completed' : i === 4 ? 'due' : 'scheduled',
    };
  });

  // 26. Finance: Budgets, Expenses, Petty Cash, Supplier Bills, Client Invoices
  const siteBudgets: SiteBudget[] = sites.slice(0, 8).flatMap((site) => [
    ['Direct labour', site.labourBudget, 0.56],
    ['Materials', site.materialBudget, 0.61],
    ['Contractors', site.contractorBudget, 0.48],
    ['Equipment', site.equipmentBudget, 0.52],
    ['Site overhead', site.overheadBudget, 0.44],
  ] as const).map((b, i) => ({
    ...common,
    id: `bdg-${i + 1}`,
    code: `BDG-${String(i + 1).padStart(4, '0')}`,
    siteId: sites[Math.floor(i / 5)].id,
    category: b[0],
    originalBudget: b[1],
    approvedRevisions: i % 6 === 0 ? Math.round(b[1] * 0.05) : 0,
    revisedBudget: b[1] + (i % 6 === 0 ? Math.round(b[1] * 0.05) : 0),
    recognizedActual: Math.round(b[1] * b[2] * (sites[Math.floor(i / 5)].physicalProgress / 65)),
    openCommitments: Math.round(b[1] * 0.12),
    status: 'active',
  }));

  const siteExpenses: SiteExpense[] = Array.from({ length: 36 }, (_, i) => {
    const amt = 1800 + (i % 8) * 2400;
    const tax = i % 3 === 0 ? Math.round(amt * 0.18) : 0;
    return {
      ...common,
      id: `exp-${i + 1}`,
      code: `EXP-2026-${String(i + 1).padStart(4, '0')}`,
      expenseDate: dayStr(i % 14),
      siteId: sites[i % 8].id,
      category: pick(['Transportation', 'Site electricity', 'Water supply', 'Labour accommodation', 'Food allowance', 'Safety supplies', 'Quality testing', 'Site cleaning'], i),
      description: pick(['Material unloading & transport', 'Temporary EB bill payment', 'Curing water tanker load', 'Labour shed upkeep', 'Concrete cube testing lab fee', 'Site tea & refreshments'], i),
      amount: amt,
      taxAmount: tax,
      totalAmount: amt + tax,
      paymentMethod: i % 3 === 0 ? 'Petty Cash' : i % 2 === 0 ? 'UPI' : 'Bank Transfer',
      recordedBy: staff[i % 8].name,
      status: i < 24 ? 'paid' : i < 30 ? 'approved' : 'submitted',
    };
  });

  const pettyCash: PettyCashTransaction[] = [];
  sites.slice(0, 6).forEach((site, si) => {
    let bal = 50000;
    pettyCash.push({
      ...common,
      id: `pc-${si}-0`,
      code: `PC-2026-${String(si * 5 + 1).padStart(4, '0')}`,
      txDate: dayStr(18),
      siteId: site.id,
      txType: 'opening',
      description: 'Opening site petty cash float',
      cashIn: 50000,
      cashOut: 0,
      runningBalance: bal,
      custodian: site.storekeeperName,
      status: 'confirmed',
    });
    for (let j = 1; j <= 4; j++) {
      const out = j === 3 ? 0 : 4200 + j * 1350;
      const inn = j === 3 ? 25000 : 0;
      bal = bal + inn - out;
      pettyCash.push({
        ...common,
        id: `pc-${si}-${j}`,
        code: `PC-2026-${String(si * 5 + j + 1).padStart(4, '0')}`,
        txDate: dayStr(15 - j * 3),
        siteId: site.id,
        txType: j === 3 ? 'replenishment' : 'expense_payment',
        description: j === 3 ? 'HO petty cash float replenishment' : 'Local hardware & curing tanker payment',
        cashIn: inn,
        cashOut: out,
        runningBalance: bal,
        custodian: site.storekeeperName,
        status: 'confirmed',
      });
    }
  });

  const supplierBills: SupplierBill[] = purchaseOrders.slice(0, 18).map((po, i) => {
    const mismatch = i % 6 === 0;
    const billed = mismatch ? po.totalAmount + 4500 : po.totalAmount;
    const status: SupplierBill['status'] =
      i < 8 ? 'paid' : i < 12 ? 'partially_paid' : mismatch ? 'exception_pending' : 'approved';
    const paid = status === 'paid' ? billed : status === 'partially_paid' ? Math.round(billed * 0.5) : 0;
    return {
      ...common,
      id: `sb-${i + 1}`,
      code: `SB-2026-${String(i + 1).padStart(4, '0')}`,
      invoiceRef: `INV-S${i + 1}-${2026}`,
      billDate: dayStr(i % 15),
      dueDate: dayStr(-(15 - (i % 10))),
      supplierId: po.supplierId,
      siteId: po.siteId,
      poId: po.id,
      grnId: `grn-${i + 1}`,
      poAmount: po.totalAmount,
      grnAmount: po.totalAmount,
      billedAmount: billed,
      paidAmount: paid,
      outstandingAmount: billed - paid,
      matchStatus: mismatch ? 'exception_pending' : 'matched',
      status,
    };
  });

  const clientInvoices: ClientInvoice[] = sites.slice(0, 10).flatMap((site, i) => {
    const amt = Math.round(site.approvedBudget * 0.18);
    const tax = Math.round(amt * 0.18);
    const total = amt + tax;
    const paid = i < 5 ? total : i < 8 ? Math.round(total * 0.6) : 0;
    return {
      ...common,
      id: `cinv-${i + 1}`,
      code: `CINV-2026-${String(i + 1).padStart(4, '0')}`,
      invoiceDate: dayStr(12 + i * 3),
      dueDate: dayStr(-(10 - i)),
      clientId: site.clientId,
      siteId: site.id,
      milestoneLabel: `${site.stage} Milestone Bill`,
      amount: amt,
      taxAmount: tax,
      totalAmount: total,
      collectedAmount: paid,
      outstandingAmount: total - paid,
      status: paid === total ? 'paid' : paid > 0 ? 'partially_paid' : i === 9 ? 'overdue' : 'issued',
    };
  });

  // 27. Quality & Safety
  const qualityInspections: QualityInspection[] = Array.from({ length: 18 }, (_, i) => ({
    ...common,
    id: `qc-${i + 1}`,
    code: `QC-2026-${String(i + 1).padStart(4, '0')}`,
    inspectionDate: dayStr(i % 14),
    siteId: sites[i % 8].id,
    activityId: workActivities[i % workActivities.length].id,
    inspectionType: pick(['Reinforcement inspection', 'Formwork inspection', 'Concrete work inspection', 'Masonry inspection', 'Waterproofing inspection'], i),
    inspectorName: 'Anitha Selvam',
    checklistPassed: i % 5 === 0 ? 7 : 10,
    checklistTotal: 10,
    observations: i % 5 === 0 ? 'Cover block spacing needs adjustment at column C3' : 'Work conforms to approved checklists',
    status: i < 8 ? 'passed' : i < 12 ? 'requested' : i % 5 === 0 ? 'reinspection_required' : 'scheduled',
  }));

  const materialTests: MaterialTestRecord[] = Array.from({ length: 12 }, (_, i) => ({
    ...common,
    id: `mt-${i + 1}`,
    code: `TEST-2026-${String(i + 1).padStart(4, '0')}`,
    siteId: sites[i % 6].id,
    materialId: materials[i % 6].id,
    batchRef: `B-${2026}-${i + 10}`,
    testType: pick(['Concrete cube test record', 'Slump test record', 'Steel test certificate record', 'Aggregate test record'], i),
    sampleDate: dayStr(14 + i),
    testDate: dayStr(i % 7),
    laboratory: 'Kongu Materials Testing Lab (Demo)',
    criteria: i % 4 === 0 ? 'Min 25 N/mm² at 28 days' : 'Slump 75–100 mm',
    recordedResult: i % 4 === 0 ? '28.4 N/mm²' : '90 mm',
    assessment: i === 7 ? 'pending' : 'pass',
    status: i === 7 ? 'pending' : 'verified',
  }));

  const ncrRecords: NonConformanceReport[] = Array.from({ length: 10 }, (_, i) => ({
    ...common,
    id: `ncr-${i + 1}`,
    code: `NCR-2026-${String(i + 1).padStart(4, '0')}`,
    raisedDate: dayStr(i * 2),
    siteId: sites[i % 8].id,
    activityId: workActivities[i % workActivities.length].id,
    description: pick(['Column honeycombing at base junction', 'Insufficient lap length in beam steel', 'Uneven plaster plumb line', 'Water seepage near shaft wall'], i),
    severity: i % 4 === 0 ? 'critical' : i % 2 === 0 ? 'major' : 'minor',
    rootCause: 'Inadequate vibration / workmanship check prior to pour',
    responsiblePerson: staff[i % 8].name,
    correctiveAction: 'Chip loose concrete, apply bonding agent & repair with non-shrink grout',
    dueDate: dayStr(-(3 + i)),
    status: i < 4 ? 'closed' : i < 7 ? 'in_progress' : 'open',
  }));

  const safetyRecords: SafetyRecord[] = [
    ...Array.from({ length: 6 }, (_, i) => ({
      ...common,
      id: `saf-obs-${i + 1}`,
      code: `SAF-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(i * 2),
      recordType: 'observation' as const,
      siteId: sites[i % 6].id,
      title: pick(['Missing guardrail at 2nd floor edge', 'Loose electrical cable near slab', 'Workers without goggles at cutting area', 'Unsecured ladder at shaft', 'Blocked fire exit aisle', 'Improper stacking of blocks'], i),
      description: 'Recorded during daily safety walkdown for immediate corrective action.',
      category: 'Housekeeping & PPE',
      riskLevel: i < 2 ? ('high' as const) : ('medium' as const),
      assignedTo: 'Saravanan T.',
      dueDate: dayStr(-2),
      correctiveAction: 'Rectify barrier and brief crew immediately.',
      status: i < 3 ? ('open' as const) : ('closed' as const),
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      ...common,
      id: `saf-ins-${i + 1}`,
      code: `SINS-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(i * 3),
      recordType: 'inspection' as const,
      siteId: sites[i % 5].id,
      title: `Weekly Site Safety Inspection — ${sites[i % 5].name}`,
      description: 'Scaffolding, DB box earthing, PPE compliance and first-aid box checked.',
      category: 'Weekly Inspection',
      riskLevel: 'low' as const,
      assignedTo: 'Saravanan T.',
      status: 'completed' as const,
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      ...common,
      id: `saf-tbm-${i + 1}`,
      code: `TBM-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(i),
      recordType: 'toolbox_meeting' as const,
      siteId: sites[i % 5].id,
      title: pick(['Working at height & harness use', 'Electrical safety & ELCB checks', 'Manual material handling', 'Excavation edge protection', 'Heat stress & hydration'], i),
      description: 'Morning crew briefing conducted before shift start.',
      category: 'Toolbox Talk',
      riskLevel: 'low' as const,
      assignedTo: 'Saravanan T.',
      attendeesCount: 16 + i * 3,
      status: 'completed' as const,
    })),
    ...Array.from({ length: 5 }, (_, i) => ({
      ...common,
      id: `saf-ind-${i + 1}`,
      code: `IND-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(i + 2),
      recordType: 'induction' as const,
      siteId: sites[i % 5].id,
      title: 'New Worker Safety Induction',
      description: 'Site rules, assembly point, emergency contact & PPE training.',
      category: 'Induction',
      riskLevel: 'low' as const,
      assignedTo: 'Saravanan T.',
      workerName: labourWorkers[i * 4].name,
      status: 'completed' as const,
    })),
    ...Array.from({ length: 6 }, (_, i) => ({
      ...common,
      id: `saf-ppe-${i + 1}`,
      code: `PPE-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(i * 2),
      recordType: 'ppe' as const,
      siteId: sites[i % 6].id,
      title: pick(['Safety Helmet (ISI)', 'Safety Shoes Steel Toe', 'Reflective Vest', 'Safety Goggles', 'Leather Gloves', 'Full Body Harness'], i),
      description: 'PPE item issued to worker (inventory tracked).',
      category: 'PPE Issue',
      riskLevel: 'low' as const,
      assignedTo: 'Ramesh Babu',
      workerName: labourWorkers[i * 6].name,
      status: 'completed' as const,
    })),
    ...Array.from({ length: 3 }, (_, i) => ({
      ...common,
      id: `saf-inc-${i + 1}`,
      code: `INC-2026-${String(i + 1).padStart(4, '0')}`,
      recordDate: dayStr(5 + i * 4),
      recordType: 'incident' as const,
      siteId: sites[i % 3].id,
      title: pick(['Near miss — unsecured timber plank', 'First-aid — minor hand abrasion', 'Unsafe condition — wet staircase'], i),
      description: 'Demonstration safety incident record (no real medical data).',
      category: i === 0 ? 'Near miss' : i === 1 ? 'First-aid incident' : 'Unsafe condition',
      riskLevel: 'medium' as const,
      assignedTo: 'Saravanan T.',
      correctiveAction: 'Immediate barricade and toolbox reinforcement.',
      status: i === 0 ? ('closed' as const) : ('in_progress' as const),
    })),
  ];

  // 28. Documents, Drawings & Photos
  const siteDocuments: SiteDocument[] = Array.from({ length: 20 }, (_, i) => {
    const isDrawing = i < 10;
    return {
      ...common,
      id: `doc-${i + 1}`,
      code: isDrawing ? `DWG-${String(i + 1).padStart(4, '0')}` : `DOC-${String(i + 1).padStart(4, '0')}`,
      title: isDrawing
        ? pick(['Ground Floor Framing Plan', 'First Floor Slab Reinforcement', 'Architectural Elevation', 'Column Layout & Schedule', 'Plumbing Schematic', 'Electrical Lighting Layout', 'Foundation Footing Details', 'Staircase Section', 'Site Drainage Plan', 'Terrace Waterproofing Detail'], i)
        : pick(['Soil Investigation Report', 'Municipal Building Approval', 'Structural Stability Note', 'Contractor Agreement Copy', 'Labour License Reference', 'Work Order Terms', 'Material Test Summary', 'Site Layout Plan', 'Client Handover Checklist', 'Safety Policy Manual'], i - 10),
      siteId: sites[i % 8].id,
      category: isDrawing ? 'Construction drawings' : pick(['Site layout', 'Approval documents', 'Material test reports', 'Quality records', 'Safety records'], i),
      discipline: isDrawing ? pick(['Structural', 'Architectural', 'Civil', 'Electrical', 'Plumbing'], i) : undefined,
      revision: isDrawing ? `R${(i % 3) + 1}` : 'R0',
      issueDate: dayStr(20 + i * 2),
      expiryDate: i >= 14 ? dayStr(-(15 - (i - 14) * 5)) : undefined,
      uploadedBy: 'Karthik Subramanian',
      fileName: isDrawing ? `GFC-Drawing-${i + 1}.pdf` : `Site-Document-${i + 1}.pdf`,
      fileType: isDrawing ? 'drawing' : 'pdf',
      status: isDrawing ? (i % 4 === 0 ? 'superseded' : 'issued_for_construction') : 'approved',
    };
  });

  const sitePhotos: SitePhoto[] = sites.slice(0, 8).flatMap((site, si) => [
    {
      ...common,
      id: `pho-${si * 2 + 1}`,
      code: `PHO-${String(si * 2 + 1).padStart(4, '0')}`,
      photoDate: dayStr(si),
      siteId: site.id,
      zoneLabel: 'Block A · Ground Floor',
      category: 'Structural work',
      caption: `${site.name} — Structural progress & column alignment`,
      uploadedBy: staff[si % 8].name,
      imageUrl: makePhotoSvg(site.name, `${site.stage} · ${site.physicalProgress}% Complete`, '#EA580C', '#0F2229', '#0F766E'),
      approvedForClient: true,
    },
    {
      ...common,
      id: `pho-${si * 2 + 2}`,
      code: `PHO-${String(si * 2 + 2).padStart(4, '0')}`,
      photoDate: dayStr(si + 2),
      siteId: site.id,
      zoneLabel: 'Block A · Material Yard',
      category: 'Material delivery',
      caption: `${site.name} — Steel & cement stacked on raised platform`,
      uploadedBy: site.storekeeperName,
      imageUrl: makePhotoSvg('Material Yard & Store', `${site.city} · Inspection Verified`, '#0284C7', '#1E293B', '#334155'),
      approvedForClient: si % 2 === 0,
    },
  ]);

  // 29. Client Updates, Tasks, Notifications, Activity Logs
  const clientUpdates: ClientUpdate[] = sites.slice(0, 8).map((site, i) => ({
    ...common,
    id: `cup-${i + 1}`,
    code: `CUP-2026-${String(i + 1).padStart(4, '0')}`,
    updateDate: dayStr(i * 2),
    clientId: site.clientId,
    siteId: site.id,
    periodLabel: `Week ${i + 1} · Progress Update`,
    physicalProgress: site.physicalProgress,
    summary: `Site achieved ${site.physicalProgress}% overall physical progress. ${site.stage} on track.`,
    upcomingWork: 'Complete ongoing slab shuttering and schedule quality inspection.',
    pendingDecisions: i % 2 === 0 ? 'Confirm bathroom tile & exterior paint shade.' : undefined,
    status: i < 5 ? 'published' : 'approved',
  }));

  const tasks: SiteTask[] = Array.from({ length: 18 }, (_, i) => ({
    ...common,
    id: `tsk-${i + 1}`,
    code: `TSK-${String(i + 1).padStart(4, '0')}`,
    siteId: sites[i % 8].id,
    activityId: workActivities[i % workActivities.length].id,
    title: pick(['Approve weekly labour muster roll', 'Confirm cement PO delivery', 'Inspect slab reinforcement', 'Update measurement book for RA bill', 'Close safety observation #2', 'Submit daily progress report'], i),
    description: 'Operational task tracked in Poeage Civil Site Manager.',
    assignedTo: staff[i % 10].name,
    startDate: dayStr(2),
    dueDate: dayStr(i % 6 === 0 ? 1 : -(1 + (i % 5))),
    priority: i % 5 === 0 ? 'critical' : i % 3 === 0 ? 'high' : 'medium',
    status: i < 6 ? 'pending' : i < 12 ? 'in_progress' : 'completed',
  }));

  const notifications: AppNotification[] = [
    {
      id: 'not-1',
      title: 'Low Cement Stock Alert',
      description: 'OPC 53 Grade Cement at Kongu Residency - Block A is below reorder level.',
      category: 'material',
      priority: 'critical',
      siteId: 'site-1',
      targetPath: '/inventory/low-stock',
      read: false,
      createdAt: dayIso(0),
    },
    {
      id: 'not-2',
      title: 'Attendance Approvals Pending',
      description: 'Today’s labour attendance has entries awaiting engineer approval.',
      category: 'labour',
      priority: 'high',
      siteId: 'site-1',
      targetPath: '/labour/attendance',
      read: false,
      createdAt: dayIso(0),
    },
    {
      id: 'not-3',
      title: 'Delayed Work Activity',
      description: 'TMT Reinforcement Fixing requires constraint resolution to stay on schedule.',
      category: 'progress',
      priority: 'high',
      siteId: 'site-2',
      targetPath: '/planning/activities',
      read: false,
      createdAt: dayIso(0),
    },
    {
      id: 'not-4',
      title: 'Equipment Maintenance Due',
      description: 'DG Generator 62.5 kVA is currently under scheduled maintenance.',
      category: 'equipment',
      priority: 'medium',
      siteId: 'site-6',
      targetPath: '/equipment/maintenance',
      read: false,
      createdAt: dayIso(1),
    },
    {
      id: 'not-5',
      title: 'Open Safety Observations',
      description: '3 high/medium safety observations require corrective action closure.',
      category: 'safety',
      priority: 'critical',
      siteId: 'site-1',
      targetPath: '/safety/observations',
      read: false,
      createdAt: dayIso(0),
    },
    {
      id: 'not-6',
      title: 'Supplier Bill Exception',
      description: '3-way match flagged price variance on a pending supplier bill.',
      category: 'finance',
      priority: 'high',
      siteId: 'site-1',
      targetPath: '/finance/supplier-bills',
      read: true,
      createdAt: dayIso(1),
    },
    {
      id: 'not-7',
      title: 'Pending Material Requests',
      description: '6 site material requests are submitted and awaiting storekeeper review.',
      category: 'procurement',
      priority: 'medium',
      targetPath: '/materials/requests',
      read: false,
      createdAt: dayIso(0),
    },
    {
      id: 'not-8',
      title: 'Quality Reinspection Required',
      description: 'Cover block spacing check flagged for reinspection.',
      category: 'quality',
      priority: 'high',
      siteId: 'site-1',
      targetPath: '/quality/inspections',
      read: true,
      createdAt: dayIso(2),
    },
  ];

  const activityLogs: ActivityLog[] = [
    ['Posted Goods Receipt', 'GoodsReceipt', 'GRN-2026-0001', 'site-1', 'Accepted 400 bags OPC 53 cement into store'],
    ['Approved Attendance', 'Attendance', 'ATT-2026-0001', 'site-1', 'Approved morning muster roll for Block A'],
    ['Certified Measurement', 'Measurement', 'MB-2026-0001', 'site-1', 'Certified RCC column measurement volume'],
    ['Approved DPR', 'DailyProgressReport', 'DPR-2026-0001', 'site-2', 'Approved daily progress report for Emerald Villa'],
    ['Issued Material', 'StockTransaction', 'MI-2026-0042', 'site-3', 'Issued TMT Steel 16mm to RCC frame activity'],
    ['Recorded Wage Settlement', 'WageSettlement', 'SET-2026-0001', 'site-1', 'Weekly settlement generated & approved'],
    ['Created Purchase Order', 'PurchaseOrder', 'PO-2026-0008', 'site-4', 'Issued PO for M-Sand & 20mm aggregate'],
    ['Closed Safety Observation', 'SafetyRecord', 'SAF-2026-0004', 'site-3', 'Verified ladder anchoring & closed observation'],
    ['Approved Site Expense', 'SiteExpense', 'EXP-2026-0003', 'site-2', 'Approved curing water tanker load expense'],
    ['Uploaded Site Photo', 'SitePhoto', 'PHO-0001', 'site-1', 'Added Block A structural progress photo'],
  ].map((l, i) => ({
    id: `actlog-${i + 1}`,
    userName: staff[i % 6].name,
    userRole: i % 2 === 0 ? 'Site Engineer' : 'Storekeeper',
    action: l[0],
    entityType: l[1],
    referenceNumber: l[2],
    siteId: l[3],
    description: l[4],
    createdAt: dayIso(i % 5),
  }));

  await db.transaction(
    'rw',
    [
      db.businessProfile,
      db.branches,
      db.clients,
      db.projects,
      db.staff,
      db.sites,
      db.siteZones,
      db.siteAssignments,
      db.contractors,
      db.workActivities,
      db.dailyWorkPlans,
      db.workConstraints,
      db.labourWorkers,
      db.labourGroups,
      db.labourAllocations,
      db.attendance,
      db.timesheets,
      db.overtimeRecords,
      db.labourTransfers,
      db.wageSettlements,
      db.pieceRateAgreements,
      db.labourAdvances,
      db.wagePayments,
      db.employeeSalaries,
      db.suppliers,
      db.materials,
      db.stockTransactions,
      db.materialRequests,
      db.materialConsumptions,
      db.stockTransfers,
      db.stockReconciliations,
      db.purchaseRequisitions,
      db.supplierQuotations,
      db.purchaseOrders,
      db.goodsReceipts,
      db.dailyProgressReports,
      db.measurements,
      db.siteDiary,
      db.siteInstructions,
      db.siteIssues,
      db.workOrders,
      db.contractorBills,
      db.equipment,
      db.equipmentUsage,
      db.tools,
      db.fuelLogs,
      db.maintenance,
      db.siteBudgets,
      db.siteExpenses,
      db.pettyCash,
      db.supplierBills,
      db.clientInvoices,
      db.qualityInspections,
      db.materialTests,
      db.ncrRecords,
      db.safetyRecords,
      db.siteDocuments,
      db.sitePhotos,
      db.clientUpdates,
      db.tasks,
      db.notifications,
      db.activityLogs,
    ],
    async () => {
      await db.businessProfile.put(profile);
      await db.branches.bulkPut(branches);
      await db.clients.bulkPut(clients);
      await db.projects.bulkPut(projects);
      await db.staff.bulkPut(staff);
      await db.sites.bulkPut(sites);
      await db.siteZones.bulkPut(siteZones);
      await db.siteAssignments.bulkPut(siteAssignments);
      await db.contractors.bulkPut(contractors);
      await db.workActivities.bulkPut(workActivities);
      await db.dailyWorkPlans.bulkPut(dailyWorkPlans);
      await db.workConstraints.bulkPut(workConstraints);
      await db.labourWorkers.bulkPut(labourWorkers);
      await db.labourGroups.bulkPut(labourGroups);
      await db.labourAllocations.bulkPut(labourAllocations);
      await db.attendance.bulkPut(attendance);
      await db.timesheets.bulkPut(timesheets);
      await db.overtimeRecords.bulkPut(overtimeRecords);
      await db.labourTransfers.bulkPut(labourTransfers);
      await db.wageSettlements.bulkPut(wageSettlements);
      await db.pieceRateAgreements.bulkPut(pieceRateAgreements);
      await db.labourAdvances.bulkPut(labourAdvances);
      await db.wagePayments.bulkPut(wagePayments);
      await db.employeeSalaries.bulkPut(employeeSalaries);
      await db.suppliers.bulkPut(suppliers);
      await db.materials.bulkPut(materials);
      await db.stockTransactions.bulkPut(stockTransactions);
      await db.materialRequests.bulkPut(materialRequests);
      await db.materialConsumptions.bulkPut(materialConsumptions);
      await db.stockTransfers.bulkPut(stockTransfers);
      await db.stockReconciliations.bulkPut(stockReconciliations);
      await db.purchaseRequisitions.bulkPut(purchaseRequisitions);
      await db.supplierQuotations.bulkPut(supplierQuotations);
      await db.purchaseOrders.bulkPut(purchaseOrders);
      await db.goodsReceipts.bulkPut(goodsReceipts);
      await db.dailyProgressReports.bulkPut(dailyProgressReports);
      await db.measurements.bulkPut(measurements);
      await db.siteDiary.bulkPut(siteDiary);
      await db.siteInstructions.bulkPut(siteInstructions);
      await db.siteIssues.bulkPut(siteIssues);
      await db.workOrders.bulkPut(workOrders);
      await db.contractorBills.bulkPut(contractorBills);
      await db.equipment.bulkPut(equipment);
      await db.equipmentUsage.bulkPut(equipmentUsage);
      await db.tools.bulkPut(tools);
      await db.fuelLogs.bulkPut(fuelLogs);
      await db.maintenance.bulkPut(maintenance);
      await db.siteBudgets.bulkPut(siteBudgets);
      await db.siteExpenses.bulkPut(siteExpenses);
      await db.pettyCash.bulkPut(pettyCash);
      await db.supplierBills.bulkPut(supplierBills);
      await db.clientInvoices.bulkPut(clientInvoices);
      await db.qualityInspections.bulkPut(qualityInspections);
      await db.materialTests.bulkPut(materialTests);
      await db.ncrRecords.bulkPut(ncrRecords);
      await db.safetyRecords.bulkPut(safetyRecords);
      await db.siteDocuments.bulkPut(siteDocuments);
      await db.sitePhotos.bulkPut(sitePhotos);
      await db.clientUpdates.bulkPut(clientUpdates);
      await db.tasks.bulkPut(tasks);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);
    },
  );
}
