import { nanoid } from 'nanoid';
import { config } from '../../config/index.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { AppError } from '../../middleware/errorHandler.js';
import { aiRegistry } from '../ai/registry.js';
import { moderatePrompt } from '../moderation/moderation.service.js';
import { applyFrameOverlay, createThumbnail } from '../frame/frame.service.js';
import { uploadFile, generateStoragePath } from '../storage/storage.service.js';
import { createQrCode } from '../qr/qr.service.js';
import { trackMetric } from '../analytics/analytics.service.js';
import { isValidMp4 } from '../video/frameEncoder.js';
import type { GenerationResult } from '@arae/shared';

interface GenerateInput {
  eventSlug: string;
  sessionToken?: string;
  inputType: 'voice' | 'text';
  prompt?: string;
  transcript?: string;
  audioBase64?: string;
  audioMimeType?: string;
}

export async function createSession(eventSlug: string): Promise<{ sessionToken: string; sessionId: string; event: Record<string, unknown> }> {
  const event = await getEventBySlug(eventSlug);
  const sessionToken = nanoid(24);

  if (!config.isSupabaseConfigured) {
    return {
      sessionToken,
      sessionId: nanoid(),
      event: event as Record<string, unknown>,
    };
  }

  const supabase = getSupabaseAdmin();
  const { data: session, error } = await supabase
    .from('user_sessions')
    .insert({
      event_id: event.id,
      session_token: sessionToken,
      status: 'active',
    })
    .select()
    .single();

  if (error || !session) throw new AppError(500, 'Failed to create session');

  await trackMetric(event.id as string, 'session_start', 1, session.id);

  return { sessionToken, sessionId: session.id, event: event as Record<string, unknown> };
}

export async function processGeneration(input: GenerateInput): Promise<GenerationResult & { qrDataUrl: string }> {
  const event = await getEventBySlug(input.eventSlug);
  const eventId = event.id as string;

  let sessionId: string;
  let sessionToken = input.sessionToken;

  if (config.isSupabaseConfigured && sessionToken) {
    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from('user_sessions')
      .select('id')
      .eq('session_token', sessionToken)
      .eq('event_id', eventId)
      .single();

    if (!existing) throw new AppError(400, 'Invalid session');
    sessionId = existing.id;
  } else {
    sessionId = nanoid();
    sessionToken = sessionToken ?? nanoid(24);
  }

  let originalPrompt: string;

  if (input.inputType === 'voice') {
    if (!input.audioBase64) throw new AppError(400, 'Audio data required for voice input');

    const audioBuffer = Buffer.from(input.audioBase64, 'base64');
    const speechProvider = aiRegistry.getSpeechProvider();
    const { transcript } = await speechProvider.transcribe({
      audioBuffer,
      mimeType: input.audioMimeType ?? 'audio/webm',
      clientTranscript: input.transcript,
    });
    originalPrompt = transcript;
  } else {
    if (!input.prompt) throw new AppError(400, 'Prompt required for text input');
    originalPrompt = input.prompt;
  }

  const cleanedPrompt = await moderatePrompt(originalPrompt);

  const promptProvider = aiRegistry.getPromptProvider();
  const { enhancedPrompt } = await promptProvider.enhancePrompt({
    prompt: cleanedPrompt,
    eventName: event.name as string,
    brandContext: (event.settings as Record<string, unknown>)?.brand_tagline as string,
  });

  await updateSession(sessionId, {
    status: 'generating',
    input_type: input.inputType,
    original_prompt: cleanedPrompt,
    enhanced_prompt: enhancedPrompt,
  });

  const imageProvider = aiRegistry.getImageProvider();
  const { imageBuffer, width, height, provider: imageProviderName } =
    await imageProvider.generateImage({
      prompt: enhancedPrompt,
      originalPrompt: cleanedPrompt,
    });

  let framedBuffer = imageBuffer;
  let frameId: string | undefined;

  const frame = await getActiveFrame(eventId);
  if (frame) {
    const frameResponse = await fetch(frame.image_url as string);
    const frameBuffer = Buffer.from(await frameResponse.arrayBuffer());
    framedBuffer = await applyFrameOverlay(imageBuffer, frameBuffer);
    frameId = frame.id as string;
  }

  const originalPath = generateStoragePath('generated/images', eventId, 'png');
  const framedPath = generateStoragePath('generated/images', eventId, 'png');
  const thumbPath = generateStoragePath('thumbnails', eventId, 'jpg');

  const videoProvider = aiRegistry.getVideoProvider();
  let logoBuffer: Buffer | undefined;
  if (event.logo_url) {
    try {
      const logoRes = await fetch(event.logo_url as string);
      logoBuffer = Buffer.from(await logoRes.arrayBuffer());
    } catch {
      // logo optional
    }
  }

  const [thumbnailBuffer, uploadResults, videoResult] = await Promise.all([
    createThumbnail(framedBuffer),
    Promise.all([
      uploadFile(imageBuffer, originalPath.replace('generated/images', 'generated/images/original'), 'image/png'),
      uploadFile(framedBuffer, framedPath, 'image/png'),
    ]),
    videoProvider.generateVideo({
      imageBuffer: framedBuffer,
      eventName: event.name as string,
      promptText: cleanedPrompt,
      logoBuffer,
      primaryColor: event.primary_color as string,
      secondaryColor: event.secondary_color as string,
      durationSeconds: config.video.durationSeconds,
    }),
  ]);

  const [originalUrl, framedUrl] = uploadResults;
  const thumbnailUrl = await uploadFile(
    thumbnailBuffer,
    thumbPath,
    'image/jpeg'
  );

  const { videoBuffer, durationSeconds, provider: videoProviderName } = videoResult;

  if (!isValidMp4(videoBuffer)) {
    throw new AppError(500, 'Video generation failed — could not create valid video file');
  }

  const imageId = await saveImage({
    eventId,
    sessionId,
    originalUrl,
    framedUrl,
    thumbnailUrl,
    prompt: cleanedPrompt,
    enhancedPrompt,
    frameId,
    provider: imageProviderName,
    width,
    height,
    storagePath: framedPath,
    fileSize: framedBuffer.length,
  });

  const videoPath = generateStoragePath('generated/videos', eventId, 'mp4');
  const [videoUrl, videoThumbUrl] = await Promise.all([
    uploadFile(videoBuffer, videoPath, 'video/mp4'),
    uploadFile(thumbnailBuffer, generateStoragePath('thumbnails', eventId, 'jpg'), 'image/jpeg'),
  ]);

  const videoId = await saveVideo({
    eventId,
    sessionId,
    imageId,
    videoUrl,
    thumbnailUrl: videoThumbUrl,
    storagePath: videoPath,
    durationSeconds,
    provider: videoProviderName,
    fileSize: videoBuffer.length,
  });

  const { shareUrl, qrDataUrl } = await createQrCode(eventId, sessionId, imageId, videoId);

  await updateSession(sessionId, { status: 'completed', ended_at: new Date().toISOString() });
  await trackMetric(eventId, 'image_generated', 1, sessionId);
  await trackMetric(eventId, 'video_generated', 1, sessionId);

  return {
    sessionId,
    image: {
      id: imageId,
      event_id: eventId,
      session_id: sessionId,
      original_url: originalUrl,
      framed_url: framedUrl,
      thumbnail_url: thumbnailUrl,
      prompt: cleanedPrompt,
      enhanced_prompt: enhancedPrompt,
      frame_id: frameId,
      provider: imageProviderName,
      width,
      height,
      created_at: new Date().toISOString(),
    },
    video: {
      id: videoId,
      event_id: eventId,
      session_id: sessionId,
      image_id: imageId,
      video_url: videoUrl,
      thumbnail_url: videoThumbUrl,
      duration_seconds: durationSeconds,
      provider: videoProviderName,
      created_at: new Date().toISOString(),
    },
    qrCode: {
      id: nanoid(),
      event_id: eventId,
      session_id: sessionId,
      image_id: imageId,
      video_id: videoId,
      code: shareUrl.split('/').pop() ?? '',
      share_url: shareUrl,
      scan_count: 0,
      created_at: new Date().toISOString(),
    },
    shareUrl,
    qrDataUrl,
  };
}

