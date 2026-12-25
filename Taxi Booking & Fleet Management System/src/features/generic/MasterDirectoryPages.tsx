import { Link } from 'react-router-dom';
import { EntityCrudPage } from '@/features/generic/EntityCrudPage';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { formatDate, formatDateTime, formatDuration, formatINR, formatKm } from '@/utils/format';

export const CustomersPage = () => (
  <EntityCrudPage
    title="Customer Directory"
    subtitle="Fictional customer accounts, categories, and repeat travel records."
    tableName="customers"
    refKey="customer"
    refPrefix="CUS"
    refIncludeYear={false}
    branchScoped
    allowArchive
    exportName="poeage-customers"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Customer ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'name', header: 'Customer Name' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'contact', header: 'Contact (Demo)', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.contact}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'preferredLanguage', header: 'Language' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'name', label: 'Customer Name', type: 'text', required: true },
      { key: 'contact', label: 'Masked Contact', type: 'text', required: true, defaultValue: '+91 98XXX XXXXX' },
      { key: 'email', label: 'Demo Email', type: 'text', defaultValue: 'demo@example.com' },
      { key: 'city', label: 'City', type: 'text', required: true, defaultValue: 'Erode' },
      { key: 'district', label: 'District', type: 'text', defaultValue: 'Erode' },
      { key: 'state', label: 'State', type: 'text', defaultValue: 'Tamil Nadu' },
      { key: 'preferredLanguage', label: 'Preferred Language', type: 'select', options: ['Tamil', 'English', 'Tamil / English'] },
      { key: 'category', label: 'Customer Category', type: 'select', options: ['Individual', 'Family', 'Repeat Customer', 'Corporate Customer', 'Travel Agent', 'Hotel Partner', 'Group Travel Organizer'] },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Archived'] },
    ]}
  />
);

export const EnquiriesPage = () => (
  <EntityCrudPage
    title="Customer Enquiries"
    subtitle="Booking leads, follow-up queue, and enquiry conversion pipeline (Demo)."
    tableName="enquiries"
    refKey="enquiry"
    refPrefix="ENQ"
    branchScoped
    exportName="poeage-enquiries"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Enquiry Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'customerName', header: 'Customer' },
      { id: 'route', header: 'Route', cell: ({ row }: any) => `${row.original.pickupCity} → ${row.original.dropCity}` },
      { accessorKey: 'travelDate', header: 'Travel Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.travelDate)}</span> },
      { accessorKey: 'passengers', header: 'Pax' },
      { accessorKey: 'budgetPaise', header: 'Budget', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.budgetPaise ?? 0)}</span> },
      { accessorKey: 'source', header: 'Source' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'customerName', label: 'Customer Name', type: 'text', required: true },
      { key: 'contact', label: 'Masked Contact', type: 'text', defaultValue: '+91 98XXX XXXXX' },
      { key: 'pickupCity', label: 'Pickup City', type: 'text', required: true, defaultValue: 'Erode' },
      { key: 'dropCity', label: 'Drop City', type: 'text', required: true, defaultValue: 'Chennai' },
      { key: 'travelDate', label: 'Travel Date', type: 'date', required: true },
      { key: 'passengers', label: 'Passengers', type: 'number', defaultValue: 4 },
      { key: 'budgetPaise', label: 'Approx. Budget (₹)', type: 'number', isPaise: true, defaultValue: 4500 },
      { key: 'source', label: 'Lead Source', type: 'select', options: ['Walk-in', 'Phone Enquiry — Demo', 'WhatsApp Enquiry — Demo', 'Website Enquiry — Demo', 'Existing Customer', 'Corporate Client', 'Referral', 'Travel Agent'] },
      { key: 'followUpDate', label: 'Follow-up Date', type: 'date' },
      { key: 'status', label: 'Status', type: 'select', options: ['New', 'Contacted', 'Fare Estimate Prepared', 'Awaiting Confirmation', 'Converted to Booking', 'Lost', 'Closed'] },
    ]}
  />
);

