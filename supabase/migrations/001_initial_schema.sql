-- Audio Reactive AI Experience - Database Schema
-- Run in Supabase SQL Editor or via CLI

-- Extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================
-- ADMIN USERS
-- ============================================
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT 'Admin',
  role TEXT NOT NULL DEFAULT 'admin' CHECK (role IN ('super_admin', 'admin', 'viewer')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_admin_users_email ON admin_users(email);

-- ============================================
-- EVENTS
-- ============================================
CREATE TABLE IF NOT EXISTS events (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  logo_url TEXT,
  background_url TEXT,
  primary_color TEXT NOT NULL DEFAULT '#6366F1',
  secondary_color TEXT NOT NULL DEFAULT '#8B5CF6',
  accent_color TEXT NOT NULL DEFAULT '#EC4899',
  is_active BOOLEAN NOT NULL DEFAULT true,
  settings JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_events_slug ON events(slug);
CREATE INDEX idx_events_active ON events(is_active) WHERE is_active = true;
CREATE INDEX idx_events_created ON events(created_at DESC);

-- ============================================
-- EVENT FRAMES
-- ============================================
CREATE TABLE IF NOT EXISTS event_frames (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  storage_path TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  is_active BOOLEAN NOT NULL DEFAULT true,
  has_transparency BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(event_id, name, version)
);

CREATE INDEX idx_event_frames_event ON event_frames(event_id);
CREATE INDEX idx_event_frames_active ON event_frames(event_id, is_active) WHERE is_active = true;

-- ============================================
-- USER SESSIONS
-- ============================================
CREATE TABLE IF NOT EXISTS user_sessions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_token TEXT UNIQUE NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ended_at TIMESTAMPTZ,
  duration_seconds INTEGER,
  input_type TEXT CHECK (input_type IN ('voice', 'text')),
  original_prompt TEXT,
  enhanced_prompt TEXT,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN (
    'active', 'processing', 'generating', 'completed', 'failed', 'queued_offline'
  )),
  metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_user_sessions_event ON user_sessions(event_id);
CREATE INDEX idx_user_sessions_token ON user_sessions(session_token);
CREATE INDEX idx_user_sessions_status ON user_sessions(status);
CREATE INDEX idx_user_sessions_started ON user_sessions(started_at DESC);

-- ============================================
-- GENERATED IMAGES
-- ============================================
CREATE TABLE IF NOT EXISTS generated_images (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  original_url TEXT NOT NULL,
  framed_url TEXT NOT NULL,
  thumbnail_url TEXT,
  storage_path TEXT NOT NULL,
  prompt TEXT NOT NULL,
  enhanced_prompt TEXT NOT NULL,
  frame_id UUID REFERENCES event_frames(id) ON DELETE SET NULL,
  provider TEXT NOT NULL DEFAULT 'mock',
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  file_size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_generated_images_event ON generated_images(event_id);
CREATE INDEX idx_generated_images_session ON generated_images(session_id);
CREATE INDEX idx_generated_images_created ON generated_images(created_at DESC);

-- ============================================
-- GENERATED VIDEOS
-- ============================================
CREATE TABLE IF NOT EXISTS generated_videos (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  image_id UUID NOT NULL REFERENCES generated_images(id) ON DELETE CASCADE,
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  storage_path TEXT NOT NULL,
  duration_seconds NUMERIC(5,2) NOT NULL DEFAULT 15,
  provider TEXT NOT NULL DEFAULT 'mock',
  file_size_bytes BIGINT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_generated_videos_event ON generated_videos(event_id);
CREATE INDEX idx_generated_videos_session ON generated_videos(session_id);
CREATE INDEX idx_generated_videos_image ON generated_videos(image_id);
CREATE INDEX idx_generated_videos_created ON generated_videos(created_at DESC);

-- ============================================
-- QR CODES
-- ============================================
CREATE TABLE IF NOT EXISTS qr_codes (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_id UUID NOT NULL REFERENCES user_sessions(id) ON DELETE CASCADE,
  image_id UUID NOT NULL REFERENCES generated_images(id) ON DELETE CASCADE,
  video_id UUID NOT NULL REFERENCES generated_videos(id) ON DELETE CASCADE,
  code TEXT UNIQUE NOT NULL,
  share_url TEXT NOT NULL,
  scan_count INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMPTZ
);

CREATE INDEX idx_qr_codes_code ON qr_codes(code);
CREATE INDEX idx_qr_codes_event ON qr_codes(event_id);
CREATE INDEX idx_qr_codes_session ON qr_codes(session_id);

-- ============================================
-- DOWNLOADS
-- ============================================
CREATE TABLE IF NOT EXISTS downloads (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_id UUID REFERENCES user_sessions(id) ON DELETE SET NULL,
  asset_type TEXT NOT NULL CHECK (asset_type IN ('image', 'video')),
  asset_id UUID NOT NULL,
  ip_hash TEXT,
  user_agent TEXT,
  downloaded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_downloads_event ON downloads(event_id);
CREATE INDEX idx_downloads_asset ON downloads(asset_type, asset_id);
CREATE INDEX idx_downloads_date ON downloads(downloaded_at DESC);

-- ============================================
-- ANALYTICS
-- ============================================
CREATE TABLE IF NOT EXISTS analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  event_id UUID NOT NULL REFERENCES events(id) ON DELETE CASCADE,
  session_id UUID REFERENCES user_sessions(id) ON DELETE SET NULL,
  metric_type TEXT NOT NULL CHECK (metric_type IN (
    'session_start', 'session_end', 'image_generated', 'video_generated',
    'download', 'qr_scan', 'generation_failed'
  )),
  metric_value NUMERIC NOT NULL DEFAULT 1,
  metadata JSONB NOT NULL DEFAULT '{}',
  recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_analytics_event ON analytics(event_id);
CREATE INDEX idx_analytics_type ON analytics(event_id, metric_type);
CREATE INDEX idx_analytics_recorded ON analytics(recorded_at DESC);

-- ============================================
-- BLOCKED WORDS
-- ============================================
CREATE TABLE IF NOT EXISTS blocked_words (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  word TEXT UNIQUE NOT NULL,
  category TEXT NOT NULL DEFAULT 'custom' CHECK (category IN ('profanity', 'brand', 'custom')),
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_blocked_words_word ON blocked_words(word);
CREATE INDEX idx_blocked_words_active ON blocked_words(is_active) WHERE is_active = true;

-- ============================================
-- SYSTEM SETTINGS
-- ============================================
CREATE TABLE IF NOT EXISTS system_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================
-- AUDIT LOGS
-- ============================================
CREATE TABLE IF NOT EXISTS audit_logs (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  admin_id UUID REFERENCES admin_users(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id UUID,
  details JSONB NOT NULL DEFAULT '{}',
  ip_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_audit_logs_admin ON audit_logs(admin_id);
CREATE INDEX idx_audit_logs_resource ON audit_logs(resource_type, resource_id);
CREATE INDEX idx_audit_logs_created ON audit_logs(created_at DESC);

-- ============================================
-- UPDATED_AT TRIGGER
-- ============================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER events_updated_at
  BEFORE UPDATE ON events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER admin_users_updated_at
  BEFORE UPDATE ON admin_users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- REALTIME
-- ============================================
ALTER PUBLICATION supabase_realtime ADD TABLE generated_images;
ALTER PUBLICATION supabase_realtime ADD TABLE generated_videos;
ALTER PUBLICATION supabase_realtime ADD TABLE user_sessions;

-- ============================================
-- ROW LEVEL SECURITY (Public read for events, service role for writes)
-- ============================================
ALTER TABLE events ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_images ENABLE ROW LEVEL SECURITY;
ALTER TABLE generated_videos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view active events"
  ON events FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can view generated images"
  ON generated_images FOR SELECT
  USING (true);

CREATE POLICY "Public can view generated videos"
  ON generated_videos FOR SELECT
  USING (true);

-- ============================================
-- STORAGE BUCKET (run in Supabase Dashboard or API)
-- Bucket name: arae-assets
-- Public: true for generated assets
-- ============================================
