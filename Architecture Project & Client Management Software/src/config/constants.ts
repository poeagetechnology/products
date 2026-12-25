export const BUILDING_TYPES = [
  'Independent residence',
  'Villa',
  'Apartment building',
  'Residential development',
  'Commercial office',
  'Corporate headquarters',
  'Retail showroom',
  'Shopping complex',
  'Hotel',
  'Resort',
  'Restaurant',
  'Hospital',
  'Clinic',
  'School',
  'College',
  'Institutional building',
  'Industrial building',
  'Warehouse',
  'Mixed-use development',
  'Public building',
  'Community centre',
  'Religious building',
  'Landscape development',
] as const;

export const PROJECT_CATEGORIES = [
  'New construction',
  'Renovation',
  'Extension',
  'Adaptive reuse',
  'Redevelopment',
  'Master planning',
  'Interior architecture',
  'Landscape architecture',
  'Feasibility consultation',
] as const;

export const DEFAULT_DESIGN_STAGES = [
  { code: 'INC', name: 'Project inception', weight: 4, feePct: 5 },
  { code: 'BRF', name: 'Client briefing', weight: 5, feePct: 5 },
  { code: 'SIT', name: 'Site analysis', weight: 6, feePct: 5 },
  { code: 'FEA', name: 'Feasibility', weight: 5, feePct: 5 },
  { code: 'CON', name: 'Concept design', weight: 12, feePct: 12 },
  { code: 'SCH', name: 'Schematic design', weight: 14, feePct: 13 },
  { code: 'DDV', name: 'Design development', weight: 16, feePct: 15 },
  { code: 'STA', name: 'Statutory submission preparation', weight: 8, feePct: 8 },
  { code: 'CDW', name: 'Detailed construction documentation', weight: 15, feePct: 15 },
  { code: 'TND', name: 'Tender assistance', weight: 5, feePct: 5 },
  { code: 'CAD', name: 'Construction administration', weight: 7, feePct: 7 },
  { code: 'CMP', name: 'Project completion', weight: 3, feePct: 5 },
] as const;

export const DRAWING_DISCIPLINES = [
  { code: 'ARC', name: 'Architecture' },
  { code: 'STR', name: 'Structure' },
  { code: 'MEC', name: 'Mechanical' },
  { code: 'ELE', name: 'Electrical' },
  { code: 'PLB', name: 'Plumbing' },
  { code: 'FIR', name: 'Fire protection' },
  { code: 'LND', name: 'Landscape' },
  { code: 'INT', name: 'Interior architecture' },
  { code: 'CIV', name: 'Civil' },
  { code: 'INF', name: 'Infrastructure' },
  { code: 'SPC', name: 'Specialist consultant' },
] as const;

export const DRAWING_TYPES = [
  { code: 'LOC', name: 'Location plan' },
  { code: 'SIT', name: 'Site plan' },
  { code: 'MST', name: 'Master plan' },
  { code: 'PLN', name: 'Floor plan' },
  { code: 'ROF', name: 'Roof plan' },
  { code: 'ELV', name: 'Elevation' },
  { code: 'SEC', name: 'Section' },
  { code: 'RCP', name: 'Reflected ceiling plan' },
  { code: 'STR', name: 'Staircase detail' },
  { code: 'DOR', name: 'Door schedule' },
  { code: 'WIN', name: 'Window schedule' },
  { code: 'TLT', name: 'Toilet detail' },
  { code: 'WSC', name: 'Wall section' },
  { code: 'FAC', name: 'Facade detail' },
  { code: 'DET', name: 'Architectural detail' },
  { code: 'FUR', name: 'Furniture layout' },
  { code: 'LND', name: 'Landscape plan' },
  { code: 'CND', name: 'Construction detail' },
  { code: 'STA', name: 'Statutory submission drawing' },
  { code: 'TND', name: 'Tender drawing' },
  { code: 'ASB', name: 'As-built drawing' },
] as const;

export const ISSUE_PURPOSES = [
  'For information',
  'For internal review',
  'For consultant coordination',
  'For client approval',
  'For statutory submission',
  'For tender',
  'For construction',
  'As-built record',
] as const;

