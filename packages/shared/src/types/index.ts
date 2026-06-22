export interface Event {
  id: string;
  slug: string;
  name: string;
  description?: string;
  logo_url?: string;
  background_url?: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  is_active: boolean;
  settings: EventSettings;
  created_at: string;
  updated_at: string;
}

export interface EventSettings {
  welcome_title?: string;
  welcome_subtitle?: string;
  max_prompt_length?: number;
  max_voice_seconds?: number;
  enable_voice?: boolean;
  enable_text?: boolean;
  show_gallery?: boolean;
  brand_tagline?: string;
}

export interface EventFrame {
  id: string;
  event_id: string;
  name: string;
  version: number;
  image_url: string;
  thumbnail_url?: string;
  width: number;
  height: number;
  is_active: boolean;
  has_transparency: boolean;
  created_at: string;
}

export interface UserSession {
  id: string;
  event_id: string;
  session_token: string;
  started_at: string;
  ended_at?: string;
  duration_seconds?: number;
  input_type?: 'voice' | 'text';
  original_prompt?: string;
  enhanced_prompt?: string;
  status: SessionStatus;
  metadata: Record<string, unknown>;
}

export type SessionStatus =
  | 'active'
  | 'processing'
  | 'generating'
  | 'completed'
  | 'failed'
  | 'queued_offline';

export interface GeneratedImage {
  id: string;
  event_id: string;
  session_id: string;
  original_url: string;
  framed_url: string;
  thumbnail_url?: string;
  prompt: string;
  enhanced_prompt: string;
  frame_id?: string;
  provider: string;
  width: number;
  height: number;
  created_at: string;
}

export interface GeneratedVideo {
  id: string;
  event_id: string;
  session_id: string;
  image_id: string;
  video_url: string;
  thumbnail_url?: string;
  duration_seconds: number;
  provider: string;
  created_at: string;
}

export interface QrCode {
  id: string;
  event_id: string;
  session_id: string;
  image_id: string;
  video_id: string;
  code: string;
  share_url: string;
  scan_count: number;
  created_at: string;
  expires_at?: string;
}

export interface Download {
  id: string;
  event_id: string;
  session_id?: string;
  asset_type: 'image' | 'video';
  asset_id: string;
  downloaded_at: string;
  ip_hash?: string;
}

export interface Analytics {
  id: string;
  event_id: string;
  metric_type: AnalyticsMetricType;
  metric_value: number;
  metadata: Record<string, unknown>;
  recorded_at: string;
}

export type AnalyticsMetricType =
  | 'session_start'
  | 'session_end'
  | 'image_generated'
  | 'video_generated'
  | 'download'
  | 'qr_scan'
  | 'generation_failed';

export interface BlockedWord {
  id: string;
  word: string;
  category: 'profanity' | 'brand' | 'custom';
  is_active: boolean;
  created_at: string;
}

export interface SystemSetting {
  key: string;
  value: unknown;
  updated_at: string;
}

export interface AuditLog {
  id: string;
  admin_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  details: Record<string, unknown>;
  ip_address?: string;
  created_at: string;
}

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'super_admin' | 'admin' | 'viewer';
  created_at: string;
}

export interface GenerationRequest {
  eventSlug: string;
  sessionToken: string;
  inputType: 'voice' | 'text';
  prompt?: string;
  audioBase64?: string;
}

export interface GenerationResult {
  sessionId: string;
  image: GeneratedImage;
  video: GeneratedVideo;
  qrCode: QrCode;
  shareUrl: string;
}

export interface GalleryItem {
  id: string;
  type: 'image' | 'video';
  event_id: string;
  thumbnail_url: string;
  media_url: string;
  prompt?: string;
  created_at: string;
}

export interface EventAnalyticsSummary {
  total_sessions: number;
  total_images: number;
  total_videos: number;
  total_downloads: number;
  total_qr_scans: number;
  average_session_time: number;
  storage_used_bytes: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface OfflineQueueItem {
  id: string;
  type: 'generation' | 'analytics' | 'download';
  payload: Record<string, unknown>;
  createdAt: string;
  retryCount: number;
}