export const CorporatePage = () => (
  <EntityCrudPage
    title="Corporate Customers & Contracts"
    subtitle="B2B transportation accounts, credit limits, and billing cycles (Demo)."
    tableName="corporateAccounts"
    refKey="corporate"
    refPrefix="CORP"
    refIncludeYear={false}
    branchScoped
    exportName="poeage-corporate-accounts"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Account Code', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'companyName', header: 'Company Name' },
      { accessorKey: 'contactPerson', header: 'Contact Person' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'billingCycle', header: 'Billing Cycle' },
      { accessorKey: 'creditLimitPaise', header: 'Credit Limit', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.creditLimitPaise)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'companyName', label: 'Company Name', type: 'text', required: true },
      { key: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
      { key: 'contact', label: 'Masked Contact', type: 'text', defaultValue: '+91 96XXX XXXXX' },
      { key: 'email', label: 'Demo Email', type: 'text', defaultValue: 'corp@example.com' },
      { key: 'city', label: 'City', type: 'text', defaultValue: 'Erode' },
      { key: 'accountManager', label: 'Account Manager', type: 'text', defaultValue: 'Karthik Rajendran' },
      { key: 'creditLimitPaise', label: 'Credit Limit (₹)', type: 'number', isPaise: true, defaultValue: 250000 },
      { key: 'billingCycle', label: 'Billing Cycle', type: 'select', options: ['Monthly', 'Fortnightly', 'Per-Trip'] },
      { key: 'paymentTermsDays', label: 'Payment Terms (Days)', type: 'number', defaultValue: 30 },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Suspended', 'Archived'] },
    ]}
  />
);

export const DriversPage = () => (
  <EntityCrudPage
    title="Driver Directory"
    subtitle="Fictional company employees, contract drivers, and vendor-attached drivers."
    tableName="drivers"
    refKey="driver"
    refPrefix="DRV"
    refIncludeYear={false}
    branchScoped
    exportName="poeage-drivers"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Driver ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'name', header: 'Driver Name' },
      { accessorKey: 'employmentType', header: 'Employment' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'shift', header: 'Shift' },
      { accessorKey: 'ratingAvg', header: 'Rating (Demo)', cell: ({ row }) => <span className="tabular-nums text-[#D97706] font-medium">★ {row.original.ratingAvg ?? 4.5}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'name', label: 'Driver Name', type: 'text', required: true },
      { key: 'contact', label: 'Masked Contact', type: 'text', defaultValue: '+91 94XXX XXXXX' },
      { key: 'email', label: 'Demo Email', type: 'text', defaultValue: 'driver@example.com' },
      { key: 'city', label: 'City', type: 'text', required: true, defaultValue: 'Erode' },
      { key: 'employmentType', label: 'Employment Type', type: 'select', options: ['Company Employee', 'Contract Driver', 'Independent Partner', 'Vendor Driver'] },
      { key: 'shift', label: 'Shift', type: 'select', options: ['Morning', 'Evening', 'Night', 'Flexible'] },
      { key: 'experienceDescription', label: 'Experience Summary', type: 'text', defaultValue: '5 years driving experience (Demo)' },
      { key: 'paymentModel', label: 'Payment Model', type: 'select', options: ['fixed_trip', 'per_km', 'percentage', 'daily_allowance', 'salaried_incentive'] },
      { key: 'paymentRatePaise', label: 'Rate (₹)', type: 'number', isPaise: true, defaultValue: 300 },
      { key: 'status', label: 'Status', type: 'select', options: ['Available', 'Reserved', 'Assigned', 'On Trip', 'Off Duty', 'On Leave', 'Inactive'] },
    ]}
  />
);

