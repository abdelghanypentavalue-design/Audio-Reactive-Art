import { escapeXml, extractPromptKeywords } from './promptVisualizer.js';

const SUBJECT_ICONS: Record<string, string> = {
  car: 'car', cars: 'car', vehicle: 'car', سيارة: 'car', سيارات: 'car',
  dog: 'dog', dogs: 'dog', كلب: 'dog',
  cat: 'cat', cats: 'cat', قطة: 'cat',
  flower: 'flower', flowers: 'flower', زهرة: 'flower',
  mountain: 'mountain', mountains: 'mountain', جبل: 'mountain',
  ocean: 'ocean', sea: 'ocean', beach: 'ocean', بحر: 'ocean',
  sunset: 'sunset', sunrise: 'sunset', غروب: 'sunset',
  city: 'city', urban: 'city', مدينة: 'city',
  forest: 'forest', tree: 'forest', trees: 'forest', غابة: 'forest',
  space: 'space', galaxy: 'space', cosmic: 'space', فضاء: 'space',
  food: 'food', pizza: 'food', burger: 'food', طعام: 'food',
  music: 'music', concert: 'music', موسيقى: 'music',
  portrait: 'portrait', person: 'portrait', face: 'portrait', شخص: 'portrait',
  dragon: 'dragon', تنين: 'dragon',
  robot: 'robot', روبوت: 'robot',
};

function detectSubject(prompt: string): string {
  const lower = prompt.toLowerCase();
  for (const [keyword, subject] of Object.entries(SUBJECT_ICONS)) {
    if (lower.includes(keyword.toLowerCase())) return subject;
  }
  return 'abstract';
}

