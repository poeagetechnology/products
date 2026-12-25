import { db } from '@/database/db';

const DEFAULT_PREFIXES: Record<string, { prefix: string; withYear: boolean; pad: number }> = {
  lead: { prefix: 'LEAD', withYear: false, pad: 6 },
  enquiry: { prefix: 'ENQ', withYear: true, pad: 5 },
  customer: { prefix: 'CUS', withYear: false, pad: 6 },
  corporate: { prefix: 'CORP', withYear: false, pad: 4 },
  itinerary: { prefix: 'ITN', withYear: true, pad: 5 },
  package: { prefix: 'PKG', withYear: false, pad: 5 },
  quotation: { prefix: 'QUO', withYear: true, pad: 5 },
  booking: { prefix: 'BK', withYear: true, pad: 5 },
  traveler: { prefix: 'TRV', withYear: false, pad: 6 },
  departure: { prefix: 'DEP', withYear: true, pad: 5 },
  hotel: { prefix: 'HTL', withYear: true, pad: 5 },
  transport: { prefix: 'TRN', withYear: true, pad: 5 },
  supplier: { prefix: 'SUP', withYear: false, pad: 4 },
  supplierOrder: { prefix: 'SSO', withYear: true, pad: 5 },
  supplierBill: { prefix: 'SBL', withYear: true, pad: 5 },
  supplierPayment: { prefix: 'SPM', withYear: true, pad: 5 },
  voucher: { prefix: 'VCH', withYear: true, pad: 5 },
  invoice: { prefix: 'INV', withYear: true, pad: 5 },
  receipt: { prefix: 'RCT', withYear: true, pad: 5 },
  cancellation: { prefix: 'CAN', withYear: true, pad: 5 },
  refund: { prefix: 'RFD', withYear: true, pad: 5 },
  expense: { prefix: 'EXP', withYear: true, pad: 5 },
  employee: { prefix: 'EMP', withYear: false, pad: 5 },
  task: { prefix: 'TSK', withYear: true, pad: 5 },
  followUp: { prefix: 'FUP', withYear: true, pad: 5 },
  commission: { prefix: 'COM', withYear: true, pad: 5 },
  payroll: { prefix: 'PAY', withYear: true, pad: 5 },
  feedback: { prefix: 'FDB', withYear: true, pad: 5 },
  vehicle: { prefix: 'VEH', withYear: false, pad: 4 },
  driver: { prefix: 'DRV', withYear: false, pad: 4 },
  guide: { prefix: 'GDE', withYear: false, pad: 4 },
  vehicleAssignment: { prefix: 'VAS', withYear: true, pad: 5 },
  guideAssignment: { prefix: 'GAS', withYear: true, pad: 5 },
};

export async function nextReference(key: string): Promise<string> {
  const cfg = DEFAULT_PREFIXES[key] ?? { prefix: key.toUpperCase().slice(0, 3), withYear: true, pad: 5 };
  const year = new Date().getFullYear();

  return db.transaction('rw', db.counters, db.settings, async () => {
    const settings = await db.settings.get('default');
    const prefix = settings?.prefixes?.[key] || cfg.prefix;
    const counterKey = cfg.withYear ? `${key}:${year}` : key;
    const existing = await db.counters.get(counterKey);
    const nextNum = (existing?.lastNumber ?? 0) + 1;
    await db.counters.put({
      key: counterKey,
      prefix,
      year,
      lastNumber: nextNum,
    });
    const padded = String(nextNum).padStart(cfg.pad, '0');
    return cfg.withYear ? `${prefix}-${year}-${padded}` : `${prefix}-${padded}`;
  });
}

export function formatReference(prefix: string, number: number, year?: number, pad = 5): string {
  const padded = String(number).padStart(pad, '0');
  return year ? `${prefix}-${year}-${padded}` : `${prefix}-${padded}`;
}