export const VehiclesPage = () => (
  <EntityCrudPage
    title="Vehicle Directory"
    subtitle="Complete fleet register with fictional identifiers, ownership types, and odometer readings."
    tableName="vehicles"
    refKey="vehicle"
    refPrefix="VEH"
    refIncludeYear={false}
    branchScoped
    exportName="poeage-vehicles"
    columns={[
      { accessorKey: 'fleetId', header: 'Fleet ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.fleetId}</span> },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle Identifier', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.vehicleIdentifier}</span> },
      { id: 'model', header: 'Make & Model', cell: ({ row }: any) => `${row.original.make} ${row.original.model} (${row.original.year})` },
      { accessorKey: 'ownershipType', header: 'Ownership' },
      { accessorKey: 'seatingCapacity', header: 'Seats' },
      { accessorKey: 'fuelType', header: 'Fuel' },
      { accessorKey: 'currentOdometerKm', header: 'Odometer', cell: ({ row }) => <span className="tabular-nums">{formatKm(row.original.currentOdometerKm)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'fleetId', label: 'Fleet ID', type: 'text', required: true, defaultValue: 'POEAGE-FL-NEW' },
      { key: 'vehicleIdentifier', label: 'Fictional Identifier', type: 'text', required: true, defaultValue: 'TN-33-DM-9901' },
      { key: 'make', label: 'Make', type: 'text', required: true, defaultValue: 'Maruti' },
      { key: 'model', label: 'Model', type: 'text', required: true, defaultValue: 'Dzire' },
      { key: 'year', label: 'Year', type: 'number', defaultValue: 2024 },
      { key: 'seatingCapacity', label: 'Seating Capacity', type: 'number', defaultValue: 4 },
      { key: 'fuelType', label: 'Fuel Type', type: 'select', options: ['Diesel', 'Petrol', 'CNG', 'Electric', 'Hybrid'] },
      { key: 'ownershipType', label: 'Ownership Type', type: 'select', options: ['Company Owned', 'Leased Vehicle', 'Contracted Vehicle', 'Vendor Vehicle'] },
      { key: 'currentOdometerKm', label: 'Current Odometer (km)', type: 'number', defaultValue: 15000 },
      { key: 'status', label: 'Status', type: 'select', options: ['Available', 'Reserved', 'Assigned', 'On Trip', 'Maintenance', 'Inactive'] },
    ]}
  />
);

export const VehicleCategoriesPage = () => (
  <EntityCrudPage
    title="Vehicle Categories"
    subtitle="Configured fleet classes with illustrative seating capacities and base rates (Demo)."
    tableName="vehicleCategories"
    allowArchive={false}
    exportName="poeage-vehicle-categories"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Category' },
      { accessorKey: 'description', header: 'Example Vehicle' },
      { accessorKey: 'seatingCapacity', header: 'Seats' },
      { accessorKey: 'defaultOneWayRatePaise', header: 'One-Way / km', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.defaultOneWayRatePaise)}</span> },
      { accessorKey: 'defaultRoundTripRatePaise', header: 'Round Trip / km', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.defaultRoundTripRatePaise)}</span> },
      { accessorKey: 'driverAllowancePerDayPaise', header: 'Driver Allowance', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.driverAllowancePerDayPaise)}</span> },
    ]}
    fields={[
      { key: 'code', label: 'Category Code', type: 'text', required: true },
      { key: 'name', label: 'Display Name', type: 'text', required: true },
      { key: 'description', label: 'Example Vehicle', type: 'text' },
      { key: 'seatingCapacity', label: 'Seating Capacity', type: 'number', defaultValue: 4 },
      { key: 'defaultOneWayRatePaise', label: 'One-Way Rate (₹/km)', type: 'number', isPaise: true, defaultValue: 14 },
      { key: 'defaultRoundTripRatePaise', label: 'Round Trip Rate (₹/km)', type: 'number', isPaise: true, defaultValue: 13 },
      { key: 'driverAllowancePerDayPaise', label: 'Driver Allowance (₹/day)', type: 'number', isPaise: true, defaultValue: 400 },
      { key: 'minDailyKm', label: 'Min Daily Km', type: 'number', defaultValue: 250 },
    ]}
  />
);

