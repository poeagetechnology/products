import { DEFAULT_PERMISSION_MATRIX } from '@/config/permissions';
import type { AppSettings, HospitalProfile } from '@/types/models';

export const DEFAULT_HOSPITAL_PROFILE: HospitalProfile = {
  id: 'singleton',
  name: 'Poeage Multispeciality Hospital — Demo',
  hospitalType: 'Multispeciality Tertiary Care Demonstration Centre',
  address: '48, Perundurai Road, Demonstration Healthcare Campus',
  city: 'Erode',
  district: 'Erode',
  state: 'Tamil Nadu',
  pinCode: '638011',
  contactNumber: '+91 424-200-XXXX',
  email: 'admin.demo@poeagehospital.example.com',
  website: 'https://demo.poeagehospital.example.com',
  invoiceDisplayName: 'Poeage Multispeciality Hospital — Demo',
  adminLogoText: 'LMH',
  updatedAt: new Date().toISOString(),
};

export const DEFAULT_APP_SETTINGS: AppSettings = {
  id: 'singleton',
  prefixes: {
    patient: 'POEAGE-PAT',
    appointment: 'APT',
    opd: 'OPD',
    admission: 'IPD',
    emergency: 'ER',
    lab: 'LAB',
    radiology: 'RAD',
    prescription: 'RX',
    invoice: 'INV',
    receipt: 'RCT',
    creditNote: 'CN',
    purchaseOrder: 'PO',
    employee: 'EMP',
    asset: 'AST',
    discharge: 'DIS',
  },
  appointments: {
    defaultSlotDuration: 15,
    bookingWindowDays: 30,
    reminderLeadHours: 24,
  },
  patients: {
    requireEmergencyContact: true,
    duplicateWarningEnabled: true,
  },
  admissions: {
    roomChargePolicy: 'calendar_day',
    autoCreateCleaningOnDischarge: true,
    allowBedReservation: true,
  },
  billing: {
    defaultPaymentTerms: 'Due on Receipt (Demo)',
    defaultTaxRatePercent: 0,
    roundingPolicy: 'exact_paise',
    maxDiscountPercent: 25,
    invoiceNotes: 'Demonstration administrative invoice only. Not valid for clinical or statutory tax use.',
    printFooter: 'Demonstration environment — fictional records only. Not intended for clinical use.',
  },
  inventory: {
    defaultReorderThreshold: 25,
    expiryReminderDays: 60,
    requireAdjustmentApproval: true,
  },
  hr: {
    attendanceBasedPayroll: true,
    workingDaysPerMonth: 26,
  },
  notifications: {
    appointmentReminders: true,
    stockReminders: true,
    expiryReminders: true,
    invoiceAlerts: true,
    maintenanceAlerts: true,
  },
  regional: {
    dateFormat: 'dd-MMM-yyyy',
    timeFormat: '12h',
    timezone: 'Asia/Kolkata',
  },
  permissionsMatrix: DEFAULT_PERMISSION_MATRIX,
  updatedAt: new Date().toISOString(),
};

