import sharp from 'sharp';
import { ALLOWED_IMAGE_TYPES } from '@arae/shared';
import { AppError } from '../../middleware/errorHandler.js';

export interface FrameValidationResult {
  valid: boolean;
  width: number;
  height: number;
  hasTransparency: boolean;
  format: string;
}

export async function validateFrameImage(buffer: Buffer): Promise<FrameValidationResult> {
  try {
    const metadata = await sharp(buffer).metadata();

    if (!metadata.format || !['png', 'jpeg', 'webp'].includes(metadata.format)) {
      throw new AppError(400, 'Invalid frame format. Supported: PNG, JPG, JPEG, WEBP');
    }

    if (!metadata.width || !metadata.height) {
      throw new AppError(400, 'Could not read image dimensions');
    }

    if (metadata.width < 100 || metadata.height < 100) {
      throw new AppError(400, 'Frame must be at least 100x100 pixels');
    }

    const hasTransparency = metadata.format === 'png' && metadata.hasAlpha === true;

    return {
      valid: true,
      width: metadata.width,
      height: metadata.height,
      hasTransparency,
      format: metadata.format,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(400, 'Invalid image file');
  }
}

export async function resizeFrame(buffer: Buffer, maxDimension = 2048): Promise<Buffer> {
  const image = sharp(buffer);
  const metadata = await image.metadata();

  if (
    metadata.width &&
    metadata.height &&
    (metadata.width > maxDimension || metadata.height > maxDimension)
  ) {
    return image
      .resize(maxDimension, maxDimension, { fit: 'inside', withoutEnlargement: true })
      .png({ compressionLevel: 6 })
      .toBuffer();
  }

  return image.png({ compressionLevel: 6 }).toBuffer();
}

export async function applyFrameOverlay(
  generatedImage: Buffer,
  frameImage: Buffer,
  outputWidth = 1024,
  outputHeight = 1024
): Promise<Buffer> {
  const resizedGenerated = await sharp(generatedImage)
    .resize(outputWidth, outputHeight, { fit: 'cover', position: 'centre' })
    .png()
    .toBuffer();

  const resizedFrame = await sharp(frameImage)
    .resize(outputWidth, outputHeight, { fit: 'fill' })
    .png()
    .toBuffer();

  return sharp(resizedGenerated)
    .composite([{ input: resizedFrame, blend: 'over' }])
    .png({ quality: 95, compressionLevel: 6 })
    .toBuffer();
}

export function validateMimeType(mimeType: string): boolean {
  return (ALLOWED_IMAGE_TYPES as readonly string[]).includes(mimeType);
}

export async function createThumbnail(buffer: Buffer, size = 400): Promise<Buffer> {
  return sharp(buffer)
    .resize(size, size, { fit: 'cover', position: 'centre', kernel: sharp.kernel.lanczos3 })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}