export const VendorsPage = () => (
  <EntityCrudPage
    title="Vendor Directory"
    subtitle="Partnered fleet operators, contract models, and supplier terms (Demo)."
    tableName="vendors"
    refKey="vendor"
    refPrefix="VND"
    refIncludeYear={false}
    exportName="poeage-vendors"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Vendor ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'companyName', header: 'Company Name' },
      { accessorKey: 'contactPerson', header: 'Contact Person' },
      { accessorKey: 'city', header: 'City' },
      { accessorKey: 'settlementModel', header: 'Settlement Model' },
      { accessorKey: 'commissionPercent', header: 'Commission %', cell: ({ row }) => <span className="tabular-nums">{row.original.commissionPercent}%</span> },
      { accessorKey: 'paymentTermsDays', header: 'Terms (Days)' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'companyName', label: 'Company Name', type: 'text', required: true },
      { key: 'contactPerson', label: 'Contact Person', type: 'text', required: true },
      { key: 'contact', label: 'Masked Contact', type: 'text', defaultValue: '+91 97XXX XXXXX' },
      { key: 'email', label: 'Demo Email', type: 'text', defaultValue: 'vendor@example.com' },
      { key: 'city', label: 'City', type: 'text', defaultValue: 'Coimbatore' },
      { key: 'settlementModel', label: 'Settlement Model', type: 'select', options: ['fixed', 'per_km', 'percentage', 'fixed_plus_extras'] },
      { key: 'commissionPercent', label: 'Commission (%)', type: 'number', defaultValue: 12 },
      { key: 'paymentTermsDays', label: 'Payment Terms (Days)', type: 'number', defaultValue: 15 },
      { key: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive', 'Archived'] },
    ]}
  />
);

