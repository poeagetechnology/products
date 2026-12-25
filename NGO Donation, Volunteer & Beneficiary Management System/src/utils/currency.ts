/**
 * Monetary helpers using integer paise to prevent floating-point drift.
 */
export function toPaise(rupees: number): number {
  if (!Number.isFinite(rupees)) return 0;
  return Math.round(rupees * 100);
}

export function fromPaise(paise: number): number {
  if (!Number.isFinite(paise)) return 0;
  return paise / 100;
}

const inrFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatINR(paise: number, showDecimals = false): string {
  const val = fromPaise(paise);
  return showDecimals ? inrDecimalFormatter.format(val) : inrFormatter.format(val);
}

export function formatINRCompact(paise: number): string {
  const rupees = fromPaise(paise);
  const abs = Math.abs(rupees);
  const sign = rupees < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs)}`;
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function twoDigits(n: number): string {
  if (n < 20) return ONES[n];
  return `${TENS[Math.floor(n / 10)]}${n % 10 ? ' ' + ONES[n % 10] : ''}`;
}

function threeDigits(n: number): string {
  const h = Math.floor(n / 100);
  const r = n % 100;
  return `${h ? ONES[h] + ' Hundred' : ''}${h && r ? ' ' : ''}${r ? twoDigits(r) : ''}`;
}

export function amountInWordsINR(paise: number): string {
  const totalRupees = Math.floor(Math.abs(paise) / 100);
  const remPaise = Math.round(Math.abs(paise) % 100);
  if (totalRupees === 0 && remPaise === 0) return 'Zero Rupees Only';

  const crore = Math.floor(totalRupees / 10000000);
  const lakh = Math.floor((totalRupees % 10000000) / 100000);
  const thousand = Math.floor((totalRupees % 100000) / 1000);
  const hundred = totalRupees % 1000;

  const parts: string[] = [];
  if (crore) parts.push(`${twoDigits(crore)} Crore`);
  if (lakh) parts.push(`${twoDigits(lakh)} Lakh`);
  if (thousand) parts.push(`${twoDigits(thousand)} Thousand`);
  if (hundred) parts.push(threeDigits(hundred));

  const rupeeText = parts.length ? `${parts.join(' ')} Rupees` : '';
  const paiseText = remPaise ? `${twoDigits(remPaise)} Paise` : '';
  return [rupeeText, paiseText].filter(Boolean).join(' and ') + ' Only';
}
