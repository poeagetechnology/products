import { db } from './db';
import { DEFAULT_SETTINGS } from '@/config/defaults';
import { daysAgoISO, daysFromNowISO, monthKeyFromISO, todayISO } from '@/utils/format';
import { buildPerformanceScopeKey } from '@/domain/campaignAnalytics';
import { buildDeliverablePeriodKey } from '@/domain/deliverables';
import { buildBillingPeriodKey, calculateInvoiceTotals } from '@/domain/finance';
import type {
  ActivityLog,
  AdGroup,
  AdSpendLedgerEntry,
  Advertisement,
  AgencyExpense,
  AppNotification,
  ApprovalRecord,
  AttendanceRecord,
  AudiencePlan,
  Branch,
  BrandProfile,
  Campaign,
  CampaignExperiment,
  CampaignLeadRecord,
  Client,
  ClientContact,
  ClientPayment,
  ClientReport,
  ClientSupportRequest,
  ContentCalendarEntry,
  ContentIdea,
  ConversionEventRecord,
  CreativeBrief,
  CreativeDeliverable,
  Department,
  EmailCampaignPlan,
  Employee,
  InfluencerCollaboration,
  Invoice,
  KeywordRecord,
  Lead,
  MarketingBrief,
  MarketingStrategy,
  MonthlyDeliverablePeriod,
  OrganicSocialSnapshot,
  PerformanceSnapshot,
  Proposal,
  ResourceAllocation,
  RevisionRequest,
  SEOProject,
  ServiceAgreement,
  ServicePackage,
  Task,
  TimesheetEntry,
  Vendor,
  VendorPayment,
  WebsiteAnalyticsSnapshot,
} from '@/types/entities';

// Deterministic PRNG for clean repeatable demo data
function createRng(seed = 202612) {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };
}

const FICTIONAL_CLIENTS = [
  { name: 'Emerald Jewellery House', cat: 'Jewellery Business', city: 'Coimbatore', color: '#0F6A52', accent: '#D4AF37' },
  { name: 'Greenfield Dental Studio', cat: 'Healthcare Business', city: 'Erode', color: '#0E998B', accent: '#38BDF8' },
  { name: 'Sunrise Travel Services', cat: 'Travel Business', city: 'Madurai', color: '#EA580C', accent: '#FBBF24' },
  { name: 'Royal Orchid Restaurant', cat: 'Restaurant', city: 'Coimbatore', color: '#7C2D12', accent: '#E11D48' },
  { name: 'Metroline Cab Services', cat: 'Professional Services', city: 'Chennai', color: '#1E3A8A', accent: '#FACC15' },
  { name: 'Silver Oak International School', cat: 'Education Provider', city: 'Salem', color: '#166534', accent: '#CA8A04' },
  { name: 'Horizon Real Estate Group', cat: 'Real Estate Company', city: 'Coimbatore', color: '#1F2937', accent: '#D97706' },
  { name: 'Golden Leaf Textiles', cat: 'Retail Business', city: 'Tiruppur', color: '#92400E', accent: '#F59E0B' },
  { name: 'Crescent Wellness Studio', cat: 'Healthcare Business', city: 'Pollachi', color: '#6944B3', accent: '#51DAC5' },
  { name: 'Bluecrest Technologies', cat: 'Technology Company', city: 'Chennai', color: '#2563EB', accent: '#06B6D4' },
  { name: 'Oakwood Furniture Gallery', cat: 'Retail Business', city: 'Karur', color: '#78350F', accent: '#A16207' },
  { name: 'Western Valley Agro Products', cat: 'Industrial Company', city: 'Gobichettipalayam', color: '#3F6212', accent: '#84CC16' },
  { name: 'Pearl Beauty Lounge', cat: 'Personal Brand', city: 'Namakkal', color: '#BE185D', accent: '#F472B6' },
  { name: 'Apex Fitness Centre', cat: 'Local Business', city: 'Erode', color: '#DC2626', accent: '#1F2937' },
  { name: 'Kongu Industrial Solutions', cat: 'Industrial Company', city: 'Coimbatore', color: '#334155', accent: '#0EA5E9' },
  { name: 'Marigold Events & Decor', cat: 'Professional Services', city: 'Salem', color: '#B45309', accent: '#FDE047' },
  { name: 'Velvet Cup Roasters', cat: 'Restaurant', city: 'Chennai', color: '#451A03', accent: '#D97706' },
  { name: 'Shree Cauvery Silks', cat: 'Jewellery Business', city: 'Erode', color: '#9D174D', accent: '#F59E0B' },
  { name: 'CloudPeak SaaS Labs', cat: 'Technology Company', city: 'Coimbatore', color: '#4F46E5', accent: '#22D3EE' },
  { name: 'Narmada Organic Farms', cat: 'E-Commerce Business', city: 'Pollachi', color: '#15803D', accent: '#FDE68A' },
  { name: 'Aurelia Bridal Studio', cat: 'Personal Brand', city: 'Tiruppur', color: '#881337', accent: '#FB7185' },
  { name: 'Harbour View Motors', cat: 'Retail Business', city: 'Chennai', color: '#0F172A', accent: '#EF4444' },
  { name: 'Lotus Ayurveda Clinic', cat: 'Healthcare Business', city: 'Karur', color: '#14532D', accent: '#10B981' },
  { name: 'Starlight Academy NEET', cat: 'Education Provider', city: 'Namakkal', color: '#1D4ED8', accent: '#F97316' },
];

const FIRST_NAMES = [
  'Karthik', 'Priya', 'Arjun', 'Divya', 'Suresh', 'Meena', 'Vikram', 'Ananya',
  'Ramesh', 'Kavya', 'Deepak', 'Nithya', 'Pradeep', 'Swathi', 'Manoj', 'Revathi',
  'Senthil', 'Harini', 'Bala', 'Shruthi', 'Gokul', 'Aishwarya', 'Dinesh', 'Janani',
];
const LAST_NAMES = [
  'Subramanian', 'Natarajan', 'Krishnan', 'Ramasamy', 'Murugan', 'Sundaram',
  'Venkatesh', 'Balakrishnan', 'Palani', 'Raghavan', 'Selvam', 'Muthu',
];

const SAMPLE_CAMPAIGNS = [
  { name: 'Festival Jewellery Promotion', obj: 'Engagement', budget: 25000, channel: 'Meta Ads' },
  { name: 'Residential Property Enquiry Campaign', obj: 'Lead Generation', budget: 45000, channel: 'Google Search Ads' },
  { name: 'Cab Booking Awareness Campaign', obj: 'Website Traffic', budget: 15000, channel: 'Google Display Ads' },
  { name: 'Restaurant Weekend Promotion', obj: 'Engagement', budget: 8000, channel: 'Meta Ads' },
  { name: 'Educational Admission Campaign', obj: 'Lead Generation', budget: 30000, channel: 'Meta Ads' },
  { name: 'Fitness Membership Campaign', obj: 'Lead Generation', budget: 18000, channel: 'Instagram' },
  { name: 'Technology Services Awareness', obj: 'Brand Awareness', budget: 20000, channel: 'LinkedIn' },
  { name: 'Furniture Showroom Collection', obj: 'Website Traffic', budget: 22000, channel: 'Meta Ads' },
  { name: 'Agricultural Equipment Promotion', obj: 'Lead Generation', budget: 35000, channel: 'YouTube Ads' },
  { name: 'Local Retail Seasonal Sale', obj: 'Sales', budget: 12000, channel: 'Meta Ads' },
];

export async function isSeeded(): Promise<boolean> {
  const count = await db.clients.count();
  return count > 0;
}

