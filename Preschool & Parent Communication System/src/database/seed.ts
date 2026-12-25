import { format, subDays, addDays } from 'date-fns';
import { db } from './db';
import { BRAND_CONFIG } from '@/config/brand';
import type {
  Branch, Program, Classroom, Child, Guardian, ChildGuardian, EmergencyContact,
  PickupAuthorization, ConsentRecord, ConsentCategory, Enquiry, CentreVisit,
  WaitingListEntry, AttendanceSession, DailyCareEvent, MealRecord, NapRecord,
  HygieneRecord, MoodObservation, DailyReport, DailyRoutine, LearningTheme,
  LearningActivity, DevelopmentObservation, PortfolioItem, ParentMeeting,
  WellnessRecord, IncidentReport, SafeguardingRecord, Message, Announcement,
  MediaAlbum, ParentRequest, DaycareEnrollment, ExtendedCareRecord, FeeStructure,
  FeeDemand, PaymentRecord, ExpenseRecord, StaffMember, PayrollRecord, MealPlanItem,
  TransportRoute, TransportEvent, SchoolEvent, InventoryItem, MaintenanceTask,
  VisitorRecord, ApprovalRequest, NotificationItem, ActivityLog, InstitutionSettings,
} from '@/types';

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const CHILD_FIRST_NAMES = [
  'Aarav', 'Diya', 'Vihaan', 'Ananya', 'Reyansh', 'Meera', 'Arjun', 'Kavya',
  'Siddharth', 'Nithya', 'Rohan', 'Iniya', 'Pranav', 'Aadhya', 'Karthik', 'Harini',
  'Aditya', 'Sahana', 'Rithvik', 'Tanvi', 'Dharun', 'Shreya', 'Nikhil', 'Yazhini',
  'Aryan', 'Riya', 'Kavin', 'Oviya', 'Surya', 'Maya', 'Ishaan', 'Pavi',
  'Dev', 'Vaishnavi', 'Vivaan', 'Anika', 'Akash', 'Keerthi', 'Tejas', 'Nila',
];

const LAST_NAMES = [
  'Nair', 'Subramanian', 'Krishnan', 'Raman', 'Sundaram', 'Venkatesh',
  'Iyer', 'Menon', 'Selvam', 'Murugan', 'Babu', 'Rajesh', 'Narayanan',
  'Palanisamy', 'Senthil', 'Kumar', 'Gopal', 'Shankar', 'Anand', 'Prasad',
];

const AVATAR_COLORS = [
  '#277D76', '#8875C7', '#D97757', '#3B82A6', '#5E9A6E', '#C98A2E', '#9B6B9E', '#2B8A7E',
];

const STAFF_NAMES = [
  'Meenakshi Sundaram', 'Anitha Krishnan', 'Senthil Kumar', 'Lakshmi Narayanan',
  'Divya Bharathi', 'Priya Venkatesh', 'Kavitha Rajan', 'Revathi Balasubramanian',
  'Nandhini Selvam', 'Deepika Mohan', 'Shanthi Palanisamy', 'Vasanthi Murugan',
  'Dr. Uma Maheshwari', 'Jeyanthi R.', 'Balaji Subramanian', 'Murugesan K.',
  'Selvi Natarajan', 'Ramesh Babu', 'Gayathri Devi', 'Sujatha Menon',
  'Padma Iyer', 'Vijayalakshmi S.', 'Saravanan P.', 'Malathi D.',
  'Bhavani K.', 'Sangeetha R.', 'Pradeep V.', 'Sivakumar M.',
  'Chitra L.', 'Kalpana N.', 'Rajendran T.', 'Usha Rani',
  'Hema Malini', 'Rekha S.', 'Velmurugan P.', 'Sumathi K.',
  'Aishwarya R.', 'Muthulakshmi G.', 'Karthikayan S.', 'Padmini B.',
];

const LEARNING_AREAS = [
  'Language and communication',
  'Early literacy',
  'Early numeracy',
  'Creative expression',
  'Fine motor activities',
  'Gross motor activities',
  'Social participation',
  'Emotional expression',
  'Exploration and discovery',
  'Music and movement',
  'Practical life activities',
];

const CONSENT_CATEGORIES: ConsentCategory[] = [
  'internal_photo',
  'parent_only_media',
  'group_activity',
  'outdoor_activity',
  'field_trip',
  'transport',
  'optional_event',
  'digital_portfolio',
];

export async function ensureSeeded(): Promise<void> {
  const existing = await db.settings.get('default');
  if (existing) return;
  await seedDatabase();
}

export async function resetAndReseedDatabase(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    for (const table of db.tables) {
      await table.clear();
    }
  });
  await seedDatabase();
}

