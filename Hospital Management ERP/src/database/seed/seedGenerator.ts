import { addDays, format, subDays, subMonths } from 'date-fns';
import {
  DEFAULT_APP_SETTINGS,
  DEFAULT_HOSPITAL_PROFILE,
  FIRST_NAMES_FEMALE,
  FIRST_NAMES_MALE,
  LAST_NAMES,
  SEED_DEPARTMENT_LIST,
  TAMIL_NADU_LOCATIONS,
} from './seedConstants';
import type {
  ActivityLog,
  Admission,
  Ambulance,
  AmbulanceTrip,
  AppNotification,
  AppSettings,
  Appointment,
  Asset,
  Attendance,
  Bed,
  BedAssignment,
  Branch,
  CashCounter,
  CashCounterSession,
  CreditNote,
  DemoUser,
  Department,
  DischargeRecord,
  Doctor,
  EmergencyVisit,
  Employee,
  Encounter,
  Expense,
  FeedbackTicket,
  GoodsReceipt,
  HospitalProfile,
  HousekeepingTask,
  ImagingRequest,
  ImagingService,
  InsuranceClaim,
  InsuranceProvider,
  InsuranceSettlement,
  InventoryBatch,
  InventoryItem,
  Invoice,
  InvoiceLine,
  LabRequest,
  LabRequestItem,
  LabTest,
  LeaveRequest,
  MaintenanceTask,
  MedicalRecord,
  NursingObservation,
  NursingTask,
  OperationTheatre,
  Patient,
  Payment,
  PaymentAllocation,
  PayrollRecord,
  PharmacySale,
  Prescription,
  ProcedureBooking,
  PurchaseOrder,
  ReferenceCounter,
  Referral,
  Room,
  ServiceCatalogueItem,
  Shift,
  ShiftHandover,
  StockMovement,
  Supplier,
  SupplierBill,
  Ward,
} from '@/types/models';
import { calculateInvoiceLine, calculateInvoiceTotals, toPaise } from '@/utils/money';
import type { RoleCode } from '@/types/permissions';

