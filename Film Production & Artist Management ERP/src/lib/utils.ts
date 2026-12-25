import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, parseISO, isValid } from 'date-fns';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export function formatCurrency(amount: number, currency = 'INR', locale = 'en-IN'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(safe);
  } catch {
    return `₹${Math.round(safe).toLocaleString('en-IN')}`;
  }
}

export function formatCompactCurrency(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const abs = Math.abs(safe);
  const sign = safe < 0 ? '-' : '';
  if (abs >= 1e7) return `${sign}₹${(abs / 1e7).toFixed(2)} Cr`;
  if (abs >= 1e5) return `${sign}₹${(abs / 1e5).toFixed(2)} L`;
  if (abs >= 1e3) return `${sign}₹${(abs / 1e3).toFixed(1)} K`;
  return `${sign}₹${Math.round(abs)}`;
}

export function formatDate(dateStr?: string | null, pattern = 'dd/MM/yyyy'): string {
  if (!dateStr) return '—';
  try {
    const d = dateStr.includes('T') ? parseISO(dateStr) : new Date(dateStr);
    if (!isValid(d)) return dateStr;
    return format(d, pattern);
  } catch {
    return dateStr;
  }
}

export function formatDateTime(dateStr?: string | null): string {
  return formatDate(dateStr, 'dd/MM/yyyy HH:mm');
}

export function toPaise(rupees: number): number {
  return Math.round((Number.isFinite(rupees) ? rupees : 0) * 100);
}

export function fromPaise(paise: number): number {
  return Math.round(Number.isFinite(paise) ? paise : 0) / 100;
}

