function toSvgDataUri(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;
}

/**
 * ภาพตัวอย่างสไตล์ Minimal Cute สีพาสเทล 6 ฉาก
 * แสดงอัตโนมัติบนโพลารอยด์ 3D และการ์ดความทรงจำ ก่อนที่คุณจะนำรูปจริงมาใส่แทน
 */
export const PLACEHOLDER_SVGS: readonly string[] = [
  // 1. Morning Cafe (Warm Latte & Pastries)
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#FFF5EC"/>
          <stop offset="100%" stop-color="#FFE2D6"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g1)"/>
      <circle cx="315" cy="88" r="46" fill="#FFFDF9" opacity="0.8"/>
      <rect x="0" y="275" width="400" height="125" fill="#F5E4D5"/>
      <ellipse cx="200" cy="306" rx="108" ry="22" fill="#E8CFC0"/>
      <ellipse cx="200" cy="300" rx="96" ry="18" fill="#FFFDFB"/>
      <path d="M135 205 h130 v56 c0 30-26 52-65 52 s-65-22-65-52 z" fill="#FFFFFF" stroke="#E5D5CA" stroke-width="4"/>
      <path d="M265 220 c28 0 34 42 0 48" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round"/>
      <ellipse cx="200" cy="205" rx="65" ry="14" fill="#D9A78B"/>
      <path d="M188 198 c-6-10 4-18 12-10 c8-8 18 0 12 10 c-4 6-12 10-12 10 s-8-4-12-10z" fill="#FFF6EE"/>
      <path d="M170 156 q8-18 0-34" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.8"/>
      <path d="M204 148 q8-18 0-34" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.85"/>
      <path d="M236 160 q8-16 0-30" fill="none" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round" opacity="0.7"/>
      <circle cx="96" cy="116" r="6" fill="#FFB8B1"/>
      <circle cx="322" cy="176" r="5" fill="#FFE69B"/>
    </svg>
  `),
  // 2. Seaside Breeze (Pastel Beach & Umbrella)
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E7F3FF"/>
          <stop offset="60%" stop-color="#FFF4EA"/>
          <stop offset="100%" stop-color="#FDE9D8"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g2)"/>
      <circle cx="290" cy="96" r="42" fill="#FFE69B"/>
      <g fill="#FFFFFF" opacity="0.9">
        <circle cx="100" cy="86" r="22"/><circle cx="122" cy="80" r="28"/><circle cx="148" cy="88" r="20"/>
      </g>
      <rect x="0" y="218" width="400" height="74" fill="#B8DAFF"/>
      <path d="M0 245 q50-12 100 0 t100 0 t100 0 t100 0" fill="none" stroke="#FFFFFF" stroke-width="5" opacity="0.75"/>
      <path d="M0 286 q120-26 240-10 t160-8 v132 h-400 z" fill="#F8E7D2"/>
      <line x1="150" y1="205" x2="178" y2="336" stroke="#D2B69C" stroke-width="7" stroke-linecap="round"/>
      <path d="M78 214 c14-64 118-78 150-22 z" fill="#FFB8B1"/>
      <path d="M114 206 c10-48 52-58 76-15 z" fill="#FFFDF9"/>
      <circle cx="304" cy="336" r="8" fill="#FFB8B1" opacity="0.7"/>
      <circle cx="282" cy="350" r="5" fill="#FFE69B"/>
    </svg>
  `),
  // 3. Rainy Window & Cozy Night
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#E6EEFA"/>
          <stop offset="100%" stop-color="#D7E6F7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g3)"/>
      <rect x="64" y="54" width="272" height="272" rx="28" fill="#F8FBFF" stroke="#FFFFFF" stroke-width="14"/>
      <line x1="200" y1="54" x2="200" y2="326" stroke="#FFFFFF" stroke-width="10"/>
      <line x1="64" y1="190" x2="336" y2="190" stroke="#FFFFFF" stroke-width="10"/>
      <g fill="#A9CCF5" opacity="0.85">
        <ellipse cx="116" cy="112" rx="5" ry="12"/><ellipse cx="152" cy="144" rx="4" ry="10"/>
        <ellipse cx="256" cy="108" rx="5" ry="12"/><ellipse cx="294" cy="152" rx="4" ry="10"/>
        <ellipse cx="128" cy="242" rx="5" ry="12"/><ellipse cx="272" cy="252" rx="5" ry="12"/>
      </g>
      <path d="M135 288 c0-22 24-38 65-38 s65 16 65 38 z" fill="#FFE69B"/>
      <circle cx="200" cy="246" r="24" fill="#FFFDF7"/>
      <circle cx="192" cy="246" r="3" fill="#322E3B"/>
      <circle cx="208" cy="246" r="3" fill="#322E3B"/>
      <circle cx="185" cy="252" r="4" fill="#FFB8B1" opacity="0.7"/>
      <circle cx="215" cy="252" r="4" fill="#FFB8B1" opacity="0.7"/>
    </svg>
  `),
  // 4. Pastel Sunset Walk
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g4" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#ECE4FF"/>
          <stop offset="52%" stop-color="#FFD8D0"/>
          <stop offset="100%" stop-color="#FFF0C7"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g4)"/>
      <circle cx="200" cy="212" r="64" fill="#FFF8E2" opacity="0.95"/>
      <path d="M0 264 q100-34 200-14 t200-12 v162 h-400 z" fill="#DCE9D8"/>
      <path d="M0 294 q130-26 260 6 t140-6 v106 h-400 z" fill="#C9E8D2"/>
      <path d="M168 400 c8-58 22-96 32-136 c10 40 24 78 32 136 z" fill="#F5EFE6"/>
      <circle cx="96" cy="96" r="5" fill="#FFFFFF"/>
      <circle cx="308" cy="118" r="6" fill="#FFFFFF"/>
      <circle cx="136" cy="142" r="3" fill="#FFFFFF"/>
    </svg>
  `),
  // 5. Park Picnic & Flowers
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g5" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#F2FAF3"/>
          <stop offset="100%" stop-color="#D7F0DC"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g5)"/>
      <rect x="76" y="168" width="248" height="164" rx="22" fill="#FFFDF9" transform="rotate(-6 200 250)"/>
      <rect x="92" y="184" width="216" height="132" rx="14" fill="#FFE6E2" opacity="0.55" transform="rotate(-6 200 250)"/>
      <g transform="translate(154 226)">
        <circle cx="0" cy="-14" r="10" fill="#FFFFFF"/><circle cx="14" cy="0" r="10" fill="#FFFFFF"/>
        <circle cx="0" cy="14" r="10" fill="#FFFFFF"/><circle cx="-14" cy="0" r="10" fill="#FFFFFF"/>
        <circle cx="0" cy="0" r="8" fill="#FFE69B"/>
      </g>
      <g transform="translate(248 256)">
        <circle cx="0" cy="-12" r="9" fill="#FFB8B1"/><circle cx="12" cy="0" r="9" fill="#FFB8B1"/>
        <circle cx="0" cy="12" r="9" fill="#FFB8B1"/><circle cx="-12" cy="0" r="9" fill="#FFB8B1"/>
        <circle cx="0" cy="0" r="7" fill="#FFFDF9"/>
      </g>
      <circle cx="118" cy="108" r="24" fill="#FFF9E3"/>
      <circle cx="292" cy="112" r="7" fill="#B8DAFF"/>
    </svg>
  `),
  // 6. Winter Lights & Year-End Glow
  toSvgDataUri(`
    <svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400">
      <defs>
        <linearGradient id="g6" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#EEF2FF"/>
          <stop offset="100%" stop-color="#FCEEF5"/>
        </linearGradient>
      </defs>
      <rect width="400" height="400" fill="url(#g6)"/>
      <path d="M20 110 q180 68 360-12" fill="none" stroke="#D5D0E0" stroke-width="3"/>
      <circle cx="88" cy="134" r="13" fill="#FFE69B"/>
      <circle cx="164" cy="148" r="14" fill="#FFB8B1"/>
      <circle cx="242" cy="144" r="13" fill="#B8DAFF"/>
      <circle cx="318" cy="122" r="13" fill="#C9E8D2"/>
      <path d="M200 184 l8 20 20 8-20 8-8 20-8-20-20-8 20-8z" fill="#FFE69B"/>
      <path d="M124 252 l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#FFB8B1"/>
      <path d="M278 242 l5 12 12 5-12 5-5 12-5-12-12-5 12-5z" fill="#B8DAFF"/>
      <ellipse cx="200" cy="340" rx="135" ry="30" fill="#FFFFFF" opacity="0.85"/>
    </svg>
  `),
];

export function getPlaceholderSvg(index: number): string {
  const len = PLACEHOLDER_SVGS.length;
  const normalized = ((index % len) + len) % len;
  return PLACEHOLDER_SVGS[normalized];
}
