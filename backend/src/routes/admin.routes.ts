import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { authenticateAdmin, requireRole } from '../middleware/auth.js';
import { authRateLimiter } from '../middleware/rateLimit.js';
import { validateBody } from '../middleware/validation.js';
import { loginAdmin } from '../services/auth/auth.service.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { config } from '../config/index.js';
import { AppError } from '../middleware/errorHandler.js';
import {
  validateFrameImage,
  resizeFrame,
  createThumbnail,
  validateMimeType,
} from '../services/frame/frame.service.js';
import { uploadFile, generateStoragePath, deleteFile } from '../services/storage/storage.service.js';
import { getEventAnalytics, logAudit } from '../services/analytics/analytics.service.js';
import { invalidateModerationCache } from '../services/moderation/moderation.service.js';
import { getStorageUsage } from '../services/storage/storage.service.js';
import { isValidSlug } from '@arae/shared';

const router = Router();

function param(value: string | string[]): string {
  return Array.isArray(value) ? value[0] : value;
}
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: config.upload.maxFrameSizeMb * 1024 * 1024 },
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post('/login', authRateLimiter, validateBody(loginSchema), async (req, res, next) => {
  try {
    const result = await loginAdmin(req.body.email, req.body.password);
    res.json({ success: true, data: result });
  } catch (error) {
    next(error);
  }
});

router.use(authenticateAdmin);

// Events CRUD
const eventSchema = z.object({
  slug: z.string().min(3).max(64),
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  primary_color: z.string().default('#6366F1'),
  secondary_color: z.string().default('#8B5CF6'),
  accent_color: z.string().default('#EC4899'),
  is_active: z.boolean().default(true),
  settings: z.record(z.unknown()).default({}),
});

