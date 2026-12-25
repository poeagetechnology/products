import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ensureSeeded } from '@/database/seed';
import { db } from '@/database/db';
import { AppShell } from '@/app/layouts/AppShell';
import { BrandLogo, DeveloperCredit } from '@/components/branding/BrandLogo';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatDate, formatINR } from '@/lib/utils';

// Feature pages
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { CommandCentrePage, NotificationsPage, OperationalCalendarPage } from '@/features/crm/CommandCentrePage';
import {
  CustomersPage,
  EnquiriesPage,
  FollowUpsPage,
  LeadAnalyticsPage,
  LeadsPage,
  LostLeadsPage,
  PipelinePage,
  TestDrivesPage,
} from '@/features/crm/CrmPages';
import {
  StockAgeingPage,
  StockTransfersPage,
  VehicleAllocationsPage,
  VehicleCataloguePage,
  VehicleComparisonPage,
  VehicleStockPage,
} from '@/features/vehicles/VehiclePages';
import {
  BookingsPage,
  DiscountApprovalsPage,
  InvoicesPage,
  QuotationsPage,
  SimpleTablePage,
} from '@/features/sales/SalesPages';
import { EmiCalculatorPage, ExchangeCreditsPage } from '@/features/finance/FinancePages';
import { DeliveriesPage, PDIPage } from '@/features/delivery/DeliveryPages';
import { ReportViewPage } from '@/features/reports/ReportsPage';
import {
  ActivityHistoryPage,
  BackupRestorePage,
  PermissionsPage,
  SettingsPage,
} from '@/features/admin/AdminPages';

