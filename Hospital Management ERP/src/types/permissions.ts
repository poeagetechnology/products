export type RoleCode =
  | 'super_admin'
  | 'hospital_admin'
  | 'receptionist'
  | 'doctor'
  | 'nurse'
  | 'pharmacist'
  | 'lab_tech'
  | 'radiology_tech'
  | 'accountant'
  | 'insurance_coordinator'
  | 'hr_manager'
  | 'store_manager'
  | 'operations_manager';

export type ModuleKey =
  | 'dashboard'
  | 'operations'
  | 'patients'
  | 'appointments'
  | 'opd'
  | 'emergency'
  | 'admissions'
  | 'beds'
  | 'nursing'
  | 'discharge'
  | 'doctors'
  | 'departments'
  | 'medical_records'
  | 'prescriptions'
  | 'theatre'
  | 'referrals'
  | 'laboratory'
  | 'radiology'
  | 'pharmacy'
  | 'inventory'
  | 'suppliers'
  | 'procurement'
  | 'billing'
  | 'payments'
  | 'insurance'
  | 'expenses'
  | 'cash_counter'
  | 'employees'
  | 'attendance'
  | 'leave'
  | 'payroll'
  | 'assets'
  | 'ambulance'
  | 'housekeeping'
  | 'feedback'
  | 'reports'
  | 'notifications'
  | 'activity'
  | 'settings';

export type Capability =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'approve'
  | 'export'
  | 'manage_settings';

export type RolePermissionMatrix = Record<RoleCode, Partial<Record<ModuleKey, Capability[]>>>;

export const ROLE_LABELS: Record<RoleCode, string> = {
  super_admin: 'Super Administrator',
  hospital_admin: 'Hospital Administrator',
  receptionist: 'Receptionist',
  doctor: 'Doctor',
  nurse: 'Nurse',
  pharmacist: 'Pharmacist',
  lab_tech: 'Laboratory Technician',
  radiology_tech: 'Radiology Technician',
  accountant: 'Accountant',
  insurance_coordinator: 'Insurance Coordinator',
  hr_manager: 'HR Manager',
  store_manager: 'Store Manager',
  operations_manager: 'Operations Manager',
};