export const PIPELINE_STAGES = [
  { id: 'New', label: 'New enquiry', prob: 10 },
  { id: 'Contacted', label: 'Initial contact', prob: 20 },
  { id: 'Qualified', label: 'Qualified opportunity', prob: 35 },
  { id: 'Consultation scheduled', label: 'Consultation', prob: 45 },
  { id: 'Site information pending', label: 'Site assessment', prob: 50 },
  { id: 'Feasibility review', label: 'Feasibility review', prob: 60 },
  { id: 'Proposal requested', label: 'Proposal preparation', prob: 70 },
  { id: 'Proposal submitted', label: 'Proposal submitted', prob: 80 },
  { id: 'Negotiation', label: 'Negotiation', prob: 90 },
  { id: 'Appointed', label: 'Appointment confirmed', prob: 100 },
  { id: 'Lost', label: 'Lost', prob: 0 },
] as const;

export const TAMIL_NADU_LOCATIONS = [
  'Chennai',
  'Coimbatore',
  'Salem',
  'Erode',
  'Tiruppur',
  'Namakkal',
  'Karur',
  'Sivagiri',
  'Gobichettipalayam',
  'Perundurai',
  'Trichy',
  'Madurai',
  'Hosur',
  'Theni',
  'Ooty',
  'Kodaikanal',
] as const;

export const CONSULTANT_DISCIPLINES = [
  'Structural engineering',
  'Mechanical engineering',
  'Electrical engineering',
  'Plumbing engineering',
  'Fire protection',
  'HVAC',
  'Landscape architecture',
  'Quantity surveying',
  'Geotechnical engineering',
  'Surveying',
  'Traffic consulting',
  'Acoustic consulting',
  'Lighting consulting',
  'Sustainability consulting',
  'Facade consulting',
  'Vertical transportation',
  'Specialist design consulting',
] as const;

export const ARCHITECTURAL_DESIGNATIONS = [
  'Principal architect',
  'Associate architect',
  'Senior architect',
  'Project architect',
  'Junior architect',
  'Architectural assistant',
  'Draftsperson',
  'BIM coordinator',
  'BIM modeller',
  'Visualization designer',
  'Document controller',
  'Site architect',
  'Project coordinator',
  'Practice manager',
  'Business development executive',
  'Accountant',
  'Administrative executive',
] as const;

export const AREA_UNITS = ['sq.ft', 'sq.m'] as const;
export const LINEAR_UNITS = ['ft', 'm'] as const;

export const SQFT_TO_SQM = 0.09290304;
export const SQM_TO_SQFT = 10.7639104167;
export const FT_TO_M = 0.3048;
export const M_TO_FT = 3.280839895;

export const DEFAULT_PAYMENT_SCHEDULE = [
  { stage: 'Appointment advance', percentage: 10 },
  { stage: 'Concept design completion', percentage: 15 },
  { stage: 'Schematic design completion', percentage: 15 },
  { stage: 'Design development completion', percentage: 20 },
  { stage: 'Construction documentation completion', percentage: 20 },
  { stage: 'Tender assistance completion', percentage: 5 },
  { stage: 'Construction administration milestones', percentage: 10 },
  { stage: 'Project closeout', percentage: 5 },
] as const;

// SVG-free clean architectural gradient/color covers generated via high-resolution Unsplash architectural photography fallbacks or local SVG data URIs
export const PROJECT_COVER_PALETTES = [
  { id: 'c1', label: 'Courtyard Residence', url: '/images/project-1.svg' },
  { id: 'c2', label: 'Horizon Corporate', url: '/images/project-2.svg' },
  { id: 'c3', label: 'Terra Pavilion', url: '/images/project-3.svg' },
  { id: 'c4', label: 'Limestone Villa', url: '/images/project-4.svg' },
  { id: 'c5', label: 'Greenfield Campus', url: '/images/project-5.svg' },
  { id: 'c6', label: 'Meridian Tower', url: '/images/project-6.svg' },
] as const;
