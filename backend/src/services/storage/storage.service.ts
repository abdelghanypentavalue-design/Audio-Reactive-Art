import { nanoid } from 'nanoid';
import { config } from '../../config/index.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { AppError } from '../../middleware/errorHandler.js';
import fs from 'fs/promises';
import path from 'path';

const LOCAL_UPLOAD_DIR = path.resolve('uploads');

async function ensureLocalDir(dir: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
}

export async function uploadFile(
  buffer: Buffer,
  storagePath: string,
  contentType: string
): Promise<string> {
  if (config.isSupabaseConfigured) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.storage
      .from(config.supabase.storageBucket)
      .upload(storagePath, buffer, { contentType, upsert: true });

    if (error) throw new AppError(500, `Upload failed: ${error.message}`);

    const { data } = supabase.storage
      .from(config.supabase.storageBucket)
      .getPublicUrl(storagePath);

    return data.publicUrl;
  }

  const localPath = path.join(LOCAL_UPLOAD_DIR, storagePath);
  await ensureLocalDir(path.dirname(localPath));
  await fs.writeFile(localPath, buffer);
  return `${config.apiBaseUrl}/uploads/${storagePath}`;
}

export async function deleteFile(storagePath: string): Promise<void> {
  if (config.isSupabaseConfigured) {
    const supabase = getSupabaseAdmin();
    await supabase.storage.from(config.supabase.storageBucket).remove([storagePath]);
    return;
  }

  const localPath = path.join(LOCAL_UPLOAD_DIR, storagePath);
  await fs.unlink(localPath).catch(() => {});
}

export function generateStoragePath(
  category: string,
  eventId: string,
  extension: string
): string {
  const id = nanoid(12);
  const date = new Date().toISOString().slice(0, 10);
  return `${category}/${eventId}/${date}/${id}.${extension}`;
}

export async function getStorageUsage(eventId?: string): Promise<number> {
  if (!config.isSupabaseConfigured) {
    try {
      const dir = eventId
        ? path.join(LOCAL_UPLOAD_DIR, 'generated', eventId)
        : LOCAL_UPLOAD_DIR;
      const files = await walkDir(dir);
      let total = 0;
      for (const file of files) {
        const stat = await fs.stat(file);
        total += stat.size;
      }
      return total;
    } catch {
      return 0;
    }
  }

  return 0;
}

async function walkDir(dir: string): Promise<string[]> {
  const results: string[] = [];
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        results.push(...(await walkDir(fullPath)));
      } else {
        results.push(fullPath);
      }
    }
  } catch {
    // directory may not exist
  }
  return results;
}