router.get('/events', async (_req, res, next) => {
  try {
    if (!config.isSupabaseConfigured) {
      res.json({ success: true, data: [] });
      return;
    }
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('events')
      .select('*')
      .order('created_at', { ascending: false });
    if (error) throw new AppError(500, error.message);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.post('/events', requireRole('super_admin', 'admin'), validateBody(eventSchema), async (req, res, next) => {
  try {
    if (!isValidSlug(req.body.slug)) throw new AppError(400, 'Invalid slug format');

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('events')
      .insert(req.body)
      .select()
      .single();

    if (error) throw new AppError(400, error.message);

    await logAudit(req.admin!.adminId, 'create', 'event', data.id, { name: data.name }, req.ip);
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.put('/events/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('events')
      .update(req.body)
      .eq('id', param(req.params.id))
      .select()
      .single();

    if (error) throw new AppError(400, error.message);
    await logAudit(req.admin!.adminId, 'update', 'event', param(req.params.id), req.body, req.ip);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.delete('/events/:id', requireRole('super_admin'), async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('events').delete().eq('id', param(req.params.id));
    if (error) throw new AppError(400, error.message);
    await logAudit(req.admin!.adminId, 'delete', 'event', param(req.params.id), {}, req.ip);
    res.json({ success: true, message: 'Event deleted' });
  } catch (error) {
    next(error);
  }
});

// Frame upload
router.post(
  '/events/:eventId/frames',
  requireRole('super_admin', 'admin'),
  upload.single('frame'),
  async (req, res, next) => {
    try {
      if (!req.file) throw new AppError(400, 'Frame image required');
      if (!validateMimeType(req.file.mimetype)) {
        throw new AppError(400, 'Invalid file type');
      }

      const validation = await validateFrameImage(req.file.buffer);
      const resized = await resizeFrame(req.file.buffer);
      const thumbnail = await createThumbnail(resized, 300);

      const storagePath = generateStoragePath('frames', param(req.params.eventId), 'png');
      const thumbPath = generateStoragePath('thumbnails', param(req.params.eventId), 'jpg');

      const [imageUrl, thumbnailUrl] = await Promise.all([
        uploadFile(resized, storagePath, 'image/png'),
        uploadFile(thumbnail, thumbPath, 'image/jpeg'),
      ]);

      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('event_frames')
        .insert({
          event_id: param(req.params.eventId),
          name: req.body.name ?? 'Default Frame',
          version: parseInt(req.body.version ?? '1', 10),
          image_url: imageUrl,
          thumbnail_url: thumbnailUrl,
          storage_path: storagePath,
          width: validation.width,
          height: validation.height,
          has_transparency: validation.hasTransparency,
        })
        .select()
        .single();

      if (error) throw new AppError(500, error.message);
      await logAudit(req.admin!.adminId, 'upload', 'frame', data.id, {}, req.ip);
      res.status(201).json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/events/:eventId/logo',
  requireRole('super_admin', 'admin'),
  upload.single('logo'),
  async (req, res, next) => {
    try {
      if (!req.file) throw new AppError(400, 'Logo required');
      const path = generateStoragePath('logos', param(req.params.eventId), 'png');
      const url = await uploadFile(req.file.buffer, path, req.file.mimetype);

      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('events')
        .update({ logo_url: url })
        .eq('id', param(req.params.eventId))
        .select()
        .single();

      if (error) throw new AppError(500, error.message);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

router.post(
  '/events/:eventId/background',
  requireRole('super_admin', 'admin'),
  upload.single('background'),
  async (req, res, next) => {
    try {
      if (!req.file) throw new AppError(400, 'Background required');
      const path = generateStoragePath('backgrounds', param(req.params.eventId), 'jpg');
      const url = await uploadFile(req.file.buffer, path, req.file.mimetype);

      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('events')
        .update({ background_url: url })
        .eq('id', param(req.params.eventId))
        .select()
        .single();

      if (error) throw new AppError(500, error.message);
      res.json({ success: true, data });
    } catch (error) {
      next(error);
    }
  }
);

// Gallery management
router.get('/events/:eventId/gallery', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const [images, videos] = await Promise.all([
      supabase
        .from('generated_images')
        .select('*')
        .eq('event_id', param(req.params.eventId))
        .order('created_at', { ascending: false }),
      supabase
        .from('generated_videos')
        .select('*')
        .eq('event_id', param(req.params.eventId))
        .order('created_at', { ascending: false }),
    ]);

    res.json({
      success: true,
      data: { images: images.data ?? [], videos: videos.data ?? [] },
    });
  } catch (error) {
    next(error);
  }
});

router.delete('/assets/:type/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const assetType = param(req.params.type);
    const assetId = param(req.params.id);
    const table = assetType === 'image' ? 'generated_images' : 'generated_videos';

    const { data } = await supabase.from(table).select('storage_path').eq('id', assetId).single();
    if (data?.storage_path) await deleteFile(data.storage_path);

    await supabase.from(table).delete().eq('id', assetId);
    await logAudit(req.admin!.adminId, 'delete', assetType, assetId, {}, req.ip);
    res.json({ success: true, message: 'Asset deleted' });
  } catch (error) {
    next(error);
  }
});

// Sessions & activity
router.get('/events/:eventId/sessions', async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('user_sessions')
      .select('*')
      .eq('event_id', req.params.eventId)
      .order('started_at', { ascending: false })
      .limit(100);

    if (error) throw new AppError(500, error.message);
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

// Analytics
router.get('/events/:eventId/analytics', async (req, res, next) => {
  try {
    const analytics = await getEventAnalytics(param(req.params.eventId));
    res.json({ success: true, data: analytics });
  } catch (error) {
    next(error);
  }
});

// Moderation
router.get('/moderation/blocked-words', async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('blocked_words').select('*').order('word');
    res.json({ success: true, data: data ?? [] });
  } catch (error) {
    next(error);
  }
});

router.post('/moderation/blocked-words', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('blocked_words')
      .insert({ word: req.body.word.toLowerCase(), category: req.body.category ?? 'custom' })
      .select()
      .single();

    if (error) throw new AppError(400, error.message);
    invalidateModerationCache();
    res.status(201).json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.delete('/moderation/blocked-words/:id', requireRole('super_admin', 'admin'), async (req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    await supabase.from('blocked_words').delete().eq('id', param(req.params.id));
    invalidateModerationCache();
    res.json({ success: true, message: 'Word removed' });
  } catch (error) {
    next(error);
  }
});

// Storage
router.get('/storage', async (_req, res, next) => {
  try {
    const used = await getStorageUsage();
    res.json({
      success: true,
      data: {
        used_bytes: used,
        used_mb: Math.round(used / (1024 * 1024) * 100) / 100,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Audit logs
router.get('/audit-logs', requireRole('super_admin'), async (_req, res, next) => {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('audit_logs')
      .select('*, admin_users(email, name)')
      .order('created_at', { ascending: false })
      .limit(100);

    res.json({ success: true, data: data ?? [] });
  } catch (error) {
    next(error);
  }
});

export default router;
