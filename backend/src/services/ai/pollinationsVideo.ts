import { config } from '../../config/index.js';
import { isValidMp4 } from '../video/frameEncoder.js';

const POLLINATIONS_VIDEO_BASE = 'https://gen.pollinations.ai/video';
const POLLINATIONS_UPLOAD = 'https://gen.pollinations.ai/upload';

export interface PollinationsVideoOptions {
  prompt: string;
  durationSeconds?: number;
  width?: number;
  height?: number;
  seed?: number;
  referenceImage?: Buffer;
  model?: string;
}

function authHeaders(): Record<string, string> {
  const key = config.ai.pollinationsApiKey;
  if (!key) return {};
  return { Authorization: `Bearer ${key}` };
}

function aspectRatio(width: number, height: number): string {
  const ratio = width / height;
  if (ratio > 1.5) return '16:9';
  if (ratio < 0.75) return '9:16';
  return '1:1';
}

async function uploadReferenceImage(image: Buffer): Promise<string | null> {
  try {
    const form = new FormData();
    form.append('file', new Blob([image], { type: 'image/jpeg' }), 'reference.jpg');

    const response = await fetch(POLLINATIONS_UPLOAD, {
      method: 'POST',
      headers: authHeaders(),
      body: form,
    });

    if (!response.ok) return null;

    const data = (await response.json()) as { url?: string };
    return data.url ?? null;
  } catch {
    return null;
  }
}

async function fetchVideoSegment(
  prompt: string,
  options: PollinationsVideoOptions
): Promise<Buffer | null> {
  const model = options.model ?? config.ai.videoModel;
  const duration = Math.min(Math.max(options.durationSeconds ?? 5, 2), 10);
  const w = options.width ?? config.video.width;
  const h = options.height ?? config.video.height;
  const seed = options.seed ?? hashPrompt(prompt);

  const params = new URLSearchParams({
    model,
    duration: String(duration),
    aspectRatio: aspectRatio(w, h),
    nologo: 'true',
    seed: String(seed),
  });

  if (options.referenceImage) {
    const imageUrl = await uploadReferenceImage(options.referenceImage);
    if (imageUrl) params.set('image', imageUrl);
  }

  const url = `${POLLINATIONS_VIDEO_BASE}/${encodeURIComponent(prompt)}?${params}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 300000);

  try {
    const response = await fetch(url, {
      signal: controller.signal,
      headers: {
        ...authHeaders(),
        'User-Agent': 'AudioReactiveAI/1.0',
        Accept: 'video/mp4',
      },
    });

    clearTimeout(timeout);
    if (!response.ok) return null;

    const buffer = Buffer.from(await response.arrayBuffer());
    if (!isValidMp4(buffer) || buffer.length < 10000) return null;
    return buffer;
  } catch {
    clearTimeout(timeout);
    return null;
  }
}

/** Build motion-focused segment prompts — no on-screen text, pure visual storytelling. */
export function buildVideoSegmentPrompts(basePrompt: string, segments: number): string[] {
  const core = basePrompt.trim();
  const beats = [
    'cinematic opening wide shot, slow camera push, natural motion, photorealistic',
    'dynamic tracking shot, subject in motion, fluid camera movement, realistic physics',
    'dramatic mid-action sequence, energy and movement, cinematic depth of field',
    'sweeping camera arc, environmental motion, atmospheric lighting, film quality',
    'powerful hero moment, slow motion feel, epic cinematic finale, ultra sharp',
  ];

  return Array.from({ length: segments }, (_, i) => {
    const beat = beats[i % beats.length];
    return (
      `${core}. ${beat}. ` +
      `Real video footage style, NOT a slideshow, NOT text overlay, ` +
      `continuous natural motion, 4K cinematic, sharp focus on: ${core}.`
    );
  });
}

/**
 * Generate real AI video via Pollinations (wan / seedance / veo).
 * Requires POLLINATIONS_API_KEY. Concatenates segments for longer durations.
 */
export async function generatePollinationsVideo(
  prompt: string,
  totalDurationSeconds: number,
  referenceImage?: Buffer
): Promise<Buffer | null> {
  if (!config.ai.pollinationsApiKey) return null;

  const segmentDuration = config.ai.videoModel.includes('veo') ? 6 : 5;
  const segmentCount = Math.max(1, Math.ceil(totalDurationSeconds / segmentDuration));
  const segmentPrompts = buildVideoSegmentPrompts(prompt, segmentCount);
  const baseSeed = hashPrompt(prompt);

  console.log(`[Video] Pollinations AI: ${segmentCount} real-motion segment(s)...`);

  const segments: Buffer[] = [];
  for (let i = 0; i < segmentCount; i++) {
    const segment = await fetchVideoSegment(segmentPrompts[i], {
      prompt: segmentPrompts[i],
      durationSeconds: segmentDuration,
      seed: baseSeed + i * 7919,
      referenceImage: i === 0 ? referenceImage : undefined,
    });

    if (segment) {
      segments.push(segment);
    } else if (i === 0) {
      return null;
    }
  }

  if (segments.length === 0) return null;
  if (segments.length === 1) return segments[0];

  const { concatVideoSegments } = await import('../video/frameEncoder.js');
  return concatVideoSegments(segments, totalDurationSeconds);
}

function hashPrompt(prompt: string): number {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
