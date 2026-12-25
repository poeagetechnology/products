import { addDays, format, subDays, parseISO } from 'date-fns'
import { db } from '@/database/db'
import { todayISO, maskPhone, toPaise } from '@/utils/format'
import type {
  Branch,
  Studio,
  DemoUser,
  SubscriptionPlan,
  YogaClass,
  Instructor,
  StaffMember,
  Student,
  StudentGroup,
  Enquiry,
  TrialRegistration,
  Batch,
  ClassOccurrence,
  Subscription,
  SubscriptionRenewal,
  SubscriptionFreeze,
  SubscriptionChange,
  ClassCreditTransaction,
  ClassReservation,
  WaitingListEntry,
  ClassAttendance,
  MakeupEntitlement,
  PrivateSessionPackage,
  PrivateSession,
  CorporateClient,
  CorporateProgram,
  Workshop,
  WorkshopRegistration,
  RetreatProgram,
  InstructorSubstitution,
  StaffAttendance,
  LeaveRequest,
  InstructorCompensation,
  StaffPayment,
  Equipment,
  ResourceAllocation,
  CleaningTask,
  MaintenanceRecord,
  Invoice,
  StudentPayment,
  RefundRecord,
  Offer,
  CashClosing,
  Expense,
  Product,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  StockTransfer,
  SupplierBill,
  SupplierPayment,
  AppNotification,
  StudentFollowUp,
  Referral,
  StudioDocument,
  ActivityLog,
  AppSettings,
} from '@/types/models'

const FIRST_NAMES = [
  'Meena', 'Arun', 'Priya', 'Kavitha', 'Suresh', 'Janani', 'Lakshmi', 'Deepa', 'Nandhini', 'Karthik',
  'Anitha', 'Sriram', 'Meenakshi', 'Keerthana', 'Ravi', 'Harini', 'Vikram', 'Divya', 'Santhosh', 'Revathi',
  'Prakash', 'Sowmya', 'Balaji', 'Shanthi', 'Ganesh', 'Gayathri', 'Naveen', 'Aishwarya', 'Dinesh', 'Valli',
  'Senthil', 'Bharathi', 'Ramesh', 'Padma', 'Manoj', 'Preethi', 'Sathish', 'Vidya', 'Ashok', 'Chitra',
]
const LAST_NAMES = [
  'Raman', 'Selvam', 'Kumar', 'Rajan', 'Mohan', 'Anand', 'Prakash', 'Murugan', 'Velu', 'Ramesh',
  'Natarajan', 'Krishnan', 'Subramanian', 'Sundaram', 'Venkatesh', 'Balasubramanian', 'Shankar', 'Srinivasan',
  'Gopal', 'Palani',
]

function pick<T>(arr: readonly T[], idx: number): T {
  return arr[Math.abs(idx) % arr.length]
}

function pad(n: number, len = 4): string {
  return String(n).padStart(len, '0')
}

function relDate(base: string, offsetDays: number): string {
  return format(addDays(parseISO(base), offsetDays), 'yyyy-MM-dd')
}