export function csvEscape(value: unknown): string {
  const str = String(value ?? '');
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function exportToCsv(filename: string, headers: string[], rows: (string | number | boolean | null | undefined)[][]) {
  const lines = [headers.map(csvEscape).join(',')];
  for (const row of rows) {
    lines.push(row.map(csvEscape).join(','));
  }
  downloadTextFile(filename.endsWith('.csv') ? filename : `${filename}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
}

export function svgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Generate an original stylized SVG poster for fictional film projects */
export function generateFilmPoster(title: string, genre: string, accent: string, bg1: string, bg2: string): string {
  const safeTitle = title.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const words = safeTitle.split(' ');
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    if ((current + ' ' + w).trim().length > 14 && current) {
      lines.push(current.trim());
      current = w;
    } else {
      current = (current + ' ' + w).trim();
    }
  }
  if (current) lines.push(current);

  const textEls = lines
    .slice(0, 3)
    .map(
      (line, i) =>
        `<text x="200" y="${295 + i * 38}" text-anchor="middle" fill="#F4F3F1" font-family="Space Grotesk, Manrope, sans-serif" font-weight="700" font-size="30" letter-spacing="1">${line.toUpperCase()}</text>`
    )
    .join('');

  return svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 560" width="400" height="560">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg1}"/>
      <stop offset="100%" stop-color="${bg2}"/>
    </linearGradient>
    <radialGradient id="glow" cx="50%" cy="34%" r="48%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${accent}" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="400" height="560" fill="url(#g)"/>
  <rect width="400" height="560" fill="url(#glow)"/>
  <rect x="20" y="20" width="360" height="520" rx="6" fill="none" stroke="${accent}" stroke-opacity="0.35" stroke-width="1.5"/>
  <circle cx="200" cy="180" r="78" fill="none" stroke="${accent}" stroke-opacity="0.55" stroke-width="2"/>
  <circle cx="200" cy="180" r="52" fill="${accent}" fill-opacity="0.12" stroke="#F4F3F1" stroke-opacity="0.25" stroke-width="1"/>
  <path d="M168 180 L232 180 M200 148 L200 212" stroke="#F4F3F1" stroke-opacity="0.3" stroke-width="1"/>
  <line x1="120" y1="248" x2="280" y2="248" stroke="${accent}" stroke-width="2" stroke-opacity="0.8"/>
  ${textEls}
  <text x="200" y="458" text-anchor="middle" fill="${accent}" font-family="Inter, sans-serif" font-weight="600" font-size="13" letter-spacing="3.5">${genre.toUpperCase()}</text>
  <text x="200" y="492" text-anchor="middle" fill="#ADB4BF" font-family="Inter, sans-serif" font-size="10" letter-spacing="2">Poeage MOTION PICTURES • DEMO</text>
  <text x="200" y="514" text-anchor="middle" fill="#84909E" font-family="Inter, sans-serif" font-size="9" letter-spacing="1.5">FICTIONAL CONCEPT POSTER</text>
</svg>`);
}

/** Generate an original abstract avatar portrait SVG for fictional adult artists/crew */
export function generateArtistAvatar(name: string, seedIndex: number): string {
  const palettes = [
    ['#2A1F23', '#D44B45', '#C9A56A'],
    ['#1B2430', '#7CA7E8', '#E9BA66'],
    ['#1F2A26', '#59C599', '#C9A56A'],
    ['#2B241E', '#E9BA66', '#D44B45'],
    ['#23212E', '#9C88D9', '#7CA7E8'],
    ['#2A2226', '#F17B80', '#C9A56A'],
  ];
  const [bg, c1, c2] = palettes[Math.abs(seedIndex) % palettes.length];
  const parts = name.trim().split(/\s+/);
  const initials = ((parts[0]?.[0] || 'A') + (parts[parts.length - 1]?.[0] || '')).toUpperCase();

  return svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 240" width="240" height="240">
  <defs>
    <linearGradient id="abg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="${bg}"/>
      <stop offset="100%" stop-color="#111318"/>
    </linearGradient>
  </defs>
  <rect width="240" height="240" fill="url(#abg)"/>
  <circle cx="120" cy="100" r="88" fill="${c1}" fill-opacity="0.14"/>
  <circle cx="190" cy="190" r="65" fill="${c2}" fill-opacity="0.12"/>
  <circle cx="120" cy="120" r="76" fill="none" stroke="${c1}" stroke-opacity="0.45" stroke-width="1.5"/>
  <text x="120" y="132" text-anchor="middle" fill="#F4F3F1" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="52" letter-spacing="2">${initials}</text>
  <text x="120" y="216" text-anchor="middle" fill="#84909E" font-family="Inter, sans-serif" font-size="9" letter-spacing="2">SAMPLE DEMO PROFILE</text>
</svg>`);
}

/** Generate an original storyboard/location placeholder SVG */
export function generateSceneIllustration(label: string, sub: string, accent = '#C9A56A'): string {
  const safeLabel = label.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const safeSub = sub.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  return svgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 270" width="480" height="270">
  <rect width="480" height="270" fill="#161A20"/>
  <rect x="14" y="14" width="452" height="242" rx="4" fill="none" stroke="${accent}" stroke-opacity="0.3" stroke-dasharray="6 4"/>
  <path d="M40 205 L165 110 L260 175 L345 100 L440 205 Z" fill="#232831" stroke="#323944" stroke-width="1.5"/>
  <circle cx="370" cy="70" r="22" fill="${accent}" fill-opacity="0.2" stroke="${accent}" stroke-opacity="0.5"/>
  <text x="240" y="132" text-anchor="middle" fill="#F4F3F1" font-family="Space Grotesk, sans-serif" font-weight="700" font-size="22">${safeLabel}</text>
  <text x="240" y="160" text-anchor="middle" fill="#ADB4BF" font-family="Courier Prime, monospace" font-size="13">${safeSub}</text>
  <text x="240" y="238" text-anchor="middle" fill="#84909E" font-family="Inter, sans-serif" font-size="10" letter-spacing="2">ORIGINAL DEMO VISUAL REFERENCE</text>
</svg>`);
}