export function App() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    ensureSeeded()
      .catch((err) => console.error('Seed error:', err))
      .finally(() => setReady(true));
  }, []);

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground gap-4 p-6">
        <BrandLogo />
        <div className="w-48 h-1.5 rounded-full bg-surface overflow-hidden">
          <div className="h-full w-1/2 bg-primary rounded-full animate-pulse" />
        </div>
        <p className="text-[12.5px] text-muted-foreground">Initialising local automobile dealership workspace…</p>
        <DeveloperCredit />
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Toaster richColors position="top-right" closeButton />
      <AppShell>
        <Routes>
          {/* OVERVIEW */}
          <Route path="/" element={<DashboardPage />} />
          <Route path="/command-centre" element={<CommandCentrePage />} />
          <Route path="/calendar" element={<OperationalCalendarPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />

          {/* CRM */}
          <Route path="/enquiries" element={<EnquiriesPage />} />
          <Route path="/leads" element={<LeadsPage />} />
          <Route path="/pipeline" element={<PipelinePage />} />
          <Route path="/follow-ups" element={<FollowUpsPage />} />
          <Route path="/test-drives" element={<TestDrivesPage />} />
          <Route path="/customers" element={<CustomersPage />} />
          <Route path="/lost-leads" element={<LostLeadsPage />} />
          <Route path="/lead-analytics" element={<LeadAnalyticsPage />} />

          {/* VEHICLES & INVENTORY */}
          <Route path="/catalogue" element={<VehicleCataloguePage />} />
          <Route path="/brands" element={
            <SimpleTablePage title="Vehicle Brands" subtitle="Reference brand master — Poeage AutoDrive is a fictional demonstration showroom" table={() => db.brands.toArray()} exportName="brands" columns={[
              { key: 'code', header: 'Code', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.code}</span> },
              { key: 'name', header: 'Brand Name' },
              { key: 'manufacturerRef', header: 'Demo Ref', render: (r: any) => <span className="font-code text-[11.5px]">{r.manufacturerRef}</span> },
              { key: 'defaultWarrantyMonths', header: 'Warranty (Mo)', align: 'center' },
              { key: 'defaultServiceIntervalMonths', header: 'Service Int. (Mo)', align: 'center' },
              { key: 'active', header: 'Status', render: () => <StatusBadge status="Active" /> },
            ]} />
          } />
          <Route path="/models" element={
            <SimpleTablePage title="Models & Variants" subtitle="Configured demonstration models, variants, pricing & specifications" table={() => db.variants.toArray()} exportName="variants" columns={[
              { key: 'code', header: 'Variant Code', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.code}</span> },
              { key: 'name', header: 'Variant Name' },
              { key: 'fuelType', header: 'Fuel' },
              { key: 'transmission', header: 'Transmission' },
              { key: 'seatingCapacity', header: 'Seats', align: 'center' },
              { key: 'exShowroomPricePaise', header: 'Ex-Showroom (Demo)', align: 'right', render: (r: any) => formatINR(r.exShowroomPricePaise) },
              { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r: any) => formatINR(r.acquisitionCostPaise) },
            ]} />
          } />
          <Route path="/compare" element={<VehicleComparisonPage />} />
          <Route path="/stock" element={<VehicleStockPage />} />
          <Route path="/vin-registry" element={<VehicleStockPage title="VIN & Chassis Registry" />} />
          <Route path="/demo-vehicles" element={
            <SimpleTablePage title="Demo Vehicles" subtitle="Dedicated test-drive fleet excluded from normal new-vehicle sellable stock" table={() => db.demoVehicles.toArray()} exportName="demo-vehicles" columns={[
              { key: 'demoRegRef', header: 'Demo Reg Ref', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.demoRegRef}</span> },
              { key: 'colour', header: 'Colour' },
              { key: 'odometerKm', header: 'Odometer (km)', align: 'right' },
              { key: 'serviceStatus', header: 'Service', render: (r: any) => <StatusBadge status={r.serviceStatus} /> },
              { key: 'status', header: 'Availability', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/incoming-vehicles" element={
            <SimpleTablePage title="Incoming Vehicles" subtitle="Expected shipments tracked separately until receiving is completed" table={() => db.incomingVehicles.toArray()} exportName="incoming-vehicles" columns={[
              { key: 'poNumber', header: 'PO #', render: (r: any) => <span className="font-code text-[12px]">{r.poNumber}</span> },
              { key: 'allocationRef', header: 'Alloc. Ref', render: (r: any) => <span className="font-code text-[11.5px]">{r.allocationRef}</span> },
              { key: 'colour', header: 'Colour' },
              { key: 'orderedQty', header: 'Ordered', align: 'center' },
              { key: 'receivedQty', header: 'Received', align: 'center' },
              { key: 'expectedArrivalDate', header: 'ETA', render: (r: any) => formatDate(r.expectedArrivalDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/allocations" element={<VehicleAllocationsPage />} />
          <Route path="/transfers" element={<StockTransfersPage />} />
          <Route path="/audits" element={
            <SimpleTablePage title="Stock Audits" subtitle="Physical stockyard verification logs" table={() => db.audits.toArray()} exportName="stock-audits" columns={[
              { key: 'auditNumber', header: 'Audit #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.auditNumber}</span> },
              { key: 'stockyard', header: 'Stockyard' },
              { key: 'auditDate', header: 'Date', render: (r: any) => formatDate(r.auditDate) },
              { key: 'expectedCount', header: 'Expected', align: 'center' },
              { key: 'verifiedCount', header: 'Verified', align: 'center' },
              { key: 'missingCount', header: 'Missing', align: 'center' },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/stock-ageing" element={<StockAgeingPage />} />

          {/* SALES OPERATIONS */}
          <Route path="/quotations" element={<QuotationsPage />} />
          <Route path="/discount-approvals" element={<DiscountApprovalsPage />} />
          <Route path="/bookings" element={<BookingsPage />} />
          <Route path="/sales-orders" element={
            <SimpleTablePage title="Sales Orders" subtitle="Order fulfilment progression linked to bookings and allocations" table={() => db.salesOrders.toArray()} exportName="sales-orders" columns={[
              { key: 'orderNumber', header: 'Order #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.orderNumber}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin ?? '—'}</span> },
              { key: 'approvedTotalPaise', header: 'Total', align: 'right', render: (r: any) => formatINR(r.approvedTotalPaise) },
              { key: 'expectedDeliveryDate', header: 'Exp. Delivery', render: (r: any) => formatDate(r.expectedDeliveryDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/invoices" element={<InvoicesPage />} />
          <Route path="/payments" element={
            <SimpleTablePage title="Customer Payments" subtitle="Simulated local payment receipts, booking advances, refunds & finance settlements" table={() => db.payments.toArray()} exportName="customer-payments" columns={[
              { key: 'paymentRef', header: 'Payment #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.paymentRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'date', header: 'Date', render: (r: any) => formatDate(r.date) },
              { key: 'kind', header: 'Kind' },
              { key: 'method', header: 'Method' },
              { key: 'amountPaise', header: 'Amount', align: 'right', render: (r: any) => formatINR(r.amountPaise) },
            ]} />
          } />
          <Route path="/cancellations" element={
            <SimpleTablePage title="Booking Cancellations" subtitle="Controlled refund adjustments and released vehicle allocations" table={() => db.cancellations.toArray()} exportName="cancellations" columns={[
              { key: 'cancellationRef', header: 'Ref', render: (r: any) => <span className="font-code text-[12px]">{r.cancellationRef}</span> },
              { key: 'bookingNumber', header: 'Booking #', render: (r: any) => <span className="font-code text-[12px]">{r.bookingNumber}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'reason', header: 'Reason' },
              { key: 'refundAmountPaise', header: 'Refund', align: 'right', render: (r: any) => formatINR(r.refundAmountPaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/accessories" element={
            <SimpleTablePage title="Accessories & Add-ons" subtitle="Automotive accessory catalogue with cost & selling prices" table={() => db.accessories.toArray()} exportName="accessories" columns={[
              { key: 'sku', header: 'SKU', render: (r: any) => <span className="font-code text-[12px]">{r.sku}</span> },
              { key: 'name', header: 'Accessory' },
              { key: 'category', header: 'Category' },
              { key: 'quantity', header: 'Qty', align: 'center' },
              { key: 'purchaseCostPaise', header: 'Cost', align: 'right', render: (r: any) => formatINR(r.purchaseCostPaise) },
              { key: 'sellingPricePaise', header: 'Selling Price', align: 'right', render: (r: any) => formatINR(r.sellingPricePaise) },
            ]} />
          } />
          <Route path="/sales-targets" element={
            <SimpleTablePage title="Sales Targets" subtitle="Monthly consultant unit & revenue targets" table={() => db.salesTargets.toArray()} exportName="sales-targets" columns={[
              { key: 'month', header: 'Month', render: (r: any) => <span className="font-code">{r.month}</span> },
              { key: 'consultantId', header: 'Consultant ID', render: (r: any) => <span className="font-code text-[11.5px]">{r.consultantId}</span> },
              { key: 'unitTarget', header: 'Unit Target', align: 'center' },
              { key: 'revenueTargetPaise', header: 'Revenue Target', align: 'right', render: (r: any) => formatINR(r.revenueTargetPaise) },
              { key: 'accessoryTargetPaise', header: 'Accessory Target', align: 'right', render: (r: any) => formatINR(r.accessoryTargetPaise) },
            ]} />
          } />

          {/* FINANCE & INSURANCE */}
          <Route path="/finance-requests" element={
            <SimpleTablePage title="Finance Coordination Requests" subtitle="Simulated local finance tracking — no credit bureau or bank API integration" table={() => db.financeRequests.toArray()} exportName="finance-requests" columns={[
              { key: 'requestRef', header: 'Request #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.requestRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'loanAmountPaise', header: 'Loan Amount', align: 'right', render: (r: any) => formatINR(r.loanAmountPaise) },
              { key: 'interestRatePct', header: 'Rate %', align: 'center', render: (r: any) => `${r.interestRatePct}%` },
              { key: 'estimatedEmiPaise', header: 'Est. EMI', align: 'right', render: (r: any) => formatINR(r.estimatedEmiPaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/emi-calculator" element={<EmiCalculatorPage />} />
          <Route path="/finance-partners" element={
            <SimpleTablePage title="Finance Partners (Demo)" subtitle="Fictional vehicle financing partners for demonstration workflows" table={() => db.financePartners.toArray()} exportName="finance-partners" columns={[
              { key: 'code', header: 'Code', render: (r: any) => <span className="font-code text-[12px]">{r.code}</span> },
              { key: 'name', header: 'Partner Name' },
              { key: 'category', header: 'Category' },
              { key: 'indicativeRatePct', header: 'Indicative Rate', align: 'center', render: (r: any) => `${r.indicativeRatePct}%` },
              { key: 'active', header: 'Status', render: () => <StatusBadge status="Active" /> },
            ]} />
          } />
          <Route path="/insurance" element={
            <SimpleTablePage title="Insurance Quotations (Demo)" subtitle="Locally recorded fictional insurance quotations" table={() => db.insuranceRecords.toArray()} exportName="insurance-quotations" columns={[
              { key: 'policyRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.policyRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'providerName', header: 'Provider (Demo)' },
              { key: 'coverageCategory', header: 'Coverage' },
              { key: 'quotedPremiumPaise', header: 'Premium', align: 'right', render: (r: any) => formatINR(r.quotedPremiumPaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/policies" element={
            <SimpleTablePage title="Policy Records (Demo)" subtitle="Demonstration vehicle insurance policy register" table={() => db.insuranceRecords.toArray()} exportName="policies" columns={[
              { key: 'policyRef', header: 'Policy Ref', render: (r: any) => <span className="font-code text-[12px]">{r.policyRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'startDate', header: 'Start', render: (r: any) => formatDate(r.startDate) },
              { key: 'expiryDate', header: 'Expiry', render: (r: any) => formatDate(r.expiryDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/registration" element={
            <SimpleTablePage title="Registration Coordination (Demo)" subtitle="Local administrative checklist — no government transport portal integration" table={() => db.registrationRecords.toArray()} exportName="registration" columns={[
              { key: 'regRef', header: 'Ref', render: (r: any) => <span className="font-code text-[12px]">{r.regRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'demoChassis', header: 'Demo Chassis', render: (r: any) => <span className="font-code text-[11px]">{r.demoChassis}</span> },
              { key: 'feeEstimatePaise', header: 'Fee Est.', align: 'right', render: (r: any) => formatINR(r.feeEstimatePaise) },
              { key: 'demoRegNumber', header: 'Demo Reg #' },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />

          {/* EXCHANGE */}
          <Route path="/exchange-enquiries" element={
            <SimpleTablePage title="Exchange Enquiries" subtitle="Trade-in vehicle enquiries linked to prospective buyers" table={() => db.exchangeEnquiries.toArray()} exportName="exchange-enquiries" columns={[
              { key: 'exchangeRef', header: 'Ref', render: (r: any) => <span className="font-code text-[12px]">{r.exchangeRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'vehicle', header: 'Existing Vehicle', accessor: (r: any) => `${r.year} ${r.existingBrand} ${r.existingModel}` },
              { key: 'odometerKm', header: 'Odo (km)', align: 'right' },
              { key: 'expectedValuePaise', header: 'Expected', align: 'right', render: (r: any) => formatINR(r.expectedValuePaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/exchange-evaluations" element={
            <SimpleTablePage title="Vehicle Evaluations" subtitle="Manually recorded demonstration trade-in valuation checklists" table={() => db.exchangeEvaluations.toArray()} exportName="exchange-evaluations" columns={[
              { key: 'evaluationRef', header: 'Ref', render: (r: any) => <span className="font-code text-[12px]">{r.evaluationRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'vehicleLabel', header: 'Vehicle' },
              { key: 'baselineValuePaise', header: 'Baseline', align: 'right', render: (r: any) => formatINR(r.baselineValuePaise) },
              { key: 'approvedValuePaise', header: 'Approved Value', align: 'right', render: (r: any) => <strong>{formatINR(r.approvedValuePaise)}</strong> },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/exchange-quotations" element={
            <SimpleTablePage title="Exchange Quotations" subtitle="Approved trade-in valuation snapshots" table={() => db.exchangeEvaluations.toArray()} exportName="exchange-quotations" columns={[
              { key: 'evaluationRef', header: 'Quote Ref', render: (r: any) => <span className="font-code text-[12px]">{r.evaluationRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'vehicleLabel', header: 'Vehicle' },
              { key: 'approvedValuePaise', header: 'Quoted Value', align: 'right', render: (r: any) => formatINR(r.approvedValuePaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/acquired-vehicles" element={
            <SimpleTablePage title="Acquired Exchange Vehicles" subtitle="Separate trade-in inventory classified apart from new dealership stock" table={() => db.acquiredVehicles.toArray()} exportName="acquired-vehicles" columns={[
              { key: 'demoIdentifier', header: 'Demo ID', render: (r: any) => <span className="font-code text-[12px]">{r.demoIdentifier}</span> },
              { key: 'vehicle', header: 'Vehicle', accessor: (r: any) => `${r.year} ${r.brand} ${r.model}` },
              { key: 'conditionGrade', header: 'Grade', align: 'center' },
              { key: 'acquisitionValuePaise', header: 'Acq. Value', align: 'right', render: (r: any) => formatINR(r.acquisitionValuePaise) },
              { key: 'disposition', header: 'Disposition' },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/exchange-credits" element={<ExchangeCreditsPage />} />

          {/* DELIVERY */}
          <Route path="/pdi" element={<PDIPage />} />
          <Route path="/preparation" element={
            <SimpleTablePage title="Vehicle Preparation" subtitle="Cleaning, accessory fitting, key & document pack readiness tasks" table={() => db.preparations.toArray()} exportName="vehicle-preparation" columns={[
              { key: 'prepRef', header: 'Prep #', render: (r: any) => <span className="font-code text-[12px]">{r.prepRef}</span> },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'assignedStaff', header: 'Assigned To' },
              { key: 'deliveryBay', header: 'Bay' },
              { key: 'plannedDate', header: 'Planned', render: (r: any) => formatDate(r.plannedDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/delivery-calendar" element={<DeliveriesPage />} />
          <Route path="/deliveries" element={<DeliveriesPage />} />
          <Route path="/handover" element={<DeliveriesPage />} />

          {/* AFTER-SALES */}
          <Route path="/warranties" element={
            <SimpleTablePage title="Warranty Registry" subtitle="Demonstration vehicle warranty records created automatically on delivery" table={() => db.warranties.toArray()} exportName="warranties" columns={[
              { key: 'warrantyRef', header: 'Warranty #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.warrantyRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'startDate', header: 'Start', render: (r: any) => formatDate(r.startDate) },
              { key: 'endDate', header: 'End', render: (r: any) => formatDate(r.endDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/service-appointments" element={
            <SimpleTablePage title="Service Appointments" subtitle="Customer after-sales scheduling" table={() => db.serviceAppointments.toArray()} exportName="service-appointments" columns={[
              { key: 'appointmentRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.appointmentRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'category', header: 'Category' },
              { key: 'date', header: 'Date', render: (r: any) => formatDate(r.date) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/job-cards" element={
            <SimpleTablePage title="Workshop Job Cards" subtitle="Supporting service observations, parts & labour tracking" table={() => db.jobCards.toArray()} exportName="job-cards" columns={[
              { key: 'jobCardRef', header: 'Job Card #', render: (r: any) => <span className="font-code text-[12px]">{r.jobCardRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'technicianName', header: 'Technician' },
              { key: 'estimatedTotalPaise', header: 'Est. Total', align: 'right', render: (r: any) => formatINR(r.estimatedTotalPaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/service-reminders" element={
            <SimpleTablePage title="Service Reminders" subtitle="Configurable local reminders based on illustrative dealership intervals" table={() => db.serviceReminders.toArray()} exportName="service-reminders" columns={[
              { key: 'reminderRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.reminderRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'nextServiceDate', header: 'Due Date', render: (r: any) => formatDate(r.nextServiceDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/complaints" element={
            <SimpleTablePage title="Customer Complaints" subtitle="Issue tracking and resolution SLA register" table={() => db.complaints.toArray()} exportName="complaints" columns={[
              { key: 'complaintNumber', header: 'Ticket #', render: (r: any) => <span className="font-code text-[12px]">{r.complaintNumber}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'category', header: 'Category' },
              { key: 'priority', header: 'Priority', render: (r: any) => <StatusBadge status={r.priority} /> },
              { key: 'targetResolutionDate', header: 'Target Date', render: (r: any) => formatDate(r.targetResolutionDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/feedback" element={
            <SimpleTablePage title="Customer Feedback (Demo)" subtitle="Seeded demonstration satisfaction feedback entries" table={() => db.feedbacks.toArray()} exportName="feedback" columns={[
              { key: 'feedbackRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.feedbackRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'salesRating', header: 'Sales', align: 'center', render: (r: any) => `${r.salesRating}/5` },
              { key: 'deliveryRating', header: 'Delivery', align: 'center', render: (r: any) => `${r.deliveryRating}/5` },
              { key: 'serviceRating', header: 'Service', align: 'center', render: (r: any) => `${r.serviceRating}/5` },
              { key: 'comments', header: 'Comments' },
            ]} />
          } />
          <Route path="/retention" element={
            <SimpleTablePage title="Customer Retention Activities" subtitle="Anniversaries, warranty reminders, and upgrade touchpoints" table={() => db.retentionActivities.toArray()} exportName="retention" columns={[
              { key: 'activityRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.activityRef}</span> },
              { key: 'customerName', header: 'Customer' },
              { key: 'type', header: 'Activity' },
              { key: 'dueDate', header: 'Due Date', render: (r: any) => formatDate(r.dueDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />

          {/* PROCUREMENT */}
          <Route path="/suppliers" element={
            <SimpleTablePage title="Manufacturers & Suppliers" subtitle="Vehicle distributors, accessory & spare-part suppliers" table={() => db.suppliers.toArray()} exportName="suppliers" columns={[
              { key: 'code', header: 'Code', render: (r: any) => <span className="font-code text-[12px]">{r.code}</span> },
              { key: 'name', header: 'Supplier Name' },
              { key: 'type', header: 'Type' },
              { key: 'city', header: 'City' },
              { key: 'paymentTermsDays', header: 'Terms (Days)', align: 'center' },
              { key: 'active', header: 'Status', render: () => <StatusBadge status="Active" /> },
            ]} />
          } />
          <Route path="/purchase-orders" element={
            <SimpleTablePage title="Vehicle Purchase Orders" subtitle="Procurement orders tracked separately from received physical stock" table={() => db.purchaseOrders.toArray()} exportName="purchase-orders" columns={[
              { key: 'poNumber', header: 'PO #', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.poNumber}</span> },
              { key: 'quantity', header: 'Ordered', align: 'center' },
              { key: 'receivedQty', header: 'Received', align: 'center' },
              { key: 'totalPaise', header: 'Order Value', align: 'right', render: (r: any) => formatINR(r.totalPaise) },
              { key: 'expectedDate', header: 'Expected', render: (r: any) => formatDate(r.expectedDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/vehicle-receiving" element={
            <SimpleTablePage title="Vehicle Receiving Logs" subtitle="Receiving register preventing duplicate stock creation" table={() => db.vehicleReceipts.toArray()} exportName="vehicle-receiving" columns={[
              { key: 'receiptNumber', header: 'Receipt #', render: (r: any) => <span className="font-code text-[12px]">{r.receiptNumber}</span> },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'receiptDate', header: 'Date', render: (r: any) => formatDate(r.receiptDate) },
              { key: 'acquisitionCostPaise', header: 'Acq. Cost', align: 'right', render: (r: any) => formatINR(r.acquisitionCostPaise) },
              { key: 'condition', header: 'Condition', render: (r: any) => <StatusBadge status={r.condition} /> },
            ]} />
          } />
          <Route path="/purchase-invoices" element={
            <SimpleTablePage title="Purchase Invoices" subtitle="Supplier payable invoices separate from physical stock receipts" table={() => db.purchaseInvoices.toArray()} exportName="purchase-invoices" columns={[
              { key: 'invoiceNumber', header: 'Invoice #', render: (r: any) => <span className="font-code text-[12px]">{r.invoiceNumber}</span> },
              { key: 'supplierInvoiceRef', header: 'Supplier Ref' },
              { key: 'totalPaise', header: 'Total', align: 'right', render: (r: any) => formatINR(r.totalPaise) },
              { key: 'outstandingPaise', header: 'Outstanding', align: 'right', render: (r: any) => formatINR(r.outstandingPaise) },
              { key: 'dueDate', header: 'Due', render: (r: any) => formatDate(r.dueDate) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/supplier-payments" element={
            <SimpleTablePage title="Supplier Payments" subtitle="Simulated local supplier payment vouchers" table={() => db.supplierPayments.toArray()} exportName="supplier-payments" columns={[
              { key: 'paymentRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.paymentRef}</span> },
              { key: 'date', header: 'Date', render: (r: any) => formatDate(r.date) },
              { key: 'method', header: 'Method' },
              { key: 'reference', header: 'Txn Ref', render: (r: any) => <span className="font-code text-[11px]">{r.reference}</span> },
              { key: 'amountPaise', header: 'Amount', align: 'right', render: (r: any) => formatINR(r.amountPaise) },
            ]} />
          } />
          <Route path="/purchase-returns" element={
            <SimpleTablePage title="Purchase Returns" subtitle="Controlled supplier return workflow" table={() => db.purchaseReturns.toArray()} exportName="purchase-returns" columns={[
              { key: 'returnRef', header: 'Return #', render: (r: any) => <span className="font-code text-[12px]">{r.returnRef}</span> },
              { key: 'demoVin', header: 'Demo VIN', render: (r: any) => <span className="font-code text-[11px]">{r.demoVin}</span> },
              { key: 'reason', header: 'Reason' },
              { key: 'adjustmentPaise', header: 'Adjustment', align: 'right', render: (r: any) => formatINR(r.adjustmentPaise) },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />

          {/* FINANCE LEDGER */}
          <Route path="/receivables" element={<InvoicesPage />} />
          <Route path="/payables" element={
            <SimpleTablePage title="Supplier Payables" subtitle="Outstanding balances owed to manufacturers & suppliers" table={() => db.purchaseInvoices.filter((p) => p.outstandingPaise > 0).toArray()} exportName="supplier-payables" columns={[
              { key: 'invoiceNumber', header: 'Invoice #', render: (r: any) => <span className="font-code text-[12px]">{r.invoiceNumber}</span> },
              { key: 'dueDate', header: 'Due Date', render: (r: any) => formatDate(r.dueDate) },
              { key: 'totalPaise', header: 'Invoice Total', align: 'right', render: (r: any) => formatINR(r.totalPaise) },
              { key: 'outstandingPaise', header: 'Balance Due', align: 'right', render: (r: any) => <strong className="text-rose-600">{formatINR(r.outstandingPaise)}</strong> },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/expenses" element={
            <SimpleTablePage title="Dealership Expenses" subtitle="Operating expenses tracked separately from vehicle acquisition cost" table={() => db.expenses.toArray()} exportName="expenses" columns={[
              { key: 'expenseRef', header: 'Ref #', render: (r: any) => <span className="font-code text-[12px]">{r.expenseRef}</span> },
              { key: 'date', header: 'Date', render: (r: any) => formatDate(r.date) },
              { key: 'category', header: 'Category' },
              { key: 'payee', header: 'Payee' },
              { key: 'method', header: 'Method' },
              { key: 'amountPaise', header: 'Amount', align: 'right', render: (r: any) => formatINR(r.amountPaise) },
            ]} />
          } />
          <Route path="/cash-counter" element={
            <SimpleTablePage title="Cash Counter Sessions" subtitle="Physical cash only — excludes bank transfers, card payments, exchange credits & finance settlements" table={() => db.cashSessions.toArray()} exportName="cash-counter" columns={[
              { key: 'sessionRef', header: 'Session', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.sessionRef}</span> },
              { key: 'cashierName', header: 'Cashier' },
              { key: 'openingBalancePaise', header: 'Opening', align: 'right', render: (r: any) => formatINR(r.openingBalancePaise) },
              { key: 'cashReceiptsPaise', header: 'Cash In', align: 'right', render: (r: any) => formatINR(r.cashReceiptsPaise) },
              { key: 'cashExpensesPaise', header: 'Cash Out', align: 'right', render: (r: any) => formatINR(r.cashExpensesPaise) },
              { key: 'expectedClosingPaise', header: 'Expected Closing', align: 'right', render: (r: any) => <strong>{formatINR(r.expectedClosingPaise)}</strong> },
              { key: 'status', header: 'Status', render: (r: any) => <StatusBadge status={r.status} /> },
            ]} />
          } />
          <Route path="/daybook" element={
            <SimpleTablePage title="Daily Daybook" subtitle="Chronological transaction register (receipts are not double-counted as revenue)" table={() => db.payments.toArray()} exportName="daybook" columns={[
              { key: 'date', header: 'Date', render: (r: any) => formatDate(r.date) },
              { key: 'paymentRef', header: 'Reference', render: (r: any) => <span className="font-code text-[12px]">{r.paymentRef}</span> },
              { key: 'customerName', header: 'Party' },
              { key: 'kind', header: 'Type' },
              { key: 'method', header: 'Mode' },
              { key: 'amountPaise', header: 'Amount', align: 'right', render: (r: any) => formatINR(r.amountPaise) },
            ]} />
          } />
          <Route path="/financial-summary" element={<ReportViewPage reportKey="profitability" />} />

          {/* REPORTS */}
          <Route path="/reports/:reportKey" element={<ReportRouteWrapper />} />
          <Route path="/reports" element={<ReportViewPage reportKey="sales" />} />

          {/* ADMINISTRATION */}
          <Route path="/branches" element={
            <SimpleTablePage title="Branch Management" subtitle="Multi-location dealership network" table={() => db.branches.toArray()} exportName="branches" columns={[
              { key: 'code', header: 'Code', render: (r: any) => <span className="font-code text-[12px] font-semibold">{r.code}</span> },
              { key: 'name', header: 'Branch Name' },
              { key: 'city', header: 'City' },
              { key: 'managerName', header: 'Manager' },
              { key: 'phone', header: 'Phone (Demo)' },
              { key: 'active', header: 'Status', render: () => <StatusBadge status="Active" /> },
            ]} />
          } />
          <Route path="/staff" element={
            <SimpleTablePage title="Staff Management" subtitle="Fictional dealership employees across branches and departments" table={() => db.staff.toArray()} exportName="staff" columns={[
              { key: 'employeeId', header: 'Emp ID', render: (r: any) => <span className="font-code text-[12px]">{r.employeeId}</span> },
              { key: 'name', header: 'Name' },
              { key: 'designation', header: 'Designation' },
              { key: 'department', header: 'Department' },
              { key: 'role', header: 'Role', render: (r: any) => <StatusBadge status={r.role} /> },
              { key: 'active', header: 'Status', render: () => <StatusBadge status="Active" /> },
            ]} />
          } />
          <Route path="/permissions" element={<PermissionsPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/activity-history" element={<ActivityHistoryPage />} />
          <Route path="/import-export" element={<BackupRestorePage />} />
          <Route path="/backup-restore" element={<BackupRestorePage />} />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}

import { useParams } from 'react-router-dom';
function ReportRouteWrapper() {
  const { reportKey } = useParams();
  return <ReportViewPage reportKey={reportKey ?? 'sales'} />;
}
