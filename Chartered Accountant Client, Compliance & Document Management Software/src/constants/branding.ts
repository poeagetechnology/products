export const BRANDING = {
  productName: 'Poeage Chartered Accountant Client, Compliance & Document Management Software',
  shortName: 'Poeage CA Practice Manager',
  company: 'Poeage',
  website: 'https://poeagetechnology.com',
  logoUrl: '/logo.png',
  tagline: 'Where Innovation Meets Excellence',
  version: '1.0.0',
  creditPrefix: 'Crafted By ',
  creditLinkText: 'Poeage',
  gradientCss: 'linear-gradient(90deg, #0005FB 0%, #0025E9 35%, #0074C2 72%, #008DB7 100%)',
} as const;

export const FINANCIAL_YEARS = ['2024-25', '2025-26', '2026-27'] as const;

export const ENTITY_TYPES = [
  'Individual',
  'Proprietorship',
  'Partnership Firm',
  'LLP',
  'Private Limited Company',
  'Public Limited Company',
  'HUF',
  'Trust',
  'Society',
  'NGO',
  'Other Entity',
] as const;

export type EntityType = (typeof ENTITY_TYPES)[number];

export const PAYMENT_METHODS = [
  'Cash',
  'UPI',
  'NEFT',
  'RTGS',
  'IMPS',
  'Cheque',
  'Bank Transfer',
  'Other',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const INDIAN_STATES = [
  'Tamil Nadu',
  'Kerala',
  'Karnataka',
  'Andhra Pradesh',
  'Telangana',
  'Maharashtra',
  'Gujarat',
  'Delhi',
  'West Bengal',
  'Rajasthan',
  'Uttar Pradesh',
  'Puducherry',
] as const;

export const DEMO_LOCATIONS = [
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
] as const;

export const DEPARTMENTS = [
  'GST',
  'Direct Tax',
  'Audit',
  'Corporate Compliance',
  'Accounts',
  'Administration',
  'Billing',
] as const;

export type Department = (typeof DEPARTMENTS)[number];

export const ROLE_IDS = [
  'super_admin',
  'managing_partner',
  'chartered_accountant',
  'audit_manager',
  'tax_manager',
  'senior_accountant',
  'junior_accountant',
  'article_assistant',
  'document_executive',
  'billing_executive',
  'client_demo_user',
] as const;

export type RoleId = (typeof ROLE_IDS)[number];

export const ROLE_LABELS: Record<RoleId, string> = {
  super_admin: 'Super Administrator',
  managing_partner: 'Managing Partner',
  chartered_accountant: 'Chartered Accountant',
  audit_manager: 'Audit Manager',
  tax_manager: 'Tax Manager',
  senior_accountant: 'Senior Accountant',
  junior_accountant: 'Junior Accountant',
  article_assistant: 'Article Assistant',
  document_executive: 'Document Executive',
  billing_executive: 'Billing Executive',
  client_demo_user: 'Client Demo User',
};

export const COMPLIANCE_CATEGORIES = [
  'GST',
  'Income Tax',
  'TDS/TCS',
  'ROC/MCA',
  'Audit',
  'Payroll',
  'Other',
] as const;

export type ComplianceCategory = (typeof COMPLIANCE_CATEGORIES)[number];

export const DOCUMENT_CATEGORIES = [
  'KYC',
  'Engagements',
  'GST',
  'Income Tax',
  'TDS',
  'Audit',
  'ROC',
  'Accounting',
  'Payroll',
  'Invoices',
  'Other Documents',
] as const;

export type DocumentCategory = (typeof DOCUMENT_CATEGORIES)[number];
