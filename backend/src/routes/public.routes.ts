import { Router } from 'express';
import { z } from 'zod';
import { validateBody } from '../middleware/validation.js';
import { generationRateLimiter } from '../middleware/rateLimit.js';
import { createSession, processGeneration } from '../services/generation/generation.service.js';
import { getShareContent } from '../services/qr/qr.service.js';
import { getSupabaseAdmin } from '../lib/supabase.js';
import { config } from '../config/index.js';
import { AppError } from '../middleware/errorHandler.js';
import type { GalleryItem } from '@arae/shared';

const router = Router();

router.get('/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      timestamp: new Date().toISOString(),
      supabase: config.isSupabaseConfigured,
    },
  });
});

router.get('/events/:slug', async (req, res, next) => {
  try {
    if (!config.isSupabaseConfigured) {
      if (req.params.slug === 'demo-event') {
        res.json({
          success: true,
          data: {
            id: 'demo',
            slug: 'demo-event',
            name: 'Demo Brand Activation',
            primary_color: '#6366F1',
            secondary_color: '#8B5CF6',
            accent_color: '#EC4899',
            settings: {
              welcome_title: 'Create Your Vision',
              welcome_subtitle: 'Speak or type to generate branded AI art',
              enable_voice: true,
              enable_text: true,
            },
          },
        });
        return;
      }
      throw new AppError(404, 'Event not found');
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('events')
      .select('id, slug, name, description, logo_url, background_url, primary_color, secondary_color, accent_color, settings')
      .eq('slug', req.params.slug)
      .eq('is_active', true)
      .single();

    if (error || !data) throw new AppError(404, 'Event not found');
    res.json({ success: true, data });
  } catch (error) {
    next(error);
  }
});

router.post(
  '/events/:slug/session',
  async (req, res, next) => {
    try {
      const result = await createSession(req.params.slug);
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

const generateSchema = z.object({
  sessionToken: z.string().optional(),
  inputType: z.enum(['voice', 'text']),
  prompt: z.string().optional(),
  transcript: z.string().optional(),
  audioBase64: z.string().optional(),
  audioMimeType: z.string().optional(),
});

router.post(
  '/events/:slug/generate',
  generationRateLimiter,
  validateBody(generateSchema),
  async (req, res, next) => {
    try {
      const result = await processGeneration({
        eventSlug: req.params.slug,
        ...req.body,
      });
      res.json({ success: true, data: result });
    } catch (error) {
      next(error);
    }
  }
);

router.get('/share/:code', async (req, res, next) => {
  try {
    const content = await getShareContent(req.params.code);
    res.json({ success: true, data: content });
  } catch (error) {
    next(error);
  }
});

router.get('/events/:slug/gallery', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(req.query.pageSize as string) || 20));
    const offset = (page - 1) * pageSize;

    if (!config.isSupabaseConfigured) {
      res.json({
        success: true,
        data: { items: [], total: 0, page, pageSize, hasMore: false },
      });
      return;
    }

    const supabase = getSupabaseAdmin();

    const { data: event } = await supabase
      .from('events')
      .select('id')
      .eq('slug', req.params.slug)
      .single();

    if (!event) throw new AppError(404, 'Event not found');

    const [images, videos, imageCount, videoCount] = await Promise.all([
      supabase
        .from('generated_images')
        .select('id, event_id, thumbnail_url, framed_url, prompt, created_at')
        .eq('event_id', event.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
      supabase
        .from('generated_videos')
        .select('id, event_id, thumbnail_url, video_url, created_at')
        .eq('event_id', event.id)
        .order('created_at', { ascending: false })
        .range(offset, offset + pageSize - 1),
      supabase
        .from('generated_images')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', event.id),
      supabase
        .from('generated_videos')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', event.id),
    ]);

    const items: GalleryItem[] = [
      ...(images.data?.map((img) => ({
        id: img.id,
        type: 'image' as const,
        event_id: img.event_id,
        thumbnail_url: img.thumbnail_url ?? img.framed_url,
        media_url: img.framed_url,
        prompt: img.prompt,
        created_at: img.created_at,
      })) ?? []),
      ...(videos.data?.map((vid) => ({
        id: vid.id,
        type: 'video' as const,
        event_id: vid.event_id,
        thumbnail_url: vid.thumbnail_url ?? '',
        media_url: vid.video_url,
        created_at: vid.created_at,
      })) ?? []),
    ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

    const total = (imageCount.count ?? 0) + (videoCount.count ?? 0);

    res.json({
      success: true,
      data: {
        items: items.slice(0, pageSize),
        total,
        page,
        pageSize,
        hasMore: offset + pageSize < total,
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/downloads', async (req, res, next) => {
  try {
    const { eventId, sessionId, assetType, assetId } = req.body;

    if (config.isSupabaseConfigured) {
      const supabase = getSupabaseAdmin();
      await supabase.from('downloads').insert({
        event_id: eventId,
        session_id: sessionId,
        asset_type: assetType,
        asset_id: assetId,
      });
      await supabase.from('analytics').insert({
        event_id: eventId,
        session_id: sessionId,
        metric_type: 'download',
        metric_value: 1,
      });
    }

    res.json({ success: true, message: 'Download tracked' });
  } catch (error) {
    next(error);
  }
});

export default router;
