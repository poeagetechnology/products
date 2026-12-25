import React, { Suspense, lazy } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { LoadingSkeleton } from '@/components/shared/StateViews';
import { NotFoundPage } from '@/components/shared/NotFoundPage';
import { useAppContext } from '@/hooks/useAppContext';
import type { ModuleKey } from '@/types/permissions';

const DashboardPage = lazy(() => import('@/features/dashboard/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const OperationsPage = lazy(() => import('@/features/operations/OperationsPage').then((m) => ({ default: m.OperationsPage })));
const PatientsPage = lazy(() => import('@/features/patients/PatientsPage').then((m) => ({ default: m.PatientsPage })));
const PatientFormPage = lazy(() => import('@/features/patients/PatientFormPage').then((m) => ({ default: m.PatientFormPage })));
const PatientProfilePage = lazy(() => import('@/features/patients/PatientProfilePage').then((m) => ({ default: m.PatientProfilePage })));
const AppointmentsPage = lazy(() => import('@/features/appointments/AppointmentsPage').then((m) => ({ default: m.AppointmentsPage })));
const OpdPage = lazy(() => import('@/features/opd/OpdPage').then((m) => ({ default: m.OpdPage })));
const EncounterWorkspacePage = lazy(() => import('@/features/opd/EncounterWorkspacePage').then((m) => ({ default: m.EncounterWorkspacePage })));
const EmergencyPage = lazy(() => import('@/features/emergency/EmergencyPage').then((m) => ({ default: m.EmergencyPage })));
const AdmissionsPage = lazy(() => import('@/features/admissions/AdmissionsPage').then((m) => ({ default: m.AdmissionsPage })));
const NewAdmissionPage = lazy(() => import('@/features/admissions/NewAdmissionPage').then((m) => ({ default: m.NewAdmissionPage })));
const AdmissionDetailsPage = lazy(() => import('@/features/admissions/AdmissionDetailsPage').then((m) => ({ default: m.AdmissionDetailsPage })));
const BedsPage = lazy(() => import('@/features/beds/BedsPage').then((m) => ({ default: m.BedsPage })));
const NursingPage = lazy(() => import('@/features/nursing/NursingPage').then((m) => ({ default: m.NursingPage })));
const DischargePage = lazy(() => import('@/features/discharge/DischargePage').then((m) => ({ default: m.DischargePage })));
const DoctorsPage = lazy(() => import('@/features/doctors/DoctorsPage').then((m) => ({ default: m.DoctorsPage })));
const DoctorProfilePage = lazy(() => import('@/features/doctors/DoctorProfilePage').then((m) => ({ default: m.DoctorProfilePage })));
const DepartmentsPage = lazy(() => import('@/features/departments/DepartmentsPage').then((m) => ({ default: m.DepartmentsPage })));
const MedicalRecordsPage = lazy(() => import('@/features/medical-records/MedicalRecordsPage').then((m) => ({ default: m.MedicalRecordsPage })));
const PrescriptionsPage = lazy(() => import('@/features/prescriptions/PrescriptionsPage').then((m) => ({ default: m.PrescriptionsPage })));
const TheatrePage = lazy(() => import('@/features/theatre/TheatrePage').then((m) => ({ default: m.TheatrePage })));
const ReferralsPage = lazy(() => import('@/features/referrals/ReferralsPage').then((m) => ({ default: m.ReferralsPage })));
const LaboratoryPage = lazy(() => import('@/features/laboratory/LaboratoryPage').then((m) => ({ default: m.LaboratoryPage })));
const RadiologyPage = lazy(() => import('@/features/radiology/RadiologyPage').then((m) => ({ default: m.RadiologyPage })));
const PharmacyPage = lazy(() => import('@/features/pharmacy/PharmacyPage').then((m) => ({ default: m.PharmacyPage })));
const MedicineInventoryPage = lazy(() => import('@/features/pharmacy/MedicineInventoryPage').then((m) => ({ default: m.MedicineInventoryPage })));
const InventoryPage = lazy(() => import('@/features/inventory/InventoryPage').then((m) => ({ default: m.InventoryPage })));
const SuppliersPage = lazy(() => import('@/features/suppliers/SuppliersPage').then((m) => ({ default: m.SuppliersPage })));
const ProcurementPage = lazy(() => import('@/features/procurement/ProcurementPage').then((m) => ({ default: m.ProcurementPage })));
const BillingPage = lazy(() => import('@/features/billing/BillingPage').then((m) => ({ default: m.BillingPage })));
const InvoiceDetailsPage = lazy(() => import('@/features/billing/InvoiceDetailsPage').then((m) => ({ default: m.InvoiceDetailsPage })));
const PaymentsPage = lazy(() => import('@/features/payments/PaymentsPage').then((m) => ({ default: m.PaymentsPage })));
const InsurancePage = lazy(() => import('@/features/insurance/InsurancePage').then((m) => ({ default: m.InsurancePage })));
const ExpensesPage = lazy(() => import('@/features/expenses/ExpensesPage').then((m) => ({ default: m.ExpensesPage })));
const CashCounterPage = lazy(() => import('@/features/cash-counter/CashCounterPage').then((m) => ({ default: m.CashCounterPage })));
const EmployeesPage = lazy(() => import('@/features/employees/EmployeesPage').then((m) => ({ default: m.EmployeesPage })));
const AttendancePage = lazy(() => import('@/features/attendance/AttendancePage').then((m) => ({ default: m.AttendancePage })));
const LeavePage = lazy(() => import('@/features/leave/LeavePage').then((m) => ({ default: m.LeavePage })));
const PayrollPage = lazy(() => import('@/features/payroll/PayrollPage').then((m) => ({ default: m.PayrollPage })));
const AssetsPage = lazy(() => import('@/features/assets/AssetsPage').then((m) => ({ default: m.AssetsPage })));
const AmbulancePage = lazy(() => import('@/features/ambulance/AmbulancePage').then((m) => ({ default: m.AmbulancePage })));
const HousekeepingPage = lazy(() => import('@/features/housekeeping/HousekeepingPage').then((m) => ({ default: m.HousekeepingPage })));
const FeedbackPage = lazy(() => import('@/features/feedback/FeedbackPage').then((m) => ({ default: m.FeedbackPage })));
const ReportsPage = lazy(() => import('@/features/reports/ReportsPage').then((m) => ({ default: m.ReportsPage })));
const NotificationsPage = lazy(() => import('@/features/notifications/NotificationsPage').then((m) => ({ default: m.NotificationsPage })));
const ActivityPage = lazy(() => import('@/features/activity/ActivityPage').then((m) => ({ default: m.ActivityPage })));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const HelpPage = lazy(() => import('@/features/help/HelpPage').then((m) => ({ default: m.HelpPage })));
const AboutPage = lazy(() => import('@/features/help/AboutPage').then((m) => ({ default: m.AboutPage })));

const Guard: React.FC<{ module: ModuleKey; children: React.ReactNode }> = ({ module, children }) => {
  const { can } = useAppContext();
  if (!can(module, 'view')) {
    return (
      <div className="rounded-lg border border-warning/30 bg-warning/10 p-6 text-center text-xs">
        <p className="font-semibold text-foreground">Access Restricted for Active Simulated Role</p>
        <p className="mt-1 text-muted-foreground">
          Switch role in the top header or edit permissions in Settings to view this module.
        </p>
      </div>
    );
  }
  return <>{children}</>;
};

export const AppRoutes: React.FC = () => (
  <AppShell>
    <Suspense fallback={<LoadingSkeleton rows={6} />}>
      <Routes>
        <Route path="/" element={<Guard module="dashboard"><DashboardPage /></Guard>} />
        <Route path="/operations" element={<Guard module="operations"><OperationsPage /></Guard>} />
        <Route path="/patients" element={<Guard module="patients"><PatientsPage /></Guard>} />
        <Route path="/patients/new" element={<Guard module="patients"><PatientFormPage /></Guard>} />
        <Route path="/patients/:id" element={<Guard module="patients"><PatientProfilePage /></Guard>} />
        <Route path="/patients/:id/edit" element={<Guard module="patients"><PatientFormPage /></Guard>} />
        <Route path="/appointments" element={<Guard module="appointments"><AppointmentsPage /></Guard>} />
        <Route path="/opd" element={<Guard module="opd"><OpdPage /></Guard>} />
        <Route path="/opd/:id" element={<Guard module="opd"><EncounterWorkspacePage /></Guard>} />
        <Route path="/emergency" element={<Guard module="emergency"><EmergencyPage /></Guard>} />
        <Route path="/admissions" element={<Guard module="admissions"><AdmissionsPage /></Guard>} />
        <Route path="/admissions/new" element={<Guard module="admissions"><NewAdmissionPage /></Guard>} />
        <Route path="/admissions/:id" element={<Guard module="admissions"><AdmissionDetailsPage /></Guard>} />
        <Route path="/beds" element={<Guard module="beds"><BedsPage /></Guard>} />
        <Route path="/nursing" element={<Guard module="nursing"><NursingPage /></Guard>} />
        <Route path="/discharge" element={<Guard module="discharge"><DischargePage /></Guard>} />
        <Route path="/doctors" element={<Guard module="doctors"><DoctorsPage /></Guard>} />
        <Route path="/doctors/:id" element={<Guard module="doctors"><DoctorProfilePage /></Guard>} />
        <Route path="/departments" element={<Guard module="departments"><DepartmentsPage /></Guard>} />
        <Route path="/medical-records" element={<Guard module="medical_records"><MedicalRecordsPage /></Guard>} />
        <Route path="/prescriptions" element={<Guard module="prescriptions"><PrescriptionsPage /></Guard>} />
        <Route path="/theatre" element={<Guard module="theatre"><TheatrePage /></Guard>} />
        <Route path="/referrals" element={<Guard module="referrals"><ReferralsPage /></Guard>} />
        <Route path="/laboratory" element={<Guard module="laboratory"><LaboratoryPage /></Guard>} />
        <Route path="/radiology" element={<Guard module="radiology"><RadiologyPage /></Guard>} />
        <Route path="/pharmacy" element={<Guard module="pharmacy"><PharmacyPage /></Guard>} />
        <Route path="/pharmacy/inventory" element={<Guard module="pharmacy"><MedicineInventoryPage /></Guard>} />
        <Route path="/inventory" element={<Guard module="inventory"><InventoryPage /></Guard>} />
        <Route path="/suppliers" element={<Guard module="suppliers"><SuppliersPage /></Guard>} />
        <Route path="/procurement" element={<Guard module="procurement"><ProcurementPage /></Guard>} />
        <Route path="/billing" element={<Guard module="billing"><BillingPage /></Guard>} />
        <Route path="/billing/:id" element={<Guard module="billing"><InvoiceDetailsPage /></Guard>} />
        <Route path="/payments" element={<Guard module="payments"><PaymentsPage /></Guard>} />
        <Route path="/insurance" element={<Guard module="insurance"><InsurancePage /></Guard>} />
        <Route path="/expenses" element={<Guard module="expenses"><ExpensesPage /></Guard>} />
        <Route path="/cash-counter" element={<Guard module="cash_counter"><CashCounterPage /></Guard>} />
        <Route path="/employees" element={<Guard module="employees"><EmployeesPage /></Guard>} />
        <Route path="/attendance" element={<Guard module="attendance"><AttendancePage /></Guard>} />
        <Route path="/leave" element={<Guard module="leave"><LeavePage /></Guard>} />
        <Route path="/payroll" element={<Guard module="payroll"><PayrollPage /></Guard>} />
        <Route path="/assets" element={<Guard module="assets"><AssetsPage /></Guard>} />
        <Route path="/ambulance" element={<Guard module="ambulance"><AmbulancePage /></Guard>} />
        <Route path="/housekeeping" element={<Guard module="housekeeping"><HousekeepingPage /></Guard>} />
        <Route path="/feedback" element={<Guard module="feedback"><FeedbackPage /></Guard>} />
        <Route path="/reports" element={<Guard module="reports"><ReportsPage /></Guard>} />
        <Route path="/notifications" element={<Guard module="notifications"><NotificationsPage /></Guard>} />
        <Route path="/activity" element={<Guard module="activity"><ActivityPage /></Guard>} />
        <Route path="/settings" element={<Guard module="settings"><SettingsPage /></Guard>} />
        <Route path="/help" element={<HelpPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/dashboard" element={<Navigate to="/" replace />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  </AppShell>
);
