export const USER_ROLES = [
  'Super Administrator',
  'Travel Agency Owner',
  'Branch Manager',
  'Sales Manager',
  'Travel Consultant',
  'Sales Executive',
  'Reservation Executive',
  'Tour Operations Manager',
  'Tour Coordinator',
  'Visa Documentation Executive',
  'Supplier Coordinator',
  'Accountant',
  'HR Manager',
] as const;

export type UserRole = (typeof USER_ROLES)[number];

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'archive'
  | 'restore'
  | 'approve'
  | 'export'
  | 'manageSettings';

export const ROLE_PERMISSIONS: Record<UserRole, Record<PermissionAction, boolean>> = {
  'Super Administrator': { view: true, create: true, edit: true, archive: true, restore: true, approve: true, export: true, manageSettings: true },
  'Travel Agency Owner': { view: true, create: true, edit: true, archive: true, restore: true, approve: true, export: true, manageSettings: true },
  'Branch Manager': { view: true, create: true, edit: true, archive: true, restore: true, approve: true, export: true, manageSettings: false },
  'Sales Manager': { view: true, create: true, edit: true, archive: true, restore: false, approve: true, export: true, manageSettings: false },
  'Travel Consultant': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: true, manageSettings: false },
  'Sales Executive': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: false, manageSettings: false },
  'Reservation Executive': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: true, manageSettings: false },
  'Tour Operations Manager': { view: true, create: true, edit: true, archive: true, restore: false, approve: true, export: true, manageSettings: false },
  'Tour Coordinator': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: false, manageSettings: false },
  'Visa Documentation Executive': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: true, manageSettings: false },
  'Supplier Coordinator': { view: true, create: true, edit: true, archive: false, restore: false, approve: false, export: true, manageSettings: false },
  'Accountant': { view: true, create: true, edit: true, archive: false, restore: false, approve: true, export: true, manageSettings: false },
  'HR Manager': { view: true, create: true, edit: true, archive: true, restore: false, approve: true, export: true, manageSettings: false },
};

export const PIPELINE_STAGES = [
  'New Lead',
  'Contacted',
  'Qualified',
  'Requirements Collected',
  'Itinerary Preparing',
  'Quotation Ready',
  'Quotation Sent — Demo',
  'Negotiation',
  'Booking Confirmed',
  'Lost',
] as const;

export type PipelineStage = (typeof PIPELINE_STAGES)[number];

export const TRAVEL_CATEGORIES = [
  'Domestic Tour',
  'International Tour',
  'Pilgrimage Tour',
  'Honeymoon',
  'Family Holiday',
  'Group Tour',
  'Corporate Tour',
  'Educational Tour',
  'Adventure Tour',
  'Customized Holiday',
] as const;

export type TravelCategory = (typeof TRAVEL_CATEGORIES)[number];

export const LEAD_SOURCES = [
  'Walk-in',
  'Website Enquiry — Demo',
  'Phone Enquiry — Demo',
  'WhatsApp Enquiry — Demo',
  'Social Media — Demo',
  'Customer Referral',
  'Corporate Client',
  'Travel Agent',
] as const;

export type LeadSource = (typeof LEAD_SOURCES)[number];

export const PRIORITIES = ['Low', 'Normal', 'High'] as const;
export type Priority = (typeof PRIORITIES)[number];

export const CUSTOMER_CATEGORIES = [
  'Individual',
  'Family',
  'Couple',
  'Repeat Traveler',
  'Corporate Client',
  'Group Organizer',
  'Travel Agent',
] as const;

export type CustomerCategory = (typeof CUSTOMER_CATEGORIES)[number];

export const ENQUIRY_STATUSES = [
  'Open',
  'Requirements Pending',
  'Requirements Collected',
  'Planning',
  'Quotation Preparing',
  'Quotation Ready',
  'Converted',
  'Closed',
] as const;

export const FOLLOW_UP_CATEGORIES = [
  'Phone Discussion — Demo',
  'WhatsApp Discussion — Demo',
  'Email Discussion — Demo',
  'Office Visit',
  'Customer Callback',
  'Quotation Review',
  'Booking Payment Follow-up',
] as const;

export const FOLLOW_UP_STATUSES = [
  'Scheduled',
  'Due',
  'Overdue',
  'Contact Attempt Recorded',
  'Completed',
  'Rescheduled',
  'Cancelled',
] as const;

