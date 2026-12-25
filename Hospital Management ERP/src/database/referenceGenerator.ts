import { db, type PoeageHospitalDatabase } from '@/database/db';
import type { AppSettings } from '@/types/models';

export type ReferenceKind =
  | 'patient'
  | 'appointment'
  | 'opd'
  | 'admission'
  | 'emergency'
  | 'lab'
  | 'sample'
  | 'radiology'
  | 'prescription'
  | 'referral'
  | 'theatre'
  | 'discharge'
  | 'invoice'
  | 'receipt'
  | 'creditNote'
  | 'purchaseOrder'
  | 'goodsReceipt'
  | 'supplierBill'
  | 'pharmacySale'
  | 'pharmacyReturn'
  | 'claim'
  | 'expense'
  | 'employee'
  | 'asset'
  | 'ambulanceTrip'
  | 'housekeeping'
  | 'feedback';

const DEFAULT_PREFIXES: Record<ReferenceKind, string> = {
  patient: 'POEAGE-PAT',
  appointment: 'APT',
  opd: 'OPD',
  admission: 'IPD',
  emergency: 'ER',
  lab: 'LAB',
  sample: 'SMP',
  radiology: 'RAD',
  prescription: 'RX',
  referral: 'REF',
  theatre: 'OT',
  discharge: 'DIS',
  invoice: 'INV',
  receipt: 'RCT',
  creditNote: 'CN',
  purchaseOrder: 'PO',
  goodsReceipt: 'GRN',
  supplierBill: 'BILL',
  pharmacySale: 'PHM',
  pharmacyReturn: 'RET',
  claim: 'CLM',
  expense: 'EXP',
  employee: 'EMP',
  asset: 'AST',
  ambulanceTrip: 'AMB',
  housekeeping: 'HK',
  feedback: 'FBK',
};

const NO_YEAR_KINDS = new Set<ReferenceKind>(['patient', 'employee', 'asset']);

export function formatReferenceNumber(
  kind: ReferenceKind,
  prefix: string,
  seq: number,
  year: number
): string {
  if (kind === 'patient') {
    return `${prefix}-${String(seq).padStart(6, '0')}`;
  }
  if (NO_YEAR_KINDS.has(kind)) {
    return `${prefix}-${String(seq).padStart(5, '0')}`;
  }
  return `${prefix}-${year}-${String(seq).padStart(5, '0')}`;
}

export function resolvePrefix(kind: ReferenceKind, settings?: AppSettings): string {
  if (!settings) return DEFAULT_PREFIXES[kind];
  const map: Partial<Record<ReferenceKind, string>> = {
    patient: settings.prefixes.patient,
    appointment: settings.prefixes.appointment,
    opd: settings.prefixes.opd,
    admission: settings.prefixes.admission,
    emergency: settings.prefixes.emergency,
    lab: settings.prefixes.lab,
    radiology: settings.prefixes.radiology,
    prescription: settings.prefixes.prescription,
    invoice: settings.prefixes.invoice,
    receipt: settings.prefixes.receipt,
    creditNote: settings.prefixes.creditNote,
    purchaseOrder: settings.prefixes.purchaseOrder,
    employee: settings.prefixes.employee,
    asset: settings.prefixes.asset,
    discharge: settings.prefixes.discharge,
  };
  return map[kind] || DEFAULT_PREFIXES[kind];
}

/**
 * Generates and persists a collision-resistant display reference number inside IndexedDB.
 * Uses the active transaction if already inside db.transaction(), or opens its own rw transaction.
 */
export async function generateNextReference(
  kind: ReferenceKind,
  year = new Date().getFullYear(),
  database: PoeageHospitalDatabase = db
): Promise<string> {
  const exec = async () => {
    const settings = await database.appSettings.get('singleton');
    const prefix = resolvePrefix(kind, settings);
    const key = NO_YEAR_KINDS.has(kind) ? kind : `${kind}_${year}`;
    const existing = await database.referenceCounters.get(key);
    const nextSeq = (existing?.lastSequence ?? 0) + 1;
    await database.referenceCounters.put({
      key,
      prefix,
      year: NO_YEAR_KINDS.has(kind) ? undefined : year,
      lastSequence: nextSeq,
    });
    return formatReferenceNumber(kind, prefix, nextSeq, year);
  };

  if (database === db) {
    return database.transaction('rw', database.referenceCounters, database.appSettings, exec);
  }
  return exec();
}
