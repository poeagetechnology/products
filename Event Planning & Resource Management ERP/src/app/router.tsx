import { Routes, Route, Navigate } from 'react-router-dom';
import { ShieldOff } from 'lucide-react';
import { useAppStore } from '@/stores/appStore';
import { canAccessModule, type NavModuleKey } from '@/config/roles';
import { AppShell } from '@/components/layout/AppShell';
import { EmptyState } from '@/components/ui/primitives';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { WorkspacePage } from '@/features/workspace/WorkspacePage';
import { NotificationsPage } from '@/features/notifications/NotificationsPage';
import { EventCalendarPage } from '@/features/calendar/EventCalendarPage';
import { LeadsPage } from '@/features/leads/LeadsPage';
import { SalesPipelinePage } from '@/features/leads/SalesPipelinePage';
import { ClientsPage } from '@/features/clients/ClientsPage';
import { QuotationsPage } from '@/features/quotations/QuotationsPage';
import { ContractsPage } from '@/features/contracts/ContractsPage';
import { EventsPage } from '@/features/events/EventsPage';
import { EventDetailPage } from '@/features/events/EventDetailPage';
import { EventTemplatesPage } from '@/features/events/EventTemplatesPage';
import { TasksPage } from '@/features/events/TasksPage';
import { EventPlannerPage } from '@/features/events/EventPlannerPage';
import { PostEventReviewPage } from '@/features/events/PostEventReviewPage';
import { RunOfShowPage } from '@/features/run-of-show/RunOfShowPage';
import { LiveEventPage } from '@/features/live-event/LiveEventPage';
import { VenuesPage } from '@/features/venues/VenuesPage';
import { FloorPlansPage } from '@/features/venues/FloorPlansPage';
import { GuestsPage } from '@/features/guests/GuestsPage';
import { ResourcesPage } from '@/features/resources/ResourcesPage';
import { VendorsPage } from '@/features/vendors/VendorsPage';
import { WorkforcePage } from '@/features/workforce/WorkforcePage';
import { FinancePage } from '@/features/finance/FinancePage';
import { ReportsPage } from '@/features/reports/ReportsPage';
import { ActivityHistoryPage, DocumentsPage, SettingsPage, AboutPage } from '@/features/admin/AdminPages';

function Guarded({ moduleKey, children }: { moduleKey: NavModuleKey; children: React.ReactNode }) {
  const activeRoleId = useAppStore((s) => s.activeRoleId);
  if (!canAccessModule(activeRoleId, moduleKey)) {
    return (
      <EmptyState
        icon={ShieldOff}
        title="Module restricted for current demo role"
        description="Switch to a role with access (such as Super Administrator) from the profile menu in the header to view this module."
      />
    );
  }
  return <>{children}</>;
}

