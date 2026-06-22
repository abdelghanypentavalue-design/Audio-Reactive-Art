import { getSupabaseAdmin } from '../../lib/supabase.js';
import { config } from '../../config/index.js';
import type { EventAnalyticsSummary } from '@arae/shared';

export async function trackMetric(
  eventId: string,
  metricType: string,
  value = 1,
  sessionId?: string,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  if (!config.isSupabaseConfigured) return;

  const supabase = getSupabaseAdmin();
  await supabase.from('analytics').insert({
    event_id: eventId,
    session_id: sessionId,
    metric_type: metricType,
    metric_value: value,
    metadata,
  });
}

export async function getEventAnalytics(eventId: string): Promise<EventAnalyticsSummary> {
  if (!config.isSupabaseConfigured) {
    return {
      total_sessions: 0,
      total_images: 0,
      total_videos: 0,
      total_downloads: 0,
      total_qr_scans: 0,
      average_session_time: 0,
      storage_used_bytes: 0,
    };
  }

  const supabase = getSupabaseAdmin();

  const [sessions, images, videos, downloads, qrScans, sessionDurations] = await Promise.all([
    supabase.from('user_sessions').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('generated_images').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('generated_videos').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('downloads').select('id', { count: 'exact', head: true }).eq('event_id', eventId),
    supabase.from('qr_codes').select('scan_count').eq('event_id', eventId),
    supabase.from('user_sessions').select('duration_seconds').eq('event_id', eventId).not('duration_seconds', 'is', null),
  ]);

  const totalQrScans = qrScans.data?.reduce((sum, r) => sum + (r.scan_count ?? 0), 0) ?? 0;
  const durations = sessionDurations.data?.map((s) => s.duration_seconds).filter(Boolean) ?? [];
  const avgDuration = durations.length
    ? durations.reduce((a, b) => a + b, 0) / durations.length
    : 0;

  const { data: imageSizes } = await supabase
    .from('generated_images')
    .select('file_size_bytes')
    .eq('event_id', eventId);

  const { data: videoSizes } = await supabase
    .from('generated_videos')
    .select('file_size_bytes')
    .eq('event_id', eventId);

  const storageUsed =
    (imageSizes?.reduce((s, r) => s + (r.file_size_bytes ?? 0), 0) ?? 0) +
    (videoSizes?.reduce((s, r) => s + (r.file_size_bytes ?? 0), 0) ?? 0);

  return {
    total_sessions: sessions.count ?? 0,
    total_images: images.count ?? 0,
    total_videos: videos.count ?? 0,
    total_downloads: downloads.count ?? 0,
    total_qr_scans: totalQrScans,
    average_session_time: Math.round(avgDuration),
    storage_used_bytes: storageUsed,
  };
}

export async function logAudit(
  adminId: string,
  action: string,
  resourceType: string,
  resourceId?: string,
  details: Record<string, unknown> = {},
  ipAddress?: string
): Promise<void> {
  if (!config.isSupabaseConfigured) return;

  const supabase = getSupabaseAdmin();
  await supabase.from('audit_logs').insert({
    admin_id: adminId,
    action,
    resource_type: resourceType,
    resource_id: resourceId,
    details,
    ip_address: ipAddress,
  });
}
