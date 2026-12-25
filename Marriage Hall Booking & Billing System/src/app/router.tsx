import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { EntityCrudPage } from '@/components/tables/EntityCrudPage';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { BookingCalendarPage } from '@/features/booking-calendar/BookingCalendarPage';
import { AvailabilityCheckerPage } from '@/features/availability/AvailabilityCheckerPage';
import { TodaysOperationsPage } from '@/features/daily-operations/TodaysOperationsPage';
import { MyWorkspacePage } from '@/features/workspace/MyWorkspacePage';
import { BookingsListPage } from '@/features/bookings/BookingsListPage';
import { NewBookingWizardPage } from '@/features/bookings/NewBookingWizardPage';
import { BookingDetailPage } from '@/features/bookings/BookingDetailPage';
import { FinancialOverviewPage } from '@/features/finance/FinancialOverviewPage';
import { CashbookPage } from '@/features/finance/CashbookPage';
import { ReportsCentrePage } from '@/features/reports/ReportsCentrePage';
import { NotificationsPage } from '@/features/admin/NotificationsPage';
import { SettingsPage } from '@/features/settings/SettingsPage';
import { AboutPage } from '@/features/admin/AboutPage';
import { calcDepositBalance, calcUtilityCharge } from '@/domain/calculations';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path="/" element={<Navigate to="/dashboard" replace />} />
    <Route path="/dashboard" element={<DashboardPage />} />
    <Route path="/booking-calendar" element={<BookingCalendarPage />} />
    <Route path="/availability" element={<AvailabilityCheckerPage />} />
    <Route path="/operations/today" element={<TodaysOperationsPage />} />
    <Route path="/workspace" element={<MyWorkspacePage />} />

    {/* Customers & Sales */}
    <Route
      path="/enquiries"
      element={
        <EntityCrudPage
          tableName="enquiries"
          title="Enquiries"
          description="Manage customer wedding & function enquiries, follow-up dates and lead statuses."
          refPrefix="ENQ"
          columns={[
            { key: 'refNo', header: 'Enquiry Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'phone', header: 'Phone' },
            { key: 'functionType', header: 'Function' },
            { key: 'proposedDate', header: 'Proposed Date', type: 'date' },
            { key: 'expectedGuests', header: 'Guests' },
            { key: 'budgetPaise', header: 'Budget', type: 'currency' },
            { key: 'source', header: 'Source' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'phone', label: 'Phone (Masked Demo)', type: 'text', required: true, defaultValue: 'XXXXX-1234' },
            { name: 'city', label: 'City', type: 'text', defaultValue: 'Erode' },
            { name: 'functionType', label: 'Function Type', type: 'select', options: ['Wedding', 'Wedding Reception', 'Engagement', 'Muhurtham', 'Birthday Celebration', 'Corporate Function', 'Family Gathering'] },
            { name: 'proposedDate', label: 'Proposed Date', type: 'date', required: true },
            { name: 'expectedGuests', label: 'Expected Guests', type: 'number', defaultValue: 400 },
            { name: 'budgetPaise', label: 'Estimated Budget (₹)', type: 'currency', defaultValue: 100000 },
            { name: 'source', label: 'Source', type: 'select', options: ['Walk-In', 'Telephone Enquiry', 'Customer Referral', 'Social Media', 'Wedding Planner'] },
            { name: 'assignedTo', label: 'Assigned Executive', type: 'text', defaultValue: 'Booking Executive' },
            { name: 'status', label: 'Status', type: 'select', options: ['New', 'Contacted', 'Site Visit Scheduled', 'Availability Checked', 'Quotation Prepared', 'Follow-Up Pending', 'Negotiation', 'Converted', 'Lost'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }, { key: 'source', label: 'Source' }]}
        />
      }
    />
    <Route
      path="/customers"
      element={
        <EntityCrudPage
          tableName="customers"
          title="Customers"
          description="Directory of fictional marriage hall customers, families, institutions and event planners."
          refPrefix="CUS"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Customer ID', type: 'ref' },
            { key: 'name', header: 'Customer Name' },
            { key: 'type', header: 'Type' },
            { key: 'city', header: 'City' },
            { key: 'phone', header: 'Phone' },
            { key: 'preferredMethod', header: 'Preferred Contact' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Customer Name', type: 'text', required: true },
            { name: 'type', label: 'Customer Type', type: 'select', options: ['Individual', 'Family', 'Business', 'Institution', 'Wedding Planner', 'Event Organizer'] },
            { name: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
            { name: 'phone', label: 'Phone (Masked Demo)', type: 'text', required: true, defaultValue: 'XXXXX-0000' },
            { name: 'email', label: 'Email (Example)', type: 'text', defaultValue: 'customer@example.com' },
            { name: 'city', label: 'City', type: 'text', defaultValue: 'Erode' },
            { name: 'address', label: 'Address', type: 'text', defaultValue: 'Tamil Nadu' },
            { name: 'preferredMethod', label: 'Preferred Contact', type: 'select', options: ['Phone', 'In Person', 'Email', 'SMS'] },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Archived'] },
          ]}
          filterKeys={[{ key: 'type', label: 'Type' }, { key: 'city', label: 'City' }]}
        />
      }
    />
    <Route
      path="/follow-ups"
      element={
        <EntityCrudPage
          tableName="followUps"
          title="Customer Follow-Ups"
          description="Track scheduled sales calls, hall visits, quotation discussions and payment reminders."
          refPrefix="FUP"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'type', header: 'Follow-Up Type' },
            { key: 'scheduledDate', header: 'Date', type: 'date' },
            { key: 'scheduledTime', header: 'Time' },
            { key: 'assignedTo', header: 'Assigned To' },
            { key: 'contactMethod', header: 'Method' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'type', label: 'Type', type: 'select', options: ['Availability Discussion', 'Hall Visit', 'Quotation Discussion', 'Booking Confirmation', 'Advance Reminder', 'Final Payment Reminder'] },
            { name: 'scheduledDate', label: 'Date', type: 'date', required: true },
            { name: 'scheduledTime', label: 'Time', type: 'text', defaultValue: '11:00' },
            { name: 'assignedTo', label: 'Assigned To', type: 'text', defaultValue: 'Booking Executive' },
            { name: 'contactMethod', label: 'Method', type: 'select', options: ['Phone', 'In Person', 'Email'] },
            { name: 'purpose', label: 'Purpose', type: 'textarea' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Completed', 'Rescheduled', 'Overdue', 'Cancelled'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/quotations"
      element={
        <EntityCrudPage
          tableName="quotations"
          title="Booking Quotations"
          description="Manage marriage hall quotations. Approval alone does not reserve a hall until a hold or booking is created."
          refPrefix="QTN"
          columns={[
            { key: 'refNo', header: 'Quotation Ref', type: 'ref' },
            { key: 'version', header: 'Ver' },
            { key: 'customerName', header: 'Customer' },
            { key: 'functionType', header: 'Function' },
            { key: 'functionDate', header: 'Event Date', type: 'date' },
            { key: 'validUntil', header: 'Valid Until', type: 'date' },
            { key: 'totalPaise', header: 'Total Amount', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'functionType', label: 'Function Type', type: 'select', options: ['Wedding', 'Wedding Reception', 'Engagement', 'Muhurtham', 'Corporate Function'] },
            { name: 'functionDate', label: 'Function Date', type: 'date', required: true },
            { name: 'validUntil', label: 'Valid Until', type: 'date', required: true },
            { name: 'expectedGuests', label: 'Expected Guests', type: 'number', defaultValue: 400 },
            { name: 'totalPaise', label: 'Total Amount (₹)', type: 'currency', required: true },
            { name: 'advanceRequiredPaise', label: 'Required Advance (₹)', type: 'currency', defaultValue: 35000 },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Ready', 'Shared Manually', 'Approved', 'Rejected', 'Expired', 'Converted'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />

    {/* Hall Bookings */}
    <Route path="/bookings" element={<BookingsListPage mode="all" />} />
    <Route path="/bookings/new" element={<NewBookingWizardPage />} />
    <Route path="/bookings/tentative" element={<BookingsListPage mode="tentative" />} />
    <Route path="/bookings/confirmed" element={<BookingsListPage mode="confirmed" />} />
    <Route path="/bookings/upcoming" element={<BookingsListPage mode="upcoming" />} />
    <Route path="/bookings/:id" element={<BookingDetailPage />} />
    <Route
      path="/bookings/rescheduling"
      element={
        <EntityCrudPage
          tableName="bookingReschedules"
          title="Booking Rescheduling"
          description="Track schedule change requests while preserving historical booking versions."
          refPrefix="RSC"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'previousDate', header: 'Previous Date', type: 'date' },
            { key: 'proposedDate', header: 'Proposed Date', type: 'date' },
            { key: 'proposedSession', header: 'Session' },
            { key: 'reason', header: 'Reason' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'previousDate', label: 'Previous Date', type: 'date', required: true },
            { name: 'proposedDate', label: 'Proposed Date', type: 'date', required: true },
            { name: 'proposedSession', label: 'Session', type: 'select', options: ['Full Day', 'Morning Session', 'Evening Session'] },
            { name: 'reason', label: 'Reason', type: 'textarea', required: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Approved', 'Rejected', 'Completed'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/bookings/cancellations"
      element={
        <EntityCrudPage
          tableName="bookingCancellations"
          title="Booking Cancellations"
          description="Cancelled bookings are retained for history; refundable balances exclude deposits and fees."
          refPrefix="CAN"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'requestedDate', header: 'Requested', type: 'date' },
            { key: 'originalAmountPaise', header: 'Original', type: 'currency' },
            { key: 'cancellationFeePaise', header: 'Fee', type: 'currency' },
            { key: 'refundableAmountPaise', header: 'Refundable', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'requestedDate', label: 'Requested Date', type: 'date', required: true },
            { name: 'originalAmountPaise', label: 'Original Amount (₹)', type: 'currency' },
            { name: 'cancellationFeePaise', label: 'Cancellation Fee (₹)', type: 'currency' },
            { name: 'refundableAmountPaise', label: 'Refundable Amount (₹)', type: 'currency' },
            { name: 'reason', label: 'Reason', type: 'textarea', required: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Pending Review', 'Approved', 'Settlement Pending', 'Settled', 'Rejected'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/bookings/agreements"
      element={
        <EntityCrudPage
          tableName="bookingAgreements"
          title="Booking Agreements"
          description="Structured illustrative booking confirmation & rental agreement versions (not legally binding)."
          refPrefix="AGR"
          columns={[
            { key: 'refNo', header: 'Agreement Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'hallName', header: 'Hall' },
            { key: 'functionDate', header: 'Function Date', type: 'date' },
            { key: 'totalPaise', header: 'Total Value', type: 'currency' },
            { key: 'depositRequiredPaise', header: 'Deposit', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'hallName', label: 'Hall Name', type: 'text', required: true },
            { name: 'functionDate', label: 'Function Date', type: 'date', required: true },
            { name: 'totalPaise', label: 'Total Value (₹)', type: 'currency' },
            { name: 'advanceRequiredPaise', label: 'Advance Required (₹)', type: 'currency' },
            { name: 'depositRequiredPaise', label: 'Security Deposit (₹)', type: 'currency' },
            { name: 'cancellationTerms', label: 'Cancellation Terms', type: 'textarea' },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Prepared', 'Customer Review', 'Approval Recorded', 'Active', 'Completed', 'Cancelled'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />

    {/* Venue Management */}
    <Route
      path="/halls"
      element={
        <EntityCrudPage
          tableName="halls"
          title="Marriage Halls"
          description="Multi-hall venue master directory (fictional operational capacities)."
          refPrefix="HAL"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Hall ID', type: 'ref' },
            { key: 'name', header: 'Hall Name' },
            { key: 'category', header: 'Category' },
            { key: 'location', header: 'Location' },
            { key: 'seatingCapacity', header: 'Seating' },
            { key: 'diningCapacity', header: 'Dining' },
            { key: 'guestRoomCount', header: 'Rooms' },
            { key: 'baseRentalPaise', header: 'Base Rental', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Hall Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Kalyana Mandapam', 'Convention Centre', 'Traditional Mandapam', 'Banquet Hall', 'Reception Venue', 'Multipurpose Hall'] },
            { name: 'location', label: 'Location', type: 'text', required: true },
            { name: 'seatingCapacity', label: 'Seating Capacity', type: 'number', required: true, defaultValue: 600 },
            { name: 'diningCapacity', label: 'Dining Capacity', type: 'number', defaultValue: 250 },
            { name: 'guestRoomCount', label: 'Guest Rooms', type: 'number', defaultValue: 6 },
            { name: 'parkingCapacity', label: 'Parking Capacity', type: 'number', defaultValue: 100 },
            { name: 'baseRentalPaise', label: 'Base Rental (₹)', type: 'currency', required: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Temporarily Unavailable', 'Under Maintenance', 'Closed'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }, { key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/facilities"
      element={
        <EntityCrudPage
          tableName="facilities"
          title="Hall Facilities"
          description="Exclusive and shared reservable hall facilities (dining, kitchen, suites, parking)."
          refPrefix="FAC"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Facility ID', type: 'ref' },
            { key: 'name', header: 'Facility Name' },
            { key: 'category', header: 'Category' },
            { key: 'usageType', header: 'Usage' },
            { key: 'capacity', header: 'Capacity' },
            { key: 'additionalChargePaise', header: 'Addl. Charge', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Facility Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Main Wedding Hall', 'Dining Hall', 'Kitchen', 'Bridal Dressing Room', 'Parking Area', 'Stage', 'Generator Facility'] },
            { name: 'usageType', label: 'Usage Type', type: 'select', options: ['Exclusive', 'Shared'] },
            { name: 'capacity', label: 'Capacity', type: 'number', defaultValue: 200 },
            { name: 'additionalChargePaise', label: 'Additional Charge (₹)', type: 'currency', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Available', 'Occupied', 'Maintenance', 'Unavailable'] },
          ]}
          filterKeys={[{ key: 'usageType', label: 'Usage' }, { key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/packages"
      element={
        <EntityCrudPage
          tableName="bookingPackages"
          title="Booking Packages"
          description="Configurable celebration packages (fictional demonstration pricing)."
          refPrefix="PKG"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Package ID', type: 'ref' },
            { key: 'name', header: 'Package Name' },
            { key: 'sessionType', header: 'Session' },
            { key: 'includedHours', header: 'Hours' },
            { key: 'includedGuestRooms', header: 'Rooms' },
            { key: 'basePricePaise', header: 'Package Price', type: 'currency' },
            { key: 'taxPercent', header: 'Tax %' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Package Name', type: 'text', required: true },
            { name: 'sessionType', label: 'Session Type', type: 'select', options: ['Full Day', 'Morning Session', 'Evening Session', 'Half Day', 'Multi-Day'] },
            { name: 'includedHours', label: 'Included Hours', type: 'number', defaultValue: 12 },
            { name: 'includedGuestRooms', label: 'Included Guest Rooms', type: 'number', defaultValue: 2 },
            { name: 'basePricePaise', label: 'Base Price (₹)', type: 'currency', required: true },
            { name: 'taxPercent', label: 'Illustrative Tax %', type: 'number', defaultValue: 18 },
            { name: 'terms', label: 'Terms', type: 'textarea' },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Archived'] },
          ]}
          filterKeys={[{ key: 'sessionType', label: 'Session' }]}
        />
      }
    />
    <Route
      path="/tariffs"
      element={
        <EntityCrudPage
          tableName="hallTariffs"
          title="Tariff & Seasonal Pricing"
          description="Deterministic priority-based rental tariff rules."
          refPrefix="TRF"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Tariff ID', type: 'ref' },
            { key: 'name', header: 'Tariff Name' },
            { key: 'sessionType', header: 'Session' },
            { key: 'applicableDays', header: 'Days' },
            { key: 'baseRentalPaise', header: 'Base Rate', type: 'currency' },
            { key: 'priority', header: 'Priority' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Tariff Name', type: 'text', required: true },
            { name: 'sessionType', label: 'Session', type: 'select', options: ['Full Day', 'Morning Session', 'Evening Session', 'Half Day'] },
            { name: 'applicableDays', label: 'Applicable Days', type: 'select', options: ['All', 'Weekday', 'Weekend'] },
            { name: 'baseRentalPaise', label: 'Base Rental (₹)', type: 'currency', required: true },
            { name: 'priority', label: 'Priority (higher wins)', type: 'number', defaultValue: 10 },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
          ]}
        />
      }
    />
    <Route
      path="/special-dates"
      element={
        <EntityCrudPage
          tableName="specialDates"
          title="Special Dates & Muhurtham Calendar"
          description="Manually configured demonstration high-demand dates (not religiously authoritative guidance)."
          refPrefix="SPD"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'date', header: 'Date', type: 'date' },
            { key: 'label', header: 'Label' },
            { key: 'category', header: 'Category' },
            { key: 'pricingMultiplier', header: 'Multiplier' },
            { key: 'demandLevel', header: 'Demand' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'date', label: 'Date', type: 'date', required: true },
            { name: 'label', label: 'Display Label', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Owner-Configured Muhurtham Date', 'High-Demand Date', 'Wedding Season', 'Festival Holiday', 'Hall Closure'] },
            { name: 'pricingMultiplier', label: 'Pricing Multiplier (e.g. 1.25)', type: 'number', defaultValue: 1.2 },
            { name: 'demandLevel', label: 'Demand Level', type: 'select', options: ['High', 'Very High', 'Normal', 'Blocked'] },
            { name: 'notes', label: 'Notes', type: 'textarea' },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Archived'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }]}
        />
      }
    />
    <Route
      path="/guest-rooms"
      element={
        <EntityCrudPage
          tableName="guestRooms"
          title="Guest Rooms"
          description="Bridal suites, groom suites, deluxe and family accommodation across halls."
          refPrefix="ROM"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Room ID', type: 'ref' },
            { key: 'roomNumber', header: 'Room #' },
            { key: 'name', header: 'Room Name' },
            { key: 'category', header: 'Category' },
            { key: 'floor', header: 'Floor' },
            { key: 'bedCapacity', header: 'Beds' },
            { key: 'defaultRatePaise', header: 'Default Rate', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'roomNumber', label: 'Room Number', type: 'text', required: true },
            { name: 'name', label: 'Room Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Bridal Suite', 'Groom Suite', 'Deluxe Guest Room', 'Standard AC Room', 'Standard Non-AC Room', 'Family Room'] },
            { name: 'floor', label: 'Floor', type: 'text', defaultValue: 'First Floor' },
            { name: 'bedCapacity', label: 'Bed Capacity', type: 'number', defaultValue: 2 },
            { name: 'defaultRatePaise', label: 'Default Rate (₹)', type: 'currency', defaultValue: 3500 },
            { name: 'status', label: 'Status', type: 'select', options: ['Available', 'Reserved', 'Occupied', 'Cleaning', 'Under Maintenance'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }, { key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/room-reservations"
      element={
        <EntityCrudPage
          tableName="roomReservations"
          title="Room Reservations"
          description="Guest room allocations linked to hall bookings."
          refPrefix="RRS"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'guestGroupName', header: 'Guest Group' },
            { key: 'occupants', header: 'Occupants' },
            { key: 'ratePaise', header: 'Rate', type: 'currency' },
            { key: 'includedInPackage', header: 'In Package', render: (r: any) => (r.includedInPackage ? 'Yes' : 'No') },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'guestGroupName', label: 'Guest Group Name', type: 'text', required: true },
            { name: 'occupants', label: 'Occupants', type: 'number', defaultValue: 2 },
            { name: 'ratePaise', label: 'Room Rate (₹)', type: 'currency', defaultValue: 3500 },
            { name: 'includedInPackage', label: 'Included in Booking Package', type: 'checkbox' },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Reserved', 'Checked In', 'Checked Out', 'Cancelled'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/parking"
      element={
        <EntityCrudPage
          tableName="parkingAreas"
          title="Parking Management"
          description="Configured vehicle parking capacity and zone allocations across halls."
          refPrefix="PRK"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Zone ID', type: 'ref' },
            { key: 'name', header: 'Parking Zone' },
            { key: 'vehicleType', header: 'Vehicle Type' },
            { key: 'capacity', header: 'Capacity' },
            { key: 'reservedCount', header: 'Reserved' },
            { key: 'allocationType', header: 'Allocation' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Zone Name', type: 'text', required: true },
            { name: 'vehicleType', label: 'Vehicle Type', type: 'select', options: ['Car', 'Two-Wheeler', 'Van', 'Mini Bus', 'Bus'] },
            { name: 'capacity', label: 'Total Capacity', type: 'number', defaultValue: 60 },
            { name: 'reservedCount', label: 'Reserved Count', type: 'number', defaultValue: 0 },
            { name: 'allocationType', label: 'Allocation', type: 'select', options: ['Shared', 'Exclusive'] },
            { name: 'status', label: 'Status', type: 'select', options: ['Available', 'Full', 'Maintenance'] },
          ]}
        />
      }
    />

    {/* Function Operations */}
    <Route
      path="/operations/planner"
      element={
        <EntityCrudPage
          tableName="guestGroups"
          title="Function Planner & Guest Groups"
          description="Family coordination, estimated vs confirmed guest counts and arrival schedules."
          refPrefix="GRP"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Group ID', type: 'ref' },
            { key: 'groupName', header: 'Group' },
            { key: 'coordinatorName', header: 'Coordinator' },
            { key: 'estimatedGuests', header: 'Estimated' },
            { key: 'confirmedGuests', header: 'Confirmed' },
            { key: 'diningArrangement', header: 'Dining' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'groupName', label: 'Group Name', type: 'text', required: true },
            { name: 'coordinatorName', label: 'Coordinator Name', type: 'text', required: true },
            { name: 'estimatedGuests', label: 'Estimated Guests', type: 'number', defaultValue: 150 },
            { name: 'confirmedGuests', label: 'Confirmed Guests', type: 'number', defaultValue: 120 },
            { name: 'diningArrangement', label: 'Dining Arrangement', type: 'text', defaultValue: 'Main Dining Hall Batch 1' },
            { name: 'status', label: 'Status', type: 'select', options: ['Planned', 'Arrived', 'Departed'] },
          ]}
        />
      }
    />
    <Route
      path="/operations/readiness"
      element={
        <EntityCrudPage
          tableName="functionChecklists"
          title="Readiness Checklist"
          description="Mandatory pre-event checklists driving booking readiness scores."
          refPrefix="CHK"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Task ID', type: 'ref' },
            { key: 'title', header: 'Task' },
            { key: 'category', header: 'Category' },
            { key: 'assignedTo', header: 'Assigned To' },
            { key: 'dueDate', header: 'Due Date', type: 'date' },
            { key: 'priority', header: 'Priority', type: 'status' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'title', label: 'Task Title', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Hall Cleaning', 'Stage Preparation', 'Decoration', 'Lighting', 'Dining Hall Setup', 'Kitchen Readiness'] },
            { name: 'assignedTo', label: 'Assigned To', type: 'text', defaultValue: 'Operations Coordinator' },
            { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
            { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] },
            { name: 'mandatory', label: 'Mandatory Task', type: 'checkbox', defaultValue: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Assigned', 'In Progress', 'Completed', 'Blocked'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }, { key: 'priority', label: 'Priority' }]}
        />
      }
    />
    <Route
      path="/operations/decoration"
      element={
        <EntityCrudPage
          tableName="decorationAssignments"
          title="Decoration Management"
          description="Track stage, floral, backdrop and entrance arch themes for bookings."
          refPrefix="DEC"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'designName', header: 'Design Theme' },
            { key: 'category', header: 'Category' },
            { key: 'providerName', header: 'Provider' },
            { key: 'setupDate', header: 'Setup Date', type: 'date' },
            { key: 'approvedPaise', header: 'Approved', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'designName', label: 'Design Theme', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Traditional Wedding Stage', 'Floral Decoration', 'Reception Backdrop', 'Entrance Arch', 'Lighting Decoration'] },
            { name: 'providerName', label: 'Provider Name', type: 'text', required: true },
            { name: 'setupDate', label: 'Setup Date', type: 'date', required: true },
            { name: 'approvedPaise', label: 'Approved Amount (₹)', type: 'currency', defaultValue: 25000 },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Design Review', 'Approved', 'Setup in Progress', 'Completed', 'Cancelled'] },
          ]}
        />
      }
    />
    <Route
      path="/operations/catering"
      element={
        <EntityCrudPage
          tableName="cateringArrangements"
          title="Catering & Dining"
          description="Manage meal schedules, plate counts and catering coordination."
          refPrefix="CAT"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'model', header: 'Model' },
            { key: 'catererName', header: 'Caterer' },
            { key: 'mealType', header: 'Meal Type' },
            { key: 'serviceDate', header: 'Date', type: 'date' },
            { key: 'confirmedPlates', header: 'Plates' },
            { key: 'totalBillablePaise', header: 'Billable', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'catererName', label: 'Caterer Name', type: 'text', required: true },
            { name: 'model', label: 'Model', type: 'select', options: ['In-House Catering', 'External Caterer', 'Customer-Arranged Catering', 'Kitchen Rental Only'] },
            { name: 'mealType', label: 'Meal Type', type: 'select', options: ['Traditional Wedding Feast', 'Breakfast', 'Lunch', 'Dinner', 'Evening Snacks'] },
            { name: 'serviceDate', label: 'Service Date', type: 'date', required: true },
            { name: 'confirmedPlates', label: 'Confirmed Plates', type: 'number', defaultValue: 350 },
            { name: 'perPlateRatePaise', label: 'Per Plate Rate (₹)', type: 'currency', defaultValue: 350 },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Menu Discussion', 'Approved', 'Scheduled', 'Completed', 'Cancelled'] },
          ]}
          computeBeforeSave={(v) => ({
            ...v,
            totalBillablePaise: (v.confirmedPlates || 0) * (v.perPlateRatePaise || 0),
          })}
        />
      }
    />
    <Route
      path="/operations/services"
      element={
        <EntityCrudPage
          tableName="serviceCatalogue"
          title="Additional Services Catalogue"
          description="Standardized rates for add-on hall, audio, utility and housekeeping services."
          refPrefix="SVC"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Code', type: 'ref' },
            { key: 'name', header: 'Service Name' },
            { key: 'category', header: 'Category' },
            { key: 'billingUnit', header: 'Billing Unit' },
            { key: 'defaultRatePaise', header: 'Default Rate', type: 'currency' },
            { key: 'taxPercent', header: 'Tax %' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Service Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'text', defaultValue: 'General' },
            { name: 'billingUnit', label: 'Billing Unit', type: 'select', options: ['Per Hour', 'Per Day', 'Per Session', 'Per Unit', 'Per Room', 'Per Plate', 'Per kWh', 'Fixed Charge'] },
            { name: 'defaultRatePaise', label: 'Default Rate (₹)', type: 'currency', required: true },
            { name: 'taxPercent', label: 'Tax %', type: 'number', defaultValue: 18 },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] },
          ]}
        />
      }
    />
    <Route
      path="/operations/guests"
      element={
        <EntityCrudPage
          tableName="guestGroups"
          title="Guest Coordination"
          description="Coordinate family groups, arrival times and dining batches (no sensitive ID data)."
          refPrefix="GRP"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'groupName', header: 'Guest Group' },
            { key: 'coordinatorName', header: 'Coordinator' },
            { key: 'estimatedGuests', header: 'Est. Guests' },
            { key: 'confirmedGuests', header: 'Confirmed' },
            { key: 'parkingNeeded', header: 'Parking' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'groupName', label: 'Group Name', type: 'text', required: true },
            { name: 'coordinatorName', label: 'Coordinator', type: 'text', required: true },
            { name: 'estimatedGuests', label: 'Estimated Guests', type: 'number', defaultValue: 100 },
            { name: 'confirmedGuests', label: 'Confirmed Guests', type: 'number', defaultValue: 90 },
            { name: 'parkingNeeded', label: 'Parking Spaces', type: 'number', defaultValue: 15 },
            { name: 'status', label: 'Status', type: 'select', options: ['Planned', 'Arrived', 'Departed'] },
          ]}
        />
      }
    />
    <Route
      path="/operations/check-in"
      element={
        <EntityCrudPage
          tableName="handoverRecords"
          title="Function Check-In & Hall Handover"
          description="Record hall handover timestamps, readiness scores and opening meter readings."
          refPrefix="HND"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Handover Ref', type: 'ref' },
            { key: 'coordinatorName', header: 'Coordinator' },
            { key: 'readinessScore', header: 'Readiness %' },
            { key: 'openingReadingNotes', header: 'Opening Meters' },
            { key: 'assignedManager', header: 'Manager' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'coordinatorName', label: 'Customer Coordinator', type: 'text', required: true },
            { name: 'readinessScore', label: 'Readiness Score %', type: 'number', defaultValue: 100 },
            { name: 'openingReadingNotes', label: 'Opening Meter Reading Notes', type: 'text' },
            { name: 'assignedManager', label: 'Assigned Manager', type: 'text', defaultValue: 'Hall Manager' },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Inspection in Progress', 'Ready', 'Handed Over', 'Exception Recorded'] },
          ]}
        />
      }
    />
    <Route
      path="/operations/check-out"
      element={
        <EntityCrudPage
          tableName="checkoutRecords"
          title="Function Check-Out & Inspection"
          description="Post-event hall inspection, closing utility notes and damage review."
          refPrefix="CKO"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Checkout Ref', type: 'ref' },
            { key: 'closingUtilityNotes', header: 'Closing Meters' },
            { key: 'extraHours', header: 'Extra Hrs' },
            { key: 'damageChargePaise', header: 'Damage Charge', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'closingUtilityNotes', label: 'Closing Meter Reading Notes', type: 'text' },
            { name: 'extraHours', label: 'Approved Extra Hours', type: 'number', defaultValue: 0 },
            { name: 'damageChargePaise', label: 'Approved Damage Charge (₹)', type: 'currency', defaultValue: 0 },
            { name: 'managerNotes', label: 'Manager Notes', type: 'textarea' },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Inspection in Progress', 'Settlement Pending', 'Completed'] },
          ]}
        />
      }
    />

    {/* Resources & Maintenance */}
    <Route
      path="/resources/equipment"
      element={
        <EntityCrudPage
          tableName="equipment"
          title="Equipment Inventory"
          description="Furniture, dining vessels, kitchen assets, electrical & audio gear."
          refPrefix="EQP"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Asset ID', type: 'ref' },
            { key: 'name', header: 'Equipment Name' },
            { key: 'category', header: 'Category' },
            { key: 'trackingType', header: 'Tracking' },
            { key: 'totalQty', header: 'Total' },
            { key: 'reservedQty', header: 'Reserved' },
            { key: 'issuedQty', header: 'Issued' },
            { key: 'rentalRatePaise', header: 'Rate', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Equipment Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Furniture', 'Dining and Serving', 'Kitchen', 'Electrical and Audio', 'General Facilities'] },
            { name: 'trackingType', label: 'Tracking Type', type: 'select', options: ['Quantity', 'Serialized', 'Consumable'] },
            { name: 'totalQty', label: 'Total Quantity', type: 'number', required: true, defaultValue: 50 },
            { name: 'rentalRatePaise', label: 'Rental Rate (₹)', type: 'currency', defaultValue: 100 },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Low Stock', 'Maintenance'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }]}
        />
      }
    />
    <Route
      path="/resources/allocations"
      element={
        <EntityCrudPage
          tableName="equipmentAllocations"
          title="Equipment Allocation & Returns"
          description="Issue, return and discrepancy tracking for hall assets."
          refPrefix="ISS"
          columns={[
            { key: 'refNo', header: 'Issue Ref', type: 'ref' },
            { key: 'equipmentName', header: 'Equipment' },
            { key: 'requiredQty', header: 'Required' },
            { key: 'issuedQty', header: 'Issued' },
            { key: 'returnedQty', header: 'Returned' },
            { key: 'missingQty', header: 'Missing' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'equipmentName', label: 'Equipment Name', type: 'text', required: true },
            { name: 'requiredQty', label: 'Required Qty', type: 'number', defaultValue: 10 },
            { name: 'issuedQty', label: 'Issued Qty', type: 'number', defaultValue: 10 },
            { name: 'returnedQty', label: 'Returned Qty', type: 'number', defaultValue: 10 },
            { name: 'assignedTo', label: 'Assigned Staff', type: 'text', defaultValue: 'Operations Coordinator' },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Reserved', 'Issued', 'Partially Returned', 'Returned', 'Discrepancy'] },
          ]}
          computeBeforeSave={(v) => ({
            ...v,
            missingQty: Math.max(0, (v.issuedQty || 0) - (v.returnedQty || 0)),
          })}
        />
      }
    />
    <Route
      path="/resources/kitchen"
      element={
        <EntityCrudPage
          tableName="kitchenConsumables"
          title="Kitchen Inventory & Consumables"
          description="Monitor cleaning materials, drinking water and kitchen supplies."
          refPrefix="KTC"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Item ID', type: 'ref' },
            { key: 'name', header: 'Item Name' },
            { key: 'category', header: 'Category' },
            { key: 'currentStock', header: 'Stock' },
            { key: 'minStock', header: 'Min Stock' },
            { key: 'unit', header: 'Unit' },
            { key: 'unitCostPaise', header: 'Unit Cost', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Item Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Cleaning Materials', 'Kitchen Consumables', 'Drinking Water Supplies', 'Tissue Products'] },
            { name: 'currentStock', label: 'Current Stock', type: 'number', defaultValue: 25 },
            { name: 'minStock', label: 'Minimum Stock', type: 'number', defaultValue: 15 },
            { name: 'unit', label: 'Unit', type: 'text', defaultValue: 'Packs' },
            { name: 'unitCostPaise', label: 'Unit Cost (₹)', type: 'currency', defaultValue: 150 },
          ]}
          computeBeforeSave={(v) => ({
            ...v,
            status: v.currentStock <= 0 ? 'Out of Stock' : v.currentStock <= v.minStock ? 'Low Stock' : 'In Stock',
          })}
        />
      }
    />
    <Route
      path="/resources/utilities"
      element={
        <EntityCrudPage
          tableName="utilityReadings"
          title="Utility Readings & Meter Billing"
          description="Electricity, AC and generator consumption calculated automatically from meter readings."
          refPrefix="UTR"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'meterType', header: 'Meter Type' },
            { key: 'openingReading', header: 'Opening' },
            { key: 'closingReading', header: 'Closing' },
            { key: 'consumedUnits', header: 'Consumed' },
            { key: 'chargeableUnits', header: 'Chargeable' },
            { key: 'totalChargePaise', header: 'Charge', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'meterType', label: 'Meter Type', type: 'select', options: ['Hall Electricity Meter', 'Air-Conditioning Meter', 'Generator Usage Meter', 'Water Meter'] },
            { name: 'openingReading', label: 'Opening Reading', type: 'number', required: true },
            { name: 'closingReading', label: 'Closing Reading', type: 'number', required: true },
            { name: 'includedUnits', label: 'Included Units', type: 'number', defaultValue: 50 },
            { name: 'ratePerUnitPaise', label: 'Rate per Unit (₹)', type: 'currency', defaultValue: 12 },
            { name: 'recordedBy', label: 'Recorded By', type: 'text', defaultValue: 'Maintenance Supervisor' },
            { name: 'status', label: 'Status', type: 'select', options: ['Opening Recorded', 'Closed', 'Invoiced'] },
          ]}
          computeBeforeSave={(v) => {
            const calc = calcUtilityCharge({
              openingReading: v.openingReading,
              closingReading: v.closingReading,
              includedUnits: v.includedUnits,
              ratePerUnitPaise: v.ratePerUnitPaise,
            });
            return {
              ...v,
              consumedUnits: calc.consumedUnits,
              chargeableUnits: calc.chargeableUnits,
              totalChargePaise: calc.totalChargePaise,
            };
          }}
        />
      }
    />
    <Route
      path="/resources/maintenance"
      element={
        <EntityCrudPage
          tableName="maintenanceRecords"
          title="Maintenance Management"
          description="Preventive and corrective maintenance jobs with availability impact tracking."
          refPrefix="MNT"
          columns={[
            { key: 'refNo', header: 'Job ID', type: 'ref' },
            { key: 'targetName', header: 'Hall / Asset' },
            { key: 'category', header: 'Category' },
            { key: 'description', header: 'Issue' },
            { key: 'priority', header: 'Priority', type: 'status' },
            { key: 'scheduledDate', header: 'Scheduled', type: 'date' },
            { key: 'estimatedCostPaise', header: 'Est. Cost', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'targetName', label: 'Hall / Equipment', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Air-Conditioning', 'Generator', 'Electrical', 'Plumbing', 'Furniture', 'General Maintenance'] },
            { name: 'description', label: 'Issue Description', type: 'textarea', required: true },
            { name: 'priority', label: 'Priority', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'] },
            { name: 'scheduledDate', label: 'Scheduled Date', type: 'date', required: true },
            { name: 'estimatedCostPaise', label: 'Estimated Cost (₹)', type: 'currency', defaultValue: 5000 },
            { name: 'blocksAvailability', label: 'Blocks Hall Availability', type: 'checkbox' },
            { name: 'status', label: 'Status', type: 'select', options: ['Reported', 'Scheduled', 'In Progress', 'Awaiting Parts', 'Completed', 'Cancelled'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }, { key: 'priority', label: 'Priority' }]}
        />
      }
    />
    <Route
      path="/resources/housekeeping"
      element={
        <EntityCrudPage
          tableName="housekeepingTasks"
          title="Housekeeping & Hall Turnover"
          description="Manage cleaning schedules, room turnovers and post-function inspections."
          refPrefix="HSK"
          columns={[
            { key: 'refNo', header: 'Task Ref', type: 'ref' },
            { key: 'targetName', header: 'Hall / Room' },
            { key: 'category', header: 'Category' },
            { key: 'assignedStaff', header: 'Assigned Staff' },
            { key: 'scheduledDate', header: 'Date', type: 'date' },
            { key: 'dueTime', header: 'Due Time' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'targetName', label: 'Hall or Room', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Main Hall Cleaning', 'Dining Hall Cleaning', 'Kitchen Cleaning', 'Guest Room Cleaning', 'Washroom Cleaning', 'Stage Cleaning'] },
            { name: 'assignedStaff', label: 'Assigned Staff', type: 'text', defaultValue: 'Housekeeping Staff' },
            { name: 'scheduledDate', label: 'Date', type: 'date', required: true },
            { name: 'dueTime', label: 'Due Time', type: 'text', defaultValue: '07:00' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'Assigned', 'In Progress', 'Completed', 'Inspection Pending', 'Approved'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />

    {/* Vendors & Workforce */}
    <Route
      path="/vendors"
      element={
        <EntityCrudPage
          tableName="vendors"
          title="Vendors"
          description="Directory of catering, decoration, floral, audio, lighting and service vendors."
          refPrefix="VDR"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Vendor ID', type: 'ref' },
            { key: 'name', header: 'Vendor Name' },
            { key: 'category', header: 'Category' },
            { key: 'city', header: 'City' },
            { key: 'phone', header: 'Phone' },
            { key: 'totalBilledPaise', header: 'Total Billed', type: 'currency' },
            { key: 'outstandingPaise', header: 'Payable', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Vendor Name', type: 'text', required: true },
            { name: 'category', label: 'Service Category', type: 'select', options: ['Catering', 'Decoration', 'Flower Suppliers', 'Audio and Lighting', 'Photography', 'Furniture Rental', 'Generator Rental', 'Security Services'] },
            { name: 'city', label: 'City', type: 'text', defaultValue: 'Erode' },
            { name: 'contactPerson', label: 'Contact Person', type: 'text' },
            { name: 'phone', label: 'Phone (Masked Demo)', type: 'text', defaultValue: 'XXXXX-7000' },
            { name: 'email', label: 'Email (Example)', type: 'text', defaultValue: 'vendor@example.com' },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Archived'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }]}
        />
      }
    />
    <Route
      path="/vendors/bookings"
      element={
        <EntityCrudPage
          tableName="vendorBookings"
          title="Vendor Bookings"
          description="External vendor commitments assigned to marriage hall functions."
          refPrefix="VBK"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'vendorName', header: 'Vendor' },
            { key: 'service', header: 'Service' },
            { key: 'scheduledDate', header: 'Date', type: 'date' },
            { key: 'agreedAmountPaise', header: 'Agreed Amount', type: 'currency' },
            { key: 'advancePaidPaise', header: 'Advance', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'vendorName', label: 'Vendor Name', type: 'text', required: true },
            { name: 'service', label: 'Service', type: 'text', required: true },
            { name: 'scheduledDate', label: 'Scheduled Date', type: 'date', required: true },
            { name: 'agreedAmountPaise', label: 'Agreed Amount (₹)', type: 'currency' },
            { name: 'advancePaidPaise', label: 'Advance Paid (₹)', type: 'currency' },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Requested', 'Confirmation Recorded', 'Service in Progress', 'Delivered', 'Cancelled'] },
          ]}
        />
      }
    />
    <Route
      path="/vendors/purchase-orders"
      element={
        <EntityCrudPage
          tableName="purchaseOrders"
          title="Purchase Orders"
          description="Procurement commitments (not actual expenses until billed/received)."
          refPrefix="PO"
          columns={[
            { key: 'refNo', header: 'PO Ref', type: 'ref' },
            { key: 'vendorName', header: 'Vendor' },
            { key: 'itemSummary', header: 'Item Summary' },
            { key: 'orderDate', header: 'Order Date', type: 'date' },
            { key: 'quantity', header: 'Qty' },
            { key: 'totalPaise', header: 'Total', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'vendorName', label: 'Vendor Name', type: 'text', required: true },
            { name: 'itemSummary', label: 'Item / Service Summary', type: 'text', required: true },
            { name: 'orderDate', label: 'Order Date', type: 'date', required: true },
            { name: 'quantity', label: 'Quantity', type: 'number', defaultValue: 10 },
            { name: 'unitRatePaise', label: 'Unit Rate (₹)', type: 'currency', defaultValue: 500 },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Pending Approval', 'Approved', 'Partially Received', 'Received', 'Closed', 'Cancelled'] },
          ]}
          computeBeforeSave={(v) => ({
            ...v,
            totalPaise: Math.round((v.quantity || 0) * (v.unitRatePaise || 0) * 1.18),
          })}
        />
      }
    />
    <Route
      path="/employees"
      element={
        <EntityCrudPage
          tableName="employees"
          title="Employees"
          description="Workforce directory for hall managers, executives, housekeeping and maintenance."
          refPrefix="EMP"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Emp ID', type: 'ref' },
            { key: 'name', header: 'Name' },
            { key: 'department', header: 'Department' },
            { key: 'designation', header: 'Designation' },
            { key: 'employmentType', header: 'Type' },
            { key: 'defaultShift', header: 'Shift' },
            { key: 'dailyRatePaise', header: 'Daily Rate', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Employee Name (Fictional)', type: 'text', required: true },
            { name: 'department', label: 'Department', type: 'select', options: ['Management', 'Booking & Sales', 'Reception', 'Finance', 'Operations', 'Housekeeping', 'Maintenance', 'Security'] },
            { name: 'designation', label: 'Designation', type: 'text', required: true },
            { name: 'employmentType', label: 'Employment Type', type: 'select', options: ['Full-Time', 'Part-Time', 'Contract', 'Event-Based'] },
            { name: 'defaultShift', label: 'Default Shift', type: 'select', options: ['Morning', 'Evening', 'Full Day', 'Night'] },
            { name: 'dailyRatePaise', label: 'Daily Rate (₹)', type: 'currency', defaultValue: 800 },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'On Leave', 'Inactive'] },
          ]}
          filterKeys={[{ key: 'department', label: 'Department' }]}
        />
      }
    />
    <Route
      path="/employees/duties"
      element={
        <EntityCrudPage
          tableName="dutyAssignments"
          title="Duty Scheduling"
          description="Shift assignments supporting reception, handover, housekeeping and parking."
          refPrefix="DTY"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'employeeName', header: 'Employee' },
            { key: 'dutyCategory', header: 'Duty' },
            { key: 'shiftDate', header: 'Date', type: 'date' },
            { key: 'shiftStart', header: 'Start' },
            { key: 'shiftEnd', header: 'End' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'employeeName', label: 'Employee Name', type: 'text', required: true },
            { name: 'dutyCategory', label: 'Duty Category', type: 'select', options: ['Reception', 'Customer Handover', 'Hall Supervision', 'Housekeeping', 'Parking', 'Maintenance'] },
            { name: 'shiftDate', label: 'Shift Date', type: 'date', required: true },
            { name: 'shiftStart', label: 'Start Time', type: 'text', defaultValue: '07:00' },
            { name: 'shiftEnd', label: 'End Time', type: 'text', defaultValue: '17:00' },
            { name: 'status', label: 'Status', type: 'select', options: ['Scheduled', 'In Progress', 'Completed', 'Cancelled'] },
          ]}
        />
      }
    />
    <Route
      path="/employees/attendance"
      element={
        <EntityCrudPage
          tableName="attendance"
          title="Staff Attendance"
          description="Daily check-in, check-out and working hours calculation."
          refPrefix="ATD"
          includeYearInRef={false}
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'employeeName', header: 'Employee' },
            { key: 'date', header: 'Date', type: 'date' },
            { key: 'checkIn', header: 'Check In' },
            { key: 'checkOut', header: 'Check Out' },
            { key: 'workingHours', header: 'Hours' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'employeeName', label: 'Employee Name', type: 'text', required: true },
            { name: 'date', label: 'Date', type: 'date', required: true },
            { name: 'checkIn', label: 'Check In', type: 'text', defaultValue: '07:00' },
            { name: 'checkOut', label: 'Check Out', type: 'text', defaultValue: '17:00' },
            { name: 'workingHours', label: 'Working Hours', type: 'number', defaultValue: 9 },
            { name: 'status', label: 'Status', type: 'select', options: ['Present', 'Late', 'Absent', 'Partial Shift', 'Leave'] },
          ]}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/employees/payments"
      element={
        <EntityCrudPage
          tableName="staffPayments"
          title="Staff Payments"
          description="Local staff compensation & event allowance records (not real payroll transfers)."
          refPrefix="STP"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'employeeName', header: 'Employee' },
            { key: 'periodLabel', header: 'Period' },
            { key: 'daysWorked', header: 'Days' },
            { key: 'totalPaise', header: 'Total', type: 'currency' },
            { key: 'paidPaise', header: 'Paid', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'employeeName', label: 'Employee Name', type: 'text', required: true },
            { name: 'periodLabel', label: 'Work Period', type: 'text', required: true },
            { name: 'daysWorked', label: 'Days Worked', type: 'number', defaultValue: 26 },
            { name: 'totalPaise', label: 'Total Amount (₹)', type: 'currency', required: true },
            { name: 'paidPaise', label: 'Paid Amount (₹)', type: 'currency', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Pending Approval', 'Approved', 'Partially Recorded', 'Paid Recorded'] },
          ]}
        />
      }
    />

    {/* Billing & Finance */}
    <Route
      path="/finance/payment-schedules"
      element={
        <EntityCrudPage
          tableName="bookingPaymentMilestones"
          title="Booking Payment Schedules"
          description="Milestone-based customer installment tracking (deposits held separately)."
          refPrefix="MLS"
          columns={[
            { key: 'refNo', header: 'Ref', type: 'ref' },
            { key: 'name', header: 'Milestone' },
            { key: 'percent', header: '%' },
            { key: 'dueDate', header: 'Due Date', type: 'date' },
            { key: 'amountPaise', header: 'Amount', type: 'currency' },
            { key: 'paidPaise', header: 'Paid', type: 'currency' },
            { key: 'balancePaise', header: 'Balance', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Milestone Name', type: 'text', required: true },
            { name: 'percent', label: 'Percentage', type: 'number', defaultValue: 25 },
            { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
            { name: 'amountPaise', label: 'Amount (₹)', type: 'currency', required: true },
            { name: 'paidPaise', label: 'Paid (₹)', type: 'currency', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Partially Fulfilled', 'Fulfilled', 'Overdue'] },
          ]}
          computeBeforeSave={(v) => ({ ...v, balancePaise: Math.max(0, v.amountPaise - v.paidPaise) })}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/finance/advances"
      element={
        <EntityCrudPage
          tableName="customerPayments"
          title="Advance Payments"
          description="Local demonstration advance & receipt register. No real payment processing."
          refPrefix="ADV"
          columns={[
            { key: 'refNo', header: 'Receipt Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'paymentType', header: 'Type' },
            { key: 'paymentDate', header: 'Date', type: 'date' },
            { key: 'amountPaise', header: 'Amount', type: 'currency' },
            { key: 'method', header: 'Method' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'paymentType', label: 'Type', type: 'select', options: ['Advance', 'Invoice Payment'] },
            { name: 'paymentDate', label: 'Payment Date', type: 'date', required: true },
            { name: 'amountPaise', label: 'Amount (₹)', type: 'currency', required: true },
            { name: 'method', label: 'Method', type: 'select', options: ['UPI Recorded', 'Bank Transfer Recorded', 'Cash Recorded', 'Cheque Recorded', 'Card Payment Recorded'] },
            { name: 'purpose', label: 'Purpose', type: 'text', defaultValue: 'Booking Advance' },
            { name: 'status', label: 'Status', type: 'select', options: ['Recorded', 'Partially Allocated', 'Fully Allocated', 'Refunded', 'Reversed'] },
          ]}
          filterKeys={[{ key: 'method', label: 'Method' }, { key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/finance/invoices"
      element={
        <EntityCrudPage
          tableName="invoices"
          title="Sales Invoices"
          description="Immutable issued invoice snapshots with illustrative tax calculations."
          refPrefix="INV"
          columns={[
            { key: 'refNo', header: 'Invoice #', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'invoiceType', header: 'Type' },
            { key: 'issueDate', header: 'Issued', type: 'date' },
            { key: 'dueDate', header: 'Due', type: 'date' },
            { key: 'totalPaise', header: 'Grand Total', type: 'currency' },
            { key: 'paidPaise', header: 'Paid', type: 'currency' },
            { key: 'balancePaise', header: 'Balance', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'invoiceType', label: 'Invoice Type', type: 'select', options: ['Package Invoice', 'Hall Rental Invoice', 'Additional Service Invoice', 'Final Function Invoice'] },
            { name: 'issueDate', label: 'Issue Date', type: 'date', required: true },
            { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
            { name: 'totalPaise', label: 'Grand Total (₹)', type: 'currency', required: true },
            { name: 'paidPaise', label: 'Paid Amount (₹)', type: 'currency', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Issued', 'Partially Paid', 'Paid', 'Overdue', 'Void'] },
          ]}
          computeBeforeSave={(v) => ({ ...v, balancePaise: Math.max(0, v.totalPaise - v.paidPaise) })}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/finance/customer-payments"
      element={
        <EntityCrudPage
          tableName="customerPayments"
          title="Customer Payments"
          description="Recorded customer payments and allocations (local demonstration ledger)."
          refPrefix="PMT"
          columns={[
            { key: 'refNo', header: 'Payment Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'paymentType', header: 'Type' },
            { key: 'paymentDate', header: 'Date', type: 'date' },
            { key: 'amountPaise', header: 'Amount', type: 'currency' },
            { key: 'allocatedPaise', header: 'Allocated', type: 'currency' },
            { key: 'method', header: 'Method' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'paymentType', label: 'Type', type: 'select', options: ['Invoice Payment', 'Advance'] },
            { name: 'paymentDate', label: 'Date', type: 'date', required: true },
            { name: 'amountPaise', label: 'Amount (₹)', type: 'currency', required: true },
            { name: 'method', label: 'Method', type: 'select', options: ['UPI Recorded', 'Bank Transfer Recorded', 'Cash Recorded', 'Cheque Recorded', 'Card Payment Recorded'] },
            { name: 'purpose', label: 'Purpose', type: 'text' },
            { name: 'status', label: 'Status', type: 'select', options: ['Recorded', 'Partially Allocated', 'Fully Allocated', 'Reversed'] },
          ]}
        />
      }
    />
    <Route
      path="/finance/security-deposits"
      element={
        <EntityCrudPage
          tableName="securityDeposits"
          title="Security Deposits"
          description="Refundable deposits held separately from earned hall rental revenue."
          refPrefix="DEP"
          columns={[
            { key: 'refNo', header: 'Deposit Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'requiredPaise', header: 'Required', type: 'currency' },
            { key: 'receivedPaise', header: 'Received', type: 'currency' },
            { key: 'deductionsPaise', header: 'Deductions', type: 'currency' },
            { key: 'refundedPaise', header: 'Refunded', type: 'currency' },
            { key: 'balancePaise', header: 'Balance Held', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'requiredPaise', label: 'Required Deposit (₹)', type: 'currency', required: true },
            { name: 'receivedPaise', label: 'Received Deposit (₹)', type: 'currency', defaultValue: 0 },
            { name: 'deductionsPaise', label: 'Approved Deductions (₹)', type: 'currency', defaultValue: 0 },
            { name: 'refundedPaise', label: 'Refunded (₹)', type: 'currency', defaultValue: 0 },
            { name: 'purpose', label: 'Purpose', type: 'text', defaultValue: 'Refundable Hall & Equipment Security Deposit' },
            { name: 'status', label: 'Status', type: 'select', options: ['Pending Collection', 'Held', 'Inspection Pending', 'Settlement Approved', 'Partially Refunded', 'Refunded', 'Closed'] },
          ]}
          computeBeforeSave={(v) => ({
            ...v,
            balancePaise: calcDepositBalance({
              receivedPaise: v.receivedPaise,
              deductionsPaise: v.deductionsPaise,
              refundedPaise: v.refundedPaise,
            }),
          })}
          filterKeys={[{ key: 'status', label: 'Status' }]}
        />
      }
    />
    <Route
      path="/finance/refunds"
      element={
        <EntityCrudPage
          tableName="refunds"
          title="Refund Records"
          description="Track cancellation, advance and security deposit refunds locally."
          refPrefix="RFD"
          columns={[
            { key: 'refNo', header: 'Refund Ref', type: 'ref' },
            { key: 'customerName', header: 'Customer' },
            { key: 'category', header: 'Category' },
            { key: 'availablePaise', header: 'Available', type: 'currency' },
            { key: 'approvedPaise', header: 'Approved', type: 'currency' },
            { key: 'reason', header: 'Reason' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'customerName', label: 'Customer Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Security Deposit Refund', 'Advance Refund', 'Booking Cancellation Refund', 'Excess Payment Refund'] },
            { name: 'availablePaise', label: 'Available Eligible (₹)', type: 'currency', required: true },
            { name: 'approvedPaise', label: 'Approved Amount (₹)', type: 'currency', required: true },
            { name: 'reason', label: 'Reason', type: 'textarea', required: true },
            { name: 'status', label: 'Status', type: 'select', options: ['Requested', 'Under Review', 'Approved', 'Rejected', 'Refund Recorded'] },
          ]}
        />
      }
    />
    <Route
      path="/finance/expenses"
      element={
        <EntityCrudPage
          tableName="expenses"
          title="Operating Expenses"
          description="Track electricity, generator fuel, maintenance, supplies and operational costs."
          refPrefix="EXP"
          columns={[
            { key: 'refNo', header: 'Expense Ref', type: 'ref' },
            { key: 'expenseDate', header: 'Date', type: 'date' },
            { key: 'category', header: 'Category' },
            { key: 'description', header: 'Description' },
            { key: 'payeeName', header: 'Payee' },
            { key: 'amountPaise', header: 'Amount', type: 'currency' },
            { key: 'paymentStatus', header: 'Payment', type: 'status' },
          ]}
          fields={[
            { name: 'expenseDate', label: 'Expense Date', type: 'date', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Electricity', 'Generator Fuel', 'Cleaning Materials', 'Maintenance', 'Water', 'Kitchen Supplies', 'Office Expenses', 'Advertising'] },
            { name: 'description', label: 'Description', type: 'text', required: true },
            { name: 'payeeName', label: 'Payee / Vendor', type: 'text', required: true },
            { name: 'amountPaise', label: 'Amount (₹)', type: 'currency', required: true },
            { name: 'method', label: 'Payment Method', type: 'select', options: ['UPI Recorded', 'Bank Transfer Recorded', 'Cash Recorded'] },
            { name: 'paymentStatus', label: 'Payment Status', type: 'select', options: ['Unpaid', 'Partially Recorded', 'Paid Recorded'] },
            { name: 'approvalStatus', label: 'Approval Status', type: 'select', options: ['Draft', 'Submitted', 'Approved', 'Rejected'] },
          ]}
          filterKeys={[{ key: 'category', label: 'Category' }, { key: 'paymentStatus', label: 'Payment' }]}
        />
      }
    />
    <Route
      path="/finance/vendor-bills"
      element={
        <EntityCrudPage
          tableName="vendorBills"
          title="Vendor Bills"
          description="Accounts payable bills from catering, decoration and service vendors."
          refPrefix="VBL"
          columns={[
            { key: 'refNo', header: 'Bill Ref', type: 'ref' },
            { key: 'vendorName', header: 'Vendor' },
            { key: 'billDate', header: 'Bill Date', type: 'date' },
            { key: 'dueDate', header: 'Due Date', type: 'date' },
            { key: 'totalPaise', header: 'Total', type: 'currency' },
            { key: 'balancePaise', header: 'Balance', type: 'currency' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'vendorName', label: 'Vendor Name', type: 'text', required: true },
            { name: 'description', label: 'Description', type: 'text', required: true },
            { name: 'billDate', label: 'Bill Date', type: 'date', required: true },
            { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
            { name: 'totalPaise', label: 'Total Bill (₹)', type: 'currency', required: true },
            { name: 'paidPaise', label: 'Paid (₹)', type: 'currency', defaultValue: 0 },
            { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Partially Paid', 'Paid', 'Overdue'] },
          ]}
          computeBeforeSave={(v) => ({ ...v, balancePaise: Math.max(0, v.totalPaise - v.paidPaise) })}
        />
      }
    />
    <Route
      path="/finance/vendor-payments"
      element={
        <EntityCrudPage
          tableName="vendorPayments"
          title="Vendor Payments"
          description="Recorded vendor bill settlements (never duplicate recognized expenses)."
          refPrefix="VPM"
          columns={[
            { key: 'refNo', header: 'Payment Ref', type: 'ref' },
            { key: 'vendorName', header: 'Vendor' },
            { key: 'paymentDate', header: 'Date', type: 'date' },
            { key: 'amountPaise', header: 'Amount', type: 'currency' },
            { key: 'method', header: 'Method' },
            { key: 'txRef', header: 'Demo Ref' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'vendorName', label: 'Vendor Name', type: 'text', required: true },
            { name: 'paymentDate', label: 'Payment Date', type: 'date', required: true },
            { name: 'amountPaise', label: 'Amount (₹)', type: 'currency', required: true },
            { name: 'method', label: 'Method', type: 'select', options: ['Bank Transfer Recorded', 'UPI Recorded', 'Cash Recorded', 'Cheque Recorded'] },
            { name: 'txRef', label: 'Demo Tx Reference', type: 'text', defaultValue: 'DEMO-VP' },
            { name: 'status', label: 'Status', type: 'select', options: ['Recorded', 'Reversed'] },
          ]}
        />
      }
    />
    <Route path="/finance/cashbook" element={<CashbookPage />} />
    <Route path="/finance/overview" element={<FinancialOverviewPage />} />

    {/* Reports & Administration */}
    <Route path="/reports" element={<ReportsCentrePage />} />
    <Route
      path="/documents"
      element={
        <EntityCrudPage
          tableName="documents"
          title="Documents Library"
          description="Centralized metadata registry for generated agreements, invoices and receipts."
          refPrefix="DOC"
          columns={[
            { key: 'refNo', header: 'Doc ID', type: 'ref' },
            { key: 'name', header: 'Document Name' },
            { key: 'category', header: 'Category' },
            { key: 'fileType', header: 'Type' },
            { key: 'version', header: 'Ver' },
            { key: 'uploadedBy', header: 'Uploaded By' },
            { key: 'status', header: 'Status', type: 'status' },
          ]}
          fields={[
            { name: 'name', label: 'Document Name', type: 'text', required: true },
            { name: 'category', label: 'Category', type: 'select', options: ['Rental Agreements', 'Invoices', 'Booking Quotations', 'Customer Receipts', 'Security Deposit Receipts'] },
            { name: 'fileType', label: 'File Type', type: 'text', defaultValue: 'application/pdf' },
            { name: 'version', label: 'Version', type: 'number', defaultValue: 1 },
            { name: 'uploadedBy', label: 'Uploaded By', type: 'text', defaultValue: 'Demo Administrator' },
            { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Archived'] },
          ]}
        />
      }
    />
    <Route path="/notifications" element={<NotificationsPage />} />
    <Route
      path="/activity"
      element={
        <EntityCrudPage
          tableName="activityLogs"
          title="Activity History"
          description="Local demonstration audit log of system actions (not a statutory audit trail)."
          refPrefix="ACT"
          allowCreate={false}
          allowEdit={false}
          columns={[
            { key: 'refNo', header: 'Log Ref', type: 'ref' },
            { key: 'createdAt', header: 'Date', type: 'date' },
            { key: 'module', header: 'Module' },
            { key: 'action', header: 'Action' },
            { key: 'recordRef', header: 'Record Ref' },
            { key: 'summary', header: 'Summary' },
            { key: 'userRole', header: 'Role' },
          ]}
          fields={[]}
          filterKeys={[{ key: 'module', label: 'Module' }]}
        />
      }
    />
    <Route path="/settings" element={<SettingsPage />} />
    <Route path="/about" element={<AboutPage />} />
    <Route path="*" element={<Navigate to="/dashboard" replace />} />
  </Routes>
);