export const COST_CATEGORIES = [
  'Accommodation',
  'Transportation',
  'Flight Records',
  'Train Records',
  'Bus Records',
  'Sightseeing',
  'Meals',
  'Tour Guide',
  'Entry Tickets',
  'Visa Administration Fees',
  'Travel Insurance Administration',
  'Supplier Service Charges',
  'Event Arrangements',
  'Miscellaneous Expenses',
] as const;

export const COST_BASES = [
  'Per Person',
  'Per Adult',
  'Per Child',
  'Per Room',
  'Per Night',
  'Per Vehicle',
  'Per Day',
  'Per Group',
  'Fixed Total',
] as const;

export const QUOTATION_STATUSES = [
  'Draft',
  'Approval Required',
  'Approved',
  'Shared — Demo',
  'Revision Requested',
  'Accepted — Demo',
  'Declined — Demo',
  'Expired',
  'Converted to Booking',
] as const;

export const BOOKING_STATUSES = [
  'Draft',
  'Pending Deposit',
  'Tentative',
  'Confirmed',
  'Arrangements in Progress',
  'Ready for Departure',
  'Tour in Progress',
  'Completed',
  'Cancelled',
] as const;

export const DEPARTURE_STATUSES = [
  'Planning',
  'Open for Booking — Demo',
  'Tentative',
  'Confirmed',
  'Fully Booked',
  'Preparing',
  'Departed',
  'Completed',
  'Cancelled',
] as const;

export const SUPPLIER_CATEGORIES = [
  'Hotels',
  'Resorts',
  'Transport Operators',
  'Destination Management Companies',
  'Tour Guides',
  'Flight Agents',
  'Train and Bus Agents',
  'Restaurant Partners',
  'Activity Providers',
  'Event Organizers',
  'Travel Insurance Administration Partners',
] as const;

export const PAYMENT_METHODS = [
  'Cash — Demo',
  'UPI — Simulated',
  'Card — Simulated',
  'Bank Transfer — Simulated',
  'Customer Advance',
  'Corporate Credit',
] as const;

export const VEHICLE_CATEGORIES = [
  'Sedan',
  'SUV',
  'Innova-Type MPV',
  'Premium MPV',
  'Tempo Traveller',
  'Luxury Van',
  'Mini Coach',
  'Standard Tour Bus',
  'Large Group Coach',
] as const;

export const EXPENSE_CATEGORIES = [
  'Office Rent',
  'Employee Salaries',
  'Marketing',
  'Office Supplies',
  'Communication',
  'Tour Coordination',
  'Guide Expenses',
  'Travel Operations',
  'Transportation',
  'Events',
  'Administrative Expenses',
] as const;

export const DEPARTMENTS = [
  'Sales',
  'Reservations',
  'Tour Operations',
  'Documentation',
  'Supplier Coordination',
  'Accounts',
  'Marketing',
  'Administration',
] as const;

export const DOCUMENT_CATEGORIES = [
  'Passport Status Placeholder',
  'Visa Status Placeholder',
  'Travel Insurance Record Placeholder',
  'Traveler Declaration Placeholder',
  'Hotel Voucher',
  'Transport Voucher',
  'Itinerary Document',
  'Booking Summary',
] as const;

export const DOCUMENT_STATUSES = [
  'Not Recorded',
  'Pending',
  'Received — Demo',
  'Under Administrative Review',
  'Reviewed — Demo',
  'Additional Information Recorded',
  'Completed',
  'Not Applicable',
] as const;

export const FEEDBACK_CATEGORIES = [
  'Booking Experience',
  'Consultant Service',
  'Itinerary Organization',
  'Accommodation',
  'Transportation',
  'Tour Coordination',
  'Value for Money',
  'Overall Experience',
] as const;

export const LOST_LEAD_REASONS = [
  'Budget Mismatch',
  'Dates Changed / Postponed',
  'Booked with Another Agency',
  'No Response After Follow-ups',
  'Destination Changed',
  'Trip Cancelled',
  'Custom Requirement Unavailable',
] as const;

export const EXCHANGE_RATES_DEFAULT: Record<string, number> = {
  INR: 1,
  USD: 84,
  EUR: 91,
  AED: 22.85,
  SGD: 62.5,
  THB: 2.4,
  MYR: 18.8,
  CHF: 95.2,
};
