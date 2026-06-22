export const MAX_PROMPT_LENGTH = 500;
export const MAX_VOICE_SECONDS = 30;
export const VIDEO_DURATION_SECONDS = 15;
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
] as const;

export const ALLOWED_FRAME_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp'] as const;

export const SESSION_STATUS = {
  ACTIVE: 'active',
  PROCESSING: 'processing',
  GENERATING: 'generating',
  COMPLETED: 'completed',
  FAILED: 'failed',
  QUEUED_OFFLINE: 'queued_offline',
} as const;

export const AI_PROVIDERS = {
  OPENAI: 'openai',
  FLUX: 'flux',
  STABILITY: 'stability',
  GEMINI: 'gemini',
  MOCK: 'mock',
} as const;

export const STORAGE_PATHS = {
  FRAMES: 'frames',
  LOGOS: 'logos',
  BACKGROUNDS: 'backgrounds',
  GENERATED_IMAGES: 'generated/images',
  GENERATED_VIDEOS: 'generated/videos',
  THUMBNAILS: 'thumbnails',
} as const;
