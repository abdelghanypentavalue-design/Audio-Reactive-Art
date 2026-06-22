import { MAX_PROMPT_LENGTH, MAX_VOICE_SECONDS } from '../constants/index.js';

const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 64 && SLUG_PATTERN.test(slug);
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export function sanitizePrompt(prompt: string): string {
  return prompt
    .trim()
    .replace(/<[^>]*>/g, '')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .slice(0, MAX_PROMPT_LENGTH);
}

export function validatePrompt(prompt: string): { valid: boolean; error?: string } {
  const sanitized = sanitizePrompt(prompt);
  if (!sanitized || sanitized.length < 3) {
    return { valid: false, error: 'Prompt must be at least 3 characters' };
  }
  if (sanitized.length > MAX_PROMPT_LENGTH) {
    return { valid: false, error: `Prompt must not exceed ${MAX_PROMPT_LENGTH} characters` };
  }
  return { valid: true };
}

export function validateVoiceDuration(seconds: number): { valid: boolean; error?: string } {
  if (seconds <= 0) {
    return { valid: false, error: 'Recording is empty' };
  }
  if (seconds > MAX_VOICE_SECONDS) {
    return { valid: false, error: `Recording must not exceed ${MAX_VOICE_SECONDS} seconds` };
  }
  return { valid: true };
}
