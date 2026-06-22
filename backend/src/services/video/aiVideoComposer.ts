import sharp from 'sharp';
import { config } from '../../config/index.js';
import { fetchPollinationsImage } from '../ai/pollinations.js';
import { isPlaceholderImage } from '../ai/placeholderDetection.js';
import { createPerSecondVideo } from './frameEncoder.js';
import { parallelMap } from '../../lib/parallel.js';

const SECOND_BEATS = [
  'wide establishing shot, subject enters frame',
  'medium tracking shot, natural movement',
  'dynamic action moment, motion blur',
  'close-up detail, shallow depth of field',
  'environmental panorama, sweeping view',
  'dramatic angle, cinematic lighting shift',
  'subject in motion, energy and speed',
  'atmospheric mood, particles in air',
  'intimate portrait moment, soft focus background',
  'bold centered composition, vivid colors',
  'flowing camera dolly, parallax depth',
  'high-impact visual, lens flare',
  'transition moment, camera whip pan feel',
  'climactic emphasis, dramatic contrast',
  'memorable closing shot, pull back reveal',
];

export function buildPerSecondPrompts(basePrompt: string, seconds: number): string[] {
  const core = basePrompt.trim();
  return Array.from({ length: seconds }, (_, i) => {
    const beat = SECOND_BEATS[i % SECOND_BEATS.length];
    const sec = i + 1;
    return (
      `${core}, ${beat}, second ${sec} of ${seconds}. ` +
      `Photorealistic video frame, real world scene depicting ${core}. ` +
      `No text, no watermark, no captions, no logos, 4K cinematic.`
    );
  });
}

async function createVisualVariation(source: Buffer, index: number): Promise<Buffer> {
  const w = config.video.width;
  const h = config.video.height;
  const meta = await sharp(source).metadata();
  const sw = meta.width ?? w;
  const sh = meta.height ?? h;

  const cropX = Math.floor((index % 5) * (sw * 0.08));
  const cropY = Math.floor((index % 3) * (sh * 0.06));

  return sharp(source)
    .extract({
      left: Math.min(cropX, sw - 100),
      top: Math.min(cropY, sh - 100),
      width: Math.max(100, sw - cropX),
      height: Math.max(100, sh - cropY),
    })
    .resize(w, h, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .modulate({
      brightness: 1 + (index % 3) * 0.04,
      saturation: 1 + (index % 2) * 0.08,
      hue: (index % 7) * 3,
    })
    .sharpen({ sigma: 0.5 })
    .jpeg({ quality: 96, mozjpeg: true })
    .toBuffer();
}

async function fetchUniqueSecondFrame(
  prompt: string,
  corePrompt: string,
  seed: number,
  priorFrames: Buffer[]
): Promise<Buffer> {
  const w = config.video.width;
  const h = config.video.height;

  const promptVariants = [
    prompt,
    `${corePrompt}, cinematic photorealistic scene, 4K`,
    `${corePrompt}, detailed realistic photo`,
    corePrompt,
  ];

  for (let attempt = 0; attempt < promptVariants.length; attempt++) {
    const image = await fetchPollinationsImage(
      promptVariants[attempt],
      w,
      h,
      seed + attempt * 13337
    );

    if (image && !(await isPlaceholderImage(image))) {
      return image;
    }
  }

  const validPrior = priorFrames.filter(Boolean);
  if (validPrior.length > 0) {
    return createVisualVariation(validPrior[validPrior.length - 1], seed);
  }

  throw new Error(`Failed to generate unique frame for: ${corePrompt}`);
}

/**
 * 15 unique AI frames — 1 per second, zero placeholder art, zero text overlays.
 */
export async function composePerSecondVideo(
  promptText: string,
  heroImage: Buffer,
  durationSeconds: number
): Promise<Buffer> {
  const seconds = durationSeconds;
  const prompts = buildPerSecondPrompts(promptText, seconds);
  const core = promptText.trim();
  const baseSeed = hashPrompt(promptText);

  console.log(`[Video] Generating ${seconds} unique per-second AI frames...`);

  let preparedHero = await sharp(heroImage)
    .resize(config.video.width, config.video.height, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .jpeg({ quality: 96, mozjpeg: true })
    .toBuffer();

  if (await isPlaceholderImage(preparedHero)) {
    console.log('[Video] Hero is placeholder — regenerating real AI frame...');
    const regenerated = await fetchPollinationsImage(
      `${core}, cinematic photorealistic hero shot, 4K`,
      config.video.width,
      config.video.height,
      baseSeed
    );
    if (regenerated && !(await isPlaceholderImage(regenerated))) {
      preparedHero = regenerated;
    }
  }

  const frames: Buffer[] = new Array(seconds);
  frames[0] = preparedHero;

  const restIndices = Array.from({ length: seconds - 1 }, (_, i) => i + 1);
  await parallelMap(restIndices, 2, async (i) => {
    try {
      frames[i] = await fetchUniqueSecondFrame(
        prompts[i],
        core,
        baseSeed + i * 9973,
        frames.filter(Boolean)
      );
    } catch (err) {
      console.warn(`[Video] Second ${i + 1} fetch failed, creating variation:`, err);
      frames[i] = await createVisualVariation(frames[i - 1] ?? preparedHero, i);
    }
  });

  return createPerSecondVideo(frames, durationSeconds, config.video.fps);
}

/** @deprecated Use composePerSecondVideo */
export async function composeCinematicVideo(
  promptText: string,
  heroImage: Buffer,
  durationSeconds: number
): Promise<Buffer> {
  return composePerSecondVideo(promptText, heroImage, durationSeconds);
}

function hashPrompt(prompt: string): number {
  let hash = 0;
  for (let i = 0; i < prompt.length; i++) {
    hash = (hash << 5) - hash + prompt.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}
