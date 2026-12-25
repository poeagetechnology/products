import { db } from '@/database/db';

const DEFAULT_PREFIXES: Record<string, { prefix: string; includeYear: boolean; pad: number }> = {
  project: { prefix: 'FILM', includeYear: true, pad: 5 },
  script: { prefix: 'SCR', includeYear: true, pad: 5 },
  character: { prefix: 'CHAR', includeYear: false, pad: 5 },
  artist: { prefix: 'ART', includeYear: false, pad: 6 },
  castingCall: { prefix: 'CAST', includeYear: true, pad: 5 },
  application: { prefix: 'APP', includeYear: true, pad: 5 },
  audition: { prefix: 'AUD', includeYear: true, pad: 5 },
  crew: { prefix: 'CREW', includeYear: false, pad: 5 },
  shootDay: { prefix: 'SHOOT', includeYear: true, pad: 5 },
  callSheet: { prefix: 'CS', includeYear: true, pad: 5 },
  dailyReport: { prefix: 'DPR', includeYear: true, pad: 5 },
  equipment: { prefix: 'EQP', includeYear: false, pad: 5 },
  vendor: { prefix: 'VND', includeYear: false, pad: 5 },
  artistFee: { prefix: 'AS', includeYear: true, pad: 5 },
  crewPayment: { prefix: 'CP', includeYear: true, pad: 5 },
  expense: { prefix: 'EXP', includeYear: true, pad: 5 },
  invoice: { prefix: 'INV', includeYear: true, pad: 5 },
  po: { prefix: 'PO', includeYear: true, pad: 5 },
  media: { prefix: 'MED', includeYear: true, pad: 5 },
  engagement: { prefix: 'ENG', includeYear: true, pad: 5 },
  employee: { prefix: 'EMP', includeYear: false, pad: 5 },
};

export function formatReference(prefix: string, number: number, pad: number, year?: number): string {
  const numStr = String(number).padStart(pad, '0');
  return year ? `${prefix}-${year}-${numStr}` : `${prefix}-${numStr}`;
}

export async function nextReference(key: keyof typeof DEFAULT_PREFIXES): Promise<string> {
  const cfg = DEFAULT_PREFIXES[key];
  const year = cfg.includeYear ? new Date().getFullYear() : undefined;
  return db.transaction('rw', db.counters, async () => {
    const existing = await db.counters.get(key);
    const nextNum = existing ? existing.lastNumber + 1 : 1;
    await db.counters.put({
      key,
      prefix: existing?.prefix || cfg.prefix,
      year,
      lastNumber: nextNum,
      padLength: existing?.padLength || cfg.pad,
    });
    return formatReference(existing?.prefix || cfg.prefix, nextNum, existing?.padLength || cfg.pad, year);
  });
}
