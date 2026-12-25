import { db, type PoeageHotelDatabase } from '@/database/db';

export type ReferencePrefix =
  | 'GST'
  | 'RES'
  | 'GRP'
  | 'WLT'
  | 'STY'
  | 'FOL'
  | 'INV'
  | 'RCT'
  | 'DEP'
  | 'REF'
  | 'POS'
  | 'RS'
  | 'HK'
  | 'LND'
  | 'LF'
  | 'MNT'
  | 'BLK'
  | 'REQ'
  | 'AMN'
  | 'EVT'
  | 'PO'
  | 'EXP'
  | 'CSH'
  | 'NA'
  | 'EMP'
  | 'PAY'
  | 'FDB';

const NON_YEAR_PREFIXES = new Set<ReferencePrefix>(['GST', 'EMP']);

export function formatReferenceNumber(
  prefix: ReferencePrefix,
  seq: number,
  year?: number
): string {
  if (NON_YEAR_PREFIXES.has(prefix)) {
    return `${prefix}-${String(seq).padStart(prefix === 'GST' ? 6 : 5, '0')}`;
  }
  const y = year ?? new Date().getFullYear();
  return `${prefix}-${y}-${String(seq).padStart(5, '0')}`;
}

export async function nextReference(
  prefix: ReferencePrefix,
  year?: number,
  database: PoeageHotelDatabase = db
): Promise<string> {
  const useYear = NON_YEAR_PREFIXES.has(prefix) ? undefined : year ?? new Date().getFullYear();
  const key = useYear ? `${prefix}-${useYear}` : prefix;

  const seq = await database.transaction('rw', database.referenceCounters, async () => {
    const existing = await database.referenceCounters.get(key);
    const nextVal = existing ? existing.nextValue : 1;
    await database.referenceCounters.put({
      key,
      prefix,
      year: useYear,
      nextValue: nextVal + 1,
    });
    return nextVal;
  });

  return formatReferenceNumber(prefix, seq, useYear);
}
