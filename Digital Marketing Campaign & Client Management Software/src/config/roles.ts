export type UserRoleId =
  | 'administrator'
  | 'agency_owner'
  | 'account_manager'
  | 'bd_executive'
  | 'strategist'
  | 'performance_marketer'
  | 'social_media_manager'
  | 'graphic_designer'
  | 'video_editor'
  | 'content_writer'
  | 'seo_executive'
  | 'finance_executive';

export interface RoleDefinition {
  id: UserRoleId;
  label: string;
  shortLabel: string;
  description: string;
  allowedGroups: string[];
  canApproveFinancials: boolean;
  canManageSettings: boolean;
  canManageTeam: boolean;
  canDeleteRecords: boolean;
  canCreateInvoices: boolean;
  canApproveCreatives: boolean;
}

const ALL_GROUPS = [
  'business_development',
  'client_campaign',
  'content_creative',
  'digital_advertising',
  'organic_marketing',
  'team_operations',
  'client_services',
  'finance',
  'business_intelligence',
  'system',
];

export const ROLES: RoleDefinition[] = [
  {
    id: 'administrator',
    label: 'Administrator',
    shortLabel: 'Admin',
    description: 'All modules, business configuration, approvals, permissions and data management.',
    allowedGroups: ALL_GROUPS,
    canApproveFinancials: true,
    canManageSettings: true,
    canManageTeam: true,
    canDeleteRecords: true,
    canCreateInvoices: true,
    canApproveCreatives: true,
  },
  {
    id: 'agency_owner',
    label: 'Agency Owner',
    shortLabel: 'Owner',
    description: 'Client portfolio, revenue, campaign performance, profitability and agency operations.',
    allowedGroups: ALL_GROUPS,
    canApproveFinancials: true,
    canManageSettings: true,
    canManageTeam: true,
    canDeleteRecords: false,
    canCreateInvoices: true,
    canApproveCreatives: true,
  },
  {
    id: 'account_manager',
    label: 'Account Manager',
    shortLabel: 'Acct Mgr',
    description: 'Client records, briefs, service agreements, approvals, reports and renewals.',
    allowedGroups: ['business_development', 'client_campaign', 'content_creative', 'client_services', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: true,
  },
  {
    id: 'bd_executive',
    label: 'Business Development Executive',
    shortLabel: 'BD Exec',
    description: 'Leads, sales pipeline, proposals and follow-ups.',
    allowedGroups: ['business_development', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'strategist',
    label: 'Digital Marketing Strategist',
    shortLabel: 'Strategist',
    description: 'Campaign plans, audience briefs, budgets and marketing objectives.',
    allowedGroups: ['client_campaign', 'content_creative', 'digital_advertising', 'organic_marketing', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: true,
  },
  {
    id: 'performance_marketer',
    label: 'Performance Marketer',
    shortLabel: 'Perf Mkt',
    description: 'Paid campaign records, advertising budgets, manually entered performance and experiments.',
    allowedGroups: ['client_campaign', 'digital_advertising', 'finance', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'social_media_manager',
    label: 'Social Media Manager',
    shortLabel: 'Social Mgr',
    description: 'Content planning, publishing schedule, platform performance and client deliverables.',
    allowedGroups: ['content_creative', 'organic_marketing', 'client_services', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: true,
  },
  {
    id: 'graphic_designer',
    label: 'Graphic Designer',
    shortLabel: 'Designer',
    description: 'Assigned design briefs, creative submissions and revision requests.',
    allowedGroups: ['content_creative', 'team_operations', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'video_editor',
    label: 'Video Editor',
    shortLabel: 'Video Ed',
    description: 'Assigned video production tasks, version submission and completion records.',
    allowedGroups: ['content_creative', 'team_operations', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'content_writer',
    label: 'Content Writer',
    shortLabel: 'Writer',
    description: 'Copywriting tasks, captions, content ideas and approval submissions.',
    allowedGroups: ['content_creative', 'organic_marketing', 'team_operations', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'seo_executive',
    label: 'SEO Executive',
    shortLabel: 'SEO Exec',
    description: 'SEO projects, keyword records and website analytics.',
    allowedGroups: ['organic_marketing', 'team_operations', 'business_intelligence', 'system'],
    canApproveFinancials: false,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: false,
    canApproveCreatives: false,
  },
  {
    id: 'finance_executive',
    label: 'Finance Executive',
    shortLabel: 'Finance',
    description: 'Invoices, payments, advertising expenditure, expenses and profitability.',
    allowedGroups: ['business_development', 'client_services', 'finance', 'business_intelligence', 'system'],
    canApproveFinancials: true,
    canManageSettings: false,
    canManageTeam: false,
    canDeleteRecords: false,
    canCreateInvoices: true,
    canApproveCreatives: false,
  },
];

export const getRole = (roleId: UserRoleId): RoleDefinition =>
  ROLES.find((r) => r.id === roleId) ?? ROLES[0];
