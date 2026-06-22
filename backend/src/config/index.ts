import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

export const config = {
  env: process.env.NODE_ENV ?? 'development',
  port: parseInt(process.env.PORT ?? '4000', 10),
  apiBaseUrl: process.env.API_BASE_URL ?? 'http://localhost:4000',
  frontendUrl: process.env.FRONTEND_URL ?? 'http://localhost:8081',
  corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:8081').split(',').map((o) => o.trim()),

  supabase: {
    url: process.env.SUPABASE_URL ?? '',
    anonKey: process.env.SUPABASE_ANON_KEY ?? '',
    serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY ?? '',
    storageBucket: process.env.SUPABASE_STORAGE_BUCKET ?? 'arae-assets',
  },

  jwt: {
    secret: process.env.JWT_SECRET ?? 'dev-secret-change-in-production-min-32-chars',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
  },

  admin: {
    email: process.env.ADMIN_EMAIL ?? 'abdelghany@admin.com',
    password: process.env.ADMIN_PASSWORD ?? 'shutterstudio',
  },

  ai: {
    openaiApiKey: process.env.OPENAI_API_KEY ?? '',
    openaiImageModel: process.env.OPENAI_IMAGE_MODEL ?? 'dall-e-3',
    openaiWhisperModel: process.env.OPENAI_WHISPER_MODEL ?? 'whisper-1',
    fluxApiKey: process.env.FLUX_API_KEY ?? '',
    stabilityApiKey: process.env.STABILITY_API_KEY ?? '',
    geminiApiKey: process.env.GEMINI_API_KEY ?? '',
    pollinationsApiKey: process.env.POLLINATIONS_API_KEY ?? '',
    videoModel: process.env.AI_VIDEO_MODEL ?? 'wan-fast',
    imageProvider: process.env.AI_IMAGE_PROVIDER ?? 'mock',
    videoProvider: process.env.AI_VIDEO_PROVIDER ?? 'mock',
    speechProvider: process.env.AI_SPEECH_PROVIDER ?? 'openai',
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS ?? '900000', 10),
    maxRequests: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS ?? '100', 10),
    generationMax: parseInt(process.env.GENERATION_RATE_LIMIT_MAX ?? '10', 10),
  },

  upload: {
    maxSizeMb: parseInt(process.env.MAX_UPLOAD_SIZE_MB ?? '20', 10),
    maxFrameSizeMb: parseInt(process.env.MAX_FRAME_SIZE_MB ?? '10', 10),
  },

  video: {
    durationSeconds: parseInt(process.env.VIDEO_DURATION_SECONDS ?? '15', 10),
    fps: parseInt(process.env.VIDEO_FPS ?? '30', 10),
    width: parseInt(process.env.VIDEO_WIDTH ?? '1920', 10),
    height: parseInt(process.env.VIDEO_HEIGHT ?? '1080', 10),
  },

  qr: {
    baseUrl: process.env.QR_BASE_URL ?? 'http://localhost:8081/share',
  },

  isProduction: process.env.NODE_ENV === 'production',
  isSupabaseConfigured: Boolean(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY),
} as const;

export function validateConfig(): void {
  if (config.isProduction && config.jwt.secret.includes('dev-secret')) {
    console.warn('WARNING: Using default JWT secret in production');
  }
}
