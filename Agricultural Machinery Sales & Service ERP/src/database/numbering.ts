import { db } from './db';

export type ReferencePrefix =
  | 'POEAGE-ALD'
  | 'POEAGE-CUS'
  | 'POEAGE-FARM'
  | 'POEAGE-DEMO'
  | 'POEAGE-QTN'
  | 'POEAGE-SO'
  | 'POEAGE-EX'
  | 'POEAGE-FIN'
  | 'POEAGE-SUB'
  | 'POEAGE-MCH'
  | 'POEAGE-RES'
  | 'POEAGE-PDI'
  | 'POEAGE-DLV'
  | 'POEAGE-AST'
  | 'POEAGE-SRV'
  | 'POEAGE-JC'
  | 'POEAGE-FWO'
  | 'POEAGE-MNT'
  | 'POEAGE-PKG'
  | 'POEAGE-AMC'
  | 'POEAGE-WAR'
  | 'POEAGE-RMA'
  | 'POEAGE-MR'
  | 'POEAGE-MI'
  | 'POEAGE-TRN'
  | 'POEAGE-ADJ'
  | 'POEAGE-SUP'
  | 'POEAGE-PO'
  | 'POEAGE-GRN'
  | 'POEAGE-PRN'
  | 'POEAGE-SPY'
  | 'POEAGE-INV'
  | 'POEAGE-PAY'
  | 'POEAGE-EXP'
  | 'POEAGE-SEA'
  | 'POEAGE-DOC';

export function formatReferenceCode(prefix: string, sequence: number): string {
  return `${prefix}-${String(sequence).padStart(4, '0')}`;
}

export async function nextReferenceCode(prefix: ReferencePrefix): Promise<string> {
  return db.transaction('rw', db.numberSequences, async () => {
    const existing = await db.numberSequences.get(prefix);
    const nextVal = existing ? existing.nextValue : 1;
    await db.numberSequences.put({ prefix, nextValue: nextVal + 1 });
    return formatReferenceCode(prefix, nextVal);
  });
}

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}
