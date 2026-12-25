import type { VehicleCategory } from '@/types/models';

const COLOR_HEX: Record<string, { body: string; dark: string; accent: string }> = {
  'Pearl White': { body: '#F0F3F2', dark: '#C8D2CF', accent: '#087E79' },
  'Graphite Grey': { body: '#526066', dark: '#2F3A40', accent: '#69DDD0' },
  'Obsidian Black': { body: '#273136', dark: '#141A1D', accent: '#DCA77D' },
  'Deep Teal': { body: '#0D7873', dark: '#074C49', accent: '#B8EFE9' },
  'Silver Metallic': { body: '#B9C4C7', dark: '#8A989C', accent: '#087E79' },
  'Copper Bronze': { body: '#B77745', dark: '#7D4E29', accent: '#F2DAC6' },
  'Midnight Blue': { body: '#2E4C6E', dark: '#1B3047', accent: '#8CC0F0' },
  'Crimson Red': { body: '#9E3838', dark: '#6E2323', accent: '#F0B6B6' },
  'Forest Green': { body: '#2D614B', dark: '#1C3E30', accent: '#9CD9BE' },
  'Sand Beige': { body: '#C7BA9F', dark: '#94866C', accent: '#34424A' },
};

function getCarSilhouettePath(category: VehicleCategory): string {
  switch (category) {
    case 'SUV':
    case 'Compact SUV':
      return 'M62 138 L78 138 C82 118 100 108 118 108 C136 108 152 118 156 138 L244 138 C248 118 266 108 284 108 C302 108 318 118 322 138 L342 138 C348 138 352 132 352 124 L350 98 C349 90 340 84 328 82 L286 78 L252 50 C244 44 234 42 220 42 L116 42 C100 42 92 48 86 58 L70 84 L56 90 C48 94 46 102 46 112 L48 128 C48 134 54 138 62 138 Z';
    case 'MPV':
      return 'M58 138 L76 138 C80 118 98 108 116 108 C134 108 150 118 154 138 L246 138 C250 118 268 108 286 108 C304 108 320 118 324 138 L344 138 C350 138 354 132 354 124 L352 84 C350 66 340 46 318 44 L106 44 C88 44 76 54 68 72 L56 94 C48 98 46 108 46 122 C46 132 50 138 58 138 Z';
    case 'Hatchback':
    case 'Electric Vehicle':
      return 'M68 138 L86 138 C90 118 106 108 124 108 C142 108 158 118 162 138 L238 138 C242 118 258 108 276 108 C294 108 310 118 314 138 L334 138 C340 138 344 132 344 124 L342 98 C340 88 332 82 318 80 L280 76 L246 50 C236 44 224 44 206 44 L134 44 C116 44 102 52 92 66 L76 86 L62 94 C54 98 52 108 52 122 C52 132 58 138 68 138 Z';
    case 'Motorcycle':
    case 'Scooter':
      return 'M92 138 A26 26 0 1 0 144 138 A26 26 0 1 0 92 138 M256 138 A26 26 0 1 0 308 138 A26 26 0 1 0 256 138 M120 130 L152 92 L222 86 L250 66 L266 72 L246 98 L280 130';
    case 'Commercial Vehicle':
      return 'M58 138 L78 138 C82 118 100 108 118 108 C136 108 152 118 156 138 L244 138 C248 118 266 108 284 108 C302 108 318 118 322 138 L346 138 L346 46 L176 46 L176 112 L148 112 L124 62 C118 54 108 52 96 52 L68 52 L54 88 L50 128 Z';
    default: // Sedan, Luxury Car
      return 'M58 138 L80 138 C84 118 102 108 120 108 C138 108 154 118 158 138 L242 138 C246 118 264 108 282 108 C300 108 316 118 320 138 L344 138 C350 138 354 132 354 122 L352 98 C350 88 338 82 324 80 L282 76 L244 50 C232 42 214 42 192 42 L138 42 C116 42 102 52 86 72 L62 84 C52 88 46 98 46 112 L48 128 C48 134 52 138 58 138 Z';
  }
}