async function getEventBySlug(slug: string) {
  if (!config.isSupabaseConfigured) {
    return {
      id: 'demo-event-id',
      slug: 'demo-event',
      name: 'Demo Brand Activation',
      primary_color: '#6366F1',
      secondary_color: '#8B5CF6',
      accent_color: '#EC4899',
      logo_url: null,
      settings: {},
    };
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .eq('slug', slug)
    .eq('is_active', true)
    .single();

  if (error || !data) throw new AppError(404, 'Event not found');
  return data;
}

async function getActiveFrame(eventId: string) {
  if (!config.isSupabaseConfigured) return null;

  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('event_frames')
    .select('*')
    .eq('event_id', eventId)
    .eq('is_active', true)
    .order('created_at', { ascending: false })
    .limit(1)
    .single();

  return data;
}

async function updateSession(sessionId: string, updates: Record<string, unknown>) {
  if (!config.isSupabaseConfigured) return;

  const supabase = getSupabaseAdmin();
  await supabase.from('user_sessions').update(updates).eq('id', sessionId);
}

async function saveImage(data: Record<string, unknown>): Promise<string> {
  if (!config.isSupabaseConfigured) return nanoid();

  const supabase = getSupabaseAdmin();
  const { data: row, error } = await supabase
    .from('generated_images')
    .insert({
      event_id: data.eventId,
      session_id: data.sessionId,
      original_url: data.originalUrl,
      framed_url: data.framedUrl,
      thumbnail_url: data.thumbnailUrl,
      storage_path: data.storagePath,
      prompt: data.prompt,
      enhanced_prompt: data.enhancedPrompt,
      frame_id: data.frameId,
      provider: data.provider,
      width: data.width,
      height: data.height,
      file_size_bytes: data.fileSize,
    })
    .select('id')
    .single();

  if (error || !row) throw new AppError(500, 'Failed to save image');
  return row.id;
}

async function saveVideo(data: Record<string, unknown>): Promise<string> {
  if (!config.isSupabaseConfigured) return nanoid();

  const supabase = getSupabaseAdmin();
  const { data: row, error } = await supabase
    .from('generated_videos')
    .insert({
      event_id: data.eventId,
      session_id: data.sessionId,
      image_id: data.imageId,
      video_url: data.videoUrl,
      thumbnail_url: data.thumbnailUrl,
      storage_path: data.storagePath,
      duration_seconds: data.durationSeconds,
      provider: data.provider,
      file_size_bytes: data.fileSize,
    })
    .select('id')
    .single();

  if (error || !row) throw new AppError(500, 'Failed to save video');
  return row.id;
}
