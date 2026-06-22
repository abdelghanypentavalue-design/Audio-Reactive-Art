const COLOR_KEYWORDS: Record<string, string> = {
  red: '#EF4444', أحمر: '#EF4444', blue: '#3B82F6', أزرق: '#3B82F6',
  green: '#10B981', أخضر: '#10B981', yellow: '#FBBF24', أصفر: '#FBBF24',
  purple: '#8B5CF6', بنفسجي: '#8B5CF6', pink: '#EC4899', وردي: '#EC4899',
  orange: '#F97316', برتقالي: '#F97316', gold: '#F59E0B', ذهبي: '#F59E0B',
  black: '#1F2937', أسود: '#1F2937', white: '#F9FAFB', أبيض: '#F9FAFB',
  neon: '#22D3EE', نيون: '#22D3EE', cosmic: '#6366F1', كوني: '#6366F1',
  sunset: '#F97316', غروب: '#F97316', ocean: '#0EA5E9', محيط: '#0EA5E9',
  forest: '#059669', غابة: '#059669', fire: '#DC2626', نار: '#DC2626',
  sky: '#38BDF8', سماء: '#38BDF8', night: '#312E81', ليل: '#312E81',
};

const THEME_SHAPES: Record<string, string> = {
  mountain: '▲', جبل: '▲', star: '★', نجمة: '★', sun: '☀', شمس: '☀',
  moon: '☽', قمر: '☽', heart: '♥', قلب: '♥', flower: '✿', زهرة: '✿',
  wave: '〜', موجة: '〜', cloud: '☁', سحاب: '☁',
};

export function extractPromptKeywords(prompt: string): {
  colors: string[];
  shapes: string[];
  words: string[];
} {
  const lower = prompt.toLowerCase();
  const colors: string[] = [];
  const shapes: string[] = [];
  const words = prompt
    .split(/[\s,،.!?؟]+/)
    .filter((w) => w.length > 2)
    .slice(0, 8);

  for (const [keyword, color] of Object.entries(COLOR_KEYWORDS)) {
    if (lower.includes(keyword.toLowerCase()) && !colors.includes(color)) {
      colors.push(color);
    }
  }

  for (const [keyword, shape] of Object.entries(THEME_SHAPES)) {
    if (lower.includes(keyword.toLowerCase()) && !shapes.includes(shape)) {
      shapes.push(shape);
    }
  }

  if (colors.length === 0) {
    colors.push('#6366F1', '#8B5CF6', '#EC4899');
  }

  return { colors, shapes, words };
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function wrapText(text: string, maxCharsPerLine: number, maxLines: number): string[] {
  const lines: string[] = [];
  const words = text.split(/\s+/);
  let current = '';

  for (const word of words) {
    const test = current ? `${current} ${word}` : word;
    if (test.length > maxCharsPerLine && current) {
      lines.push(current);
      current = word;
      if (lines.length >= maxLines) break;
    } else {
      current = test;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines.slice(0, maxLines);
}

export function buildPromptArtSvg(
  displayPrompt: string,
  width: number,
  height: number
): string {
  const { colors, shapes, words } = extractPromptKeywords(displayPrompt);
  const lines = wrapText(displayPrompt, 28, 4);
  const gradientStops = colors
    .map((c, i) => {
      const offset = Math.round((i / Math.max(colors.length - 1, 1)) * 100);
      return `<stop offset="${offset}%" style="stop-color:${c}"/>`;
    })
    .join('');

  const shapesSvg = shapes
    .map((s, i) => {
      const x = 80 + (i % 4) * 220;
      const y = 120 + Math.floor(i / 4) * 180;
      const size = 48 + (i % 3) * 12;
      return `<text x="${x}" y="${y}" fill="rgba(255,255,255,0.25)" font-size="${size}" font-family="Arial">${s}</text>`;
    })
    .join('');

  const keywordChips = words
    .map((w, i) => {
      const x = 60 + (i % 3) * 300;
      const y = height - 180 + Math.floor(i / 3) * 50;
      const color = colors[i % colors.length];
      return `
        <rect x="${x}" y="${y}" width="${Math.min(w.length * 14 + 24, 280)}" height="36" rx="18" fill="${color}" opacity="0.85"/>
        <text x="${x + 12}" y="${y + 24}" fill="white" font-size="16" font-family="Arial,sans-serif">${escapeXml(w)}</text>
      `;
    })
    .join('');

  const promptLines = lines
    .map((line, i) => {
      const y = height * 0.42 + i * 36;
      return `<text x="50%" y="${y}" text-anchor="middle" fill="white" font-size="26" font-weight="bold" font-family="Arial,sans-serif">${escapeXml(line)}</text>`;
    })
    .join('');

  return `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
          ${gradientStops}
        </linearGradient>
        <filter id="glow">
          <feGaussianBlur stdDeviation="4" result="blur"/>
          <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>
        </filter>
      </defs>
      <rect width="100%" height="100%" fill="url(#bg)"/>
      ${shapesSvg}
      <rect x="40" y="${height * 0.28}" width="${width - 80}" height="${lines.length * 40 + 60}" rx="20" fill="rgba(0,0,0,0.35)"/>
      <text x="50%" y="${height * 0.32}" text-anchor="middle" fill="rgba(255,255,255,0.7)" font-size="14" font-family="Arial">YOUR VISION</text>
      ${promptLines}
      ${keywordChips}
    </svg>
  `;
}