function getSubjectSvg(subject: string, cx: number, cy: number, scale: number): string {
  const s = scale;
  const icons: Record<string, string> = {
    car: `
      <g transform="translate(${cx - 120 * s}, ${cy - 40 * s}) scale(${s})">
        <rect x="30" y="50" width="180" height="50" rx="12" fill="rgba(255,255,255,0.9)"/>
        <path d="M50 50 L70 20 L150 20 L170 50 Z" fill="rgba(255,255,255,0.95)"/>
        <circle cx="60" cy="105" r="22" fill="#1a1a2e"/><circle cx="60" cy="105" r="12" fill="#666"/>
        <circle cx="160" cy="105" r="22" fill="#1a1a2e"/><circle cx="160" cy="105" r="12" fill="#666"/>
        <rect x="75" y="28" width="35" height="20" rx="3" fill="#87CEEB" opacity="0.8"/>
        <rect x="115" y="28" width="35" height="20" rx="3" fill="#87CEEB" opacity="0.8"/>
      </g>`,
    dog: `
      <g transform="translate(${cx - 60 * s}, ${cy - 60 * s}) scale(${s})">
        <ellipse cx="60" cy="70" rx="45" ry="35" fill="rgba(255,255,255,0.9)"/>
        <circle cx="60" cy="35" r="30" fill="rgba(255,255,255,0.95)"/>
        <ellipse cx="35" cy="25" rx="12" ry="22" fill="rgba(255,255,255,0.9)" transform="rotate(-20 35 25)"/>
        <ellipse cx="85" cy="25" rx="12" ry="22" fill="rgba(255,255,255,0.9)" transform="rotate(20 85 25)"/>
        <circle cx="50" cy="32" r="4" fill="#1a1a2e"/><circle cx="70" cy="32" r="4" fill="#1a1a2e"/>
        <ellipse cx="60" cy="42" rx="8" ry="6" fill="#1a1a2e"/>
      </g>`,
    cat: `
      <g transform="translate(${cx - 50 * s}, ${cy - 55 * s}) scale(${s})">
        <ellipse cx="50" cy="65" rx="40" ry="30" fill="rgba(255,255,255,0.9)"/>
        <circle cx="50" cy="35" r="28" fill="rgba(255,255,255,0.95)"/>
        <polygon points="25,15 20,40 35,30" fill="rgba(255,255,255,0.9)"/>
        <polygon points="75,15 80,40 65,30" fill="rgba(255,255,255,0.9)"/>
        <circle cx="40" cy="32" r="5" fill="#22D3EE"/><circle cx="60" cy="32" r="5" fill="#22D3EE"/>
      </g>`,
    flower: `
      <g transform="translate(${cx - 50 * s}, ${cy - 60 * s}) scale(${s})">
        ${[0, 72, 144, 216, 288].map((angle) => {
          const rad = (angle * Math.PI) / 180;
          const px = 50 + Math.cos(rad) * 30;
          const py = 50 + Math.sin(rad) * 30;
          return `<ellipse cx="${px}" cy="${py}" rx="18" ry="28" fill="rgba(255,182,193,0.9)" transform="rotate(${angle} ${px} ${py})"/>`;
        }).join('')}
        <circle cx="50" cy="50" r="15" fill="#FBBF24"/>
        <rect x="47" y="65" width="6" height="40" fill="#10B981" rx="3"/>
      </g>`,
    mountain: `
      <g transform="translate(${cx - 100 * s}, ${cy - 30 * s}) scale(${s})">
        <polygon points="0,100 60,20 120,100" fill="rgba(255,255,255,0.7)"/>
        <polygon points="80,100 140,10 200,100" fill="rgba(255,255,255,0.85)"/>
        <polygon points="160,100 210,40 260,100" fill="rgba(255,255,255,0.6)"/>
      </g>`,
    ocean: `
      <g transform="translate(${cx - 100 * s}, ${cy - 40 * s}) scale(${s})">
        <path d="M0 60 Q30 40 60 60 T120 60 T180 60 T240 60 L240 100 L0 100 Z" fill="rgba(255,255,255,0.6)"/>
        <path d="M0 75 Q40 55 80 75 T160 75 T240 75 L240 100 L0 100 Z" fill="rgba(255,255,255,0.8)"/>
        <circle cx="200" cy="25" r="20" fill="#FBBF24" opacity="0.9"/>
      </g>`,
    sunset: `
      <g transform="translate(${cx - 80 * s}, ${cy - 50 * s}) scale(${s})">
        <circle cx="80" cy="60" r="40" fill="#F97316" opacity="0.9"/>
        <rect x="0" y="90" width="160" height="20" fill="rgba(255,255,255,0.3)"/>
        ${[0, 40, 80, 120].map((x) => `<rect x="${x}" y="${70 + (x % 20)}" width="8" height="${30 + (x % 15)}" fill="rgba(0,0,0,0.3)"/>`).join('')}
      </g>`,
    city: `
      <g transform="translate(${cx - 90 * s}, ${cy - 50 * s}) scale(${s})">
        ${[[0, 60, 30, 40], [35, 40, 25, 60], [65, 55, 35, 45], [105, 30, 28, 70], [138, 50, 32, 50]].map(
          ([x, y, w, h]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(255,255,255,0.${7 + (x % 3)})" rx="2"/>`
        ).join('')}
      </g>`,
    forest: `
      <g transform="translate(${cx - 80 * s}, ${cy - 50 * s}) scale(${s})">
        ${[10, 50, 90, 130].map((x, i) => `
          <polygon points="${x},70 ${x + 20},30 ${x + 40},70" fill="rgba(16,185,129,0.${8 - (i % 2)})"/>
          <rect x="${x + 15}" y="70" width="10" height="20" fill="rgba(120,80,40,0.8)"/>
        `).join('')}
      </g>`,
    space: `
      <g transform="translate(${cx - 60 * s}, ${cy - 60 * s}) scale(${s})">
        <circle cx="60" cy="60" r="35" fill="rgba(139,92,246,0.8)"/>
        <ellipse cx="60" cy="60" rx="55" ry="15" fill="none" stroke="rgba(255,255,255,0.4)" stroke-width="3" transform="rotate(-20 60 60)"/>
        ${[[20, 20], [90, 15], [100, 90], [15, 80]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="white"/>`).join('')}
      </g>`,
    food: `
      <g transform="translate(${cx - 50 * s}, ${cy - 50 * s}) scale(${s})">
        <ellipse cx="50" cy="65" rx="45" ry="12" fill="rgba(255,255,255,0.3)"/>
        <path d="M15 65 Q50 20 85 65 Z" fill="#F97316" opacity="0.9"/>
        <circle cx="35" cy="50" r="6" fill="#EF4444"/><circle cx="55" cy="45" r="5" fill="#10B981"/>
      </g>`,
    music: `
      <g transform="translate(${cx - 50 * s}, ${cy - 50 * s}) scale(${s})">
        <circle cx="30" cy="75" r="12" fill="rgba(255,255,255,0.9)"/><rect x="38" y="20" width="4" height="58" fill="white"/>
        <circle cx="65" cy="60" r="12" fill="rgba(255,255,255,0.9)"/><rect x="73" y="15" width="4" height="48" fill="white"/>
        <rect x="38" y="20" width="39" height="4" fill="white"/>
      </g>`,
    portrait: `
      <g transform="translate(${cx - 45 * s}, ${cy - 55 * s}) scale(${s})">
        <circle cx="45" cy="35" r="28" fill="rgba(255,255,255,0.9)"/>
        <ellipse cx="45" cy="85" rx="35" ry="25" fill="rgba(255,255,255,0.85)"/>
      </g>`,
    dragon: `
      <g transform="translate(${cx - 70 * s}, ${cy - 50 * s}) scale(${s})">
        <ellipse cx="70" cy="55" rx="55" ry="30" fill="rgba(139,92,246,0.85)"/>
        <circle cx="110" cy="40" r="22" fill="rgba(139,92,246,0.9)"/>
        <polygon points="130,35 155,30 140,45" fill="rgba(139,92,246,0.8)"/>
        <circle cx="118" cy="36" r="5" fill="#FBBF24"/>
      </g>`,
    robot: `
      <g transform="translate(${cx - 45 * s}, ${cy - 55 * s}) scale(${s})">
        <rect x="20" y="30" width="50" height="45" rx="8" fill="rgba(200,200,220,0.95)"/>
        <rect x="30" y="10" width="30" height="25" rx="6" fill="rgba(200,200,220,0.95)"/>
        <circle cx="35" cy="25" r="5" fill="#22D3EE"/><circle cx="55" cy="25" r="5" fill="#22D3EE"/>
        <rect x="10" y="40" width="12" height="30" rx="4" fill="rgba(180,180,200,0.9)"/>
        <rect x="68" y="40" width="12" height="30" rx="4" fill="rgba(180,180,200,0.9)"/>
      </g>`,
    abstract: `
      <g transform="translate(${cx - 60 * s}, ${cy - 60 * s}) scale(${s})">
        <circle cx="40" cy="40" r="30" fill="rgba(255,255,255,0.3)"/>
        <circle cx="80" cy="60" r="25" fill="rgba(255,255,255,0.4)"/>
        <circle cx="55" cy="85" r="20" fill="rgba(255,255,255,0.35)"/>
      </g>`,
  };

  return icons[subject] ?? icons.abstract;
}