export const SEED_DEPARTMENT_LIST = [
  { code: 'GM', name: 'General Medicine', floor: 'Ground Floor - Wing A', ext: '101', services: ['General Consultation', 'Follow-up Review', 'Health Checkup — Demo'] },
  { code: 'GS', name: 'General Surgery', floor: 'First Floor - Wing A', ext: '102', services: ['Surgical Consultation', 'Dressing & Care Admin', 'OT Coordination'] },
  { code: 'ORT', name: 'Orthopaedics', floor: 'First Floor - Wing B', ext: '103', services: ['Orthopaedic Consultation', 'Plaster & Immobilisation Admin'] },
  { code: 'CAR', name: 'Cardiology', floor: 'Second Floor - Wing A', ext: '104', services: ['Cardiology Consultation', 'ECG Recording — Demo', 'Echo Booking'] },
  { code: 'PAE', name: 'Paediatrics', floor: 'Ground Floor - Wing B', ext: '105', services: ['Paediatric Consultation', 'Growth Monitoring Admin'] },
  { code: 'OBG', name: 'Obstetrics & Gynaecology', floor: 'Second Floor - Wing B', ext: '106', services: ['OBG Consultation', 'Antenatal Visit Admin'] },
  { code: 'DER', name: 'Dermatology', floor: 'Third Floor - Wing A', ext: '107', services: ['Dermatology Consultation', 'Skin Procedure Admin'] },
  { code: 'ENT', name: 'ENT', floor: 'Third Floor - Wing A', ext: '108', services: ['ENT Consultation', 'Audiometry Booking'] },
  { code: 'OPH', name: 'Ophthalmology', floor: 'Third Floor - Wing B', ext: '109', services: ['Eye Consultation', 'Refraction Admin'] },
  { code: 'NEU', name: 'Neurology', floor: 'Fourth Floor - Wing A', ext: '110', services: ['Neurology Consultation', 'EEG Booking'] },
  { code: 'EMR', name: 'Emergency Medicine', floor: 'Ground Floor - Front Bay', ext: '111', services: ['Emergency Bay Registration', 'Observation Bed Admin'] },
  { code: 'RAD', name: 'Radiology', floor: 'Basement / Ground Diagnostic', ext: '112', services: ['X-Ray Imaging', 'Ultrasound', 'CT Scan', 'MRI Scan'] },
  { code: 'LAB', name: 'Pathology / Laboratory', floor: 'Ground Floor - Diagnostic Wing', ext: '113', services: ['Haematology', 'Biochemistry', 'Microbiology'] },
  { code: 'PHY', name: 'Physiotherapy', floor: 'Fourth Floor - Rehab Wing', ext: '114', services: ['Physiotherapy Session', 'Rehab Plan Admin'] },
] as const;

export const TAMIL_NADU_LOCATIONS = [
  { city: 'Erode', district: 'Erode', pin: '638001' },
  { city: 'Perundurai', district: 'Erode', pin: '638052' },
  { city: 'Gobichettipalayam', district: 'Erode', pin: '638452' },
  { city: 'Bhavani', district: 'Erode', pin: '638301' },
  { city: 'Sivagiri', district: 'Erode', pin: '638109' },
  { city: 'Salem', district: 'Salem', pin: '636001' },
  { city: 'Coimbatore', district: 'Coimbatore', pin: '641001' },
  { city: 'Tiruppur', district: 'Tiruppur', pin: '641601' },
  { city: 'Namakkal', district: 'Namakkal', pin: '637001' },
  { city: 'Karur', district: 'Karur', pin: '639001' },
];

export const FIRST_NAMES_MALE = [
  'Aravind', 'Karthik', 'Senthil', 'Prakash', 'Vignesh', 'Murugan', 'Ramesh', 'Suresh',
  'Balaji', 'Dinesh', 'Ganesh', 'Harish', 'Jagadish', 'Kannan', 'Manikandan', 'Natarajan',
  'Praveen', 'Rajesh', 'Saravanan', 'Tamilselvan', 'Udhayakumar', 'Venkatesh', 'Yogesh', 'Ashok',
];

export const FIRST_NAMES_FEMALE = [
  'Anitha', 'Bhavani', 'Chitra', 'Deepika', 'Divya', 'Gayathri', 'Harini', 'Janani',
  'Kalpana', 'Kavitha', 'Lakshmi', 'Meenakshi', 'Nandhini', 'Padma', 'Priya', 'Revathi',
  'Sangeetha', 'Shanthi', 'Subha', 'Suganya', 'Thenmozhi', 'Uma', 'Valli', 'Yamuna',
];

export const LAST_NAMES = [
  'Sundaram', 'Subramanian', 'Natarajan', 'Krishnan', 'Ramasamy', 'Palanisamy', 'Velusamy',
  'Govindaraj', 'Muthusamy', 'Sivakumar', 'Thirumalai', 'Shanmugam', 'Kandasamy', 'Selvam',
  'Arumugam', 'Chandrasekar', 'Murugesan', 'Periyasamy', 'Ranganathan', 'Devaraj',
];
