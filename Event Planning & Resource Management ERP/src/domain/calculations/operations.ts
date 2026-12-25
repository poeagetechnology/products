import { BRAND } from '@/config/brand';
import type { EventTask, ReadinessItem } from '@/types/erp';

export const DEFAULT_READINESS_CHECKLIST: ReadinessItem[] = [
  { key: 'venue_confirmed', label: 'Venue confirmed', weight: 15, completed: false, linkedModule: 'venue_reservations' },
  { key: 'client_approved', label: 'Client approval received', weight: 15, completed: false, linkedModule: 'contracts' },
  { key: 'budget_approved', label: 'Budget approved', weight: 12, completed: false, linkedModule: 'budgets' },
  { key: 'vendors_confirmed', label: 'Critical vendors confirmed', weight: 13, completed: false, linkedModule: 'vendor_bookings' },
  { key: 'equipment_allocated', label: 'Equipment allocated', weight: 12, completed: false, linkedModule: 'reservations' },
  { key: 'crew_assigned', label: 'Crew assigned', weight: 12, completed: false, linkedModule: 'crew_schedule' },
  { key: 'tech_setup_approved', label: 'Technical setup approved', weight: 11, completed: false, linkedModule: 'tasks' },
  { key: 'run_of_show_approved', label: 'Run of show approved', weight: 10, completed: false, linkedModule: 'run_of_show' },
];

export const PLANNING_PHASES = [
  'Discovery & Requirement Collection',
  'Concept & Proposal',
  'Client Confirmation',
  'Venue & Vendor Selection',
  'Detailed Planning',
  'Production Preparation',
  'Event Setup',
  'Event Execution',
  'Dismantling',
  'Post-Event Closure',
] as const;

export const SERVICE_CATEGORIES = [
  'Event planning',
  'Venue rental',
  'Stage production',
  'Audio equipment',
  'Lighting equipment',
  'LED displays',
  'Decoration',
  'Furniture',
  'Catering coordination',
  'Photography',
  'Videography',
  'Entertainment',
  'Staffing',
  'Transportation',
  'Branding and printing',
  'Miscellaneous services',
] as const;

export const EVENT_CATEGORIES = [
  'Corporate Conference',
  'Annual General Meeting',
  'Product Launch',
  'Trade Exhibition',
  'Business Networking Event',
  'Wedding',
  'Reception',
  'College Cultural Festival',
  'Music Concert',
  'Award Ceremony',
  'Sports Event',
  'Community Festival',
  'Private Celebration',
  'Promotional Roadshow',
  'Government or Institutional Event',
] as const;

export const EXPENSE_CATEGORIES = [
  'Venue',
  'Equipment Rental',
  'Catering',
  'Fuel',
  'Transportation',
  'Employee Allowance',
  'Freelancer Cost',
  'Printing',
  'Decoration',
  'Consumables',
  'Food for Crew',
  'Accommodation',
  'Maintenance',
  'Production Supplies',
  'Other Expenses',
] as const;

export const BUDGET_CATEGORIES = [
  'Venue',
  'Production',
  'Audio Equipment',
  'Lighting Equipment',
  'LED Displays',
  'Stage and Decoration',
  'Furniture',
  'Catering',
  'Photography and Videography',
  'Entertainment',
  'Crew',
  'Transportation',
  'Branding',
  'Permits and Administrative Expenses',
  'Contingency',
  'Miscellaneous',
] as const;

export const EQUIPMENT_CATEGORIES = [
  'Audio Systems',
  'Lighting Systems',
  'LED Video Walls',
  'Projectors and Screens',
  'Cameras',
  'Stage Equipment',
  'Generators',
  'Electrical Equipment',
  'Furniture',
  'Decoration Materials',
  'Registration Equipment',
  'Communication Equipment',
] as const;

export const VENDOR_CATEGORIES = [
  'Venue Providers',
  'Catering',
  'Audio Production',
  'Lighting Production',
  'LED Display Rental',
  'Stage Fabrication',
  'Decoration',
  'Furniture Rental',
  'Photography',
  'Videography',
  'Entertainment',
  'Security Staffing',
  'Event Staffing',
  'Transportation',
  'Printing and Branding',
  'Power and Generator Rental',
  'Technical Support',
] as const;

/** Calculate task completion % from subtasks or status */
export function calculateTaskProgress(task: Pick<EventTask, 'status' | 'subtasks' | 'progress'>): number {
  if (task.status === 'Completed') return 100;
  if (task.subtasks && task.subtasks.length > 0) {
    const done = task.subtasks.filter((s) => s.completed).length;
    return Math.round((done / task.subtasks.length) * 100);
  }
  return task.progress ?? 0;
}

/** Calculate illustrative risk score (1-25) */
export function calculateRiskScore(probability: number, impact: number): number {
  const p = Math.min(5, Math.max(1, Math.round(probability)));
  const i = Math.min(5, Math.max(1, Math.round(impact)));
  return p * i;
}

export function getRiskLabel(score: number): 'Low' | 'Medium' | 'High' | 'Critical' {
  if (score >= 16) return 'Critical';
  if (score >= 10) return 'High';
  if (score >= 5) return 'Medium';
  return 'Low';
}

export function getDocumentFooter(): string {
  return `${BRAND.demoNotice}  |  Powered by ${BRAND.developer} (${BRAND.website})`;
}