export function AppRouter() {
  return (
    <AppShell>
      <Routes>
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
        <Route path="/dashboard" element={<Guarded moduleKey="overview"><DashboardPage /></Guarded>} />
        <Route path="/event-calendar" element={<Guarded moduleKey="calendar"><EventCalendarPage /></Guarded>} />
        <Route path="/workspace" element={<Guarded moduleKey="workspace"><WorkspacePage /></Guarded>} />
        <Route path="/notifications" element={<Guarded moduleKey="notifications"><NotificationsPage /></Guarded>} />

        <Route path="/leads" element={<Guarded moduleKey="leads"><LeadsPage /></Guarded>} />
        <Route path="/sales-pipeline" element={<Guarded moduleKey="pipeline"><SalesPipelinePage /></Guarded>} />
        <Route path="/clients" element={<Guarded moduleKey="clients"><ClientsPage /></Guarded>} />
        <Route path="/quotations" element={<Guarded moduleKey="quotations"><QuotationsPage /></Guarded>} />
        <Route path="/contracts" element={<Guarded moduleKey="contracts"><ContractsPage /></Guarded>} />

        <Route path="/events" element={<Guarded moduleKey="events"><EventsPage /></Guarded>} />
        <Route path="/events/:id" element={<Guarded moduleKey="events"><EventDetailPage /></Guarded>} />
        <Route path="/event-templates" element={<Guarded moduleKey="templates"><EventTemplatesPage /></Guarded>} />
        <Route path="/event-planner" element={<Guarded moduleKey="planner"><EventPlannerPage mode="planner" /></Guarded>} />
        <Route path="/event-timeline" element={<Guarded moduleKey="timeline"><EventPlannerPage mode="timeline" /></Guarded>} />
        <Route path="/tasks" element={<Guarded moduleKey="tasks"><TasksPage /></Guarded>} />
        <Route path="/run-of-show" element={<Guarded moduleKey="run_of_show"><RunOfShowPage /></Guarded>} />
        <Route path="/live-event" element={<Guarded moduleKey="live_event"><LiveEventPage /></Guarded>} />
        <Route path="/post-event-review" element={<Guarded moduleKey="post_event"><PostEventReviewPage /></Guarded>} />

        <Route path="/venues" element={<Guarded moduleKey="venues"><VenuesPage mode="directory" /></Guarded>} />
        <Route path="/venue-reservations" element={<Guarded moduleKey="venue_reservations"><VenuesPage mode="reservations" /></Guarded>} />
        <Route path="/floor-plans" element={<Guarded moduleKey="floor_plans"><FloorPlansPage /></Guarded>} />
        <Route path="/guests" element={<Guarded moduleKey="guests"><GuestsPage mode="guests" /></Guarded>} />
        <Route path="/registration" element={<Guarded moduleKey="registration"><GuestsPage mode="registration" /></Guarded>} />
        <Route path="/seating" element={<Guarded moduleKey="seating"><GuestsPage mode="seating" /></Guarded>} />

        <Route path="/resources/planner" element={<Guarded moduleKey="resource_planner"><ResourcesPage mode="planner" /></Guarded>} />
        <Route path="/inventory" element={<Guarded moduleKey="inventory"><ResourcesPage mode="inventory" /></Guarded>} />
        <Route path="/resources/reservations" element={<Guarded moduleKey="reservations"><ResourcesPage mode="reservations" /></Guarded>} />
        <Route path="/dispatch" element={<Guarded moduleKey="dispatch"><ResourcesPage mode="dispatch" /></Guarded>} />
        <Route path="/transportation" element={<Guarded moduleKey="transportation"><ResourcesPage mode="transportation" /></Guarded>} />
        <Route path="/maintenance" element={<Guarded moduleKey="maintenance"><ResourcesPage mode="maintenance" /></Guarded>} />

        <Route path="/vendors" element={<Guarded moduleKey="vendors"><VendorsPage mode="vendors" /></Guarded>} />
        <Route path="/vendor-quotes" element={<Guarded moduleKey="vendor_quotes"><VendorsPage mode="quotes" /></Guarded>} />
        <Route path="/vendor-bookings" element={<Guarded moduleKey="vendor_bookings"><VendorsPage mode="bookings" /></Guarded>} />
        <Route path="/purchase-orders" element={<Guarded moduleKey="purchase_orders"><VendorsPage mode="purchase_orders" /></Guarded>} />
        <Route path="/receipts" element={<Guarded moduleKey="receipts"><VendorsPage mode="receipts" /></Guarded>} />

        <Route path="/employees" element={<Guarded moduleKey="employees"><WorkforcePage mode="employees" /></Guarded>} />
        <Route path="/freelancers" element={<Guarded moduleKey="freelancers"><WorkforcePage mode="freelancers" /></Guarded>} />
        <Route path="/crew/schedule" element={<Guarded moduleKey="crew_schedule"><WorkforcePage mode="schedule" /></Guarded>} />
        <Route path="/attendance" element={<Guarded moduleKey="attendance"><WorkforcePage mode="attendance" /></Guarded>} />
        <Route path="/timesheets" element={<Guarded moduleKey="timesheets"><WorkforcePage mode="timesheets" /></Guarded>} />
        <Route path="/staff-payments" element={<Guarded moduleKey="staff_payments"><WorkforcePage mode="payments" /></Guarded>} />

        <Route path="/finance/budgets" element={<Guarded moduleKey="budgets"><FinancePage mode="budgets" /></Guarded>} />
        <Route path="/finance/invoices" element={<Guarded moduleKey="invoices"><FinancePage mode="invoices" /></Guarded>} />
        <Route path="/finance/client-payments" element={<Guarded moduleKey="client_payments"><FinancePage mode="client_payments" /></Guarded>} />
        <Route path="/finance/expenses" element={<Guarded moduleKey="expenses"><FinancePage mode="expenses" /></Guarded>} />
        <Route path="/finance/vendor-bills" element={<Guarded moduleKey="vendor_bills"><FinancePage mode="vendor_bills" /></Guarded>} />
        <Route path="/finance/vendor-payments" element={<Guarded moduleKey="vendor_payments"><FinancePage mode="vendor_payments" /></Guarded>} />
        <Route path="/finance/overview" element={<Guarded moduleKey="finance_overview"><FinancePage mode="overview" /></Guarded>} />

        <Route path="/reports" element={<Guarded moduleKey="reports"><ReportsPage /></Guarded>} />
        <Route path="/activity" element={<Guarded moduleKey="activity"><ActivityHistoryPage /></Guarded>} />
        <Route path="/documents" element={<Guarded moduleKey="documents"><DocumentsPage /></Guarded>} />
        <Route path="/settings" element={<Guarded moduleKey="settings"><SettingsPage /></Guarded>} />
        <Route path="/about" element={<Guarded moduleKey="about"><AboutPage /></Guarded>} />

        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </AppShell>
  );
}
