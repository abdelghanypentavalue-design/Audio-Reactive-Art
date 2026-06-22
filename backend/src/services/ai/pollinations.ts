import sharp from 'sharp';
import { config } from '../../config/index.js';

const LEGACY_BASE = 'https://image.pollinations.ai/prompt';
const GEN_BASE = 'https://gen.pollinations.ai/image';
const MAX_RETRIES = 5;

function authHeaders(): Record<string, string> {
  const key = config.ai.pollinationsApiKey;
  if (!key) return {};
  return { Authorization: `Bearer ${key}` };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function fetchPollinationsImage(
  prompt: string,
  width = 1024,
  height = 1024,
  seed?: number
): Promise<Buffer | null> {
  const cleanPrompt = prompt.trim().slice(0, 500);
  if (!cleanPrompt) return null;

  const resolvedSeed = seed ?? hashPrompt(cleanPrompt);
  const bases = config.ai.pollinationsApiKey
    ? [GEN_BASE, LEGACY_BASE]
    : [LEGACY_BASE, GEN_BASE];

  for (let attempt = 0; attempt < MAX_RETRIES; attempt++) {
    const base = bases[attempt % bases.length];
    const url =
      `${base}/${encodeURIComponent(cleanPrompt)}` +
      `?width=${width}&height=${height}&nologo=true&enhance=true&seed=${resolvedSeed + attempt * 997}`;

    try {
      if (attempt > 0) await sleep(1500 * attempt);

      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 90000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'AudioReactiveAI/1.0',
          Accept: 'image/*',
          ...authHeaders(),
        },
      });

      clearTimeout(timeout);
      if (!response.ok) continue;

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length < 8000) continue;

      const meta = await sharp(buffer).metadata();
      if (!meta.width || meta.width < 100) continue;

      return sharp(buffer)
        .resize(width, height, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
        .sharpen({ sigma: 0.8 })
        .jpeg({ quality: 95, mozjpeg: true })
        .toBuffer();
    } catch {
      // retry
    }
  }

  return null;
}

function hashPrompt(prompt: string): number {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