export async function ensureDatabaseSeeded(force = false): Promise<boolean> {
  const existingCount = await db.branches.count()
  if (existingCount > 0 && !force) return false

  if (force) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear()
      }
    })
  }

  const today = todayISO()
  const nowISO = new Date().toISOString()
  const year = new Date().getFullYear()
  const sysUser = 'System Seed'

  // 1. Branches (5)
  const branches: Branch[] = [
    { id: 'brn-erode', ref: 'BRN-0001', name: 'Poeage Yoga Studio – Erode', city: 'Erode', address: '42 Perundurai Road, Erode, TN 638011', phone: maskPhone(1001), email: 'erode@poeageyoga.example.com', managerName: 'Senthil Natarajan', openingHours: '05:30 AM – 08:30 PM', status: 'Active', createdAt: nowISO },
    { id: 'brn-cbe', ref: 'BRN-0002', name: 'Poeage Yoga Studio – Coimbatore', city: 'Coimbatore', address: '18 Race Course Road, Coimbatore, TN 641018', phone: maskPhone(1002), email: 'coimbatore@poeageyoga.example.com', managerName: 'Revathi Gopal', openingHours: '05:30 AM – 09:00 PM', status: 'Active', createdAt: nowISO },
    { id: 'brn-salem', ref: 'BRN-0003', name: 'Poeage Yoga Studio – Salem', city: 'Salem', address: '105 Five Roads, Salem, TN 636004', phone: maskPhone(1003), email: 'salem@poeageyoga.example.com', managerName: 'Prakash Sundaram', openingHours: '06:00 AM – 08:00 PM', status: 'Active', createdAt: nowISO },
    { id: 'brn-tiruppur', ref: 'BRN-0004', name: 'Poeage Yoga Studio – Tiruppur', city: 'Tiruppur', address: '72 Avinashi Road, Tiruppur, TN 641602', phone: maskPhone(1004), email: 'tiruppur@poeageyoga.example.com', managerName: 'Bharathi Rajan', openingHours: '05:30 AM – 08:30 PM', status: 'Active', createdAt: nowISO },
    { id: 'brn-chennai', ref: 'BRN-0005', name: 'Poeage Yoga Studio – Chennai', city: 'Chennai', address: '29 Adyar Gandhi Nagar, Chennai, TN 600020', phone: maskPhone(1005), email: 'chennai@poeageyoga.example.com', managerName: 'Divya Krishnan', openingHours: '05:30 AM – 09:00 PM', status: 'Active', createdAt: nowISO },
  ]

  // 2. Studios (10)
  const studios: Studio[] = branches.flatMap((b, bi) => [
    {
      id: `std-${b.id}-1`,
      ref: `STD-${pad(bi * 2 + 1)}`,
      branchId: b.id,
      name: `${b.city} Main Practice Hall`,
      type: 'Main Yoga Hall' as const,
      capacity: 24,
      facilities: ['Bamboo Flooring', 'Natural Ventilation', 'Mat Storage', 'Sound System'],
      accessibility: ['Ground Floor Access', 'Support Chairs'],
      status: 'Active' as const,
      createdAt: nowISO,
    },
    {
      id: `std-${b.id}-2`,
      ref: `STD-${pad(bi * 2 + 2)}`,
      branchId: b.id,
      name: `${b.city} Quiet Meditation Room`,
      type: (bi % 2 === 0 ? 'Meditation Room' : 'Private Practice Room') as Studio['type'],
      capacity: bi % 2 === 0 ? 16 : 6,
      facilities: ['Cushion Rack', 'Warm Lighting', 'Bolster Shelf'],
      accessibility: ['Step-Free Entry'],
      status: 'Active' as const,
      createdAt: nowISO,
    },
  ])

  // 3. Demo Users (12)
  const demoUsers: DemoUser[] = [
    { id: 'usr-1', name: 'Arun Selvam (Demo)', role: 'Super Administrator', roleKey: 'super_admin', branchId: 'brn-erode', email: 'admin@poeageyoga.example.com', avatarInitials: 'AS' },
    { id: 'usr-2', name: 'Lakshmi Prakash (Demo)', role: 'Yoga Centre Owner', roleKey: 'owner', branchId: 'brn-erode', email: 'owner@poeageyoga.example.com', avatarInitials: 'LP' },
    { id: 'usr-3', name: 'Senthil Natarajan (Demo)', role: 'Studio Manager', roleKey: 'studio_manager', branchId: 'brn-erode', email: 'manager@poeageyoga.example.com', avatarInitials: 'SN' },
    { id: 'usr-4', name: 'Priya Kumar (Demo)', role: 'Receptionist', roleKey: 'receptionist', branchId: 'brn-erode', email: 'reception@poeageyoga.example.com', avatarInitials: 'PK' },
    { id: 'usr-5', name: 'Anitha Raman (Demo)', role: 'Yoga Instructor', roleKey: 'instructor', branchId: 'brn-erode', email: 'anitha@poeageyoga.example.com', avatarInitials: 'AR', linkedInstructorId: 'ins-1' },
    { id: 'usr-6', name: 'Keerthana Prakash (Demo)', role: 'Program Coordinator', roleKey: 'program_coordinator', branchId: 'brn-cbe', email: 'programs@poeageyoga.example.com', avatarInitials: 'KP' },
    { id: 'usr-7', name: 'Janani Anand (Demo)', role: 'Membership Executive', roleKey: 'membership_executive', branchId: 'brn-erode', email: 'membership@poeageyoga.example.com', avatarInitials: 'JA' },
    { id: 'usr-8', name: 'Suresh Mohan (Demo)', role: 'Accountant', roleKey: 'accountant', branchId: 'brn-erode', email: 'accounts@poeageyoga.example.com', avatarInitials: 'SM' },
    { id: 'usr-9', name: 'Balaji Velu (Demo)', role: 'Studio Assistant', roleKey: 'studio_assistant', branchId: 'brn-erode', email: 'assistant@poeageyoga.example.com', avatarInitials: 'BV' },
    { id: 'usr-10', name: 'Meena Raman (Demo)', role: 'Demo Student', roleKey: 'demo_student', branchId: 'brn-erode', email: 'meena.student@poeageyoga.example.com', avatarInitials: 'MR', linkedStudentId: 'stu-1' },
    { id: 'usr-11', name: 'Revathi Gopal (Demo)', role: 'Studio Manager', roleKey: 'studio_manager', branchId: 'brn-cbe', email: 'revathi@poeageyoga.example.com', avatarInitials: 'RG' },
    { id: 'usr-12', name: 'Divya Krishnan (Demo)', role: 'Studio Manager', roleKey: 'studio_manager', branchId: 'brn-chennai', email: 'divya@poeageyoga.example.com', avatarInitials: 'DK' },
  ]

  // 4. Subscription Plans (10)
  const subscriptionPlans: SubscriptionPlan[] = [
    {
      id: 'pln-1', ref: 'PLN-0001', name: 'Drop-In Class Pass', code: 'DROP-1',
      description: 'Single eligible group yoga or meditation class pass (fictional demo rate).',
      category: 'Class Pass', model: 'drop_in', durationValue: 7, durationUnit: 'days',
      pricePaise: toPaise(250), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'Guided Meditation'],
      classCredits: 1, creditRefreshFrequency: 'once', maxConcurrentReservations: 1,
      makeupAllowance: 0, freezeEligible: false, maxFreezeDays: 0, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Purchase a new pass anytime.',
      cancellationPolicy: 'Non-refundable once redeemed.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-2', ref: 'PLN-0002', name: 'Monthly Yoga Membership', code: 'MON-FIX',
      description: 'One-month fixed-batch enrollment with structured recurring schedule (demo).',
      category: 'Recurring Membership', model: 'fixed_batch', durationValue: 1, durationUnit: 'months',
      pricePaise: toPaise(1200), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'General Vinyasa-Inspired Classes'],
      classCredits: 0, creditRefreshFrequency: 'none', maxConcurrentReservations: 2,
      makeupAllowance: 2, freezeEligible: false, maxFreezeDays: 0, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Standard monthly renewal before expiry.',
      cancellationPolicy: 'Review required for mid-term changes.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-3', ref: 'PLN-0003', name: 'Flexible Monthly Membership', code: 'MON-FLX-12',
      description: 'Twelve eligible group class credits valid for one month across branches (demo).',
      category: 'Flexible Credits', model: 'credit_based', durationValue: 1, durationUnit: 'months',
      pricePaise: toPaise(1800), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'General Vinyasa-Inspired Classes', 'Gentle Yoga', 'Restorative Yoga', 'Guided Meditation'],
      classCredits: 12, creditRefreshFrequency: 'monthly', maxConcurrentReservations: 4,
      makeupAllowance: 1, freezeEligible: false, maxFreezeDays: 0, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Unused credits expire at term end.',
      cancellationPolicy: 'No automatic cash refund for unused credits.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-4', ref: 'PLN-0004', name: 'Quarterly Yoga Plan', code: 'QTR-STD',
      description: 'Three-month recurring group class membership with make-up allowance (demo).',
      category: 'Recurring Membership', model: 'fixed_batch', durationValue: 3, durationUnit: 'months',
      pricePaise: toPaise(3200), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'General Mobility', 'Restorative Yoga'],
      classCredits: 0, creditRefreshFrequency: 'none', maxConcurrentReservations: 3,
      makeupAllowance: 4, freezeEligible: true, maxFreezeDays: 10, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Eligible for renewal loyalty discount.',
      cancellationPolicy: 'Prorated review on approved requests.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-5', ref: 'PLN-0005', name: 'Half-Yearly Wellness Membership', code: 'HYR-WEL',
      description: 'Six-month eligible classes with defined freeze allowance (demo).',
      category: 'Recurring Membership', model: 'unlimited', durationValue: 6, durationUnit: 'months',
      pricePaise: toPaise(5999), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'General Vinyasa-Inspired Classes', 'Gentle Yoga', 'Restorative Yoga', 'Guided Meditation'],
      classCredits: 0, creditRefreshFrequency: 'none', maxConcurrentReservations: 5,
      makeupAllowance: 6, freezeEligible: true, maxFreezeDays: 21, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Renew within 7 days to preserve tier.',
      cancellationPolicy: 'Controlled local review required.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-6', ref: 'PLN-0006', name: 'Annual Yoga Membership', code: 'ANN-ALL',
      description: 'Twelve-month full studio recurring class access with freeze benefits (demo).',
      category: 'Recurring Membership', model: 'unlimited', durationValue: 1, durationUnit: 'years',
      pricePaise: toPaise(10999), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'General Vinyasa-Inspired Classes', 'Gentle Yoga', 'General Mobility', 'Restorative Yoga', 'Guided Meditation', 'General Relaxation'],
      classCredits: 0, creditRefreshFrequency: 'none', maxConcurrentReservations: 6,
      makeupAllowance: 12, freezeEligible: true, maxFreezeDays: 45, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Annual renewal reminder 30 days prior.',
      cancellationPolicy: 'Controlled local review required.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-7', ref: 'PLN-0007', name: 'Meditation Membership', code: 'MED-8',
      description: 'Eight eligible guided meditation and relaxation sessions per month (demo).',
      category: 'Meditation', model: 'credit_based', durationValue: 1, durationUnit: 'months',
      pricePaise: toPaise(1000), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Guided Meditation', 'General Relaxation'],
      classCredits: 8, creditRefreshFrequency: 'monthly', maxConcurrentReservations: 3,
      makeupAllowance: 1, freezeEligible: false, maxFreezeDays: 0, familyLimit: 1,
      carryForwardCredits: false, renewalPolicy: 'Monthly refresh.',
      cancellationPolicy: 'Non-transferable.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-8', ref: 'PLN-0008', name: 'Family Yoga Subscription', code: 'FAM-ANN',
      description: 'Annual shared subscription for up to 4 authorized family participants (demo).',
      category: 'Family Plan', model: 'family', durationValue: 1, durationUnit: 'years',
      pricePaise: toPaise(18000), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'Family Yoga', 'Guided Meditation'],
      classCredits: 240, creditRefreshFrequency: 'once', maxConcurrentReservations: 8,
      makeupAllowance: 12, freezeEligible: true, maxFreezeDays: 30, familyLimit: 4,
      carryForwardCredits: false, renewalPolicy: 'Family coordinator approves renewal.',
      cancellationPolicy: 'Shared credit balance preserved on record.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-9', ref: 'PLN-0009', name: '10-Class Flexible Pass', code: 'PASS-10',
      description: 'Ten flexible group class credits valid for 60 days (demo).',
      category: 'Class Pass', model: 'credit_based', durationValue: 60, durationUnit: 'days',
      pricePaise: toPaise(2100), taxRatePercent: 5, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Beginner Yoga', 'Hatha Yoga', 'Gentle Yoga', 'Restorative Yoga', 'Guided Meditation'],
      classCredits: 10, creditRefreshFrequency: 'once', maxConcurrentReservations: 3,
      makeupAllowance: 1, freezeEligible: false, maxFreezeDays: 0, familyLimit: 1,
      carryForwardCredits: true, renewalPolicy: 'Up to 2 credits eligible on renewal.',
      cancellationPolicy: 'Valid for 60 days from activation.', status: 'Active', createdAt: nowISO,
    },
    {
      id: 'pln-10', ref: 'PLN-0010', name: 'Corporate Group Plan', code: 'CORP-QTR',
      description: 'Quarterly workplace yoga access for authorized corporate participants (demo).',
      category: 'Corporate', model: 'corporate', durationValue: 3, durationUnit: 'months',
      pricePaise: toPaise(15000), taxRatePercent: 18, eligibleBranchIds: branches.map(b => b.id),
      eligibleClassCategories: ['Workplace Yoga', 'Gentle Yoga', 'Guided Meditation'],
      classCredits: 60, creditRefreshFrequency: 'once', maxConcurrentReservations: 10,
      makeupAllowance: 4, freezeEligible: false, maxFreezeDays: 0, familyLimit: 15,
      carryForwardCredits: false, renewalPolicy: 'B2B agreement renewal.',
      cancellationPolicy: 'Per fictional corporate terms.', status: 'Active', createdAt: nowISO,
    },
  ]

  // 5. Yoga Class Catalogue (14)
  const classDefs = [
    ['Beginner Yoga', 'Beginner', 60, 'Beginner Class Facilitation', 250],
    ['Hatha Yoga', 'General', 60, 'General Hatha Class', 250],
    ['General Vinyasa-Inspired Classes', 'General', 60, 'General Mobility Class', 300],
    ['Gentle Yoga', 'Gentle', 60, 'Gentle Class Facilitation', 250],
    ['General Mobility', 'All Levels', 45, 'General Mobility Class', 250],
    ['Chair-Based Movement', 'Gentle', 45, 'Chair-Based Class Facilitation', 200],
    ['Restorative Yoga', 'All Levels', 60, 'Gentle Class Facilitation', 300],
    ['Guided Meditation', 'All Levels', 45, 'Meditation Facilitation', 200],
    ['General Relaxation', 'All Levels', 45, 'Meditation Facilitation', 200],
    ['Family Yoga', 'All Levels', 60, 'Beginner Class Facilitation', 400],
    ['Senior-Friendly General Movement', 'Gentle', 45, 'Chair-Based Class Facilitation', 200],
    ['Workplace Yoga', 'All Levels', 45, 'Corporate Group Instruction', 350],
    ['Private Yoga', 'All Levels', 60, 'Private Instruction', 700],
    ['Weekend Community Practice', 'All Levels', 75, 'Workshop Facilitation', 250],
  ] as const

  const yogaClasses: YogaClass[] = classDefs.map((d, i) => ({
    id: `cls-${i + 1}`,
    ref: `CAT-${pad(i + 1)}`,
    name: d[0],
    category: d[0],
    description: `Structured ${d[0].toLowerCase()} demonstration session conducted in a calm studio setting.`,
    experienceLevel: d[1],
    durationMinutes: d[2],
    prepMinutes: 10,
    cleaningMinutes: 15,
    requiredSkill: d[3],
    requiredStudioType: d[0].includes('Meditation') || d[0].includes('Relaxation') ? 'Meditation Room' : 'Main Yoga Hall',
    defaultCapacity: d[0] === 'Private Yoga' ? 2 : 20,
    creditCost: 1,
    dropInPricePaise: toPaise(d[4]),
    eligibleBranchIds: branches.map(b => b.id),
    status: 'Active',
  }))

  // 6. Instructors (22)
  const leadInstructors = [
    ['Anitha Raman', 'Lead Yoga Instructor', 'Full-Time'],
    ['Sriram Kumar', 'General Yoga Instructor', 'Full-Time'],
    ['Meenakshi Selvan', 'Meditation Facilitator', 'Full-Time'],
    ['Keerthana Prakash', 'Beginner Class Instructor', 'Full-Time'],
    ['Ravi Anand', 'Corporate Yoga Instructor', 'Full-Time'],
    ['Harini Mohan', 'Private Session Instructor', 'Part-Time'],
  ] as const

  const instructors: Instructor[] = Array.from({ length: 22 }, (_, i) => {
    const branch = pick(branches, i)
    const preset = leadInstructors[i]
    const name = preset ? preset[0] : `${pick(FIRST_NAMES, i + 7)} ${pick(LAST_NAMES, i + 3)}`
    const category = preset
      ? preset[1]
      : pick(
          [
            'General Yoga Instructor',
            'Beginner Class Instructor',
            'Meditation Facilitator',
            'Private Session Instructor',
            'Corporate Yoga Instructor',
            'Visiting Instructor',
            'Workshop Facilitator',
          ] as Instructor['category'][],
          i,
        )
    return {
      id: `ins-${i + 1}`,
      ref: `INS-${pad(i + 1)}`,
      branchId: branch.id,
      name,
      employeeRef: `EMP-I${pad(i + 1, 3)}`,
      category,
      eligibleBranchIds: [branch.id, pick(branches, i + 1).id],
      employmentType: preset ? preset[2] : (i % 3 === 0 ? 'Part-Time' : i % 5 === 0 ? 'Visiting' : 'Full-Time'),
      skills: [
        'Beginner Class Facilitation',
        'General Hatha Class',
        ...(i % 2 === 0 ? ['General Mobility Class', 'Gentle Class Facilitation'] : ['Meditation Facilitation']),
        ...(i % 3 === 0 ? ['Private Instruction', 'Workshop Facilitation'] : []),
        ...(i % 4 === 0 ? ['Corporate Group Instruction', 'Chair-Based Class Facilitation'] : []),
      ],
      workingHours: i % 2 === 0 ? '05:30 AM – 12:30 PM' : '04:00 PM – 08:30 PM',
      classFeePaise: toPaise(450 + (i % 4) * 100),
      privateSessionFeePaise: toPaise(500 + (i % 3) * 150),
      monthlyRetainerPaise: i % 5 === 0 ? 0 : toPaise(18000 + (i % 5) * 4000),
      phone: maskPhone(2000 + i),
      email: `${name.toLowerCase().replace(/\s+/g, '.')}@poeageyoga.example.com`,
      notes: 'Fictional instructor profile for demonstration purposes.',
      status: i === 20 ? 'On Leave' : 'Active',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 7. Staff Members (30)
  const staffRoles = [
    ['Operations', 'Studio Manager'],
    ['Front Desk', 'Receptionist'],
    ['Teaching', 'Yoga Instructor'],
    ['Sales', 'Membership Executive'],
    ['Programs', 'Program Coordinator'],
    ['Finance', 'Accountant'],
    ['Operations', 'Studio Assistant'],
    ['Housekeeping', 'Cleaning Staff'],
  ] as const

  const staffMembers: StaffMember[] = Array.from({ length: 30 }, (_, i) => {
    const branch = pick(branches, i)
    const sr = pick(staffRoles, i)
    const name = i < 6 ? instructors[i].name : `${pick(FIRST_NAMES, i + 12)} ${pick(LAST_NAMES, i + 5)}`
    return {
      id: `emp-${i + 1}`,
      ref: `EMP-${pad(i + 1)}`,
      branchId: branch.id,
      name,
      department: sr[0],
      designation: sr[1],
      employmentType: i % 4 === 0 ? 'Part-Time' : 'Full-Time',
      phone: maskPhone(3000 + i),
      email: `staff${i + 1}@poeageyoga.example.com`,
      joiningDate: relDate(today, -(90 + i * 25)),
      shiftSchedule: i % 2 === 0 ? '05:30 AM – 01:30 PM' : '01:00 PM – 09:00 PM',
      monthlySalaryPaise: toPaise(16000 + (i % 6) * 5000),
      reportingManager: branch.managerName,
      status: i === 27 ? 'On Leave' : 'Active',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 8. Students (160)
  const namedStudents = [
    'Meena Raman', 'Arun Selvam', 'Priya Kumar', 'Kavitha Rajan', 'Suresh Mohan',
    'Janani Anand', 'Lakshmi Prakash', 'Deepa Murugan', 'Nandhini Velu', 'Karthik Ramesh',
  ]
  const studentCategories: Student['category'][] = [
    'Subscription Student', 'Regular Student', 'Subscription Student', 'Private Session Student',
    'New Student', 'Workshop Participant', 'Trial Student', 'Inactive Student',
  ]
  const students: Student[] = Array.from({ length: 160 }, (_, i) => {
    const branch = pick(branches, i)
    const name = i < namedStudents.length ? namedStudents[i] : `${pick(FIRST_NAMES, i)} ${pick(LAST_NAMES, Math.floor(i / 4) + (i % 7))}`
    return {
      id: `stu-${i + 1}`,
      ref: `STU-${pad(i + 1)}`,
      branchId: branch.id,
      name,
      phone: maskPhone(5000 + i),
      email: `${name.toLowerCase().replace(/\s+/g, '.')}.${i + 1}@example.com`,
      city: branch.city,
      preferredLanguage: i % 3 === 0 ? 'Tamil' : 'English',
      category: pick(studentCategories, i),
      experienceLevel: pick(['Beginner', 'General', 'Returning', 'Senior-Friendly'] as const, i),
      preferredClassCategory: pick(yogaClasses, i).category,
      preferredTime: pick(['Morning', 'Evening', 'Weekend', 'Flexible'] as const, i),
      preferredBatchId: `bat-${(i % 24) + 1}`,
      preferredInstructorId: `ins-${(i % 15) + 1}`,
      accessibilityNotes: i % 11 === 0 ? 'Prefers chair support option available nearby.' : '',
      referralSource: pick(['Walk-In', 'Student Referral', 'Social Media', 'Website Reference', 'Corporate Program'], i),
      notes: 'Fictional student profile for demonstration purposes.',
      status: i % 16 === 15 ? 'Inactive' : i % 14 === 13 ? 'Frozen' : 'Active',
      createdAt: relDate(today, -(15 + (i % 240))) + 'T08:00:00.000Z',
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 9. Batches (24)
  const batchTemplates = [
    ['Sunrise Yoga – 5:30 AM', 1, [1, 2, 3, 4, 5, 6], '05:30', 60],
    ['Morning Yoga – 6:30 AM', 0, [1, 2, 3, 4, 5, 6], '06:30', 60],
    ['Morning Flow – 7:30 AM', 2, [1, 3, 5], '07:30', 60],
    ['Mid-Morning Gentle Class – 10:00 AM', 3, [1, 2, 4, 5], '10:00', 60],
    ['Evening Yoga – 5:30 PM', 1, [1, 2, 3, 4, 5], '17:30', 60],
    ['Evening Relaxation – 6:30 PM', 6, [1, 3, 5], '18:30', 60],
    ['Weekend Meditation – Sat 8:00 AM', 7, [6], '08:00', 45],
    ['Family Yoga – Sun 9:00 AM', 9, [0], '09:00', 60],
  ] as const

  const batches: Batch[] = Array.from({ length: 24 }, (_, i) => {
    const branch = pick(branches, i)
    const tmpl = batchTemplates[i % batchTemplates.length]
    const studio = studios.find(s => s.branchId === branch.id && (tmpl[0].includes('Meditation') ? s.type === 'Meditation Room' : s.type === 'Main Yoga Hall')) || studios[0]
    const cls = yogaClasses[tmpl[1]]
    const enrolled = students.filter(s => s.branchId === branch.id).slice(0, 8 + (i % 10)).map(s => s.id)
    const maxCap = Math.min(studio.capacity, 20)
    return {
      id: `bat-${i + 1}`,
      ref: `BAT-${pad(i + 1)}`,
      branchId: branch.id,
      name: `${tmpl[0]} (${branch.city})`,
      yogaClassId: cls.id,
      category: cls.category,
      instructorId: `ins-${(i % 18) + 1}`,
      studioId: studio.id,
      startDate: relDate(today, -60),
      daysOfWeek: [...tmpl[2]],
      startTime: tmpl[3],
      durationMinutes: tmpl[4],
      prepMinutes: 10,
      cleaningMinutes: 15,
      maxCapacity: maxCap,
      fixedSeats: Math.floor(maxCap * 0.7),
      flexibleSeats: Math.ceil(maxCap * 0.3),
      enrolledStudentIds: enrolled,
      notes: 'Recurring fictional batch schedule.',
      status: enrolled.length >= maxCap ? 'Full' : 'Active',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 10. Class Occurrences (180+ across past 7 days, today, and next 14 days)
  const classOccurrences: ClassOccurrence[] = []
  let occCounter = 1
  for (let dayOffset = -6; dayOffset <= 10; dayOffset++) {
    const dStr = relDate(today, dayOffset)
    const dow = parseISO(dStr).getDay()
    for (const batch of batches) {
      if (!batch.daysOfWeek.includes(dow)) continue
      const cls = yogaClasses.find(c => c.id === batch.yogaClassId)!
      const [hh, mm] = batch.startTime.split(':').map(Number)
      const endTotal = hh * 60 + mm + batch.durationMinutes
      const endTime = `${String(Math.floor(endTotal / 60)).padStart(2, '0')}:${String(endTotal % 60).padStart(2, '0')}`
      const reserved = Math.min(batch.maxCapacity, batch.enrolledStudentIds.length + (occCounter % 4))
      const isCancelled = occCounter % 43 === 0
      const status: ClassOccurrence['status'] = isCancelled
        ? 'Cancelled'
        : dayOffset < 0
          ? 'Completed'
          : dayOffset === 0
            ? (hh < 10 ? 'Completed' : hh < 14 ? 'In Progress' : hh < 18 ? 'Ready to Start' : 'Registration Open')
            : 'Registration Open'

      classOccurrences.push({
        id: `occ-${occCounter}`,
        ref: `CLS-${year}-${pad(occCounter)}`,
        branchId: batch.branchId,
        batchId: batch.id,
        batchName: batch.name,
        yogaClassId: cls.id,
        className: cls.name,
        category: cls.category,
        mode: occCounter % 15 === 0 ? 'Hybrid Demonstration' : occCounter % 22 === 0 ? 'Online Demonstration' : 'In-Studio',
        date: dStr,
        startTime: batch.startTime,
        endTime,
        durationMinutes: batch.durationMinutes,
        instructorId: batch.instructorId,
        substituteInstructorId: occCounter % 29 === 0 ? `ins-${((occCounter + 3) % 18) + 1}` : undefined,
        studioId: batch.studioId,
        capacity: batch.maxCapacity,
        reservedCount: isCancelled ? 0 : reserved,
        checkedInCount: status === 'Completed' ? Math.max(1, reserved - (occCounter % 3)) : status === 'In Progress' ? Math.max(1, Math.floor(reserved * 0.7)) : 0,
        waitlistCount: !isCancelled && reserved >= batch.maxCapacity ? 2 : 0,
        onlineCapacity: occCounter % 15 === 0 || occCounter % 22 === 0 ? 15 : undefined,
        demoSessionRef: occCounter % 15 === 0 || occCounter % 22 === 0 ? `DEMO-ONL-${pad(occCounter, 3)}` : undefined,
        notes: isCancelled ? 'Cancelled due to scheduled studio maintenance (demo).' : '',
        status,
        cancellationReason: isCancelled ? 'Scheduled studio maintenance (demo)' : undefined,
        createdAt: nowISO,
        updatedAt: nowISO,
        createdBy: sysUser,
        updatedBy: sysUser,
      })
      occCounter++
    }
  }

  // 11. Subscriptions (140)
  const subscriptions: Subscription[] = Array.from({ length: 140 }, (_, i) => {
    const student = students[i % students.length]
    const plan = subscriptionPlans[i % subscriptionPlans.length]
    let actOffset = -45 - (i % 60)
    let status: Subscription['status'] = 'Active'
    let expOffset = 35 + (i % 90)

    if (i < 6) {
      // Expiring today
      actOffset = -30
      expOffset = 0
      status = 'Active'
    } else if (i < 18) {
      // Expiring within 7 days
      actOffset = -25
      expOffset = (i % 6) + 1
      status = 'Active'
    } else if (i < 34) {
      // Expiring within 30 days
      actOffset = -60
      expOffset = 8 + (i % 20)
      status = 'Active'
    } else if (i >= 112 && i < 122) {
      status = 'Frozen'
      expOffset = 45
    } else if (i >= 122 && i < 132) {
      status = 'Expired'
      actOffset = -120
      expOffset = -(i - 118)
    } else if (i >= 132 && i < 136) {
      status = 'Scheduled Activation'
      actOffset = 5
      expOffset = 95
    } else if (i >= 136) {
      status = 'Cancelled'
      actOffset = -50
      expOffset = -10
    }

    const totalCredits = plan.classCredits
    const usedCredits = totalCredits > 0 ? Math.min(totalCredits, Math.floor(totalCredits * ((i % 7) / 10))) : 0

    return {
      id: `sub-${i + 1}`,
      ref: `SUB-${year}-${pad(i + 1)}`,
      branchId: student.branchId,
      studentId: student.id,
      studentName: student.name,
      planId: plan.id,
      planSnapshot: { ...plan },
      batchId: plan.model === 'fixed_batch' ? `bat-${(i % 24) + 1}` : undefined,
      activationDate: relDate(today, actOffset),
      expiryDate: relDate(today, expOffset),
      totalCredits,
      usedCredits,
      reservedCredits: totalCredits > 0 && status === 'Active' ? Math.min(totalCredits - usedCredits, i % 3) : 0,
      makeupRemaining: plan.makeupAllowance > 0 ? (i % Math.min(3, plan.makeupAllowance + 1)) : 0,
      freezeDaysUsed: status === 'Frozen' ? 5 : 0,
      beneficiaryStudentIds: plan.model === 'family' ? [student.id, students[(i + 1) % students.length].id] : [student.id],
      invoiceId: `inv-${i + 1}`,
      paymentStatus: i % 13 === 0 ? 'Partially Paid' : i % 19 === 0 ? 'Pending' : 'Paid',
      autoRenewalReminder: true,
      status,
      createdAt: relDate(today, actOffset) + 'T09:00:00.000Z',
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 12. Renewals (60)
  const subscriptionRenewals: SubscriptionRenewal[] = Array.from({ length: 60 }, (_, i) => {
    const sub = subscriptions[i % subscriptions.length]
    const proposedPlan = subscriptionPlans[(i + 1) % subscriptionPlans.length]
    return {
      id: `ren-${i + 1}`,
      ref: `REN-${year}-${pad(i + 1)}`,
      branchId: sub.branchId,
      subscriptionId: sub.id,
      studentId: sub.studentId,
      studentName: sub.studentName,
      currentPlanName: sub.planSnapshot.name,
      proposedPlanId: proposedPlan.id,
      proposedPlanName: proposedPlan.name,
      expiryDate: sub.expiryDate,
      unusedCredits: Math.max(0, sub.totalCredits - sub.usedCredits),
      renewalAmountPaise: proposedPlan.pricePaise,
      assignedTo: 'Janani Anand',
      followUpDate: relDate(today, (i % 14) - 2),
      status: pick(['Expiring Soon', 'Renewal Discussion', 'Pending Renewal Payment', 'Renewed', 'Expired'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 13. Freezes (12)
  const subscriptionFreezes: SubscriptionFreeze[] = Array.from({ length: 12 }, (_, i) => {
    const sub = subscriptions[112 + (i % 10)]
    return {
      id: `frz-${i + 1}`,
      ref: `FRZ-${year}-${pad(i + 1)}`,
      branchId: sub.branchId,
      subscriptionId: sub.id,
      studentId: sub.studentId,
      studentName: sub.studentName,
      startDate: relDate(today, -3 + (i % 5)),
      endDate: relDate(today, 4 + (i % 10)),
      durationDays: 7 + (i % 6),
      holdBatchSeat: i % 2 === 0,
      reason: pick(['Travel schedule', 'Family commitment', 'Personal schedule break', 'Out of town'], i),
      extensionApplied: i % 3 === 0,
      approvedBy: 'Senthil Natarajan',
      notes: 'Approved local demonstration freeze.',
      status: i < 6 ? 'Active' : i < 9 ? 'Requested' : 'Completed',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 14. Subscription Changes (15)
  const subscriptionChanges: SubscriptionChange[] = Array.from({ length: 15 }, (_, i) => {
    const sub = subscriptions[i * 4]
    const nextPlan = subscriptionPlans[(i + 2) % subscriptionPlans.length]
    const cType = pick(['Immediate Upgrade', 'Upgrade at Renewal', 'Downgrade at Renewal', 'Cancellation'] as const, i)
    return {
      id: `chg-${i + 1}`,
      ref: `CHG-${year}-${pad(i + 1)}`,
      branchId: sub.branchId,
      subscriptionId: sub.id,
      studentId: sub.studentId,
      studentName: sub.studentName,
      currentPlanId: sub.planId,
      currentPlanName: sub.planSnapshot.name,
      proposedPlanId: nextPlan.id,
      proposedPlanName: nextPlan.name,
      changeType: cType,
      effectiveDate: relDate(today, (i % 15) - 5),
      adjustmentPaise: cType.includes('Upgrade') ? toPaise(1400) : 0,
      refundEligiblePaise: cType === 'Cancellation' ? toPaise(400) : 0,
      reason: 'Student requested schedule/plan adjustment (demo).',
      approvedBy: i % 2 === 0 ? 'Senthil Natarajan' : undefined,
      status: pick(['Requested', 'Approved', 'Applied', 'Rejected'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 15. Class Credit Transactions (300)
  const classCreditTransactions: ClassCreditTransaction[] = Array.from({ length: 300 }, (_, i) => {
    const sub = subscriptions[i % subscriptions.length]
    const txType: ClassCreditTransaction['type'] =
      i % 5 === 0 ? 'Issued' : i % 5 === 1 ? 'Reserved' : i % 5 === 2 ? 'Redeemed' : i % 5 === 3 ? 'Restored' : 'Reservation Released'
    const qty = txType === 'Issued' || txType === 'Restored' || txType === 'Reservation Released' ? (txType === 'Issued' ? 12 : 1) : -1
    return {
      id: `crd-${i + 1}`,
      ref: `CRD-${year}-${pad(i + 1)}`,
      branchId: sub.branchId,
      studentId: sub.studentId,
      studentName: sub.studentName,
      subscriptionId: sub.id,
      type: txType,
      eligibleCategory: 'All Eligible Classes',
      quantity: qty,
      issueDate: relDate(today, -(i % 30)),
      expiryDate: sub.expiryDate,
      notes: `Fictional credit ledger entry (${txType}).`,
      status: 'Completed',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 16. Enquiries (75)
  const enquiries: Enquiry[] = Array.from({ length: 75 }, (_, i) => {
    const branch = pick(branches, i)
    const name = `${pick(FIRST_NAMES, i + 3)} ${pick(LAST_NAMES, i + 9)}`
    return {
      id: `enq-${i + 1}`,
      ref: `ENQ-${year}-${pad(i + 1)}`,
      branchId: branch.id,
      studentName: name,
      phone: maskPhone(6000 + i),
      email: `enquiry${i + 1}@example.com`,
      city: branch.city,
      interestedProgram: pick(yogaClasses, i).name,
      preferredBatch: pick(['Morning 6:30 AM', 'Sunrise 5:30 AM', 'Evening 5:30 PM', 'Weekend Meditation'], i),
      experienceLevel: pick(['Beginner', 'General', 'Returning', 'Senior-Friendly'] as const, i),
      timePreference: pick(['Morning', 'Evening', 'Weekend', 'Flexible'] as const, i),
      subscriptionInterest: pick(subscriptionPlans, i).name,
      privateSessionInterest: i % 6 === 0,
      trialRequired: i % 2 === 0,
      trialStatus: pick(['Not Scheduled', 'Scheduled', 'Attended', 'Cancelled'] as const, i),
      source: pick(['Walk-In', 'Telephone', 'Website Reference', 'Social Media', 'Student Referral', 'Corporate Program', 'Workshop Visit'] as const, i),
      assignedExecutive: pick(['Priya Kumar', 'Janani Anand', 'Senthil Natarajan'], i),
      nextFollowUp: relDate(today, (i % 10) - 2),
      notes: 'Prospective fictional student enquiry.',
      status: pick(['New', 'Contacted', 'Trial Scheduled', 'Trial Completed', 'Subscription Discussion', 'Awaiting Enrollment', 'Converted', 'Lost'] as const, i),
      createdAt: relDate(today, -(i % 25)) + 'T10:00:00.000Z',
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 17. Trial Registrations (40)
  const trialRegistrations: TrialRegistration[] = Array.from({ length: 40 }, (_, i) => {
    const enq = enquiries[i % enquiries.length]
    const occ = classOccurrences[i % classOccurrences.length]
    return {
      id: `trl-${i + 1}`,
      ref: `TRL-${year}-${pad(i + 1)}`,
      branchId: enq.branchId,
      enquiryId: enq.id,
      studentName: enq.studentName,
      phone: enq.phone,
      classOccurrenceId: occ.id,
      className: occ.className,
      trialType: pick(['Group Yoga Trial', 'Beginner Orientation', 'Meditation Introduction', 'Private Introductory Session', 'Studio Visit'] as const, i),
      scheduledDate: relDate(today, (i % 8) - 3),
      startTime: occ.startTime,
      instructorId: occ.instructorId,
      feePaise: i % 3 === 0 ? toPaise(150) : 0,
      notes: 'Trial registration demonstration.',
      status: pick(['Scheduled', 'Reserved', 'Checked In', 'Attended', 'Follow-Up Required', 'Converted', 'Cancelled', 'No-Show'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 18. Student Groups (6), Follow-Ups (35), Referrals (20)
  const studentGroups: StudentGroup[] = [
    { id: 'grp-1', ref: 'GRP-0001', branchId: 'brn-erode', name: 'Erode Sunrise Batch Cohort', description: 'Regular 5:30 AM practice community.', groupType: 'Batch Cohort', studentIds: students.slice(0, 14).map(s => s.id), coordinatorName: 'Anitha Raman', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'grp-2', ref: 'GRP-0002', branchId: 'brn-cbe', name: 'Coimbatore Gentle Yoga Circle', description: 'Mid-morning calm movement group.', groupType: 'Community', studentIds: students.slice(14, 24).map(s => s.id), coordinatorName: 'Keerthana Prakash', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'grp-3', ref: 'GRP-0003', branchId: 'brn-salem', name: 'Raman Family Group', description: 'Shared family subscription household.', groupType: 'Family', studentIds: students.slice(24, 28).map(s => s.id), coordinatorName: 'Meena Raman', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'grp-4', ref: 'GRP-0004', branchId: 'brn-chennai', name: 'Chennai Corporate Cohort A', description: 'Weekly workplace mindfulness program.', groupType: 'Corporate', studentIds: students.slice(28, 40).map(s => s.id), coordinatorName: 'Ravi Anand', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'grp-5', ref: 'GRP-0005', branchId: 'brn-tiruppur', name: 'Weekend Workshop Alumni', description: 'Past beginner workshop attendees.', groupType: 'Workshop Alumni', studentIds: students.slice(40, 52).map(s => s.id), coordinatorName: 'Meenakshi Selvan', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'grp-6', ref: 'GRP-0006', branchId: 'brn-erode', name: 'Evening Relaxation Circle', description: 'Restorative evening yoga members.', groupType: 'Batch Cohort', studentIds: students.slice(52, 64).map(s => s.id), coordinatorName: 'Harini Mohan', status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
  ]

  const studentFollowUps: StudentFollowUp[] = Array.from({ length: 35 }, (_, i) => {
    const stu = students[i * 3 % students.length]
    return {
      id: `fup-${i + 1}`,
      ref: `FUP-${year}-${pad(i + 1)}`,
      branchId: stu.branchId,
      studentId: stu.id,
      studentName: stu.name,
      category: pick([
        'Trial Class Follow-Up', 'New Enrollment', 'Subscription Renewal', 'Unused Class Credits',
        'Frozen Subscription Resume', 'Inactive Student', 'Workshop Interest', 'Private Session Enquiry', 'Customer Feedback',
      ] as const, i),
      scheduledDate: relDate(today, (i % 10) - 3),
      assignedTo: pick(['Janani Anand', 'Priya Kumar', 'Senthil Natarajan'], i),
      outcome: i % 3 === 0 ? 'Student interested in upcoming batch.' : 'Pending follow-up call (demo).',
      notes: 'Neutral business reminder log.',
      status: pick(['Scheduled', 'Completed', 'Rescheduled', 'Overdue'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const referrals: Referral[] = Array.from({ length: 20 }, (_, i) => {
    const refStu = students[i]
    const newStu = students[i + 25]
    return {
      id: `rfl-${i + 1}`,
      ref: `RFL-${year}-${pad(i + 1)}`,
      branchId: refStu.branchId,
      referringStudentId: refStu.id,
      referringStudentName: refStu.name,
      referredStudentName: newStu.name,
      referredStudentId: newStu.id,
      referralDate: relDate(today, -(i * 4)),
      benefitType: pick(['Class Credit', 'Discount Coupon', 'Workshop Credit'] as const, i),
      benefitValuePaise: toPaise(250),
      benefitCredits: 1,
      status: pick(['Pending', 'Approved', 'Rewarded'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 19. Class Reservations (350), Waiting List (30), Attendance (300), Make-Up (25)
  const classReservations: ClassReservation[] = Array.from({ length: 350 }, (_, i) => {
    const occ = classOccurrences[i % classOccurrences.length]
    const stu = students[(i * 7) % students.length]
    return {
      id: `res-${i + 1}`,
      ref: `RES-${year}-${pad(i + 1)}`,
      branchId: occ.branchId,
      classOccurrenceId: occ.id,
      studentId: stu.id,
      studentName: stu.name,
      subscriptionId: `sub-${((i * 7) % 100) + 1}`,
      eligibilityType: pick(['Fixed Batch', 'Class Credit', 'Unlimited', 'Drop-In', 'Make-Up', 'Trial'] as const, i),
      creditCost: i % 3 === 0 ? 0 : 1,
      reservationDate: relDate(today, -(i % 7)),
      notes: '',
      status: occ.status === 'Completed' ? (i % 9 === 0 ? 'No-Show' : 'Attended') : occ.status === 'Cancelled' ? 'Cancelled' : pick(['Confirmed', 'Reserved', 'Checked In'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const classWaitingList: WaitingListEntry[] = Array.from({ length: 30 }, (_, i) => {
    const occ = classOccurrences[(i * 3) % classOccurrences.length]
    const stu = students[(i + 50) % students.length]
    return {
      id: `wl-${i + 1}`,
      ref: `WLT-${year}-${pad(i + 1)}`,
      branchId: occ.branchId,
      classOccurrenceId: occ.id,
      studentId: stu.id,
      studentName: stu.name,
      subscriptionId: `sub-${(i % 90) + 1}`,
      queuePosition: (i % 4) + 1,
      requestedAt: relDate(today, -(i % 3)) + 'T07:30:00.000Z',
      promotionDeadline: relDate(today, 1) + 'T18:00:00.000Z',
      status: pick(['Waiting', 'Promotion Offered Locally', 'Confirmation Pending', 'Promoted'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const classAttendance: ClassAttendance[] = Array.from({ length: 300 }, (_, i) => {
    const res = classReservations[i]
    const occ = classOccurrences.find(o => o.id === res.classOccurrenceId) || classOccurrences[0]
    return {
      id: `att-${i + 1}`,
      ref: `ATT-${year}-${pad(i + 1)}`,
      branchId: occ.branchId,
      classOccurrenceId: occ.id,
      reservationId: res.id,
      studentId: res.studentId,
      studentName: res.studentName,
      date: occ.date,
      attendanceStatus: pick(['Present', 'Present', 'Present', 'Present', 'Late', 'Absent', 'Excused', 'No-Show'] as const, i),
      creditRedeemed: i % 5 !== 0,
      notes: '',
      status: 'Recorded',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const makeupEntitlements: MakeupEntitlement[] = Array.from({ length: 25 }, (_, i) => {
    const stu = students[i * 2]
    const occ = classOccurrences[i % classOccurrences.length]
    return {
      id: `mup-${i + 1}`,
      ref: `MUP-${year}-${pad(i + 1)}`,
      branchId: stu.branchId,
      studentId: stu.id,
      studentName: stu.name,
      originalClassOccurrenceId: occ.id,
      originalClassName: occ.className,
      subscriptionId: `sub-${(i % 80) + 1}`,
      reason: pick([
        'Instructor Cancelled Class', 'Studio Closure', 'Equipment or Facility Issue',
        'Approved Student Absence', 'Configured Subscription Benefit',
      ] as const, i),
      quantity: 1,
      issueDate: relDate(today, -(i % 14)),
      expiryDate: relDate(today, 21 + (i % 15)),
      approvedBy: 'Senthil Natarajan',
      status: pick(['Available', 'Approved', 'Reserved', 'Redeemed', 'Requested'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 20. Private Session Packages (6) & Sessions (70)
  const privateSessionPackages: PrivateSessionPackage[] = [
    { id: 'ppk-1', ref: 'PPK-0001', name: 'Single Private Session', sessionCount: 1, durationMinutes: 60, validityDays: 14, pricePaise: toPaise(700), description: 'One-on-one general practice session (demo).', status: 'Active' },
    { id: 'ppk-2', ref: 'PPK-0002', name: 'Five Private Sessions', sessionCount: 5, durationMinutes: 60, validityDays: 45, pricePaise: toPaise(3200), description: 'Five private instructor sessions valid 45 days (demo).', status: 'Active' },
    { id: 'ppk-3', ref: 'PPK-0003', name: 'Ten Private Sessions', sessionCount: 10, durationMinutes: 60, validityDays: 90, pricePaise: toPaise(6000), description: 'Ten private sessions with flexible booking (demo).', status: 'Active' },
    { id: 'ppk-4', ref: 'PPK-0004', name: 'Family Private Session Package', sessionCount: 4, durationMinutes: 75, validityDays: 60, pricePaise: toPaise(4500), description: 'Private group session for up to 4 family members (demo).', status: 'Active' },
    { id: 'ppk-5', ref: 'PPK-0005', name: 'Meditation Private Pack (4)', sessionCount: 4, durationMinutes: 45, validityDays: 45, pricePaise: toPaise(2400), description: 'Four quiet guided meditation sessions (demo).', status: 'Active' },
    { id: 'ppk-6', ref: 'PPK-0006', name: 'Custom Instructor Package', sessionCount: 8, durationMinutes: 60, validityDays: 60, pricePaise: toPaise(5200), description: 'Flexible schedule with preferred instructor (demo).', status: 'Active' },
  ]

  const privateSessions: PrivateSession[] = Array.from({ length: 70 }, (_, i) => {
    const stu = students[(i * 2) % students.length]
    const inst = instructors[i % 15]
    const studio = studios.find(s => s.branchId === stu.branchId) || studios[0]
    const hour = 8 + (i % 9)
    return {
      id: `pvt-${i + 1}`,
      ref: `PVT-${year}-${pad(i + 1)}`,
      branchId: stu.branchId,
      studentId: stu.id,
      studentName: stu.name,
      instructorId: inst.id,
      studioId: studio.id,
      packageId: privateSessionPackages[i % privateSessionPackages.length].id,
      date: relDate(today, (i % 14) - 5),
      startTime: `${String(hour).padStart(2, '0')}:00`,
      endTime: `${String(hour + 1).padStart(2, '0')}:00`,
      category: pick(['Private Yoga', 'Gentle Yoga', 'Guided Meditation', 'Beginner Yoga'], i),
      feePaise: toPaise(700),
      creditRedeemed: i % 3 === 0,
      notes: 'Fictional private session booking.',
      status: pick(['Confirmed', 'Completed', 'Requested', 'Checked In', 'Cancelled'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 21. Corporate Clients (8) & Programs (12)
  const corpNames = [
    'Kongu SoftTech Solutions', 'Cauvery Textiles Pvt Ltd', 'Nilgiri Digital Systems', 'Vellore Precision Works',
    'Apex FinServe India', 'Marina Bay Logistics', 'Pallava Health Admin', 'Coromandel Agro Exports',
  ]
  const corporateClients: CorporateClient[] = corpNames.map((name, i) => ({
    id: `crc-${i + 1}`,
    ref: `CRC-${pad(i + 1)}`,
    branchId: pick(branches, i).id,
    name,
    coordinatorName: `${pick(FIRST_NAMES, i + 4)} ${pick(LAST_NAMES, i + 2)}`,
    phone: maskPhone(7000 + i),
    email: `hr@corp${i + 1}.example.com`,
    location: pick(branches, i).city,
    estimatedParticipants: 18 + (i % 5) * 10,
    billingTerms: i % 2 === 0 ? 'Net 15 Days' : '50% Advance (Demo)',
    relationshipManager: 'Ravi Anand',
    status: i === 7 ? 'Prospect' : 'Active',
    createdAt: nowISO,
    updatedAt: nowISO,
    createdBy: sysUser,
    updatedBy: sysUser,
  }))

  const corporatePrograms: CorporateProgram[] = Array.from({ length: 12 }, (_, i) => {
    const client = corporateClients[i % corporateClients.length]
    return {
      id: `cor-${i + 1}`,
      ref: `COR-${year}-${pad(i + 1)}`,
      branchId: client.branchId,
      clientId: client.id,
      clientName: client.name,
      programName: pick(['Workplace Mobility & Calm', 'Evening De-Stress Yoga', 'Leadership Mindfulness Demo', 'Morning Desk Yoga Series'], i),
      instructorId: 'ins-5',
      startDate: relDate(today, -15 + i * 3),
      endDate: relDate(today, 45 + i * 3),
      frequency: i % 2 === 0 ? 'Twice Weekly (Tue & Thu)' : 'Weekly (Friday 4:30 PM)',
      locationType: i % 3 === 0 ? 'On-Site' : i % 3 === 1 ? 'Studio-Based' : 'Hybrid Demo',
      travelBufferMinutes: i % 3 === 0 ? 30 : 0,
      participantCapacity: 25,
      contractValuePaise: toPaise(28000 + (i % 4) * 8000),
      sessionsCompleted: 3 + (i % 6),
      totalSessions: 12,
      status: pick(['Active', 'Scheduled', 'Confirmed Internally', 'Proposal Prepared', 'Completed'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 22. Workshops (15) & Registrations (80)
  const workshops: Workshop[] = Array.from({ length: 15 }, (_, i) => {
    const branch = pick(branches, i)
    const studio = studios.find(s => s.branchId === branch.id) || studios[0]
    const reg = 6 + (i % 12)
    return {
      id: `wrk-${i + 1}`,
      ref: `WRK-${year}-${pad(i + 1)}`,
      branchId: branch.id,
      name: pick([
        'Beginner Yoga Introduction Workshop', 'General Movement & Posture Flow', 'Weekend Mindfulness Immersion',
        'Yoga Philosophy Discussion Circle', 'Guided Meditation Basics', 'Community Practice Morning',
      ], i),
      category: pick(['Beginner Yoga Introduction', 'General Movement Workshop', 'Mindfulness Workshop', 'Yoga Philosophy Discussion', 'Meditation Introduction', 'Community Practice Event'], i),
      description: 'Interactive fictional studio workshop with calm paced group facilitation.',
      date: relDate(today, (i - 3) * 5),
      startTime: i % 2 === 0 ? '09:30' : '15:00',
      endTime: i % 2 === 0 ? '12:00' : '17:30',
      instructorId: instructors[i % 10].id,
      studioId: studio.id,
      capacity: 24,
      registeredCount: reg,
      feePaise: toPaise(450 + (i % 4) * 150),
      memberDiscountPaise: toPaise(100),
      includedMaterials: 'Mat provided, printed session outline (demo).',
      status: i < 3 ? 'Completed' : reg >= 24 ? 'Full' : 'Registration Open',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const workshopRegistrations: WorkshopRegistration[] = Array.from({ length: 80 }, (_, i) => {
    const wk = workshops[i % workshops.length]
    const stu = students[(i * 2) % students.length]
    return {
      id: `wkr-${i + 1}`,
      ref: `WKR-${year}-${pad(i + 1)}`,
      branchId: wk.branchId,
      workshopId: wk.id,
      workshopName: wk.name,
      studentId: stu.id,
      studentName: stu.name,
      registrationDate: relDate(today, -(i % 12)),
      pricePaidPaise: wk.feePaise - (i % 2 === 0 ? wk.memberDiscountPaise : 0),
      paymentStatus: i % 7 === 0 ? 'Pending' : 'Paid',
      attendanceStatus: wk.status === 'Completed' ? (i % 8 === 0 ? 'Absent' : 'Present') : 'Expected',
      status: 'Confirmed',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 23. Retreats (4)
  const retreatPrograms: RetreatProgram[] = [
    { id: 'ret-1', ref: `RET-${year}-0001`, branchId: 'brn-cbe', name: 'Nilgiris Calm Weekend Retreat (Demo)', location: 'Coonoor Hillside Centre (Fictional)', startDate: relDate(today, 25), endDate: relDate(today, 27), coordinatorName: 'Keerthana Prakash', instructorIds: ['ins-1', 'ins-3'], capacity: 20, registeredCount: 14, feePaise: toPaise(12500), advancePaise: toPaise(4000), itinerarySummary: 'Morning gentle movement, afternoon philosophy discussion, evening quiet meditation.', accommodationNotes: 'Fictional shared or private cottage notes for demonstration.', status: 'Registration Open', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'ret-2', ref: `RET-${year}-0002`, branchId: 'brn-erode', name: 'Yercaud Quiet Practice Retreat (Demo)', location: 'Yercaud Lake Pavilion (Fictional)', startDate: relDate(today, 55), endDate: relDate(today, 57), coordinatorName: 'Senthil Natarajan', instructorIds: ['ins-2', 'ins-6'], capacity: 16, registeredCount: 8, feePaise: toPaise(11000), advancePaise: toPaise(3500), itinerarySummary: 'Guided relaxation sessions, nature walk, group reflection circle.', accommodationNotes: 'Fictional retreat stay overview.', status: 'Planning', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'ret-3', ref: `RET-${year}-0003`, branchId: 'brn-chennai', name: 'Coastal Mindfulness Getaway (Demo)', location: 'ECR Garden Villa (Fictional)', startDate: relDate(today, -20), endDate: relDate(today, -18), coordinatorName: 'Divya Krishnan', instructorIds: ['ins-3', 'ins-4'], capacity: 18, registeredCount: 18, feePaise: toPaise(14000), advancePaise: toPaise(5000), itinerarySummary: 'Sunrise hatha, restorative afternoon practice, closing circle.', accommodationNotes: 'Completed fictional program.', status: 'Completed', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'ret-4', ref: `RET-${year}-0004`, branchId: 'brn-salem', name: 'Kodaikanal Autumn Study Retreat (Demo)', location: 'Pine Ridge Studio (Fictional)', startDate: relDate(today, 85), endDate: relDate(today, 88), coordinatorName: 'Prakash Sundaram', instructorIds: ['ins-1', 'ins-5'], capacity: 22, registeredCount: 5, feePaise: toPaise(15500), advancePaise: toPaise(5000), itinerarySummary: 'Four-day structured community yoga and meditation study.', accommodationNotes: 'Demonstration record only.', status: 'Registration Open', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
  ]

  // 24. Substitutions (15), Staff Attendance (150), Leave Requests (10), Compensation (120), Staff Payments (35)
  const instructorSubstitutions: InstructorSubstitution[] = Array.from({ length: 15 }, (_, i) => {
    const occ = classOccurrences[i * 5 % classOccurrences.length]
    const subInst = instructors[(i + 4) % instructors.length]
    return {
      id: `sbs-${i + 1}`,
      ref: `SBS-${year}-${pad(i + 1)}`,
      branchId: occ.branchId,
      classOccurrenceId: occ.id,
      className: occ.className,
      classDate: occ.date,
      originalInstructorId: occ.instructorId,
      substituteInstructorId: subInst.id === occ.instructorId ? instructors[(i + 7) % instructors.length].id : subInst.id,
      reason: pick(['Scheduled leave', 'Workshop facilitation overlap', 'Corporate off-site travel', 'Personal request'], i),
      approvedBy: i % 2 === 0 ? 'Senthil Natarajan' : undefined,
      status: pick(['Approved', 'Implemented', 'Requested', 'Under Review'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const staffAttendance: StaffAttendance[] = Array.from({ length: 150 }, (_, i) => {
    const emp = staffMembers[i % staffMembers.length]
    const dStr = relDate(today, -(Math.floor(i / 30)))
    return {
      id: `sat-${i + 1}`,
      ref: `SAT-${year}-${pad(i + 1)}`,
      branchId: emp.branchId,
      staffId: emp.id,
      staffName: emp.name,
      date: dStr,
      scheduledShift: emp.shiftSchedule,
      checkIn: '06:15',
      checkOut: '13:45',
      hoursWorked: 7.5,
      attendanceStatus: pick(['Present', 'Present', 'Present', 'Present', 'Late', 'On Leave', 'Half Day'] as const, i),
      status: 'Recorded',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const leaveRequests: LeaveRequest[] = Array.from({ length: 10 }, (_, i) => {
    const emp = staffMembers[i * 2]
    return {
      id: `lvr-${i + 1}`,
      ref: `LVR-${year}-${pad(i + 1)}`,
      branchId: emp.branchId,
      staffId: emp.id,
      staffName: emp.name,
      isInstructor: emp.department === 'Teaching',
      leaveType: pick(['Casual', 'Planned', 'Personal', 'Festival'] as const, i),
      startDate: relDate(today, 2 + i * 2),
      endDate: relDate(today, 4 + i * 2),
      reason: 'Scheduled personal leave (demo).',
      affectedClassCount: emp.department === 'Teaching' ? (i % 3) + 1 : 0,
      approvedBy: i < 5 ? 'Senthil Natarajan' : undefined,
      status: i < 5 ? 'Approved' : i < 8 ? 'Pending' : 'Rejected',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const instructorCompensation: InstructorCompensation[] = Array.from({ length: 120 }, (_, i) => {
    const inst = instructors[i % instructors.length]
    const sType = pick(['Group Class', 'Private Session', 'Workshop', 'Corporate'] as const, i)
    const rate = sType === 'Private Session' ? inst.privateSessionFeePaise : sType === 'Workshop' ? toPaise(1800) : sType === 'Corporate' ? toPaise(2500) : inst.classFeePaise
    const st: InstructorCompensation['approvalStatus'] = i % 4 === 0 ? 'Pending Approval' : i % 4 === 1 ? 'Approved' : 'Paid'
    return {
      id: `cmp-${i + 1}`,
      ref: `CMP-${year}-${pad(i + 1)}`,
      branchId: inst.branchId,
      instructorId: inst.id,
      instructorName: inst.name,
      sourceType: sType,
      sourceRef: `SRC-${pad(i + 1)}`,
      date: relDate(today, -(i % 30)),
      durationHours: sType === 'Workshop' ? 2.5 : 1,
      ratePaise: rate,
      amountPaise: rate,
      paidPaise: st === 'Paid' ? rate : 0,
      approvalStatus: st,
      status: st === 'Pending Approval' ? 'Pending' : st,
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const staffPayments: StaffPayment[] = Array.from({ length: 35 }, (_, i) => {
    const emp = staffMembers[i % staffMembers.length]
    const amt = toPaise(15000 + (i % 5) * 4000)
    return {
      id: `spay-${i + 1}`,
      ref: `SPY-${year}-${pad(i + 1)}`,
      branchId: emp.branchId,
      payeeId: emp.id,
      payeeName: emp.name,
      payeeType: emp.department === 'Teaching' ? 'Instructor' : 'Staff',
      period: format(subDays(parseISO(today), (i % 2) * 30), 'MMM yyyy'),
      amountPayablePaise: amt,
      paidPaise: i % 5 === 0 ? 0 : amt,
      paymentDate: relDate(today, -(i % 15)),
      paymentMethod: pick(['Bank Transfer Recorded', 'UPI Recorded', 'Cash Recorded'] as const, i),
      transactionRef: `DEMO-SPY-${pad(i + 100)}`,
      status: i % 5 === 0 ? 'Approved' : 'Paid Recorded',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 25. Equipment (75), Allocations (70), Cleaning (80), Maintenance (20)
  const eqCats: Equipment['category'][] = ['Yoga Mats', 'Yoga Blocks', 'Yoga Straps', 'Bolsters', 'Cushions', 'Chairs', 'Studio Accessories']
  const equipment: Equipment[] = Array.from({ length: 75 }, (_, i) => {
    const branch = pick(branches, i)
    const cat = pick(eqCats, i)
    const total = 15 + (i % 25)
    const cleaning = i % 5 === 0 ? 2 : 0
    const maint = i % 9 === 0 ? 1 : 0
    const reserved = Math.min(total - cleaning - maint, 4 + (i % 8))
    return {
      id: `eqp-${i + 1}`,
      ref: `EQP-${pad(i + 1)}`,
      branchId: branch.id,
      name: `${cat} – Set ${String.fromCharCode(65 + (i % 6))} (${branch.city})`,
      category: cat,
      totalQty: total,
      serviceableQty: total - maint,
      reservedQty: reserved,
      cleaningQty: cleaning,
      maintenanceQty: maint,
      unitCostPaise: toPaise(250 + (i % 6) * 200),
      storageLocation: `Rack ${(i % 5) + 1}`,
      condition: pick(['Excellent', 'Good', 'Good', 'Fair'] as const, i),
      status: maint > 1 ? 'Maintenance' : total - reserved < 5 ? 'Low Availability' : 'Available',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const resourceAllocations: ResourceAllocation[] = Array.from({ length: 70 }, (_, i) => {
    const occ = classOccurrences[i % classOccurrences.length]
    const eq = equipment[i % equipment.length]
    return {
      id: `ral-${i + 1}`,
      ref: `RAL-${year}-${pad(i + 1)}`,
      branchId: occ.branchId,
      classOccurrenceId: occ.id,
      className: occ.className,
      equipmentId: eq.id,
      equipmentName: eq.name,
      quantity: 8 + (i % 10),
      startTime: occ.startTime,
      endTime: occ.endTime,
      date: occ.date,
      status: occ.status === 'Completed' ? 'Returned' : occ.status === 'In Progress' ? 'Issued' : 'Reserved',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const cleaningTasks: CleaningTask[] = Array.from({ length: 80 }, (_, i) => {
    const studio = studios[i % studios.length]
    return {
      id: `cln-${i + 1}`,
      ref: `CLN-${year}-${pad(i + 1)}`,
      branchId: studio.branchId,
      studioId: studio.id,
      studioName: studio.name,
      category: pick([
        'Practice Hall Cleaning', 'Yoga Mat Cleaning', 'Prop Organization',
        'Meditation Room Preparation', 'Private Session Room Preparation', 'Equipment Inspection', 'Washroom Cleaning',
      ] as const, i),
      scheduledDate: relDate(today, (i % 5) - 2),
      dueTime: pick(['07:45', '09:00', '11:30', '16:30', '19:45'], i),
      assignedTo: pick(['Balaji Velu', 'Suresh Kumar', 'Chitra Devi'], i),
      notes: 'Standard post-class studio turnover checklist (demo).',
      status: pick(['Completed', 'Completed', 'In Progress', 'Scheduled', 'Assigned'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 20 }, (_, i) => {
    const studio = studios[i % studios.length]
    return {
      id: `mnt-${i + 1}`,
      ref: `MNT-${year}-${pad(i + 1)}`,
      branchId: studio.branchId,
      studioId: studio.id,
      assetName: pick(['Bamboo Flooring Polish', 'Ceiling Fan Service', 'Sound System Check', 'Lighting Dimmer', 'Mat Rack Bracket'], i),
      issueDescription: 'Scheduled preventive studio maintenance record (demo).',
      scheduledDate: relDate(today, (i % 14) - 4),
      estimatedCostPaise: toPaise(800 + (i % 5) * 600),
      vendorName: pick(['Erode Facility Care', 'Kovai Maintenance Co', 'TN Studio Services'], i),
      priority: pick(['Low', 'Medium', 'High'] as const, i),
      status: pick(['Open', 'Scheduled', 'In Progress', 'Completed'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 26. Invoices (190), Payments (175), Refunds (20), Offers (8), Cash Closings (30), Expenses (80)
  const invoices: Invoice[] = Array.from({ length: 190 }, (_, i) => {
    const stu = students[i % students.length]
    const plan = subscriptionPlans[i % subscriptionPlans.length]
    const isSub = i < 140
    const invType: Invoice['invoiceType'] = isSub
      ? (i % 4 === 0 ? 'Subscription Renewal' : 'New Subscription')
      : pick(['Private Session Package', 'Workshop Registration', 'Retail Product Sale', 'Drop-In Class', 'Corporate Program'] as const, i)
    const unitRate = isSub ? plan.pricePaise : invType === 'Private Session Package' ? toPaise(3200) : invType === 'Workshop Registration' ? toPaise(600) : toPaise(950)
    const disc = i % 6 === 0 ? Math.round(unitRate * 0.1) : 0
    const tax = Math.round(((unitRate - disc) * 5) / 100)
    const grand = unitRate - disc + tax
    const status: Invoice['status'] = i % 15 === 0 ? 'Overdue' : i % 9 === 0 ? 'Partially Paid' : i % 18 === 0 ? 'Issued' : 'Paid'
    const paid = status === 'Paid' ? grand : status === 'Partially Paid' ? Math.round(grand * 0.5) : 0
    const issueDate = relDate(today, -(i % 75))
    return {
      id: `inv-${i + 1}`,
      ref: `INV-${year}-${pad(i + 1)}`,
      branchId: stu.branchId,
      studentId: stu.id,
      partyName: stu.name,
      invoiceType: invType,
      relatedRef: isSub ? `SUB-${year}-${pad(i + 1)}` : undefined,
      issueDate,
      dueDate: relDate(issueDate, 7),
      items: [{ id: `itm-${i + 1}`, description: isSub ? plan.name : invType, quantity: 1, unitRatePaise: unitRate, discountPaise: disc, taxRatePercent: 5, totalPaise: grand }],
      subtotalPaise: unitRate,
      discountPaise: disc,
      taxPaise: tax,
      grandTotalPaise: grand,
      paidPaise: paid,
      notes: 'Illustrative local demonstration invoice. Not a statutory tax invoice.',
      status,
      createdAt: issueDate + 'T11:00:00.000Z',
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const studentPayments: StudentPayment[] = invoices
    .filter(inv => inv.paidPaise > 0)
    .slice(0, 175)
    .map((inv, i) => ({
      id: `pay-${i + 1}`,
      ref: `PAY-${year}-${pad(i + 1)}`,
      branchId: inv.branchId,
      studentId: inv.studentId,
      partyName: inv.partyName,
      invoiceId: inv.id,
      invoiceRef: inv.ref,
      paymentDate: inv.issueDate,
      amountPaise: inv.paidPaise,
      allocatedPaise: inv.paidPaise,
      method: pick(['UPI Recorded', 'Cash Recorded', 'Card Payment Recorded', 'Bank Transfer Recorded'] as const, i),
      transactionRef: `DEMO-TXN-${pad(1000 + i)}`,
      receivedBy: pick(['Priya Kumar', 'Janani Anand', 'Suresh Mohan'], i),
      isAdvance: false,
      notes: 'Local demonstration payment record.',
      status: 'Recorded',
      createdAt: inv.createdAt,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }))

  const refunds: RefundRecord[] = Array.from({ length: 20 }, (_, i) => {
    const pay = studentPayments[i * 3 % studentPayments.length]
    const req = Math.min(pay.amountPaise, toPaise(400 + (i % 4) * 200))
    return {
      id: `refd-${i + 1}`,
      ref: `RFD-${year}-${pad(i + 1)}`,
      branchId: pay.branchId,
      studentId: pay.studentId || 'stu-1',
      studentName: pay.partyName,
      invoiceId: pay.invoiceId,
      paymentId: pay.id,
      category: pick(['Subscription Cancellation', 'Cancelled Workshop', 'Cancelled Private Session', 'Excess Payment'] as const, i),
      requestedPaise: req,
      approvedPaise: i % 3 === 0 ? req : 0,
      refundDate: relDate(today, -(i % 20)),
      method: 'UPI Recorded',
      reason: 'Controlled local adjustment record (demo).',
      approvedBy: i % 3 === 0 ? 'Suresh Mohan' : undefined,
      status: pick(['Requested', 'Under Review', 'Approved', 'Refund Recorded', 'Rejected'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const offers: Offer[] = [
    { id: 'off-1', ref: 'OFF-0001', branchId: 'brn-erode', name: 'First Enrollment Welcome Offer', couponCode: 'WELCOME10', offerType: 'First Subscription Offer', discountType: 'percentage', discountValue: 10, maxDiscountPaise: toPaise(500), validFrom: relDate(today, -30), validTo: relDate(today, 90), usageLimit: 100, usedCount: 24, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'off-2', ref: 'OFF-0002', branchId: 'brn-erode', name: 'Early Renewal Benefit', couponCode: 'RENEW200', offerType: 'Renewal Offer', discountType: 'fixed', discountValue: toPaise(200), maxDiscountPaise: toPaise(200), validFrom: relDate(today, -15), validTo: relDate(today, 120), usageLimit: 200, usedCount: 41, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'off-3', ref: 'OFF-0003', branchId: 'brn-cbe', name: 'Family Enrollment Savings', couponCode: 'FAMILY1000', offerType: 'Family Enrollment Offer', discountType: 'fixed', discountValue: toPaise(1000), maxDiscountPaise: toPaise(1000), validFrom: relDate(today, -60), validTo: relDate(today, 180), usageLimit: 50, usedCount: 9, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'off-4', ref: 'OFF-0004', branchId: 'brn-salem', name: 'Workshop Early Bird', couponCode: 'EARLYWRK', offerType: 'Workshop Early Registration', discountType: 'percentage', discountValue: 15, maxDiscountPaise: toPaise(300), validFrom: relDate(today, -10), validTo: relDate(today, 60), usageLimit: 80, usedCount: 18, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
  ]

  const cashClosings: CashClosing[] = Array.from({ length: 30 }, (_, i) => {
    const branch = pick(branches, i)
    const open = toPaise(2500)
    const subC = toPaise(3600 + (i % 5) * 1200)
    const pvtC = toPaise(700 + (i % 3) * 700)
    const wrkC = toPaise(600 * (i % 3))
    const retC = toPaise(450 * (i % 4))
    const refC = toPaise(i % 7 === 0 ? 400 : 0)
    const expC = toPaise(500 + (i % 3) * 250)
    const exp = open + subC + pvtC + wrkC + retC - refC - expC
    return {
      id: `csh-${i + 1}`,
      ref: `CSH-${year}-${pad(i + 1)}`,
      branchId: branch.id,
      closingDate: relDate(today, -i),
      openingCashPaise: open,
      subscriptionCashPaise: subC,
      privateCashPaise: pvtC,
      workshopCashPaise: wrkC,
      retailCashPaise: retC,
      refundsPaise: refC,
      cashExpensesPaise: expC,
      expectedCashPaise: exp,
      countedCashPaise: exp,
      differencePaise: 0,
      notes: 'Balanced daily demonstration closing.',
      closedBy: 'Priya Kumar',
      status: i === 0 ? 'Open' : 'Closed',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const expCats: Expense['category'][] = [
    'Studio Rent', 'Electricity', 'Water', 'Yoga Mats and Props', 'Equipment Maintenance',
    'Cleaning Supplies', 'Workshop Expenses', 'Internet', 'Office Supplies', 'General Operating Expenses',
  ]
  const expenses: Expense[] = Array.from({ length: 80 }, (_, i) => {
    const branch = pick(branches, i)
    const cat = pick(expCats, i)
    const amt = cat === 'Studio Rent' ? toPaise(28000) : cat === 'Electricity' ? toPaise(4500) : toPaise(900 + (i % 6) * 550)
    return {
      id: `exp-${i + 1}`,
      ref: `EXP-${year}-${pad(i + 1)}`,
      branchId: branch.id,
      date: relDate(today, -(i % 60)),
      category: cat,
      description: `${cat} – ${branch.city} studio (demo)`,
      vendorOrPayee: pick(['TN Utility Board', 'Studio Property Trust', 'Kovai Cleaning Mart', 'GreenMat Supplies'], i),
      amountPaise: amt,
      paymentMethod: pick(['Bank Transfer Recorded', 'UPI Recorded', 'Cash Recorded'] as const, i),
      approvalStatus: i % 8 === 0 ? 'Submitted' : 'Approved',
      paymentStatus: i % 6 === 0 ? 'Pending' : 'Paid',
      status: i % 8 === 0 ? 'Draft' : i % 6 === 0 ? 'Approved' : 'Paid',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 27. Products (50), Suppliers (15), POs (30), Receipts (25), Transfers (10), Bills (30), Supplier Payments (25)
  const prodCats: Product['category'][] = [
    'Yoga Mats', 'Yoga Blocks', 'Yoga Straps', 'Bolsters', 'Meditation Cushions',
    'Yoga Mat Bags', 'Towels', 'Water Bottles', 'Yoga Apparel', 'Cleaning Consumables',
  ]
  const products: Product[] = Array.from({ length: 50 }, (_, i) => {
    const branch = pick(branches, i)
    const cat = pick(prodCats, i)
    const stock = i % 7 === 0 ? 3 : 12 + (i % 30)
    return {
      id: `prd-${i + 1}`,
      ref: `PRD-${pad(i + 1)}`,
      branchId: branch.id,
      sku: `Poeage-${cat.slice(0, 3).toUpperCase()}-${pad(i + 1, 3)}`,
      name: `${cat} – Studio Edition ${i + 1}`,
      category: cat,
      brand: pick(['PranaCraft (Demo)', 'CalmNest (Demo)', 'EarthMat (Demo)', 'Poeage Basics'], i),
      stockQty: stock,
      minStock: 8,
      reorderQty: 20,
      purchaseCostPaise: toPaise(180 + (i % 6) * 140),
      retailPricePaise: toPaise(320 + (i % 6) * 240),
      storageLocation: `Display Shelf ${(i % 4) + 1}`,
      isConsumable: cat === 'Cleaning Consumables',
      status: stock === 0 ? 'Out of Stock' : stock <= 8 ? 'Low Stock' : 'In Stock',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const suppliers: Supplier[] = Array.from({ length: 15 }, (_, i) => ({
    id: `sup-${i + 1}`,
    ref: `SUP-${pad(i + 1)}`,
    branchId: pick(branches, i).id,
    name: pick([
      'EcoMat Crafts India', 'Coimbatore Textile Props', 'CalmLiving Supplies', 'South India Wellness Gear',
      'GreenCork Accessories', 'Madurai Cotton Looms', 'PureClean Studio Care', 'ZenHome Furnishings',
    ], i) + (i >= 8 ? ` #${i - 7}` : ''),
    categories: [pick(prodCats, i), pick(prodCats, i + 2)],
    contactPerson: `${pick(FIRST_NAMES, i + 5)} ${pick(LAST_NAMES, i + 1)}`,
    phone: maskPhone(8000 + i),
    email: `vendor${i + 1}@supplier.example.com`,
    city: pick(branches, i).city,
    paymentTerms: i % 2 === 0 ? 'Net 30' : 'Net 15',
    status: 'Active',
    createdAt: nowISO,
    updatedAt: nowISO,
    createdBy: sysUser,
    updatedBy: sysUser,
  }))

  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 30 }, (_, i) => {
    const sup = suppliers[i % suppliers.length]
    const prd = products[i % products.length]
    const qty = 15 + (i % 15)
    return {
      id: `po-${i + 1}`,
      ref: `PO-${year}-${pad(i + 1)}`,
      branchId: sup.branchId,
      supplierId: sup.id,
      supplierName: sup.name,
      orderDate: relDate(today, -(i % 40)),
      expectedDelivery: relDate(today, 5 - (i % 15)),
      items: [{ productId: prd.id, productName: prd.name, quantity: qty, unitCostPaise: prd.purchaseCostPaise, receivedQty: i % 3 === 0 ? qty : 0 }],
      totalPaise: qty * prd.purchaseCostPaise,
      notes: 'Manual purchase order demonstration.',
      status: pick(['Received', 'Approved', 'Ordered Manually', 'Partially Received', 'Pending Approval'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const goodsReceipts: GoodsReceipt[] = Array.from({ length: 25 }, (_, i) => {
    const po = purchaseOrders[i % purchaseOrders.length]
    return {
      id: `grn-${i + 1}`,
      ref: `GRN-${year}-${pad(i + 1)}`,
      branchId: po.branchId,
      purchaseOrderId: po.id,
      purchaseOrderRef: po.ref,
      supplierName: po.supplierName,
      receiptDate: relDate(today, -(i % 25)),
      acceptedQty: po.items[0].quantity,
      rejectedQty: 0,
      totalValuePaise: po.totalPaise,
      condition: 'Good – inspected on arrival (demo).',
      status: 'Received',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const stockTransfers: StockTransfer[] = Array.from({ length: 10 }, (_, i) => {
    const prd = products[i]
    const src = branches[i % branches.length]
    const dst = branches[(i + 1) % branches.length]
    return {
      id: `stf-${i + 1}`,
      ref: `STF-${year}-${pad(i + 1)}`,
      branchId: src.id,
      productId: prd.id,
      productName: prd.name,
      sourceBranchId: src.id,
      destinationBranchId: dst.id,
      quantity: 5 + (i % 5),
      transferDate: relDate(today, -(i % 10)),
      notes: 'Inter-branch studio stock rebalancing (demo).',
      status: pick(['Received', 'Dispatched', 'Requested'] as const, i),
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const supplierBills: SupplierBill[] = Array.from({ length: 30 }, (_, i) => {
    const po = purchaseOrders[i % purchaseOrders.length]
    const st: SupplierBill['status'] = i % 4 === 0 ? 'Approved' : i % 4 === 1 ? 'Partially Paid' : 'Paid'
    return {
      id: `sbl-${i + 1}`,
      ref: `SBL-${year}-${pad(i + 1)}`,
      branchId: po.branchId,
      supplierId: po.supplierId,
      supplierName: po.supplierName,
      purchaseOrderRef: po.ref,
      billDate: relDate(today, -(i % 35)),
      dueDate: relDate(today, 15 - (i % 20)),
      totalPaise: po.totalPaise,
      paidPaise: st === 'Paid' ? po.totalPaise : st === 'Partially Paid' ? Math.round(po.totalPaise * 0.5) : 0,
      notes: 'Local demonstration supplier payable.',
      status: st,
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const supplierPayments: SupplierPayment[] = Array.from({ length: 25 }, (_, i) => {
    const bill = supplierBills[i % supplierBills.length]
    return {
      id: `spv-${i + 1}`,
      ref: `SPV-${year}-${pad(i + 1)}`,
      branchId: bill.branchId,
      supplierId: bill.supplierId,
      supplierName: bill.supplierName,
      billId: bill.id,
      billRef: bill.ref,
      paymentDate: relDate(today, -(i % 20)),
      amountPaise: bill.paidPaise || Math.round(bill.totalPaise * 0.5),
      method: pick(['Bank Transfer Recorded', 'UPI Recorded'] as const, i),
      transactionRef: `DEMO-VND-${pad(i + 200)}`,
      status: 'Recorded',
      createdAt: nowISO,
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  // 28. Notifications (50), Documents (12), Activity Logs (25), Settings
  const notifications: AppNotification[] = Array.from({ length: 50 }, (_, i) => {
    const branch = pick(branches, i)
    const cat = pick([
      'Upcoming Class', 'Renewal Reminder', 'Subscription Expiry', 'Waiting List Promotion',
      'Instructor Substitution', 'Make-Up Credit', 'Workshop', 'Invoice', 'Studio Maintenance', 'Low Stock', 'Cash Closing',
    ] as const, i)
    return {
      id: `ntf-${i + 1}`,
      ref: `NTF-${year}-${pad(i + 1)}`,
      branchId: branch.id,
      title: `${cat} – ${branch.city}`,
      message: `Local demonstration alert regarding ${cat.toLowerCase()} operations at ${branch.name}.`,
      category: cat,
      priority: i % 5 === 0 ? 'High' : i % 3 === 0 ? 'Medium' : 'Low',
      isRead: i >= 14,
      linkPath: cat === 'Renewal Reminder' || cat === 'Subscription Expiry' ? '/subscriptions/renewals' : cat === 'Low Stock' ? '/inventory/products' : cat === 'Workshop' ? '/workshops' : '/today',
      status: i >= 14 ? 'Read' : 'Unread',
      createdAt: relDate(today, -(i % 10)) + 'T08:30:00.000Z',
      updatedAt: nowISO,
      createdBy: sysUser,
      updatedBy: sysUser,
    }
  })

  const documents: StudioDocument[] = [
    { id: 'doc-1', ref: `DOC-${year}-0001`, branchId: 'brn-erode', title: 'Monthly Timetable – Erode Studio', category: 'Class Timetables', fileName: 'erode-timetable-demo.pdf', mimeType: 'application/pdf', sizeBytes: 142800, description: 'Printable weekly timetable overview.', version: 1, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'doc-2', ref: `DOC-${year}-0002`, branchId: 'brn-erode', title: 'Subscription Terms Summary (Demo)', category: 'Subscription Summaries', fileName: 'subscription-terms-demo.pdf', mimeType: 'application/pdf', sizeBytes: 98400, description: 'Illustrative membership freeze and renewal rules.', version: 2, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'doc-3', ref: `DOC-${year}-0003`, branchId: 'brn-cbe', title: 'Beginner Workshop Schedule', category: 'Workshop Registrations', fileName: 'beginner-workshop.pdf', mimeType: 'application/pdf', sizeBytes: 112500, description: 'Session outline for upcoming orientation workshop.', version: 1, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
    { id: 'doc-4', ref: `DOC-${year}-0004`, branchId: 'brn-erode', title: 'Instructor Roster – Current Month', category: 'Instructor Schedules', fileName: 'instructor-roster.pdf', mimeType: 'application/pdf', sizeBytes: 88200, description: 'Branch teaching hours summary.', version: 1, status: 'Active', createdAt: nowISO, updatedAt: nowISO, createdBy: sysUser, updatedBy: sysUser },
  ]

  const activityLogs: ActivityLog[] = Array.from({ length: 25 }, (_, i) => ({
    id: `act-${i + 1}`,
    timestamp: relDate(today, -(i % 7)) + 'T09:15:00.000Z',
    userName: pick(demoUsers, i).name,
    module: pick(['Subscriptions', 'Classes', 'Attendance', 'Billing', 'Instructors', 'Operations'], i),
    recordRef: `SUB-${year}-${pad(i + 1)}`,
    action: pick(['Created', 'Updated', 'Recorded', 'Approved', 'Renewed'], i),
    summary: `Local demonstration record action #${i + 1}.`,
    branchId: pick(branches, i).id,
  }))

  const settings: AppSettings = {
    id: 'default',
    studioDisplayName: 'Poeage Yoga Class & Subscription Management System',
    address: '42 Perundurai Road, Erode, Tamil Nadu 638011',
    phone: '+91 98XXX X1001',
    email: 'hello@poeageyoga.example.com',
    taxRef: 'DEMO-GST-33XXXX0000A1Z5',
    currency: 'INR',
    timezone: 'Asia/Kolkata',
    defaultTaxRate: 5,
    defaultGraceDays: 3,
    defaultWaitlistHoldHours: 4,
    defaultPrepMinutes: 10,
    defaultCleaningMinutes: 15,
    renewalReminderDays: 7,
    tableDensity: 'comfortable',
    defaultCalendarView: 'week',
  }

  // Persist everything in bulk
  await db.transaction('rw', db.tables, async () => {
    await db.branches.bulkPut(branches)
    await db.studios.bulkPut(studios)
    await db.demoUsers.bulkPut(demoUsers)
    await db.subscriptionPlans.bulkPut(subscriptionPlans)
    await db.yogaClasses.bulkPut(yogaClasses)
    await db.instructors.bulkPut(instructors)
    await db.staffMembers.bulkPut(staffMembers)
    await db.students.bulkPut(students)
    await db.studentGroups.bulkPut(studentGroups)
    await db.studentFollowUps.bulkPut(studentFollowUps)
    await db.referrals.bulkPut(referrals)
    await db.enquiries.bulkPut(enquiries)
    await db.trialRegistrations.bulkPut(trialRegistrations)
    await db.batches.bulkPut(batches)
    await db.classOccurrences.bulkPut(classOccurrences)
    await db.subscriptions.bulkPut(subscriptions)
    await db.subscriptionRenewals.bulkPut(subscriptionRenewals)
    await db.subscriptionFreezes.bulkPut(subscriptionFreezes)
    await db.subscriptionChanges.bulkPut(subscriptionChanges)
    await db.classCreditTransactions.bulkPut(classCreditTransactions)
    await db.classReservations.bulkPut(classReservations)
    await db.classWaitingList.bulkPut(classWaitingList)
    await db.classAttendance.bulkPut(classAttendance)
    await db.makeupEntitlements.bulkPut(makeupEntitlements)
    await db.privateSessionPackages.bulkPut(privateSessionPackages)
    await db.privateSessions.bulkPut(privateSessions)
    await db.corporateClients.bulkPut(corporateClients)
    await db.corporatePrograms.bulkPut(corporatePrograms)
    await db.workshops.bulkPut(workshops)
    await db.workshopRegistrations.bulkPut(workshopRegistrations)
    await db.retreatPrograms.bulkPut(retreatPrograms)
    await db.instructorSubstitutions.bulkPut(instructorSubstitutions)
    await db.staffAttendance.bulkPut(staffAttendance)
    await db.leaveRequests.bulkPut(leaveRequests)
    await db.instructorCompensation.bulkPut(instructorCompensation)
    await db.staffPayments.bulkPut(staffPayments)
    await db.equipment.bulkPut(equipment)
    await db.resourceAllocations.bulkPut(resourceAllocations)
    await db.cleaningTasks.bulkPut(cleaningTasks)
    await db.maintenanceRecords.bulkPut(maintenanceRecords)
    await db.invoices.bulkPut(invoices)
    await db.studentPayments.bulkPut(studentPayments)
    await db.refunds.bulkPut(refunds)
    await db.offers.bulkPut(offers)
    await db.cashClosings.bulkPut(cashClosings)
    await db.expenses.bulkPut(expenses)
    await db.products.bulkPut(products)
    await db.suppliers.bulkPut(suppliers)
    await db.purchaseOrders.bulkPut(purchaseOrders)
    await db.goodsReceipts.bulkPut(goodsReceipts)
    await db.stockTransfers.bulkPut(stockTransfers)
    await db.supplierBills.bulkPut(supplierBills)
    await db.supplierPayments.bulkPut(supplierPayments)
    await db.notifications.bulkPut(notifications)
    await db.documents.bulkPut(documents)
    await db.activityLogs.bulkPut(activityLogs)
    await db.settings.put(settings)
    await db.sequenceCounters.bulkPut([
      { key: 'student', prefix: 'STU', value: students.length },
      { key: 'enquiry', prefix: 'ENQ', value: enquiries.length },
      { key: 'trial', prefix: 'TRL', value: trialRegistrations.length },
      { key: 'subscription', prefix: 'SUB', value: subscriptions.length },
      { key: 'plan', prefix: 'PLN', value: subscriptionPlans.length },
      { key: 'renewal', prefix: 'REN', value: subscriptionRenewals.length },
      { key: 'freeze', prefix: 'FRZ', value: subscriptionFreezes.length },
      { key: 'batch', prefix: 'BAT', value: batches.length },
      { key: 'occurrence', prefix: 'CLS', value: classOccurrences.length },
      { key: 'reservation', prefix: 'RES', value: classReservations.length },
      { key: 'credit', prefix: 'CRD', value: classCreditTransactions.length },
      { key: 'makeup', prefix: 'MUP', value: makeupEntitlements.length },
      { key: 'instructor', prefix: 'INS', value: instructors.length },
      { key: 'private', prefix: 'PVT', value: privateSessions.length },
      { key: 'workshop', prefix: 'WRK', value: workshops.length },
      { key: 'invoice', prefix: 'INV', value: invoices.length },
      { key: 'payment', prefix: 'PAY', value: studentPayments.length },
      { key: 'expense', prefix: 'EXP', value: expenses.length },
    ])
  })

  return true
}