export function getVehicleStudioThumbnail(
  category: VehicleCategory,
  colorName: string,
  label: string,
  sublabel?: string
): string {
  const palette = COLOR_HEX[colorName] || COLOR_HEX['Graphite Grey'];
  const isTwoWheeler = category === 'Motorcycle' || category === 'Scooter';
  const path = getCarSilhouettePath(category);
  const safeLabel = label.replace(/[&<>'"]/g, '').slice(0, 28);
  const safeSub = (sublabel || category).replace(/[&<>'"]/g, '').slice(0, 32);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 225" width="400" height="225">
    <defs>
      <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#1E2A2F"/>
        <stop offset="55%" stop-color="#28383E"/>
        <stop offset="100%" stop-color="#182226"/>
      </linearGradient>
      <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#2F4247" stop-opacity="0.7"/>
        <stop offset="100%" stop-color="#141C1F" stop-opacity="1"/>
      </linearGradient>
      <linearGradient id="carBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${palette.body}"/>
        <stop offset="100%" stop-color="${palette.dark}"/>
      </linearGradient>
      <radialGradient id="spot" cx="50%" cy="32%" r="55%">
        <stop offset="0%" stop-color="#69DDD0" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#69DDD0" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="400" height="225" fill="url(#bg)"/>
    <rect width="400" height="225" fill="url(#spot)"/>
    <rect y="148" width="400" height="77" fill="url(#floor)"/>
    <line x1="0" y1="148" x2="400" y2="148" stroke="#69DDD0" stroke-opacity="0.22" stroke-width="1"/>
    <ellipse cx="200" cy="156" rx="145" ry="11" fill="#0B1113" fill-opacity="0.65"/>
    <g transform="translate(0, 8)">
      ${
        isTwoWheeler
          ? `<path d="${path}" fill="none" stroke="${palette.body}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>
             <circle cx="118" cy="138" r="14" fill="#182125" stroke="#8FA3A0" stroke-width="3"/>
             <circle cx="282" cy="138" r="14" fill="#182125" stroke="#8FA3A0" stroke-width="3"/>`
          : `<path d="${path}" fill="url(#carBody)" stroke="${palette.accent}" stroke-opacity="0.35" stroke-width="1.5"/>
             <path d="M108 78 L128 52 C134 48 142 48 152 48 L224 48 C236 48 242 50 250 58 L272 78 Z" fill="#1A262B" fill-opacity="0.72"/>
             <circle cx="118" cy="138" r="21" fill="#141C1F" stroke="#53676B" stroke-width="3"/>
             <circle cx="118" cy="138" r="10" fill="#8FA3A0" fill-opacity="0.65"/>
             <circle cx="282" cy="138" r="21" fill="#141C1F" stroke="#53676B" stroke-width="3"/>
             <circle cx="282" cy="138" r="10" fill="#8FA3A0" fill-opacity="0.65"/>
             <rect x="48" y="96" width="14" height="7" rx="3" fill="#FDE68A" fill-opacity="0.9"/>
             <rect x="338" y="95" width="13" height="6" rx="2" fill="#EF4444" fill-opacity="0.85"/>`
      }
    </g>
    <rect x="14" y="14" width="66" height="18" rx="4" fill="#087E79" fill-opacity="0.9"/>
    <text x="47" y="26" font-family="Inter, Arial, sans-serif" font-size="8.5" font-weight="600" fill="#FFFFFF" text-anchor="middle" letter-spacing="0.8">AUTOVAULT</text>
    <text x="16" y="191" font-family="Manrope, Inter, Arial, sans-serif" font-size="13.5" font-weight="700" fill="#ECF5F2">${safeLabel}</text>
    <text x="16" y="208" font-family="Inter, Arial, sans-serif" font-size="10.5" fill="#9BB3AE">${safeSub} • ${colorName}</text>
  </svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