function mulberry32(seed: number) {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface GeneratedSeedDataset {
  hospitalProfiles: HospitalProfile[];
  branches: Branch[];
  users: DemoUser[];
  departments: Department[];
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appointment[];
  encounters: Encounter[];
  emergencyVisits: EmergencyVisit[];
  wards: Ward[];
  rooms: Room[];
  beds: Bed[];
  admissions: Admission[];
  bedAssignments: BedAssignment[];
  nursingObservations: NursingObservation[];
  nursingTasks: NursingTask[];
  shiftHandovers: ShiftHandover[];
  medicalRecords: MedicalRecord[];
  prescriptions: Prescription[];
  referrals: Referral[];
  labTests: LabTest[];
  labRequests: LabRequest[];
  labRequestItems: LabRequestItem[];
  imagingServices: ImagingService[];
  imagingRequests: ImagingRequest[];
  operationTheatres: OperationTheatre[];
  procedureBookings: ProcedureBooking[];
  dischargeRecords: DischargeRecord[];
  inventoryItems: InventoryItem[];
  inventoryBatches: InventoryBatch[];
  stockMovements: StockMovement[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  goodsReceipts: GoodsReceipt[];
  supplierBills: SupplierBill[];
  pharmacySales: PharmacySale[];
  serviceCatalogue: ServiceCatalogueItem[];
  invoices: Invoice[];
  payments: Payment[];
  paymentAllocations: PaymentAllocation[];
  creditNotes: CreditNote[];
  insuranceProviders: InsuranceProvider[];
  insuranceClaims: InsuranceClaim[];
  insuranceSettlements: InsuranceSettlement[];
  expenses: Expense[];
  cashCounters: CashCounter[];
  cashCounterSessions: CashCounterSession[];
  employees: Employee[];
  shifts: Shift[];
  attendance: Attendance[];
  leaveRequests: LeaveRequest[];
  payrollRecords: PayrollRecord[];
  assets: Asset[];
  maintenanceTasks: MaintenanceTask[];
  ambulances: Ambulance[];
  ambulanceTrips: AmbulanceTrip[];
  housekeepingTasks: HousekeepingTask[];
  feedbackTickets: FeedbackTicket[];
  notifications: AppNotification[];
  activityLogs: ActivityLog[];
  referenceCounters: ReferenceCounter[];
  appSettings: AppSettings[];
}

export function generateSeedDataset(anchorDate = new Date()): GeneratedSeedDataset {
  const rand = mulberry32(20261221);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rand() * arr.length)];
  const randInt = (min: number, max: number) => Math.floor(rand() * (max - min + 1)) + min;
  const year = anchorDate.getFullYear();
  const todayStr = format(anchorDate, 'yyyy-MM-dd');
  const nowIso = anchorDate.toISOString();

  const meta = (branchId?: string) => ({
    branchId,
    createdAt: nowIso,
    updatedAt: nowIso,
    createdBy: 'Demo System Seed',
    updatedBy: 'Demo System Seed',
    archivedAt: null,
    revision: 1,
  });

  // 1. Branches (3)
  const branches: Branch[] = [
    {
      id: 'br-erode',
      code: 'ERD-01',
      name: 'Erode Main Campus',
      city: 'Erode',
      address: '48 Perundurai Road, Erode, Tamil Nadu 638011',
      workingHours: '24x7 Operations (OPD 08:00 - 20:00)',
      departmentIds: [],
      isPrimary: true,
      status: 'Active',
      ...meta('br-erode'),
    },
    {
      id: 'br-salem',
      code: 'SLM-02',
      name: 'Salem Multispeciality Wing',
      city: 'Salem',
      address: '112 Omalur Main Road, Salem, Tamil Nadu 636004',
      workingHours: '24x7 Operations (OPD 08:30 - 19:30)',
      departmentIds: [],
      isPrimary: false,
      status: 'Active',
      ...meta('br-salem'),
    },
    {
      id: 'br-cbe',
      code: 'CBE-03',
      name: 'Coimbatore City Centre',
      city: 'Coimbatore',
      address: '215 Avinashi Road, Coimbatore, Tamil Nadu 641014',
      workingHours: '24x7 Operations (OPD 08:00 - 20:30)',
      departmentIds: [],
      isPrimary: false,
      status: 'Active',
      ...meta('br-cbe'),
    },
  ];

  // 2. Departments (14)
  const departments: Department[] = SEED_DEPARTMENT_LIST.map((d, i) => ({
    id: `dept-${i + 1}`,
    code: d.code,
    name: d.name,
    description: `Fictional demonstration department for ${d.name} administration and record coordination.`,
    headDoctorId: `doc-${i + 1}`,
    floorLocation: d.floor,
    extension: d.ext,
    workingHours: '08:30 AM - 08:00 PM',
    associatedServices: [...d.services],
    status: 'Active',
    ...meta('br-erode'),
  }));
  branches.forEach((b) => {
    b.departmentIds = departments.map((d) => d.id);
  });

  // 3. Shifts (4)
  const shifts: Shift[] = [
    { id: 'sh-morning', name: 'Morning Shift', type: 'Morning', startTime: '07:00', endTime: '15:00', isOvernight: false, standardMinutes: 480, status: 'Active', ...meta('br-erode') },
    { id: 'sh-evening', name: 'Evening Shift', type: 'Evening', startTime: '14:00', endTime: '22:00', isOvernight: false, standardMinutes: 480, status: 'Active', ...meta('br-erode') },
    { id: 'sh-night', name: 'Night Shift', type: 'Night', startTime: '21:30', endTime: '07:30', isOvernight: true, standardMinutes: 600, status: 'Active', ...meta('br-erode') },
    { id: 'sh-general', name: 'General Admin Shift', type: 'General', startTime: '09:00', endTime: '17:30', isOvernight: false, standardMinutes: 510, status: 'Active', ...meta('br-erode') },
  ];

  // 4. Doctors (28 — 2 per department across 3 branches)
  const doctors: Doctor[] = [];
  const qualList = ['MBBS, MD (Demo)', 'MBBS, MS (Demo)', 'MBBS, DNB (Demo)', 'MBBS, DM (Demo)'];
  for (let i = 0; i < 28; i++) {
    const dept = departments[i % departments.length];
    const branch = branches[i < 16 ? 0 : i < 22 ? 1 : 2];
    const isFemale = i % 3 === 1;
    const first = isFemale ? pick(FIRST_NAMES_FEMALE) : pick(FIRST_NAMES_MALE);
    const last = pick(LAST_NAMES);
    const fee = [400, 500, 600, 750, 800][i % 5];
    doctors.push({
      id: `doc-${i + 1}`,
      code: `DR-${String(i + 1).padStart(3, '0')}`,
      name: `Dr. ${first} ${last}`,
      departmentId: dept.id,
      specialization: `${dept.name} Specialist (Demo)`,
      qualification: qualList[i % qualList.length],
      experienceDescription: `${randInt(5, 22)} years fictional administrative demonstration profile`,
      employmentType: i % 5 === 0 ? 'Visiting' : 'Full-time',
      consultingRoom: `Room ${101 + i}`,
      consultationFeePaise: toPaise(fee),
      followUpFeePaise: toPaise(Math.round(fee * 0.6)),
      workingDays: [1, 2, 3, 4, 5, 6],
      sessionStart: i % 2 === 0 ? '09:00' : '10:00',
      sessionEnd: i % 2 === 0 ? '17:00' : '18:30',
      slotDurationMinutes: 15,
      employeeId: `emp-${i + 1}`,
      status: i === 27 ? 'Inactive' : 'Active',
      ...meta(branch.id),
    });
  }

  // 5. Employees (80)
  const employees: Employee[] = [];
  const roleDistribution: Array<{ cat: Employee['staffCategory']; desig: string; count: number; salary: number }> = [
    { cat: 'Doctors', desig: 'Consultant Physician (Demo)', count: 28, salary: 120000 },
    { cat: 'Nurses', desig: 'Staff Nurse (Demo)', count: 18, salary: 28000 },
    { cat: 'Receptionists', desig: 'Front Desk Coordinator', count: 6, salary: 20000 },
    { cat: 'Pharmacists', desig: 'Dispensing Pharmacist (Demo)', count: 5, salary: 32000 },
    { cat: 'Laboratory Staff', desig: 'Lab Technologist (Demo)', count: 5, salary: 27000 },
    { cat: 'Radiology Staff', desig: 'Imaging Technologist', count: 3, salary: 30000 },
    { cat: 'Accountants', desig: 'Billing & Accounts Officer', count: 4, salary: 34000 },
    { cat: 'Administrative Staff', desig: 'Hospital Operations Executive', count: 4, salary: 36000 },
    { cat: 'Housekeeping Staff', desig: 'Ward Housekeeping Attendant', count: 4, salary: 16000 },
    { cat: 'Technicians', desig: 'Biomedical Equipment Tech', count: 1, salary: 29000 },
    { cat: 'Drivers', desig: 'Ambulance Driver', count: 2, salary: 21000 },
  ];

  let empIdx = 1;
  for (const grp of roleDistribution) {
    for (let k = 0; k < grp.count; k++) {
      const id = `emp-${empIdx}`;
      const docMatch = empIdx <= doctors.length ? doctors[empIdx - 1] : undefined;
      const isFemale = grp.cat === 'Nurses' ? k % 5 !== 0 : empIdx % 2 === 0;
      const name = docMatch
        ? docMatch.name
        : `${isFemale ? pick(FIRST_NAMES_FEMALE) : pick(FIRST_NAMES_MALE)} ${pick(LAST_NAMES)}`;
      const branch = docMatch ? docMatch.branchId! : branches[empIdx % 3].id;
      const dept = docMatch ? docMatch.departmentId : departments[empIdx % departments.length].id;
      const shift = shifts[empIdx % shifts.length];
      employees.push({
        id,
        referenceNumber: `EMP-${String(empIdx).padStart(5, '0')}`,
        name,
        designation: grp.desig,
        staffCategory: grp.cat,
        departmentId: dept,
        employmentType: empIdx % 9 === 0 ? 'Contract' : 'Full-time',
        shiftId: shift.id,
        joiningDate: format(subMonths(anchorDate, randInt(3, 48)), 'yyyy-MM-dd'),
        phone: `+91 98XXX XX${String(100 + empIdx).slice(-3)}`,
        email: `staff.${empIdx}@example.com`,
        basicSalaryPaise: toPaise(grp.salary),
        allowancesPaise: toPaise(Math.round(grp.salary * 0.2)),
        defaultDeductionsPaise: toPaise(Math.round(grp.salary * 0.05)),
        status: 'Active',
        ...meta(branch),
      });
      empIdx++;
    }
  }

  // 6. Demo Users (one per role)
  const demoRoles: Array<{ role: RoleCode; label: string; empId?: string; docId?: string }> = [
    { role: 'super_admin', label: 'Demo Super Administrator' },
    { role: 'hospital_admin', label: 'Demo Hospital Administrator' },
    { role: 'receptionist', label: 'Kavitha R. (Receptionist)', empId: 'emp-47' },
    { role: 'doctor', label: doctors[0].name, empId: 'emp-1', docId: doctors[0].id },
    { role: 'nurse', label: 'Anitha S. (Senior Nurse)', empId: 'emp-29' },
    { role: 'pharmacist', label: 'Prakash M. (Pharmacist)', empId: 'emp-53' },
    { role: 'lab_tech', label: 'Deepika V. (Lab Tech)', empId: 'emp-58' },
    { role: 'radiology_tech', label: 'Vignesh K. (Radiology Tech)', empId: 'emp-63' },
    { role: 'accountant', label: 'Suresh N. (Accountant)', empId: 'emp-66' },
    { role: 'insurance_coordinator', label: 'Priya D. (Insurance Desk)', empId: 'emp-70' },
    { role: 'hr_manager', label: 'Lakshmi P. (HR Manager)', empId: 'emp-71' },
    { role: 'store_manager', label: 'Ramesh B. (Store Manager)', empId: 'emp-72' },
    { role: 'operations_manager', label: 'Senthil K. (Operations Manager)', empId: 'emp-73' },
  ];

  const users: DemoUser[] = demoRoles.map((r, i) => ({
    id: `user-${r.role}`,
    username: r.role,
    displayName: r.label,
    role: r.role,
    branchIds: branches.map((b) => b.id),
    email: `${r.role}.demo@example.com`,
    linkedDoctorId: r.docId,
    linkedEmployeeId: r.empId,
    status: 'Active',
    ...meta('br-erode'),
    revision: i + 1,
  }));

  // 7. Patients (200)
  const bloodGroups: Patient['bloodGroup'][] = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'Unknown'];
  const patients: Patient[] = [];
  for (let i = 1; i <= 200; i++) {
    const gender: Patient['gender'] = i % 15 === 0 ? 'Other' : i % 2 === 0 ? 'Female' : 'Male';
    const firstName = gender === 'Female' ? pick(FIRST_NAMES_FEMALE) : pick(FIRST_NAMES_MALE);
    const lastName = pick(LAST_NAMES);
    const loc = TAMIL_NADU_LOCATIONS[i % TAMIL_NADU_LOCATIONS.length];
    const branch = branches[i < 120 ? 0 : i < 165 ? 1 : 2];
    const age = randInt(3, 78);
    const dob = format(subDays(anchorDate, age * 365 + randInt(0, 300)), 'yyyy-MM-dd');
    const regDaysAgo = i <= 6 ? 0 : randInt(1, 120);
    const regDate = format(subDays(anchorDate, regDaysAgo), 'yyyy-MM-dd');
    patients.push({
      id: `pat-${i}`,
      referenceNumber: `POEAGE-PAT-${String(i).padStart(6, '0')}`,
      firstName,
      lastName,
      fullName: `${firstName} ${lastName}`,
      dateOfBirth: dob,
      gender,
      bloodGroup: bloodGroups[i % bloodGroups.length],
      mobile: `+91 9${randInt(1, 9)}XXX XX${String(100 + i).slice(-3)}`,
      alternateContact: i % 3 === 0 ? `+91 88XXX XX${String(200 + i).slice(-3)}` : undefined,
      street: `${randInt(10, 240)}, Bharathi Nagar`,
      city: loc.city,
      district: loc.district,
      state: 'Tamil Nadu',
      pinCode: loc.pin,
      emergencyContactName: `${pick(FIRST_NAMES_MALE)} ${lastName}`,
      emergencyContactRelation: i % 2 === 0 ? 'Spouse' : 'Parent',
      emergencyContactMobile: `+91 97XXX XX${String(300 + i).slice(-3)}`,
      occupation: ['Business', 'Teacher', 'Engineer', 'Homemaker', 'Student', 'Retired'][i % 6],
      preferredLanguage: 'Tamil / English',
      registrationDate: regDate,
      notes: 'Fictional demonstration patient record.',
      status: i > 194 ? 'Archived' : 'Active',
      ...meta(branch.id),
      archivedAt: i > 194 ? nowIso : null,
      createdAt: `${regDate}T09:15:00.000Z`,
    });
  }

  // 8. Wards (8) & Rooms & Beds (100)
  const wardTemplates: Array<{
    code: string;
    name: string;
    category: Ward['category'];
    floor: string;
    bedCount: number;
    charge: number;
    branchId: string;
  }> = [
    { code: 'W-GA', name: 'General Ward A', category: 'General Ward', floor: 'First Floor', bedCount: 20, charge: 1200, branchId: 'br-erode' },
    { code: 'W-GB', name: 'General Ward B', category: 'General Ward', floor: 'First Floor', bedCount: 16, charge: 1200, branchId: 'br-salem' },
    { code: 'W-PVT', name: 'Private Rooms', category: 'Private', floor: 'Second Floor', bedCount: 14, charge: 4200, branchId: 'br-erode' },
    { code: 'W-SPV', name: 'Semi-Private Rooms', category: 'Semi-Private', floor: 'Second Floor', bedCount: 14, charge: 2500, branchId: 'br-erode' },
    { code: 'W-PAE', name: 'Paediatric Ward', category: 'Paediatric', floor: 'Ground Floor', bedCount: 10, charge: 1800, branchId: 'br-erode' },
    { code: 'W-MAT', name: 'Maternity Ward', category: 'Maternity', floor: 'Second Floor', bedCount: 10, charge: 2400, branchId: 'br-cbe' },
    { code: 'W-ICU', name: 'Intensive Care Area', category: 'ICU Area', floor: 'Third Floor', bedCount: 10, charge: 7500, branchId: 'br-erode' },
    { code: 'W-EOA', name: 'Emergency Observation Area', category: 'Emergency Observation', floor: 'Ground Floor', bedCount: 6, charge: 2000, branchId: 'br-erode' },
  ];

  const wards: Ward[] = [];
  const rooms: Room[] = [];
  const beds: Bed[] = [];
  let bedSeq = 1;
  wardTemplates.forEach((wt, wIdx) => {
    const wardId = `ward-${wIdx + 1}`;
    wards.push({
      id: wardId,
      code: wt.code,
      name: wt.name,
      category: wt.category,
      floor: wt.floor,
      defaultDailyChargePaise: toPaise(wt.charge),
      status: 'Active',
      ...meta(wt.branchId),
    });

    const bedsPerRoom = wt.category === 'Private' ? 1 : wt.category === 'Semi-Private' ? 2 : 4;
    const roomCount = Math.ceil(wt.bedCount / bedsPerRoom);
    let createdInWard = 0;
    for (let r = 1; r <= roomCount; r++) {
      const roomId = `room-${wIdx + 1}-${r}`;
      rooms.push({
        id: roomId,
        wardId,
        roomNumber: `${wt.code}-${String(r).padStart(2, '0')}`,
        category: wt.category,
        dailyChargePaise: toPaise(wt.charge),
        status: 'Active',
        ...meta(wt.branchId),
      });
      for (let b = 0; b < bedsPerRoom && createdInWard < wt.bedCount; b++) {
        const bedId = `bed-${bedSeq}`;
        beds.push({
          id: bedId,
          bedNumber: `${wt.code}-B${String(createdInWard + 1).padStart(2, '0')}`,
          wardId,
          roomId,
          dailyChargePaise: toPaise(wt.charge),
          currentAdmissionId: null,
          currentPatientId: null,
          assignedConsultantId: null,
          status: 'Available',
          ...meta(wt.branchId),
        });
        bedSeq++;
        createdInWard++;
      }
    }
  });

  // 9. Appointments (280) & OPD Encounters (220)
  const appointments: Appointment[] = [];
  const encounters: Encounter[] = [];
  const visitTypes: Appointment['visitType'][] = [
    'New Consultation',
    'Follow-up',
    'Review',
    'Specialist Consultation',
    'Diagnostic Appointment',
  ];
  const sources: Appointment['bookingSource'][] = ['Walk-in', 'Reception', 'Phone Enquiry — Demo', 'Internal Referral'];
  const slotTimes = ['09:00', '09:30', '10:00', '10:30', '11:00', '11:30', '12:00', '14:00', '14:30', '15:00', '16:00', '16:30'];

  // Track occupied (doctorId + date + time) to ensure seeded appointments never overlap
  const usedSlots = new Set<string>();
  const activePatients = patients.filter((p) => p.status === 'Active');

  for (let i = 1; i <= 280; i++) {
    const patient = activePatients[i % activePatients.length];
    const doc = doctors[i % 27]; // active doctors
    const dayOffset =
      i <= 26 ? 0 : i <= 50 ? randInt(1, 10) : -randInt(1, 85);
    const apptDate = format(addDays(anchorDate, dayOffset), 'yyyy-MM-dd');

    let slot = slotTimes[i % slotTimes.length];
    for (let attempt = 0; attempt < slotTimes.length; attempt++) {
      const candidate = slotTimes[(i + attempt) % slotTimes.length];
      const key = `${doc.id}_${apptDate}_${candidate}`;
      if (!usedSlots.has(key)) {
        usedSlots.add(key);
        slot = candidate;
        break;
      }
    }

    let status: Appointment['status'] = 'Completed';
    if (dayOffset > 0) {
      status = i % 3 === 0 ? 'Confirmed' : 'Scheduled';
    } else if (dayOffset === 0) {
      const todayStatuses: Appointment['status'][] = [
        'Scheduled',
        'Confirmed',
        'Checked In',
        'Waiting',
        'In Consultation',
        'Completed',
      ];
      status = todayStatuses[i % todayStatuses.length];
    } else {
      if (i % 14 === 0) status = 'Cancelled';
      else if (i % 19 === 0) status = 'No Show';
      else status = 'Completed';
    }

    const apptId = `apt-${i}`;
    appointments.push({
      id: apptId,
      referenceNumber: `APT-${year}-${String(i).padStart(5, '0')}`,
      patientId: patient.id,
      departmentId: doc.departmentId,
      doctorId: doc.id,
      appointmentDate: apptDate,
      startTime: slot,
      durationMinutes: 15,
      visitType: visitTypes[i % visitTypes.length],
      bookingSource: sources[i % sources.length],
      reason: 'Scheduled outpatient administrative consultation',
      notes: 'Fictional appointment record',
      status,
      ...meta(doc.branchId),
    });
  }

  // Encounters (220) — link first ~180 completed/active appointments + 40 walk-ins
  const eligibleAppts = appointments.filter(
    (a) => a.status === 'Completed' || a.status === 'Checked In' || a.status === 'Waiting' || a.status === 'In Consultation'
  );
  for (let i = 1; i <= 220; i++) {
    const linkedAppt = i <= eligibleAppts.length ? eligibleAppts[i - 1] : undefined;
    const patient = linkedAppt
      ? patients.find((p) => p.id === linkedAppt.patientId)!
      : activePatients[(i * 3) % activePatients.length];
    const doc = linkedAppt
      ? doctors.find((d) => d.id === linkedAppt.doctorId)!
      : doctors[i % 27];
    const visitDate = linkedAppt
      ? linkedAppt.appointmentDate
      : i <= 200
        ? todayStr
        : format(subDays(anchorDate, randInt(1, 60)), 'yyyy-MM-dd');

    const isToday = visitDate === todayStr;
    const encStatuses: Encounter['status'][] = [
      'Registered',
      'Waiting',
      'In Consultation',
      'Investigation Requested',
      'Billing Pending',
      'Completed',
    ];
    const status: Encounter['status'] = isToday
      ? encStatuses[i % encStatuses.length]
      : 'Completed';

    const encId = `opd-${i}`;
    if (linkedAppt) {
      linkedAppt.linkedEncounterId = encId;
    }

    encounters.push({
      id: encId,
      referenceNumber: `OPD-${year}-${String(i).padStart(5, '0')}`,
      queueToken: `Q-${String((i % 45) + 1).padStart(3, '0')}`,
      patientId: patient.id,
      appointmentId: linkedAppt?.id,
      departmentId: doc.departmentId,
      doctorId: doc.id,
      visitDate,
      checkInTime: linkedAppt?.startTime ?? '10:15',
      visitType: linkedAppt?.visitType ?? 'New Consultation',
      visitReason: 'General outpatient visit documentation (Demo)',
      consultationFeePaise: doc.consultationFeePaise,
      observationsText: 'BP: 120/80 mmHg (Demo), Pulse: 76 bpm (Demo), Temp: 98.4 F',
      consultationNotes: 'Manually entered fictional consultation documentation for ERP demonstration.',
      followUpNotes: 'Follow-up review as scheduled.',
      status,
      ...meta(doc.branchId),
    });
  }

  // 10. Emergency Visits (14)
  const emergencyVisits: EmergencyVisit[] = [];
  const erStatuses: EmergencyVisit['status'][] = [
    'Registered',
    'Awaiting Assessment',
    'Under Review',
    'Observation Recorded',
    'Admitted',
    'Administratively Completed',
  ];
  for (let i = 1; i <= 14; i++) {
    const pat = activePatients[(i * 7) % activePatients.length];
    const doc = doctors[10]; // Emergency Medicine
    const dayAgo = i <= 4 ? 0 : randInt(1, 20);
    emergencyVisits.push({
      id: `er-${i}`,
      referenceNumber: `ER-${year}-${String(i).padStart(5, '0')}`,
      patientId: pat.id,
      arrivalDateTime: `${format(subDays(anchorDate, dayAgo), 'yyyy-MM-dd')}T${String(8 + (i % 12)).padStart(2, '0')}:20:00`,
      arrivalMethod: i % 3 === 0 ? 'Ambulance' : 'Walk-in',
      departmentId: 'dept-11',
      doctorId: doc.id,
      manualPriorityLabel: (['Routine Admin', 'Priority Admin', 'Immediate Admin'] as const)[i % 3],
      bayOrBedLabel: `ER-Bay-${(i % 6) + 1}`,
      notes: 'Demonstration emergency administrative tracking entry.',
      status: erStatuses[i % erStatuses.length],
      ...meta('br-erode'),
    });
  }

  // 11. Admissions (58), Bed Assignments, Nursing Records, Discharges
  const admissions: Admission[] = [];
  const bedAssignments: BedAssignment[] = [];
  const nursingObservations: NursingObservation[] = [];
  const nursingTasks: NursingTask[] = [];
  const dischargeRecords: DischargeRecord[] = [];

  // Make ~42 active admissions (occupying 42 of 100 beds), 4 reserved, 3 cleaning, 2 maintenance, rest available; plus 16 discharged historical admissions = 58 total
  const activeAdmitCount = 42;
  for (let i = 1; i <= 58; i++) {
    const isActive = i <= activeAdmitCount;
    const patient = activePatients[i];
    const doc = doctors[i % 27];
    const bed = beds[(i - 1) % beds.length];
    const ward = wards.find((w) => w.id === bed.wardId)!;
    const admitDaysAgo = isActive ? randInt(1, 9) : randInt(10, 80);
    const admitDt = `${format(subDays(anchorDate, admitDaysAgo), 'yyyy-MM-dd')}T10:30:00`;
    const los = isActive ? admitDaysAgo : randInt(2, 7);
    const dischDt = isActive
      ? undefined
      : `${format(subDays(anchorDate, admitDaysAgo - los), 'yyyy-MM-dd')}T11:00:00`;

    const admId = `adm-${i}`;
    const admStatus: Admission['status'] = isActive
      ? i % 9 === 0
        ? 'Discharge Planned'
        : 'Admitted'
      : 'Discharged';

    admissions.push({
      id: admId,
      referenceNumber: `IPD-${year}-${String(i).padStart(5, '0')}`,
      patientId: patient.id,
      admissionType: i % 5 === 0 ? 'Emergency' : 'Planned',
      departmentId: doc.departmentId,
      doctorId: doc.id,
      wardId: ward.id,
      roomCategory: ward.category,
      bedId: bed.id,
      admissionDateTime: admitDt,
      expectedDischargeDate: format(addDays(subDays(anchorDate, admitDaysAgo), 4), 'yyyy-MM-dd'),
      actualDischargeDateTime: dischDt,
      attendantContact: patient.emergencyContactMobile,
      billingCategory: i % 4 === 0 ? 'Insurance — Demo' : 'Self-Pay',
      insuranceReference: i % 4 === 0 ? `POL-DEMO-${1000 + i}` : undefined,
      notes: 'Fictional inpatient administrative record.',
      doctorNotes: 'Daily administrative rounding note recorded (Demo).',
      status: admStatus,
      ...meta(ward.branchId),
    });

    if (isActive) {
      bed.status = 'Occupied';
      bed.currentAdmissionId = admId;
      bed.currentPatientId = patient.id;
      bed.assignedConsultantId = doc.id;
    }

    bedAssignments.push({
      id: `ba-${i}`,
      admissionId: admId,
      patientId: patient.id,
      wardId: ward.id,
      bedId: bed.id,
      assignedAt: admitDt,
      releasedAt: dischDt,
      dailyChargePaise: bed.dailyChargePaise,
      reason: 'Initial admission bed allocation',
      status: isActive ? 'Active' : 'Released',
      ...meta(ward.branchId),
    });

    nursingObservations.push({
      id: `nobs-${i}`,
      admissionId: admId,
      patientId: patient.id,
      recordedAt: isActive ? `${todayStr}T08:00:00` : admitDt,
      recordedByStaff: employees[28 + (i % 18)].name,
      temperatureText: '98.6 °F',
      pulseText: `${72 + (i % 14)} bpm`,
      bloodPressureText: '120/78 mmHg',
      respiratoryRateText: '16 /min',
      spo2Text: '98 %',
      notes: 'Routine demonstration nursing observation record.',
      status: 'Recorded',
      ...meta(ward.branchId),
    });

    if (!isActive) {
      dischargeRecords.push({
        id: `dis-${i}`,
        referenceNumber: `DIS-${year}-${String(i).padStart(5, '0')}`,
        admissionId: admId,
        patientId: patient.id,
        doctorId: doc.id,
        wardId: ward.id,
        bedId: bed.id,
        admissionDateTime: admitDt,
        dischargeDateTime: dischDt!,
        lengthOfStayDays: los,
        dischargeSummaryText: 'Fictional administrative discharge summary documentation.',
        followUpDocumentation: 'Follow-up outpatient visit in 7 days (Demo).',
        bedReleasedToCleaning: true,
        status: 'Completed',
        ...meta(ward.branchId),
      });
    }
  }

  // Mark a few available beds as Reserved / Cleaning / Maintenance for realistic bed map
  const freeBeds = beds.filter((b) => b.status === 'Available');
  freeBeds.slice(0, 4).forEach((b) => {
    b.status = 'Reserved';
  });
  freeBeds.slice(4, 7).forEach((b) => {
    b.status = 'Cleaning';
  });
  freeBeds.slice(7, 9).forEach((b) => {
    b.status = 'Maintenance';
  });

  // Nursing Tasks & Shift Handovers
  for (let i = 1; i <= 18; i++) {
    const adm = admissions[i - 1];
    nursingTasks.push({
      id: `ntask-${i}`,
      admissionId: adm.id,
      patientId: adm.patientId,
      wardId: adm.wardId,
      title: (['Documentation Pending', 'Record Review', 'Ward Handover', 'Discharge Preparation'] as const)[i % 4],
      taskCategory: (['Documentation Pending', 'Record Review', 'Ward Handover', 'Discharge Preparation'] as const)[i % 4],
      assignedNurse: employees[28 + (i % 18)].name,
      dueDateTime: `${todayStr}T${String(10 + (i % 8)).padStart(2, '0')}:00:00`,
      priorityLabel: (['Low', 'Medium', 'High'] as const)[i % 3],
      notes: 'Demonstration nursing coordination task.',
      status: i <= 6 ? 'Completed' : i <= 12 ? 'In Progress' : 'Pending',
      ...meta(adm.branchId),
    });
  }

  const shiftHandovers: ShiftHandover[] = wards.slice(0, 4).map((w, idx) => ({
    id: `ho-${idx + 1}`,
    wardId: w.id,
    outgoingStaff: employees[28 + idx].name,
    incomingStaff: employees[33 + idx].name,
    shiftPeriod: 'Morning → Evening',
    handoverDate: todayStr,
    patientReferences: admissions
      .filter((a) => a.wardId === w.id && a.status === 'Admitted')
      .slice(0, 3)
      .map((a) => a.referenceNumber),
    administrativeNotes: 'All ward documentation updated for demonstration handover.',
    openTaskCount: 2,
    status: 'Recorded',
    ...meta(w.branchId),
  }));

  // 12. Medical Records (40) & Referrals (15)
  const medicalRecords: MedicalRecord[] = [];
  for (let i = 1; i <= 40; i++) {
    const enc = encounters[i - 1];
    medicalRecords.push({
      id: `emr-${i}`,
      patientId: enc.patientId,
      encounterId: enc.id,
      recordDate: enc.visitDate,
      recordType: (['Medical History', 'Encounter Note', 'Examination Documentation', 'Diagnosis Text', 'Follow-up Plan'] as const)[i % 5],
      authorName: doctors.find((d) => d.id === enc.doctorId)?.name ?? 'Demo Consultant',
      title: `Fictional Clinical Documentation #${i}`,
      content: 'Manually recorded demonstration notes. Not validated for clinical decisions.',
      status: 'Recorded',
      ...meta(enc.branchId),
    });
  }

  const referrals: Referral[] = [];
  for (let i = 1; i <= 15; i++) {
    const enc = encounters[i];
    const fromDoc = doctors.find((d) => d.id === enc.doctorId)!;
    const toDoc = doctors[(i + 5) % 27];
    referrals.push({
      id: `ref-${i}`,
      referenceNumber: `REF-${year}-${String(i).padStart(5, '0')}`,
      patientId: enc.patientId,
      sourceEncounterId: enc.id,
      referringDoctorId: fromDoc.id,
      referralType: i % 4 === 0 ? 'External — Demo' : 'Internal',
      receivingDepartmentId: i % 4 === 0 ? undefined : toDoc.departmentId,
      receivingDoctorId: i % 4 === 0 ? undefined : toDoc.id,
      externalFacilityName: i % 4 === 0 ? 'Demo Regional Specialty Centre' : undefined,
      reason: 'Administrative specialist consultation referral (Demo)',
      referralDate: enc.visitDate,
      status: (['Requested', 'Scheduled', 'Acknowledged', 'Completed'] as const)[i % 4],
      ...meta(fromDoc.branchId),
    });
  }

  // 13. Lab Tests (45) & Lab Requests (165)
  const labCategories: LabTest['category'][] = [
    'Haematology',
    'Biochemistry',
    'Microbiology',
    'Clinical Pathology',
    'Immunology',
    'Other Investigations',
  ];
  const sampleTestNames = [
    'Complete Blood Count (Demo)', 'Haemoglobin Estimation', 'Platelet Count', 'ESR Test', 'Blood Grouping',
    'Fasting Blood Glucose', 'Post Prandial Glucose', 'HbA1c Test', 'Lipid Profile', 'Liver Function Panel',
    'Renal Function Panel', 'Serum Creatinine', 'Blood Urea', 'Serum Electrolytes', 'Serum Calcium',
    'Thyroid Profile (TSH/T3/T4)', 'Vitamin D Level', 'Vitamin B12 Level', 'Serum Ferritin', 'Uric Acid',
    'Urine Routine Analysis', 'Urine Culture (Demo)', 'Stool Routine Examination', 'Blood Culture (Demo)', 'Sputum Analysis',
    'CRP Quantitative', 'RA Factor', 'ASO Titre', 'Dengue Panel (Demo)', 'Typhoid Screening (Demo)',
    'Coagulation PT/INR', 'APTT Assay', 'Serum Bilirubin', 'SGOT / AST', 'SGPT / ALT',
    'Alkaline Phosphatase', 'Total Protein & Albumin', 'Serum Amylase', 'Serum Lipase', 'CPK Total',
    'Troponin Screening (Demo)', 'Procalcitonin (Demo)', 'D-Dimer Assay (Demo)', 'Iron Studies', 'Reticulocyte Count',
  ];
  const labTests: LabTest[] = sampleTestNames.map((name, i) => ({
    id: `ltest-${i + 1}`,
    code: `LT-${String(i + 1).padStart(3, '0')}`,
    name,
    category: labCategories[i % labCategories.length],
    sampleType: i % 5 === 0 ? 'Urine / Fluid' : 'Whole Blood / Serum',
    pricePaise: toPaise([250, 350, 450, 600, 850, 1200][i % 6]),
    turnaroundHours: [2, 4, 6, 12, 24][i % 5],
    status: 'Active',
    ...meta('br-erode'),
  }));

  const labRequests: LabRequest[] = [];
  const labRequestItems: LabRequestItem[] = [];
  let lrItemIdx = 1;
  for (let i = 1; i <= 165; i++) {
    const enc = encounters[i % encounters.length];
    const isPending = i <= 18;
    const reqStatus: LabRequest['status'] = isPending
      ? (['Requested', 'Sample Pending', 'Sample Recorded', 'Processing', 'Result Draft'] as const)[i % 5]
      : 'Completed';
    const lrId = `lr-${i}`;
    labRequests.push({
      id: lrId,
      referenceNumber: `LAB-${year}-${String(i).padStart(5, '0')}`,
      sampleId: `SMP-${year}-${String(i).padStart(5, '0')}`,
      patientId: enc.patientId,
      doctorId: enc.doctorId,
      encounterId: enc.id,
      requestDate: enc.visitDate,
      priorityLabel: i % 6 === 0 ? 'Priority' : 'Routine',
      notes: 'Demonstration laboratory request.',
      billedToInvoice: true,
      status: reqStatus,
      ...meta(enc.branchId),
    });

    const testCount = i % 3 === 0 ? 2 : 1;
    for (let t = 0; t < testCount; t++) {
      const test = labTests[(i + t) % labTests.length];
      labRequestItems.push({
        id: `lri-${lrItemIdx++}`,
        labRequestId: lrId,
        labTestId: test.id,
        testName: test.name,
        pricePaise: test.pricePaise,
        resultText: reqStatus === 'Completed' ? 'Demo Value Recorded' : undefined,
        unitsText: reqStatus === 'Completed' ? 'units' : undefined,
        resultNotes: reqStatus === 'Completed' ? 'Demonstration entry — non-clinical' : undefined,
        recordedBy: reqStatus === 'Completed' ? employees[57].name : undefined,
        recordedAt: reqStatus === 'Completed' ? nowIso : undefined,
        status: reqStatus === 'Completed' ? 'Completed' : 'Pending',
        ...meta(enc.branchId),
      });
    }
  }

  // 14. Imaging Services (12) & Radiology Requests (60)
  const imagingTemplates: Array<{ name: string; cat: ImagingService['category']; price: number }> = [
    { name: 'Chest X-Ray PA View (Demo)', cat: 'X-Ray', price: 450 },
    { name: 'Knee Joint X-Ray AP/Lat', cat: 'X-Ray', price: 550 },
    { name: 'Spine X-Ray Series', cat: 'X-Ray', price: 700 },
    { name: 'Abdomen & Pelvis Ultrasound', cat: 'Ultrasound', price: 1200 },
    { name: 'Obstetric Ultrasound (Demo)', cat: 'Ultrasound', price: 1500 },
    { name: 'Thyroid Ultrasound', cat: 'Ultrasound', price: 1100 },
    { name: 'CT Brain Plain (Demo)', cat: 'CT', price: 3200 },
    { name: 'CT Thorax High-Res (Demo)', cat: 'CT', price: 4800 },
    { name: 'CT Abdomen Contrast (Demo)', cat: 'CT', price: 5500 },
    { name: 'MRI Brain (Demo)', cat: 'MRI', price: 6800 },
    { name: 'MRI Spine Lumbar (Demo)', cat: 'MRI', price: 7200 },
    { name: 'ECG / Echo Screening (Demo)', cat: 'Other Imaging Services', price: 1400 },
  ];
  const imagingServices: ImagingService[] = imagingTemplates.map((t, i) => ({
    id: `img-${i + 1}`,
    code: `RAD-${String(i + 1).padStart(3, '0')}`,
    name: t.name,
    category: t.cat,
    pricePaise: toPaise(t.price),
    turnaroundHours: t.cat === 'X-Ray' ? 2 : 8,
    status: 'Active',
    ...meta('br-erode'),
  }));

  const imagingRequests: ImagingRequest[] = [];
  for (let i = 1; i <= 60; i++) {
    const svc = imagingServices[i % imagingServices.length];
    const enc = encounters[(i * 2) % encounters.length];
    const done = i > 12;
    imagingRequests.push({
      id: `rad-${i}`,
      referenceNumber: `RAD-${year}-${String(i).padStart(5, '0')}`,
      patientId: enc.patientId,
      doctorId: enc.doctorId,
      encounterId: enc.id,
      imagingServiceId: svc.id,
      serviceName: svc.name,
      imagingCategory: svc.category,
      scheduledDateTime: `${enc.visitDate}T11:30:00`,
      assignedTechnician: employees[62 + (i % 3)].name,
      pricePaise: svc.pricePaise,
      reportText: done ? 'Demonstration imaging administrative summary text.' : undefined,
      reportedBy: done ? doctors[22].name : undefined,
      reportedAt: done ? nowIso : undefined,
      billedToInvoice: true,
      status: done ? 'Completed' : (['Requested', 'Scheduled', 'Study Recorded', 'Report Pending'] as const)[i % 4],
      ...meta(enc.branchId),
    });
  }

  // 15. Operation Theatres (4) & Procedure Bookings (18)
  const operationTheatres: OperationTheatre[] = [
    { id: 'ot-1', code: 'OT-01', name: 'Major Theatre 1 (General)', floor: 'Third Floor', hourlyChargePaise: toPaise(6000), status: 'Active', ...meta('br-erode') },
    { id: 'ot-2', code: 'OT-02', name: 'Major Theatre 2 (Ortho/Neuro)', floor: 'Third Floor', hourlyChargePaise: toPaise(7500), status: 'Active', ...meta('br-erode') },
    { id: 'ot-3', code: 'OT-03', name: 'Daycare Procedure Suite', floor: 'First Floor', hourlyChargePaise: toPaise(3500), status: 'Active', ...meta('br-salem') },
    { id: 'ot-4', code: 'OT-04', name: 'Coimbatore Theatre Suite', floor: 'Second Floor', hourlyChargePaise: toPaise(6500), status: 'Active', ...meta('br-cbe') },
  ];

  const procedureBookings: ProcedureBooking[] = [];
  for (let i = 1; i <= 18; i++) {
    const adm = admissions[(i - 1) % admissions.length];
    const ot = operationTheatres[i % operationTheatres.length];
    const dayOff = i <= 5 ? 0 : i <= 9 ? randInt(1, 5) : -randInt(2, 20);
    procedureBookings.push({
      id: `proc-${i}`,
      referenceNumber: `OT-${year}-${String(i).padStart(5, '0')}`,
      patientId: adm.patientId,
      admissionId: adm.id,
      procedureDescription: `Scheduled Theatre Procedure #${i} (Demo)`,
      departmentId: adm.departmentId,
      doctorId: adm.doctorId,
      assignedPersonnel: [employees[28 + (i % 6)].name],
      theatreId: ot.id,
      bookingDate: format(addDays(anchorDate, dayOff), 'yyyy-MM-dd'),
      startTime: `${String(9 + (i % 6)).padStart(2, '0')}:00`,
      expectedDurationMinutes: 90,
      chargePaise: toPaise(15000 + i * 500),
      billedToInvoice: true,
      status: dayOff < 0 ? 'Completed' : dayOff === 0 ? 'Scheduled' : 'Requested',
      ...meta(ot.branchId),
    });
  }

  // 16. Suppliers (18)
  const supplierNames = [
    'Kaveri MedSupply Traders — Demo', 'Kongu Pharma Distributors', 'Nilgiri Surgical & Consumables',
    'Cauvery Diagnostic Reagents', 'Erode Healthcare Logistics', 'Salem Medical Depot',
    'Coimbatore Pharma Hub', 'Bhavani General Hospital Stores', 'Perundurai Lab Supplies',
    'Tiruppur Linen & Textiles', 'Namakkal Equipment Care', 'Karur Sterile Products',
    'Southern MedTech Instruments', 'Tamil Nadu Oxygen & Gases Demo', 'Deccan Pharmacy Wholesale',
    'Western Ghats Stationery & Print', 'Metro Clean & Hygiene Supplies', 'Apex Hospital Furniture Demo',
  ];
  const suppliers: Supplier[] = supplierNames.map((name, i) => ({
    id: `sup-${i + 1}`,
    code: `SUP-${String(i + 1).padStart(3, '0')}`,
    name,
    category: i % 3 === 0 ? 'Pharmaceuticals' : i % 3 === 1 ? 'Medical Consumables' : 'General & Equipment',
    contactPerson: `${pick(FIRST_NAMES_MALE)} ${pick(LAST_NAMES)}`,
    phone: `+91 94XXX XX${String(400 + i).slice(-3)}`,
    email: `orders.sup${i + 1}@example.com`,
    city: TAMIL_NADU_LOCATIONS[i % TAMIL_NADU_LOCATIONS.length].city,
    state: 'Tamil Nadu',
    paymentTerms: 'Net 30 Days (Demo)',
    outstandingBalancePaise: toPaise(i % 4 === 0 ? randInt(12000, 85000) : 0),
    lastPurchaseDate: format(subDays(anchorDate, randInt(3, 40)), 'yyyy-MM-dd'),
    status: 'Active',
    ...meta('br-erode'),
  }));

  // 17. Fictional Medicines (85) + General Inventory Items (65) + Batches + Stock Movements
  const inventoryItems: InventoryItem[] = [];
  const inventoryBatches: InventoryBatch[] = [];
  const stockMovements: StockMovement[] = [];

  const medForms = ['Tablet', 'Capsule', 'Syrup', 'Vial', 'Suspension', 'Cream', 'Drops'];
  const medCategories = ['Analgesic Demo', 'Antibiotic Demo', 'Cardiovascular Demo', 'Gastro Demo', 'Vitamins Demo', 'Respiratory Demo'];

  for (let i = 1; i <= 85; i++) {
    const id = `med-${i}`;
    const purchasePrice = randInt(12, 180);
    const sellingPrice = Math.round(purchasePrice * 1.35);
    const isLow = i <= 9;
    const batch1Qty = isLow ? randInt(4, 15) : randInt(60, 240);
    const batch2Qty = isLow ? 0 : randInt(40, 160);
    const totalAvail = batch1Qty + batch2Qty;
    const reorderLevel = 25;
    const sup = suppliers[i % suppliers.length];
    const branch = branches[i % 3];

    inventoryItems.push({
      id,
      sku: `MED-SKU-${String(i).padStart(4, '0')}`,
      name: `DemoMed Formulation ${String(i).padStart(2, '0')} (${medForms[i % medForms.length]})`,
      kind: 'Medicine',
      category: medCategories[i % medCategories.length],
      form: medForms[i % medForms.length],
      unit: i % 3 === 0 ? 'Bottle' : 'Strip / Unit',
      manufacturer: 'Demo Pharma Labs Ltd',
      storeLocation: 'Main Pharmacy Store',
      reorderLevel,
      purchasePricePaise: toPaise(purchasePrice),
      sellingPricePaise: toPaise(sellingPrice),
      preferredSupplierId: sup.id,
      availableQuantity: totalAvail,
      reservedQuantity: 0,
      status: 'Active',
      ...meta(branch.id),
    });

    // Batch 1 (some approaching expiry or expired for monitoring)
    const expDays = i <= 5 ? -10 : i <= 12 ? randInt(12, 45) : randInt(150, 540);
    const b1Id = `batch-${i}-1`;
    inventoryBatches.push({
      id: b1Id,
      itemId: id,
      batchNumber: `BM${year}-${String(i).padStart(3, '0')}A`,
      supplierId: sup.id,
      receivedDate: format(subDays(anchorDate, 60), 'yyyy-MM-dd'),
      expiryDate: format(addDays(anchorDate, expDays), 'yyyy-MM-dd'),
      purchasedQuantity: batch1Qty + 20,
      availableQuantity: batch1Qty,
      purchasePricePaise: toPaise(purchasePrice),
      sellingPricePaise: toPaise(sellingPrice),
      storeLocation: 'Main Pharmacy Store',
      status: expDays < 0 ? 'Expired' : batch1Qty === 0 ? 'Depleted' : 'Active',
      ...meta(branch.id),
    });

    stockMovements.push({
      id: `sm-m-${i}`,
      itemId: id,
      batchId: b1Id,
      movementType: 'Opening Balance',
      quantityDelta: batch1Qty,
      balanceAfter: batch1Qty,
      unitCostPaise: toPaise(purchasePrice),
      storeLocation: 'Main Pharmacy Store',
      reason: 'Seed demonstration opening stock',
      movementDate: format(subDays(anchorDate, 60), 'yyyy-MM-dd'),
      status: 'Posted',
      ...meta(branch.id),
    });

    if (batch2Qty > 0) {
      const b2Id = `batch-${i}-2`;
      inventoryBatches.push({
        id: b2Id,
        itemId: id,
        batchNumber: `BM${year}-${String(i).padStart(3, '0')}B`,
        supplierId: sup.id,
        receivedDate: format(subDays(anchorDate, 15), 'yyyy-MM-dd'),
        expiryDate: format(addDays(anchorDate, randInt(240, 620)), 'yyyy-MM-dd'),
        purchasedQuantity: batch2Qty,
        availableQuantity: batch2Qty,
        purchasePricePaise: toPaise(purchasePrice),
        sellingPricePaise: toPaise(sellingPrice),
        storeLocation: 'Main Pharmacy Store',
        status: 'Active',
        ...meta(branch.id),
      });
    }
  }

  const genCategories = [
    'General Consumables',
    'Medical Consumables — Inventory Records',
    'Stationery',
    'Housekeeping Supplies',
    'Laboratory Supplies',
    'Protective Equipment',
    'Maintenance Supplies',
    'Furniture and Accessories',
  ];

  for (let i = 1; i <= 65; i++) {
    const id = `gen-${i}`;
    const qty = i <= 6 ? randInt(3, 10) : randInt(35, 300);
    const cost = randInt(25, 950);
    const sup = suppliers[i % suppliers.length];
    const branch = branches[i % 3];
    inventoryItems.push({
      id,
      sku: `GEN-ITM-${String(i).padStart(4, '0')}`,
      name: `Hospital Supply Item ${String(i).padStart(2, '0')} (${genCategories[i % genCategories.length].split(' ')[0]})`,
      kind: 'General',
      category: genCategories[i % genCategories.length],
      unit: i % 4 === 0 ? 'Box' : 'Unit',
      storeLocation: i % 3 === 0 ? 'Lab Store' : 'Central General Store',
      reorderLevel: 20,
      purchasePricePaise: toPaise(cost),
      sellingPricePaise: toPaise(cost),
      preferredSupplierId: sup.id,
      availableQuantity: qty,
      reservedQuantity: 0,
      status: 'Active',
      ...meta(branch.id),
    });

    stockMovements.push({
      id: `sm-g-${i}`,
      itemId: id,
      movementType: 'Opening Balance',
      quantityDelta: qty,
      balanceAfter: qty,
      unitCostPaise: toPaise(cost),
      storeLocation: i % 3 === 0 ? 'Lab Store' : 'Central General Store',
      reason: 'Seed demonstration general store balance',
      movementDate: format(subDays(anchorDate, 45), 'yyyy-MM-dd'),
      status: 'Posted',
      ...meta(branch.id),
    });
  }

  // 18. Prescriptions (45) & Pharmacy Sales (25)
  const prescriptions: Prescription[] = [];
  for (let i = 1; i <= 45; i++) {
    const enc = encounters[i % encounters.length];
    const med1 = inventoryItems[15 + (i % 25)];
    const med2 = inventoryItems[20 + ((i + 7) % 25)];
    const rxStatus: Prescription['status'] =
      i <= 10 ? 'Pending Dispensing' : i <= 15 ? 'Partially Dispensed' : 'Dispensed';
    prescriptions.push({
      id: `rx-${i}`,
      referenceNumber: `RX-${year}-${String(i).padStart(5, '0')}`,
      patientId: enc.patientId,
      encounterId: enc.id,
      doctorId: enc.doctorId,
      prescriptionDate: enc.visitDate,
      items: [
        {
          id: `rxi-${i}-1`,
          medicineId: med1.id,
          medicineName: med1.name,
          strengthText: 'Standard Demo Strength',
          dosageText: '1 Unit (Placeholder)',
          frequencyText: 'As documented',
          durationText: '5 Days',
          quantity: 10,
          dispensedQuantity: rxStatus === 'Dispensed' ? 10 : rxStatus === 'Partially Dispensed' ? 5 : 0,
        },
        {
          id: `rxi-${i}-2`,
          medicineId: med2.id,
          medicineName: med2.name,
          strengthText: 'Standard Demo Strength',
          dosageText: '1 Unit (Placeholder)',
          frequencyText: 'As documented',
          durationText: '5 Days',
          quantity: 10,
          dispensedQuantity: rxStatus === 'Dispensed' ? 10 : 0,
        },
      ],
      notes: 'DEMONSTRATION — NOT A VALID MEDICAL PRESCRIPTION',
      status: rxStatus,
      ...meta(enc.branchId),
    });
  }

  const pharmacySales: PharmacySale[] = [];
  for (let i = 1; i <= 25; i++) {
    const rx = prescriptions[15 + i];
    const med = inventoryItems.find((m) => m.id === rx.items[0].medicineId)!;
    const batch = inventoryBatches.find((b) => b.itemId === med.id)!;
    const amt = med.sellingPricePaise * 10;
    pharmacySales.push({
      id: `psale-${i}`,
      referenceNumber: `PHM-${year}-${String(i).padStart(5, '0')}`,
      patientId: rx.patientId,
      prescriptionId: rx.id,
      saleDate: rx.prescriptionDate,
      items: [
        {
          id: `psi-${i}`,
          itemId: med.id,
          itemName: med.name,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          quantity: 10,
          returnedQuantity: 0,
          unitPricePaise: med.sellingPricePaise,
          discountPaise: 0,
          taxRatePercent: 0,
          lineTotalPaise: amt,
        },
      ],
      subtotalPaise: amt,
      discountPaise: 0,
      taxPaise: 0,
      netAmountPaise: amt,
      paymentMethod: i % 2 === 0 ? 'Cash' : 'UPI — Simulated',
      status: 'Completed',
      ...meta(rx.branchId),
    });
  }

  // 19. Purchase Orders (30), Goods Receipts & Supplier Bills
  const purchaseOrders: PurchaseOrder[] = [];
  const goodsReceipts: GoodsReceipt[] = [];
  const supplierBills: SupplierBill[] = [];
  const poStatuses: PurchaseOrder['status'][] = [
    'Draft',
    'Submitted',
    'Approved',
    'Ordered',
    'Partially Received',
    'Received',
  ];
  for (let i = 1; i <= 30; i++) {
    const sup = suppliers[i % suppliers.length];
    const item = inventoryItems[i % inventoryItems.length];
    const qty = 100;
    const poStatus = poStatuses[i % poStatuses.length];
    const receivedQty = poStatus === 'Received' ? 100 : poStatus === 'Partially Received' ? 50 : 0;
    const orderDate = format(subDays(anchorDate, randInt(1, 50)), 'yyyy-MM-dd');
    const poId = `po-${i}`;
    const total = qty * item.purchasePricePaise;
    purchaseOrders.push({
      id: poId,
      referenceNumber: `PO-${year}-${String(i).padStart(5, '0')}`,
      supplierId: sup.id,
      destinationStore: item.storeLocation,
      orderDate,
      expectedDeliveryDate: format(addDays(subDays(anchorDate, 5), 10), 'yyyy-MM-dd'),
      items: [
        {
          id: `poi-${i}`,
          itemId: item.id,
          itemName: item.name,
          orderedQty: qty,
          receivedQty,
          unitCostPaise: item.purchasePricePaise,
          discountPaise: 0,
          taxRatePercent: 0,
        },
      ],
      additionalChargesPaise: 0,
      totalAmountPaise: total,
      notes: 'Demonstration procurement order',
      status: poStatus,
      ...meta('br-erode'),
    });

    if (receivedQty > 0) {
      const grnId = `grn-${i}`;
      goodsReceipts.push({
        id: grnId,
        referenceNumber: `GRN-${year}-${String(i).padStart(5, '0')}`,
        purchaseOrderId: poId,
        supplierId: sup.id,
        receivedDate: orderDate,
        storeLocation: item.storeLocation,
        items: [
          {
            poItemId: `poi-${i}`,
            itemId: item.id,
            quantityReceived: receivedQty,
            batchNumber: `GRN-B-${i}`,
            unitCostPaise: item.purchasePricePaise,
          },
        ],
        status: 'Recorded',
        ...meta('br-erode'),
      });
      supplierBills.push({
        id: `sbill-${i}`,
        referenceNumber: `BILL-${year}-${String(i).padStart(5, '0')}`,
        supplierId: sup.id,
        purchaseOrderId: poId,
        goodsReceiptId: grnId,
        billDate: orderDate,
        dueDate: format(addDays(new Date(orderDate), 30), 'yyyy-MM-dd'),
        totalAmountPaise: receivedQty * item.purchasePricePaise,
        paidAmountPaise: poStatus === 'Received' ? receivedQty * item.purchasePricePaise : 0,
        status: poStatus === 'Received' ? 'Paid' : 'Open',
        ...meta('br-erode'),
      });
    }
  }

  // 20. Service Catalogue (16)
  const serviceCatalogue: ServiceCatalogueItem[] = [
    { id: 'svc-1', code: 'SVC-REG', name: 'Outpatient Registration Admin Fee', category: 'Registration', defaultPricePaise: toPaise(100), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-2', code: 'SVC-CON', name: 'Specialist Consultation Fee', category: 'Consultation', defaultPricePaise: toPaise(500), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-3', code: 'SVC-FUP', name: 'Follow-up Consultation Fee', category: 'Consultation', defaultPricePaise: toPaise(300), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-4', code: 'SVC-RGEN', name: 'General Ward Daily Room Charge', category: 'Room Charges', defaultPricePaise: toPaise(1200), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-5', code: 'SVC-RPVT', name: 'Private Room Daily Charge', category: 'Room Charges', defaultPricePaise: toPaise(4200), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-6', code: 'SVC-RICU', name: 'ICU Area Daily Bed Charge', category: 'Room Charges', defaultPricePaise: toPaise(7500), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-7', code: 'SVC-PROC', name: 'Minor Procedure Room Charge', category: 'Procedures', defaultPricePaise: toPaise(2500), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-8', code: 'SVC-AMB', name: 'Local Ambulance Trip Charge', category: 'Ambulance', defaultPricePaise: toPaise(1500), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
    { id: 'svc-9', code: 'SVC-ADM', name: 'Admission Administration Charge', category: 'Administrative Services', defaultPricePaise: toPaise(500), taxRatePercent: 0, status: 'Active', ...meta('br-erode') },
  ];

  // 21. Invoices (210), Payments, Allocations, Credit Notes
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];
  const paymentAllocations: PaymentAllocation[] = [];
  const creditNotes: CreditNote[] = [];
  const paymentMethods: Payment['paymentMethod'][] = [
    'Cash',
    'UPI — Simulated',
    'Card — Simulated',
    'Bank Transfer — Simulated',
  ];

  let paySeq = 1;
  let allocSeq = 1;
  for (let i = 1; i <= 210; i++) {
    const isAdmissionInv = i <= 50;
    const adm = isAdmissionInv ? admissions[i - 1] : undefined;
    const enc = !isAdmissionInv ? encounters[(i - 51) % encounters.length] : undefined;
    const patientId = adm ? adm.patientId : enc!.patientId;
    const branchId = adm ? adm.branchId : enc!.branchId;
    const departmentId = adm ? adm.departmentId : enc!.departmentId;
    const invDate = adm
      ? adm.admissionDateTime.slice(0, 10)
      : enc!.visitDate;

    const lines: InvoiceLine[] = [];
    const catPool: Invoice['category'][] = ['Consultation', 'Laboratory', 'Radiology', 'Pharmacy', 'Room Charges', 'Procedures'];
    const mainCat = adm ? 'Room Charges' : catPool[i % 4];

    if (adm) {
      const days = Math.max(1, randInt(2, 6));
      const roomRate = toPaise(2400);
      const calc = calculateInvoiceLine({ quantity: days, unitPricePaise: roomRate, discountPaise: 0, taxRatePercent: 0 });
      lines.push({
        id: `invl-${i}-1`,
        category: 'Room Charges',
        description: `Inpatient Bed & Room Charges (${days} days)`,
        quantity: days,
        unitPricePaise: roomRate,
        discountPaise: 0,
        taxRatePercent: 0,
        lineSubtotalPaise: calc.lineSubtotalPaise,
        taxAmountPaise: calc.taxAmountPaise,
        lineTotalPaise: calc.lineTotalPaise,
      });
      const procRate = toPaise(4500);
      const procCalc = calculateInvoiceLine({ quantity: 1, unitPricePaise: procRate, discountPaise: 0, taxRatePercent: 0 });
      lines.push({
        id: `invl-${i}-2`,
        category: 'Procedures',
        description: 'Inpatient Care & Procedure Administration',
        quantity: 1,
        unitPricePaise: procRate,
        discountPaise: 0,
        taxRatePercent: 0,
        lineSubtotalPaise: procCalc.lineSubtotalPaise,
        taxAmountPaise: procCalc.taxAmountPaise,
        lineTotalPaise: procCalc.lineTotalPaise,
      });
    } else {
      const fee = enc?.consultationFeePaise ?? toPaise(500);
      const calc1 = calculateInvoiceLine({ quantity: 1, unitPricePaise: fee, discountPaise: 0, taxRatePercent: 0 });
      lines.push({
        id: `invl-${i}-1`,
        category: 'Consultation',
        description: 'Outpatient Consultation Fee',
        quantity: 1,
        unitPricePaise: fee,
        discountPaise: 0,
        taxRatePercent: 0,
        lineSubtotalPaise: calc1.lineSubtotalPaise,
        taxAmountPaise: calc1.taxAmountPaise,
        lineTotalPaise: calc1.lineTotalPaise,
      });
      if (i % 2 === 0) {
        const labFee = toPaise([450, 650, 900][i % 3]);
        const calc2 = calculateInvoiceLine({ quantity: 1, unitPricePaise: labFee, discountPaise: 0, taxRatePercent: 0 });
        lines.push({
          id: `invl-${i}-2`,
          category: 'Laboratory',
          description: 'Laboratory Investigation Charges (Demo)',
          quantity: 1,
          unitPricePaise: labFee,
          discountPaise: 0,
          taxRatePercent: 0,
          lineSubtotalPaise: calc2.lineSubtotalPaise,
          taxAmountPaise: calc2.taxAmountPaise,
          lineTotalPaise: calc2.lineTotalPaise,
        });
      }
      if (i % 5 === 0) {
        const radFee = toPaise(1200);
        const calc3 = calculateInvoiceLine({ quantity: 1, unitPricePaise: radFee, discountPaise: 0, taxRatePercent: 0 });
        lines.push({
          id: `invl-${i}-3`,
          category: 'Radiology',
          description: 'Radiology & Imaging Charges (Demo)',
          quantity: 1,
          unitPricePaise: radFee,
          discountPaise: 0,
          taxRatePercent: 0,
          lineSubtotalPaise: calc3.lineSubtotalPaise,
          taxAmountPaise: calc3.taxAmountPaise,
          lineTotalPaise: calc3.lineTotalPaise,
        });
      }
    }

    const totals = calculateInvoiceTotals(
      lines.map((l) => ({
        quantity: l.quantity,
        unitPricePaise: l.unitPricePaise,
        discountPaise: l.discountPaise,
        taxRatePercent: l.taxRatePercent,
      }))
    );

    const invId = `inv-${i}`;
    let invStatus: Invoice['status'] = 'Paid';
    let paidPaise = totals.netAmountPaise;
    const creditPaise = 0;

    if (i % 15 === 0) {
      invStatus = 'Draft';
      paidPaise = 0;
    } else if (i % 11 === 0) {
      invStatus = 'Issued';
      paidPaise = 0;
    } else if (i % 7 === 0) {
      invStatus = 'Partially Paid';
      paidPaise = Math.round(totals.netAmountPaise * 0.5);
    } else if (i % 29 === 0) {
      invStatus = 'Overdue';
      paidPaise = 0;
    } else if (i === 208) {
      invStatus = 'Cancelled';
      paidPaise = 0;
    }

    const balancePaise = Math.max(0, totals.netAmountPaise - paidPaise - creditPaise);

    invoices.push({
      id: invId,
      referenceNumber: `INV-${year}-${String(i).padStart(5, '0')}`,
      patientId,
      encounterId: enc?.id,
      admissionId: adm?.id,
      departmentId,
      invoiceDate: invDate,
      dueDate: format(addDays(new Date(invDate), 15), 'yyyy-MM-dd'),
      category: mainCat,
      lines,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: totals.discountPaise,
      taxPaise: totals.taxPaise,
      roundOffPaise: totals.roundOffPaise,
      netAmountPaise: totals.netAmountPaise,
      paidAmountPaise: paidPaise,
      creditAmountPaise: creditPaise,
      balancePaise,
      paymentTerms: 'Due on Receipt (Demo)',
      notes: 'Fictional hospital demonstration invoice.',
      status: invStatus,
      ...meta(branchId),
    });

    if (adm && !adm.invoiceId) adm.invoiceId = invId;
    if (enc && !enc.invoiceId) enc.invoiceId = invId;

    if (paidPaise > 0) {
      const pId = `pay-${paySeq}`;
      const method = paymentMethods[paySeq % paymentMethods.length];
      payments.push({
        id: pId,
        referenceNumber: `RCT-${year}-${String(paySeq).padStart(5, '0')}`,
        patientId,
        invoiceId: invId,
        paymentDate: invDate,
        amountPaise: paidPaise,
        allocatedAmountPaise: paidPaise,
        unallocatedAdvancePaise: 0,
        paymentMethod: method,
        transactionReference: method === 'Cash' ? undefined : `SIM-TXN-${10000 + paySeq}`,
        counterId: 'ctr-1',
        counterSessionId: 'csess-1',
        receivedBy: 'Suresh N. (Accountant)',
        status: 'Completed',
        ...meta(branchId),
      });
      paymentAllocations.push({
        id: `palloc-${allocSeq++}`,
        paymentId: pId,
        invoiceId: invId,
        amountPaise: paidPaise,
        allocatedAt: `${invDate}T12:00:00`,
        status: 'Active',
        ...meta(branchId),
      });
      paySeq++;
    }
  }

  // Add one sample Credit Note
  creditNotes.push({
    id: 'cn-1',
    referenceNumber: `CN-${year}-00001`,
    invoiceId: invoices[10].id,
    patientId: invoices[10].patientId,
    creditDate: todayStr,
    amountPaise: toPaise(200),
    reason: 'Demonstration administrative discount adjustment',
    status: 'Applied',
    ...meta(invoices[10].branchId),
  });

  // 22. Cash Counters & Sessions
  const cashCounters: CashCounter[] = [
    { id: 'ctr-1', code: 'CTR-ERD', name: 'Main Billing Counter — Erode', location: 'Ground Floor Lobby', status: 'Active', ...meta('br-erode') },
    { id: 'ctr-2', code: 'CTR-SLM', name: 'Salem Front Desk Counter', location: 'Salem Reception', status: 'Active', ...meta('br-salem') },
    { id: 'ctr-3', code: 'CTR-CBE', name: 'Coimbatore Reception Counter', location: 'Coimbatore Lobby', status: 'Active', ...meta('br-cbe') },
  ];
  const cashCounterSessions: CashCounterSession[] = [
    {
      id: 'csess-1',
      counterId: 'ctr-1',
      openedBy: 'Suresh N. (Accountant)',
      openedAt: `${todayStr}T08:00:00`,
      openingBalancePaise: toPaise(10000),
      cashReceiptsPaise: toPaise(14500),
      cashExpensesPaise: toPaise(1200),
      cashRefundsPaise: 0,
      expectedClosingPaise: toPaise(23300),
      status: 'Open',
      ...meta('br-erode'),
    },
  ];

  // 23. Insurance Providers (5) & Claims (24) & Settlements
  const insuranceProviders: InsuranceProvider[] = [
    { id: 'ins-1', code: 'INS-STAR', name: 'Star Demo Health Assurance', type: 'Insurer', contactPerson: 'Rajan K.', phone: '+91 44XXX XX101', email: 'claims.star@example.com', status: 'Active', ...meta('br-erode') },
    { id: 'ins-2', code: 'INS-MEDI', name: 'MediAssist Demo TPA Services', type: 'TPA', contactPerson: 'Meena S.', phone: '+91 44XXX XX102', email: 'tpa.medi@example.com', status: 'Active', ...meta('br-erode') },
    { id: 'ins-3', code: 'INS-UNITED', name: 'United Health Demo Corp', type: 'Insurer', contactPerson: 'Vikram P.', phone: '+91 44XXX XX103', email: 'claims.united@example.com', status: 'Active', ...meta('br-erode') },
    { id: 'ins-4', code: 'INS-VIDAL', name: 'Vidal Demo TPA Network', type: 'TPA', contactPerson: 'Anand R.', phone: '+91 44XXX XX104', email: 'tpa.vidal@example.com', status: 'Active', ...meta('br-salem') },
    { id: 'ins-5', code: 'INS-APOLLO', name: 'Care Shield Demo Insurance', type: 'Insurer', contactPerson: 'Priya N.', phone: '+91 44XXX XX105', email: 'claims.care@example.com', status: 'Active', ...meta('br-cbe') },
  ];

  const insuranceClaims: InsuranceClaim[] = [];
  const insuranceSettlements: InsuranceSettlement[] = [];
  const claimStatuses: InsuranceClaim['status'][] = [
    'Submitted — Demo',
    'Under Review',
    'Approved',
    'Partially Approved',
    'Settled',
  ];
  for (let i = 1; i <= 24; i++) {
    const adm = admissions[(i * 2) % admissions.length];
    const prov = insuranceProviders[i % insuranceProviders.length];
    const claimed = toPaise(randInt(25000, 95000));
    const st = claimStatuses[i % claimStatuses.length];
    const approved = st === 'Approved' || st === 'Settled' ? claimed : st === 'Partially Approved' ? Math.round(claimed * 0.75) : 0;
    const settled = st === 'Settled' ? approved : 0;
    const clmId = `clm-${i}`;
    insuranceClaims.push({
      id: clmId,
      referenceNumber: `CLM-${year}-${String(i).padStart(5, '0')}`,
      patientId: adm.patientId,
      admissionId: adm.id,
      invoiceId: adm.invoiceId,
      providerId: prov.id,
      policyReference: `POL-DEMO-${202600 + i}`,
      memberReference: `MEM-${5000 + i}`,
      coverageDescription: 'Inpatient hospitalization demo policy coverage',
      claimedAmountPaise: claimed,
      approvedAmountPaise: approved,
      settledAmountPaise: settled,
      status: st,
      ...meta(adm.branchId),
    });
    if (settled > 0) {
      insuranceSettlements.push({
        id: `settle-${i}`,
        claimId: clmId,
        invoiceId: adm.invoiceId,
        settlementDate: todayStr,
        amountPaise: settled,
        referenceText: `SETTLE-DEMO-${i}`,
        status: 'Settled',
        ...meta(adm.branchId),
      });
    }
  }

  // 24. Expenses (72)
  const expenses: Expense[] = [];
  const expenseCats: Expense['category'][] = [
    'Salaries', 'Rent', 'Electricity', 'Water', 'Maintenance',
    'Medical Supplies', 'General Supplies', 'Equipment', 'Housekeeping',
    'Transportation', 'Administrative Expenses',
  ];
  for (let i = 1; i <= 72; i++) {
    const cat = expenseCats[i % expenseCats.length];
    const expDate = format(subDays(anchorDate, randInt(0, 80)), 'yyyy-MM-dd');
    const st: Expense['status'] = i <= 6 ? 'Pending Approval' : i <= 10 ? 'Approved' : 'Paid';
    expenses.push({
      id: `exp-${i}`,
      referenceNumber: `EXP-${year}-${String(i).padStart(5, '0')}`,
      category: cat,
      description: `${cat} monthly administrative expense #${i} (Demo)`,
      departmentId: departments[i % departments.length].id,
      expenseDate: expDate,
      amountPaise: toPaise(randInt(1500, 48000)),
      payee: `Demo Vendor / Utility #${(i % 10) + 1}`,
      paymentMethod: i % 3 === 0 ? 'Cash' : 'Bank Transfer — Simulated',
      receiptReference: `VCH-${1000 + i}`,
      status: st,
      paidAt: st === 'Paid' ? `${expDate}T16:00:00` : undefined,
      ...meta(branches[i % 3].id),
    });
  }

  // 25. Attendance (last 30 days for all 80 employees + historical summary = ~90 days sample)
  const attendance: Attendance[] = [];
  let attSeq = 1;
  for (let d = 0; d < 90; d++) {
    const attDate = format(subDays(anchorDate, d), 'yyyy-MM-dd');
    const isSunday = subDays(anchorDate, d).getDay() === 0;
    // Seed full 80 employees for last 10 days, and 25 sampled employees for days 10..89 for crisp performance
    const empSlice = d < 10 ? employees : employees.slice(0, 25);
    for (const emp of empSlice) {
      const status: Attendance['status'] = isSunday
        ? 'Weekly Off'
        : (attSeq % 29 === 0 ? 'Absent' : attSeq % 23 === 0 ? 'Half Day' : 'Present');
      attendance.push({
        id: `att-${attSeq++}`,
        employeeId: emp.id,
        attendanceDate: attDate,
        shiftId: emp.shiftId,
        checkInTime: status === 'Present' || status === 'Half Day' ? '09:00' : undefined,
        checkOutTime: status === 'Present' ? '17:30' : status === 'Half Day' ? '13:00' : undefined,
        workedMinutes: status === 'Present' ? 510 : status === 'Half Day' ? 240 : 0,
        status,
        ...meta(emp.branchId),
      });
    }
  }

  // Leave Requests (16)
  const leaveRequests: LeaveRequest[] = [];
  for (let i = 1; i <= 16; i++) {
    const emp = employees[i % 45];
    const start = format(addDays(anchorDate, i <= 6 ? randInt(1, 10) : -randInt(5, 35)), 'yyyy-MM-dd');
    const end = format(addDays(new Date(start), 1), 'yyyy-MM-dd');
    leaveRequests.push({
      id: `lv-${i}`,
      employeeId: emp.id,
      doctorId: emp.staffCategory === 'Doctors' ? doctors.find((d) => d.employeeId === emp.id)?.id : undefined,
      leaveType: (['Casual Leave', 'Earned Leave', 'Sick Leave — Demo'] as const)[i % 3],
      startDate: start,
      endDate: end,
      isHalfDay: false,
      daysCount: 2,
      reason: 'Personal administrative leave request (Demo)',
      status: i <= 5 ? 'Pending' : i <= 13 ? 'Approved' : 'Rejected',
      ...meta(emp.branchId),
    });
  }

  // Payroll Records (2 previous months for top 40 employees = 80 payroll records)
  const payrollRecords: PayrollRecord[] = [];
  const prevMonth1 = format(subMonths(anchorDate, 1), 'yyyy-MM');
  const prevMonth2 = format(subMonths(anchorDate, 2), 'yyyy-MM');
  let prIdx = 1;
  for (const period of [prevMonth2, prevMonth1]) {
    for (const emp of employees.slice(0, 40)) {
      const gross = emp.basicSalaryPaise + emp.allowancesPaise;
      const net = Math.max(0, gross - emp.defaultDeductionsPaise);
      payrollRecords.push({
        id: `pr-${prIdx++}`,
        employeeId: emp.id,
        payPeriod: period,
        payableDays: 26,
        unpaidLeaveDays: 0,
        basicSalaryPaise: emp.basicSalaryPaise,
        allowancesPaise: emp.allowancesPaise,
        manualAdjustmentPaise: 0,
        grossPayPaise: gross,
        deductionsPaise: emp.defaultDeductionsPaise,
        netPayPaise: net,
        paidAt: `${period}-28T15:00:00`,
        status: 'Marked Paid',
        ...meta(emp.branchId),
      });
    }
  }

  // 26. Assets (34) & Maintenance Tasks (12)
  const assetNames = [
    'Multi-Parameter Monitor (Demo)', 'Digital X-Ray Console', 'Ultrasound Imaging Unit',
    'Automated Haematology Analyser', 'Biochemistry Analyser', 'Infusion Pump Unit',
    'Operating Theatre Table', 'Anaesthesia Workstation (Demo)', 'Defibrillator Unit (Demo)',
    'Dialysis Console (Demo)', 'Hospital Power Backup UPS', 'Central Air Handling Unit',
    'Autoclave Sterilizer', 'Ventilator Demo Unit', 'Physiotherapy Traction Unit',
    'Laboratory Centrifuge', 'OPD Dental Chair Demo',
  ];
  const assets: Asset[] = [];
  const maintenanceTasks: MaintenanceTask[] = [];
  for (let i = 1; i <= 34; i++) {
    const dueDays = i <= 5 ? randInt(-3, 7) : randInt(20, 160);
    const assetId = `ast-${i}`;
    assets.push({
      id: assetId,
      referenceNumber: `AST-${String(i).padStart(5, '0')}`,
      name: `${assetNames[i % assetNames.length]} #${i}`,
      category: i % 3 === 0 ? 'Diagnostics Equipment' : i % 3 === 1 ? 'Ward & OT Equipment' : 'Facility Infrastructure',
      manufacturer: 'MedTech Demo Systems',
      model: `MT-${2020 + (i % 6)}`,
      serialReference: `SN-DEMO-${10000 + i}`,
      departmentId: departments[i % departments.length].id,
      location: departments[i % departments.length].floorLocation,
      purchaseDate: format(subMonths(anchorDate, randInt(6, 36)), 'yyyy-MM-dd'),
      purchaseCostPaise: toPaise(randInt(45000, 850000)),
      warrantyEndDate: format(addDays(anchorDate, randInt(90, 720)), 'yyyy-MM-dd'),
      maintenanceIntervalDays: 90,
      nextMaintenanceDate: format(addDays(anchorDate, dueDays), 'yyyy-MM-dd'),
      assignedTechnician: employees[76].name,
      status: i === 4 ? 'Under Maintenance' : 'In Use',
      ...meta(branches[i % 3].id),
    });

    if (i <= 12) {
      maintenanceTasks.push({
        id: `mt-${i}`,
        assetId,
        scheduledDate: format(addDays(anchorDate, i <= 5 ? 2 : -15), 'yyyy-MM-dd'),
        completedDate: i > 5 ? format(subDays(anchorDate, 14), 'yyyy-MM-dd') : undefined,
        assignedTechnician: employees[76].name,
        costPaise: toPaise(randInt(1500, 8500)),
        description: 'Routine preventive maintenance inspection (Demo)',
        status: i > 5 ? 'Completed' : 'Scheduled',
        ...meta(branches[i % 3].id),
      });
    }
  }

  // 27. Ambulances (5) & Trips (10)
  const ambulances: Ambulance[] = [
    { id: 'amb-1', vehicleNumber: 'TN-33-DEMO-01', vehicleModel: 'Force Traveller ALS Demo', driverEmployeeId: 'emp-79', driverName: employees[78].name, baseRatePaise: toPaise(1500), status: 'Available', ...meta('br-erode') },
    { id: 'amb-2', vehicleNumber: 'TN-33-DEMO-02', vehicleModel: 'Force Traveller BLS Demo', driverEmployeeId: 'emp-80', driverName: employees[79].name, baseRatePaise: toPaise(1200), status: 'In Transit — Demo', ...meta('br-erode') },
    { id: 'amb-3', vehicleNumber: 'TN-30-DEMO-03', vehicleModel: 'Winger Care Demo', driverName: 'Murugan D.', baseRatePaise: toPaise(1300), status: 'Available', ...meta('br-salem') },
    { id: 'amb-4', vehicleNumber: 'TN-38-DEMO-04', vehicleModel: 'Force Traveller Demo', driverName: 'Karthik V.', baseRatePaise: toPaise(1400), status: 'Available', ...meta('br-cbe') },
    { id: 'amb-5', vehicleNumber: 'TN-33-DEMO-05', vehicleModel: 'Support Van Demo', driverName: 'Rajesh P.', baseRatePaise: toPaise(1000), status: 'Maintenance', ...meta('br-erode') },
  ];

  const ambulanceTrips: AmbulanceTrip[] = [];
  for (let i = 1; i <= 10; i++) {
    const amb = ambulances[i % 4];
    const pat = activePatients[i * 4];
    ambulanceTrips.push({
      id: `trip-${i}`,
      referenceNumber: `AMB-${year}-${String(i).padStart(5, '0')}`,
      ambulanceId: amb.id,
      driverEmployeeId: amb.driverEmployeeId,
      driverName: amb.driverName,
      patientId: pat.id,
      pickupLocation: `${pat.city} Main Road`,
      destination: 'Erode Main Campus',
      scheduledDateTime: `${format(subDays(anchorDate, i === 1 ? 0 : i * 2), 'yyyy-MM-dd')}T09:30:00`,
      tripCategory: 'Patient Transfer — Demo',
      chargePaise: amb.baseRatePaise,
      status: i === 1 ? 'In Transit — Demo' : 'Completed',
      ...meta(amb.branchId),
    });
  }

  // 28. Housekeeping Tasks (14)
  const housekeepingTasks: HousekeepingTask[] = freeBeds.slice(4, 7).map((bed, idx) => ({
    id: `hk-clean-${idx + 1}`,
    referenceNumber: `HK-${year}-${String(idx + 1).padStart(5, '0')}`,
    wardId: bed.wardId,
    bedId: bed.id,
    roomLabel: bed.bedNumber,
    taskType: 'Bed Turnover',
    assignedEmployeeName: employees[73 + (idx % 4)].name,
    requestedAt: `${todayStr}T09:00:00`,
    dueAt: `${todayStr}T10:30:00`,
    notes: 'Bed turnover cleaning after discharge (Demo)',
    status: 'Pending',
    ...meta(bed.branchId),
  }));
  for (let i = 4; i <= 14; i++) {
    const ward = wards[i % wards.length];
    housekeepingTasks.push({
      id: `hk-${i}`,
      referenceNumber: `HK-${year}-${String(i).padStart(5, '0')}`,
      wardId: ward.id,
      roomLabel: `${ward.code} Corridor`,
      taskType: i % 2 === 0 ? 'General Cleaning' : 'Room Cleaning',
      assignedEmployeeName: employees[73 + (i % 4)].name,
      requestedAt: `${todayStr}T07:30:00`,
      dueAt: `${todayStr}T11:30:00`,
      completedAt: i > 8 ? `${todayStr}T09:45:00` : undefined,
      status: i > 8 ? 'Completed' : 'In Progress',
      ...meta(ward.branchId),
    });
  }

  // 29. Feedback Tickets (15)
  const feedbackCats: FeedbackTicket['category'][] = ['Reception', 'Waiting Time', 'Billing', 'Pharmacy', 'Ward Experience', 'Facilities', 'Staff Communication'];
  const feedbackTickets: FeedbackTicket[] = [];
  for (let i = 1; i <= 15; i++) {
    const pat = activePatients[i * 5];
    feedbackTickets.push({
      id: `fbk-${i}`,
      referenceNumber: `FBK-${year}-${String(i).padStart(5, '0')}`,
      patientId: pat.id,
      patientReferenceName: pat.fullName,
      departmentId: departments[i % departments.length].id,
      category: feedbackCats[i % feedbackCats.length],
      submittedDate: format(subDays(anchorDate, randInt(0, 25)), 'yyyy-MM-dd'),
      assignedEmployeeName: employees[69].name,
      rating: [5, 4, 4, 3, 5][i % 5],
      comments: 'Fictional demonstration feedback record for service tracking.',
      status: i <= 4 ? 'Open' : i <= 8 ? 'Under Review' : 'Resolved',
      ...meta(pat.branchId),
    });
  }

  // 30. Notifications & Activity Logs
  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      dedupeKey: 'low-stock-med',
      category: 'Inventory',
      title: 'Low Pharmacy Stock Alert',
      message: '9 demonstration medicine items are below their reorder threshold.',
      route: '/pharmacy/inventory',
      severity: 'warning',
      read: false,
      dismissed: false,
      branchId: 'br-erode',
      createdAt: nowIso,
    },
    {
      id: 'notif-2',
      dedupeKey: 'expiry-soon',
      category: 'Inventory',
      title: 'Batches Approaching Expiry',
      message: '7 demonstration medicine batches are expiring within 60 days.',
      route: '/pharmacy/inventory?tab=expiry',
      severity: 'warning',
      read: false,
      dismissed: false,
      branchId: 'br-erode',
      createdAt: nowIso,
    },
    {
      id: 'notif-3',
      dedupeKey: 'pending-lab',
      category: 'Investigation',
      title: 'Pending Laboratory Reports',
      message: '18 laboratory requests are awaiting processing or review.',
      route: '/laboratory',
      severity: 'info',
      read: false,
      dismissed: false,
      branchId: 'br-erode',
      createdAt: nowIso,
    },
    {
      id: 'notif-4',
      dedupeKey: 'pending-cleaning',
      category: 'Housekeeping',
      title: 'Bed Turnover Cleaning Pending',
      message: '3 beds are in Cleaning status awaiting housekeeping completion.',
      route: '/housekeeping',
      severity: 'info',
      read: false,
      dismissed: false,
      branchId: 'br-erode',
      createdAt: nowIso,
    },
    {
      id: 'notif-5',
      dedupeKey: 'maint-due',
      category: 'Maintenance',
      title: 'Equipment Maintenance Due',
      message: '5 hospital assets have scheduled preventive maintenance due.',
      route: '/assets',
      severity: 'warning',
      read: false,
      dismissed: false,
      branchId: 'br-erode',
      createdAt: nowIso,
    },
  ];

  const activityLogs: ActivityLog[] = [
    {
      id: 'act-1',
      timestamp: nowIso,
      module: 'System',
      action: 'Seed Initialized',
      recordId: 'singleton',
      recordReference: 'POEAGE-DEMO-INIT',
      demoUser: 'Demo Super Administrator',
      role: 'super_admin',
      branchId: 'br-erode',
      summary: 'Initialized Poeage Hospital Management ERP demonstration dataset in IndexedDB.',
      route: '/',
    },
    {
      id: 'act-2',
      timestamp: nowIso,
      module: 'Billing',
      action: 'Payment Recorded',
      recordId: payments[0].id,
      recordReference: payments[0].referenceNumber,
      demoUser: 'Suresh N. (Accountant)',
      role: 'accountant',
      branchId: 'br-erode',
      summary: `Simulated receipt ${payments[0].referenceNumber} recorded for invoice ${invoices[0].referenceNumber}.`,
      route: '/payments',
    },
    {
      id: 'act-3',
      timestamp: nowIso,
      module: 'Admissions',
      action: 'Bed Assigned',
      recordId: admissions[0].id,
      recordReference: admissions[0].referenceNumber,
      demoUser: 'Demo Hospital Administrator',
      role: 'hospital_admin',
      branchId: 'br-erode',
      summary: `Admitted demonstration patient to ${beds[0].bedNumber}.`,
      route: '/admissions',
    },
  ];

  // 31. Reference Counters (initialized above all seeded references so no collisions occur)
  const referenceCounters: ReferenceCounter[] = [
    { key: 'patient', prefix: 'POEAGE-PAT', lastSequence: patients.length },
    { key: `appointment_${year}`, prefix: 'APT', year, lastSequence: appointments.length },
    { key: `opd_${year}`, prefix: 'OPD', year, lastSequence: encounters.length },
    { key: `admission_${year}`, prefix: 'IPD', year, lastSequence: admissions.length },
    { key: `emergency_${year}`, prefix: 'ER', year, lastSequence: emergencyVisits.length },
    { key: `lab_${year}`, prefix: 'LAB', year, lastSequence: labRequests.length },
    { key: `sample_${year}`, prefix: 'SMP', year, lastSequence: labRequests.length },
    { key: `radiology_${year}`, prefix: 'RAD', year, lastSequence: imagingRequests.length },
    { key: `prescription_${year}`, prefix: 'RX', year, lastSequence: prescriptions.length },
    { key: `referral_${year}`, prefix: 'REF', year, lastSequence: referrals.length },
    { key: `theatre_${year}`, prefix: 'OT', year, lastSequence: procedureBookings.length },
    { key: `discharge_${year}`, prefix: 'DIS', year, lastSequence: 60 },
    { key: `invoice_${year}`, prefix: 'INV', year, lastSequence: invoices.length },
    { key: `receipt_${year}`, prefix: 'RCT', year, lastSequence: paySeq },
    { key: `creditNote_${year}`, prefix: 'CN', year, lastSequence: creditNotes.length },
    { key: `purchaseOrder_${year}`, prefix: 'PO', year, lastSequence: purchaseOrders.length },
    { key: `goodsReceipt_${year}`, prefix: 'GRN', year, lastSequence: 40 },
    { key: `supplierBill_${year}`, prefix: 'BILL', year, lastSequence: 40 },
    { key: `pharmacySale_${year}`, prefix: 'PHM', year, lastSequence: pharmacySales.length },
    { key: `pharmacyReturn_${year}`, prefix: 'RET', year, lastSequence: 0 },
    { key: `claim_${year}`, prefix: 'CLM', year, lastSequence: insuranceClaims.length },
    { key: `expense_${year}`, prefix: 'EXP', year, lastSequence: expenses.length },
    { key: 'employee', prefix: 'EMP', lastSequence: employees.length },
    { key: 'asset', prefix: 'AST', lastSequence: assets.length },
    { key: `ambulanceTrip_${year}`, prefix: 'AMB', year, lastSequence: ambulanceTrips.length },
    { key: `housekeeping_${year}`, prefix: 'HK', year, lastSequence: housekeepingTasks.length },
    { key: `feedback_${year}`, prefix: 'FBK', year, lastSequence: feedbackTickets.length },
  ];

  return {
    hospitalProfiles: [DEFAULT_HOSPITAL_PROFILE],
    branches,
    users,
    departments,
    doctors,
    patients,
    appointments,
    encounters,
    emergencyVisits,
    wards,
    rooms,
    beds,
    admissions,
    bedAssignments,
    nursingObservations,
    nursingTasks,
    shiftHandovers,
    medicalRecords,
    prescriptions,
    referrals,
    labTests,
    labRequests,
    labRequestItems,
    imagingServices,
    imagingRequests,
    operationTheatres,
    procedureBookings,
    dischargeRecords,
    inventoryItems,
    inventoryBatches,
    stockMovements,
    suppliers,
    purchaseOrders,
    goodsReceipts,
    supplierBills,
    pharmacySales,
    serviceCatalogue,
    invoices,
    payments,
    paymentAllocations,
    creditNotes,
    insuranceProviders,
    insuranceClaims,
    insuranceSettlements,
    expenses,
    cashCounters,
    cashCounterSessions,
    employees,
    shifts,
    attendance,
    leaveRequests,
    payrollRecords,
    assets,
    maintenanceTasks,
    ambulances,
    ambulanceTrips,
    housekeepingTasks,
    feedbackTickets,
    notifications,
    activityLogs,
    referenceCounters,
    appSettings: [DEFAULT_APP_SETTINGS],
  };
}