export const ServiceTypesPage = () => (
  <EntityCrudPage
    title="Service Types"
    subtitle="Configurable taxi service categories with distinct fare calculation methods."
    tableName="serviceTypes"
    exportName="poeage-service-types"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Service Name' },
      { accessorKey: 'fareMethod', header: 'Fare Method' },
      { accessorKey: 'minChargePaise', header: 'Min Charge', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.minChargePaise)}</span> },
      { accessorKey: 'includedKm', header: 'Included Km' },
      { accessorKey: 'cancellationFeePercent', header: 'Cancel Fee %' },
      { accessorKey: 'active', header: 'Active', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Code', type: 'text', required: true },
      { key: 'name', label: 'Service Name', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text' },
      { key: 'fareMethod', label: 'Fare Method', type: 'select', options: ['distance_based', 'round_trip_daily', 'hourly_package', 'fixed_route', 'multi_city', 'corporate_contract'] },
      { key: 'minChargePaise', label: 'Minimum Charge (₹)', type: 'number', isPaise: true, defaultValue: 1500 },
      { key: 'includedKm', label: 'Included Km', type: 'number', defaultValue: 100 },
      { key: 'cancellationFeePercent', label: 'Cancellation Fee %', type: 'number', defaultValue: 15 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const ServiceLocationsPage = () => (
  <EntityCrudPage
    title="Service Locations"
    subtitle="Demonstration coverage master across Tamil Nadu cities, airports, railway junctions, and interstate hubs."
    tableName="serviceLocations"
    exportName="poeage-locations"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.code}</span> },
      { accessorKey: 'city', header: 'City / Hub' },
      { accessorKey: 'district', header: 'District' },
      { accessorKey: 'state', header: 'State' },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'pickupEnabled', header: 'Pickup', cell: ({ row }) => (row.original.pickupEnabled ? 'Yes' : 'No') },
      { accessorKey: 'dropEnabled', header: 'Drop', cell: ({ row }) => (row.original.dropEnabled ? 'Yes' : 'No') },
      { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Location Code', type: 'text', required: true },
      { key: 'city', label: 'City / Location', type: 'text', required: true },
      { key: 'district', label: 'District', type: 'text', required: true },
      { key: 'state', label: 'State', type: 'text', defaultValue: 'Tamil Nadu' },
      { key: 'category', label: 'Category', type: 'select', options: ['City', 'Airport', 'Railway Station', 'Tourist Spot', 'Interstate'] },
      { key: 'pickupEnabled', label: 'Pickup Enabled', type: 'checkbox', defaultValue: true },
      { key: 'dropEnabled', label: 'Drop Enabled', type: 'checkbox', defaultValue: true },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const RoutesPage = () => (
  <EntityCrudPage
    title="Route Master"
    subtitle="Static fictional distances, durations, tolls, and permit estimates (no live maps API)."
    tableName="routes"
    exportName="poeage-routes"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.code}</span> },
      { accessorKey: 'origin', header: 'Pickup City' },
      { accessorKey: 'destination', header: 'Drop City' },
      { accessorKey: 'distanceKm', header: 'Distance', cell: ({ row }) => <span className="tabular-nums">{formatKm(row.original.distanceKm)}</span> },
      { accessorKey: 'estimatedDurationMinutes', header: 'Est. Duration', cell: ({ row }) => formatDuration(row.original.estimatedDurationMinutes) },
      { accessorKey: 'tollEstimatePaise', header: 'Toll Est.', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.tollEstimatePaise)}</span> },
      { accessorKey: 'permitEstimatePaise', header: 'Permit Est.', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.permitEstimatePaise)}</span> },
      { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Route Code', type: 'text', required: true },
      { key: 'origin', label: 'Origin City', type: 'text', required: true },
      { key: 'destination', label: 'Destination City', type: 'text', required: true },
      { key: 'distanceKm', label: 'Distance (km)', type: 'number', required: true },
      { key: 'estimatedDurationMinutes', label: 'Duration (minutes)', type: 'number', defaultValue: 180 },
      { key: 'tollEstimatePaise', label: 'Toll Estimate (₹)', type: 'number', isPaise: true, defaultValue: 0 },
      { key: 'permitEstimatePaise', label: 'Permit Estimate (₹)', type: 'number', isPaise: true, defaultValue: 0 },
      { key: 'allowReverse', label: 'Allow Reverse Route', type: 'checkbox', defaultValue: true },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const TariffsPage = () => (
  <EntityCrudPage
    title="Tariff Management"
    subtitle="Configured per-kilometer rates, minimum billable distances, and allowances (Demo)."
    tableName="tariffs"
    exportName="poeage-tariffs"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Tariff Name' },
      { accessorKey: 'pricingMethod', header: 'Method' },
      { accessorKey: 'perKmRatePaise', header: 'Rate / km', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.perKmRatePaise)}</span> },
      { accessorKey: 'minBillableKm', header: 'Min Km' },
      { accessorKey: 'driverAllowancePaise', header: 'Allowance', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.driverAllowancePaise)}</span> },
      { accessorKey: 'taxRatePercent', header: 'Tax %' },
      { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Tariff Code', type: 'text', required: true },
      { key: 'name', label: 'Tariff Name', type: 'text', required: true },
      { key: 'pricingMethod', label: 'Method', type: 'select', options: ['distance_based', 'round_trip_daily', 'hourly_package', 'fixed_route', 'multi_city', 'corporate_contract'] },
      { key: 'perKmRatePaise', label: 'Per-Km Rate (₹)', type: 'number', isPaise: true, defaultValue: 14 },
      { key: 'minBillableKm', label: 'Min Billable Km', type: 'number', defaultValue: 130 },
      { key: 'driverAllowancePaise', label: 'Driver Allowance (₹)', type: 'number', isPaise: true, defaultValue: 400 },
      { key: 'taxRatePercent', label: 'Tax Rate (%)', type: 'number', defaultValue: 5 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const AdditionalChargesPage = () => (
  <EntityCrudPage
    title="Additional Charges"
    subtitle="Configurable rules for tolls, parking, permits, night charges, and waiting fees."
    tableName="additionalCharges"
    exportName="poeage-additional-charges"
    columns={[
      { accessorKey: 'code', header: 'Code', cell: ({ row }) => <span className="font-semibold text-primary">{row.original.code}</span> },
      { accessorKey: 'name', header: 'Charge Description' },
      { accessorKey: 'basis', header: 'Basis' },
      { accessorKey: 'amountPaise', header: 'Default Amount', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.amountPaise)}</span> },
      { accessorKey: 'requiresApproval', header: 'Approval Req.', cell: ({ row }) => (row.original.requiresApproval ? 'Yes' : 'No') },
      { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Code', type: 'text', required: true },
      { key: 'name', label: 'Name', type: 'text', required: true },
      { key: 'basis', label: 'Basis', type: 'select', options: ['fixed', 'per_km', 'per_hour', 'per_day', 'percentage'] },
      { key: 'amountPaise', label: 'Amount (₹)', type: 'number', isPaise: true, defaultValue: 150 },
      { key: 'requiresApproval', label: 'Requires Approval', type: 'checkbox', defaultValue: false },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const CouponsPage = () => (
  <EntityCrudPage
    title="Discounts & Coupons"
    subtitle="Fictional promotional codes and discount caps validated inside the fare engine."
    tableName="coupons"
    exportName="poeage-coupons"
    columns={[
      { accessorKey: 'code', header: 'Coupon Code', cell: ({ row }) => <span className="font-bold text-primary">{row.original.code}</span> },
      { accessorKey: 'description', header: 'Description' },
      { accessorKey: 'discountType', header: 'Type' },
      { accessorKey: 'value', header: 'Value', cell: ({ row }) => row.original.discountType === 'percentage' ? `${row.original.value}%` : formatINR(row.original.value) },
      { accessorKey: 'minBookingValuePaise', header: 'Min Booking', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.minBookingValuePaise)}</span> },
      { id: 'usage', header: 'Usage', cell: ({ row }: any) => <span className="tabular-nums">{row.original.usedCount} / {row.original.usageLimit}</span> },
      { accessorKey: 'active', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.active ? 'Active' : 'Inactive'} /> },
    ]}
    fields={[
      { key: 'code', label: 'Coupon Code', type: 'text', required: true },
      { key: 'description', label: 'Description', type: 'text', required: true },
      { key: 'discountType', label: 'Discount Type', type: 'select', options: ['percentage', 'fixed'] },
      { key: 'value', label: 'Value (% or paise)', type: 'number', defaultValue: 10 },
      { key: 'maxDiscountPaise', label: 'Max Discount (₹)', type: 'number', isPaise: true, defaultValue: 500 },
      { key: 'minBookingValuePaise', label: 'Min Booking (₹)', type: 'number', isPaise: true, defaultValue: 2000 },
      { key: 'validFrom', label: 'Valid From', type: 'date' },
      { key: 'validTo', label: 'Valid To', type: 'date' },
      { key: 'usageLimit', label: 'Usage Limit', type: 'number', defaultValue: 500 },
      { key: 'active', label: 'Active', type: 'checkbox', defaultValue: true },
    ]}
  />
);

export const DocumentsPage = ({ entityType }: { entityType: 'driver' | 'vehicle' }) => (
  <EntityCrudPage
    title={entityType === 'driver' ? 'Driver Documents' : 'Vehicle Documents'}
    subtitle="Administrative renewal status tracking — fictional placeholders only, never actual ID scans."
    tableName="documents"
    refKey="document"
    refPrefix="DOC"
    refIncludeYear={false}
    branchScoped
    filterFn={(d: any) => d.entityType === entityType}
    beforeSave={(p) => ({ ...p, entityType })}
    exportName={`poeage-${entityType}-documents`}
    columns={[
      { accessorKey: 'referenceNumber', header: 'Doc ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'entityName', header: entityType === 'driver' ? 'Driver' : 'Vehicle' },
      { accessorKey: 'category', header: 'Document Category' },
      { accessorKey: 'fictionalRef', header: 'Fictional Ref', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{row.original.fictionalRef}</span> },
      { accessorKey: 'renewalDueDate', header: 'Renewal Due', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.renewalDueDate)}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'entityName', label: entityType === 'driver' ? 'Driver Name' : 'Vehicle Identifier', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'select', options: entityType === 'driver' ? ['Driving License Status Placeholder', 'Identity Documentation Placeholder', 'Employment Agreement Record', 'Vendor Agreement Record'] : ['Registration Status Placeholder', 'Insurance Status Placeholder', 'Permit Status Placeholder', 'Fitness Record Placeholder', 'Pollution Certificate Status Placeholder'] },
      { key: 'fictionalRef', label: 'Fictional Reference', type: 'text', defaultValue: 'DEMO-REF-001' },
      { key: 'dateRecorded', label: 'Date Recorded', type: 'date' },
      { key: 'renewalDueDate', label: 'Renewal Due Date', type: 'date', required: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Recorded — Demo', 'Approaching Renewal', 'Renewal Due', 'Pending Review', 'Archived'] },
    ]}
  />
);

export const MaintenancePage = () => (
  <EntityCrudPage
    title="Vehicle Maintenance"
    subtitle="Maintenance requests, service schedules, and assignment-blocking maintenance windows (Demo)."
    tableName="maintenanceRecords"
    refKey="maintenance"
    refPrefix="MNT"
    branchScoped
    exportName="poeage-maintenance"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.vehicleIdentifier}</span> },
      { accessorKey: 'category', header: 'Category' },
      { accessorKey: 'workshopName', header: 'Workshop' },
      { accessorKey: 'startDate', header: 'Start', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.startDate)}</span> },
      { accessorKey: 'expectedCompletionDate', header: 'Expected End', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.expectedCompletionDate)}</span> },
      { accessorKey: 'estimatedCostPaise', header: 'Est. Cost', cell: ({ row }) => <span className="tabular-nums">{formatINR(row.original.estimatedCostPaise)}</span> },
      { accessorKey: 'blockVehicle', header: 'Blocked?', cell: ({ row }) => row.original.blockVehicle ? 'Yes' : 'No' },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'vehicleIdentifier', label: 'Vehicle Identifier', type: 'text', required: true },
      { key: 'category', label: 'Category', type: 'select', options: ['Routine Service', 'Engine Service', 'Tyre Replacement', 'Brake Service', 'Electrical Work', 'Air Conditioning', 'Battery Replacement', 'General Repair', 'Administrative Inspection Record'] },
      { key: 'issueDescription', label: 'Description', type: 'text', required: true },
      { key: 'workshopName', label: 'Workshop (Demo)', type: 'text', defaultValue: 'Kongu Auto Care (Demo)' },
      { key: 'odometerKm', label: 'Odometer (km)', type: 'number', defaultValue: 45000 },
      { key: 'startDate', label: 'Start Date', type: 'date', required: true },
      { key: 'expectedCompletionDate', label: 'Expected Completion', type: 'date', required: true },
      { key: 'estimatedCostPaise', label: 'Estimated Cost (₹)', type: 'number', isPaise: true, defaultValue: 4500 },
      { key: 'blockVehicle', label: 'Block Vehicle Dispatch', type: 'checkbox', defaultValue: true },
      { key: 'status', label: 'Status', type: 'select', options: ['Requested', 'Scheduled', 'In Progress', 'Awaiting Parts', 'Completed', 'Closed', 'Cancelled'] },
    ]}
  />
);

