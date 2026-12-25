import { type ToothStatusLabel, type ToothSurface } from '@/types/models';

export interface ToothMeta {
  number: number; // FDI
  name: string;
  shortType: 'molar' | 'premolar' | 'canine' | 'incisor';
  arch: 'upper' | 'lower';
  quadrant: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  isPrimary: boolean;
}

export const ADULT_UPPER_RIGHT = [18, 17, 16, 15, 14, 13, 12, 11];
export const ADULT_UPPER_LEFT = [21, 22, 23, 24, 25, 26, 27, 28];
export const ADULT_LOWER_RIGHT = [48, 47, 46, 45, 44, 43, 42, 41];
export const ADULT_LOWER_LEFT = [31, 32, 33, 34, 35, 36, 37, 38];

export const PRIMARY_UPPER_RIGHT = [55, 54, 53, 52, 51];
export const PRIMARY_UPPER_LEFT = [61, 62, 63, 64, 65];
export const PRIMARY_LOWER_RIGHT = [85, 84, 83, 82, 81];
export const PRIMARY_LOWER_LEFT = [71, 72, 73, 74, 75];

const ADULT_POS_NAMES: Record<number, { name: string; type: ToothMeta['shortType'] }> = {
  1: { name: 'Central Incisor', type: 'incisor' },
  2: { name: 'Lateral Incisor', type: 'incisor' },
  3: { name: 'Canine', type: 'canine' },
  4: { name: 'First Premolar', type: 'premolar' },
  5: { name: 'Second Premolar', type: 'premolar' },
  6: { name: 'First Molar', type: 'molar' },
  7: { name: 'Second Molar', type: 'molar' },
  8: { name: 'Third Molar', type: 'molar' },
};

const PRIMARY_POS_NAMES: Record<number, { name: string; type: ToothMeta['shortType'] }> = {
  1: { name: 'Primary Central Incisor', type: 'incisor' },
  2: { name: 'Primary Lateral Incisor', type: 'incisor' },
  3: { name: 'Primary Canine', type: 'canine' },
  4: { name: 'Primary First Molar', type: 'molar' },
  5: { name: 'Primary Second Molar', type: 'molar' },
};

const QUAD_LABEL: Record<number, string> = {
  1: 'Upper Right',
  2: 'Upper Left',
  3: 'Lower Left',
  4: 'Lower Right',
  5: 'Upper Right',
  6: 'Upper Left',
  7: 'Lower Left',
  8: 'Lower Right',
};

export function getToothMeta(fdi: number): ToothMeta | null {
  const quad = Math.floor(fdi / 10);
  const pos = fdi % 10;
  if (quad >= 1 && quad <= 4 && pos >= 1 && pos <= 8) {
    const info = ADULT_POS_NAMES[pos];
    return {
      number: fdi,
      name: `${QUAD_LABEL[quad]} ${info.name}`,
      shortType: info.type,
      arch: quad <= 2 ? 'upper' : 'lower',
      quadrant: quad as 1 | 2 | 3 | 4,
      isPrimary: false,
    };
  }
  if (quad >= 5 && quad <= 8 && pos >= 1 && pos <= 5) {
    const info = PRIMARY_POS_NAMES[pos];
    return {
      number: fdi,
      name: `${QUAD_LABEL[quad]} ${info.name}`,
      shortType: info.type,
      arch: quad <= 6 ? 'upper' : 'lower',
      quadrant: quad as 5 | 6 | 7 | 8,
      isPrimary: true,
    };
  }
  return null;
}

export function isValidFDI(fdi: number): boolean {
  return getToothMeta(fdi) !== null;
}

export const ALL_TOOTH_SURFACES: { value: ToothSurface; label: string; short: string }[] = [
  { value: 'Mesial', label: 'Mesial (M)', short: 'M' },
  { value: 'Distal', label: 'Distal (D)', short: 'D' },
  { value: 'Facial', label: 'Facial / Buccal (F/B)', short: 'B' },
  { value: 'Lingual', label: 'Lingual / Palatal (L/P)', short: 'L' },
  { value: 'Occlusal', label: 'Occlusal / Incisal (O/I)', short: 'O' },
];

export const TOOTH_STATUS_META: Record<
  ToothStatusLabel,
  { color: string; bg: string; border: string; badge: string; short: string }
> = {
  'Not Recorded': {
    color: '#64748B',
    bg: 'var(--color-tooth-base)',
    border: 'var(--color-border)',
    badge: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
    short: 'NR',
  },
  'Existing Restoration Recorded': {
    color: '#2563EB',
    bg: '#DBEAFE',
    border: '#3B82F6',
    badge: 'bg-blue-100 text-blue-800 dark:bg-blue-950/60 dark:text-blue-300',
    short: 'ER',
  },
  'Finding Recorded': {
    color: '#B7791F',
    bg: '#FEF3C7',
    border: '#D97706',
    badge: 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300',
    short: 'FR',
  },
  'Treatment Planned': {
    color: '#197C83',
    bg: '#CCFBF1',
    border: '#197C83',
    badge: 'bg-teal-100 text-teal-800 dark:bg-teal-950/60 dark:text-teal-300',
    short: 'TP',
  },
  'Treatment Session Recorded': {
    color: '#198754',
    bg: '#DCFCE7',
    border: '#16A34A',
    badge: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300',
    short: 'TS',
  },
  'Missing Tooth Recorded': {
    color: '#6B7280',
    bg: '#E5E7EB',
    border: '#9CA3AF',
    badge: 'bg-gray-200 text-gray-700 dark:bg-gray-800 dark:text-gray-300',
    short: 'MT',
  },
  'Crown Recorded': {
    color: '#6D28D9',
    bg: '#EDE9FE',
    border: '#7C3AED',
    badge: 'bg-violet-100 text-violet-800 dark:bg-violet-950/60 dark:text-violet-300',
    short: 'CR',
  },
  'Implant Recorded': {
    color: '#0F766E',
    bg: '#CCFBF1',
    border: '#0D9488',
    badge: 'bg-cyan-100 text-cyan-800 dark:bg-cyan-950/60 dark:text-cyan-300',
    short: 'IM',
  },
  'Extraction Recorded': {
    color: '#C24155',
    bg: '#FFE4E6',
    border: '#E11D48',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300',
    short: 'EX',
  },
};

export const TOOTH_STATUS_LIST = Object.keys(TOOTH_STATUS_META) as ToothStatusLabel[];

export const SERVICE_CATEGORIES = [
  'General Dentistry',
  'Preventive Dentistry',
  'Restorative Dentistry',
  'Endodontics',
  'Periodontics',
  'Orthodontics',
  'Prosthodontics',
  'Implant Dentistry',
  'Cosmetic Dentistry',
  'Oral Surgery',
  'Paediatric Dentistry',
  'Dental Imaging',
] as const;

export const SPECIALIZATIONS = [
  'General Dentistry',
  'Orthodontics',
  'Endodontics',
  'Prosthodontics',
  'Periodontics',
  'Paediatric Dentistry',
  'Oral and Maxillofacial Surgery',
  'Implant Dentistry',
] as const;
