/**
 * Client-side speech recognition using Web Speech API (web platform).
 */
export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  return 'webkitSpeechRecognition' in window || 'SpeechRecognition' in window;
}

export function recognizeSpeech(language: 'en' | 'ar' = 'en'): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!isSpeechRecognitionSupported()) {
      reject(new Error('Speech recognition not supported'));
      return;
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const win = window as any;
    const SpeechRecognitionCtor = win.SpeechRecognition ?? win.webkitSpeechRecognition;
    const recognition = new SpeechRecognitionCtor();

    recognition.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.continuous = false;

    recognition.onresult = (event: { results: { [index: number]: { [index: number]: { transcript: string } } } }) => {
      const transcript = event.results[0]?.[0]?.transcript?.trim();
      if (transcript) resolve(transcript);
      else reject(new Error('No speech detected'));
    };

    recognition.onerror = (event: { error?: string }) => {
      reject(new Error(event.error ?? 'Speech recognition failed'));
    };

    recognition.start();
  });
}

export async function recognizeSpeechWithTimeout(
  language: 'en' | 'ar',
  timeoutMs = 30000
): Promise<string> {
  return Promise.race([
    recognizeSpeech(language),
    new Promise<string>((_, reject) =>
      setTimeout(() => reject(new Error('Speech recognition timeout')), timeoutMs)
    ),
  ]);
}