export async function seedDatabase(): Promise<void> {
  const rand = mulberry32(20261221);
  const pick = <T,>(arr: T[]): T => arr[Math.floor(rand() * arr.length)];
  const now = new Date().toISOString();
  const today = format(new Date(), 'yyyy-MM-dd');
  const base = {
    createdAt: now,
    updatedAt: now,
    createdBy: 'SYSTEM-SEED',
    updatedBy: 'SYSTEM-SEED',
    archivedAt: null,
  };

  const settings: InstitutionSettings = {
    id: 'default',
    institutionName: BRAND_CONFIG.demoInstitutionName,
    address: '14 Fairlands Main Road, Salem, Tamil Nadu 636016 (Fictional Demo Address)',
    phone: '0000-000-0100 (Demo)',
    email: 'demo@littlesteps360.example',
    directorName: 'Anitha Krishnan',
    operatingHours: '08:00 AM – 06:30 PM (Mon–Sat)',
    academicSession: BRAND_CONFIG.defaultAcademicSession,
    currency: 'INR',
    lateArrivalThresholdMins: 15,
    pickupReminderThresholdMins: 15,
    defaultGracePeriodMins: 15,
    defaultCoverageTarget: 8,
    consentPolicyVersion: 'v2026.1',
    parentReadingSize: 'normal',
    tableDensity: 'comfortable',
    updatedAt: now,
  };

  const branches: Branch[] = [
    {
      ...base,
      id: 'BR-SALEM',
      code: 'SLM',
      name: 'Salem Centre',
      city: 'Salem',
      address: '14 Fairlands Main Road, Salem (Demo)',
      phone: '0000-000-0101',
      email: 'salem@littlesteps360.example',
      directorName: 'Anitha Krishnan',
      operatingHours: '08:00 AM – 06:30 PM',
      capacity: 110,
      status: 'active',
    },
    {
      ...base,
      id: 'BR-ERODE',
      code: 'ERD',
      name: 'Erode Centre',
      city: 'Erode',
      address: '28 Perundurai Road, Erode (Demo)',
      phone: '0000-000-0102',
      email: 'erode@littlesteps360.example',
      directorName: 'Senthil Kumar',
      operatingHours: '08:15 AM – 06:00 PM',
      capacity: 90,
      status: 'active',
    },
  ];

  const programs: Program[] = [
    { ...base, id: 'PRG-TOD', code: 'TOD', name: 'Toddler Group', ageRangeLabel: '1.5 – 2 yrs', careModel: 'preschool', operatingHours: '09:30 – 12:30', curriculumFramework: 'Sensory Play', maxEnrollment: 24, monthlyFeePaise: 420000, targetRatio: 5, description: 'Warm sensory exploration and gentle settling-in routines.', status: 'active' },
    { ...base, id: 'PRG-PG', code: 'PG', name: 'Playgroup', ageRangeLabel: '2 – 3 yrs', careModel: 'preschool', operatingHours: '09:15 – 12:30', curriculumFramework: 'Play-Based', maxEnrollment: 30, monthlyFeePaise: 380000, targetRatio: 6, description: 'Guided free play, rhymes, movement, and early social sharing.', status: 'active' },
    { ...base, id: 'PRG-NUR', code: 'NUR', name: 'Nursery', ageRangeLabel: '3 – 4 yrs', careModel: 'preschool', operatingHours: '09:00 – 12:45', curriculumFramework: 'Blended Montessori', maxEnrollment: 36, monthlyFeePaise: 400000, targetRatio: 8, description: 'Early language, tactile numeracy, craft, and discovery themes.', status: 'active' },
    { ...base, id: 'PRG-PKG', code: 'PKG', name: 'Pre-KG', ageRangeLabel: '3.5 – 4.5 yrs', careModel: 'preschool', operatingHours: '09:00 – 01:00', curriculumFramework: 'Inquiry Play', maxEnrollment: 30, monthlyFeePaise: 430000, targetRatio: 8, description: 'Foundational pre-writing, storytelling, and group projects.', status: 'active' },
    { ...base, id: 'PRG-LKG', code: 'LKG', name: 'LKG', ageRangeLabel: '4 – 5 yrs', careModel: 'preschool', operatingHours: '09:00 – 01:30', curriculumFramework: 'Early Years Core', maxEnrollment: 36, monthlyFeePaise: 450000, targetRatio: 10, description: 'Phonics readiness, hands-on math, and creative expression.', status: 'active' },
    { ...base, id: 'PRG-UKG', code: 'UKG', name: 'UKG', ageRangeLabel: '5 – 6 yrs', careModel: 'preschool', operatingHours: '09:00 – 01:45', curriculumFramework: 'School Readiness', maxEnrollment: 30, monthlyFeePaise: 480000, targetRatio: 10, description: 'Confident communication, collaborative learning, and readiness.', status: 'active' },
    { ...base, id: 'PRG-FDC', code: 'FDC', name: 'Full-Day Care', ageRangeLabel: '1.5 – 6 yrs', careModel: 'daycare', operatingHours: '08:30 – 05:30', curriculumFramework: 'Preschool + Care', maxEnrollment: 30, monthlyFeePaise: 720000, targetRatio: 6, description: 'Integrated morning learning with structured meals, rest, and play.', status: 'active' },
    { ...base, id: 'PRG-EDC', code: 'EDC', name: 'Extended-Day Care', ageRangeLabel: '2 – 8 yrs', careModel: 'extended_care', operatingHours: '01:00 – 06:30', curriculumFramework: 'After-School Care', maxEnrollment: 25, monthlyFeePaise: 320000, targetRatio: 8, description: 'Afternoon snacks, rest, supervised play, and homework support.', status: 'active' },
  ];

  const classroomDefs = [
    { id: 'CLS-01', code: 'SLM-PG1', name: 'Sunshine Playgroup', branchId: 'BR-SALEM', programId: 'PRG-PG', capacity: 16, roomLabel: 'Room A1' },
    { id: 'CLS-02', code: 'SLM-NUR1', name: 'Lotus Nursery', branchId: 'BR-SALEM', programId: 'PRG-NUR', capacity: 18, roomLabel: 'Room A2' },
    { id: 'CLS-03', code: 'SLM-PKG1', name: 'Banyan Pre-KG', branchId: 'BR-SALEM', programId: 'PRG-PKG', capacity: 18, roomLabel: 'Room A3' },
    { id: 'CLS-04', code: 'SLM-LKG1', name: 'Mango LKG', branchId: 'BR-SALEM', programId: 'PRG-LKG', capacity: 20, roomLabel: 'Room B1' },
    { id: 'CLS-05', code: 'SLM-UKG1', name: 'Jasmine UKG', branchId: 'BR-SALEM', programId: 'PRG-UKG', capacity: 18, roomLabel: 'Room B2' },
    { id: 'CLS-06', code: 'SLM-TOD1', name: 'Tiny Steps Toddler', branchId: 'BR-SALEM', programId: 'PRG-TOD', capacity: 12, roomLabel: 'Room C1' },
    { id: 'CLS-07', code: 'SLM-DC1', name: 'Rainbow Daycare', branchId: 'BR-SALEM', programId: 'PRG-FDC', capacity: 16, roomLabel: 'Room C2' },
    { id: 'CLS-08', code: 'ERD-PG1', name: 'Pebbles Playgroup', branchId: 'BR-ERODE', programId: 'PRG-PG', capacity: 16, roomLabel: 'East 1' },
    { id: 'CLS-09', code: 'ERD-NUR1', name: 'Sunflower Nursery', branchId: 'BR-ERODE', programId: 'PRG-NUR', capacity: 18, roomLabel: 'East 2' },
    { id: 'CLS-10', code: 'ERD-LKG1', name: 'Tulip LKG', branchId: 'BR-ERODE', programId: 'PRG-LKG', capacity: 20, roomLabel: 'East 3' },
    { id: 'CLS-11', code: 'ERD-UKG1', name: 'Marigold UKG', branchId: 'BR-ERODE', programId: 'PRG-UKG', capacity: 16, roomLabel: 'East 4' },
    { id: 'CLS-12', code: 'ERD-DC1', name: 'Harmony Daycare', branchId: 'BR-ERODE', programId: 'PRG-FDC', capacity: 16, roomLabel: 'East 5' },
  ];

  // 40 Staff
  const staffRoles = [
    'Principal', 'Lead teacher', 'Lead teacher', 'Assistant teacher', 'Assistant teacher',
    'Caregiver', 'Daycare assistant', 'Receptionist', 'Kitchen staff', 'Driver',
    'Transport attendant', 'Administrator', 'Cleaner',
  ];
  const staff: StaffMember[] = STAFF_NAMES.map((name, i) => {
    const branchId = i < 24 ? 'BR-SALEM' : 'BR-ERODE';
    const cls = classroomDefs[i % classroomDefs.length];
    const role = i === 0 ? 'Principal' : i === 1 ? 'Centre Director' : i === 2 ? 'Branch Manager' : staffRoles[i % staffRoles.length];
    const attRoll = rand();
    const attendanceToday: StaffMember['attendanceToday'] =
      attRoll < 0.8 ? 'present' : attRoll < 0.9 ? 'leave' : attRoll < 0.96 ? 'off_duty' : 'absent';
    return {
      ...base,
      id: `STF-${String(i + 1).padStart(3, '0')}`,
      staffCode: `LS-${String(101 + i)}`,
      name,
      role,
      branchId,
      classroomId: role.includes('teacher') || role.includes('Caregiver') || role.includes('Daycare') ? cls.id : undefined,
      qualificationRef: role.includes('teacher') ? 'ECCEd / B.Ed (Demo Ref)' : 'Orientation Completed (Demo)',
      experienceYears: 2 + Math.floor(rand() * 10),
      joiningDate: format(subDays(new Date(), 180 + Math.floor(rand() * 1100)), 'yyyy-MM-dd'),
      shiftName: i % 3 === 0 ? 'Morning Shift' : i % 3 === 1 ? 'Full Day Shift' : 'Extended Shift',
      shiftStart: i % 3 === 2 ? '10:00' : '08:30',
      shiftEnd: i % 3 === 0 ? '14:30' : i % 3 === 1 ? '17:00' : '18:30',
      basicSalaryPaise: (role === 'Principal' || role === 'Centre Director' ? 42000 : role === 'Lead teacher' ? 24000 : 16500) * 100,
      attendanceToday,
      employmentStatus: attendanceToday === 'leave' ? 'on_leave' : 'active',
      trainingCompletedCount: 4 + Math.floor(rand() * 5),
      trainingDueCount: rand() < 0.25 ? 1 : 0,
    };
  });

  const classrooms: Classroom[] = classroomDefs.map((c, idx) => ({
    ...base,
    ...c,
    leadTeacherId: staff[(idx + 4) % staff.length].id,
    assistantIds: [staff[(idx + 12) % staff.length].id],
    expectedArrival: '09:00',
    expectedDeparture: c.programId === 'PRG-FDC' ? '17:30' : '13:00',
    status: 'active',
  }));

  // 150 Children
  const children: Child[] = [];
  const guardians: Guardian[] = [];
  const childGuardians: ChildGuardian[] = [];
  const emergencyContacts: EmergencyContact[] = [];
  const pickupAuthorizations: PickupAuthorization[] = [];
  const consentRecords: ConsentRecord[] = [];
  const wellnessRecords: WellnessRecord[] = [];

  const allergyExamples = [
    { ingredient: 'Peanuts', desc: 'Guardian-provided peanut avoidance note (fictional demo).' },
    { ingredient: 'Dairy', desc: 'Prefers lactose-free alternative for snacks (fictional demo).' },
    { ingredient: 'Egg', desc: 'No egg items during group snack service (fictional demo).' },
  ];

  let gCounter = 1;
  let paCounter = 1;
  let ecCounter = 1;
  let cCounter = 1;

  for (let i = 0; i < 150; i++) {
    const firstName = CHILD_FIRST_NAMES[i % CHILD_FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 3) % LAST_NAMES.length];
    const cls = classrooms[i % classrooms.length];
    const prog = programs.find((p) => p.id === cls.programId)!;
    const ageMonths =
      prog.id === 'PRG-TOD' ? 20 + (i % 6)
      : prog.id === 'PRG-PG' ? 28 + (i % 10)
      : prog.id === 'PRG-NUR' ? 38 + (i % 10)
      : prog.id === 'PRG-PKG' ? 44 + (i % 8)
      : prog.id === 'PRG-LKG' ? 50 + (i % 10)
      : prog.id === 'PRG-UKG' ? 62 + (i % 10)
      : 36 + (i % 24);
    const dob = format(subDays(new Date(), ageMonths * 30 + (i % 27)), 'yyyy-MM-dd');
    const hasAllergy = i % 14 === 0;
    const allergy = hasAllergy ? allergyExamples[i % allergyExamples.length] : undefined;
    const statusRoll = rand();
    const enrollmentStatus: Child['enrollmentStatus'] =
      i < 138 ? 'active' : statusRoll < 0.4 ? 'on_leave' : statusRoll < 0.7 ? 'paused' : 'withdrawn';
    const childId = `CH-${String(i + 1).padStart(3, '0')}`;

    children.push({
      ...base,
      id: childId,
      childCode: `Poeage-${2026}-${String(i + 1).padStart(3, '0')}`,
      firstName,
      displayName: `${firstName} ${lastName}`,
      preferredName: firstName,
      dob,
      gender: i % 2 === 0 ? 'girl' : 'boy',
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
      branchId: cls.branchId,
      programId: cls.programId,
      classroomId: cls.id,
      joiningDate: format(subDays(new Date(), 45 + Math.floor(rand() * 300)), 'yyyy-MM-dd'),
      careSchedule: prog.careModel === 'daycare' ? 'Full-Day' : i % 5 === 0 ? 'Extended-Day' : 'Half-Day',
      enrollmentStatus,
      hasAllergyAlert: hasAllergy,
      allergySummaryRestricted: allergy ? `${allergy.ingredient} alert (demo)` : undefined,
      birthdayOptIn: i % 7 !== 0,
      notes: i % 9 === 0 ? 'Enjoys block building and morning circle stories.' : '',
    });

    if (allergy) {
      wellnessRecords.push({
        ...base,
        id: `WEL-${String(wellnessRecords.length + 1).padStart(3, '0')}`,
        childId,
        date: today,
        recordType: 'Allergy information',
        ingredientRef: allergy.ingredient,
        description: allergy.desc,
        parentInstruction: 'Notify authorized teacher before serving alternate snack (demo reminder only).',
        reviewedDate: format(subDays(new Date(), 15), 'yyyy-MM-dd'),
        recordedBy: 'Sister Jeyanthi',
        status: 'active',
      });
    }

    // Primary guardian
    const g1Id = `GD-${String(gCounter).padStart(3, '0')}`;
    const g1Name = i === 0 ? 'Suresh Nair' : `${pick(['Ramesh', 'Karthik', 'Suresh', 'Arun', 'Mohan', 'Ganesh', 'Vijay', 'Rajesh', 'Dinesh', 'Prakash'])} ${lastName}`;
    guardians.push({
      ...base,
      id: g1Id,
      guardianCode: `GRD-${String(gCounter).padStart(3, '0')}`,
      name: g1Name,
      relationship: 'Father',
      phone: `0000-00-${String(1000 + gCounter).slice(-4)}`,
      email: `parent${gCounter}@demo.example`,
      communicationPreference: 'App Demo',
      authorizedCommunication: true,
      authorizedPickup: true,
      branchId: cls.branchId,
      status: 'active',
    });
    childGuardians.push({
      ...base,
      id: `CG-${childId}-${g1Id}`,
      childId,
      guardianId: g1Id,
      relationship: 'Father',
      isPrimary: true,
      canReceiveUpdates: true,
      canPickup: true,
    });
    pickupAuthorizations.push({
      ...base,
      id: `PA-${String(paCounter).padStart(3, '0')}`,
      authCode: `PKU-${String(paCounter).padStart(4, '0')}`,
      childId,
      personName: g1Name,
      relationship: 'Father',
      contactRef: `0000-00-${String(1000 + gCounter).slice(-4)}`,
      authorizationType: 'regular',
      startDate: '2026-04-01',
      endDate: '2027-03-31',
      parentApprovalRef: `APR-DEMO-${i + 1}`,
      verificationNotes: 'Follow centre physical handover verification policy.',
      status: 'active',
    });
    paCounter++;
    gCounter++;

    // Second guardian for ~70 children to reach ~220 guardians
    if (i < 70) {
      const g2Id = `GD-${String(gCounter).padStart(3, '0')}`;
      const g2Name = i === 0 ? 'Kavya Nair' : `${pick(['Lakshmi', 'Kavya', 'Ananya', 'Divya', 'Revathi', 'Priya', 'Meera', 'Deepa', 'Sangeetha', 'Swathi'])} ${lastName}`;
      guardians.push({
        ...base,
        id: g2Id,
        guardianCode: `GRD-${String(gCounter).padStart(3, '0')}`,
        name: g2Name,
        relationship: 'Mother',
        phone: `0000-00-${String(1000 + gCounter).slice(-4)}`,
        email: `parent${gCounter}@demo.example`,
        communicationPreference: 'App Demo',
        authorizedCommunication: true,
        authorizedPickup: true,
        branchId: cls.branchId,
        status: 'active',
      });
      childGuardians.push({
        ...base,
        id: `CG-${childId}-${g2Id}`,
        childId,
        guardianId: g2Id,
        relationship: 'Mother',
        isPrimary: false,
        canReceiveUpdates: true,
        canPickup: true,
      });
      pickupAuthorizations.push({
        ...base,
        id: `PA-${String(paCounter).padStart(3, '0')}`,
        authCode: `PKU-${String(paCounter).padStart(4, '0')}`,
        childId,
        personName: g2Name,
        relationship: 'Mother',
        contactRef: `0000-00-${String(1000 + gCounter).slice(-4)}`,
        authorizationType: i % 10 === 0 ? 'temporary' : 'regular',
        startDate: '2026-04-01',
        endDate: i % 10 === 0 ? format(subDays(new Date(), 3), 'yyyy-MM-dd') : '2027-03-31',
        parentApprovalRef: `APR-DEMO-M-${i + 1}`,
        verificationNotes: 'Demo authorization record only.',
        status: i % 10 === 0 ? 'expired' : i === 2 ? 'revoked' : 'active',
      });
      paCounter++;
      gCounter++;
    }

    // Add extra revoked/pending demo pickup auths for testing
    if (i < 30) {
      pickupAuthorizations.push({
        ...base,
        id: `PA-${String(paCounter).padStart(3, '0')}`,
        authCode: `PKU-${String(paCounter).padStart(4, '0')}`,
        childId,
        personName: `${pick(['Raghavan', 'Sundar', 'Kamala', 'Vikram'])} ${lastName}`,
        relationship: i % 2 === 0 ? 'Grandparent' : 'Authorized relative',
        contactRef: `0000-99-${String(2000 + paCounter).slice(-4)}`,
        authorizationType: i % 3 === 0 ? 'one_time' : 'temporary',
        startDate: format(subDays(new Date(), 5), 'yyyy-MM-dd'),
        endDate: format(addDays(new Date(), i % 4 === 0 ? -1 : 10), 'yyyy-MM-dd'),
        parentApprovalRef: `APR-TEMP-${paCounter}`,
        verificationNotes: 'Physical verification required at centre desk.',
        status: i % 5 === 0 ? 'revoked' : i % 4 === 0 ? 'expired' : i % 3 === 0 ? 'pending_review' : 'active',
      });
      paCounter++;
    }

    emergencyContacts.push({
      ...base,
      id: `EC-${String(ecCounter++).padStart(3, '0')}`,
      childId,
      name: `${pick(['Balaji', 'Shanthi', 'Raghu', 'Vidya'])} ${lastName}`,
      relationship: 'Grandparent',
      contactRef: `0000-88-${String(3000 + i).slice(-4)}`,
      priorityOrder: 1,
      availabilityNotes: 'Daytime fictional contact (does not authorize pickup).',
      status: 'active',
    });

    // Consent records (3-4 per child across all categories)
    const catsToSeed = i < 15 ? CONSENT_CATEGORIES : CONSENT_CATEGORIES.slice(0, 4);
    for (const cat of catsToSeed) {
      const decRoll = rand();
      const decision: ConsentRecord['decision'] =
        decRoll < 0.72 ? 'granted' : decRoll < 0.85 ? 'pending' : decRoll < 0.94 ? 'denied' : 'withdrawn';
      consentRecords.push({
        ...base,
        id: `CNS-${String(cCounter++).padStart(4, '0')}`,
        childId,
        guardianId: g1Id,
        category: cat,
        decision,
        effectiveDate: '2026-04-01',
        expiryDate: '2027-03-31',
        policyVersion: 'v2026.1',
        recordedBy: 'Priya Venkatesh',
        status: decision === 'withdrawn' ? 'withdrawn' : 'active',
      });
    }
  }

  // Ensure CH-001 has a clear second child linked to GD-001 for parent sibling switching demo
  childGuardians.push({
    ...base,
    id: 'CG-CH-002-GD-001',
    childId: 'CH-002',
    guardianId: 'GD-001',
    relationship: 'Father',
    isPrimary: true,
    canReceiveUpdates: true,
    canPickup: true,
  });

  // Enquiries (80) & Visits (25) & Waiting List (30)
  const enquiryStatuses: Enquiry['status'][] = [
    'new', 'contacted', 'visit_scheduled', 'visit_completed',
    'application_pending', 'admission_pending', 'confirmed', 'waiting_list', 'not_proceeding',
  ];
  const enquiries: Enquiry[] = Array.from({ length: 80 }, (_, i) => {
    const br = i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE';
    const prog = programs[i % 6];
    const d = format(subDays(new Date(), Math.floor(rand() * 45)), 'yyyy-MM-dd');
    return {
      ...base,
      id: `ENQ-${String(i + 1).padStart(3, '0')}`,
      enquiryCode: `ENQ-26-${String(i + 1).padStart(3, '0')}`,
      enquiryDate: d,
      parentName: `${pick(['Suresh', 'Preethi', 'Aravind', 'Janani', 'Vikram', 'Neha', 'Karthik', 'Roshni'])} ${pick(LAST_NAMES)}`,
      contactNumber: `0000-77-${String(4000 + i).slice(-4)}`,
      email: `enq${i + 1}@demo.example`,
      childDisplayName: CHILD_FIRST_NAMES[(i + 5) % CHILD_FIRST_NAMES.length],
      approxAge: prog.ageRangeLabel,
      preferredProgramId: prog.id,
      preferredBranchId: br,
      preferredJoiningDate: format(addDays(new Date(), 15 + (i % 60)), 'yyyy-MM-dd'),
      careRequirement: i % 3 === 0 ? 'Full-Day' : 'Half-Day',
      source: pick(['Walk-in', 'Website', 'Phone', 'Parent referral', 'Social media', 'Community event']),
      assignedStaffId: staff[6].id,
      followUpDate: format(addDays(new Date(), (i % 10) - 2), 'yyyy-MM-dd'),
      notes: 'Parent asked about classroom routines, meal plan, and transition settling-in.',
      status: enquiryStatuses[i % enquiryStatuses.length],
    };
  });

  const centreVisits: CentreVisit[] = enquiries.slice(0, 24).map((enq, i) => ({
    ...base,
    id: `VIS-${String(i + 1).padStart(3, '0')}`,
    enquiryId: enq.id,
    parentName: enq.parentName,
    branchId: enq.preferredBranchId,
    programId: enq.preferredProgramId,
    counsellorId: staff[6].id,
    visitDate: format(addDays(new Date(), (i % 12) - 4), 'yyyy-MM-dd'),
    startTime: `${String(10 + (i % 5)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
    durationMins: 30,
    purpose: i % 3 === 0 ? 'Daycare information meeting' : 'Centre tour & orientation',
    questions: 'Asked about outdoor play schedule and nap supervision.',
    outcome: i < 10 ? 'Positive interest; application shared.' : '',
    followUpDate: format(addDays(new Date(), 3 + (i % 5)), 'yyyy-MM-dd'),
    status: i < 10 ? 'completed' : i < 20 ? 'scheduled' : 'rescheduled',
  }));

  const waitingList: WaitingListEntry[] = Array.from({ length: 30 }, (_, i) => ({
    ...base,
    id: `WL-${String(i + 1).padStart(3, '0')}`,
    enquiryId: enquiries[(i + 20) % enquiries.length].id,
    childRefName: `${CHILD_FIRST_NAMES[(i + 11) % CHILD_FIRST_NAMES.length]} ${LAST_NAMES[(i + 2) % LAST_NAMES.length]}`,
    programId: programs[i % 6].id,
    branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
    desiredStartDate: format(addDays(new Date(), 20 + i * 2), 'yyyy-MM-dd'),
    careSchedule: i % 3 === 0 ? 'Full-Day' : 'Half-Day',
    priority: i % 5 === 0 ? 'sibling' : i % 7 === 0 ? 'high' : 'normal',
    assignedStaffId: staff[6].id,
    notes: 'Waiting for classroom seat availability review.',
    status: i < 14 ? 'waiting' : i < 20 ? 'space_available' : i < 25 ? 'offer_recorded' : 'accepted',
  }));

  // Attendance sessions (today for all 138 active + past 6 days for trend charts)
  const attendanceSessions: AttendanceSession[] = [];
  const dailyCareEvents: DailyCareEvent[] = [];
  const mealRecords: MealRecord[] = [];
  const napRecords: NapRecord[] = [];
  const hygieneRecords: HygieneRecord[] = [];
  const moodObservations: MoodObservation[] = [];
  const dailyReports: DailyReport[] = [];

  const activeChildren = children.filter((c) => c.enrollmentStatus === 'active');

  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const dateStr = format(subDays(new Date(), dayOffset), 'yyyy-MM-dd');
    const isToday = dayOffset === 0;
    const sampleChildren = isToday ? activeChildren : activeChildren.slice(0, 85);

    for (let idx = 0; idx < sampleChildren.length; idx++) {
      const child = sampleChildren[idx];
      const cls = classrooms.find((c) => c.id === child.classroomId)!;
      const teacher = staff.find((s) => s.id === cls.leadTeacherId) ?? staff[7];
      const roll = rand();

      let status: AttendanceSession['status'];
      let checkInTime: string | undefined;
      let checkOutTime: string | undefined;
      let lateArrivalMinutes = 0;
      const latePickupMinutes = 0;

      if (isToday) {
        if (idx === 0 || roll < 0.56) {
          status = 'checked_in';
          checkInTime = `08:${String(45 + (idx % 14)).padStart(2, '0')}`;
        } else if (roll < 0.68) {
          status = 'late_arrival';
          lateArrivalMinutes = 18 + (idx % 20);
          checkInTime = `09:${String(lateArrivalMinutes).padStart(2, '0')}`;
        } else if (roll < 0.82) {
          status = 'checked_out';
          checkInTime = '08:52';
          checkOutTime = '13:05';
        } else if (roll < 0.91) {
          status = 'absent';
        } else {
          status = 'not_arrived';
        }
      } else {
        if (roll < 0.86) {
          status = 'checked_out';
          checkInTime = `08:${String(48 + (idx % 12)).padStart(2, '0')}`;
          checkOutTime = cls.programId === 'PRG-FDC' ? '17:20' : '13:08';
        } else {
          status = 'absent';
        }
      }

      const sessId = `ATT-${dateStr}-${child.id}`;
      attendanceSessions.push({
        ...base,
        id: sessId,
        childId: child.id,
        branchId: child.branchId,
        classroomId: child.classroomId,
        date: dateStr,
        expectedArrival: cls.expectedArrival,
        expectedDeparture: cls.expectedDeparture,
        checkInTime,
        checkOutTime,
        checkInBy: checkInTime ? teacher.name : undefined,
        checkOutBy: checkOutTime ? teacher.name : undefined,
        accompanyingPerson: checkInTime ? 'Primary Guardian (Demo)' : undefined,
        pickupPersonName: checkOutTime ? 'Authorized Guardian (Demo)' : undefined,
        handoverVerifiedBy: checkOutTime ? 'Reception Desk (Demo)' : undefined,
        lateArrivalMinutes,
        latePickupMinutes,
        status,
      });

      if (isToday && checkInTime && idx < 65) {
        // Check-in care event
        dailyCareEvents.push({
          ...base,
          id: `DCE-${dateStr}-${child.id}-1`,
          childId: child.id,
          classroomId: child.classroomId,
          branchId: child.branchId,
          date: dateStr,
          eventTime: checkInTime,
          eventType: 'check_in',
          title: 'Arrived at Centre',
          description: `${child.preferredName} was checked in by ${teacher.name}.`,
          recordedBy: teacher.name,
          visibility: 'parent_visible',
          status: 'published',
        });

        // Morning snack
        const intake = pick<MealRecord['intakeObservation']>(['Ate all served', 'Ate most', 'Ate some']);
        mealRecords.push({
          ...base,
          id: `ML-${dateStr}-${child.id}-1`,
          childId: child.id,
          classroomId: child.classroomId,
          date: dateStr,
          mealTime: '10:30',
          mealType: 'Morning snack',
          foodServed: 'Ragi porridge & banana slices',
          intakeObservation: intake,
          recordedBy: teacher.name,
          notes: child.hasAllergyAlert ? 'Reviewed allergy reference before serving.' : '',
          allergyWarningShown: child.hasAllergyAlert,
        });
        dailyCareEvents.push({
          ...base,
          id: `DCE-${dateStr}-${child.id}-2`,
          childId: child.id,
          classroomId: child.classroomId,
          branchId: child.branchId,
          date: dateStr,
          eventTime: '10:30',
          eventType: 'snack',
          title: 'Morning Snack',
          description: `Ragi porridge & banana slices — ${intake}.`,
          recordedBy: teacher.name,
          visibility: 'parent_visible',
          status: 'published',
        });

        // Learning activity
        const actTitle = pick([
          'Colour sorting with wooden blocks',
          'Morning storytelling circle',
          'Leaf printing art craft',
          'Music & rhythm movement',
          'Counting shells and pebbles',
        ]);
        dailyCareEvents.push({
          ...base,
          id: `DCE-${dateStr}-${child.id}-3`,
          childId: child.id,
          classroomId: child.classroomId,
          branchId: child.branchId,
          date: dateStr,
          eventTime: '11:15',
          eventType: 'learning',
          title: 'Learning Activity',
          description: `${child.preferredName} participated in "${actTitle}".`,
          recordedBy: teacher.name,
          visibility: 'parent_visible',
          status: 'published',
        });

        // Nap for daycare or subset
        if (idx % 2 === 0 || child.careSchedule === 'Full-Day') {
          napRecords.push({
            ...base,
            id: `NP-${dateStr}-${child.id}`,
            childId: child.id,
            classroomId: child.classroomId,
            date: dateStr,
            restStart: '13:30',
            restEnd: '14:45',
            durationMins: 75,
            restStatus: idx % 5 === 0 ? 'quiet_rest' : 'completed',
            caregiverId: teacher.id,
            notes: 'Settled peacefully for rest period.',
          });
          dailyCareEvents.push({
            ...base,
            id: `DCE-${dateStr}-${child.id}-4`,
            childId: child.id,
            classroomId: child.classroomId,
            branchId: child.branchId,
            date: dateStr,
            eventTime: '13:30',
            eventType: 'nap',
            title: 'Rest & Nap Period',
            description: 'Rested from 13:30 to 14:45 (1h 15m).',
            recordedBy: teacher.name,
            visibility: 'parent_visible',
            status: 'published',
          });
        }

        // Hygiene (restricted staff_only for toileting details)
        if (idx < 35) {
          hygieneRecords.push({
            ...base,
            id: `HYG-${dateStr}-${child.id}`,
            childId: child.id,
            classroomId: child.classroomId,
            date: dateStr,
            time: '11:45',
            careType: idx % 3 === 0 ? 'Handwashing' : 'Toilet visit',
            notes: idx % 3 === 0 ? 'Washed hands before lunch.' : 'Assisted routine visit.',
            recordedBy: teacher.name,
            visibility: idx % 3 === 0 ? 'parent_summary' : 'staff_only',
          });
        }

        // Mood
        if (idx < 45) {
          const mood = pick<MoodObservation['mood']>(['Cheerful', 'Calm', 'Engaged', 'Quiet']);
          moodObservations.push({
            ...base,
            id: `MD-${dateStr}-${child.id}`,
            childId: child.id,
            classroomId: child.classroomId,
            date: dateStr,
            time: '12:00',
            mood,
            context: 'Mid-morning play',
            supportProvided: 'Positive verbal encouragement',
            recordedBy: teacher.name,
            visibility: 'parent_visible',
          });
        }

        // Daily report
        dailyReports.push({
          ...base,
          id: `DR-${dateStr}-${child.id}`,
          childId: child.id,
          classroomId: child.classroomId,
          branchId: child.branchId,
          date: dateStr,
          attendanceSummary: `Checked in at ${checkInTime}${checkOutTime ? `, checked out at ${checkOutTime}` : ' (on site as recorded)'}.`,
          mealsSummary: `Morning snack: ${intake}.`,
          napSummary: idx % 2 === 0 || child.careSchedule === 'Full-Day' ? '13:30 – 14:45 (1h 15m).' : 'Not recorded.',
          learningSummary: actTitle,
          moodSummary: idx < 45 ? 'Observed cheerful and engaged during group activities.' : 'Not recorded.',
          teacherSummary: `${child.preferredName} had a steady, engaging morning with classmates.`,
          status: idx < 38 ? 'published' : idx < 52 ? 'draft' : 'pending_review',
          publishedBy: idx < 38 ? teacher.name : undefined,
        });
      }
    }
  }

  // Daily routines
  const dailyRoutines: DailyRoutine[] = classrooms.flatMap((cls) => [
    { ...base, id: `RT-${cls.id}-1`, classroomId: cls.id, activityType: 'Arrival', title: 'Warm Welcome & Settling In', startTime: '08:45', endTime: '09:15', responsibleStaff: staff[7].name, instructions: 'Greet children and review parent arrival notes.', status: 'active' },
    { ...base, id: `RT-${cls.id}-2`, classroomId: cls.id, activityType: 'Welcome circle', title: 'Circle Time, Rhymes & Calendar', startTime: '09:15', endTime: '09:45', responsibleStaff: staff[7].name, instructions: 'Songs, weather chart, and group greetings.', status: 'active' },
    { ...base, id: `RT-${cls.id}-3`, classroomId: cls.id, activityType: 'Learning activity', title: 'Theme-Based Exploration', startTime: '09:45', endTime: '10:30', responsibleStaff: staff[8].name, instructions: 'Hands-on Montessori or play-based stations.', status: 'active' },
    { ...base, id: `RT-${cls.id}-4`, classroomId: cls.id, activityType: 'Snack', title: 'Handwashing & Morning Snack', startTime: '10:30', endTime: '11:00', responsibleStaff: staff[9].name, instructions: 'Check allergy references before service.', status: 'active' },
    { ...base, id: `RT-${cls.id}-5`, classroomId: cls.id, activityType: 'Outdoor play', title: 'Gross Motor & Garden Play', startTime: '11:00', endTime: '11:45', responsibleStaff: staff[8].name, instructions: 'Supervised outdoor movement and water breaks.', status: 'active' },
    { ...base, id: `RT-${cls.id}-6`, classroomId: cls.id, activityType: 'Lunch', title: 'Lunch & Hygiene Routine', startTime: '12:00', endTime: '12:45', responsibleStaff: staff[9].name, instructions: 'Neutral intake observation logging.', status: 'active' },
    { ...base, id: `RT-${cls.id}-7`, classroomId: cls.id, activityType: 'Rest or nap', title: 'Quiet Rest / Nap Period', startTime: '13:15', endTime: '14:45', responsibleStaff: staff[10].name, instructions: 'For full-day daycare learners.', status: 'active' },
    { ...base, id: `RT-${cls.id}-8`, classroomId: cls.id, activityType: 'Pickup', title: 'Afternoon Story & Authorized Pickup', startTime: '15:00', endTime: '17:30', responsibleStaff: staff[6].name, instructions: 'Follow centre handover verification procedure.', status: 'active' },
  ]);

  // Curriculum Themes (12) & Activities (36)
  const themeTitles = [
    'Colours and Shapes', 'Friendly Animals', 'Plants Around Us', 'My Family & Home',
    'Sunny & Rainy Weather', 'Wonderful Water', 'Community Helpers', 'Everyday Objects',
    'Music & Rhythm', 'Ways We Travel', 'Seasons of Nature', 'Healthy Habits',
  ];
  const learningThemes: LearningTheme[] = themeTitles.map((title, i) => ({
    ...base,
    id: `THM-${String(i + 1).padStart(2, '0')}`,
    code: `THM-${String(i + 1).padStart(2, '0')}`,
    title,
    programId: programs[i % 6].id,
    learningArea: LEARNING_AREAS[i % LEARNING_AREAS.length],
    durationWeeks: 2 + (i % 2),
    description: `Play-based exploration centered on ${title.toLowerCase()} with stories, craft, and discovery.`,
    status: i < 4 ? 'active' : i < 8 ? 'upcoming' : 'completed',
  }));

  const learningActivities: LearningActivity[] = Array.from({ length: 36 }, (_, i) => {
    const thm = learningThemes[i % learningThemes.length];
    const cls = classrooms[i % classrooms.length];
    return {
      ...base,
      id: `ACT-${String(i + 1).padStart(3, '0')}`,
      activityCode: `ACT-${String(i + 1).padStart(3, '0')}`,
      title: `${thm.title}: ${pick(['Sorting Station', 'Storytime & Puppetry', 'Nature Walk', 'Paper Craft Collage', 'Music & Movement', 'Building Blocks'])}`,
      themeId: thm.id,
      programId: thm.programId,
      classroomId: cls.id,
      learningArea: thm.learningArea,
      activityType: pick(['Storytelling', 'Art and craft', 'Building blocks', 'Sorting activities', 'Music', 'Outdoor activity']),
      plannedDate: format(addDays(new Date(), (i % 14) - 5), 'yyyy-MM-dd'),
      durationMins: 30 + (i % 3) * 15,
      materialsNeeded: 'Chart paper, wooden blocks, natural leaves, washable crayons',
      description: 'Child-led hands-on exploration with supportive educator facilitation.',
      responsibleTeacherId: cls.leadTeacherId,
      status: i < 12 ? 'completed' : i < 20 ? 'in_progress' : 'planned',
    };
  });

  // Observations (60) & Portfolios (30)
  const developmentObservations: DevelopmentObservation[] = Array.from({ length: 60 }, (_, i) => {
    const ch = children[i % 60];
    return {
      ...base,
      id: `OBS-${String(i + 1).padStart(3, '0')}`,
      childId: ch.id,
      classroomId: ch.classroomId,
      date: format(subDays(new Date(), i % 15), 'yyyy-MM-dd'),
      learningArea: LEARNING_AREAS[i % LEARNING_AREAS.length],
      activityContext: pick(['Block building corner', 'Outdoor garden', 'Story circle', 'Art table', 'Sorting tray']),
      factualObservation: pick([
        'Participated in a colour-sorting activity and independently grouped several objects by colour.',
        'Shared wooden blocks with two peers and described the tower height using simple words.',
        'Listened attentively during storytime and pointed to familiar animal illustrations.',
        'Used chunky crayons with steady grip to create circular patterns on paper.',
      ]),
      educatorSupport: 'Offered encouraging open-ended prompts and named colours and shapes.',
      category: pick([
        'Observed with Support',
        'Observed Independently',
        'Observed Consistently in Recorded Contexts',
        'Not Yet Observed',
      ]),
      recordedBy: staff[7 + (i % 4)].name,
      visibility: 'parent_visible',
    };
  });

  const portfolioItems: PortfolioItem[] = Array.from({ length: 30 }, (_, i) => {
    const ch = children[i % 20];
    return {
      ...base,
      id: `PRT-${String(i + 1).padStart(3, '0')}`,
      childId: ch.id,
      title: pick(['Autumn Leaf Painting', 'Rainbow Shape Collage', 'Tallest Block Bridge', 'My Family Drawing', 'Story Retelling Cards', 'Clay Garden Snail']),
      learningArea: LEARNING_AREAS[i % LEARNING_AREAS.length],
      date: format(subDays(new Date(), i % 20), 'yyyy-MM-dd'),
      teacherDescription: 'Created during morning creative expression session with peer encouragement.',
      artifactColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
      artifactType: pick(['Drawing', 'Paper craft', 'Building activity', 'Early writing', 'Storytelling']),
      consentVerified: i % 6 !== 0,
      visibility: i % 6 !== 0 ? 'parent_visible' : 'draft',
      status: i % 6 !== 0 ? 'published' : 'draft',
    };
  });

  // Parent meetings (20)
  const parentMeetings: ParentMeeting[] = Array.from({ length: 20 }, (_, i) => ({
    ...base,
    id: `MTG-${String(i + 1).padStart(3, '0')}`,
    childId: children[i].id,
    guardianId: guardians[i].id,
    teacherId: staff[7 + (i % 4)].id,
    purpose: pick(['General progress meeting', 'Learning portfolio review', 'Daily care discussion', 'Admission orientation']),
    meetingDate: format(addDays(new Date(), (i % 14) - 4), 'yyyy-MM-dd'),
    startTime: `${String(14 + (i % 3)).padStart(2, '0')}:${i % 2 === 0 ? '00' : '30'}`,
    durationMins: 25,
    mode: pick(['In-person', 'Phone call', 'Video call']),
    agenda: 'Review settling-in progress, learning observations, and home-centre continuity.',
    discussionSummary: i < 8 ? 'Collaborative conversation on favourite classroom activities.' : '',
    agreedActions: i < 8 ? 'Continue evening reading routine together.' : '',
    status: i < 8 ? 'completed' : i < 16 ? 'scheduled' : 'requested',
  }));

  // Incidents (12 fictional non-sensitive) & Safeguarding (4 restricted fictional non-graphic)
  const incidentReports: IncidentReport[] = Array.from({ length: 12 }, (_, i) => ({
    ...base,
    id: `INC-${String(i + 1).padStart(3, '0')}`,
    incidentCode: `INC-26-${String(i + 1).padStart(3, '0')}`,
    childId: children[i * 3].id,
    branchId: children[i * 3].branchId,
    classroomId: children[i * 3].classroomId,
    date: format(subDays(new Date(), i + 1), 'yyyy-MM-dd'),
    time: '11:20',
    location: pick(['Indoor play area', 'Outdoor garden', 'Dining room', 'Classroom doorway']),
    category: pick(['Accidental injury', 'Health observation', 'Property damage', 'Handover concern']),
    factualDescription: 'Minor scrape on knee while walking on garden mat; comforted immediately (fictional demo).',
    immediateActions: 'Cleaned area with water, applied simple plaster, reassured child, informed supervisor.',
    reportingStaff: staff[7].name,
    parentContacted: i < 9,
    parentAcknowledgedAt: i < 6 ? now : undefined,
    supervisorReview: i < 8 ? 'Reviewed and logged accurately per centre policy.' : undefined,
    status: i < 6 ? 'acknowledged' : i < 9 ? 'under_review' : 'reported',
  }));

  const safeguardingRecords: SafeguardingRecord[] = Array.from({ length: 4 }, (_, i) => ({
    ...base,
    id: `SG-${String(i + 1).padStart(3, '0')}`,
    concernCode: `SG-DEMO-${String(i + 1).padStart(2, '0')}`,
    childId: children[i * 5 + 2].id,
    branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
    reportedDate: format(subDays(new Date(), i * 4 + 2), 'yyyy-MM-dd'),
    reportingStaff: staff[7 + i].name,
    factualObservation: 'Fictional non-graphic demonstration note documenting a routine handover policy reminder.',
    assignedDesignatedStaff: 'Dr. Uma Maheshwari',
    actionRecord: 'Documented for designated safeguarding staff review (demo only).',
    status: i < 2 ? 'under_review' : 'action_documented',
  }));

  // Messages (24), Announcements (12), Media Albums (8), Parent Requests (25)
  const messages: Message[] = [
    { ...base, id: 'MSG-01', conversationId: 'CONV-CH-001', childId: 'CH-001', senderRole: 'teacher', senderName: 'Revathi Balasubramanian', recipientName: 'Suresh Nair', text: 'Good morning! Aarav settled into circle time cheerfully today and loved the colour sorting activity.', sentAt: format(subDays(new Date(), 0), "yyyy-MM-dd'T'09:40:00"), read: true },
    { ...base, id: 'MSG-02', conversationId: 'CONV-CH-001', childId: 'CH-001', senderRole: 'parent', senderName: 'Suresh Nair', recipientName: 'Revathi Balasubramanian', text: 'Thank you so much! Could you remind him to drink water after outdoor play?', sentAt: format(subDays(new Date(), 0), "yyyy-MM-dd'T'10:05:00"), read: true },
    { ...base, id: 'MSG-03', conversationId: 'CONV-CH-001', childId: 'CH-001', senderRole: 'teacher', senderName: 'Revathi Balasubramanian', recipientName: 'Suresh Nair', text: 'Of course, we will note his water observation right after garden time.', sentAt: format(subDays(new Date(), 0), "yyyy-MM-dd'T'10:12:00"), read: false },
    ...Array.from({ length: 18 }, (_, i) => ({
      ...base,
      id: `MSG-${String(i + 4).padStart(2, '0')}`,
      conversationId: `CONV-CH-${String((i % 6) + 2).padStart(3, '0')}`,
      childId: children[(i % 6) + 1].id,
      senderRole: (i % 2 === 0 ? 'parent' : 'teacher') as 'parent' | 'teacher',
      senderName: i % 2 === 0 ? guardians[(i % 6) + 1].name : staff[7].name,
      recipientName: i % 2 === 0 ? staff[7].name : guardians[(i % 6) + 1].name,
      text: i % 2 === 0 ? 'Checking on today’s snack menu and pickup schedule.' : 'Confirmed! Everything is updated in the daily care timeline.',
      sentAt: format(subDays(new Date(), i % 4), "yyyy-MM-dd'T'11:15:00"),
      read: i % 3 !== 0,
    })),
  ];

  const announcements: Announcement[] = [
    { ...base, id: 'ANN-01', title: 'Grandparents & Family Storytelling Morning', description: 'Join us this Friday at 10:00 AM for a warm storytelling and rhyme session across both Salem and Erode centres.', category: 'Event', branchId: 'all', audience: 'All parents', publishDate: today, expiryDate: format(addDays(new Date(), 7), 'yyyy-MM-dd'), priority: 'important', pinned: true, acknowledgmentRequired: true, acknowledgedCount: 64, status: 'published' },
    { ...base, id: 'ANN-02', title: 'Updated Weekly Meal Menu Published', description: 'Please review the seasonal fruit and millet snack plan for the upcoming week.', category: 'Meal menu update', branchId: 'all', audience: 'All parents', publishDate: format(subDays(new Date(), 1), 'yyyy-MM-dd'), expiryDate: format(addDays(new Date(), 10), 'yyyy-MM-dd'), priority: 'normal', pinned: false, acknowledgmentRequired: false, acknowledgedCount: 41, status: 'published' },
    ...Array.from({ length: 10 }, (_, i) => ({
      ...base,
      id: `ANN-${String(i + 3).padStart(2, '0')}`,
      title: pick(['Rainy Day Spare Clothing Reminder', 'Parent-Teacher Portfolio Week', 'Holiday Notice — Local Festival', 'Outdoor Play Hat Reminder', 'Monthly Fee Schedule Reminder']),
      description: 'Kindly review this locally stored demonstration notice for classroom coordination.',
      category: pick<Announcement['category']>(['General notice', 'Holiday', 'Classroom update', 'Parent meeting', 'Fee reminder']),
      branchId: i % 3 === 0 ? 'BR-SALEM' : i % 3 === 1 ? 'BR-ERODE' : 'all',
      audience: 'All parents' as const,
      publishDate: format(subDays(new Date(), i + 2), 'yyyy-MM-dd'),
      expiryDate: format(addDays(new Date(), 14), 'yyyy-MM-dd'),
      priority: 'normal' as const,
      pinned: false,
      acknowledgmentRequired: i % 2 === 0,
      acknowledgedCount: 15 + i * 4,
      status: 'published' as const,
    })),
  ];

  const mediaAlbums: MediaAlbum[] = classrooms.slice(0, 8).map((cls, i) => ({
    ...base,
    id: `ALB-${String(i + 1).padStart(2, '0')}`,
    name: `${cls.name} — ${pick(['Garden Craft Day', 'Block Building Creations', 'Colours Week Artwork', 'Storytime Illustrations'])}`,
    branchId: cls.branchId,
    classroomId: cls.id,
    date: format(subDays(new Date(), i * 2), 'yyyy-MM-dd'),
    description: 'Non-identifying original artwork & classroom resource showcase (no real child photos).',
    childIds: children.filter((c) => c.classroomId === cls.id).slice(0, 4).map((c) => c.id),
    consentCheckPassed: i % 4 !== 3,
    itemCount: 4 + (i % 6),
    accentColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    status: i % 4 === 3 ? 'pending_review' : 'published',
  }));

  const parentRequests: ParentRequest[] = Array.from({ length: 25 }, (_, i) => ({
    ...base,
    id: `REQ-${String(i + 1).padStart(3, '0')}`,
    requestCode: `PRQ-26-${String(i + 1).padStart(3, '0')}`,
    guardianId: guardians[i % guardians.length].id,
    childId: children[i % 40].id,
    branchId: children[i % 40].branchId,
    requestType: pick([
      'Leave request', 'Late arrival notice', 'Early pickup notice',
      'Temporary pickup authorization request', 'Parent meeting request', 'Fee clarification',
    ]),
    description: 'Submitted through parent portal demonstration workspace.',
    requestedDate: format(addDays(new Date(), (i % 7) - 2), 'yyyy-MM-dd'),
    assignedStaffId: staff[6].id,
    response: i < 8 ? 'Reviewed and updated in local demonstration records.' : undefined,
    status: i < 8 ? 'approved' : i < 14 ? 'under_review' : i < 21 ? 'submitted' : 'completed',
  }));

  // Daycare (40) & Extended Care (30)
  const daycareEnrollments: DaycareEnrollment[] = children.slice(0, 40).map((ch, i) => ({
    ...base,
    id: `DC-${String(i + 1).padStart(3, '0')}`,
    childId: ch.id,
    branchId: ch.branchId,
    planName: i % 3 === 0 ? 'Full-day care' : i % 3 === 1 ? 'Extended-day care' : 'After-school care',
    startDate: '2026-04-01',
    scheduledArrival: '08:30',
    scheduledDeparture: i % 3 === 0 ? '17:30' : '16:30',
    monthlyFeePaise: (i % 3 === 0 ? 7200 : 3800) * 100,
    hourlyExtensionRatePaise: 15000, // ₹150/hr
    gracePeriodMins: 15,
    status: 'active',
  }));

  const extendedCareRecords: ExtendedCareRecord[] = Array.from({ length: 30 }, (_, i) => {
    const dc = daycareEnrollments[i];
    const rawMins = 20 + (i % 5) * 20;
    const billableMins = Math.max(0, rawMins - dc.gracePeriodMins);
    const amountPaise = Math.round((billableMins / 60) * dc.hourlyExtensionRatePaise);
    return {
      ...base,
      id: `EXT-${String(i + 1).padStart(3, '0')}`,
      childId: dc.childId,
      branchId: dc.branchId,
      date: format(subDays(new Date(), i % 10), 'yyyy-MM-dd'),
      standardDeparture: dc.scheduledDeparture,
      recordedDeparture: '18:10',
      gracePeriodMins: dc.gracePeriodMins,
      rawExtensionMins: rawMins,
      billableMins,
      ratePerHourPaise: dc.hourlyExtensionRatePaise,
      calculatedAmountPaise: amountPaise,
      approvalStatus: i < 10 ? 'billed' : i < 20 ? 'approved' : i < 26 ? 'pending_review' : 'waived',
      notes: 'Extended care duration recorded from attendance session.',
    };
  });

  // Finance
  const feeStructures: FeeStructure[] = programs.map((p, i) => ({
    ...base,
    id: `FS-${String(i + 1).padStart(2, '0')}`,
    code: `FEE-${p.code}-26`,
    programId: p.id,
    branchId: 'all',
    session: '2026–2027',
    category: p.careModel === 'daycare' ? 'Daycare Fee' : 'Preschool Tuition',
    amountPaise: p.monthlyFeePaise,
    frequency: 'Monthly',
    version: 1,
    status: 'active',
  }));

  const feeDemands: FeeDemand[] = [];
  const payments: PaymentRecord[] = [];
  let payCounter = 1;

  for (let i = 0; i < 120; i++) {
    const ch = children[i];
    const prog = programs.find((p) => p.id === ch.programId)!;
    const gross = prog.monthlyFeePaise;
    const discount = i % 8 === 0 ? 50000 : 0;
    const net = gross - discount;
    const statusRoll = rand();
    const isPaid = statusRoll < 0.62;
    const isPartial = !isPaid && statusRoll < 0.82;
    const paid = isPaid ? net : isPartial ? Math.round(net * 0.5) : 0;
    const demandId = `FD-${String(i + 1).padStart(4, '0')}`;
    const dueDate = format(subDays(new Date(), i % 2 === 0 ? 5 : -10), 'yyyy-MM-dd');

    feeDemands.push({
      ...base,
      id: demandId,
      invoiceNumber: `INV-26-${String(i + 1).padStart(4, '0')}`,
      childId: ch.id,
      branchId: ch.branchId,
      category: 'Preschool Tuition',
      description: `Monthly Tuition — ${prog.name} (Dec 2026)`,
      dueDate,
      grossAmountPaise: gross,
      discountPaise: discount,
      waiverPaise: 0,
      paidAmountPaise: paid,
      status: paid >= net ? 'paid' : paid > 0 ? 'partial' : dueDate < today ? 'overdue' : 'unpaid',
    });

    if (paid > 0) {
      payments.push({
        ...base,
        id: `PAY-${String(payCounter).padStart(4, '0')}`,
        receiptNumber: `RCP-26-${String(payCounter).padStart(4, '0')}`,
        childId: ch.id,
        feeDemandId: demandId,
        branchId: ch.branchId,
        amountPaise: paid,
        paymentDate: format(subDays(new Date(), i % 25), 'yyyy-MM-dd'),
        method: pick(['UPI reference', 'Cash', 'Bank transfer', 'Card reference']),
        reference: `DEMO-TXN-${10000 + payCounter}`,
        collectedBy: 'Balaji Subramanian',
        notes: 'Demo payment record only — no real transaction.',
        status: 'completed',
      });
      payCounter++;
    }
  }

  const expenses: ExpenseRecord[] = Array.from({ length: 30 }, (_, i) => ({
    ...base,
    id: `EXP-${String(i + 1).padStart(3, '0')}`,
    voucherNumber: `VCH-26-${String(i + 1).padStart(3, '0')}`,
    date: format(subDays(new Date(), i), 'yyyy-MM-dd'),
    branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
    category: pick(['Teacher salaries', 'Rent', 'Kitchen supplies', 'Learning resources', 'Electricity', 'Cleaning supplies', 'Toys', 'Maintenance']),
    vendor: pick(['Salem Fresh Foods (Demo)', 'EduPlay Supplies', 'City Power Utility', 'CleanCare Services', 'Campus Landlord (Demo)']),
    description: 'Recorded monthly operational expense (demo).',
    amountPaise: (2500 + (i % 8) * 3200) * 100,
    paymentMethod: pick(['Bank transfer', 'Cash', 'Cheque']),
    approvalStatus: i < 24 ? 'approved' : 'pending',
  }));

  const payroll: PayrollRecord[] = staff.slice(0, 20).map((s, i) => {
    const allowances = 250000;
    const deductions = 120000;
    return {
      ...base,
      id: `PRL-${String(i + 1).padStart(3, '0')}`,
      staffId: s.id,
      branchId: s.branchId,
      monthLabel: 'November 2026',
      basicPaise: s.basicSalaryPaise,
      allowancesPaise: allowances,
      deductionsPaise: deductions,
      netPayPaise: s.basicSalaryPaise + allowances - deductions,
      paymentRef: i < 14 ? `PAY-DEMO-${202611}-${i + 1}` : undefined,
      status: i < 14 ? 'paid' : i < 18 ? 'approved' : 'draft',
    };
  });

  // Meal plans
  const days: MealPlanItem['dayOfWeek'][] = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const mealPlanItems: MealPlanItem[] = days.flatMap((day, di) => [
    { ...base, id: `MP-${day}-1`, branchId: 'BR-SALEM', dayOfWeek: day, mealType: 'Morning snack', foodItems: ['Ragi porridge & banana', 'Steamed idli & mild sambar', 'Oats & apple puree', 'Fruit bowl & poha', 'Vegetable upma', 'Milk & wholewheat biscuit'][di], ingredients: di === 5 ? 'Wheat, Dairy' : 'Grains, Fruit', potentialAllergens: di === 5 ? 'Dairy, Gluten' : 'None noted', status: 'published' },
    { ...base, id: `MP-${day}-2`, branchId: 'BR-SALEM', dayOfWeek: day, mealType: 'Lunch', foodItems: ['Khichdi & ghee', 'Sambar rice & carrot poriyal', 'Curd rice & cucumber', 'Dal rice & beans', 'Veg pulao & raita', 'Lemon rice & potato'][di], ingredients: 'Rice, Lentils, Vegetables', potentialAllergens: di === 2 || di === 4 ? 'Dairy' : 'None noted', status: 'published' },
    { ...base, id: `MP-${day}-3`, branchId: 'BR-SALEM', dayOfWeek: day, mealType: 'Afternoon snack', foodItems: ['Boiled chana & fruit', 'Peanut-free laddoo', 'Vegetable sandwich', 'Sweet corn cup', 'Steamed kozhukattai', 'Seasonal fruit slices'][di], ingredients: 'Legumes, Fruit', potentialAllergens: di === 2 ? 'Gluten' : 'None noted', status: 'published' },
  ]);

  // Transport
  const transportRoutes: TransportRoute[] = [
    { ...base, id: 'TR-01', routeCode: 'SLM-R1', routeName: 'Fairlands – Alagapuram Loop', branchId: 'BR-SALEM', vehicleRef: 'VAN-DEMO-01 (TN-30-XX-0001)', driverName: 'Murugesan K.', attendantName: 'Selvi N.', boardingPoints: ['Point A — Library Stop', 'Point B — Park Gate', 'Point C — Community Hall'], capacity: 16, allocatedChildrenCount: 12, status: 'active' },
    { ...base, id: 'TR-02', routeCode: 'SLM-R2', routeName: 'Hasthampatti – Five Roads', branchId: 'BR-SALEM', vehicleRef: 'VAN-DEMO-02 (TN-30-XX-0002)', driverName: 'Velmurugan P.', attendantName: 'Sumathi K.', boardingPoints: ['Point D — Circle Stop', 'Point E — Bakery Corner', 'Point F — Bus Shelter'], capacity: 16, allocatedChildrenCount: 10, status: 'active' },
    { ...base, id: 'TR-03', routeCode: 'ERD-R1', routeName: 'Perundurai Road Route', branchId: 'BR-ERODE', vehicleRef: 'VAN-DEMO-03 (TN-33-XX-0003)', driverName: 'Rajendran T.', attendantName: 'Usha R.', boardingPoints: ['Point G — North Plaza', 'Point H — Lake View Stop'], capacity: 14, allocatedChildrenCount: 9, status: 'active' },
  ];

  const transportEvents: TransportEvent[] = children.slice(0, 12).map((ch, i) => ({
    ...base,
    id: `TE-${String(i + 1).padStart(3, '0')}`,
    routeId: transportRoutes[i % transportRoutes.length].id,
    childId: ch.id,
    date: today,
    boardingPoint: transportRoutes[i % transportRoutes.length].boardingPoints[0],
    eventType: i < 8 ? 'Arrived at Centre' : 'Boarded as Recorded',
    eventTime: `08:${String(25 + i).padStart(2, '0')}`,
    recordedBy: transportRoutes[i % transportRoutes.length].attendantName,
    notes: 'Manual demo record — not live GPS tracking.',
  }));

  const schoolEvents: SchoolEvent[] = [
    { ...base, id: 'EVT-01', eventCode: 'EVT-26-01', title: 'Colours & Craft Discovery Day', type: 'Art activity', branchId: 'BR-SALEM', date: format(addDays(new Date(), 4), 'yyyy-MM-dd'), startTime: '09:30', endTime: '12:00', venue: 'Main Activity Hall', coordinator: 'Divya Bharathi', permissionRequired: false, participantCount: 68, status: 'upcoming' },
    { ...base, id: 'EVT-02', eventCode: 'EVT-26-02', title: 'Parent Workshop: Positive Play at Home', type: 'Parent workshop', branchId: 'all', date: format(addDays(new Date(), 9), 'yyyy-MM-dd'), startTime: '10:30', endTime: '12:00', venue: 'Centre Reception Hall', coordinator: 'Anitha Krishnan', permissionRequired: false, participantCount: 45, status: 'upcoming' },
    { ...base, id: 'EVT-03', eventCode: 'EVT-26-03', title: 'Botanical Park Mini Excursion', type: 'Field trip', branchId: 'BR-ERODE', date: format(addDays(new Date(), 18), 'yyyy-MM-dd'), startTime: '09:00', endTime: '12:30', venue: 'City Park (Fictional)', coordinator: 'Senthil Kumar', permissionRequired: true, participantCount: 28, status: 'upcoming' },
    { ...base, id: 'EVT-04', eventCode: 'EVT-26-04', title: 'Annual Little Steps Music Morning', type: 'Music activity', branchId: 'all', date: format(subDays(new Date(), 10), 'yyyy-MM-dd'), startTime: '10:00', endTime: '12:00', venue: 'Courtyard Stage', coordinator: 'Revathi Balasubramanian', permissionRequired: false, participantCount: 112, status: 'completed' },
  ];

  const inventory: InventoryItem[] = Array.from({ length: 32 }, (_, i) => {
    const qty = i % 6 === 0 ? 2 : 12 + (i % 20);
    const minStock = 5;
    return {
      ...base,
      id: `INV-${String(i + 1).padStart(3, '0')}`,
      itemCode: `ITM-${String(i + 1).padStart(3, '0')}`,
      name: pick(['Wooden Building Blocks Set', 'Washable Finger Paints', 'Alphabet Flashcards', 'Sensory Foam Mats', 'Child-Safe Scissors', 'Storybooks Bundle', 'Nap Bedding Sheets', 'Handwash Liquid Bottles']),
      category: pick(['Building blocks', 'Art supplies', 'Learning cards', 'Sensory activity resources', 'Bedding', 'Hygiene supplies']),
      branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
      classroomId: classrooms[i % classrooms.length].id,
      quantity: qty,
      minStock,
      condition: i % 9 === 0 ? 'Needs repair' : 'Good',
      status: qty === 0 ? 'out_of_stock' : qty <= minStock ? 'low_stock' : 'in_stock',
    };
  });

  const maintenanceTasks: MaintenanceTask[] = Array.from({ length: 18 }, (_, i) => ({
    ...base,
    id: `MNT-${String(i + 1).padStart(3, '0')}`,
    taskCode: `CHK-26-${String(i + 1).padStart(3, '0')}`,
    branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
    facility: pick(['Sunshine Playgroup', 'Nap Room', 'Dining Area', 'Outdoor Play Space', 'Washroom Block', 'Kitchen']),
    taskType: pick(['Cleaning checklist', 'Toy sanitization', 'Maintenance', 'Inspection']),
    assignedTo: staff[12 + (i % 6)].name,
    scheduledDate: format(addDays(new Date(), (i % 6) - 2), 'yyyy-MM-dd'),
    completedDate: i < 8 ? today : undefined,
    notes: 'Operational checklist record (demo only).',
    status: i < 8 ? 'completed' : i < 13 ? 'pending' : i < 16 ? 'in_progress' : 'overdue',
  }));

  const visitors: VisitorRecord[] = Array.from({ length: 10 }, (_, i) => ({
    ...base,
    id: `VSTR-${String(i + 1).padStart(3, '0')}`,
    visitorCode: `VST-${String(i + 1).padStart(3, '0')}`,
    visitorName: `${pick(['Sathish', 'Anitha', 'Praveen', 'Deepa', 'Kiran'])} ${pick(LAST_NAMES)}`,
    purpose: pick(['Centre tour', 'Supplier delivery', 'Maintenance visit', 'Guardian appointment']),
    branchId: i % 2 === 0 ? 'BR-SALEM' : 'BR-ERODE',
    hostStaff: staff[6].name,
    arrivalTime: `09:${String(15 + i * 4).padStart(2, '0')}`,
    departureTime: i < 6 ? `10:${String(10 + i * 5).padStart(2, '0')}` : undefined,
    date: today,
    status: i < 6 ? 'checked_out' : 'on_site',
  }));

  const approvals: ApprovalRequest[] = [
    { ...base, id: 'APR-01', requestCode: 'APQ-001', module: 'Pickup Authorization', sourceRecordId: 'PA-003', title: 'Temporary pickup authorization review', requestedBy: 'Kavya Nair', requestDate: today, branchId: 'BR-SALEM', status: 'pending' },
    { ...base, id: 'APR-02', requestCode: 'APQ-002', module: 'Media Publication', sourceRecordId: 'ALB-04', title: 'Approve album: Mango LKG — Garden Craft Day', requestedBy: 'Revathi Balasubramanian', requestDate: today, branchId: 'BR-SALEM', status: 'pending' },
    { ...base, id: 'APR-03', requestCode: 'APQ-003', module: 'Fee Concession', sourceRecordId: 'FD-0005', title: 'Sibling discount approval request (5%)', requestedBy: 'Balaji Subramanian', requestDate: format(subDays(new Date(), 1), 'yyyy-MM-dd'), branchId: 'BR-SALEM', status: 'pending' },
    { ...base, id: 'APR-04', requestCode: 'APQ-004', module: 'Daycare Extension', sourceRecordId: 'EXT-022', title: 'Extended care waiver review', requestedBy: 'Senthil Kumar', requestDate: today, branchId: 'BR-ERODE', status: 'pending' },
    { ...base, id: 'APR-05', requestCode: 'APQ-005', module: 'Daily Reports', sourceRecordId: 'DR-001', title: 'Batch daily reports awaiting publish review', requestedBy: 'Nandhini Selvam', requestDate: today, branchId: 'BR-SALEM', status: 'pending' },
  ];

  const notifications: NotificationItem[] = [
    { ...base, id: 'NTF-01', title: 'Daily Reports Pending', message: 'Multiple classroom daily reports are in draft awaiting teacher review.', category: 'care', targetRoute: '/daily-reports', read: false, branchId: 'BR-SALEM' },
    { ...base, id: 'NTF-02', title: 'Pickup Authorization Expiring', message: 'Several temporary pickup authorizations have reached or are near expiry.', category: 'handover', targetRoute: '/pickup-authorizations', read: false, branchId: 'all' },
    { ...base, id: 'NTF-03', title: 'Pending Parent Requests', message: 'New parent leave and schedule requests await staff review.', category: 'communication', targetRoute: '/parent-requests', read: false, branchId: 'all' },
    { ...base, id: 'NTF-04', title: 'Low Stock Reminder', message: 'Some classroom supplies and hygiene items are below minimum stock.', category: 'operations', targetRoute: '/inventory', read: false, branchId: 'all' },
  ];

  const activityLogs: ActivityLog[] = [
    { ...base, id: 'LOG-01', userName: 'SYSTEM-SEED', roleLabel: 'System', branchId: 'all', module: 'Database', recordRef: 'DEMO-INIT', action: 'Initialized', description: 'Seeded deterministic fictional demonstration dataset for Poeage Little Steps Early Learning Centre.' },
    { ...base, id: 'LOG-02', userName: 'Revathi Balasubramanian', roleLabel: 'Lead Teacher', branchId: 'BR-SALEM', module: 'Attendance', recordRef: 'CLS-01', action: 'Check-in Recorded', description: 'Recorded morning arrivals for Sunshine Playgroup.' },
    { ...base, id: 'LOG-03', userName: 'Balaji Subramanian', roleLabel: 'Accountant', branchId: 'BR-SALEM', module: 'Finance', recordRef: 'RCP-26-0001', action: 'Payment Recorded', description: 'Recorded demonstration tuition payment receipt.' },
  ];

  await db.transaction('rw', db.tables, async () => {
    await db.settings.put(settings);
    await db.branches.bulkPut(branches);
    await db.programs.bulkPut(programs);
    await db.classrooms.bulkPut(classrooms);
    await db.staff.bulkPut(staff);
    await db.children.bulkPut(children);
    await db.guardians.bulkPut(guardians);
    await db.childGuardians.bulkPut(childGuardians);
    await db.emergencyContacts.bulkPut(emergencyContacts);
    await db.pickupAuthorizations.bulkPut(pickupAuthorizations);
    await db.consentRecords.bulkPut(consentRecords);
    await db.wellnessRecords.bulkPut(wellnessRecords);
    await db.enquiries.bulkPut(enquiries);
    await db.centreVisits.bulkPut(centreVisits);
    await db.waitingList.bulkPut(waitingList);
    await db.attendanceSessions.bulkPut(attendanceSessions);
    await db.dailyCareEvents.bulkPut(dailyCareEvents);
    await db.mealRecords.bulkPut(mealRecords);
    await db.napRecords.bulkPut(napRecords);
    await db.hygieneRecords.bulkPut(hygieneRecords);
    await db.moodObservations.bulkPut(moodObservations);
    await db.dailyReports.bulkPut(dailyReports);
    await db.dailyRoutines.bulkPut(dailyRoutines);
    await db.learningThemes.bulkPut(learningThemes);
    await db.learningActivities.bulkPut(learningActivities);
    await db.developmentObservations.bulkPut(developmentObservations);
    await db.portfolioItems.bulkPut(portfolioItems);
    await db.parentMeetings.bulkPut(parentMeetings);
    await db.incidentReports.bulkPut(incidentReports);
    await db.safeguardingRecords.bulkPut(safeguardingRecords);
    await db.messages.bulkPut(messages);
    await db.announcements.bulkPut(announcements);
    await db.mediaAlbums.bulkPut(mediaAlbums);
    await db.parentRequests.bulkPut(parentRequests);
    await db.daycareEnrollments.bulkPut(daycareEnrollments);
    await db.extendedCareRecords.bulkPut(extendedCareRecords);
    await db.feeStructures.bulkPut(feeStructures);
    await db.feeDemands.bulkPut(feeDemands);
    await db.payments.bulkPut(payments);
    await db.expenses.bulkPut(expenses);
    await db.payroll.bulkPut(payroll);
    await db.mealPlanItems.bulkPut(mealPlanItems);
    await db.transportRoutes.bulkPut(transportRoutes);
    await db.transportEvents.bulkPut(transportEvents);
    await db.schoolEvents.bulkPut(schoolEvents);
    await db.inventory.bulkPut(inventory);
    await db.maintenanceTasks.bulkPut(maintenanceTasks);
    await db.visitors.bulkPut(visitors);
    await db.approvals.bulkPut(approvals);
    await db.notifications.bulkPut(notifications);
    await db.activityLogs.bulkPut(activityLogs);
  });
}
