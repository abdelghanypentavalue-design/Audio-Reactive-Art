import { nanoid } from 'nanoid';
import QRCode from 'qrcode';
import { config } from '../../config/index.js';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { AppError } from '../../middleware/errorHandler.js';

export async function createQrCode(
  eventId: string,
  sessionId: string,
  imageId: string,
  videoId: string
): Promise<{ code: string; shareUrl: string; qrDataUrl: string }> {
  const code = nanoid(10);
  const shareUrl = `${config.qr.baseUrl}/${code}`;

  if (config.isSupabaseConfigured) {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('qr_codes').insert({
      event_id: eventId,
      session_id: sessionId,
      image_id: imageId,
      video_id: videoId,
      code,
      share_url: shareUrl,
    });

    if (error) throw new AppError(500, 'Failed to create QR code');
  }

  const qrDataUrl = await QRCode.toDataURL(shareUrl, {
    width: 512,
    margin: 2,
    color: { dark: '#1a1a2e', light: '#ffffff' },
    errorCorrectionLevel: 'H',
  });

  return { code, shareUrl, qrDataUrl };
}

export async function getShareContent(code: string) {
  if (!config.isSupabaseConfigured) {
    throw new AppError(503, 'Database not configured');
  }

  const supabase = getSupabaseAdmin();

  const { data: qr, error } = await supabase
    .from('qr_codes')
    .select('*, events(name, logo_url, primary_color, secondary_color)')
    .eq('code', code)
    .single();

  if (error || !qr) throw new AppError(404, 'Share link not found');

  await supabase
    .from('qr_codes')
    .update({ scan_count: (qr.scan_count ?? 0) + 1 })
    .eq('id', qr.id);

  await supabase.from('analytics').insert({
    event_id: qr.event_id,
    session_id: qr.session_id,
    metric_type: 'qr_scan',
    metric_value: 1,
  });

  const { data: image } = await supabase
    .from('generated_images')
    .select('*')
    .eq('id', qr.image_id)
    .single();

  const { data: video } = await supabase
    .from('generated_videos')
    .select('*')
    .eq('id', qr.video_id)
    .single();

  return { qr, image, video, event: qr.events };
}
