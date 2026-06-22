import sharp from 'sharp';
import { config } from '../../config/index.js';
import { isValidMp4 } from '../video/frameEncoder.js';

const STABILITY_BASE = 'https://api.stability.ai';

export interface StabilityVideoOptions {
  imageBuffer: Buffer;
  motionBucketId?: number;
  cfgScale?: number;
  seed?: number;
}

/**
 * Animate a still image into real video motion via Stability AI SVD.
 * Requires STABILITY_API_KEY. Returns ~4s of genuine image-to-video motion.
 */
export async function generateStabilityImageToVideo(
  options: StabilityVideoOptions
): Promise<Buffer | null> {
  const apiKey = config.ai.stabilityApiKey;
  if (!apiKey) return null;

  const prepared = await sharp(options.imageBuffer)
    .resize(1024, 576, { fit: 'cover', kernel: sharp.kernel.lanczos3 })
    .jpeg({ quality: 95, mozjpeg: true })
    .toBuffer();

  const form = new FormData();
  form.append('image', new Blob([prepared], { type: 'image/jpeg' }), 'frame.jpg');
  form.append('seed', String(options.seed ?? 0));
  form.append('cfg_scale', String(options.cfgScale ?? 1.8));
  form.append('motion_bucket_id', String(options.motionBucketId ?? 160));

  console.log('[Video] Stability AI: image-to-video motion generation...');

  const startRes = await fetch(`${STABILITY_BASE}/v2beta/image-to-video`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      Accept: 'application/json',
    },
    body: form,
  });

  if (!startRes.ok) return null;

  const { id } = (await startRes.json()) as { id?: string };
  if (!id) return null;

  const deadline = Date.now() + 300000;
  while (Date.now() < deadline) {
    const resultRes = await fetch(`${STABILITY_BASE}/v2beta/image-to-video/result/${id}`, {
      headers: {
        Authorization: `Bearer ${apiKey}`,
        Accept: 'video/*',
      },
    });

    if (resultRes.status === 202) {
      await sleep(2500);
      continue;
    }

    if (!resultRes.ok) return null;

    const buffer = Buffer.from(await resultRes.arrayBuffer());
    if (!isValidMp4(buffer) || buffer.length < 5000) return null;

    return upscaleVideo(buffer);
  }

  return null;
}

async function upscaleVideo(buffer: Buffer): Promise<Buffer> {
  const { upscaleVideoToHd } = await import('../video/frameEncoder.js');
  return upscaleVideoToHd(buffer, config.video.width, config.video.height);
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
