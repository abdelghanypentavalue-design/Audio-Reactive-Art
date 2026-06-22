import { sanitizePrompt } from '@arae/shared';
import { getSupabaseAdmin } from '../../lib/supabase.js';
import { AppError } from '../../middleware/errorHandler.js';
import { config } from '../../config/index.js';

const DEFAULT_BLOCKED = [
  'nsfw', 'nude', 'naked', 'porn', 'xxx', 'violence', 'gore', 'kill', 'murder',
  'drug', 'cocaine', 'heroin', 'terrorist', 'bomb', 'weapon', 'gun',
];

let cachedBlockedWords: string[] | null = null;
let cacheExpiry = 0;

async function loadBlockedWords(): Promise<string[]> {
  if (cachedBlockedWords && Date.now() < cacheExpiry) {
    return cachedBlockedWords;
  }

  if (config.isSupabaseConfigured) {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('blocked_words')
      .select('word')
      .eq('is_active', true);

    cachedBlockedWords = [
      ...DEFAULT_BLOCKED,
      ...(data?.map((r) => r.word.toLowerCase()) ?? []),
    ];
  } else {
    cachedBlockedWords = [...DEFAULT_BLOCKED];
  }

  cacheExpiry = Date.now() + 5 * 60 * 1000;
  return cachedBlockedWords;
}

export async function moderatePrompt(prompt: string): Promise<string> {
  const cleaned = sanitizePrompt(prompt);
  if (!cleaned) {
    throw new AppError(400, 'Prompt is empty or invalid');
  }

  const blocked = await loadBlockedWords();
  const lower = cleaned.toLowerCase();

  for (const word of blocked) {
    const regex = new RegExp(`\\b${escapeRegex(word)}\\b`, 'i');
    if (regex.test(lower)) {
      throw new AppError(400, 'Prompt contains blocked content. Please try a different description.');
    }
  }

  return cleaned;
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function invalidateModerationCache(): void {
  cachedBlockedWords = null;
  cacheExpiry = 0;
}