export const FuelPage = () => (
  <EntityCrudPage
    title="Fuel Management"
    subtitle="Fuel logs, unit prices, odometer records, and full-tank efficiency tracking (Demo)."
    tableName="fuelRecords"
    refKey="fuel"
    refPrefix="FUEL"
    branchScoped
    defaultSortKey="fuelDate"
    exportName="poeage-fuel-records"
    columns={[
      { accessorKey: 'referenceNumber', header: 'Fuel ID', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle', cell: ({ row }) => <span className="tabular-nums font-medium">{row.original.vehicleIdentifier}</span> },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'fuelDate', header: 'Date', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.fuelDate)}</span> },
      { accessorKey: 'fuelType', header: 'Type' },
      { accessorKey: 'quantityLiters', header: 'Qty (L)', cell: ({ row }) => <span className="tabular-nums">{row.original.quantityLiters} L</span> },
      { accessorKey: 'totalAmountPaise', header: 'Total Cost', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.totalAmountPaise)}</span> },
      { accessorKey: 'odometerKm', header: 'Odometer', cell: ({ row }) => <span className="tabular-nums">{formatKm(row.original.odometerKm)}</span> },
      { accessorKey: 'fullTank', header: 'Full?', cell: ({ row }) => row.original.fullTank ? 'Yes' : 'Partial' },
    ]}
    fields={[
      { key: 'vehicleIdentifier', label: 'Vehicle Identifier', type: 'text', required: true },
      { key: 'driverName', label: 'Driver Name', type: 'text', required: true },
      { key: 'fuelDate', label: 'Fuel Date', type: 'date', required: true },
      { key: 'fuelType', label: 'Fuel Type', type: 'select', options: ['Diesel', 'Petrol', 'CNG', 'Electric'] },
      { key: 'quantityLiters', label: 'Quantity (Liters)', type: 'number', required: true, defaultValue: 35 },
      { key: 'unitPricePaise', label: 'Unit Price (₹/L)', type: 'number', isPaise: true, defaultValue: 94 },
      { key: 'odometerKm', label: 'Odometer (km)', type: 'number', defaultValue: 45000 },
      { key: 'fullTank', label: 'Full Tank Fill', type: 'checkbox', defaultValue: true },
      { key: 'stationPlaceholder', label: 'Fuel Station (Demo)', type: 'text', defaultValue: 'Highway Fuel Station (Demo)' },
    ]}
    beforeSave={(p) => ({
      ...p,
      totalAmountPaise: Math.round((Number(p.quantityLiters) || 0) * (Number(p.unitPricePaise) || 0)),
    })}
  />
);

