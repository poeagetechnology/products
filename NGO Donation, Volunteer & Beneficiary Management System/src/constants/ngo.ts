export const BRAND = {
  fullName: 'Poeage NGO Donation, Volunteer & Beneficiary Management System',
  shortName: 'Poeage NGO Manager',
  companyName: 'Poeage',
  website: 'https://poeagetechnology.com',
  logoUrl: '/logo.png',
  tagline: 'Where Innovation Meets Excellence',
  creditPrefix: 'Crafted By ',
  creditGradient:
    'linear-gradient(90deg, #0005FB 0%, #0025E9 35%, #0074C2 72%, #008DB7 100%)',
} as const;

export const TN_DISTRICTS = [
  'Coimbatore',
  'Erode',
  'Gobichettipalayam',
  'Tiruppur',
  'Salem',
  'Chennai',
  'Madurai',
  'Theni',
  'Namakkal',
  'Karur',
  'Tiruchirappalli',
  'Dindigul',
  'Tirunelveli',
  'Dharmapuri',
  'Krishnagiri',
] as const;

export const FINANCIAL_YEARS = ['FY 2024-25', 'FY 2025-26', 'FY 2026-27'] as const;

export const DONOR_CATEGORIES = [
  'Individual',
  'Corporate',
  'Foundation',
  'Charitable Trust',
  'Community Group',
  'Government Institution',
  'Anonymous Donor',
  'International Donor',
  'Other',
] as const;

export const PAYMENT_METHODS = [
  'Cash',
  'UPI',
  'Bank Transfer',
  'NEFT',
  'RTGS',
  'IMPS',
  'Cheque',
  'Demand Draft',
  'Other',
] as const;

export const DONATION_TYPES = [
  'General Donation',
  'Campaign Donation',
  'Program-Specific Donation',
  'Restricted Donation',
  'Recurring Donation',
  'Corporate Donation',
  'Sponsorship Donation',
  'Anonymous Donation',
  'In-Kind Donation',
] as const;

export const CAMPAIGN_CATEGORIES = [
  'Education',
  'Healthcare',
  'Hunger Relief',
  'Disaster Relief',
  'Women Empowerment',
  'Child Welfare',
  'Elderly Care',
  'Environmental Protection',
  'Rural Development',
  'Livelihood Development',
  'Disability Support',
  'Animal Welfare',
  'Community Development',
] as const;

export const BENEFICIARY_CATEGORIES = [
  'Children',
  'Students',
  'Women',
  'Senior Citizens',
  'Persons with Disabilities',
  'Low-Income Families',
  'Unemployed Youth',
  'Patients Requiring Assistance',
  'Disaster-Affected Families',
  'Rural Communities',
  'Other Vulnerable Groups',
] as const;

export const VOLUNTEER_CATEGORIES = [
  'Student Volunteer',
  'Professional Volunteer',
  'Corporate Volunteer',
  'Community Volunteer',
  'Remote Volunteer',
  'Event Volunteer',
  'Skilled Volunteer',
] as const;

export const PROGRAM_CATEGORIES = [
  'Education Development',
  'Healthcare',
  'Hunger Relief',
  'Women Empowerment',
  'Rural Development',
  'Environmental Protection',
  'Elderly Welfare',
  'Disability Inclusion',
  'Youth Development',
  'Skill Development',
  'Disaster Response',
] as const;

export const EXPENSE_CATEGORIES = [
  'Beneficiary Assistance',
  'Program Activities',
  'Salaries',
  'Volunteer Support',
  'Travel',
  'Training',
  'Procurement',
  'Rent',
  'Utilities',
  'Administration',
  'Fundraising',
  'Emergency Relief',
] as const;

export const ROLES = [
  { id: 'super_admin', label: 'Super Administrator', scope: 'Full System Access' },
  { id: 'executive_director', label: 'Executive Director', scope: 'Executive & Approvals' },
  { id: 'trustee', label: 'Trustee', scope: 'Governance & Read/Review' },
  { id: 'program_manager', label: 'Program Manager', scope: 'Programs, Projects, Impact' },
  { id: 'fundraising_manager', label: 'Fundraising Manager', scope: 'Donors, Donations, Campaigns' },
  { id: 'finance_manager', label: 'Finance Manager', scope: 'Funds, Budgets, Expenses, Accounting' },
  { id: 'accountant', label: 'Accountant', scope: 'Accounting, Ledger, Statements' },
  { id: 'volunteer_coordinator', label: 'Volunteer Coordinator', scope: 'Volunteers, Shifts, Training' },
  { id: 'field_officer', label: 'Field Officer', scope: 'Field Visits & Distribution' },
  { id: 'case_manager', label: 'Case Manager', scope: 'Beneficiaries, Applications, Cases' },
  { id: 'csr_manager', label: 'CSR Manager', scope: 'CSR Partners & Projects' },
  { id: 'grant_manager', label: 'Grant Manager', scope: 'Grants & Utilization' },
  { id: 'inventory_manager', label: 'Inventory Manager', scope: 'Warehouses, Stock, Procurement' },
  { id: 'compliance_officer', label: 'Compliance Officer', scope: 'Compliance & Documents' },
  { id: 'me_officer', label: 'Monitoring & Evaluation Officer', scope: 'Impact, Surveys, Stories' },
  { id: 'donor_demo', label: 'Donor Demo User', scope: 'Simulated Donor Portal' },
  { id: 'volunteer_demo', label: 'Volunteer Demo User', scope: 'Simulated Volunteer Portal' },
] as const;