export async function seedDatabase(force = false): Promise<void> {
  if (!force && (await isSeeded())) return;

  const rng = createRng(20261223);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rng() * arr.length)];
  const now = new Date().toISOString();
  const today = todayISO();
  const currentMonth = monthKeyFromISO(today);
  const prevMonthDate = new Date();
  prevMonthDate.setMonth(prevMonthDate.getMonth() - 1);
  const prevMonth = prevMonthDate.toISOString().slice(0, 7);

  // 1. Branches (3)
  const branches: Branch[] = [
    { id: 'br-cbe', code: 'CBE', name: 'Coimbatore HQ', city: 'Coimbatore', managerName: 'Karthik Subramanian', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'br-erd', code: 'ERD', name: 'Erode Creative Hub', city: 'Erode', managerName: 'Priya Natarajan', status: 'Active', createdAt: now, updatedAt: now },
    { id: 'br-chn', code: 'CHN', name: 'Chennai Growth Studio', city: 'Chennai', managerName: 'Arjun Krishnan', status: 'Active', createdAt: now, updatedAt: now },
  ];

  // 2. Departments (8)
  const deptNames = [
    'Account Management', 'Strategy & Planning', 'Graphic Design', 'Video Production',
    'Content Writing', 'Performance Marketing', 'SEO & Organic', 'Finance & Admin',
  ];
  const departments: Department[] = deptNames.map((name, idx) => ({
    id: `dept-${idx + 1}`,
    name,
    headName: `${FIRST_NAMES[idx]} ${LAST_NAMES[idx]}`,
    description: `${name} operations and client delivery team`,
    createdAt: now,
    updatedAt: now,
  }));

  // 3. Employees (20)
  const avatarColors = ['#6944B3', '#0E998B', '#EB6C72', '#2563EB', '#B45309', '#7C3AED', '#15803D', '#BE185D'];
  const designations = [
    'Account Manager', 'Digital Marketing Strategist', 'Senior Graphic Designer', 'Graphic Designer',
    'Video Editor', 'Reel Producer', 'Content Writer', 'Copywriter', 'Performance Marketer',
    'Paid Media Analyst', 'SEO Executive', 'Social Media Manager', 'Creative Director',
    'Business Development Executive', 'Finance Executive',
  ];
  const employees: Employee[] = Array.from({ length: 20 }, (_, i) => ({
    id: `emp-${i + 1}`,
    ref: `POEAGE-EMP-${String(i + 1).padStart(4, '0')}`,
    name: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i * 3) % LAST_NAMES.length]}`,
    designation: designations[i % designations.length],
    departmentId: departments[i % departments.length].id,
    branchId: branches[i % branches.length].id,
    email: `team${i + 1}@example.com`,
    phone: `+91 90000 100${String(i + 10).slice(-2)}`,
    skills: ['Campaign Planning', 'Creative Strategy', 'Analytics', 'Brand Voice'].slice(0, 2 + (i % 3)),
    experienceYears: 2 + (i % 7),
    weeklyCapacityMinutes: 2400, // 40h
    hourlyCostPaise: (450 + (i % 5) * 150) * 100,
    status: i === 18 ? 'On Leave' : 'Active',
    avatarColor: avatarColors[i % avatarColors.length],
    createdAt: now,
    updatedAt: now,
  }));

  // 4. Service Packages (4 core + 1 SEO)
  const servicePackages: ServicePackage[] = [
    {
      id: 'pkg-starter',
      name: 'Social Media Starter',
      serviceCategory: 'Social Media Marketing',
      durationMonths: 3,
      monthlyPosterAllowance: 30,
      monthlyReelAllowance: 0,
      monthlyCaptionAllowance: 30,
      supportedPlatforms: ['Facebook', 'Instagram'],
      adManagementIncluded: false,
      reportingIncluded: true,
      revisionAllowance: 2,
      extraPosterRatePaise: 30000,
      extraReelRatePaise: 120000,
      monthlyFeePaise: 299900,
      exclusions: 'Paid advertising spend, video shoots, and print design are billed separately.',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pkg-growth',
      name: 'Social Growth Package',
      serviceCategory: 'Social Media Marketing',
      durationMonths: 6,
      monthlyPosterAllowance: 30,
      monthlyReelAllowance: 8,
      monthlyCaptionAllowance: 38,
      supportedPlatforms: ['Facebook', 'Instagram', 'YouTube'],
      adManagementIncluded: false,
      reportingIncluded: true,
      revisionAllowance: 3,
      extraPosterRatePaise: 28000,
      extraReelRatePaise: 100000,
      monthlyFeePaise: 749900,
      exclusions: 'Client-funded media budgets and influencer fees are excluded.',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pkg-perf',
      name: 'Performance Marketing Package',
      serviceCategory: 'Meta Advertisement Management',
      durationMonths: 6,
      monthlyPosterAllowance: 10,
      monthlyReelAllowance: 4,
      monthlyCaptionAllowance: 14,
      supportedPlatforms: ['Meta Ads', 'Google Search Ads', 'YouTube Ads'],
      adManagementIncluded: true,
      reportingIncluded: true,
      revisionAllowance: 2,
      extraPosterRatePaise: 35000,
      extraReelRatePaise: 150000,
      monthlyFeePaise: 1250000,
      exclusions: 'Advertising spend is paid separately by the client; results are not guaranteed.',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pkg-complete',
      name: 'Complete Digital Growth Package',
      serviceCategory: 'Complete Digital Marketing',
      durationMonths: 12,
      monthlyPosterAllowance: 30,
      monthlyReelAllowance: 12,
      monthlyCaptionAllowance: 42,
      supportedPlatforms: ['Instagram', 'Facebook', 'YouTube', 'LinkedIn', 'Meta Ads', 'Google Search Ads'],
      adManagementIncluded: true,
      reportingIncluded: true,
      revisionAllowance: 3,
      extraPosterRatePaise: 25000,
      extraReelRatePaise: 95000,
      monthlyFeePaise: 2499900,
      exclusions: 'Third-party media spend, software subscriptions, and physical shoots excluded.',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'pkg-seo',
      name: 'SEO & Search Authority',
      serviceCategory: 'SEO',
      durationMonths: 6,
      monthlyPosterAllowance: 4,
      monthlyReelAllowance: 0,
      monthlyCaptionAllowance: 8,
      supportedPlatforms: ['Google Business Profile'],
      adManagementIncluded: false,
      reportingIncluded: true,
      revisionAllowance: 2,
      extraPosterRatePaise: 35000,
      extraReelRatePaise: 150000,
      monthlyFeePaise: 950000,
      exclusions: 'Rankings depend on market competition and are illustrative only.',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  // 5. Clients (24), Contacts (40), Brand Profiles (24)
  const clients: Client[] = [];
  const clientContacts: ClientContact[] = [];
  const brandProfiles: BrandProfile[] = [];
  const serviceAgreements: ServiceAgreement[] = [];
  const monthlyDeliverablePeriods: MonthlyDeliverablePeriod[] = [];

  FICTIONAL_CLIENTS.forEach((fc, idx) => {
    const cid = `cli-${idx + 1}`;
    const mgr = employees[idx % 4];
    const br = branches[idx % branches.length];
    const contactName = `${FIRST_NAMES[(idx + 5) % FIRST_NAMES.length]} ${LAST_NAMES[(idx + 2) % LAST_NAMES.length]}`;
    clients.push({
      id: cid,
      ref: `POEAGE-CLI-${String(idx + 1).padStart(4, '0')}`,
      businessName: fc.name,
      category: fc.cat,
      contactPerson: contactName,
      phone: `+91 98400 00${String(idx + 10).slice(-2)}`,
      email: `contact@${fc.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
      website: `https://${fc.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
      city: fc.city,
      billingAddress: `${10 + idx * 3}, Demo Commercial Street, ${fc.city}, Tamil Nadu`,
      taxReference: `GSTIN-DEMO-33AA${String(idx + 100)}A1Z5`,
      accountManagerId: mgr.id,
      branchId: br.id,
      preferredChannels: ['Instagram', 'Facebook', 'Meta Ads', 'Google Search Ads'].slice(0, 2 + (idx % 3)),
      paymentTermsDays: idx % 2 === 0 ? 15 : 30,
      status: idx === 23 ? 'Onboarding' : idx === 22 ? 'Paused' : 'Active',
      notes: 'Fictional demonstration client record.',
      createdAt: daysAgoISO(180 - idx * 3),
      updatedAt: now,
    });

    const primaryContactId = `cc-${idx + 1}-a`;
    clientContacts.push({
      id: primaryContactId,
      clientId: cid,
      name: contactName,
      designation: 'Managing Director',
      role: 'Authorized Approver',
      phone: `+91 98400 00${String(idx + 10).slice(-2)}`,
      email: `owner@${fc.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
      preferredMethod: 'Email',
      isPrimary: true,
      notes: 'Primary demonstration approver.',
      createdAt: now,
      updatedAt: now,
    });
    if (idx < 16) {
      clientContacts.push({
        id: `cc-${idx + 1}-b`,
        clientId: cid,
        name: `${FIRST_NAMES[(idx + 11) % FIRST_NAMES.length]} ${LAST_NAMES[(idx + 7) % LAST_NAMES.length]}`,
        designation: 'Marketing Coordinator',
        role: 'Creative Reviewer',
        phone: `+91 98400 50${String(idx + 10).slice(-2)}`,
        email: `mkt@${fc.name.toLowerCase().replace(/[^a-z0-9]+/g, '')}.example.com`,
        preferredMethod: 'Phone',
        isPrimary: false,
        notes: 'Handles routine creative review feedback.',
        createdAt: now,
        updatedAt: now,
      });
    }

    brandProfiles.push({
      id: `bp-${idx + 1}`,
      clientId: cid,
      displayName: fc.name,
      industry: fc.cat,
      description: `Demo brand profile for ${fc.name}, a regional ${fc.cat.toLowerCase()} based in ${fc.city}.`,
      targetAudience: `Families, professionals and local buyers in and around ${fc.city}.`,
      primaryColor: fc.color,
      secondaryColor: fc.accent,
      accentColor: '#FFFFFF',
      typography: idx % 2 === 0 ? 'Urbanist & Manrope' : 'Playfair Display & Inter',
      brandTone: ['Premium', 'Trust-Focused', 'Friendly', 'Energetic', 'Educational'][idx % 5],
      preferredLanguage: idx % 3 === 0 ? 'English & Tamil' : 'English',
      ctaWording: idx % 2 === 0 ? 'Book Your Consultation Today' : 'Explore Our Latest Collection',
      campaignMessaging: `Discover quality and excellence with ${fc.name}.`,
      restrictions: 'Avoid unverified performance claims or competitor comparisons.',
      approvalContactId: primaryContactId,
      createdAt: now,
      updatedAt: now,
    });

    const pkg = servicePackages[idx % servicePackages.length];
    const agrId = `agr-${idx + 1}`;
    const startOffset = 120 - (idx % 5) * 15;
    const endOffset = idx % 6 === 0 ? 18 : 90 + (idx % 4) * 45;
    serviceAgreements.push({
      id: agrId,
      ref: `POEAGE-AGR-${String(idx + 1).padStart(4, '0')}`,
      clientId: cid,
      packageId: pkg.id,
      packageSnapshot: {
        name: pkg.name,
        serviceCategory: pkg.serviceCategory,
        monthlyPosterAllowance: pkg.monthlyPosterAllowance,
        monthlyReelAllowance: pkg.monthlyReelAllowance,
        monthlyCaptionAllowance: pkg.monthlyCaptionAllowance,
        revisionAllowance: pkg.revisionAllowance,
        monthlyFeePaise: pkg.monthlyFeePaise,
      },
      startDate: daysAgoISO(startOffset),
      endDate: daysFromNowISO(endOffset),
      billingFrequency: 'Monthly',
      agencyFeePaise: pkg.monthlyFeePaise,
      adBudgetArrangement: pkg.adManagementIncluded ? 'Client Paid Directly' : 'Not Included',
      monthlyAdBudgetPaise: pkg.adManagementIncluded ? (15000 + (idx % 4) * 10000) * 100 : 0,
      supportedChannels: pkg.supportedPlatforms,
      accountManagerId: mgr.id,
      renewalReminderDate: daysFromNowISO(Math.max(5, endOffset - 15)),
      status: idx === 22 ? 'Suspended' : 'Active',
      notes: 'Demonstration retainer agreement with package snapshot.',
      createdAt: daysAgoISO(startOffset),
      updatedAt: now,
    });

    monthlyDeliverablePeriods.push({
      id: `mdp-${idx + 1}`,
      periodKey: buildDeliverablePeriodKey(agrId, currentMonth),
      clientId: cid,
      agreementId: agrId,
      period: currentMonth,
      contractedPosters: pkg.monthlyPosterAllowance,
      contractedReels: pkg.monthlyReelAllowance,
      contractedCaptions: pkg.monthlyCaptionAllowance,
      completedPosters: Math.min(pkg.monthlyPosterAllowance, Math.floor(pkg.monthlyPosterAllowance * (0.45 + rng() * 0.5))),
      completedReels: Math.min(pkg.monthlyReelAllowance, Math.floor(pkg.monthlyReelAllowance * (0.4 + rng() * 0.55))),
      completedCaptions: Math.min(pkg.monthlyCaptionAllowance, Math.floor(pkg.monthlyCaptionAllowance * (0.5 + rng() * 0.45))),
      platformPlacements: Math.round((pkg.monthlyPosterAllowance + pkg.monthlyReelAllowance) * 1.4),
      additionalApproved: idx % 5 === 0 ? 2 : 0,
      revisionsUsed: Math.floor(rng() * (pkg.revisionAllowance + 1)),
      revisionAllowance: pkg.revisionAllowance,
      createdAt: now,
      updatedAt: now,
    });
  });

  // 6. Leads (36)
  const leadStatuses: Lead['status'][] = ['New', 'Contacted', 'Qualified', 'Discovery Scheduled', 'Proposal Prepared', 'Negotiation', 'Won', 'Lost', 'On Hold'];
  const leadStages: Lead['stage'][] = ['New Opportunity', 'Discovery', 'Marketing Requirements Recorded', 'Proposal Preparation', 'Proposal Issued', 'Negotiation', 'Won', 'Lost'];
  const leads: Lead[] = Array.from({ length: 36 }, (_, i) => {
    const status = leadStatuses[i % leadStatuses.length];
    const stage =
      status === 'Won' ? 'Won' : status === 'Lost' ? 'Lost' : leadStages[i % 6];
    return {
      id: `ld-${i + 1}`,
      ref: `POEAGE-LD-${String(i + 1).padStart(4, '0')}`,
      businessName: `${['Apex', 'Nova', 'Prime', 'Verve', 'Crest', 'Summit'][i % 6]} ${['Motors', 'Clinic', 'Bakes', 'Builders', 'Jewels', 'Academy'][i % 6]} ${i + 1}`,
      contactPerson: `${FIRST_NAMES[i % FIRST_NAMES.length]} ${LAST_NAMES[(i + 4) % LAST_NAMES.length]}`,
      phone: `+91 97890 11${String(i + 10).slice(-2)}`,
      email: `lead${i + 1}@example.com`,
      industry: ['Retail Business', 'Healthcare Business', 'Real Estate Company', 'Education Provider', 'Restaurant'][i % 5],
      city: ['Coimbatore', 'Erode', 'Salem', 'Tiruppur', 'Chennai', 'Madurai'][i % 6],
      onlinePresence: 'Basic Instagram page, seeking structured growth.',
      requiredService: ['Social Media Marketing', 'Meta Advertisement Management', 'Complete Digital Marketing', 'SEO', 'Reels and Short-Form Content'][i % 5],
      proposedMonthlyBudgetPaise: (15000 + (i % 6) * 8000) * 100,
      objectives: 'Generate regional enquiries and improve brand visibility.',
      source: ['Referral', 'Website Demo Form', 'Networking Event', 'Direct Enquiry'][i % 4],
      assignedExecutiveId: employees[i % 5].id,
      nextFollowUpDate: i % 3 === 0 ? daysFromNowISO(1 + (i % 7)) : daysAgoISO(i % 4),
      status,
      stage,
      probability: status === 'Won' ? 100 : status === 'Lost' ? 0 : 20 + (i % 6) * 12,
      agreementMonths: [3, 6, 12][i % 3],
      expectedDecisionDate: daysFromNowISO(7 + (i % 25)),
      notes: 'Fictional agency sales lead.',
      createdAt: daysAgoISO(45 - (i % 30)),
      updatedAt: now,
    };
  });

  // 7. Proposals (20)
  const proposals: Proposal[] = Array.from({ length: 20 }, (_, i) => {
    const pkg = servicePackages[i % servicePackages.length];
    const cli = clients[i % clients.length];
    return {
      id: `prp-${i + 1}`,
      ref: `POEAGE-PRP-${String(i + 1).padStart(4, '0')}`,
      title: `${cli.businessName} — ${pkg.name} Proposal`,
      clientId: cli.id,
      leadId: leads[i % leads.length].id,
      prospectName: cli.businessName,
      packageId: pkg.id,
      objectives: 'Strengthen brand consistency and support steady regional customer enquiries.',
      serviceScope: `${pkg.monthlyPosterAllowance} original posters, ${pkg.monthlyReelAllowance} reels, monthly strategy & reporting.`,
      durationMonths: pkg.durationMonths,
      monthlyAgencyFeePaise: pkg.monthlyFeePaise,
      proposedAdBudgetPaise: pkg.adManagementIncluded ? 2500000 : 1000000,
      additionalChargesPaise: 0,
      discountPaise: i % 4 === 0 ? 100000 : 0,
      taxPercent: 18,
      validUntil: daysFromNowISO(10 + (i % 20)),
      revisionPolicy: `Up to ${pkg.revisionAllowance} revision rounds per original deliverable.`,
      paymentTerms: 'Monthly in advance, net 15 days.',
      version: 1,
      status: (['Draft', 'Internal Review', 'Issued', 'Negotiation', 'Approved', 'Converted'][i % 6]) as Proposal['status'],
      notes: 'Illustrative marketing proposal — outcomes are not guaranteed.',
      createdAt: daysAgoISO(30 - i),
      updatedAt: now,
    };
  });

  // 8. Marketing Briefs (18) & Strategies (12)
  const marketingBriefs: MarketingBrief[] = Array.from({ length: 18 }, (_, i) => {
    const cli = clients[i % clients.length];
    return {
      id: `mb-${i + 1}`,
      ref: `POEAGE-CB-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      title: `${cli.businessName} Seasonal Campaign Brief`,
      objective: SAMPLE_CAMPAIGNS[i % SAMPLE_CAMPAIGNS.length].obj,
      productOrService: 'Flagship offering / seasonal promotion',
      targetAudience: `Regional audience in ${cli.city}`,
      geographicMarket: `${cli.city} & nearby towns`,
      platforms: ['Instagram', 'Facebook', 'Meta Ads'],
      keyMessaging: 'Quality craftsmanship, trusted service, limited-period showcase.',
      promotionalOffer: 'Complimentary consultation / festival preview',
      creativeDirection: 'Clean editorial layout with brand colours and strong typographic focus.',
      language: i % 3 === 0 ? 'English & Tamil' : 'English',
      budgetPaise: SAMPLE_CAMPAIGNS[i % SAMPLE_CAMPAIGNS.length].budget * 100,
      deadline: daysFromNowISO(5 + (i % 18)),
      version: 1,
      status: (['Draft', 'Submitted', 'Under Review', 'Approved', 'Converted to Campaign'][i % 5]) as MarketingBrief['status'],
      notes: 'Preserved demo brief.',
      createdAt: daysAgoISO(25 - i),
      updatedAt: now,
    };
  });

  const marketingStrategies: MarketingStrategy[] = Array.from({ length: 12 }, (_, i) => {
    const cli = clients[i % clients.length];
    return {
      id: `str-${i + 1}`,
      clientId: cli.id,
      title: `${cli.businessName} Q4-Q1 Digital Strategy`,
      businessObjectives: 'Increase qualified enquiries and strengthen repeat brand recall.',
      brandPositioning: `Trusted regional leader in ${cli.category.toLowerCase()}.`,
      customerJourney: 'Awareness Reels → Carousel Education → Retargeting Offer → Enquiry Form.',
      selectedPlatforms: ['Instagram', 'Facebook', 'Google Search Ads', 'YouTube'],
      contentPillars: ['Educational', 'Product Awareness', 'Seasonal Campaign', 'Behind the Scenes'],
      paidMediaObjectives: 'Balanced upper-funnel reach and lead generation experiments.',
      kpiTargets: 'Target CTR > 1.2%, illustrative CPL benchmarks monitored weekly.',
      budgetAllocationNotes: '60% Lead Gen, 25% Reach/Engagement, 15% Retargeting (illustrative).',
      risksAndAssumptions: 'All targets are planning assumptions, not guaranteed outcomes.',
      status: i % 3 === 0 ? 'Draft' : 'Active',
      createdAt: daysAgoISO(40 - i * 2),
      updatedAt: now,
    };
  });

  // 9. Campaigns (24), Audience Plans (24), Ad Groups (40), Advertisements (60)
  const campaigns: Campaign[] = [];
  const audiencePlans: AudiencePlan[] = [];
  const adGroups: AdGroup[] = [];
  const advertisements: Advertisement[] = [];
  const performanceSnapshots: PerformanceSnapshot[] = [];
  const adSpendLedger: AdSpendLedgerEntry[] = [];

  for (let i = 0; i < 24; i++) {
    const cli = clients[i % clients.length];
    const tpl = SAMPLE_CAMPAIGNS[i % SAMPLE_CAMPAIGNS.length];
    const campId = `cam-${i + 1}`;
    const startDaysAgo = 30 + (i % 4) * 15;
    const endDaysFromNow = i < 18 ? 15 + (i % 5) * 10 : -5;
    const status: Campaign['status'] =
      i < 15
        ? 'Active — Demo Record'
        : i < 18
        ? 'Planning'
        : i < 21
        ? 'Paused — Demo Record'
        : 'Completed';
    const budgetPaise = tpl.budget * 100;

    campaigns.push({
      id: campId,
      ref: `POEAGE-CAM-${String(i + 1).padStart(4, '0')}`,
      name: i < 10 ? tpl.name : `${cli.businessName} — ${tpl.obj}`,
      clientId: cli.id,
      briefId: marketingBriefs[i % marketingBriefs.length].id,
      category: tpl.channel.includes('Ads') ? 'Paid Media' : 'Social Media',
      objective: tpl.obj,
      channel: tpl.channel,
      managerId: employees[i % 6].id,
      startDate: daysAgoISO(startDaysAgo),
      endDate: endDaysFromNow >= 0 ? daysFromNowISO(endDaysFromNow) : daysAgoISO(Math.abs(endDaysFromNow)),
      approvedBudgetPaise: budgetPaise,
      targetLeads: Math.round(tpl.budget / 250),
      targetConversions: Math.round(tpl.budget / 1200),
      audienceSummary: `Local buyers & families in ${cli.city} interested in ${cli.category.toLowerCase()}.`,
      destinationPlaceholder: `${cli.website}/campaign-${i + 1}`,
      status,
      notes: 'Simulated campaign record — not connected to any real ad platform.',
      createdAt: daysAgoISO(startDaysAgo + 5),
      updatedAt: now,
    });

    const audId = `aud-${i + 1}`;
    audiencePlans.push({
      id: audId,
      campaignId: campId,
      clientId: cli.id,
      name: `${cli.city} Core Audience — ${tpl.obj}`,
      geographicMarket: `${cli.city} (+25 km radius)`,
      interests: `Relevant ${cli.category.toLowerCase()} & local shopping interests`,
      journeyStage: i % 2 === 0 ? 'Consideration' : 'Awareness',
      language: i % 3 === 0 ? 'English & Tamil' : 'English',
      exclusionNotes: 'Exclude existing converted demo contacts.',
      estimatedSizeFictional: 45000 + Math.floor(rng() * 140000),
      status: 'Active',
      createdAt: now,
      updatedAt: now,
    });

    // 2 Ad groups for first 16 campaigns = 32 groups
    if (i < 16) {
      for (let g = 0; g < 2; g++) {
        const agId = `ag-${i + 1}-${g + 1}`;
        adGroups.push({
          id: agId,
          campaignId: campId,
          clientId: cli.id,
          name: g === 0 ? 'Broad Regional Prospecting' : 'High-Intent Retargeting',
          channel: tpl.channel,
          audienceId: audId,
          placements: g === 0 ? ['Feed', 'Reels'] : ['Stories', 'Feed'],
          budgetPaise: Math.round(budgetPaise * (g === 0 ? 0.65 : 0.35)),
          startDate: daysAgoISO(startDaysAgo),
          endDate: endDaysFromNow >= 0 ? daysFromNowISO(endDaysFromNow) : daysAgoISO(Math.abs(endDaysFromNow)),
          optimizationLabel: tpl.obj,
          ownerId: employees[i % 6].id,
          status: status === 'Active — Demo Record' ? 'Active — Demo Record' : 'Ready — Demo Record',
          createdAt: now,
          updatedAt: now,
        });

        // 2 Ads per group for first 10 campaigns
        if (i < 10) {
          for (let a = 0; a < 2; a++) {
            const adIdx = advertisements.length + 1;
            advertisements.push({
              id: `ad-${adIdx}`,
              ref: `POEAGE-AD-${String(adIdx).padStart(4, '0')}`,
              campaignId: campId,
              adGroupId: agId,
              clientId: cli.id,
              name: `${cli.businessName} Ad ${g === 0 ? 'A' : 'B'}${a + 1}`,
              format: a === 0 ? 'Static Poster' : 'Reel Video',
              creativeVersion: 1,
              primaryText: `Explore ${cli.businessName} in ${cli.city}. Fictional demonstration copy.`,
              headline: tpl.name,
              description: 'Demo ad record — no real advertisement is launched.',
              ctaLabel: tpl.obj === 'Lead Generation' ? 'Submit Enquiry' : 'Learn More',
              destinationPlaceholder: `${cli.website}/offer-${adIdx}`,
              status: status === 'Active — Demo Record' ? 'Active — Demo Record' : 'Ready — Demo Record',
              createdAt: now,
              updatedAt: now,
            });
          }
        }
      }
    }

    // Generate daily campaign-level snapshots (last 14 days for active/completed campaigns)
    const daysCount = 14;
    let totalCampSpendPaise = 0;
    for (let d = daysCount - 1; d >= 0; d--) {
      const dateStr = daysAgoISO(d);
      const dailyBudget = budgetPaise / 30;
      const spendPaise = Math.round(dailyBudget * (0.65 + rng() * 0.75));
      totalCampSpendPaise += spendPaise;
      const impressions = Math.round((spendPaise / 100) * (10 + rng() * 8));
      const reach = Math.round(impressions * (0.62 + rng() * 0.18));
      const clicks = Math.round(impressions * (0.012 + rng() * 0.018));
      const linkClicks = Math.round(clicks * 0.72);
      const videoViews = Math.round(impressions * 0.25);
      const engagements = Math.round(impressions * (0.035 + rng() * 0.03));
      const leadsCount = tpl.obj === 'Lead Generation' ? Math.max(1, Math.round(clicks * 0.11)) : Math.round(clicks * 0.03);
      const conversions = Math.round(leadsCount * (0.18 + rng() * 0.22));
      const attributedValuePaise = conversions * (3500 + Math.floor(rng() * 6000)) * 100;

      performanceSnapshots.push({
        id: `perf-c-${i + 1}-${d}`,
        scopeKey: buildPerformanceScopeKey('campaign', campId, dateStr, tpl.channel),
        clientId: cli.id,
        campaignId: campId,
        reportingLevel: 'campaign',
        date: dateStr,
        channel: tpl.channel,
        impressions,
        reach,
        clicks,
        linkClicks,
        videoViews,
        engagements,
        leads: leadsCount,
        conversions,
        attributedValuePaise,
        spendPaise,
        dataSourceLabel: 'Simulated Demo Dataset',
        createdAt: now,
        updatedAt: now,
      });
    }

    adSpendLedger.push({
      id: `asl-${i + 1}`,
      clientId: cli.id,
      campaignId: campId,
      platform: tpl.channel,
      period: currentMonth,
      spendPaise: totalCampSpendPaise,
      fundingArrangement: i % 3 === 0 ? 'Recorded Client Advance' : 'Client Paid Directly',
      paymentRef: `DEMO-TXN-${1000 + i}`,
      sourceLabel: 'Reconciled Demo Ledger',
      recordedDate: today,
      notes: 'Client-funded media spend — kept separate from agency revenue.',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 10. Campaign Experiments (10)
  const campaignExperiments: CampaignExperiment[] = Array.from({ length: 10 }, (_, i) => {
    const camp = campaigns[i];
    return {
      id: `exp-${i + 1}`,
      ref: `POEAGE-EXP-${String(i + 1).padStart(4, '0')}`,
      clientId: camp.clientId,
      campaignId: camp.id,
      name: `Creative Hook Test — ${camp.name}`,
      hypothesis: 'Benefit-first headline may produce higher click-through rate than offer-first headline.',
      testedVariable: 'Headline & Visual Hook',
      controlAdName: 'Control: Offer Banner',
      variantAdName: 'Variant: Customer Benefit Story',
      primaryMetric: 'Lead Conversion Rate',
      controlImpressions: 12000 + i * 1500,
      controlConversions: 18 + i * 2,
      controlSpendPaise: 450000,
      variantImpressions: 12200 + i * 1400,
      variantConversions: 24 + i * 2,
      variantSpendPaise: 455000,
      startDate: daysAgoISO(12),
      endDate: daysFromNowISO(4),
      observations: 'Observed difference requires larger sample size before declaring a conclusive winner.',
      status: i < 5 ? 'Running — Demo Record' : i < 8 ? 'Review Pending' : 'Inconclusive',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 11. Fictional Campaign Lead Records (45) & Conversion Events (24)
  const campaignLeadRecords: CampaignLeadRecord[] = Array.from({ length: 45 }, (_, i) => {
    const camp = campaigns[i % 15];
    return {
      id: `cl-${i + 1}`,
      clientId: camp.clientId,
      campaignId: camp.id,
      channel: camp.channel,
      adRef: `POEAGE-AD-${String((i % 20) + 1).padStart(4, '0')}`,
      leadCode: `CLD-${String(i + 101)}`,
      leadDate: daysAgoISO(i % 14),
      contactPlaceholder: `Demo Contact #${i + 1} (masked)`,
      requirement: `Enquiry for ${camp.objective} offer`,
      status: (['New', 'Contacted', 'Qualified', 'Follow-up', 'Converted'][i % 5]) as CampaignLeadRecord['status'],
      outcomeNotes: 'Fictional campaign lead record.',
      createdAt: now,
      updatedAt: now,
    };
  });

  const conversionEvents: ConversionEventRecord[] = Array.from({ length: 24 }, (_, i) => {
    const camp = campaigns[i % 12];
    const eventDate = daysAgoISO(i % 14);
    const eventType: ConversionEventRecord['eventType'] =
      (['Lead Submitted', 'Qualified Lead', 'Appointment Recorded', 'Purchase Recorded', 'Booking Recorded'][i % 5]) as ConversionEventRecord['eventType'];
    return {
      id: `ce-${i + 1}`,
      eventKey: `evt|${camp.id}|${i + 1}|${eventDate}`,
      clientId: camp.clientId,
      campaignId: camp.id,
      campaignLeadId: campaignLeadRecords[i].id,
      eventType,
      eventDate,
      valuePaise: (2500 + (i % 6) * 2000) * 100,
      attributionSource: `${camp.channel} (Manual Demo Record)`,
      notes: 'Simulated conversion event.',
      createdAt: now,
      updatedAt: now,
    };
  });

  // 12. Content Ideas (30), Creative Briefs (24), Creative Deliverables (48), Calendar (40), Approvals (24), Revisions (12)
  const contentIdeas: ContentIdea[] = Array.from({ length: 30 }, (_, i) => {
    const cli = clients[i % clients.length];
    return {
      id: `idea-${i + 1}`,
      ref: `POEAGE-IDEA-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      campaignId: campaigns[i % campaigns.length].id,
      pillar: ['Educational', 'Promotional', 'Product Awareness', 'Brand Story', 'Seasonal Campaign', 'Behind the Scenes'][i % 6],
      title: `${cli.businessName.split(' ')[0]} ${['Top 5 Tips', 'Weekend Spotlight', 'Myth vs Fact', 'Behind the Craft', 'Festival Showcase'][i % 5]} #${i + 1}`,
      format: ['Static Poster', 'Carousel', 'Reel', 'Story', 'Short Video'][i % 5],
      platform: ['Instagram', 'Facebook', 'YouTube', 'LinkedIn'][i % 4],
      objective: 'Audience engagement and brand recall',
      hook: 'Did you know this simple detail makes all the difference?',
      cta: 'Save this post & message us to know more.',
      description: 'Original creative concept prepared for monthly editorial calendar.',
      assignedCreatorId: employees[4 + (i % 8)].id,
      priority: (['Medium', 'High', 'Low'][i % 3]) as ContentIdea['priority'],
      proposedDate: daysFromNowISO(1 + (i % 20)),
      status: (['Idea', 'Shortlisted', 'Approved', 'Converted to Brief'][i % 4]) as ContentIdea['status'],
      createdAt: now,
      updatedAt: now,
    };
  });

  const creativeBriefs: CreativeBrief[] = Array.from({ length: 24 }, (_, i) => {
    const cli = clients[i % clients.length];
    return {
      id: `crb-${i + 1}`,
      ref: `POEAGE-CRB-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      campaignId: campaigns[i % campaigns.length].id,
      contentIdeaId: contentIdeas[i].id,
      title: `Brief: ${contentIdeas[i].title}`,
      category: i % 3 === 0 ? 'Reel' : i % 2 === 0 ? 'Carousel' : 'Static Poster',
      platform: ['Instagram', 'Facebook', 'YouTube'][i % 3],
      dimensions: i % 3 === 0 ? '1080 × 1920 (Story / Reel)' : '1080 × 1080 (Square)',
      language: i % 4 === 0 ? 'English & Tamil' : 'English',
      keyMessage: `Highlight ${cli.businessName} brand value cleanly.`,
      approvedOffer: 'Seasonal Feature Showcase',
      cta: 'Visit Today / Book Demo',
      assignedToId: employees[2 + (i % 6)].id,
      dueDate: daysFromNowISO(2 + (i % 14)),
      revisionAllowance: 2,
      status: (['Draft', 'Submitted', 'In Production', 'Approved', 'Completed'][i % 5]) as CreativeBrief['status'],
      notes: 'Linked directly to original deliverable.',
      createdAt: now,
      updatedAt: now,
    };
  });

  const previewColors = ['#6944B3', '#0E998B', '#EB6C72', '#1E3A8A', '#0F6A52', '#92400E', '#BE185D', '#334155'];
  const deliverableStatuses: CreativeDeliverable['status'][] = [
    'Brief Received', 'Assigned', 'In Production', 'Internal Review',
    'Client Review', 'Revision Required', 'Approved', 'Completed',
  ];
  const creativeDeliverables: CreativeDeliverable[] = Array.from({ length: 48 }, (_, i) => {
    const cli = clients[i % clients.length];
    const kind: CreativeDeliverable['kind'] =
      i % 4 === 0 ? 'Reel' : i % 5 === 0 ? 'Copy' : i % 3 === 0 ? 'Carousel' : 'Poster';
    return {
      id: `crt-${i + 1}`,
      ref: `POEAGE-CRT-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      campaignId: campaigns[i % campaigns.length].id,
      briefId: creativeBriefs[i % creativeBriefs.length].id,
      title: `${cli.businessName.split(' ')[0]} ${kind} — ${['Festival Special', 'Brand Feature', 'Product Spotlight', 'Quick Tip', 'Launch Teaser'][i % 5]} #${i + 1}`,
      kind,
      dimensions: kind === 'Reel' ? '1080 × 1920' : kind === 'Copy' ? 'Caption / Copy' : '1080 × 1350',
      durationSec: kind === 'Reel' ? 30 + (i % 3) * 15 : undefined,
      language: i % 4 === 0 ? 'Tamil & English' : 'English',
      assignedToId: employees[2 + (i % 8)].id,
      dueDate: i % 7 === 0 ? daysAgoISO(1) : daysFromNowISO(1 + (i % 16)),
      currentVersion: i % 5 === 0 ? 2 : 1,
      revisionCount: i % 5 === 0 ? 1 : 0,
      revisionAllowance: 2,
      isOriginalDeliverable: true,
      isChargeableExtra: i === 46 || i === 47,
      priority: (['Medium', 'High', 'Low', 'Urgent'][i % 4]) as CreativeDeliverable['priority'],
      previewColor: previewColors[i % previewColors.length],
      caption: `Discover excellence with ${cli.businessName}. Fictional demonstration caption for ${kind.toLowerCase()} delivery.`,
      hashtags: `#${cli.city}Business #DigitalMarketingDemo #PoeageGrowthDesk`,
      scriptText: kind === 'Reel' ? '0-3s Hook → 3-18s Key Story → 18-30s Call to Action.' : undefined,
      reviewNotes: 'Maintain brand palette and readable headline spacing.',
      status: deliverableStatuses[i % deliverableStatuses.length],
      createdAt: daysAgoISO(15 - (i % 10)),
      updatedAt: now,
    };
  });

  const contentCalendar: ContentCalendarEntry[] = Array.from({ length: 40 }, (_, i) => {
    const del = creativeDeliverables[i % creativeDeliverables.length];
    const cli = clients.find((c) => c.id === del.clientId) ?? clients[0];
    const platform = ['Instagram', 'Facebook', 'YouTube', 'LinkedIn'][i % 4];
    const isApproved = del.status === 'Approved' || del.status === 'Completed';
    return {
      id: `cnt-${i + 1}`,
      ref: `POEAGE-CNT-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      campaignId: del.campaignId,
      deliverableId: del.id,
      title: `${del.title} (${platform})`,
      category: del.kind,
      platform,
      accountLabel: `@${cli.businessName.toLowerCase().replace(/[^a-z0-9]/g, '')}_demo`,
      plannedDate: i < 12 ? daysAgoISO(12 - i) : daysFromNowISO(i - 11),
      plannedTime: ['10:00', '12:30', '17:00', '19:30'][i % 4],
      assignedManagerId: employees[10 + (i % 4)].id,
      approvalStatus: isApproved ? 'Approved' : 'Pending',
      publishingStatus:
        i < 10
          ? 'Recorded Published — Demo'
          : isApproved
          ? 'Scheduled — Local Demo'
          : 'Awaiting Approval',
      captionSummary: del.caption.slice(0, 80),
      createdAt: now,
      updatedAt: now,
    };
  });

  const approvals: ApprovalRecord[] = creativeDeliverables.slice(0, 24).map((del, i) => ({
    id: `apr-${i + 1}`,
    ref: `POEAGE-APR-${String(i + 1).padStart(4, '0')}`,
    clientId: del.clientId,
    deliverableId: del.id,
    deliverableTitle: del.title,
    versionNumber: del.currentVersion,
    submittedDate: daysAgoISO(i % 8),
    dueDate: daysFromNowISO(2 + (i % 5)),
    assignedManagerId: employees[i % 4].id,
    feedback: i % 3 === 0 ? 'Looks crisp and aligned with brand kit.' : 'Pending client reviewer feedback.',
    status: i < 9 ? 'Awaiting Review' : i < 12 ? 'Changes Requested' : 'Recorded Approved',
    createdAt: now,
    updatedAt: now,
  }));

  const revisions: RevisionRequest[] = Array.from({ length: 12 }, (_, i) => {
    const del = creativeDeliverables[i * 2];
    return {
      id: `rev-${i + 1}`,
      ref: `POEAGE-REV-${String(i + 1).padStart(4, '0')}`,
      clientId: del.clientId,
      deliverableId: del.id,
      deliverableTitle: del.title,
      previousVersion: 1,
      revisionNumber: 1,
      requestedChanges: ['Increase logo size slightly & refine CTA button.', 'Update offer date and contrast on headline.', 'Trim opening hook to 2.5 seconds.'][i % 3],
      requestedDate: daysAgoISO(i % 6),
      dueDate: daysFromNowISO(1 + (i % 4)),
      assignedToId: del.assignedToId,
      isChargeable: i === 11,
      resolutionNotes: i < 5 ? 'In progress with designer.' : 'Revised version submitted.',
      status: (['Requested', 'Assigned', 'In Progress', 'Submitted for Review', 'Approved Record'][i % 5]) as RevisionRequest['status'],
      createdAt: now,
      updatedAt: now,
    };
  });

  // 13. Organic Social, SEO, Keywords, Website Analytics, Email Plans, Influencers
  const organicSocial: OrganicSocialSnapshot[] = [];
  for (let i = 0; i < 16; i++) {
    const cli = clients[i];
    for (const platform of ['Instagram', 'Facebook']) {
      organicSocial.push({
        id: `org-${i + 1}-${platform}`,
        clientId: cli.id,
        platform,
        accountLabel: `@${cli.businessName.toLowerCase().replace(/[^a-z0-9]/g, '')}_demo`,
        period: currentMonth,
        followersStart: 4200 + i * 650,
        followersEnd: 4200 + i * 650 + Math.floor(120 + rng() * 480),
        impressions: Math.floor(18000 + rng() * 42000),
        reach: Math.floor(11000 + rng() * 25000),
        likes: Math.floor(650 + rng() * 2400),
        comments: Math.floor(35 + rng() * 190),
        shares: Math.floor(40 + rng() * 280),
        saves: Math.floor(60 + rng() * 320),
        videoViews: Math.floor(5000 + rng() * 19000),
        linkClicks: Math.floor(140 + rng() * 520),
        postsCount: 12 + (i % 10),
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  const seoProjects: SEOProject[] = Array.from({ length: 12 }, (_, i) => {
    const cli = clients[i];
    return {
      id: `seo-${i + 1}`,
      clientId: cli.id,
      website: cli.website,
      objective: `Improve regional search visibility in ${cli.city}`,
      targetPages: 'Home, Services, Contact, City Landing Page',
      category: ['On-Page Review', 'Local SEO Activity', 'Content Optimization'][i % 3],
      assignedExecutiveId: employees[10 + (i % 3)].id,
      startDate: daysAgoISO(60),
      reviewFrequency: 'Monthly',
      tasksCompleted: 8 + (i % 6),
      tasksTotal: 15,
      status: 'Active',
      notes: 'Manual SEO activity tracker — no automated crawling.',
      createdAt: now,
      updatedAt: now,
    };
  });

  const keywords: KeywordRecord[] = Array.from({ length: 36 }, (_, i) => {
    const proj = seoProjects[i % seoProjects.length];
    const cli = clients.find((c) => c.id === proj.clientId) ?? clients[0];
    const prev = i % 9 === 0 ? null : 14 + (i % 20);
    const curr = i % 11 === 0 ? null : Math.max(2, (prev ?? 18) - Math.floor(rng() * 6));
    return {
      id: `kw-${i + 1}`,
      clientId: cli.id,
      seoProjectId: proj.id,
      keyword: `${cli.category.split(' ')[0].toLowerCase()} in ${cli.city.toLowerCase()} ${['best', 'top', 'near me'][i % 3]}`,
      targetPage: `/services-${(i % 4) + 1}`,
      location: cli.city,
      previousPosition: prev,
      currentPosition: curr,
      recordDate: today,
      illustrativeVolume: 300 + (i % 8) * 250,
      notes: 'Illustrative manually recorded keyword entry.',
      createdAt: now,
      updatedAt: now,
    };
  });

  const websiteAnalytics: WebsiteAnalyticsSnapshot[] = Array.from({ length: 16 }, (_, i) => ({
    id: `wa-${i + 1}`,
    clientId: clients[i].id,
    period: i % 2 === 0 ? currentMonth : prevMonth,
    sessions: 3200 + Math.floor(rng() * 8500),
    users: 2400 + Math.floor(rng() * 6200),
    pageViews: 8400 + Math.floor(rng() * 21000),
    formCompletions: 28 + Math.floor(rng() * 95),
    conversions: 12 + Math.floor(rng() * 48),
    attributedValuePaise: (45000 + Math.floor(rng() * 95000)) * 100,
    primarySource: ['Organic Search', 'Paid Social', 'Direct', 'Referral'][i % 4],
    createdAt: now,
    updatedAt: now,
  }));

  const emailPlans: EmailCampaignPlan[] = Array.from({ length: 12 }, (_, i) => {
    const cli = clients[i];
    return {
      id: `em-${i + 1}`,
      clientId: cli.id,
      title: `${cli.businessName} Monthly Newsletter #${i + 1}`,
      subject: `What's New This Month at ${cli.businessName}`,
      preheader: 'Handpicked updates, offers and seasonal highlights.',
      audienceDescription: 'Fictional opted-in customer list (demo only)',
      plannedSendDate: daysFromNowISO(2 + i * 2),
      cta: 'Explore Now',
      bodyDraft: 'Local email draft document only — no email delivery is performed.',
      assignedWriterId: employees[6].id,
      status: (['Draft', 'Internal Review', 'Client Review', 'Approved', 'Scheduled — Local Demo'][i % 5]) as EmailCampaignPlan['status'],
      createdAt: now,
      updatedAt: now,
    };
  });

  const influencers: InfluencerCollaboration[] = Array.from({ length: 12 }, (_, i) => {
    const cli = clients[i];
    return {
      id: `inf-${i + 1}`,
      creatorName: `Demo Creator ${['Aarav', 'Nila', 'Vihan', 'Tara', 'Kavin', 'Diya'][i % 6]} (${cli.city})`,
      clientId: cli.id,
      campaignId: campaigns[i].id,
      platform: ['Instagram', 'YouTube'][i % 2],
      category: ['Lifestyle', 'Food', 'Tech', 'Education', 'Fashion'][i % 5],
      deliverablesSummary: '1 Reel + 2 Stories (demo plan)',
      commercialFeePaise: (5000 + (i % 5) * 3500) * 100,
      plannedDate: daysFromNowISO(3 + i * 2),
      disclosureRequirement: 'Mandatory #PaidPartnership / Sponsorship Disclosure',
      status: (['Proposed', 'Negotiation', 'Approved Record', 'In Production', 'Completed'][i % 5]) as InfluencerCollaboration['status'],
      createdAt: now,
      updatedAt: now,
    };
  });

  // 14. Tasks (50), Resource Allocations (24), Timesheets (60), Attendance (40)
  const tasks: Task[] = Array.from({ length: 50 }, (_, i) => {
    const cli = clients[i % clients.length];
    return {
      id: `tsk-${i + 1}`,
      ref: `POEAGE-TSK-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      campaignId: campaigns[i % campaigns.length].id,
      deliverableId: creativeDeliverables[i % creativeDeliverables.length].id,
      title: `${['Design', 'Edit', 'Review', 'Schedule', 'Optimize', 'Report'][i % 6]}: ${cli.businessName.split(' ')[0]} deliverable #${i + 1}`,
      category: ['Graphic Design', 'Video Editing', 'Copywriting', 'Account Management', 'Advertising Performance Review', 'SEO'][i % 6],
      assignedToId: employees[i % employees.length].id,
      estimatedMinutes: [90, 120, 180, 240][i % 4],
      priority: (['Low', 'Medium', 'High', 'Urgent'][i % 4]) as Task['priority'],
      startDate: daysAgoISO(i % 7),
      dueDate: i % 8 === 0 ? daysAgoISO(1) : daysFromNowISO(1 + (i % 14)),
      status: (['To Do', 'In Progress', 'Internal Review', 'Client Review', 'Done', 'Blocked'][i % 6]) as Task['status'],
      description: 'Operational task synced with campaign & deliverable tracker.',
      createdAt: now,
      updatedAt: now,
    };
  });

  const resourceAllocations: ResourceAllocation[] = Array.from({ length: 24 }, (_, i) => ({
    id: `res-${i + 1}`,
    employeeId: employees[i % employees.length].id,
    clientId: clients[i % clients.length].id,
    campaignId: campaigns[i % campaigns.length].id,
    workCategory: ['Graphic Design', 'Video Editing', 'Account Management', 'Paid Media'][i % 4],
    plannedMinutes: (8 + (i % 5) * 4) * 60,
    startDate: daysAgoISO(2),
    endDate: daysFromNowISO(12),
    priority: (['Low', 'Medium', 'High'][i % 3]) as ResourceAllocation['priority'],
    createdAt: now,
    updatedAt: now,
  }));

  const timesheets: TimesheetEntry[] = Array.from({ length: 60 }, (_, i) => {
    const emp = employees[i % employees.length];
    return {
      id: `ts-${i + 1}`,
      employeeId: emp.id,
      clientId: clients[i % clients.length].id,
      campaignId: campaigns[i % campaigns.length].id,
      taskId: tasks[i % tasks.length].id,
      workDate: daysAgoISO(i % 18),
      durationMinutes: [60, 90, 120, 180, 240][i % 5],
      description: 'Creative & campaign execution work (demo log).',
      billable: i % 5 !== 0,
      hourlyCostSnapshotPaise: emp.hourlyCostPaise,
      status: i % 6 === 0 ? 'Submitted' : 'Approved',
      createdAt: now,
      updatedAt: now,
    };
  });

  const attendance: AttendanceRecord[] = Array.from({ length: 40 }, (_, i) => ({
    id: `att-${i + 1}`,
    employeeId: employees[i % employees.length].id,
    date: daysAgoISO(Math.floor(i / 20)),
    checkIn: '09:30',
    checkOut: i % 9 === 0 ? '14:00' : '18:30',
    recordedMinutes: i % 9 === 0 ? 270 : 540,
    status: i % 15 === 0 ? 'Leave' : i % 7 === 0 ? 'Work From Home' : i % 9 === 0 ? 'Half Day' : 'Present',
    createdAt: now,
    updatedAt: now,
  }));

  // 15. Client Reports (12) & Support Requests (12)
  const clientReports: ClientReport[] = Array.from({ length: 12 }, (_, i) => {
    const cli = clients[i];
    return {
      id: `rpt-${i + 1}`,
      ref: `POEAGE-RPT-${String(i + 1).padStart(4, '0')}`,
      clientId: cli.id,
      title: `${cli.businessName} — Monthly Marketing Report (${prevMonth})`,
      period: prevMonth,
      sections: ['Executive Summary', 'Campaign Performance', 'Deliverables Delivered', 'Budget Utilization', 'Next Month Plan'],
      executiveSummary: `Steady demonstration performance recorded for ${cli.businessName} across planned organic and paid channels.`,
      observations: 'Short-form video creatives showed healthy engagement in regional placements.',
      recommendations: 'Maintain consistent weekly posting cadence and test revised ad headlines.',
      nextMonthPlan: 'Launch seasonal campaign briefs and refresh retargeting creatives.',
      snapshotMetrics: {
        impressions: 120000 + i * 18500,
        clicks: 2400 + i * 320,
        leads: 64 + i * 9,
        conversions: 14 + i * 2,
        adSpendPaise: (18000 + i * 2500) * 100,
        deliverablesCompleted: 22 + (i % 10),
      },
      status: i < 8 ? 'Generated — Demo' : 'Draft',
      createdAt: daysAgoISO(5 + i),
      updatedAt: now,
    };
  });

  const clientSupportRequests: ClientSupportRequest[] = Array.from({ length: 12 }, (_, i) => ({
    id: `sup-${i + 1}`,
    clientId: clients[i].id,
    campaignId: campaigns[i].id,
    category: (['Creative Request', 'Content Correction', 'Reporting Request', 'Billing Enquiry', 'Campaign Concern'][i % 5]) as ClientSupportRequest['category'],
    description: `Client requested update regarding upcoming ${clients[i].businessName} deliverable.`,
    priority: (['Low', 'Medium', 'High', 'Urgent'][i % 4]) as ClientSupportRequest['priority'],
    assignedManagerId: employees[i % 4].id,
    dueDate: daysFromNowISO(1 + (i % 6)),
    resolutionNotes: i > 7 ? 'Resolved and communicated in demo record.' : 'Assigned to team.',
    status: i > 7 ? 'Resolved' : i % 2 === 0 ? 'Open' : 'In Progress',
    createdAt: daysAgoISO(i % 7),
    updatedAt: now,
  }));

  // 16. Vendors (10), Agency Expenses (24), Vendor Payments (12)
  const vendors: Vendor[] = Array.from({ length: 10 }, (_, i) => ({
    id: `vnd-${i + 1}`,
    name: `${['PixelCraft', 'FrameForge', 'CloudSuite', 'LightHouse', 'StudioNine'][i % 5]} ${['Productions', 'Freelance', 'Media', 'Tools', 'Print'][i % 5]} ${i + 1}`,
    category: ['Freelance Designer', 'Video Production', 'Photography', 'Software Subscription', 'Influencer Collaborator'][i % 5],
    contactPerson: `${FIRST_NAMES[i]} ${LAST_NAMES[i]}`,
    phone: `+91 94430 00${String(i + 10).slice(-2)}`,
    email: `vendor${i + 1}@example.com`,
    paymentTermsDays: 15,
    taxReference: `GSTIN-VND-33BB${String(i + 100)}Z1`,
    status: 'Active',
    notes: 'Fictional agency vendor.',
    createdAt: now,
    updatedAt: now,
  }));

  const agencyExpenses: AgencyExpense[] = Array.from({ length: 24 }, (_, i) => ({
    id: `aex-${i + 1}`,
    ref: `POEAGE-AEX-${String(i + 1).padStart(4, '0')}`,
    date: daysAgoISO(i % 28),
    category: ['Freelance Designer', 'Freelance Video Editor', 'Software Subscription', 'Photography', 'Office Rent', 'Utilities'][i % 6],
    vendorId: vendors[i % vendors.length].id,
    clientId: i < 16 ? clients[i % clients.length].id : undefined,
    campaignId: i < 12 ? campaigns[i % campaigns.length].id : undefined,
    amountPaise: (1800 + (i % 7) * 1500) * 100,
    description: 'Agency operational / production expense (demo).',
    paymentMethod: i % 2 === 0 ? 'Bank Transfer (Demo)' : 'UPI (Demo)',
    status: i === 23 ? 'Draft' : 'Posted',
    createdAt: now,
    updatedAt: now,
  }));

  const vendorPayments: VendorPayment[] = Array.from({ length: 12 }, (_, i) => ({
    id: `vp-${i + 1}`,
    vendorId: vendors[i % vendors.length].id,
    expenseId: agencyExpenses[i].id,
    paymentDate: daysAgoISO(i % 15),
    amountPaise: agencyExpenses[i].amountPaise,
    method: 'Bank Transfer (Demo)',
    reference: `VND-PAY-${100 + i}`,
    notes: 'Demo vendor settlement.',
    createdAt: now,
    updatedAt: now,
  }));

  // 17. Invoices (32) & Client Payments (34)
  const invoices: Invoice[] = [];
  const clientPayments: ClientPayment[] = [];
  for (let i = 0; i < 24; i++) {
    const cli = clients[i];
    const agr = serviceAgreements[i];
    const items = [{ description: `${agr.packageSnapshot.name} — Monthly Retainer (${currentMonth})`, qty: 1, unitPricePaise: agr.agencyFeePaise }];
    const totals = calculateInvoiceTotals(items, 0, 18, 0);
    const invId = `inv-${i + 1}`;
    let allocated = 0;
    let status: Invoice['status'] = 'Unpaid';
    const dueDate = i < 6 ? daysAgoISO(12 - i) : daysFromNowISO(10 + (i % 12));

    if (i >= 6 && i < 18) {
      allocated = totals.totalPaise;
      status = 'Paid';
    } else if (i >= 18 && i < 22) {
      allocated = Math.round(totals.totalPaise * 0.5);
      status = 'Partially Paid';
    } else if (i < 6) {
      status = 'Overdue';
    }

    invoices.push({
      id: invId,
      ref: `POEAGE-INV-${String(i + 1).padStart(4, '0')}`,
      billingPeriodKey: buildBillingPeriodKey(cli.id, agr.id, currentMonth),
      clientId: cli.id,
      agreementId: agr.id,
      billingPeriod: currentMonth,
      invoiceDate: daysAgoISO(18),
      dueDate,
      items,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: 0,
      taxPercent: 18,
      taxPaise: totals.taxPaise,
      reimbursableAdSpendPaise: 0,
      totalPaise: totals.totalPaise,
      allocatedPaidPaise: allocated,
      status,
      notes: 'Agency service fee invoice — separate from client-funded media spend.',
      createdAt: daysAgoISO(18),
      updatedAt: now,
    });

    if (allocated > 0) {
      clientPayments.push({
        id: `pay-${clientPayments.length + 1}`,
        ref: `POEAGE-PAY-${String(clientPayments.length + 1).padStart(4, '0')}`,
        clientId: cli.id,
        paymentDate: daysAgoISO(i % 10),
        amountPaise: allocated,
        method: i % 2 === 0 ? 'Bank Transfer (Demo)' : 'UPI (Demo)',
        invoiceId: invId,
        isAdFundDeposit: false,
        transactionRef: `DEMO-UTR-${2000 + i}`,
        notes: 'Demo agency fee collection.',
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Add 6 separate Client Ad Fund Deposits (never counted as agency revenue)
  for (let i = 0; i < 6; i++) {
    clientPayments.push({
      id: `pay-ad-${i + 1}`,
      ref: `POEAGE-PAY-${String(clientPayments.length + 1).padStart(4, '0')}`,
      clientId: clients[i].id,
      paymentDate: daysAgoISO(5 + i),
      amountPaise: (15000 + i * 5000) * 100,
      method: 'Bank Transfer (Demo)',
      isAdFundDeposit: true,
      transactionRef: `DEMO-ADFUND-${300 + i}`,
      notes: 'Client advertising fund deposit (excluded from agency service revenue).',
      createdAt: now,
      updatedAt: now,
    });
  }

  // 18. Notifications (10)
  const notifications: AppNotification[] = [
    { id: 'ntf-1', dedupeKey: 'apr-pending', category: 'Approvals', title: '9 Creative Approvals Pending', message: 'Client reviewers have pending demo creative submissions awaiting review.', linkPath: '/approvals', severity: 'warning', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-2', dedupeKey: 'inv-overdue', category: 'Finance', title: '6 Invoices Overdue', message: 'Outstanding agency retainer invoices require collection follow-up.', linkPath: '/collections', severity: 'critical', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-3', dedupeKey: 'ren-soon', category: 'Renewals', title: 'Upcoming Agreement Renewals', message: 'Several service agreements expire within the next 30 days.', linkPath: '/renewals', severity: 'warning', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-4', dedupeKey: 'rev-open', category: 'Approvals', title: 'Revision Requests Active', message: 'Design and video teams have open revision requests to finalize.', linkPath: '/revisions', severity: 'info', read: false, dismissed: false, createdAt: now, updatedAt: now },
    { id: 'ntf-5', dedupeKey: 'pace-check', category: 'Budget', title: 'Weekly Budget Pacing Check', message: 'Review recorded campaign spend vs approved budgets.', linkPath: '/budget-pacing', severity: 'info', read: false, dismissed: false, createdAt: now, updatedAt: now },
  ];

  // 19. Activity Logs
  const activityLogs: ActivityLog[] = [
    { id: 'act-1', timestamp: now, createdAt: now, updatedAt: now, actorName: 'Demo Administrator', actorRole: 'Administrator', module: 'System', recordRef: 'POEAGE-SEED', action: 'Initialized', description: 'Populated interconnected demonstration dataset for Poeage GrowthDesk.' },
    { id: 'act-2', timestamp: daysAgoISO(1), createdAt: now, updatedAt: now, actorName: 'Karthik Subramanian', actorRole: 'Account Manager', module: 'Approvals', recordRef: 'POEAGE-APR-0001', action: 'Submitted', description: 'Submitted creative version v1 for demo client review.' },
    { id: 'act-3', timestamp: daysAgoISO(2), createdAt: now, updatedAt: now, actorName: 'Priya Natarajan', actorRole: 'Finance Executive', module: 'Invoices', recordRef: 'POEAGE-INV-0007', action: 'Paid', description: 'Recorded demo full payment allocation against retainer invoice.' },
  ];

  // Persist atomically in IndexedDB
  await db.transaction(
    'rw',
    [
      db.branches, db.departments, db.employees, db.clients, db.clientContacts, db.brandProfiles,
      db.leads, db.servicePackages, db.proposals, db.serviceAgreements, db.marketingBriefs,
      db.marketingStrategies, db.campaigns, db.audiencePlans, db.adGroups, db.advertisements,
      db.performanceSnapshots, db.campaignExperiments, db.campaignLeadRecords, db.conversionEvents,
      db.contentIdeas, db.creativeBriefs, db.creativeDeliverables, db.contentCalendar, db.approvals,
      db.revisions, db.organicSocial, db.seoProjects, db.keywords, db.websiteAnalytics, db.emailPlans,
      db.influencers, db.tasks, db.resourceAllocations, db.timesheets, db.attendance,
      db.monthlyDeliverablePeriods, db.clientReports, db.clientSupportRequests, db.adSpendLedger,
      db.invoices, db.clientPayments, db.agencyExpenses, db.vendors, db.vendorPayments,
      db.notifications, db.activityLogs, db.sequences, db.settings,
    ],
    async () => {
      if (force) {
        await Promise.all(db.tables.map((t) => t.clear()));
      }
      await db.branches.bulkPut(branches);
      await db.departments.bulkPut(departments);
      await db.employees.bulkPut(employees);
      await db.clients.bulkPut(clients);
      await db.clientContacts.bulkPut(clientContacts);
      await db.brandProfiles.bulkPut(brandProfiles);
      await db.leads.bulkPut(leads);
      await db.servicePackages.bulkPut(servicePackages);
      await db.proposals.bulkPut(proposals);
      await db.serviceAgreements.bulkPut(serviceAgreements);
      await db.marketingBriefs.bulkPut(marketingBriefs);
      await db.marketingStrategies.bulkPut(marketingStrategies);
      await db.campaigns.bulkPut(campaigns);
      await db.audiencePlans.bulkPut(audiencePlans);
      await db.adGroups.bulkPut(adGroups);
      await db.advertisements.bulkPut(advertisements);
      await db.performanceSnapshots.bulkPut(performanceSnapshots);
      await db.campaignExperiments.bulkPut(campaignExperiments);
      await db.campaignLeadRecords.bulkPut(campaignLeadRecords);
      await db.conversionEvents.bulkPut(conversionEvents);
      await db.contentIdeas.bulkPut(contentIdeas);
      await db.creativeBriefs.bulkPut(creativeBriefs);
      await db.creativeDeliverables.bulkPut(creativeDeliverables);
      await db.contentCalendar.bulkPut(contentCalendar);
      await db.approvals.bulkPut(approvals);
      await db.revisions.bulkPut(revisions);
      await db.organicSocial.bulkPut(organicSocial);
      await db.seoProjects.bulkPut(seoProjects);
      await db.keywords.bulkPut(keywords);
      await db.websiteAnalytics.bulkPut(websiteAnalytics);
      await db.emailPlans.bulkPut(emailPlans);
      await db.influencers.bulkPut(influencers);
      await db.tasks.bulkPut(tasks);
      await db.resourceAllocations.bulkPut(resourceAllocations);
      await db.timesheets.bulkPut(timesheets);
      await db.attendance.bulkPut(attendance);
      await db.monthlyDeliverablePeriods.bulkPut(monthlyDeliverablePeriods);
      await db.clientReports.bulkPut(clientReports);
      await db.clientSupportRequests.bulkPut(clientSupportRequests);
      await db.adSpendLedger.bulkPut(adSpendLedger);
      await db.invoices.bulkPut(invoices);
      await db.clientPayments.bulkPut(clientPayments);
      await db.agencyExpenses.bulkPut(agencyExpenses);
      await db.vendors.bulkPut(vendors);
      await db.vendorPayments.bulkPut(vendorPayments);
      await db.notifications.bulkPut(notifications);
      await db.activityLogs.bulkPut(activityLogs);

      await db.sequences.bulkPut([
        { prefix: 'LD', nextValue: leads.length + 1 },
        { prefix: 'CLI', nextValue: clients.length + 1 },
        { prefix: 'PRP', nextValue: proposals.length + 1 },
        { prefix: 'AGR', nextValue: serviceAgreements.length + 1 },
        { prefix: 'CB', nextValue: marketingBriefs.length + 1 },
        { prefix: 'CAM', nextValue: campaigns.length + 1 },
        { prefix: 'IDEA', nextValue: contentIdeas.length + 1 },
        { prefix: 'CRB', nextValue: creativeBriefs.length + 1 },
        { prefix: 'CRT', nextValue: creativeDeliverables.length + 1 },
        { prefix: 'CNT', nextValue: contentCalendar.length + 1 },
        { prefix: 'APR', nextValue: approvals.length + 1 },
        { prefix: 'REV', nextValue: revisions.length + 1 },
        { prefix: 'AD', nextValue: advertisements.length + 1 },
        { prefix: 'EXP', nextValue: campaignExperiments.length + 1 },
        { prefix: 'RPT', nextValue: clientReports.length + 1 },
        { prefix: 'EMP', nextValue: employees.length + 1 },
        { prefix: 'TSK', nextValue: tasks.length + 1 },
        { prefix: 'INV', nextValue: invoices.length + 1 },
        { prefix: 'PAY', nextValue: clientPayments.length + 1 },
        { prefix: 'AEX', nextValue: agencyExpenses.length + 1 },
      ]);

      await db.settings.put({ key: 'app', value: DEFAULT_SETTINGS });
    },
  );
}