export function buildSubjectArtSvg(prompt: string, width: number, height: number): string {
  const { colors } = extractPromptKeywords(prompt);
  const subject = detectSubject(prompt);
  const mainWord = prompt.split(/[\s,،.!?؟]+/).filter(Boolean)[0] ?? prompt;
  const displayWord = mainWord.length > 20 ? mainWord.slice(0, 20) + '…' : mainWord;

  const gradientStops = colors
    .map((c, i) => {
      const offset = Math.round((i / Math.max(colors.length - 1, 1)) * 100);
      return `<stop offset="${offset}%" style="stop-color:${c}"/>`;
    })
    .join('');

  const iconScale = Math.min(width, height) / 400;
  const iconSvg = getSubjectSvg(subject, width / 2, height * 0.42, iconScale);

  const fontSize = Math.min(72, Math.max(36, 600 / displayWord.length));

  return `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          ${gradientStops}
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="40%" r="50%">
          <stop offset="0%" style="stop-color:rgba(255,255,255,0.15)"/>
          <stop offset="100%" style="stop-color:rgba(0,0,0,0)"/>
        </radialGradient>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      <rect width="100%" height="100%" fill="url(#glow)"/>
      ${iconSvg}
      <rect x="${width * 0.1}" y="${height * 0.72}" width="${width * 0.8}" height="${fontSize + 40}" rx="16" fill="rgba(0,0,0,0.5)"/>
      <text x="50%" y="${height * 0.72 + fontSize + 8}" text-anchor="middle"
        fill="white" font-size="${fontSize}" font-weight="bold"
        font-family="Arial,Helvetica,sans-serif">${escapeXml(displayWord.toUpperCase())}</text>
      <text x="50%" y="${height * 0.92}" text-anchor="middle"
        fill="rgba(255,255,255,0.6)" font-size="16"
        font-family="Arial,Helvetica,sans-serif">${escapeXml(prompt.slice(0, 60))}</text>
    </svg>
  `;
}
