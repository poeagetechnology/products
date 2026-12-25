import React, { useEffect, useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ensureDatabaseSeeded } from '@/database/seed/seedData'
import { useAppStore } from '@/stores/appStore'
import { BRAND } from '@/config/brand'
import { AppShell } from '@/components/layout/AppShell'
import { OfficialLogo, PoweredByAttribution } from '@/components/layout/Logo'

// Pages
import StudioDashboard from '@/features/dashboard/StudioDashboard'
import TodaysClassesPage from '@/features/today/TodaysClassesPage'
import MyWorkspacePage from '@/features/workspace/MyWorkspacePage'

import EnquiriesPage from '@/features/students/EnquiriesPage'
import TrialsPage from '@/features/students/TrialsPage'
import StudentsPage from '@/features/students/StudentsPage'
import StudentProfilePage from '@/features/students/StudentProfilePage'
import { StudentGroupsPage, FollowUpsPage, ReferralsPage } from '@/features/students/StudentSalesExtras'

import SubscriptionPlansPage from '@/features/subscriptions/SubscriptionPlansPage'
import EnrollmentWizardPage from '@/features/subscriptions/EnrollmentWizardPage'
import {
  ActiveSubscriptionsPage,
  RenewalsPage,
  FreezesPage,
  SubscriptionChangesPage,
  CreditWalletsPage,
} from '@/features/subscriptions/SubscriptionsPages'
import SubscriptionCardsPage from '@/features/subscriptions/SubscriptionCardsPage'

import ClassCalendarPage from '@/features/classes/ClassCalendarPage'
import AttendancePage from '@/features/classes/AttendancePage'
import {
  ClassCataloguePage,
  BatchesPage,
  RecurringSchedulePage,
  ReservationsPage,
  WaitingListsPage,
  MakeupClassesPage,
  StudioAvailabilityPage,
} from '@/features/classes/ClassesPages'

import {
  PrivateSessionsPage,
  MeditationSessionsPage,
  CorporateYogaPage,
  OnlineDemosPage,
  WorkshopsPage,
  RetreatsPage,
} from '@/features/programs/ProgramsPages'

import {
  InstructorsPage,
  InstructorSkillsPage,
  InstructorSchedulingPage,
  SubstitutionsPage,
  StaffDirectoryPage,
  StaffAttendancePage,
  LeaveManagementPage,
  CompensationPage,
  StaffPaymentsPage,
} from '@/features/instructors/InstructorsPages'

import {
  StudiosPage,
  EquipmentPage,
  ResourceAllocationPage,
  StudioCapacityPage,
  CleaningTasksPage,
  MaintenancePage,
} from '@/features/operations/OperationsPages'

import {
  InvoicesPage,
  PaymentsPage,
  RefundsPage,
  OffersPage,
  CashClosingPage,
  ExpensesPage,
  SupplierBillsPage,
  SupplierPaymentsPage,
  FinancialOverviewPage,
} from '@/features/finance/BillingPages'
import PosPage from '@/features/finance/PosPage'

import {
  ProductsPage,
  SuppliersPage,
  PurchaseOrdersPage,
  GoodsReceiptsPage,
  StockTransfersPage,
} from '@/features/inventory/InventoryPages'

import {
  StudentAnalyticsPage,
  SubscriptionAnalyticsPage,
  ClassPerformancePage,
  InstructorPerformancePage,
  ReportsCentrePage,
} from '@/features/analytics/AnalyticsPages'

