-- Seed default admin user and sample event
-- Password: shutterstudio (bcrypt hash generated at runtime by backend seed script)
-- This migration inserts placeholder; run: npm run seed -w backend

INSERT INTO system_settings (key, value) VALUES
  ('app_name', '"Audio Reactive AI Experience"'),
  ('default_ai_provider', '"mock"'),
  ('video_duration_seconds', '15'),
  ('max_prompt_length', '500'),
  ('max_voice_seconds', '30')
ON CONFLICT (key) DO NOTHING;

INSERT INTO blocked_words (word, category) VALUES
  ('nsfw', 'profanity'),
  ('nude', 'profanity'),
  ('violence', 'custom'),
  ('gore', 'custom')
ON CONFLICT (word) DO NOTHING;

INSERT INTO events (slug, name, description, primary_color, secondary_color, accent_color, settings) VALUES
  (
    'demo-event',
    'Demo Brand Activation',
    'Sample event for testing the platform',
    '#6366F1',
    '#8B5CF6',
    '#EC4899',
    '{"welcome_title": "Create Your Vision", "welcome_subtitle": "Speak or type to generate branded AI art", "enable_voice": true, "enable_text": true, "show_gallery": true}'
  )
ON CONFLICT (slug) DO NOTHING;