export const AssignmentsPage = ({ vendorOnly = false }: { vendorOnly?: boolean }) => (
  <EntityCrudPage
    title={vendorOnly ? 'Vendor Trip Assignments' : 'Driver & Vehicle Assignments'}
    subtitle="Transactional assignment ledger linking bookings, drivers, vehicles, and partner vendors."
    tableName="assignments"
    branchScoped
    allowCreate={false}
    filterFn={vendorOnly ? (a: any) => !!a.vendorId : undefined}
    exportName={vendorOnly ? 'poeage-vendor-assignments' : 'poeage-assignments'}
    columns={[
      { accessorKey: 'referenceNumber', header: 'Assignment Ref', cell: ({ row }) => <span className="font-semibold text-primary tabular-nums">{row.original.referenceNumber}</span> },
      { accessorKey: 'bookingRef', header: 'Booking', cell: ({ row }) => <Link to={`/bookings/${row.original.bookingId}`} className="text-primary hover:underline tabular-nums">{row.original.bookingRef}</Link> },
      { id: 'route', header: 'Route', cell: ({ row }: any) => `${row.original.pickupCity} → ${row.original.dropCity}` },
      { accessorKey: 'driverName', header: 'Driver' },
      { accessorKey: 'vehicleIdentifier', header: 'Vehicle', cell: ({ row }) => <span className="tabular-nums">{row.original.vehicleIdentifier}</span> },
      ...(vendorOnly ? [{ accessorKey: 'vendorName', header: 'Vendor' }] : []),
      { accessorKey: 'startDateTime', header: 'Start', cell: ({ row }) => <span className="tabular-nums text-muted-foreground">{formatDateTime(row.original.startDateTime, 'dd MMM, hh:mm a')}</span> },
      { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    ]}
    fields={[
      { key: 'status', label: 'Status', type: 'select', options: ['Proposed', 'Assigned', 'Accepted — Demo', 'Reassignment Required', 'In Progress', 'Completed', 'Cancelled'] },
      { key: 'notes', label: 'Notes', type: 'text' },
    ]}
  />
);