import {
  NotificationsPage,
  DocumentsPage,
  ActivityHistoryPage,
  SettingsPage,
  AboutPage,
} from '@/features/admin/AdminPages'

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, message: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--text-primary)]">
          <div className="max-w-md w-full rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] p-6 text-center space-y-3">
            <h1 className="text-lg font-bold">Something went wrong</h1>
            <p className="text-xs text-[var(--text-secondary)]">{this.state.message || 'An unexpected UI error occurred.'}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-[8px] bg-[var(--primary)] text-white text-sm font-medium"
            >
              Reload Application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export default function App() {
  const theme = useAppStore((s) => s.theme)
  const [ready, setReady] = useState(false)
  const [initError, setInitError] = useState<string | null>(null)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    let active = true
    ensureDatabaseSeeded(false)
      .then(() => {
        if (active) setReady(true)
      })
      .catch((err) => {
        console.error('Database seed error:', err)
        if (active) setInitError(err instanceof Error ? err.message : 'Failed to initialize local database')
      })
    return () => {
      active = false
    }
  }, [])

  if (initError) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--bg)] text-[var(--text-primary)]">
        <div className="max-w-md w-full rounded-[14px] border border-[var(--border-color)] bg-[var(--surface)] p-6 text-center space-y-3">
          <h1 className="text-lg font-bold text-[var(--error)]">Database Initialization Error</h1>
          <p className="text-xs text-[var(--text-secondary)]">{initError}</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg)] text-[var(--text-primary)] p-6">
        <div className="h-16 w-16 rounded-[14px] bg-white border border-[var(--border-color)] p-2 shadow-sm mb-4">
          <OfficialLogo className="h-full w-full" />
        </div>
        <h1 className="text-lg font-bold">{BRAND.shortName}</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1">{BRAND.tagline}</p>
        <div className="mt-5 h-1.5 w-40 rounded-full bg-[var(--surface-alt)] overflow-hidden">
          <div className="h-full w-1/2 rounded-full bg-[var(--primary)] animate-pulse" />
        </div>
        <p className="text-[11px] text-[var(--text-muted)] mt-3">Preparing local studio workspace…</p>
        <div className="mt-8">
          <PoweredByAttribution />
        </div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<StudioDashboard />} />
            <Route path="/today" element={<TodaysClassesPage />} />
            <Route path="/workspace" element={<MyWorkspacePage />} />

            {/* Students & Sales */}
            <Route path="/enquiries" element={<EnquiriesPage />} />
            <Route path="/trials" element={<TrialsPage />} />
            <Route path="/students" element={<StudentsPage />} />
            <Route path="/students/:id" element={<StudentProfilePage />} />
            <Route path="/student-groups" element={<StudentGroupsPage />} />
            <Route path="/follow-ups" element={<FollowUpsPage />} />
            <Route path="/referrals" element={<ReferralsPage />} />

            {/* Subscriptions */}
            <Route path="/subscriptions/plans" element={<SubscriptionPlansPage />} />
            <Route path="/subscriptions/enroll" element={<EnrollmentWizardPage />} />
            <Route path="/subscriptions" element={<ActiveSubscriptionsPage mode="all" />} />
            <Route path="/subscriptions/renewals" element={<RenewalsPage />} />
            <Route path="/subscriptions/changes" element={<SubscriptionChangesPage />} />
            <Route path="/subscriptions/freezes" element={<FreezesPage />} />
            <Route path="/subscriptions/expired" element={<ActiveSubscriptionsPage mode="expired" />} />
            <Route path="/subscriptions/family" element={<ActiveSubscriptionsPage mode="family" />} />
            <Route path="/subscriptions/credit-wallets" element={<CreditWalletsPage />} />
            <Route path="/subscriptions/cards" element={<SubscriptionCardsPage />} />

            {/* Classes & Batches */}
            <Route path="/classes/catalogue" element={<ClassCataloguePage />} />
            <Route path="/classes/batches" element={<BatchesPage />} />
            <Route path="/classes/recurring" element={<RecurringSchedulePage />} />
            <Route path="/classes/calendar" element={<ClassCalendarPage />} />
            <Route path="/classes/reservations" element={<ReservationsPage />} />
            <Route path="/classes/waiting-lists" element={<WaitingListsPage />} />
            <Route path="/classes/makeup" element={<MakeupClassesPage />} />
            <Route path="/classes/attendance" element={<AttendancePage />} />
            <Route path="/classes/studio-availability" element={<StudioAvailabilityPage />} />

            {/* Private & Special Programs */}
            <Route path="/private-sessions" element={<PrivateSessionsPage />} />
            <Route path="/meditation" element={<MeditationSessionsPage />} />
            <Route path="/corporate-yoga" element={<CorporateYogaPage />} />
            <Route path="/online-demos" element={<OnlineDemosPage />} />
            <Route path="/workshops" element={<WorkshopsPage />} />
            <Route path="/retreats" element={<RetreatsPage />} />

            {/* Instructors & Staff */}
            <Route path="/instructors" element={<InstructorsPage />} />
            <Route path="/instructors/skills" element={<InstructorSkillsPage />} />
            <Route path="/instructors/scheduling" element={<InstructorSchedulingPage />} />
            <Route path="/instructors/substitutions" element={<SubstitutionsPage />} />
            <Route path="/staff" element={<StaffDirectoryPage />} />
            <Route path="/staff/attendance" element={<StaffAttendancePage />} />
            <Route path="/staff/leave" element={<LeaveManagementPage />} />
            <Route path="/instructors/compensation" element={<CompensationPage />} />
            <Route path="/staff/payments" element={<StaffPaymentsPage />} />

            {/* Studio Operations */}
            <Route path="/studios" element={<StudiosPage />} />
            <Route path="/operations/equipment" element={<EquipmentPage />} />
            <Route path="/operations/allocation" element={<ResourceAllocationPage />} />
            <Route path="/operations/capacity" element={<StudioCapacityPage />} />
            <Route path="/operations/cleaning" element={<CleaningTasksPage />} />
            <Route path="/operations/maintenance" element={<MaintenancePage />} />

            {/* Billing & Finance */}
            <Route path="/finance/invoices" element={<InvoicesPage />} />
            <Route path="/finance/class-passes" element={<InvoicesPage filterType="Drop-In" />} />
            <Route path="/finance/private-billing" element={<InvoicesPage filterType="Private" />} />
            <Route path="/finance/workshop-billing" element={<InvoicesPage filterType="Workshop" />} />
            <Route path="/finance/pos" element={<PosPage />} />
            <Route path="/finance/payments" element={<PaymentsPage />} />
            <Route path="/finance/advances" element={<PaymentsPage advancesOnly />} />
            <Route path="/finance/refunds" element={<RefundsPage />} />
            <Route path="/finance/discounts" element={<OffersPage />} />
            <Route path="/finance/cash-closing" element={<CashClosingPage />} />
            <Route path="/finance/expenses" element={<ExpensesPage />} />
            <Route path="/finance/supplier-bills" element={<SupplierBillsPage />} />
            <Route path="/finance/supplier-payments" element={<SupplierPaymentsPage />} />
            <Route path="/finance/overview" element={<FinancialOverviewPage />} />

            {/* Inventory */}
            <Route path="/inventory/products" element={<ProductsPage mode="all" />} />
            <Route path="/inventory/accessories" element={<ProductsPage mode="accessories" />} />
            <Route path="/inventory/consumables" element={<ProductsPage mode="consumables" />} />
            <Route path="/inventory/suppliers" element={<SuppliersPage />} />
            <Route path="/inventory/purchase-orders" element={<PurchaseOrdersPage />} />
            <Route path="/inventory/goods-receipts" element={<GoodsReceiptsPage />} />
            <Route path="/inventory/stock-transfers" element={<StockTransfersPage />} />

            {/* Intelligence */}
            <Route path="/analytics/students" element={<StudentAnalyticsPage />} />
            <Route path="/analytics/subscriptions" element={<SubscriptionAnalyticsPage />} />
            <Route path="/analytics/classes" element={<ClassPerformancePage />} />
            <Route path="/analytics/instructors" element={<InstructorPerformancePage />} />
            <Route path="/reports" element={<ReportsCentrePage />} />

            {/* Administration */}
            <Route path="/notifications" element={<NotificationsPage />} />
            <Route path="/documents" element={<DocumentsPage />} />
            <Route path="/activity" element={<ActivityHistoryPage />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<AboutPage />} />

            {/* Fallback */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </ErrorBoundary>
  )
}
