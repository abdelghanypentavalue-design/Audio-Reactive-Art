import sharp from 'sharp';

/**
 * Detect generated SVG placeholder art (gradient + word text bar).
 * These must never appear in video frames.
 */
export async function isPlaceholderImage(buffer: Buffer): Promise<boolean> {
  if (buffer.length < 50000) {
    const meta = await sharp(buffer).metadata();
    const w = meta.width ?? 0;
    const h = meta.height ?? 0;
    if (w >= 800 && h >= 600) {
      const bottomStrip = await sharp(buffer)
        .extract({
          left: 0,
          top: Math.floor(h * 0.68),
          width: w,
          height: Math.floor(h * 0.18),
        })
        .greyscale()
        .raw()
        .toBuffer();

      let dark = 0;
      for (let i = 0; i < bottomStrip.length; i++) {
        if (bottomStrip[i] < 90) dark++;
      }
      if (dark / bottomStrip.length > 0.35) return true;
    }
  }

  try {
    const stats = await sharp(buffer).stats();
    const channels = stats.channels;
    if (channels.length < 3) return false;

    const spread = channels.map((c) => c.max - c.min);
    const avgSpread = spread.reduce((a, b) => a + b, 0) / spread.length;
    if (buffer.length < 120000 && avgSpread < 80) return true;
  } catch {
    // not a valid image
    return true;
  }

  return false;
}
